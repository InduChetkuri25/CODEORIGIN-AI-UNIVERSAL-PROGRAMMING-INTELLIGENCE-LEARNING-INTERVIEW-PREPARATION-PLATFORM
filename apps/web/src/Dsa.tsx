import { useEffect, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { ArrowLeft, ArrowRight, Binary, CheckCircle2, ChevronLeft, ChevronRight, GitFork, Layers, Lightbulb, ListTree, Pause, Play, RotateCcw, Search, Workflow } from 'lucide-react'
import { topics, tracePrelude, type Topic } from '../../../packages/content/dsa'
import { runCode } from '../../../packages/runner'
import { Bookmark, complete, go, useCompleted, useStored } from './store'
import './dsa.css'

const collections = [...new Set(topics.map(t => t.group))]
const groupIcons = [Layers, Workflow, ListTree, GitFork, Binary]
const javascriptMode = [javascript()]
type Frame = {label: string, values: (string | number | null)[], active: number[]}

function parseTrace(stdout: string) {
  const lines = stdout.trim().split('\n')
  const output = lines.pop()?.trim() || ''
  if (lines.length > 500 || !lines.length || !output) {
    throw new Error('Call mark() between 1 and 500 times and end with a single print().')
  }
  const frames: Frame[] = lines.map(line => {
    const item = JSON.parse(line)
    if (typeof item?.label !== 'string' || !Array.isArray(item.values) || !Array.isArray(item.active) ||
        item.values.length > 50 || item.active.length > 50 ||
        !item.values.every((v: unknown) => v === null || typeof v === 'number' || typeof v === 'string')) {
      throw new Error('Each frame needs a label, up to 50 strings or numbers, and an array of active indices.')
    }
    return item
  })
  return {output, frames}
}

function TopicDetail({topic}: {topic: Topic}) {
  const [code, setCode] = useStored('dsa-code:' + topic.id, topic.code)
  const [submitted, setSubmitted] = useState(topic.code)
  const [trace, setTrace] = useState<ReturnType<typeof parseTrace>>()
  const [error, setError] = useState('')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [run, rerun] = useState(0)
  const completed = useCompleted('dsa')
  const position = topics.indexOf(topic)
  const next = topics[position + 1]
  const frame = trace?.frames[step]
  const last = (trace?.frames.length ?? 1) - 1
  const changed = submitted !== code

  useEffect(() => {
    const request = new AbortController()
    setAnswer('')
    setFeedback('')
    setTrace(undefined)
    setStep(0)
    setPlaying(false)
    setError('')
    runCode('javascript', tracePrelude + submitted, [''], request.signal).then(([result]) => {
      if (result.stderr) throw new Error(result.stderr)
      setTrace(parseTrace(result.stdout))
    }).catch(err => {
      if (!request.signal.aborted) setError(err.message)
    })
    return () => request.abort()
  }, [run, submitted])

  useEffect(() => {
    if (!playing) return
    if (step === last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setStep(s => s + 1), 950)
    return () => window.clearTimeout(timer)
  }, [playing, step, last])

  function jump(to: number) {
    setPlaying(false)
    setStep(to)
  }

  return <section className="dsa">
    <div className="page-head">
      <button className="btn secondary" onClick={() => go('dsa')}><ArrowLeft size={17}/> All topics</button>
      <Bookmark kind="dsa" id={topic.id} title={topic.title}/>
    </div>
    <h1>{topic.title}</h1>
    <p>{topic.description}</p>
    <div className="dsa-grid">
      <section className="card dsa-code">
        <div className="dsa-flex"><h2>JavaScript</h2>
          <button className="btn secondary" onClick={() => {
            setCode(topic.code)
            setSubmitted(topic.code)
            rerun(n => n + 1)
          }}><RotateCcw size={15}/> Reset</button>
        </div>
        <CodeMirror aria-label="JavaScript implementation" theme="dark" value={code} onChange={setCode}
          extensions={javascriptMode} maxHeight="400px" basicSetup={{foldGutter: false}}/>
        <p>Call <code>mark(label, values, activeIndices)</code> to show a step. End with one <code>print(value)</code>.</p>
        <button className="btn" onClick={() => {setSubmitted(code); rerun(n => n + 1)}}><Play size={15}/> Run trace</button>
      </section>
      <section className="card">
        <div className="dsa-flex">
          <h2>Step by step</h2>
          {trace && <span>{step + 1} / {trace.frames.length}</span>}
        </div>
        {changed && <p>Code edited. Run again to update the trace.</p>}
        {error ? <p role="alert">{error}</p> : trace && frame ? <>
          <div className="dsa-frame">
            <span aria-live="polite">{frame.label}</span>
            <div className="dsa-cells">
              {frame.values.map((value, i) => <div key={i} className={frame.active.includes(i) ? 'active' : ''}>
                <strong>{value ?? '∅'}</strong>
                <small>{i}</small>
              </div>)}
              {!frame.values.length && <span>Empty</span>}
            </div>
          </div>
          <input type="range" aria-label="Trace step" value={step} min={0} max={last} onChange={e => jump(Number(e.target.value))}/>
          <div className="dsa-flex">
            <button className="btn secondary" aria-label="Previous step" disabled={!step} onClick={() => jump(step - 1)}><ChevronLeft size={18}/></button>
            <button className="btn" onClick={() => {
              if (step === last) setStep(0)
              setPlaying(p => !p)
            }}>{playing ? <Pause size={15}/> : <Play size={15}/>}{playing ? 'Pause' : step === last ? 'Replay' : 'Play'}</button>
            <button className="btn secondary" aria-label="Next step" disabled={step === last} onClick={() => jump(step + 1)}><ChevronRight size={18}/></button>
          </div>
          <details><summary>Show output</summary><pre>{trace.output}</pre></details>
        </> : <p role="status">Running the example…</p>}
        <h3>Original algorithm</h3>
        <p>Time · {topic.time}<br/>Space · {topic.space}</p>
        <small>Analytical bounds exclude recording and rendering the trace.</small>
      </section>
    </div>
    <section className="card dsa-review">
      <div>
        <h2>Check your understanding</h2>
        <p>Easy · What value will the final print statement produce?</p>
        <form onSubmit={event => {
          event.preventDefault()
          if (!trace || changed) return
          if (answer.trim() !== trace.output) {
            setFeedback('Try again. Step through each change before the print statement.')
          } else if (submitted !== topic.code) {
            setFeedback('Correct for your edit. Reset and answer the original exercise to complete this topic.')
          } else {
            if (!completed.includes(topic.id)) complete('dsa', topic.id)
            setFeedback('Correct. Your prediction matches the executed program.')
          }
        }}>
          <input required aria-label="Predicted result" placeholder="Predicted result" value={answer} onChange={e => setAnswer(e.target.value)}/>
          <button className="btn" disabled={!trace || changed}>Check</button>
        </form>
        <p role="status">{feedback}</p>
      </div>
      <div>
        <h2>Interview prompts</h2>
        <p>Medium · {topic.extension}</p>
        <p>Hard · {topic.interview}</p>
        <div className="dsa-caution"><Lightbulb size={19}/><span>{topic.mistake}</span></div>
      </div>
    </section>
    <div className="dsa-flex">
      {completed.includes(topic.id) ? <span>✓ Prediction complete</span> : <span/>}
      <button className="btn" onClick={() => go('dsa', next?.id)}>{next?.title ?? 'All topics'} <ArrowRight size={18}/></button>
    </div>
  </section>
}

export default function Dsa({id}: {id?: string}) {
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const completed = useCompleted('dsa')
  const current = topics.find(t => t.id === id)
  if (current) return <TopicDetail topic={current} key={current.id}/>
  const matches = topics.filter(t => (!filter || t.group === filter) &&
    (t.title + ' ' + t.description).toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="dsa">
    <div className="page-head">
      <div>
        <h1>DSA Academy</h1>
        <p>Explore data structures and algorithms with editable, step-by-step examples.</p>
      </div>
      <strong>{topics.filter(t => completed.includes(t.id)).length} / {topics.length} predictions</strong>
    </div>
    <div className="dsa-filter">
      <label><Search size={18}/><input aria-label="Search topics" placeholder="Search topics" value={search} onChange={e => setSearch(e.target.value)}/></label>
      <select aria-label="Filter collection" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All collections</option>
        {collections.map(group => <option key={group}>{group}</option>)}
      </select>
    </div>
    {!matches.length && <p>No matching topics. Try another title or collection.</p>}
    {collections.map((group, i) => {
      const subset = matches.filter(t => t.group === group)
      const Icon = groupIcons[i]
      return subset.length ? <section key={group}>
        <h2 className="dsa-group"><Icon size={20}/>{group}</h2>
        <div className="dsa-list">
          {subset.map(t => <button key={t.id} className="card" onClick={() => go('dsa', t.id)}>
            <span><strong>{t.title}</strong><small>{t.time}</small></span>
            {completed.includes(t.id) ? <CheckCircle2 aria-label="Prediction complete" size={20}/> : <ChevronRight size={20}/>}
          </button>)}
        </div>
      </section> : null
    })}
  </section>
}
