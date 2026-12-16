import {useState} from 'react'
import {identify} from './matches'
import {instruction,parseDraft} from './vision'
import {ArrowRight, Award, BookOpen, Check, CheckCircle2, ChevronRight, Circle, Clock, Layers, NotebookPen, Sparkles, Trophy} from 'lucide-react'
import {lessons} from '../../../packages/content/lessons'
import {problems} from '../../../packages/content/problems'
import {topics} from '../../../packages/content/dsa'
import {Header, ProblemList, ranks, useStats} from './Dashboard'
import {Bookmark, askTutor, get, go, isOnline, localDay, notice, save, useProfile, useSession, useStored, type Attempt, type Mark} from './store'
import './library.css'

function languageName(language:string){
  if(language.toLowerCase()==='javascript') return 'JavaScript'
  if(language.toLowerCase()==='python') return 'Python'
  return language
}

function AttemptDetails({attempt}:{attempt:Attempt}) {
  const [note,setNote]=useStored('reflection:'+attempt.date,'')
  const name=languageName(attempt.language)
  function openCopy(){
    const key='scratch-'+name.toLowerCase()
    if(get('code:'+key,'') && !confirm('Replace the current '+name+' playground draft with this submission?'))return
    save('code:'+key,attempt.code)
    save('stdin:'+key,attempt.stdin)
    go('editor',name.toLowerCase())
  }
  return <details className="card lib-entry">
    <summary><div>
      <h3>{attempt.title}</h3>
      <small>{name} · {attempt.topic} · {new Date(attempt.date).toLocaleString()}</small>
    </div><span className={attempt.passed?'tag Easy':'tag Hard'}>{attempt.passed?'Passed':'Failed'}</span><ChevronRight size={17}/></summary>
    <div className="stack">
      {attempt.error&&<pre>{attempt.error}</pre>}
      <small>{attempt.duration}s · {attempt.hints} hints · {attempt.viewed?'Viewed solution':'Solution unseen'}</small>
      <pre>{attempt.code}</pre>
      {attempt.stdin&&<div><h3>Input</h3><pre>{attempt.stdin}</pre></div>}
      <label className="field">My notes<textarea placeholder="What would you do differently?" value={note} onChange={e=>setNote(e.target.value)}/></label>
      <div className="row wrap"><button className="btn" onClick={()=>go('solve',attempt.id)}>Practice again</button>
        <button className="btn secondary" onClick={openCopy}>Copy to playground</button></div>
    </div>
  </details>
}

