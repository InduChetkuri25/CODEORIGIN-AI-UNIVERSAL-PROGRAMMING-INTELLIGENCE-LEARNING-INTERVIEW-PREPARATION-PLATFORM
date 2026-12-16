import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { ArrowRight, BrainCircuit, CheckCircle2, ChevronRight, Clock3, Code2, Download, FileText, GitBranch, MessageSquareText, Mic, Play, Plus, Target, Trash2, Volume2 } from 'lucide-react'
import { codeFollowup, companies, evaluate, questionsFor, roles, type Question, type Round } from '../../../packages/content/interview'
import { problems, type Problem } from '../../../packages/content/problems'
import { runCode, type Language } from '../../../packages/runner'
import { commitLocal, complete, download, go, isOnline, recordAttempt, useProfile, useStored } from './store'
import './interview.css'

const rounds = [
  {name:'Technical', icon:BrainCircuit, detail:'Explain a design decision and defend the trade-offs.'},
  {name:'Coding', icon:Code2, detail:'Solve a timed challenge with an implementation follow-up.'},
  {name:'HR & STAR', icon:MessageSquareText, detail:'Structure a story about your experience and impact.'},
  {name:'System design', icon:GitBranch, detail:'Map components on a whiteboard and discuss resilience.'},
  {name:'Aptitude', icon:Target, detail:'Check placement readiness with a numerical diagnostic.'}
] as const

type Box = {x:number, y:number, label:string}
type Board = {nodes:Box[], edges:[number,number][]}
type Result = {passed:number, total:number, error?:string}
type Session = {
  kind:Round, role:string, company:string, minutes:number, start:number,
  questions:Question[], index:number, answers:string[], board:Board,
  problemId:string, language:Language, code:string, result?:Result
}
type Report = Session & {end:number}
const editors = {python:[python()],javascript:[javascript()]}
const blankBoard:Board = {nodes:[], edges:[]}
const timeString = (seconds:number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0')

function Diagram({board, update}: {board:Board, update?:(value:Board)=>void}) {
  const [label,setLabel] = useState('')
  const [source,setSource] = useState<number>()
  const drag = useRef<{x:number,y:number,idx:number}|undefined>(undefined)
  const {nodes,edges} = board
  function move(idx:number,x:number,y:number) {
    update?.({...board,nodes:nodes.map((node,i) => i === idx
      ? {...node,x:Math.max(17,Math.min(83,x)),y:Math.max(10,Math.min(90,y))}
      : node)})
  }
  function dragNode(e:PointerEvent<HTMLButtonElement>,idx:number) {
    const current = drag.current
    if (!current || current.idx !== idx) return
    const rect = e.currentTarget.parentElement!.getBoundingClientRect()
    move(idx,100 * (e.clientX - rect.left - current.x) / rect.width,100 * (e.clientY - rect.top - current.y) / rect.height)
  }
  function keyMove(e:KeyboardEvent, idx:number) {
    if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    move(idx,nodes[idx].x + (e.key==='ArrowLeft'?-3:e.key==='ArrowRight'?3:0),
      nodes[idx].y + (e.key==='ArrowUp'?-3:e.key==='ArrowDown'?3:0))
  }
  return <div className="iv-whiteboard">
    <h3>Design whiteboard</h3>
    {update && <>
      <p>Drag boxes or use arrow keys. Select two boxes to add or remove a connection.</p>
      <form className="iv-row" onSubmit={e => {
        e.preventDefault()
        if (!label.trim() || nodes.length >= 12) return
        update({...board,nodes:[...nodes,{label:label.trim(),x:18 + (nodes.length % 3) * 32,y:14 + Math.floor(nodes.length / 3)*24}]})
        setLabel('')
      }}>
        <input aria-label="Component name" placeholder="Component name" maxLength={22} value={label} onChange={e => setLabel(e.target.value)}/>
        <button className="btn secondary" disabled={!label.trim() || nodes.length >= 12}><Plus size={15}/> Add</button>
        <button type="button" className="btn secondary" disabled={!nodes.length} onClick={() => {
          setSource(undefined)
          update({nodes:nodes.slice(0,-1),edges:edges.filter(edge => !edge.includes(nodes.length - 1))})
        }}>Undo box</button>
      </form>
    </>}
    <div className="iv-canvas">
      <svg aria-hidden="true" width="100%" height="100%">
        {edges.map(([a,b]) => <line key={a+'-'+b} x1={nodes[a].x+'%'} y1={nodes[a].y+'%'} x2={nodes[b].x+'%'} y2={nodes[b].y+'%'} stroke="currentColor" strokeWidth="2"/>)}
      </svg>
      {nodes.map(({x,y,label},i) => <button key={i} aria-pressed={source===i} disabled={!update}
        style={{left:x+'%',top:y+'%'}}
        onKeyDown={e => keyMove(e,i)}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const rect=e.currentTarget.getBoundingClientRect()
          drag.current={idx:i,x:e.clientX - rect.left - rect.width/2,y:e.clientY - rect.top - rect.height/2}
        }} onPointerMove={e => dragNode(e,i)} onPointerUp={() => drag.current=undefined}
        onPointerCancel={() => drag.current=undefined}
        onClick={() => {
          if (source===undefined) return setSource(i)
          if (source!==i) {
            const other = edges.filter(edge => !(edge.includes(source) && edge.includes(i)))
            update?.({...board,edges:other.length===edges.length ? [...edges,[source,i]] : other})
          }
          setSource(undefined)
        }}>{label}</button>)}
    </div>
    {edges.length>0 && <small>{edges.map(([a,b]) => nodes[a].label+' ↔ '+nodes[b].label).join(' · ')}</small>}
  </div>
}

