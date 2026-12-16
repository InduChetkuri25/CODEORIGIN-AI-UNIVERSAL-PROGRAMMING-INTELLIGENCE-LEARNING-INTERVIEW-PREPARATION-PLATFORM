import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronRight, Circle, CodeXml,
  Download, GraduationCap, Languages, ListChecks, MessageSquareText, NotebookPen, Search,
  Square, Volume2,
} from 'lucide-react'
import { lessons, levels, type Lesson } from '../../../packages/content/lessons'
import { askTutor, Bookmark, complete, download, go, useCompleted, useProfile, useStored } from './store'
import { Editor } from './Editor'
import '@fontsource/noto-sans-telugu/400.css'
import '@fontsource/noto-sans-devanagari/400.css'
import './academy.css'

const languages = [...new Set(lessons.map(lesson => lesson.language))]
const explanations = ['Simple English', 'Technical English', 'Telugu', 'Hindi', 'Mixed']
const stages = ['Concept', 'Example', 'Check understanding', 'Practice', 'Notes'] as const
type Stage = typeof stages[number]
const commands = [
  'Next question', 'Explain again', 'Another example', 'Show output',
  'Explain this line', 'Make it easier', 'Harder question', 'Revise previous topics',
  'Interview questions', 'Test my understanding',
]