export function Library({saved}:{saved:boolean}){
  const [marks]=useStored<Mark[]>('bookmarks',[])
  const [attempts]=useStored<Attempt[]>('attempts',[])
  const [tab,setTab]=useState('Mistakes')
  const [filter,setFilter]=useState('')
  const [note,setNote]=useStored('notebook','')
  const entries=attempts.filter(a=>(tab==='History'||!a.passed)&&(!filter||languageName(a.language)===filter))
  const [visible,setVisible]=useState(20)
  if(saved) return <>
    <Header title="Bookmarks" description="Return to saved lessons, topics and problems."/>
    <div className="stack">{marks.map(mark=><div className="card pad flexline" key={mark.kind+mark.id}>
      <button className="grow" onClick={()=>go(mark.kind,mark.id)}><h3>{mark.title}</h3><small>{{learn:'Lesson',solve:'Practice',dsa:'DSA topic'}[mark.kind]||mark.kind}</small></button>
      <Bookmark {...mark}/>
    </div>)}
      {!marks.length&&<div className="card pad stack"><BookOpen color="var(--accent)"/><h2>Save something for later</h2><p>Select the bookmark on a lesson, problem or DSA topic to keep it here.</p><button className="btn" onClick={()=>go('learn')}>Browse lessons <ArrowRight/></button></div>}
    </div></>
  return <>
    <Header title="Mistake notebook" description="Review submissions and record the fixes that worked."/>
    <div className="stack">
      <div className="row wrap">
        {['Mistakes','History','Notes'].map(label=><button className="chip" key={label} aria-pressed={tab===label} onClick={()=>setTab(label)}>{label}</button>)}
        {tab!=='Notes'&&<select aria-label="Filter by language" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All languages</option><option>Python</option><option>JavaScript</option></select>}
      </div>
      {tab==='Notes'?<div className="card pad stack">
        <label className="field">Study notes<textarea rows={7} value={note} placeholder="Keep a running list of questions and patterns…" onChange={e=>setNote(e.target.value)}/></label>
        {lessons.map(l=>get('notes:lesson-'+l.id,'')&&<div key={l.id}><button className="link" onClick={()=>go('learn',l.id)}>{l.title} · {l.language}</button><p>{get('notes:lesson-'+l.id,'')}</p></div>)}
        {problems.flatMap(p=>['python','javascript'].map(lang=>{
          const key='notes:'+p.id+'-'+lang
          return get(key,'')&&<div key={key}><button className="link" onClick={()=>go('solve',p.id)}>{p.title} · {languageName(lang)}</button><p>{get(key,'')}</p></div>
        }))}
      </div>:<>
        {!entries.length&&<div className="card pad stack"><NotebookPen color="var(--accent)"/><h2>No {tab==='History'?'submissions':'mistakes'} here yet</h2><p>Submit a practice solution to see its code and test result here.</p><button className="btn" onClick={()=>go('practice')}>Practice a problem</button></div>}
        {entries.slice(0,visible).map(a=><AttemptDetails key={a.date} attempt={a}/>)}
        {entries.length>visible&&<button className="btn secondary" onClick={()=>setVisible(visible+20)}>Show more</button>}
      </>}
    </div>
  </>
}