type Recognition = {
  start():void, abort():void, lang:string,
  onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>}) => void) | null,
  onerror:(event:{error:string})=>void, onend:()=>void
}

function Voice({question, append}:{question:string,append:(text:string)=>void}) {
  const [error,setError] = useState('')
  const [listening,setListening] = useState(false)
  const active = useRef<Recognition | null>(null)
  const speech = window as Window & {SpeechRecognition?:new()=>Recognition,webkitSpeechRecognition?:new()=>Recognition}
  const Recognizer = speech.SpeechRecognition ?? speech.webkitSpeechRecognition
  useEffect(() => () => {
    if (active.current) {
      active.current.onresult=null
      active.current.abort()
    }
    window.speechSynthesis?.cancel()
  },[])
  function dictate() {
    if (!Recognizer || !isOnline()) return
    if (listening) {
      active.current?.abort()
      return
    }
    setError('')
    try {
      const session = new Recognizer()
      session.lang='en-IN'
      session.onresult=e => append(e.results[0][0].transcript)
      session.onend=() => setListening(false)
      session.onerror=e => {
        if(e.error!=='aborted') setError('Dictation unavailable ('+e.error+'). Type your answer instead.')
      }
      active.current=session
      session.start()
      setListening(true)
    } catch {
      setError('Dictation could not start. Check your browser settings.')
    }
  }
  return <div className="iv-voice">
    <small>Browser speech may send the prompt or audio to the browser provider. Choose a speech control to consent. Typing works offline.</small>
    <div className="iv-row">
      <button className="btn secondary" disabled={!window.speechSynthesis || !isOnline()} onClick={() => {
        window.speechSynthesis.cancel()
        const utterance=new SpeechSynthesisUtterance(question)
        utterance.onerror=() => setError('Speech output unavailable. Read the prompt above.')
        window.speechSynthesis.speak(utterance)
      }}><Volume2 size={16}/> Read aloud</button>
      <button className="btn secondary" onClick={dictate} disabled={!Recognizer || !isOnline()}><Mic size={16}/>{listening?'Stop':'Dictate'}</button>
    </div>
    {(!Recognizer || !isOnline()) && <small>Dictation requires a supported browser and a connection.</small>}
    {error && <p role="alert">{error}</p>}
  </div>
}

function CoachingReview() {
  const [kind,setKind] = useState<'Resume'|'Project'>('Resume')
  const [text,setText] = useState('')
  const [review,setReview] = useState(false)
  return <div className="iv-panel card">
    <div className="iv-line">
      <h2>Resume & project review</h2>
      <select aria-label="Review type" value={kind} onChange={e => {
        setKind(e.target.value as typeof kind)
        setReview(false)
        setText('')
      }}><option>Resume</option><option>Project</option></select>
    </div>
    <p>Paste an excerpt without personal details. This keyword checklist runs on this device. The text is discarded when you leave.</p>
    <textarea aria-label="Review text" rows={6} value={text} onChange={e => {setText(e.target.value); setReview(false)}} placeholder={kind==='Resume'?'Share a resume bullet…':'Describe your project…'}/>
    <button className="btn secondary" onClick={() => setReview(true)} disabled={!text.trim()}><FileText size={16}/> Review {kind.toLowerCase()}</button>
    {review && <ul className="iv-checklist" aria-live="polite">{evaluate(kind,text).map(c => <li key={c.label}>
      <strong>{c.label}</strong> · {c.found?'Keyword found. Check the claim for accuracy.':c.suggestion}
    </li>)}</ul>}
  </div>
}