function Directory() {
  const [profile] = useProfile()
  const [filter, setFilter] = useStored('learning-track', '')
  const [level, setLevel] = useState('')
  const [query, setQuery] = useState('')
  const completed = useCompleted('learn')
  const selected = languages.includes(filter) ? filter : languages.includes(profile.language) ? profile.language : 'Python'
  const course = lessons.filter(item => item.language === selected)
  const passed = course.filter(item => completed.includes(item.id)).length
  const next = course.find(item => !completed.includes(item.id))
  const visible = (query ? lessons : course).filter(item =>
    (!level || item.level === Number(level)) &&
    [item.language, item.title, item.topic, item.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  function open(lesson: Lesson) {
    setFilter(lesson.language)
    go('learn', lesson.id)
  }
  return <section className="academy">
    <div className="page-head">
      <div><h1>Learning academy</h1><p>{lessons.length} lessons across {languages.length} tracks</p></div>
      <label className="ac-search"><Search size={18}/><input type="search" placeholder="Search all lessons" aria-label="Search all lessons"
        value={query} onChange={event => setQuery(event.target.value)}/></label>
    </div>
    <div className="ac-filters">
      <label>Track
        <select value={selected} onChange={event => {setFilter(event.target.value);setQuery('');setLevel('')}}>
          {languages.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label>Level
        <select value={level} onChange={event => setLevel(event.target.value)}>
          <option value="">All levels</option>
          {levels.map((name, index) => <option key={name} value={index+1}>{index+1} · {name}</option>)}
        </select>
      </label>
      <button className="btn secondary" onClick={() => download(selected+'-lessons.json', {version:1, lessons:course})}>
        <Download size={16}/> Save {selected} lessons
      </button>
    </div>
    {!query && <div className="card ac-progress">
      <div className="ac-course-symbol"><CodeXml size={32}/></div>
      <div className="ac-grow">
        <div className="ac-line"><h2>{selected}</h2><span>{passed} of {course.length} complete</span></div>
        <progress value={passed} max={course.length} aria-label={selected+' progress'}/>
        <p>{!['Python','JavaScript'].includes(selected) ? 'Reading track · Example snippets and a knowledge check' : 'Interactive track · Runs on this device'}</p>
      </div>
      <button className="btn" onClick={() => open(next || course[0])}>{next ? passed ? 'Continue' : 'Start learning' : 'Review'} <ArrowRight size={17}/></button>
    </div>}
    {query && <p role="status">{visible.length} matches across all tracks</p>}
    {!visible.length && <div className="card ac-panel">
      <h2>No matching lessons</h2><p>Try a different topic or level.</p>
      <button className="btn secondary" onClick={() => {setLevel('');setQuery('')}}>Clear filters</button>
    </div>}
    {levels.map((name, index) => {
      const group = visible.filter(item => item.level === index+1)
      if (!group.length) return null
      return <section className="ac-group" key={name}>
        <h2><span>Level {index+1}</span>{name}</h2>
        <div className="card">
          {group.map(item => <div key={item.id} className="ac-entry">
            <button className="ac-open" onClick={() => open(item)}>
              {completed.includes(item.id)
                ? <CheckCircle2 size={21} className="ac-done" aria-label="Completed"/>
                : <Circle size={20} className="ac-pending"/>}
              <span className="ac-grow"><strong>{item.title}</strong>
                <small>{query ? item.language : item.topic} · {item.language === 'Python' || item.language === 'JavaScript' ? 'Code lab' : 'Reading'}</small></span>
              <ChevronRight size={18}/>
            </button>
            <Bookmark kind="learn" id={item.id} title={item.title}/>
          </div>)}
        </div>
      </section>
    })}
  </section>
}

function ReadAloud({text, language}:{text:string, language:string}) {
  const [reading, setReading] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => () => window.speechSynthesis?.cancel(), [text])
  function speak() {
    if (reading) {
      speechSynthesis.cancel()
      setReading(false)
      return
    }
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith(language))
    if (!voice) {
      setMessage('No local voice is installed for this language.')
      return
    }
    const speech = new SpeechSynthesisUtterance(text)
    speech.voice = voice
    speech.lang = voice.lang
    speech.onend = () => setReading(false)
    speech.onerror = () => {setReading(false);setMessage('Voice playback stopped.')}
    setReading(true)
    setMessage('')
    speechSynthesis.speak(speech)
  }
  if (!window.speechSynthesis) return null
  return <div className="ac-row">
    <button className="ac-link" onClick={speak}>{reading ? <Square size={15}/> : <Volume2 size={17}/>}{reading ? 'Stop reading' : 'Read aloud on device'}</button>
    <small role="status">{message}</small>
  </div>
}

function Explain({lesson, simple}:{lesson:Lesson, simple:boolean}) {
  const [profile] = useProfile()
  const [translation, setTranslation] = useStored('ai:translation:'+lesson.id+':'+profile.explanation, '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const local = profile.explanation === 'Telugu' ? lesson.te : profile.explanation === 'Hindi' ? lesson.hi :
    profile.explanation === 'Mixed' ? [lesson.te, lesson.hi].filter(Boolean).join(' ') : ''
  const needsTranslation = !local && ['Telugu', 'Hindi', 'Mixed'].includes(profile.explanation)
  const technical = profile.explanation === 'Technical English'
  const basic = lesson.description.split('. ')[0].replace(/\.$/, '') + '.'
  const text = local || translation || (simple ? basic : lesson.description)
  const speechLanguage = local || translation ? profile.explanation === 'Hindi' ? 'hi' : 'te' : 'en'

  async function translate() {
    setPending(true)
    setError('')
    const target = profile.explanation === 'Mixed' ? 'mixed Telugu, Hindi and English' : profile.explanation
    try {
      const result = await askTutor('Explain in '+target+' using original programming terms. '+lesson.language+' · '+lesson.description+' '+lesson.use)
      setTranslation(result)
    } catch (err) {
      setError((err as Error).message+' English notes remain available.')
    } finally {
      setPending(false)
    }
  }
  return <>
    <div className="ac-line"><h2>{simple ? 'In one step' : 'The idea'}</h2><ReadAloud text={text} language={speechLanguage}/></div>
    <p className="ac-language" lang={profile.explanation === 'Mixed' ? undefined : speechLanguage}>{text}</p>
    {needsTranslation && !translation && <>
      <p>This lesson has English notes. Requesting {profile.explanation} sends the lesson text to your configured tutor.</p>
      <button className="btn secondary" disabled={pending} onClick={translate}>{pending ? 'Requesting…' : 'Request translation'}</button>
      {error && <p role="status">{error}</p>}
    </>}
    {(local || translation) && profile.explanation === 'Mixed' && <p>{lesson.description}</p>}
    <h3>Where it helps</h3><p>{lesson.use}</p>
    {technical && <><h3>Syntax and rules</h3>
      <pre className="ac-code">{lesson.code}</pre><p>{lesson.lines.map(line=>line[1]).join(' ')}</p></>}
    <aside className="ac-note"><strong>Common mistake</strong><p>{lesson.mistake}</p>
      <strong>How to fix it</strong><p>{lesson.correction}</p></aside>
  </>
}

function Check({lesson, harder, onContinue}:{lesson:Lesson, harder:boolean, onContinue:()=>void}) {
  const [choice, setChoice] = useState('')
  const [response, setResponse] = useState('')
  const [history, setHistory] = useStored<{at:number, correct:boolean, harder:boolean}[]>('checks:'+lesson.id, [])
  const [question, answer, ...others] = lesson.quiz
  const options = [...others]
  options.splice(lesson.title.length % (others.length+1), 0, answer)
  const line = lesson.lines.findLast(([code]) => /[a-zA-Z]{3}/.test(code)) || lesson.lines[0]
  const tokens = line[0].match(/[a-zA-Z_][a-zA-Z_0-9]{2,}/g) || [line[0]]
  const missing = tokens.reduce((longest, item) => item.length > longest.length ? item : longest)
  const expected = harder ? missing : answer
  const correct = response === expected
  return <form onSubmit={event => {
    event.preventDefault()
    if (!choice.trim()) return
    setResponse(choice.trim())
    setHistory([...history.slice(-49), {at:Date.now(), correct:choice.trim() === expected, harder}])
    if (choice.trim() === expected && !harder) complete('learn', lesson.id)
  }}>
    <h2>{harder ? 'Recall the missing code' : 'Check your understanding'}</h2>
    {harder ? <>
      <p>{line[1]}</p><pre className="ac-code">{line[0].replace(missing,'___')}</pre>
      <label>Missing term, exactly as written<input value={choice} onChange={e => {setChoice(e.target.value);setResponse('')}} autoComplete="off"/></label>
    </> : <fieldset className="ac-options">
      <legend>{question}</legend>
      {options.map(item => <label key={item} className={choice === item ? 'selected' : ''}>
        <input type="radio" name="answer" value={item} checked={choice === item} onChange={() => {setChoice(item);setResponse('')}}/>
        {item}
      </label>)}
    </fieldset>}
    <div role="status">{response && <aside className="ac-note">
      <strong>{correct ? harder ? 'Correct.' : 'Correct. Lesson completed.' : 'Try again.'}</strong>
      <p>{harder ? line[1] : correct ? lesson.description : lesson.correction}</p>
      {!correct && <p>Extra practice · {lesson.exercise}</p>}
    </aside>}</div>
    <div className="ac-actions">
      {correct ? <button type="button" className="btn" onClick={onContinue}>Continue <ArrowRight size={16}/></button>
        : <button type="submit" className="btn" disabled={!choice.trim()}>Check answer</button>}
      <small>{history.filter(h => h.harder === harder).length} attempts on this check</small>
    </div>
  </form>
}

function Detail({lesson}:{lesson:Lesson}) {
  const [profile, setProfile] = useProfile()
  const [notes, setNotes] = useStored('notes:lesson-'+lesson.id, '')
  const [step, setStep] = useState<Stage>('Concept')
  const [other, setOther] = useState(false)
  const [autoRun, setAutoRun] = useState(0)
  const [expand, setExpand] = useState(false)
  const [simple, setSimple] = useState(false)
  const [harder, setHarder] = useState(false)
  const [review, setReview] = useState(false)
  const completed = useCompleted('learn')
  const course = lessons.filter(entry => entry.language === lesson.language)
  const position = course.indexOf(lesson)
  const next = course[position+1]
  const runnable = lesson.language === 'Python' || lesson.language === 'JavaScript'
  const isComplete = completed.includes(lesson.id)
  const target = useRef<HTMLDivElement>(null)
  function show(stage: Stage) {
    if (stage !== 'Example') setAutoRun(0)
    setReview(false)
    setStep(stage)
    requestAnimationFrame(() => {
      if (target.current && target.current.getBoundingClientRect().top < 80) target.current.scrollIntoView({block:'start'})
    })
  }
  function command(action:string) {
    switch(action) {
      case 'Next question':
        if (!isComplete) {setHarder(false); show('Check understanding')}
        else if (!harder) {setHarder(true); show('Check understanding')}
        else show('Practice')
        break
      case 'Make it easier': case 'Explain again':
        setSimple(action === 'Make it easier');show('Concept');break
      case 'Another example':
        setOther(!other);setAutoRun(0);setExpand(false);show('Example');break
      case 'Show output':
        show('Example');setAutoRun(n=>n+1);break
      case 'Explain this line':
        setOther(false);setExpand(true);setAutoRun(0);show('Example');break
      case 'Harder question': case 'Test my understanding':
        setHarder(action === 'Harder question');show('Check understanding');break
      case 'Revise previous topics':
        setReview(true);break
      case 'Interview questions':
        show('Practice');break
    }
  }
  return <section className="academy">
    <button className="ac-link" onClick={()=>go('learn')}><ArrowLeft size={16}/> Learning academy</button>
    <div className="page-head">
      <div><p>{lesson.language} · Level {lesson.level} · {lesson.topic}</p>
        <h1>{lesson.title}</h1></div>
      <div className="ac-row">
        {isComplete && <span className="ac-complete"><CheckCircle2 size={16}/> Completed</span>}
        <Bookmark kind="learn" id={lesson.id} title={lesson.title}/>
        <button className="icon-btn" title="Save lesson as JSON" aria-label="Save lesson as JSON" onClick={()=>download(lesson.id+'.json', {version:1, lessons:[lesson]})}><Download size={17}/></button>
      </div>
    </div>
    <div className="ac-filters">
      <label><Languages size={17}/> Explanation
        <select value={profile.explanation} onChange={event=>setProfile({...profile,explanation:event.target.value})}>
          {explanations.map(name=><option key={name}>{name}</option>)}
        </select>
      </label>
      <label><GraduationCap size={17}/> On-device teacher
        <select value="" onChange={event=>command(event.target.value)}>
          <option disabled value="">Choose a command</option>
          {commands.filter(action=>runnable || action !== 'Show output').map(action=><option key={action}>{action}</option>)}
        </select>
      </label>
    </div>
    {review && <div className="card ac-panel"><h2>Review this track</h2>
      {position === 0 && <p>This is the first lesson in {lesson.language}.</p>}
      {course.slice(0,position).map(previous=><p key={previous.id}><button className="ac-link" onClick={()=>go('learn',previous.id)}>{previous.title}</button> · {previous.description}</p>)}
      <button className="btn secondary" onClick={()=>setReview(false)}>Return to lesson</button>
    </div>}
    <div ref={target} className="ac-stage">
      <div className="ac-tabs" role="group" aria-label="Lesson steps">
        {stages.map((stage,index)=>{
          const Icon = [BookOpen,CodeXml,ListChecks,MessageSquareText,NotebookPen][index]
          return <button key={stage} aria-pressed={step === stage} onClick={() => {setHarder(false); show(stage)}}><Icon size={16}/>{stage}</button>
        })}
      </div>
      <div className="card ac-panel">
        {step === 'Concept' && <>
          <Explain key={profile.explanation} lesson={lesson} simple={simple}/>
          <div className="ac-actions"><button className="btn" onClick={()=>show('Example')}>See example <ArrowRight size={16}/></button>
            <button className="ac-link" onClick={()=>setSimple(!simple)}>{simple ? 'Full explanation' : 'Make it easier'}</button></div>
        </>}
        {step === 'Example' && <>
          <div className="ac-line"><h2>{other ? 'Another example' : 'Worked example'}</h2>
            <button className="ac-link" onClick={()=>command('Another example')}>{other ? 'Original example' : 'Another example'}</button></div>
          {runnable ? <Editor workspace={'lesson-'+lesson.id+(other ? '-alt' : '')} autoRun={autoRun}
            initialCode={other ? lesson.alternate : lesson.code}
            language={lesson.language === 'Python' ? 'python' : 'javascript'}
            stdin={other ? '' : lesson.code.includes('input()') ? '12' : lesson.code.includes('readline()') ? '10' : ''}/> :
            <><p>Reading example · Use a {lesson.language} environment for execution. Snippets can require surrounding code.</p>
              <pre className="ac-code">{other ? lesson.alternate : lesson.code}</pre></>}
          {!other && <details open={expand} onToggle={event=>setExpand(event.currentTarget.open)}>
            <summary>Original example, line by line</summary>
            {lesson.lines.map(([source, explanation], i)=><div key={i} className="ac-source">
              <code>{i+1} · {source}</code><p>{explanation}</p>
            </div>)}
          </details>}
          <div className="ac-actions"><button className="btn" onClick={()=>command('Test my understanding')}>Test my understanding <ArrowRight size={16}/></button></div>
        </>}
        {step === 'Check understanding' && <Check key={String(harder)} lesson={lesson} harder={harder}
          onContinue={()=>harder && !isComplete ? command('Test my understanding') : show('Practice')}/>}
        {step === 'Practice' && <>
          <h2>Practice exercise</h2><p>{lesson.exercise}</p>
          <button className="ac-link" onClick={()=>{setOther(false);show('Example')}}>{runnable ? 'Open the editor' : 'Review the example'} <ArrowRight size={15}/></button>
          <h3>Interview question</h3><p>{lesson.interview}</p>
          <button className="ac-link" onClick={()=>show('Notes')}>Draft an answer in notes</button>
          <div className="ac-actions">
            <button className="btn secondary" onClick={()=>command('Harder question')}>Harder question</button>
            <button className="btn" onClick={()=>!isComplete ? command('Test my understanding') : go('learn', next?.id)}>
              {!isComplete ? 'Take the knowledge check' : next ? 'Next lesson' : 'Back to academy'} <ArrowRight size={16}/>
            </button>
          </div>
        </>}
        {step === 'Notes' && <>
          <h2>Lesson notes</h2><p>{lesson.interview}</p>
          <textarea aria-label="Lesson notes" placeholder="Write an explanation in your own words…" rows={8} value={notes} onChange={event=>setNotes(event.target.value)}/>
          <small>Saved on this device as you type.</small>
          <div className="ac-actions"><button className="btn secondary" onClick={()=>show('Practice')}>Back to practice</button></div>
        </>}
      </div>
    </div>
  </section>
}

export default function Academy({id}:{id?:string}) {
  const lesson = lessons.find(item => item.id === id)
  return lesson ? <Detail key={lesson.id} lesson={lesson}/> : <Directory/>
}