const paths:Record<string,string[]>={
  'Software Engineer':['Java','Arrays','Hashing','Trees','REST APIs','PostgreSQL'],
  'Full-Stack':['HTML','CSS','JavaScript','React','Node.js','Express.js','PostgreSQL'],
  Frontend:['HTML','CSS','JavaScript','TypeScript','React','REST APIs'],
  Backend:['Node.js','Express.js','REST APIs','Hashing','PostgreSQL','Go'],
  'Data Analyst':['SQLite','MySQL','Python','Sorting','Prefix sums','R'],
  'Data Scientist':['Python','R','PostgreSQL','Sorting','Combinatorics','Julia'],
  'AI Engineer':['Python','Graphs','Heaps','Dynamic programming','REST APIs'],
  'ML Engineer':['Python','Arrays','Sorting','Priority queues','Julia','REST APIs'],
  'Data Engineer':['PostgreSQL','Python','Scala','Queues','Topological sort','Bash'],
  'Cloud Engineer':['Bash','Go','REST APIs','Queues','Graphs','PostgreSQL'],
  'Cybersecurity Engineer':['C','Python','Bash','Hashing','Bit manipulation','Rust'],
  'Competitive Programmer':['C++','Sorting','Two pointers','Binary search','Dynamic programming','Fenwick trees','Number theory']
}
export function Roadmaps(){
  const [profile,setProfile]=useProfile()
  const {learned,dsa,solved,attempts}=useStats()
  const path=paths[profile.career]||paths['Software Engineer']
  const extra=profile.interests.join(' ')+' '+profile.goals+' '+profile.weaknesses
  const weak=topics.filter(t=>attempts.filter(a=>a.topic===t.title&&!a.passed).length>=2).map(t=>t.title)
  const names=[...new Set([profile.language,...weak,...(/SQL/i.test(extra)?['SQLite']:[]),...(/DSA/i.test(extra)?['Arrays','Searching']:[]),...path])]
  const steps=names.flatMap(name=>{
    const course=lessons.filter(l=>l.language===name)
    if(course.length)return course.map(l=>({kind:'learn',id:l.id,title:l.title,track:name,done:learned.includes(l.id)}))
    return topics.filter(t=>t.title===name).map(t=>({kind:'dsa',id:t.id,title:t.title,track:'DSA',done:dsa.includes(t.id)}))
  })
  const current=steps.find(step=>!step.done)
  const daily=ranks(attempts,solved,profile.experience).filter(p=>!solved.includes(p.id)).slice(0,Math.ceil(profile.daily/20))
  return <>
    <Header title="Roadmaps" description="Your course and topic progress follows you across paths.">
      <select value={profile.career} aria-label="Career path" onChange={e=>setProfile({...profile,career:e.target.value})}>
        {Object.keys(paths).map(role=><option key={role}>{role}</option>)}
      </select>
    </Header>
    <div className="lib-grid">
      <section className="card pad stack">
        <div className="flexline wrap"><h2>{profile.career}</h2><span className="tag">{steps.filter(s=>s.done).length} / {steps.length} complete</span></div>
        <div className="lib-path">{steps.map(step=><button key={step.kind+step.id} className={'lib-step '+(step===current?'current':'')} onClick={()=>go(step.kind,step.id)}>
          {step.done?<CheckCircle2 className="success"/>:<Circle/>}<span className="grow"><small>{step.track} · {step.done?'Completed':step===current?'Current':'Recommended'}</small><strong>{step.title}</strong></span><ChevronRight/>
        </button>)}</div>
      </section>
      <div className="stack">
        <section className="card pad stack">
          <div className="row"><Clock size={21}/><h2>Today’s {profile.daily} minutes</h2></div>
          {current&&<button className="link" onClick={()=>go(current.kind,current.id)}>Resume {current.title} <ArrowRight/></button>}
          {weak.length>0&&<p>Review {weak.join(', ')} after repeated misses.</p>}
          {daily.length?<ProblemList items={daily}/>:<p>All practice problems completed.</p>}
          <button className="btn secondary" onClick={()=>go('interview')}>{profile.interview?'Prepare for '+profile.interview:'Try a mock interview'}</button>
        </section>
        <button className="link" onClick={()=>go('profile')}>Edit goals and interests <ChevronRight/></button>
      </div>
    </div>
  </>
}

type Memory={id:string,interval:number,ease:number,repetitions:number,due:string}
type Recall={confidence:number,correct:boolean,lesson:string}
function spacedReview(card:Memory,grade:number):Memory{
  const repetitions=grade<3?0:card.repetitions+1
  const interval=repetitions<=1?1:repetitions===2?6:Math.round(card.interval*card.ease)
  const ease=Math.max(1.3,card.ease+0.1-(5-grade)*(0.08+(5-grade)*0.02))
  const due=new Date()
  due.setDate(due.getDate()+interval)
  return {id:card.id,repetitions,ease,interval,due:localDay(due)}
}