function InterviewCode({problem,session,change}:{problem:Problem,session:Session,change:(patch:Partial<Session>)=>void}) {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(),[])
  async function assess() {
    setError('')
    setBusy(true)
    const request = new AbortController()
    controller.current=request
    try {
      const outputs = await runCode(session.language,session.code,problem.tests.map(t=>t.input),request.signal)
      if (request.signal.aborted || Date.now() >= session.start + session.minutes*60000) return
      let passed=0
      let failure:string|undefined
      problem.tests.forEach((test,i)=>{
        const response=outputs[i]
        if (!response.stderr && response.stdout.trim()===test.expected.trim()) passed++
        else if(!failure) failure='Input\n'+test.input+'\nExpected\n'+test.expected+'\nObserved\n'+(response.stderr||response.stdout||'(empty output)').slice(0,1800)
      })
      const result={passed,total:problem.tests.length,error:failure}
      recordAttempt({id:problem.id,title:problem.title,language:session.language,code:session.code,
        stdin:problem.tests[0].input,passed:passed===result.total,error:failure,hints:0,viewed:false,
        duration:Date.now()-session.start,topic:problem.topic})
      change({result})
    } catch (err) {
      if (!request.signal.aborted) setError((err as Error).message)
    } finally {setBusy(false)}
  }
  return <div>
    <p>{problem.input}<br/>{problem.output}<br/>{problem.constraints}</p>
    <div className="iv-sample"><pre>Sample input{'\n'}{problem.tests[0].input}</pre><pre>Expected{'\n'}{problem.tests[0].expected}</pre></div>
    <div className="iv-code">
      <CodeMirror theme="dark" extensions={editors[session.language]} value={session.code} minHeight="240px"
        readOnly={busy} onChange={code=>change({code,result:undefined})}/>
    </div>
    <button className="btn secondary" disabled={busy} onClick={assess}><Play size={15}/>{busy?'Running…':'Run tests'}</button>
    {error && <p role="alert">{error}</p>}
    {session.result && <div role="status">
      <p>{session.result.passed} / {session.result.total} tests passed</p>
      {session.result.error && <pre>{session.result.error}</pre>}
    </div>}
  </div>
}

function Active({session, change, finish}:{session:Session,change:(patch:Partial<Session>)=>void,finish:()=>void}) {
  const deadline=session.start + session.minutes*60000
  const [now,setNow]=useState(Date.now)
  const left=Math.max(0,Math.ceil((deadline-now)/1000))
  const [paste,setPaste]=useState(false)
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),500)
    return ()=>window.clearInterval(timer)
  },[])
  useEffect(()=>{if(left===0) finish()},[left,finish])
  const {index,questions,kind}=session
  const current=questions[index]
  const challenge=kind==='Coding' ? problems.find(p=>p.id===session.problemId):undefined
  const writingCode=Boolean(challenge && index===1)
  const assessment=kind==='Aptitude' || kind==='Coding'
  const [title]=rounds.filter(r=>r.name===kind)
  function answer(text:string){
    change({answers:session.answers.map((value,i)=>i===index?text:value)})
  }
  function next(){
    if(index===questions.length-1) return finish()
    const following=questions.slice()
    if(writingCode && challenge) following[index+1]={text:codeFollowup(session.code.replace(challenge.starter[session.language],''))}
    change({questions:following, index:index+1})
    window.scrollTo(0,0)
  }
  return <div className="iv" onPasteCapture={event=>{
    if(assessment){event.preventDefault();event.stopPropagation();setPaste(true)}
  }} onDropCapture={event=>{if(assessment){event.preventDefault();event.stopPropagation();setPaste(true)}}}>
    <div className="iv-line">
      <h1>{title.name} interview</h1>
      <strong className="iv-clock" role="timer"><Clock3 size={18}/> {timeString(left)}</strong>
    </div>
    <p>{kind==='Aptitude'?'Placement diagnostic':session.role+' · '+session.company} · Question {index+1} of {questions.length}</p>
    <progress aria-label="Interview progress" value={index+1} max={questions.length}/>
    <section className="iv-panel card">
      {assessment && <p className="iv-note">Assessment mode hides hints and solutions and blocks paste in this session. It cannot monitor other tabs or tools.</p>}
      {paste && <p role="alert">Paste and drag-in are disabled for this assessment.</p>}
      {challenge && index<2 && <div><h2>{challenge.title}</h2><p>{challenge.description}</p></div>}
      <h2>{current.text}</h2>
      {kind==='System design' && <Diagram board={session.board} update={board=>change({board})}/>}
      {writingCode && challenge ? <InterviewCode session={session} change={change} problem={challenge}/> : <>
        <textarea aria-label="Your response" inputMode={kind==='Aptitude'?'decimal':'text'} rows={kind==='Aptitude'?2:6}
          value={session.answers[index]} onChange={e=>answer(e.target.value)} placeholder={kind==='Aptitude'?'Enter a number':'Write your response…'}/>
        {kind!=='Aptitude' && <Voice key={index} question={current.text} append={text=>answer((session.answers[index]+' '+text).trim())}/>}
      </>}
      <div className="iv-line">
        <button className="btn secondary" onClick={finish}>End early</button>
        <button className="btn" disabled={writingCode ? !session.result : !session.answers[index].trim()} onClick={next}>
          {index===questions.length-1?'View report':'Next question'} <ArrowRight size={16}/>
        </button>
      </div>
    </section>
  </div>
}

