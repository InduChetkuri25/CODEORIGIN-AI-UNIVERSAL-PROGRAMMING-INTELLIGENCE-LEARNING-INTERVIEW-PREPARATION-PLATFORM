import { useState } from 'react'
import { Play, Server } from 'lucide-react'
import CodeMirror, { EditorView } from '@uiw/react-codemirror'
import { vscodeDark } from '@uiw/codemirror-theme-vscode'
import { api, useSession, useStored } from './store'
import './admin.css'

const starters: Record<string, string> = {
  Java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n    }\n}',
  C: '#include <stdio.h>\n\nint main(void) {\n    puts("Hello, world!");\n    return 0;\n}',
  'C++': '#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!" << std::endl;\n}',
  'C#': 'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, world!");\n    }\n}',
  TypeScript: 'const message: string = "Hello, world!";\nconsole.log(message);',
  Go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, world!")\n}',
  Rust: 'fn main() {\n    println!("Hello, world!");\n}',
  Kotlin: 'fun main() {\n    println("Hello, world!")\n}',
  Swift: 'print("Hello, world!")',
  Ruby: 'puts "Hello, world!"',
  PHP: '<?php\necho "Hello, world!\\n";',
  Scala: 'object Main extends App {\n    println("Hello, world!")\n}',
  R: 'cat("Hello, world!\\n")',
  Dart: 'void main() {\n    print("Hello, world!");\n}',
  Lua: 'print("Hello, world!")',
  Perl: 'print "Hello, world!\\n";',
  Bash: 'echo "Hello, world!"',
  Julia: 'println("Hello, world!")',
  Haskell: 'main = putStrLn "Hello, world!"',
  Elixir: 'IO.puts("Hello, world!")',
  Erlang: '-module(main).\n-export([main/0]).\nmain() -> io:format("Hello, world!~n").',
  Groovy: 'println "Hello, world!"',
  'Objective-C': '#include <stdio.h>\nint main(void) {\n    puts("Hello, world!");\n}',
  'Visual Basic': 'Module Program\n    Sub Main()\n        System.Console.WriteLine("Hello, world!")\n    End Sub\nEnd Module',
  SQLite: "SELECT 'Hello, world!';",
}
type Result = { stdout: string, stderr: string, exitCode: number | null }
const extensions = [EditorView.lineWrapping]

export default function ServerEditor({language}: {language: string}) {
  return <Session key={language} language={language}/>
}

function Session({language}: {language: string}) {
  const {user} = useSession()
  const [code, setCode] = useStored('server:' + language, starters[language] ?? '')
  const [stdin, setStdin] = useStored('server-input:' + language, '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>()
  const [consent, setConsent] = useState(false)

  async function run() {
    setBusy(true)
    setError('')
    setResult(undefined)
    try {
      setResult(await api<Result>('/run', 'POST', { language, code, stdin }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The server could not run this code.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="server-editor">
    <div className="page-head"><h1>{language} editor</h1></div>
    <div className="card">
      <h2><Server size={18}/> Online runner</h2>
      <p>Your draft is saved on this device. Running it requires an account and an internet connection.</p>
      <CodeMirror value={code} onChange={setCode} theme={vscodeDark} height="300px"
        aria-label={language + ' source'} readOnly={busy} extensions={extensions}/>
      <label>Standard input
        <textarea disabled={busy} rows={3} value={stdin} onChange={e => setStdin(e.target.value)} spellCheck={false}/>
      </label>
      <label className="run-permission">
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>
        I agree to send this code and input to the configured Piston service for execution.
      </label>
      {!user && <p role="status">Sign in before running code on the server.</p>}
      <button className="btn" disabled={!user || !consent || !code.trim() || busy} onClick={run}>
        <Play size={16}/> {busy ? 'Running…' : 'Run on server'}
      </button>
      {error && <p role="alert">{error}</p>}
      {result && <div aria-live="polite">
        <h3>Last run · {result.exitCode === null ? 'Process stopped' : 'Exit code ' + result.exitCode}</h3>
        <pre>{result.stdout || 'No standard output.'}</pre>
        {result.stderr && <><h3>Standard error</h3><pre>{result.stderr}</pre></>}
      </div>}
    </div>
  </section>
}