export function Review(){
  const {profile,learned}=useStats()
  const [cards,setCards]=useStored<Memory[]>('reviews',[])
  const [,setRecall]=useStored<Recall[]>('recall',[])
  const [language,select]=useState(profile.language)
  const [confidence,setConfidence]=useState(50)
  const [answer,setAnswer]=useState('')
  const languages=[...new Set(lessons.map(l=>l.language))]
  const deck=lessons.filter(l=>!language||language===l.language).map(lesson=>({
    lesson,
    card:cards.find(c=>c.id===lesson.id)||{id:lesson.id,interval:0,ease:2.5,repetitions:0,due:localDay()}
  })).sort((a,b)=>a.card.due.localeCompare(b.card.due)||Number(learned.includes(b.lesson.id))-Number(learned.includes(a.lesson.id)))
  const due=deck.filter(item=>item.card.due<=localDay())
  const active=due[0]
  function grade(quality:number){
    const updated=spacedReview(active.card,quality)
    setCards(previous=>[updated,...previous.filter(c=>c.id!==updated.id)])
    setRecall(previous=>[{confidence,correct:answer===active.lesson.quiz[1],lesson:active.lesson.id},...previous])
    setAnswer('')
    setConfidence(50)
    notice('Next review · '+updated.due)
  }
  return <>
    <Header title="Flashcards" description="Quiz yourself, then rate how easily you recalled the answer.">
      <select aria-label="Deck" value={language} onChange={e=>{select(e.target.value);setAnswer('')}}><option value="">All courses</option>
        {languages.map(name=><option key={name}>{name}</option>)}
      </select>
    </Header>
    <div className="card pad stack lib-focus">
      <div className="flexline"><div className="row"><Layers color="var(--accent)"/><h2>{due.length} due</h2></div><small>{deck.length} total cards</small></div>
      <hr/>
      {active?<div className="stack">
        <small>{active.lesson.language} · {active.lesson.title}</small>
        <h2>{active.lesson.quiz[0]}</h2>
        <label className="field">Confidence · {confidence}%<input type="range" step={10} min={0} max={100} value={confidence} disabled={!!answer} onChange={e=>setConfidence(+e.target.value)}/></label>
        {active.lesson.quiz.slice(1).sort((a,b)=>a.localeCompare(b)).map(option=>
          <button key={option} className={'btn lib-option '+(option===answer?'':'secondary')} disabled={!!answer} onClick={()=>setAnswer(option)}>{option}{answer&&option===active.lesson.quiz[1]&&<Check/>}</button>)}
        {answer&&<div className="stack" aria-live="polite">
          <strong>{answer===active.lesson.quiz[1]?'Correct.':'Correct answer · '+active.lesson.quiz[1]}</strong>
          <p>{active.lesson.description}</p>
          <button className="link" onClick={()=>go('learn',active.lesson.id)}>Review lesson <ArrowRight/></button>
          <div className="row wrap">
            {(answer===active.lesson.quiz[1]?[['Hard',3],['Good',4],['Easy',5]] as const:[['Try again tomorrow',1]] as const).map(([name,score])=>
              <button className="btn" key={score} onClick={()=>grade(score)}>{name} · {spacedReview(active.card,score).interval}d</button>)}
          </div>
        </div>}
      </div>:<p>Deck complete for today.{deck.length>0?' Next review on '+deck[0].card.due+'.':''}</p>}
    </div>
  </>
}

