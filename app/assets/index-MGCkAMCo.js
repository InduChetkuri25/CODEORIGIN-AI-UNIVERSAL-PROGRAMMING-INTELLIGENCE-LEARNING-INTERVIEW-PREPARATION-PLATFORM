const w=`// This source runs only in a disposable, opaque-origin dedicated worker.
// Keep it independent of the application bundle and any browser credentials.
(() => {
  'use strict'
  const LIMIT = 65536
  const now = performance.now.bind(performance)
  const denyNetwork = () => { throw new Error('Network access is disabled in the code runner.') }

  function restrictGlobals() {
    for (const name of ['Worker', 'SharedWorker', 'BroadcastChannel', 'WebSocket', 'WebTransport',
      'XMLHttpRequest', 'EventSource', 'RTCPeerConnection', 'postMessage', 'close', 'importScripts', 'fetch']) {
      Object.defineProperty(self, name, { value: denyNetwork, writable: false, configurable: false })
    }
  }

  function javascriptRunner(code, files) {
    const compile = (text, ...extra) => new Function(
      'input', 'readline', 'stdin', 'print', 'console', 'require', ...extra, '"use strict";\\n' + text,
    )
    const program = compile(code)
    return async text => {
      const lines = text.replace(/\\r\\n/g, '\\n').split('\\n')
      if (lines.at(-1) === '') lines.pop()
      let cursor = 0
      const input = () => lines[cursor++]
      let stdout = ''
      let stderr = ''
      function append(stream, args) {
        const line = args.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ') + '\\n'
        if (stream.length + line.length > LIMIT) throw new Error('Output exceeds 64 KiB.')
        return stream + line
      }
      const print = (...args) => { stdout = append(stdout, args) }
      const error = (...args) => { stderr = append(stderr, args) }
      const console = { log: print, info: print, debug: print, warn: error, error }
      const modules = new Map()
      function require(path) {
        let name = path.replace(/^\\.\\//, '')
        if (!name.endsWith('.js')) name += '.js'
        if (!Object.hasOwn(files, name)) throw new Error('Missing local module: ' + name)
        if (!modules.has(name)) {
          const mod = { exports: {} }
          modules.set(name, mod)
          compile(files[name], 'module', 'exports')(input, input, text, print, console, require, mod, mod.exports)
        }
        return modules.get(name).exports
      }
      const started = now()
      try {
        await program(input, input, text, print, console, require)
      } catch (err) {
        stderr = (stderr + String(err)).slice(-LIMIT)
      }
      return { stdout, stderr, ms: now() - started }
    }
  }

  async function pythonRunner(code, files, assets) {
    // Load the pinned runtime entirely from transferred bytes. The fixed virtual
    // base below is only an identifier for Pyodide's loader, never a remote URL.
    const base = 'https://runtime.invalid/'
    self.fetch = async url => {
      const name = String(url).slice(base.length)
      if (!String(url).startsWith(base) || !Object.hasOwn(assets, name)) denyNetwork()
      const type = name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'
      return new Response(assets[name], { headers: { 'Content-Type': type } })
    }
    for (const name of ['pyodide.js', 'pyodide.asm.js']) {
      new Function(new TextDecoder().decode(assets[name]))()
    }
    const py = await self.loadPyodide({ indexURL: base, jsglobals: Object.create(null) })
    const names = []
    for (const [name, content] of Object.entries(files)) {
      if (!/^[\\w.-]+$/.test(name) || name === '.' || name === '..') throw new Error('Use a plain file name: ' + name)
      py.FS.writeFile(name, content)
      if (name.endsWith('.py')) names.push(name.slice(0, -3))
    }
    const execute = py.runPython(\`
import io, sys, traceback, time

class LimitedOutput(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > \${LIMIT}:
            raise ValueError("Output exceeds 64 KiB.")
        return super().write(text)

def run(source, text, modules):
    old = sys.stdin, sys.stdout, sys.stderr
    out, err = LimitedOutput(), LimitedOutput()
    sys.stdin = io.TextIOWrapper(io.BytesIO(text.encode()), encoding='utf-8')
    sys.stdout, sys.stderr = out, err
    for name in modules:
        sys.modules.pop(name, None)
    message = ''
    started = time.perf_counter()
    try:
        exec(compile(source, 'main.py', 'exec'), {'__name__': '__main__', '__file__': 'main.py'})
    except SystemExit as e:
        if e.code:
            message = 'SystemExit: ' + str(e.code)
    except BaseException as e:
        message = ''.join(traceback.format_exception(type(e), e, e.__traceback__.tb_next))
    finally:
        elapsed = (time.perf_counter() - started) * 1000
        sys.stdin, sys.stdout, sys.stderr = old
    return out.getvalue(), (err.getvalue() + message)[-\${LIMIT}:], elapsed

run\`)
    return text => {
      const result = execute(code, text, names)
      try {
        const [stdout, stderr, ms] = result.toJs()
        return { stdout, stderr, ms }
      } finally {
        result.destroy()
      }
    }
  }

  self.addEventListener('message', async event => {
    const send = event.ports[0].postMessage.bind(event.ports[0])
    const { language, code, files, inputs, assets } = event.data
    try {
      let run
      if (language === 'python') {
        run = await pythonRunner(code, files, assets)
      } else {
        try {
          run = javascriptRunner(code, files)
        } catch (error) {
          for (const _ of inputs) send({ result: { stdout: '', stderr: String(error), ms: 0 } })
          return
        }
      }
      restrictGlobals()
      for (const text of inputs) {
        send({ ready: true })
        send({ result: await run(text) })
      }
    } catch (error) {
      send({ error: String(error).slice(-2048) })
    }
  }, { once: true })
})()
`,g=`// Executed in an opaque-origin frame. Only the parent's private port can carry results.
window.addEventListener('message', event => {
  if (event.source !== parent || event.ports.length !== 1) return
  const { workerSource, ...request } = event.data
  const port = event.ports[0]
  const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))
  try {
    const worker = new Worker(url)
    window.addEventListener('pagehide', () => worker.terminate(), { once: true })
    const channel = new MessageChannel()
    channel.port1.onmessage = message => port.postMessage(message.data)
    worker.onerror = error => port.postMessage({ error: error.message || 'Worker failed to start.' })
    worker.postMessage(request, [channel.port2, ...Object.values(request.assets)])
  } catch (error) {
    port.postMessage({ error: String(error) })
  } finally {
    URL.revokeObjectURL(url)
  }
}, { once: true })
`,b=["pyodide.js","pyodide.asm.js","pyodide.asm.wasm","python_stdlib.zip","pyodide-lock.json"];async function x(o){const d=await Promise.all(b.map(async e=>{const r=await fetch("/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/pyodide/"+e,{signal:o});if(!r.ok||r.headers.get("content-type")?.startsWith("text/html"))throw new Error("Python runtime unavailable. Reconnect to finish saving offline files.");return[e,await r.arrayBuffer()]}));return Object.fromEntries(d)}const T=`<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<script>${g}<\/script>`;async function E(o,d,e,r,p={}){if(r?.throwIfAborted(),!e.length)return[];if(o!=="javascript"&&o!=="python")throw new Error("Unsupported browser language");if(Object.keys(p).length>64||e.length>512||[...Object.values(p),d,...e].reduce((u,a)=>u+a.length,0)>4194304)throw new Error("Limit exceeded. Use at most 64 files, 512 cases and 4M characters per batch.");const i=new AbortController,f=()=>i.abort();r?.addEventListener("abort",f,{once:!0});const m=new MessageChannel,t=document.createElement("iframe");t.hidden=!0,t.title="Isolated code runner",t.sandbox.add("allow-scripts"),t.srcdoc=T;let l;const s=[];try{return await new Promise((u,a)=>{let c=0,y=0;const h=()=>{if(!c){a(new Error("Runner startup timed out. Check the offline runtime and try again."));return}for(s.push({stdout:"",stderr:"TLE: Time limit exceeded. Check loop and recursion limits.",ms:performance.now()-c});s.length<e.length;)s.push({stdout:"",stderr:"Skipped: previous test timed out.",ms:0});u(s)};l=setTimeout(h,6e4),i.signal.addEventListener("abort",()=>{a(new DOMException("Run cancelled","AbortError"))},{once:!0}),m.port1.onmessage=({data:n})=>{if(n.error){a(new Error(n.error));return}if(n.ready){clearTimeout(l),c=performance.now(),y||=c,l=setTimeout(h,Math.min(3e3,3e4-(c-y)));return}s.push(n.result),s.length===e.length&&u(s)},t.onload=async()=>{try{const n=o==="python"?await x(i.signal):{};i.signal.throwIfAborted(),t.contentWindow.postMessage({language:o,code:d,inputs:e,files:p,assets:n,workerSource:w},"*",[m.port2,...Object.values(n)])}catch(n){a(n)}},document.body.appendChild(t)})}finally{clearTimeout(l),r?.removeEventListener("abort",f),i.abort(),m.port1.close(),t.remove()}}export{E as r};
