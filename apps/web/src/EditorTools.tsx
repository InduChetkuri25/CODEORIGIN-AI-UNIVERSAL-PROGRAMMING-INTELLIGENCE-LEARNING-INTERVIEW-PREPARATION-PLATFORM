import { exportText } from './exportText'
import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Download, History, Play, RotateCcw, Trash2 } from 'lucide-react'
import type { Problem } from '../../../packages/content/problems'
import { askTutor, useStored } from './store'

export type Language = 'python' | 'javascript'
export type Result = { stdout: string; stderr: string; ms: number }
export type Snapshot = {
  at: number
  code: string
  files: Record<string, string>
  stdin: string
  event: string
}

export function saveFile(name: string, text: string) {
  exportText(name,text,'text/plain;charset=utf-8')
}

export function diagnose(error: string, source: string, actual: string, expected?: string) {
  if (/Skipped:/.test(error)) return 'Skipped · Resolve the preceding failure and retry.'
  if (/TLE:|timeout|timed out/i.test(error)) return 'TLE · Check loop termination and recursion base cases. Try a smaller input before retesting the bound.'
  if (/MemoryError|out of memory|MLE:/i.test(error)) return 'MLE · Reduce allocations. Iterate over a range or stream values instead of building a large list.'
  if (/OverflowError|overflow/i.test(error)) return 'Overflow · Check the size and precision of intermediate values, especially powers and products.'
  if (/IndentationError|TabError/.test(error)) return 'CE · Indentation groups Python statements. Indent the body of each block consistently with spaces.'
  if (/SyntaxError/.test(error) && /\b(if|while)\b[^\n]*[^=!<>]=[^=]/.test(source)) return 'CE · Assignment vs comparison. Use == in Python or === in JavaScript to compare values.'
  if (/SyntaxError|CE:/.test(error)) return 'CE · Check the syntax at the reported line and the one before it. Match quotes and brackets.'
  if (/IndexError|out of bounds/i.test(error)) return 'RE · Invalid index. A collection of size n ends at index n − 1. Check bounds before accessing a neighbor.'
  if (/ZeroDivisionError|division by zero/.test(error)) return 'RE · The divisor is zero. Handle empty groups and check the divisor before division.'
  if (/EOFError/.test(error)) return 'RE · Input exhausted. Compare the number of input reads with the supplied lines.'
  if (/NameError|ReferenceError/.test(error)) return 'RE · A name is unavailable in this scope. Check spelling and define it before its first use.'
  if (/TypeError|ValueError/.test(error)) return 'RE · Check the type of each input. Convert a numeric string before doing arithmetic.'
  if (/RecursionError|Maximum call stack/.test(error)) return 'RE · Check that each recursive call approaches a base case, or replace deep recursion with an explicit stack.'
  if (error) return 'RE · A runtime error interrupted execution. Inspect the error and isolate the failing expression.'
  if (expected === undefined) return ''
  if (actual.trim().replace(/\s+/g,' ') === expected.trim().replace(/\s+/g,' ')) return 'Format · Match spaces and line breaks exactly. Remove prompts and diagnostic prints.'
  if (actual.trim() && expected.trim() && Math.abs(Number(actual) - Number(expected)) === 1) return 'WA · Possible off-by-one error. Trace the first and last iterations and check inclusive bounds.'
  if (/def .+\(.*=\s*(\[\]|\{\})/.test(source)) return 'WA · Possible mutable default. Python reuses the same object between calls. Use None and create the list or dictionary inside the function.'
  if (/\b(\w+)\s*=\s*(\w+)\s*;?\s*\n\s*\1\.(push|append|sort|reverse)\(/.test(source)) return 'WA · Possible reference vs copy confusion. Both names may point to one collection. Make a copy before modifying it.'
  if (/^(undefined|null|None|NaN|\[object Object\])$/.test(actual.trim())) return 'WA · Check the returned type and whether the function returns a value. Print the requested representation.'
  if (!actual.trim()) return 'WA · No output. Print the answer to standard output, including for empty and boundary inputs.'
  return 'WA · Wrong answer. Trace this input by hand, check the expected format and compare intermediate values.'
}

export function Timeline({ snapshots, restore, clear }: {
  snapshots: Snapshot[]
  restore: (snapshot: Snapshot) => void
  clear: () => void
}) {
  const [cursor, setCursor] = useState(Math.max(0, snapshots.length - 1))
  const [playing, setPlaying] = useState(false)
  const selected = Math.min(cursor, snapshots.length - 1)
  const snapshot = snapshots[selected]
  useEffect(() => {
    if (!playing) return
    if (selected >= snapshots.length - 1) {
      setPlaying(false)
      return
    }
    const handle = setTimeout(() => setCursor(selected + 1), 950)
    return () => clearTimeout(handle)
  }, [selected, snapshots.length, playing])
  if (!snapshot) return <p>Turn on edit recording to save snapshots here.</p>
  return <div className="ed-stack">
    <div className="ed-row">
      <button className="ed-action" disabled={snapshots.length < 2} onClick={() => {
        if (selected === snapshots.length - 1) setCursor(0)
        setPlaying(!playing)
      }}><Play size={15}/> {playing ? 'Pause' : 'Replay'}</button>
      <button className="ed-action" onClick={() => { setPlaying(false); restore(snapshot) }}><RotateCcw size={15}/> Restore</button>
      <button className="ed-action" onClick={() => saveFile('codeorigin-timeline.json', JSON.stringify(snapshots, null, 2))}><Download size={15}/> Export</button>
      <button className="ed-action" onClick={() => { if (confirm('Clear this local edit timeline?')) clear() }}><Trash2 size={15}/> Clear</button>
    </div>
    <input type="range" min="0" max={snapshots.length-1} value={selected} aria-label="Snapshot" onChange={e => {setPlaying(false);setCursor(Number(e.target.value))}} />
    <span><History size={14}/> {selected+1} / {snapshots.length} · {snapshot.event} · {new Date(snapshot.at).toLocaleString()}</span>
    <pre className="ed-code">{snapshot.code}</pre>
    {Object.entries(snapshot.files).map(([file, content]) => <details key={file}><summary>{file}</summary><pre className="ed-code">{content}</pre></details>)}
    <p>Snapshots include the source files and stdin. This editable record describes activity on this device. It cannot establish who wrote the code.</p>
  </div>
}

const repetitions = 3

export function Profile({ run, busy, problem }: {
  run: (inputs: string[]) => Promise<Result[] | undefined>
  busy: boolean
  problem?: Problem
}) {
  const [template, setTemplate] = useState('{n}')
  const [claim, setClaim] = useState('O(n)')
  const [measurements, setMeasurements] = useState<number[]>([])
  const [message, setMessage] = useState('')
  // For a problem, choose distinct sizes from its actual, in-bounds test inputs.
  const bySize = new Map<number,string>()
  for (const test of problem?.tests ?? []) {
    const n = parseInt(test.input, 10)
    if (n > 1) bySize.set(n, test.input)
  }
  const sizes = problem ? [...bySize.keys()].sort((a,b) => a-b) : [16,64,256,1024,4096]
  const peak = Math.max(0.01, ...measurements)
  const firstMeasured = measurements[0]
  const lastMeasured = measurements.at(-1)
  const ratio = sizes[sizes.length-1] / sizes[0]
  const logRatio = Math.log(sizes[sizes.length-1]) / Math.log(sizes[0])
  const factor = ({
    'O(1)':1, 'O(log n)':logRatio, 'O(n)':ratio, 'O(n log n)':ratio*logRatio, 'O(n²)':ratio*ratio,
  } as Record<string, number>)[claim]
  async function profile() {
    setMeasurements([])
    setMessage('')
    const inputs = sizes.flatMap(n => {
      const stdin = bySize.get(n) ?? template.replaceAll('{n}', String(n))
        .replaceAll('{list}', Array.from({length:n}, (_, i) => String(n-i)).join(' '))
      return Array<string>(repetitions).fill(stdin)
    })
    // Include one warm-up and ignore it in the growth comparison.
    const results = await run([inputs[0], ...inputs])
    if (!results) return
    const failure = results.find(r => r.stderr)
    if (failure) {
      setMessage(failure.stderr)
      return
    }
    setMeasurements(sizes.map((_,i) => results.slice(1 + repetitions*i, 1 + repetitions*(i+1))
      .map(result => result.ms).sort((a,b) => a-b)[1]))
  }
  return <div className="ed-stack">
    {problem ? <p>Profile your solution on saved test inputs of increasing size. Results include different input values as well as different sizes.</p> : <>
      <label>Input template<textarea className="ed-text" disabled={busy} value={template} rows={2} onChange={e => { setTemplate(e.target.value); setMeasurements([]) }} /></label>
      <p>Use <code>{'{n}'}</code> for the size or <code>{'{list}'}</code> for n descending integers separated by spaces. Your code must read this input for a meaningful comparison.</p>
    </>}
    <div className="ed-row">
      <label>Claimed growth <select value={claim} onChange={e => setClaim(e.target.value)}>{['O(1)','O(log n)','O(n)','O(n log n)','O(n²)'].map(v => <option key={v}>{v}</option>)}</select></label>
      <button className="btn" disabled={busy || sizes.length < 2 || !/\{(n|list)\}/.test(template)} onClick={profile}>Measure runtime</button>
    </div>
    {message && <pre className="ed-issue">{message}</pre>}
    {measurements.length > 0 && <>
      <strong>Median of {repetitions} runs per size</strong>
      {measurements.map((ms,i) => <div className="ed-bar" key={sizes[i]}>
        <span>n = {sizes[i]}</span><div><div style={{width: (100*ms/peak)+'%'}}/></div><span>{ms.toFixed(2)} ms</span>
      </div>)}
      <p>For a {Number(ratio.toFixed(2))}× increase in n, {claim} predicts roughly {Number(factor.toFixed(2))}× growth in its leading term. {firstMeasured > 0 && lastMeasured ? 'Measured ratio: '+(lastMeasured/firstMeasured).toFixed(2)+'×.' : 'A median was below timing resolution.'} Timing noise, I/O and interpreter overhead affect these samples. They cannot establish Big-O.</p>
    </>}
  </div>
}

export function Reasoning({workspace, problem, value, onChange}: {
  workspace:string
  problem:Problem
  value:string
  onChange:(value:string) => void
}) {
  const [mode,setMode] = useState<'plan'|'teach'>('plan')
  const [checked,setChecked] = useState(false)
  const [teaching,setTeaching] = useStored('feynman:'+workspace, '')
  const answer = mode === 'plan' ? value : teaching
  const terms = problem.topic.toLowerCase().split(/[^a-z]+/).filter(t => t.length > 3)
  const criteria: [string,boolean][] = [
    ['Name an operation or data structure.', /\b(return|compare|count|loop|iterate|add|scan|map|sort|search|pair|store|list|array|hash|sum|check|split)\w*\b/i.test(answer) || terms.some(t => answer.toLowerCase().includes(t.slice(0,4)))],
    ['Explain why this works.', /\b(because|so|since|therefore|ensures?|guarantees?|invariant|hence)\b/i.test(answer)],
    ['Give an example or edge case.', /\b(example|case|empty|duplicate|negative|zero|single|boundary|when|if)\b/i.test(answer) || /\d/.test(answer)],
    mode === 'plan' ? ['Estimate time or space.', /O\s*\(|linear|quadratic|constant|logarithmic|complexity/i.test(answer)] : ['Make an analogy.', /\b(like|imagine|think of|similar to|analogy|suppose)\b/i.test(answer)],
  ]
  return <div className="ed-stack">
    <div className="ed-row">{(['plan','teach'] as const).map(key => <button key={key} className="ed-action" aria-pressed={mode===key} onClick={() => {setChecked(false);setMode(key)}}>{key==='plan'?'My approach':'Feynman mode'}</button>)}</div>
    <label>{mode === 'plan'?'How will you solve this and why?':'I’m confused. Can you explain this with an everyday example?'}
      <textarea className="ed-text" rows={6} value={answer} onChange={e => {setChecked(false);if(mode === 'plan') onChange(e.target.value); else setTeaching(e.target.value)}} />
    </label>
    <button className="btn secondary" disabled={!answer.trim()} onClick={() => setChecked(true)}>Check explanation</button>
    {checked && <><strong>{criteria.filter(([,ok])=>ok).length} / {criteria.length} checklist items detected</strong>
      {criteria.map(([title,ok]) => <div className="ed-row" key={title}>{ok?<CheckCircle2 size={16}/>:<ArrowRight size={16}/>} {title}</div>)}
      <p>English keyword check only. The explanation score is independent of code correctness.</p></>}
  </div>
}

export function Assistant({ code, language, problem, workspace }: {
  code:string; language:Language; problem?:Problem; workspace:string
}) {
  const [intent, setIntent] = useState('Review my code')
  const [level, setLevel] = useState('Beginner')
  const [style, setStyle] = useState('Use descriptive names, simple loops and short comments.')
  const [answer, setAnswer] = useStored('editor-advice:'+workspace, '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    setBusy(true)
    setError('')
    const prompt = [intent+' in '+language+'.', 'Preserve any starter signatures and boilerplate. Label suggested code as untested.',
      'Audience: '+level+'. '+style, problem?.description, 'Source:', code].join('\n')
    try {
      setAnswer(await askTutor(prompt))
    } catch(e) {
      setError(e instanceof Error?e.message:'The assistant could not be reached.')
    } finally {
      setBusy(false)
    }
  }
  return <div className="ed-stack">
    <div className="ed-row">
      <select aria-label="Task" value={intent} onChange={e => setIntent(e.target.value)}>
        {['Review my code','Explain my code','Suggest a fix','Translate to '+(language==='python'?'JavaScript':'Python')+' from the following language','Write a complete solution'].map(action => <option key={action}>{action}</option>)}
      </select>
      <select aria-label="Style level" value={level} onChange={e => setLevel(e.target.value)}>
        {['Beginner','Intermediate','Advanced','Competitive','Professional'].map(level => <option key={level}>{level}</option>)}
      </select>
    </div>
    <label>Requirements and style<textarea className="ed-text" rows={3} value={style} onChange={e => setStyle(e.target.value)}/></label>
    <p>This sends your main file, task and style to the configured tutoring service. Remove private data first. Run any suggested changes yourself to check them.</p>
    <button className="btn" disabled={busy || !code.trim()} onClick={send}>{busy?'Waiting for reply…':'Send code for help'}</button>
    {error && <p role="alert">{error}</p>}
    {answer && <details open><summary>Last saved reply</summary><pre className="ed-code">{answer}</pre></details>}
  </div>
}
