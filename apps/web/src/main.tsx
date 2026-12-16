import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import {createRoot} from 'react-dom/client'
import {
  ArrowDownToLine, Bell, BookMarked, BookOpen, Bookmark, BriefcaseBusiness, ChartNoAxesColumn,
  ChevronDown, ChevronRight, CodeXml, Database, Layers3, LayoutDashboard,
  Map, Menu, Moon, Network, NotebookPen, PanelLeft, ScanText, Search, Settings2, ShieldCheck, Sparkles, Sun,
  Terminal, UserRound, Wifi, type LucideIcon
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import Dashboard,{Practice,Modal} from './Dashboard'
import {go,init,useProfile,useSession,useStored,analytics} from './store'
import {lessons} from '../../../packages/content/lessons'
import {problems} from '../../../packages/content/problems'
import {topics} from '../../../packages/content/dsa'
import {Settings,Auth,Onboarding,Legal,Matrix,Offline} from './Settings'
import {Library,Roadmaps,Progress,Review,Tutor} from './Library'

const Academy=lazy(()=>import('./Academy'))
const Dsa=lazy(()=>import('./Dsa'))
const Interview=lazy(()=>import('./Interview'))
const Import=lazy(()=>import('./Import'))
const Admin=lazy(()=>import('./Admin'))
const ServerEditor=lazy(()=>import('./ServerEditor'))
const Playground=lazy(async()=>({default:(await import('./Editor')).Playground}))

type Route=[string,string,LucideIcon]
const primary:Route[]=[['dashboard','Dashboard',LayoutDashboard],['learn','Learn',BookOpen],['practice','Practice',CodeXml],['import','Photo solver',ScanText],['dsa','DSA academy',Network],['editor','Code editor',Terminal],['interview','Interviews',BriefcaseBusiness],['tutor','AI tutor',Sparkles]]
const tools:Route[]=[['roadmaps','Roadmaps',Map],['progress','Progress',ChartNoAxesColumn],['notebook','Mistake notebook',NotebookPen],['review','Flashcards',Layers3],['saved','Bookmarks',Bookmark]]
const extra:Route[]=[['languages','Language support',CodeXml],['offline','Offline access',ArrowDownToLine],['settings','Settings',Settings2],['profile','Personalize',UserRound],['account','Account',UserRound],['privacy','Privacy policy',ShieldCheck],['terms','Terms of service',BookMarked]]
const allRoutes=primary.concat(tools,extra)
function route(){
  const [page,id]=location.hash.replace(/^#\/?/,'').split('/')
  try{return [page||'dashboard',id?decodeURIComponent(id):'']}catch{return ['dashboard','']}
}
function View({page,id,files}:{page:string,id:string,files:File[]}){
  switch(page){
    case 'learn': return <Academy id={id||undefined}/>
    case 'dsa': return <Dsa id={id||undefined}/>
    case 'practice': return <Practice/>
    case 'editor': case 'exam': case 'solve':return <Playground id={id||undefined} exam={page==='exam'}/>
    case 'import':return <Import files={files}/>
    case 'server':return <ServerEditor language={id}/>
    case 'interview':return <Interview/>
    case 'languages':return <Matrix/>
    case 'settings':return <Settings/>
    case 'profile':return <Onboarding/>
    case 'account':return <Auth/>
    case 'offline':return <Offline/>
    case 'roadmaps':return <Roadmaps/>
    case 'review':return <Review/>
    case 'saved':case 'notebook':return <Library saved={page==='saved'}/>
    case 'progress':return <Progress/>
    case 'tutor':return <Tutor/>
    case 'terms':case 'privacy':return <Legal privacy={page==='privacy'}/>
    case 'admin':return <Admin/>
    default:return <Dashboard/>
  }
}

function SearchDialog({close}:{close:()=>void}){
  const [q,set]=useState('')
  const items=[
    ...allRoutes.map(([page,label])=>({page,label,id:'',group:'Page'})),
    ...lessons.map(l=>({page:'learn',label:l.title,id:l.id,group:l.language})),
    ...problems.map(p=>({page:'solve',label:p.title,id:p.id,group:'Practice · '+p.topic})),
    ...topics.map(t=>({page:'dsa',label:t.title,id:t.id,group:'DSA'}))
  ].filter(i=>(i.label+' '+i.group).toLowerCase().includes(q.toLowerCase()))
  return <Modal title="Search CodeOrigin" close={close}>
    <input autoFocus placeholder="Search lessons, problems, and tools…" aria-label="Search" value={q} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&items[0]){close();go(items[0].page,items[0].id)}}}/>
    <div className="search-list">
      {items.slice(0,40).map(item=><button key={item.page+item.id} onClick={()=>{close();go(item.page,item.id)}}>{item.label}<span>{item.group}</span></button>)}
      {!items.length&&<p>No results. Try “Python” or “arrays”.</p>}
    </div>
  </Modal>
}
class Guard extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){analytics('crash')}
  render(){return this.state.failed?<div role="alert" className="card pad stack"><h2>This page could not load</h2><p>Check your offline download and try again. Your saved work is on this device.</p><button className="btn" onClick={()=>location.reload()}>Reload</button></div>:this.props.children}
}

