import {Overlap} from './Overlap'
import { useEffect, useRef, useState } from 'react'
import CodeMirror, { EditorView } from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { javascript } from '@codemirror/lang-javascript'
import { vscodeDark } from '@uiw/codemirror-theme-vscode'
import {
  ArrowLeft, Check, CircleCheck, CircleX, Code2, Copy, Download, FileCode2, Flag, FlaskConical,
  Lightbulb, LoaderCircle, Play, Plus, RotateCcw, Square, Terminal, Trash2,
} from 'lucide-react'
import { runCode } from '../../../packages/runner/index'
import { generatedTests, problems, type Problem, type ProblemTest } from '../../../packages/content/problems'
import { Bookmark, api, complete, go, recordAttempt, useProfile, useStored } from './store'
import {
  Assistant, Profile, Reasoning, Timeline, diagnose, saveFile,
  type Language, type Result, type Snapshot,
} from './EditorTools'
import { Lab } from './EditorLab'
import './editor.css'

const syntax = {
  javascript: [javascript(), EditorView.lineWrapping],
  python: [python(), EditorView.lineWrapping],
}
const demos = {
  python: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet(input()))\n',
  javascript: 'function greet(name) {\n  return `Hello, ${name}!`;\n}\n\nconsole.log(greet(input()));\n',
}
const langName = { python: 'Python', javascript: 'JavaScript' }

export function Playground({ id, exam = false }: { id?: string; exam?: boolean }) {
  const [profile] = useProfile()
  const problem = problems.find(p => p.id === id)
  const preferred = profile.language.toLowerCase() === 'javascript' ? 'javascript' : 'python'
  const [language, setLanguage] = useState<Language>(id === 'python' || id === 'javascript' ? id : preferred)
  useEffect(() => {
    if (id === 'python' || id === 'javascript') setLanguage(id)
  }, [id])
  const workspace = (exam ? 'exam-' : '') + (problem?.id ?? 'scratch') + '-' + language
  return <div className="ed-page">
    {problem && <button className="ed-back" onClick={() => go('practice')}><ArrowLeft size={16}/> Practice arena</button>}
    <div className="page-head">
      <div className="ed-row">
        <h1>{problem?.title ?? 'Code playground'}</h1>
        {problem && <Bookmark kind="solve" id={problem.id} title={problem.title}/>}
      </div>
      <div className="ed-language" role="group" aria-label="Programming language">
        {(['python','javascript'] as Language[]).map(lang =>
          <button key={lang} aria-pressed={language===lang} onClick={() => setLanguage(lang)}>{langName[lang]}</button>)}
      </div>
    </div>
    {exam && <p className="ed-warning">Assessment mode restricts paste, hints and solution access here. It cannot monitor other tabs or devices.</p>}
    <Editor workspace={workspace} language={language} problem={problem} exam={exam} initialCode={problem?.starter[language] ?? demos[language]} stdin={problem?.tests[0].input ?? 'World'}/>
  </div>
}

type EditorProps = {
  language: Language
  workspace: string
  initialCode: string
  stdin?: string
  problem?: Problem
  exam?: boolean
  autoRun?: number
}

export function Editor(props: EditorProps) {
  return <Workspace key={props.workspace} {...props}/>
}

type Panel = 'Input' | 'Output' | 'Results' | 'Profiler' | 'Timeline' | 'Similarity' | 'Tutor' | 'Labs'
type TaskTab = 'Problem' | 'Think' | 'Hints' | 'Solution' | 'Notes'
type Checked = ProblemTest & Result & { passed: boolean }

