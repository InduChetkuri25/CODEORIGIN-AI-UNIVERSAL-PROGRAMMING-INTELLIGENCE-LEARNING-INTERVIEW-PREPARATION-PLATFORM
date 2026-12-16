import workerSource from './sandbox.js?raw'
import bridgeSource from './bridge.js?raw'

export type RunResult = { stdout: string; stderr: string; ms: number }
export type Language = 'javascript' | 'python'

const PYTHON_ASSETS = [
  'pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json',
]
const CASE_TIMEOUT = 3000
const BATCH_TIMEOUT = 30000
const STARTUP_TIMEOUT = 60000
const MAX_INPUT = 4 * 1024 * 1024

async function pythonAssets(signal: AbortSignal) {
  const entries = await Promise.all(PYTHON_ASSETS.map(async name => {
    const response = await fetch(import.meta.env.BASE_URL+'pyodide/' + name, { signal })
    if (!response.ok || response.headers.get('content-type')?.startsWith('text/html')) {
      throw new Error('Python runtime unavailable. Reconnect to finish saving offline files.')
    }
    return [name, await response.arrayBuffer()] as const
  }))
  return Object.fromEntries(entries)
}

// No application-origin access. User code is sent only as data to the worker.
// The worker inherits this document's CSP, including the prohibition on network requests.
const bridgeHTML = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<script>${bridgeSource}</script>`

export async function runCode(
  language: Language,
  code: string,
  inputs: string[],
  signal?: AbortSignal,
  files: Record<string, string> = {},
): Promise<RunResult[]> {
  signal?.throwIfAborted()
  if (!inputs.length) return []
  if (language !== 'javascript' && language !== 'python') throw new Error('Unsupported browser language')
  if (Object.keys(files).length > 64 || inputs.length > 512 ||
      [...Object.values(files), code, ...inputs].reduce((size, s) => size + s.length, 0) > MAX_INPUT) {
    throw new Error('Limit exceeded. Use at most 64 files, 512 cases and 4M characters per batch.')
  }
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  const channel = new MessageChannel()
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.title = 'Isolated code runner'
  frame.sandbox.add('allow-scripts')
  frame.srcdoc = bridgeHTML
  let timer: ReturnType<typeof setTimeout> | undefined
  const results: RunResult[] = []
  try {
    return await new Promise<RunResult[]>((resolve, reject) => {
      let caseStart = 0
      let batchStart = 0
      const timeout = () => {
        if (!caseStart) {
          reject(new Error('Runner startup timed out. Check the offline runtime and try again.'))
          return
        }
        results.push({ stdout: '', stderr: 'TLE: Time limit exceeded. Check loop and recursion limits.', ms: performance.now() - caseStart })
        while (results.length < inputs.length) {
          results.push({ stdout: '', stderr: 'Skipped: previous test timed out.', ms: 0 })
        }
        resolve(results)
      }
      timer = setTimeout(timeout, STARTUP_TIMEOUT)
      controller.signal.addEventListener('abort', () => {
        reject(new DOMException('Run cancelled', 'AbortError'))
      }, { once: true })
      channel.port1.onmessage = ({ data }) => {
        if (data.error) {
          reject(new Error(data.error))
          return
        }
        if (data.ready) {
          clearTimeout(timer)
          caseStart = performance.now()
          batchStart ||= caseStart
          timer = setTimeout(timeout, Math.min(CASE_TIMEOUT, BATCH_TIMEOUT - (caseStart - batchStart)))
          return
        }
        results.push(data.result)
        if (results.length === inputs.length) resolve(results)
      }
      frame.onload = async () => {
        try {
          const assets = language === 'python' ? await pythonAssets(controller.signal) : {}
          controller.signal.throwIfAborted()
          frame.contentWindow!.postMessage(
            { language, code, inputs, files, assets, workerSource },
            '*', [channel.port2, ...Object.values(assets)],
          )
        } catch (error) {
          reject(error)
        }
      }
      document.body.appendChild(frame)
    })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
    controller.abort()
    channel.port1.close()
    frame.remove()
  }
}
