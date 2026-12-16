import {plans} from '../../../packages/content/plans'
import {aliases} from './matches'
import {useState, type ReactNode} from 'react'
import {Play, Shuffle, ArrowRight, ArrowUpRight, BookOpen, Braces, CheckCircle2, ChevronRight, Circle, CodeXml, Flame, GraduationCap, Mic, Pencil, ScanText, Sparkles, Target, Trophy, X} from 'lucide-react'
import {lessons} from '../../../packages/content/lessons'
import {problems,type Problem} from '../../../packages/content/problems'
import {Bookmark, get, go, localDay, useStored, useProfile, useCompleted, useSession, type Attempt, type Mark} from './store'

export function Header({title,description,children}:{title:string,description?:string,children?:ReactNode}){
  return <div className="page-head"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}</div>
}
export function Modal({title,children,close}:{title:string,children:ReactNode,close:()=>void}){
  return <dialog ref={dialog=>{if(dialog&&!dialog.open)dialog.showModal()}} className="popup" onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section><div className="flexline"><h2>{title}</h2><button className="icon-btn" aria-label="Close" onClick={close}><X/></button></div>{children}</section>
  </dialog>
}
export function useStats(){
  const solved=useCompleted('solve'),learned=useCompleted('learn'), dsa=useCompleted('dsa')
  const [attempts]=useStored<Attempt[]>('attempts',[])
  const [profile]=useProfile()
  const [seconds]=useStored('time:'+localDay(),0)
  let streak=0
  for(let i=0;i<3650;i++){
    const date=new Date()
    date.setDate(date.getDate()-i)
    if(get('time:'+localDay(date),0)>0)streak++
    else if(i!==0)break
  }
  return {solved,learned,dsa,profile,attempts,minutes:Math.floor(seconds/60),streak,xp:learned.length*10+solved.length*20+dsa.length*10}
}
export function ranks(attempts:Attempt[],solved:string[],experience:string){
  const difficulties=['Beginner','Easy','Medium','Hard','Expert']
  const independent=new Set(attempts.filter(a=>a.passed&&!a.viewed&&!a.hints).map(a=>a.id))
  const target=Math.min(4,Math.max(0,difficulties.indexOf(experience),Math.floor(independent.size/6)))
  function score(p:Problem){
    const related=attempts.filter(a=>a.topic===p.topic).slice(0,8)
    const struggle=related.reduce((sum,a)=>sum+(a.passed?(a.viewed||a.hints>0||a.duration>900 ? 0.5 : -0.5):1),0)
    const difficulty=difficulties.indexOf(p.difficulty)
    return (solved.includes(p.id)?100:0)+Math.abs(difficulty-(struggle>=1?0:target))*4-Math.min(3,struggle)
  }
  return [...problems].sort((a,b)=>score(a)-score(b))
}
export function ProblemList({items,numbered}:{items:Problem[],numbered?:boolean}){
  const done=useCompleted('solve')
  return <div className="problem-list">{items.map(p=><div key={p.id} className="problem-row">
    <button onClick={()=>go('solve',p.id)}>
      {done.includes(p.id)?<CheckCircle2 size={18} className="success"/>:<Circle size={17}/>}
      <strong>{numbered&&<small>{problems.indexOf(p)+1}. </small>}{p.title}</strong><span className="problem-topic">{p.topic}</span><span className={'tag '+p.difficulty}>{p.difficulty}</span>
    </button><Bookmark kind="solve" id={p.id} title={p.title}/></div>)}
    {!items.length&&<p className="pad muted">No matching problems. Try a different topic or difficulty.</p>}</div>
}
const resetFilters={q:'',level:'',topic:'',status:'',company:'',order:'Recommended',page:0}
export function Practice(){
  const {attempts,solved,profile}=useStats()
  const [marks]=useStored<Mark[]>('bookmarks',[])
  const [filter,set]=useStored('local:practiceFilters',resetFilters)
  const update=(patch:Partial<typeof filter>)=>set({...filter,page:0,...patch})
  const choices={level:['Beginner','Easy','Medium','Hard','Expert'],topic:[...new Set(problems.map(p=>p.topic))].sort(),status:['Solved','Unsolved','Attempted','Needs review','Bookmarked'],order:['Recommended','Easiest first','Hardest first','Title','Problem number']}
  const plan=plans[filter.company]
  const pool=plan?plan.ids.map(id=>problems.find(p=>p.id===id)!):problems
  const completed=pool.filter(p=>solved.includes(p.id)).length
  const items=(!plan&&filter.order==='Recommended'?ranks(attempts,solved,profile.experience):pool).filter(p=>{
    const attempted=attempts.filter(a=>a.id===p.id)
    const status=[solved.includes(p.id)?'Solved':'Unsolved',attempted.length?'Attempted':'',attempted.length&&!attempted[0].passed?'Needs review':'',marks.some(m=>m.kind==='solve'&&m.id===p.id)?'Bookmarked':'']
    return (!filter.level||filter.level===p.difficulty)&&(!filter.topic||filter.topic===p.topic)&&(!filter.status||status.includes(filter.status))&&
      (String(problems.indexOf(p)+1)+' '+p.title+' '+p.topic+' '+p.description+' '+(aliases[p.id]||[]).join(' ')).toLowerCase().includes(filter.q.trim().toLowerCase())
  })
  if(filter.order==='Title')items.sort((a,b)=>a.title.localeCompare(b.title))
  if(filter.order==='Problem number')items.sort((a,b)=>problems.indexOf(a)-problems.indexOf(b))
  if(filter.order.endsWith('first'))items.sort((a,b)=>(choices.level.indexOf(a.difficulty)-choices.level.indexOf(b.difficulty))*(filter.order==='Easiest first'?1:-1))
  const pages=Math.max(1,Math.ceil(items.length/20)),page=Math.min(pages-1,filter.page)
  const pick=(random=false)=>{
    const fresh=items.filter(p=>!solved.includes(p.id))
    const from=fresh.length?fresh:items
    if(from.length)go('solve',from[random?Math.floor(Math.random()*from.length):0].id)
  }
  return <><Header title="Practice arena" description={problems.length+' problems · Python and JavaScript'}><button className="btn" onClick={()=>go('import')}><ScanText/>Solve from a photo</button></Header>
    <div className="practice-plan card pad stack">
      <div className="flexline wrap">
        <h2>Company preparation</h2>
        <span className="muted">{completed} / {pool.length} solved</span>
      </div>
      <div className="row wrap plan-chips">{['',...Object.keys(plans)].map(company=>
        <button className="chip" key={company} aria-pressed={filter.company===company} onClick={()=>set({...resetFilters,company})}>{company||'All problems'}</button>)}</div>
      <div className="flexline wrap">
        <div className="grow"><strong>{plan?plan.focus:'Choose a company for a 20-problem study plan'}</strong>
        <p className="muted">Original drills for interview preparation. Company labels describe study goals. No interview history is implied.</p></div>
        <button className="btn secondary" onClick={()=>pick()} disabled={!items.length}><Play size={16}/> {completed?'Continue':'Start practice'}</button>
      </div>
      <progress aria-label="Practice progress" value={completed} max={pool.length}/>
    </div>
    <div className="card pad stack arena-table">
      <div className="row wrap"><input className="grow" type="search" aria-label="Search problems" placeholder="Find a problem or pattern" value={filter.q} onChange={e=>update({q:e.target.value})}/>
      {(Object.keys(choices) as (keyof typeof choices)[]).map(key=><select key={key} aria-label={key==='order'?'Sort problems':'Filter by '+key} value={filter[key]} onChange={e=>update({[key]:e.target.value})}>{key!=='order'&&<option value="">{{level:'All levels',topic:'All topics',status:'All statuses'}[key]}</option>}{choices[key].map(item=><option key={item}>{item}</option>)}</select>)}</div>
      <div className="flexline wrap"><h2 aria-live="polite">{items.length} {items.length===1?'problem':'problems'}</h2>
      <div className="row wrap"><button className="link" onClick={()=>set(resetFilters)}>Reset filters</button><button className="link" onClick={()=>pick(true)} disabled={!items.length}><Shuffle/> Pick random</button><button className="link" onClick={()=>go('review')}>Flashcards <ChevronRight/></button></div></div>
      <ProblemList items={items.slice(page*20,(page+1)*20)} numbered/>
      {pages>1&&<div className="flexline"><button className="chip" disabled={!page} onClick={()=>update({page:page-1})}>Previous</button><small>{page+1} / {pages}</small><button className="chip" disabled={page===pages-1} onClick={()=>{update({page:page+1});window.scrollTo(0,0)}}>Next</button></div>}
    </div></>
}
function DailyGoal(){
  const {profile,minutes,streak}=useStats()
  const [,set]=useProfile()
  const [edit,show]=useState(false)
  const today=new Date()
  const week=Array.from({length:7},(_,i)=>{
    const d=new Date()
    d.setDate(today.getDate()-((today.getDay()+6)%7)+i)
    return {key:localDay(d),day:d.toLocaleDateString('en',{weekday:'short'}).slice(0,1),num:d.getDate()}
  })
  return <section className="card daily">
    <div className="flexline"><h2>Daily goal</h2><button className="icon-btn" aria-label="Edit daily goal" onClick={()=>show(true)}><Pencil size={16}/></button></div>
    <div className="goal-info">
      <div className="ring" style={{background:'conic-gradient(var(--accent) '+Math.min(100,minutes/profile.daily*100)+'%, var(--soft) 0)'}}><div><Target size={32}/></div></div>
      <div><div className="goal-min"><b>{minutes}</b> / {profile.daily} min</div><div className="row fires"><Flame size={18} strokeWidth={2.5} fill="#ffac4d"/>{streak} day streak</div></div>
    </div>
    <div className="week">{week.map(d=><div key={d.key} className={d.key===localDay()?'today':''}><span>{d.day}</span><b>{get('time:'+d.key,0)>=profile.daily*60?<CheckCircle2 size={17}/>:d.num}</b></div>)}</div>
    {edit&&<Modal title="Daily learning goal" close={()=>show(false)}><p>Active time in lessons, practice, interviews and the editor counts toward your goal.</p><div className="row wrap">{[10,15,20,30,45,60,90,120].map(n=><button className={'btn '+(profile.daily===n?'':'secondary')} key={n} onClick={()=>{set({...profile,daily:n});show(false)}}>{n} min</button>)}</div></Modal>}
  </section>
}