function correct(q:Question, text:string) {
  return text.trim().length>0 && Number(text)===q.answer
}

function Feedback({report,close}:{report:Report,close:()=>void}) {
  const {kind,questions,answers,result}=report
  const rubric=evaluate(kind,answers.join(' '))
  const challenge=kind==='Coding' ? problems.find(p=>p.id===report.problemId):undefined
  const mistakes=questions.filter((q,i)=>!correct(q,answers[i]))
  const practice=kind==='Aptitude'
    ? mistakes.map(q=>q.reason)
    : rubric.filter(c=>!c.found).map(c=>c.suggestion)
  if (challenge && (!result || result.passed!==result.total)) practice.unshift('Revisit '+challenge.title+' and test each boundary case.')
  return <div className="iv">
    <div className="iv-line">
      <h1>Interview report</h1>
      <button className="btn secondary" onClick={close}>All interviews</button>
    </div>
    <p>{kind} · {report.role} · {report.company} · {timeString(Math.floor((report.end-report.start)/1000))} elapsed</p>
    <section className="iv-panel card">
      {kind==='Aptitude' ? <h2>{questions.length-mistakes.length} / {questions.length} correct</h2> : <>
        <h2>{kind==='HR & STAR'?'STAR structure':'Thinking aloud'}</h2>
        <p>Local keyword checks highlight cues across your answers. They cannot judge accuracy or interview readiness.</p>
        <div className="iv-row">
          {rubric.map(row=><span className="iv-chip" key={row.label}>{row.label} · {row.found?'cue found':'review'}</span>)}
        </div>
      </>}
      {challenge && <>
        <h3>{challenge.title}</h3>
        <p>{result ? result.passed+' / '+result.total+' tests passed' : 'No submission tested for this version.'}</p>
        {result?.error && <pre>{result.error}</pre>}
        <details><summary>View your code</summary><pre>{report.code}</pre></details>
        <button className="btn secondary" onClick={()=>go('solve',challenge.id)}>Practice again</button>
      </>}
      <h3>Follow-up plan</h3>
      <ul className="iv-checklist">{practice.length
        ? practice.map(step=><li key={step}>{step}</li>)
        : <li>Repeat the round in less time. Explain your reasoning aloud, then compare your two transcripts.</li>}
      </ul>
    </section>
    <section className="iv-panel card">
      <h2>Your responses</h2>
      {questions.map((question,i)=> <div key={i} className="iv-transcript">
        <strong>{question.text}</strong>
        {challenge && i===1 ? <p>See the code section above.</p> : <p>{answers[i]||'No response'}</p>}
        {kind==='Aptitude' && <p>{correct(question,answers[i])?'Correct':'Review'} · {question.answer}. {question.reason}</p>}
      </div>)}
      {report.board.nodes.length>0 && <Diagram board={report.board}/>}
      <button className="btn secondary" onClick={()=>download('interview-'+report.start+'.json',{...report,practice})}>
        <Download size={16}/> Export report
      </button>
    </section>
  </div>
}