function Shell(){
  const [[page,id],setRoute]=useState(route)
  const [menu,show]=useState('')
  const [files,setFiles]=useState<File[]>([])
  const [profile,setProfile]=useProfile()
  const [drawer,setDrawer]=useState(false)
  const [compact,setCompact]=useState(false)
  const [online,setOnline]=useState(navigator.onLine)
  const [ready,setReady]=useState(import.meta.env.VITE_EDITION==='android')
  const [toast,setToast]=useState('')
  const {user}=useSession()
  const [sync]=useStored('local:syncStatus','Off')
  const name=profile.name||user?.email.split('@')[0]||'Guest'
  const connected=import.meta.env.VITE_EDITION!=='android'&&online&&profile.mode!=='Offline'
  useEffect(()=>{
    document.documentElement.classList.toggle('dark',profile.dark)
  },[profile.dark])
  useEffect(()=>{
    document.title='CodeOrigin AI · '+(allRoutes.find(r=>r[0]===page)?.[1]||'Workspace')
  },[page])
  useEffect(()=>{
    const update=()=>{setRoute(route());setDrawer(false);show('');window.scrollTo(0,0);if(route()[0]!=='import')setFiles([])}
    const status=()=>setOnline(navigator.onLine)
    const keyboard=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();show('search')}
      if(e.key==='Escape'){setDrawer(false);show('')}
    }
    const onFiles=(e:Event)=>{setFiles((e as CustomEvent).detail);go('import')}
    let timer:number
    const alert=(e:Event)=>{setToast((e as CustomEvent).detail);clearTimeout(timer);timer=window.setTimeout(()=>setToast(''),5000)}
    const paste=(event:Event)=>{
      if(event.defaultPrevented||location.hash.startsWith('#/exam'))return
      const images=Array.from((event as ClipboardEvent).clipboardData?.files??[]).filter(f=>f.type.startsWith('image/'))
      if(!images.length)return
      event.preventDefault()
      show('')
      setFiles(images)
      go('import')
    }
    const handlers:Record<string,EventListener>={paste,hashchange:update,offline:status,online:status,'import-images':onFiles,notice:alert,keydown:keyboard as EventListener}
    Object.entries(handlers).forEach(([k,f])=>window.addEventListener(k,f))
    if('serviceWorker' in navigator)void navigator.serviceWorker.ready.then(()=>setReady(true))
    return ()=>{Object.entries(handlers).forEach(([k,f])=>window.removeEventListener(k,f));clearTimeout(timer)}
  },[])
  const nav=([key,label,Icon]:Route)=>{
    const active=page===key||(key==='practice'&&['solve','exam'].includes(page))
    return <a href={'#/'+key} onClick={()=>setDrawer(false)} title={label} key={key} aria-current={active?'page':undefined}><Icon/><span>{label}</span></a>
  }
  const close=()=>show('')
  return <div className={'shell '+(drawer?'open ':'')+(compact?'compact':'')}>
    <a href="#main-content" className="skip" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Skip to content</a>
    {drawer&&<button className="scrim" aria-label="Close menu" onClick={()=>setDrawer(false)}/>}
    <aside className="sidebar">
      <a className="brand" href="#/dashboard" aria-label="CodeOrigin AI"><img src={import.meta.env.BASE_URL+'icon.svg'} alt=""/><span>CodeOrigin <em>AI</em></span></a>
      <nav aria-label="Main"><small>Workspace</small>{primary.map(nav)}<small>My space</small>{tools.map(nav)}</nav>
      <div className="sidebar-foot">
        <button className="install" onClick={()=>go('offline')} title="Install app"><ArrowDownToLine size={19}/><span>{import.meta.env.VITE_EDITION==='android'?'Offline access':'Install app'}</span></button>
        {nav(['settings','Settings',Settings2])}
      </div>
    </aside>
    <div className="workspace">
      <header className="top">
        <button aria-label="Toggle sidebar" className="icon-btn" onClick={()=>matchMedia('(max-width: 970px)').matches?setDrawer(!drawer):setCompact(!compact)}><PanelLeft className="wide"/><Menu className="small"/></button>
        <a href="#/dashboard" className="mobile-brand"><img src={import.meta.env.BASE_URL+'icon.svg'} alt=""/>CodeOrigin <em>AI</em></a>
        <button className="search" aria-label="Search lessons, problems, and more" onClick={()=>show('search')}><Search size={18}/><span>Search lessons, problems, and more...</span><kbd>{/Mac/.test(navigator.platform)?"⌘":"Ctrl"} K</kbd></button>
        <div className="top-actions">
          <button className={'connection '+(connected?'':'disconnected')} onClick={()=>go('offline')}><i/>{connected?'Online':'Offline'}</button>
          <button className="icon-btn theme" aria-label={profile.dark?'Use light theme':'Use dark theme'} onClick={()=>setProfile({...profile,dark:!profile.dark})}>{profile.dark?<Sun/>:<Moon/>}</button>
          <button className="icon-btn alerts" aria-label="Notifications" onClick={()=>show('alerts')}><Bell/>{sync.includes('Choose')&&<i/>}</button>
          <button className="identity" aria-label="Account menu" onClick={()=>show('account')}><b>{name[0]?.toUpperCase()}</b><span>{name}</span><ChevronDown size={16}/></button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <Guard key={page+id}><Suspense fallback={<p className="pad" role="status">Loading workspace…</p>}><View page={page} id={id} files={files}/></Suspense></Guard>
      </main>
      <footer>CodeOrigin AI · Developed by Chetkuri Indu<div><a href="#/languages">Language support</a><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a></div></footer>
    </div>
    {menu==='search'&&<SearchDialog close={close}/>}
    {menu==='alerts'&&<Modal title="Notifications" close={close}><div className="list-links">
      <button onClick={()=>{go('offline');close()}}><Wifi/>{ready?'Offline library ready':'Check offline access'}<ChevronRight/></button>
      <button onClick={()=>{go('settings');close()}}><Database/>Sync · {sync}<ChevronRight/></button>
      <button onClick={()=>{go('review');close()}}><Layers3/>Check due flashcards<ChevronRight/></button>
    </div></Modal>}
    {menu==='account'&&<Modal title={user?.email||'Guest workspace'} close={close}><div className="list-links">
      {([...extra.filter(x=>['profile','account','settings','offline','languages'].includes(x[0])),...(user?.admin?[['admin','Administration',ShieldCheck] as Route]:[])]).map(([key,label,Icon])=><button key={key} onClick={()=>{go(key);close()}}><Icon/>{key==='account'&&!user&&!import.meta.env.VITE_EDITION?'Sign in or register':label}<ChevronRight/></button>)}
    </div></Modal>}
    {toast&&<div role="status" className="toast">{toast}</div>}
  </div>
}
init().then(()=>createRoot(document.getElementById('root')!).render(<Shell/>))