export default function Dashboard(){
  const {profile,attempts,learned,solved,xp}=useStats()
  const session=useSession()
  const name=profile.name||session.user?.email.split('@')[0]||'Guest'
  const course=lessons.filter(l=>l.language===profile.language)
  const next=course.find(l=>!learned.includes(l.id))||course[0]||lessons[0]
  const finished=course.filter(l=>learned.includes(l.id)).length
  const ratio=course.length?Math.round(100*finished/course.length):0
  const quick=[
    {title:'Code editor',action:'editor',desc:'Write & run code',icon:CodeXml,color:'purple'},
    {title:'Solve a problem',action:'import',desc:'Paste or upload',icon:ScanText,color:'blue'},
    {title:'AI tutor',action:'tutor',desc:'Ask a question',icon:Sparkles,color:'mint'},
    {title:'Mock interview',action:'interview',desc:'Practice out loud',icon:Mic,color:'orange'}
  ]
  const metrics=[
    {icon:BookOpen,label:'Lessons completed',amount:learned.length,color:'purple',route:'learn'},
    {icon:Braces,label:'Problems solved',amount:solved.length,color:'blue',route:'practice'},
    {icon:Trophy,label:'Total XP',amount:xp,color:'orange',route:'progress'}
  ]
  const rec=attempts.length?ranks(attempts,solved,profile.experience):[problems[0],problems[7],problems[2],problems[4]]
  return <div className="dashboard">
    <Header title={'Welcome'+(xp||attempts.length?' back':'')+', '+name+'! 👋'} description="Learn. Think. Code. Practice. Verify. Succeed.">
      <button className="btn secondary" onClick={()=>go('profile')}><Pencil size={16}/>Personalize</button>
    </Header>
    <div className="dash-grid">
      <section className="feature">
        <div className="feature-art" aria-hidden="true">
          {next.language==='Python'?<img src={import.meta.env.BASE_URL+'python.png'} alt=""/>:<div className="tile-code">{next.language==='JavaScript'?'JS':'</>'}</div>}
        </div>
        <div className="feature-text">
          <span className="eyebrow"><GraduationCap size={18}/>{finished?'Continue learning':'Featured course'}</span>
          <h2>{next.language} Fundamentals</h2>
          <p>Level {next.level}<span>•</span>{next.title}</p>
          <div className="course-progress"><div><i style={{width:ratio+'%'}}/></div><b>{ratio}%</b></div>
          <button className="btn" onClick={()=>go('learn',next.id)}>{ratio===100?'Review course':finished?'Continue learning':'Start learning'}<ArrowRight size={18}/></button>
        </div>
      </section>
      <DailyGoal/>
    </div>
    <div className="quick-section"><h2>Quick actions</h2>
      <div className="quick">{quick.map(x=><button key={x.action} className="card" onClick={()=>go(x.action)}><span className={'symbol '+x.color}><x.icon/></span><div><strong>{x.title}</strong><span>{x.desc}</span></div><ArrowUpRight className="up-arrow" size={16}/></button>)}</div>
    </div>
    <div className="dash-grid lower">
      <section className="card"><div className="flexline"><h2>Recommended practice</h2><button className="link" onClick={()=>go('practice')}>View all <ArrowRight/></button></div>
        <ProblemList items={rec.slice(0,4)}/>
      </section>
      <section className="card stats"><div className="flexline"><h2>Your progress</h2><button className="link" aria-label="View detailed progress" onClick={()=>go('progress')}><ArrowUpRight/></button></div>
        {metrics.map(m=><button key={m.label} onClick={()=>go(m.route)}><span className={'symbol '+m.color}><m.icon size={18}/></span>{m.label}<strong>{m.amount}</strong></button>)}
        <button className="link" onClick={()=>go('roadmaps')}>View roadmap <ArrowRight/></button>
      </section>
    </div>
  </div>
}