export function Progress(){
  const {profile,learned,attempts,solved,dsa,minutes,streak,xp}=useStats()
  const [recall]=useStored<Recall[]>('recall',[])
  const independent=new Set(attempts.filter(a=>a.passed&&!a.viewed&&!a.hints).map(a=>a.id))
  const groups=[...new Set([profile.language,...lessons.filter(l=>learned.includes(l.id)).map(l=>l.language),...attempts.map(a=>languageName(a.language))])]
  const badges=[
    {label:'First lesson',earned:learned.length>0},
    {label:'Five independent solves',earned:independent.size>=5},
    {label:'Seven-day streak',earned:streak>=7},
    {label:'Ten DSA topics',earned:dsa.length>=10}
  ]
  const completedCourses=groups.filter(lang=>{
    const course=lessons.filter(l=>l.language===lang)
    return course.length>1&&course.every(l=>learned.includes(l.id))
  })
  const [certificate,choose]=useState('')
  return <>
    <Header title="Progress" description={minutes+' minutes today · '+streak+' day streak · '+xp+' XP'}>
      <button className="btn secondary" onClick={()=>go('notebook')}>Review attempts <ArrowRight/></button>
    </Header>
    <div className="stack">
      <section className="lib-metrics">
        {[[learned.length,lessons.length,'Lessons'],[solved.length,problems.length,'Problems solved'],[dsa.length,topics.length,'DSA topics']].map(([done,max,label])=>
          <div className="card pad stack" key={label}><strong>{label}</strong><h2>{done} <small>/ {max}</small></h2><progress aria-label={String(label)} value={done} max={Number(max)}/></div>)}
      </section>
      <div className="split">
        <section className="card pad stack">
          <h2>By language</h2>
          {groups.map(language=>{
            const submitted=attempts.filter(a=>languageName(a.language)===language)
            const course=lessons.filter(l=>l.language===language)
            return <div key={language}><h3>{language}</h3><p>{course.filter(l=>learned.includes(l.id)).length} / {course.length} lessons</p>
              <small>{submitted.filter(a=>a.passed).length} passes in {submitted.length} submissions</small></div>
          })}
          <hr/><p>{independent.size} distinct problems solved without hints or opening the solution.</p>
          <h3>Flashcard confidence</h3>
          {recall.length?<p>{Math.round(recall.reduce((sum,r)=>sum+r.confidence,0)/recall.length)}% average confidence · {Math.round(100*recall.filter(r=>r.correct).length/recall.length)}% correct across {recall.length} reviews.</p>:<button className="link" onClick={()=>go('review')}>Take a flashcard quiz <ArrowRight/></button>}
        </section>
        <section className="card pad stack">
          <h2 className="row"><Trophy color="var(--accent)"/>Milestones</h2>
          {badges.map(b=><div key={b.label} className={'row '+(b.earned?'success':'muted')}>{b.earned?<CheckCircle2/>:<Circle/>}{b.label}{b.earned?' · Earned':''}</div>)}
          <hr/><h3>Completion certificates</h3>
          {completedCourses.length?completedCourses.map(c=><button key={c} className="btn secondary" onClick={()=>choose(c)}>View {c} certificate</button>):<p>Pass every lesson check in a course to unlock its printable record.</p>}
        </section>
      </div>
      {certificate&&<div className="card pad stack lib-certificate">
        <Award size={46}/><h2>CodeOrigin AI · Certificate of completion</h2><h1>{profile.name||'Guest'}</h1>
        <p>Completed all {lessons.filter(l=>l.language===certificate).length} lesson checks in {certificate}.</p>
        <small>Device-generated learning record · Printed {localDay()}</small>
        <button className="btn" onClick={()=>window.print()}>Print or save as PDF</button>
      </div>}
    </div>
  </>
}

type Message={question:string,answer:string,code?:boolean,kind?:string,id?:string,label?:string}
function guide(question:string,language:string):Message{
  const match=identify(question).match
  const wantsCode=/\b(code|program|implement|write|solve|given|input|output|function|solution)\b/i.test(question)
  const concept=/^\s*(what is|explain|why|how does|define)\b/i.test(question)&&!wantsCode
  if(match&&!concept){
    const js=/\b(javascript|js)\b/i.test(question)||(!/\bpython\b/i.test(question)&&language==='JavaScript')
    return {question,answer:match.solution[js?'javascript':'python'],code:true}
  }
  if(wantsCode&&!match&&!/^\s*(why|explain|what is|how does)\b/i.test(question)){
    return {question,answer:'No clear match in the practice library.',kind:'import',label:'Open photo solver for Online AI'}
  }
  const words=question.toLowerCase().split(/[^a-z0-9]+/).filter(word=>word.length>2&&!['what','how','with','the','for','help','why','explain','learn','are','and','does','can','why','this','from','when','use'].includes(word))
  const matches=lessons.map(lesson=>({kind:'learn',id:lesson.id,label:lesson.language+' · '+lesson.title,
    keys:lesson.title+' '+lesson.topic+' '+lesson.language,
    body:lesson.description,
    answer:lesson.description+'\n\n'+lesson.use+'\n\n'+lesson.code+'\n\nTry this exercise. '+lesson.exercise
  })).concat(topics.map(t=>({kind:'dsa',id:t.id,label:t.title,keys:t.title,body:t.description,answer:t.description+'\n\n'+t.mistake+'\n\nInterview question · '+t.interview})))
  function rank(entry:typeof matches[number]){
    const score=words.reduce((sum,w)=>{
      const token=w.length>3?w.replace(/s$/,''):w
      if(entry.keys.toLowerCase().includes(token))return sum+4
      return sum+Number(entry.body.toLowerCase().includes(token))
    },0)
    return score>0&&entry.label.startsWith(language+' ·')?score+1:score
  }
  const best=matches.sort((a,b)=>rank(b)-rank(a))[0]
  if(!rank(best))return {question,answer:'Local guide · I could not match that question to the course library. Try a topic such as loops, hashing or binary search.',kind:'learn',label:'Browse lessons'}
  return {question,answer:'Local guide · '+best.answer,kind:best.kind,id:best.id,label:best.label}
}