export default function Interview() {
  const [profile]=useProfile()
  const [kind,setKind]=useState<Round>('Technical')
  const [role,setRole]=useState(Object.hasOwn(roles,profile.career)?profile.career:'Software Engineer')
  const [company,setCompany]=useState('General')
  const [minutes,setMinutes]=useState(15)
  const [language,setLanguage]=useState<Language>(profile.language==='JavaScript'?'javascript':'python')
  const [problem,setProblem]=useState(problems[0])
  const [session,setSession]=useStored<Session|null>('local:interview',null)
  const [reports,setReports]=useStored<Report[]>('local:interviewReports',[])
  const [report,setReport]=useState<Report>()
  const active=useRef<number|undefined>(undefined)
  function start(){
    const questions=questionsFor(kind,role,company)
    const start=Date.now()
    active.current=undefined
    setSession({kind,role,company,minutes,start,questions,index:0,answers:questions.map(()=>''),board:blankBoard,
      problemId:problem.id,language,code:kind==='Coding'?problem.starter[language]:''})
    window.scrollTo(0,0)
  }
  const [saveState,setSaveState]=useState('')
  async function finish(){
    if (!session || active.current===session.start) return
    active.current=session.start
    const record={...session,end:Math.min(Date.now(),session.start+session.minutes*60000)}
    setSaveState('Saving interview…')
    try {
      await commitLocal({interviewReports:[record,...reports].slice(0,20), interview:null})
    } catch {
      setSaveState('Free up space and retry saving this interview.')
      return
    }
    setSaveState('')
    if(session.answers.every((value,i)=>session.kind==='Coding'&&i===1 ? Boolean(session.result) : Boolean(value.trim()))) {
      complete('interview',session.kind)
    }
    setReport(record)
    window.scrollTo(0,0)
  }
  if(saveState) return <section className="card pad stack">
    <h1>Interview</h1><p role="status">{saveState}</p>
    {saveState.startsWith('Free') && <button className="btn" onClick={()=>{active.current=undefined;void finish()}}>Retry</button>}
  </section>
  if(session) return <Active session={session} change={patch=>setSession(s=>s?{...s,...patch}:null)} finish={finish}/>
  if(report) return <Feedback report={report} close={()=>setReport(undefined)}/>
  return <section className="iv">
    <h1>Interview prep</h1>
    <p>Choose a timed practice round. Get a private report and a follow-up plan on this device.</p>
    <div className="iv-choices" aria-label="Select a round">
      {rounds.map(({name,detail,icon:Icon})=><button key={name} className="iv-choice card" aria-pressed={kind===name} onClick={()=>setKind(name)}>
        <span className="iv-line"><Icon size={24}/>{kind===name && <CheckCircle2 size={18}/>}</span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </button>)}
    </div>
    <div className="iv-grid">
      <section className="iv-panel card">
        <h2>{kind} round</h2>
        {kind==='Coding' ? <>
          <label>Challenge<select value={problem.id} onChange={e=>setProblem(problems.find(p=>p.id===e.target.value)!)}>
            {problems.map(p=><option key={p.id} value={p.id}>{p.title} · {p.difficulty}</option>)}
          </select></label>
          <label>Language<select value={language} onChange={e=>setLanguage(e.target.value as Language)}>
            <option value="python">Python</option><option value="javascript">JavaScript</option>
          </select></label>
        </> : kind==='Aptitude' ? <p>{questionsFor(kind,role,company).length} numerical questions covering proportions, counting, rates and probability.</p> : <>
          <label>Role<select value={role} onChange={e=>setRole(e.target.value)}>{Object.keys(roles).map(r=><option key={r}>{r}</option>)}</select></label>
          <label>Company scenario<select value={company} onChange={e=>setCompany(e.target.value)}>{Object.keys(companies).map(c=><option key={c}>{c}</option>)}</select></label>
          <small>Original practice scenarios. Employers have no affiliation with these questions.</small>
        </>}
        <label>Time limit<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>
          {[5,10,15,20,30,45,60].map(m=><option key={m} value={m}>{m} minutes</option>)}
        </select></label>
        <p>Answers save locally. The timer continues if you leave.</p>
        <div className="iv-row">
          <button className="btn" onClick={start}>Start interview <ArrowRight size={16}/></button>
          {kind==='Coding' && <button className="btn secondary" onClick={()=>go('exam',problem.id)}>Exam editor</button>}
        </div>
      </section>
      <CoachingReview/>
    </div>
    <section className="iv-panel card">
      <h2>Interview history</h2>
      {!reports.length?<p>Complete your first interview to see a review here.</p>:<>
        <p>Your 20 most recent reports stay on this device. Export any report to keep it.</p>
        {reports.map(r=><div className="iv-history" key={r.start}>
          <button className="iv-line" onClick={()=>{setReport(r);window.scrollTo(0,0)}}>
            <span><strong>{r.kind}</strong><small>{r.role} · {new Date(r.end).toLocaleString()}</small></span>
            <ChevronRight size={18}/>
          </button>
          <button className="btn secondary" aria-label={'Delete '+r.kind+' report'} onClick={()=>setReports(list=>list.filter(item=>item.start!==r.start))}><Trash2 size={16}/></button>
        </div>)}
      </>}
    </section>
  </section>
}