function proposeCorrection(language: Language, program: string, failure: Checked) {
  const source = program.trimEnd()
  if (language === 'python') {
    if (/SyntaxError/.test(failure.stderr)) {
      return source.replace(/^(\s*(?:if|while)\s+\w+\s*)=(?!=)/m, '$1==')
    }
    if (/IndexError/.test(failure.stderr)) {
      return source.replace(/range\((\w+)\s*\+\s*1\)/, 'range($1)')
    }
    if (!failure.stdout.trim() && !failure.stderr) {
      return source.replace(/^(\w+)\s*$/m, 'print($1)')
    }
    return source.replace(/range\((\w+)\s*-\s*1\)/, 'range($1)')
  }
  if (/\b(?:if|while)\s*\(\s*\w+\s*=(?!=)/.test(source)) {
    return source.replace(/(\b(?:if|while)\s*\(\s*\w+\s*)=(?!=)/, '$1===')
  }
  if (!failure.stdout.trim() && !failure.stderr) {
    return source.replace(/\n(\w+);?$/, '\nconsole.log($1);')
  }
  return source.replace(/(for\s*\([^;]*;\s*\w+\s*)<=(\s*\w+(?:\.length)?\s*;)/, '$1<$2')
}

function Workspace({language, initialCode, workspace, problem, exam, stdin = '', autoRun = 0}:EditorProps) {
  const [profile, setProfile] = useProfile()
  const [code, setCode] = useStored('code:'+workspace, initialCode)
  const [input, setInput] = useStored('stdin:'+workspace, stdin)
  const [files, setFiles] = useStored<Record<string,string>>('files:'+workspace, {})
  const [snapshots, setSnapshots] = useStored<Snapshot[]>('timeline:'+workspace, [])
  const [hints, setHints] = useStored('hints:'+workspace, 0)
  const [viewed, setViewed] = useStored('viewed:'+workspace, false)
  const [reasoning, setReasoning] = useStored('reasoning:'+workspace, '')
  const [thinkFirst, setThinkFirst] = useStored('think-first:'+workspace, false)
  const [notes, setNotes] = useStored('notes:'+workspace, '')
  const [selected, setSelected] = useState('')
  const [taskTab, setTaskTab] = useState<TaskTab>('Problem')
  const [panel, setPanel] = useState<Panel>('Input')
  const [output, setOutput] = useState<Result>()
  const [checked, setChecked] = useState<Checked[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [variant, setVariant] = useState<ProblemTest>()
  const [lastRun, setLastRun] = useState('')
  const [lastSubmission, setLastSubmission] = useState('')
  const [correction, setCorrection] = useState('')
  const [correctionNote, setCorrectionNote] = useState('')
  const [start] = useState(Date.now)
  const job = useRef<AbortController | null>(null)
  const recorded = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const active = selected && Object.hasOwn(files,selected) ? selected : ''
  const suffix = language === 'python' ? '.py' : '.js'
  const mainFile = 'main'+suffix
  const text = active ? files[active] : code
  const locked = Boolean(problem && thinkFirst && reasoning.trim().length < 10)
  const source = JSON.stringify([code,files])
  const failures = checked.filter(test => !test.passed && !test.stderr.startsWith('Skipped:'))
  const mistake = failures.sort((a,b) => a.input.length - b.input.length)[0]
  const candidate = mistake && !exam && lastSubmission === source
    ? proposeCorrection(language, code, mistake) : ''
  const passed = checked.filter(test => test.passed).length
  const more: Panel[] = exam ? ['Profiler'] : ['Profiler', 'Timeline', 'Similarity', 'Tutor', 'Labs']
  const tabs: Panel[] = problem ? ['Input','Output','Results'] : ['Input','Output']
  const taskTabs: TaskTab[] = exam ? ['Problem','Think','Notes'] : ['Problem','Think','Hints','Solution','Notes']

  function snapshot(event: string, nextCode=code, nextFiles=files) {
    if (!profile.provenance || exam) return
    clearTimeout(recorded.current)
    const item = { at: Date.now(), event, code: nextCode, files: nextFiles, stdin: input }
    const append = () => setSnapshots(old => {
      const list = [...old.slice(-99), item]
      // Cap retained text as well as event count on devices with limited space.
      let size = 0
      for (let i = list.length-1; i >= 0; i--) {
        const entry = list[i]
        size += entry.code.length + entry.stdin.length + Object.values(entry.files).join('').length
        if (size > 600000) return list.slice(i+1)
      }
      return list
    })
    if (event === 'Edit') recorded.current = setTimeout(append, 600)
    else append()
  }

  function change(content: string) {
    if (active) {
      const next = {...files, [active]:content}
      setFiles(next)
      snapshot('Edit',code,next)
    } else {
      setCode(content)
      snapshot('Edit',content)
    }
  }

  useEffect(() => () => {
    job.current?.abort()
    clearTimeout(recorded.current)
  }, [])

  async function execute(inputs: string[], program = code, modules = files) {
    if (job.current || locked) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setError('')
    try {
      return await runCode(language, program, inputs, controller.signal, modules)
    } catch (err) {
      setError(controller.signal.aborted ? 'Execution stopped.' : err instanceof Error ? err.message : 'Execution failed.')
    } finally {
      job.current = null
      setBusy(false)
    }
  }

  async function run() {
    if (busy || locked) return
    setPanel('Output')
    setOutput(undefined)
    const results = await execute([input])
    if (!results) return
    setOutput(results[0])
    setLastRun(source + input)
    snapshot(results[0].stderr ? 'Run failed' : 'Run')
  }

  const auto = useRef(0)
  useEffect(() => {
    if (autoRun && auto.current !== autoRun) {
      auto.current = autoRun
      void run()
    }
  }, [autoRun])

  async function submit() {
    if (!problem || busy || locked) return
    setPanel('Results')
    setChecked([])
    setCorrection('')
    setCorrectionNote('')
    const suite = new Map<string,ProblemTest>()
    const additional = generatedTests(problem.id)
    for (const test of [...problem.tests, ...additional, ...(variant ? [variant] : [])]) suite.set(test.input,test)
    const tests = Array.from(suite.values())
    const results = await execute(tests.map(test => test.input))
    if (!results) return
    const checks = tests.map((test,i) => ({
      ...test, ...results[i],
      passed: !results[i].stderr && results[i].stdout.trimEnd() === test.expected.trimEnd(),
    }))
    setChecked(checks)
    setLastSubmission(source)
    const first = checks.filter(result => !result.passed && !result.stderr.startsWith('Skipped:'))
      .sort((a,b) => a.input.length - b.input.length)[0]
    const success = checks.length > 0 && checks.every(result => result.passed)
    if (success) complete('solve',problem.id)
    const issue = first && diagnose(first.stderr, code, first.stdout, first.expected)
    recordAttempt({
      id: problem.id, title: problem.title, language: langName[language], code, stdin:first?.input ?? input,
      passed:success, error:issue, hints, viewed, duration:Math.round((Date.now()-start)/1000),topic:problem.topic,
    })
    snapshot(success ? 'Tests passed' : 'Tests failed')
  }

  async function retestCorrection() {
    const results = await execute(checked.map(test => test.input), candidate)
    if (!results) return
    const pass = results.every((result,i) => !result.stderr && result.stdout.trimEnd() === checked[i].expected.trimEnd())
    setCorrection(pass ? candidate : '')
    setCorrectionNote(pass
      ? 'A rule-based edit passed all '+results.length+' local tests. Review the change before applying it.'
      : 'The proposed edit also failed. Try tracing the shortest failing case manually.')
  }

  async function generateVariant() {
    if (!problem) return
    const cases = generatedTests(problem.id, crypto.getRandomValues(new Uint32Array(1))[0])
      .filter(test => test.input !== input && !problem.tests.some(existing => existing.input === test.input))
    const result = await execute(cases.map(test=>test.input), problem.solution[language], {})
    if (!result) return
    const match = cases.find((test,index) => !result[index].stderr && result[index].stdout.trimEnd()===test.expected.trimEnd())
    if (!match) {
      setError('No new case could be validated. Try another sample.')
      return
    }
    setVariant(match)
    setInput(match.input)
    setPanel('Input')
  }

  function addFile() {
    const name = prompt('Module name, without extension', 'helper')
    if (name === null) return
    const file = name.endsWith(suffix)?name:name+suffix
    if (!/^[a-zA-Z_]\w*\.(js|py)$/.test(file) || file===mainFile || Object.hasOwn(files,file)) {
      setError('Choose a unique module name using letters, digits and underscores. Start with a letter or underscore.')
      return
    }
    setFiles({...files,[file]:''})
    setSelected(file)
    setError('')
  }

  function removeFile() {
    if (active && confirm('Delete '+active+' from this workspace?')) {
      const next = {...files}
      delete next[active]
      setFiles(next)
      setSelected('')
    }
  }

  function importImages(data: DataTransfer) {
    const images = Array.from(data.files).filter(f=>f.type.startsWith('image/'))
    if (!images.length) return false
    window.dispatchEvent(new CustomEvent('import-images',{detail:images}))
    return true
  }

  return <div className={'ed-shell'+(problem?' ed-split':'')}
    onPasteCapture={e => {if (exam || importImages(e.clipboardData)) {e.preventDefault();e.stopPropagation()}}}
    onDropCapture={e => {if (exam || importImages(e.dataTransfer)) {e.preventDefault();e.stopPropagation()}}}
    onDragOver={e => {if (exam || e.dataTransfer.types.includes('Files')) e.preventDefault()}}>
    {problem && <section className="card ed-detail">
      <div className="ed-tabs">
        {taskTabs.map(tab => <button key={tab} aria-pressed={tab===taskTab} onClick={() => {
          setTaskTab(tab)
          if (tab==='Solution') setViewed(true)
        }}>{tab}</button>)}
      </div>
      <div className="ed-body ed-stack">
        {taskTab === 'Problem' && <>
          <div className="ed-row"><span className="ed-chip">{problem.difficulty}</span><strong>{problem.topic}</strong></div>
          <p className="ed-lead">{problem.description}</p>
          <div><h3>Input</h3><p>{problem.input}</p></div>
          <div><h3>Output</h3><p>{problem.output}</p></div>
          <div><h3>Constraints</h3><p>{problem.constraints}</p></div>
          <div>
            <h3>Example</h3>
            <div className="ed-sample">
              <div>Input<pre>{problem.tests[0].input}</pre></div>
              <div>Output<pre>{problem.tests[0].expected}</pre></div>
            </div>
          </div>
          <label className="ed-row"><input type="checkbox" checked={thinkFirst} onChange={e => {
            setThinkFirst(e.target.checked)
            if (e.target.checked) setTaskTab('Think')
          }}/> Reasoning first</label>
          {!exam && <Report problem={problem}/>}
        </>}
        {taskTab === 'Think' && <Reasoning workspace={workspace} problem={problem} value={reasoning} onChange={setReasoning}/>}
        {taskTab === 'Hints' && !exam && <>
          <h3>Step-by-step hints</h3>
          <p>Each hint costs 10 points of your independent practice score. Current maximum · {Math.max(0,100-hints*10)} / 100</p>
          {problem.hints.slice(0,hints).map((hint,i)=><div key={i}><strong>Hint {i+1}</strong><p>{hint}</p></div>)}
          {hints < problem.hints.length && <button className="btn secondary" onClick={()=>setHints(hints+1)}><Lightbulb size={16}/> Reveal hint {hints+1}</button>}
        </>}
        {taskTab === 'Solution' && !exam && <>
          <h3>Reference solution</h3>
          <p>{problem.explanation}</p>
          <p>Time {problem.time} · Space {problem.space}</p>
          <pre className="ed-code">{problem.solution[language]}</pre>
          <button className="btn secondary" onClick={()=>{
            if (code===initialCode || confirm('Replace your main file with the reference solution?')) {
              setSelected('')
              setCode(problem.solution[language])
              snapshot('Loaded reference',problem.solution[language])
            }
          }}>Load into editor</button>
          <details><summary>Compare with {language==='python'?'JavaScript':'Python'}</summary><pre className="ed-code">{problem.solution[language==='python'?'javascript':'python']}</pre></details>
        </>}
        {taskTab === 'Notes' && <label>My notes<textarea className="ed-text" rows={12} value={notes} onChange={e=>setNotes(e.target.value)}/></label>}
      </div>
    </section>}
    <section className="card ed-work">
      <div className="ed-window">
        <div className="ed-toolbar">
          <div className="ed-row">
            <Code2 size={17}/><strong>{langName[language]}</strong>
          </div>
          <div className="ed-row">
            {busy ? <button className="ed-stop" onClick={()=>job.current?.abort()}><Square size={14}/> Stop</button> : <>
              <button className="ed-run" disabled={locked} onClick={run} title="Run main file (Ctrl + Enter)"><Play size={14} fill="currentColor"/> Run</button>
              {problem && <button className="ed-submit" disabled={locked} onClick={submit}><FlaskConical size={15}/> Run tests</button>}
            </>}
          </div>
        </div>
        <div className="ed-filebar">
          <div className="ed-files">
            {['', ...Object.keys(files)].map(file => <button key={file} aria-pressed={active===file} onClick={()=>setSelected(file)}><FileCode2 size={14}/>{file || mainFile}</button>)}
            <button aria-label="New file" title="New file" onClick={addFile} disabled={Object.keys(files).length>=64}><Plus size={17}/></button>
          </div>
          <div className="ed-actions">
            {active && <button aria-label="Delete file" title="Delete file" onClick={removeFile}><Trash2 size={15}/></button>}
            {!exam && <button aria-label="Copy code" title="Copy code" onClick={async()=>{
              try {
                await navigator.clipboard.writeText(text)
                setCopied(true)
                setTimeout(()=>setCopied(false),1800)
              } catch {setError('Clipboard unavailable. Select your code and copy it manually.')}
            }}>{copied?<Check size={15}/>:<Copy size={15}/>}</button>}
            <button aria-label="Download file" title="Download file" onClick={()=>saveFile(active || mainFile,text)}><Download size={15}/></button>
            <button aria-label="Reset file" title="Reset file" onClick={()=>{if(confirm('Reset '+(active || mainFile)+' and discard its edits?')) change(active?'':initialCode)}}><RotateCcw size={15}/></button>
          </div>
        </div>
        {locked && <div className="ed-warning">Write at least 10 characters about your approach in <button onClick={()=>setTaskTab('Think')}>Think</button> to unlock the editor.</div>}
        <div onKeyDown={e=>{if((e.ctrlKey || e.metaKey) && e.key==='Enter'){e.preventDefault();void run()}}}>
          <CodeMirror key={active} value={text} onChange={change} height={problem?'345px':'285px'} theme={vscodeDark}
            editable={!locked} extensions={syntax[language]} indentWithTab={false} placeholder={'Write '+langName[language]+' code…'}
            aria-label={active || mainFile} basicSetup={{foldGutter:false,highlightActiveLine:true,searchKeymap:true}}/>
        </div>
        <div className="ed-status"><span>{active?'Run starts '+mainFile:'Browser runtime'}</span><span>{text.split('\n').length} lines</span></div>
      </div>
      <div className="ed-tabs">
        {tabs.map(name => <button key={name} aria-pressed={panel===name} onClick={()=>setPanel(name)}>{name==='Output'&&<Terminal size={16}/>}{name}</button>)}
        <select aria-label="Editor tools" value={more.includes(panel)?panel:''} onChange={event=>setPanel(event.target.value as Panel)}>
          <option value="" disabled>Tools</option>
          {more.map(tool=><option key={tool}>{tool}</option>)}
        </select>
      </div>
      <div className="ed-body ed-stack" aria-live="polite">
        {busy && <span className="ed-row"><LoaderCircle className="ed-spin" size={17}/> Running {langName[language]}…</span>}
        {error && <pre className="ed-issue" role="alert">{error}</pre>}
        {panel === 'Input' && <>
          <div className="ed-row">
            <strong>Standard input</strong>
            {problem && <button className="ed-action" onClick={()=>setInput(problem.tests[0].input)}>Use example</button>}
          </div>
          <textarea className="ed-text" rows={3} aria-label="Standard input" placeholder="One input per line" value={input} onChange={e=>setInput(e.target.value)}/>
          {variant && input===variant.input && <div>New practice case · Expected <code>{variant.expected}</code></div>}
          <p>{language==='python'?'Read lines with input(). Import helper.py with import helper.':'Read lines with input() or readline(). Load local modules with require("./helper.js").'}</p>
        </>}
        {panel==='Output' && (output ? <>
          {source+input!==lastRun && <p>Code or input changed since this run.</p>}
          <strong className={output.stderr?'ed-red':'ed-green'}>{output.stderr?'Execution error':'Finished'} · {output.ms.toFixed(2)} ms</strong>
          {output.stdout && <pre className="ed-code">{output.stdout}</pre>}
          {!output.stdout && !output.stderr && <p>No output was printed.</p>}
          {output.stderr && <><pre className="ed-issue">{output.stderr}</pre>{!exam&&<p>{diagnose(output.stderr, code,output.stdout)}</p>}</>}
        </> : !busy && !error && <p>Run the main file to see its output.</p>)}
        {panel==='Results' && (checked.length ? <>
          {lastSubmission!==source && <p>Code changed since this submission.</p>}
          <strong className={mistake?'ed-red':'ed-green'}>{passed} of {checked.length} tests passed</strong>
          {!mistake && <p>Passed the local suite.{!exam && !viewed && ' Independent practice score: '+Math.max(0,100-hints*10)+'/100.'} Results cover only these executed cases.</p>}
          {mistake && <>
            <strong>Shortest failing input tested</strong>
            <Failure item={mistake}/>
            {!exam && <p>{diagnose(mistake.stderr,code,mistake.stdout,mistake.expected)}</p>}
            <div className="ed-row">
              <button className="ed-action" onClick={()=>{setInput(mistake.input);setPanel('Input')}}>Retry this input</button>
              {!exam && <button className="ed-action" disabled={busy || locked} onClick={generateVariant}>Practice a new case</button>}
            </div>
          </>}
          {checked.map((item,index)=><details key={index}><summary>
            {item.passed?<CircleCheck className="ed-green" size={16}/>:<CircleX className="ed-red" size={16}/>} Case {index+1} · {item.stderr.startsWith('Skipped:')?'Skipped':item.ms.toFixed(2)+' ms'}
          </summary><Failure item={item}/></details>)}
        </> : !busy && <p>Run tests to check your solution against saved and generated cases.</p>)}
        {panel==='Results' && candidate && candidate!==code.trimEnd() && <>
          <button className="ed-action" disabled={busy || locked} onClick={retestCorrection}>Try an automatic fix and retest</button>
          {correctionNote && <p>{correctionNote}</p>}
          {correction && <><pre className="ed-code">{correction}</pre>
            <button className="btn secondary" onClick={() => {
              setCode(correction)
              setSelected('')
              setViewed(true)
              snapshot('Applied automatic fix',correction)
            }}>Apply tested change</button>
          </>}
        </>}
        {panel==='Profiler' && <Profile run={inputs=>execute(inputs)} busy={busy || locked} problem={problem}/>}
        {!exam && panel==='Timeline' && <>
          <label className="ed-row"><input type="checkbox" checked={profile.provenance} onChange={e=>{
            clearTimeout(recorded.current)
            setProfile({...profile,provenance:e.target.checked})
          }}/> Record local edits and runs in all practice workspaces</label>
          <p>Keeps up to 100 snapshots or 600,000 characters per workspace. Edits are sampled after a pause. Export includes code and stdin.</p>
          <Timeline snapshots={snapshots} restore={entry=>{
            if(confirm('Replace all files and stdin with this snapshot?')){
              setCode(entry.code)
              setFiles(entry.files)
              setInput(entry.stdin)
              setSelected('')
            }
          }} clear={()=>{clearTimeout(recorded.current);setSnapshots([])}}/>
        </>}
        {!exam && panel==='Similarity' && <Overlap source={code} language={language}/>}
        {!exam && panel==='Tutor' && <Assistant language={language} code={code} problem={problem} workspace={workspace}/>}
        {!exam && panel==='Labs' && <Lab language={language} run={(program, inputs)=>execute(inputs,program,{})} busy={busy || locked}/>}
      </div>
    </section>
  </div>
}

function Failure({item}: {item:Checked}) {
  return <div className="ed-stack">
    <div>Input<pre className="ed-code">{item.input}</pre></div>
    <div>Expected<pre className="ed-code">{item.expected || '(empty)'}</pre></div>
    <div>Actual<pre className="ed-code">{item.stdout || '(empty)'}</pre></div>
    {item.stderr && <pre className="ed-issue">{item.stderr}</pre>}
  </div>
}

function Report({problem}: {problem:Problem}) {
  const [message,setMessage] = useStored('report:'+problem.id,'')
  const [status,setStatus] = useState('')
  const [busy,setBusy] = useState(false)
  async function send() {
    setBusy(true)
    try {
      await api('/reports','POST',{problemId:problem.id,message})
      setStatus('Report sent.')
      setMessage('')
    } catch(e) {
      setStatus((e instanceof Error?e.message:'Could not send.')+' Your draft is saved here.')
    } finally {setBusy(false)}
  }
  return <details><summary><Flag size={14}/> Report an issue</summary>
    <textarea className="ed-text" value={message} maxLength={1000} rows={3} aria-label="Report" placeholder="What is wrong with this problem?" onChange={e=>setMessage(e.target.value)}/>
    <button className="ed-action" onClick={send} disabled={busy || message.trim().length<5}>Send report</button>
    <p role="status">{status}</p>
  </details>
}