export function Tutor(){
  const [profile]=useProfile()
  const {user,aiAvailable,remaining}=useSession()
  const [chat,update]=useStored<Message[]>('local:tutor',[])
  const [prompt,setPrompt]=useStored('local:tutorDraft','')
  const [online,enable]=useState(false)
  const [busy,setBusy]=useState(false)
  const canSend=user&&aiAvailable&&isOnline()
  async function submit(question:string){
    if(!question||busy)return
    let reply=guide(question,profile.language)
    if(online&&canSend){
      setBusy(true)
      try{
        const prompt=instruction(profile.language,question)
        const answer=await askTutor(prompt)
        const draft=parseDraft(answer.replace(/^[^\n]+? · /,''),profile.language,'Connected tutor')
        reply={question,answer:draft.code||draft.explanation,code:!!draft.code}
      }catch(error){
        if(!reply.code)reply.answer=(error instanceof Error?error.message:'The AI provider is unavailable.')+'\n\n'+reply.answer
      }finally{setBusy(false)}
    }
    update(history=>[reply,...history])
    setPrompt('')
  }
  return <>
    <Header title="AI tutor" description="Ask about a concept or find a worked example.">
      {chat.length>0&&<button className="btn secondary" disabled={busy} onClick={()=>{if(confirm('Clear all tutor messages from this device?'))update([])}}>Clear conversation</button>}
    </Header>
    <div className="stack lib-focus">
      <form className="card pad stack" onSubmit={e=>{e.preventDefault();void submit(prompt.trim())}}>
        <h2 className="row"><Sparkles color="var(--accent)"/>{online&&canSend?'AI assistance':'Local study guide'}</h2>
        {canSend?<label className="row"><input type="checkbox" checked={online} onChange={e=>enable(e.target.checked)}/>Send my question and learning preferences to the AI provider ({remaining??0} calls left today)</label>:<p className="muted">The local guide matches keywords to saved lessons and DSA topics. {aiAvailable?'Sign in online to use AI.':'AI service unavailable.'}</p>}
        <button type="button" className="link" onClick={()=>go('import')}>Paste a screenshot or take a photo <ArrowRight/></button>
        <textarea aria-label="Question" placeholder="How does binary search work?" maxLength={4500} value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={busy}/>
        <div className="flexline wrap">
          <div className="row wrap">{['Loops','Arrays','Hashing'].map(s=><button type="button" className="chip" key={s} disabled={busy} onClick={()=>setPrompt('Explain '+s.toLowerCase())}>{s}</button>)}</div>
          <button className="btn" type="submit" disabled={!prompt.trim()||busy}>{busy?'Asking…':'Ask'}<ArrowRight/></button>
        </div>
      </form>
      <div aria-live="polite" className="stack">
        {chat.map((m,i)=><div key={i} className="card pad stack lib-answer">
          <h3>{m.question}</h3>{m.code?<pre className="vision-code">{m.answer}</pre>:<p>{m.answer}</p>}
          {m.kind&&<button className="link" onClick={()=>go(m.kind!,m.id)}>{m.label} <ArrowRight/></button>}
        </div>)}
      </div>
    </div>
  </>
}
