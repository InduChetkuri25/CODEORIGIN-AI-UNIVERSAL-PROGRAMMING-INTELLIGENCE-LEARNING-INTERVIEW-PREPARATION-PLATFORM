import { exportText } from './exportText'
import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowDownToLine, CheckCircle2, ChevronRight, Cloud, Database,
  Languages, MonitorSmartphone, Pencil, RefreshCw, Settings2, ShieldCheck, UserRound,
} from 'lucide-react'
import { lessons, levels } from '../../../packages/content/lessons'
import { problems } from '../../../packages/content/problems'
import { Header, Modal } from './Dashboard'
import Packs from './Packs'
import {
  api, backup, clearDevice, download, go, isOnline, localDay, notice, refreshSession,
  replaceData, save, setSync, signOut, synchronize, useProfile, useSession, useStored, useSyncMeta,
} from './store'
import './settings.css'

export const languages = [...new Set(lessons.map(lesson => lesson.language))]
export const careers = ['Software Engineer', 'Full-Stack', 'Frontend', 'Backend', 'Data Analyst', 'Data Scientist', 'AI Engineer', 'ML Engineer', 'Data Engineer', 'Cloud Engineer', 'Cybersecurity Engineer', 'Competitive Programmer']
const interests = ['Learn from scratch', 'Improve skills', 'Practice', 'New language', 'Placements', 'Interviews', 'DSA', 'SQL', 'Debugging', 'Projects', 'Competitive programming', 'Unrestricted practice']

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

function Choices({ options, selected, onChange }: {
  options: string[], selected: string[], onChange: (values:string[])=>void
}) {
  return <div className="row wrap">{options.map(value => {
    const active = selected.includes(value)
    return <button key={value} type="button" className="chip" aria-pressed={active}
      onClick={()=>onChange(active ? selected.filter(item => item !== value) : [...selected, value])}>
      {active && <CheckCircle2 size={15}/>} {value}
    </button>
  })}</div>
}

export function Onboarding() {
  const [profile, setProfile] = useProfile()
  const [draft, edit] = useState(profile)
  function select(key:'language'|'experience'|'career'|'explanation', label:string, options:string[]) {
    return <label className="field">{label}
      <select value={draft[key]} onChange={event=>edit({...draft,[key]:event.target.value})}>
        {options.map(option=><option key={option}>{option}</option>)}
      </select>
    </label>
  }
  function text(key:'name'|'goals'|'interview'|'strengths'|'weaknesses', label:string, placeholder:string) {
    return <label className="field">{label}
      <input value={draft[key]} maxLength={key==='name'?40:240} placeholder={placeholder}
        onChange={event=>edit({...draft,[key]:event.target.value})}/>
    </label>
  }
  function submit(event:FormEvent) {
    event.preventDefault()
    setProfile({...draft, name:draft.name.trim(), languages:[...new Set([draft.language,...draft.languages])], onboarded:true})
    save('learning-track',draft.language)
    go('dashboard')
    notice('Learning preferences saved.')
  }
  return <>
    <Header title="Personalize your learning" description="Choose a starting point. You can edit these preferences anytime.">
      <button className="btn secondary" onClick={()=>go('dashboard')}>{profile.onboarded?'Cancel':'Skip for now'}</button>
    </Header>
    <form className="stack" onSubmit={submit}>
      <section className="card pad stack">
        <h2>About you</h2>
        <div className="split">
          {text('name','Display name','Guest')}
          {select('experience','Experience',levels)}
          {select('language','Preferred programming language',languages)}
          {select('explanation','Explanation language',['Simple English','Technical English','Telugu','Hindi','Mixed'])}
          {select('career','Career interest',careers)}
          <label className="field">Daily practice goal
            <select value={draft.daily} onChange={event=>edit({...draft,daily:Number(event.target.value)})}>
              {[10,15,20,30,45,60,90,120].map(time=><option key={time} value={time}>{time} minutes</option>)}
            </select>
          </label>
        </div>
      </section>
      <section className="card pad stack">
        <h2>What would you like to work on?</h2>
        <Choices options={interests} selected={draft.interests} onChange={interests=>edit({...draft, interests})}/>
        <details className="co-details">
          <summary>Languages and technologies to learn ({draft.languages.length})</summary>
          <Choices options={languages} selected={draft.languages} onChange={languages=>edit({...draft,languages})}/>
        </details>
        <div className="split">
          {text('goals','Learning goals','Build a project')}
          {text('interview','Interview goals','Prepare for my first internship')}
          {text('strengths','Strengths','Working with arrays')}
          {text('weaknesses','Areas to improve','Debugging recursive functions')}
        </div>
        <button type="submit" className="btn">Save preferences</button>
      </section>
    </form>
  </>
}

function LocalWorkspace(){
  return <section className="card stack pad co-section"><h2>Saved on this device</h2>
    <p>Practice as a guest with local lessons, coding tools and a rule-based tutor. Cloud sync requires a server. Online photo solving is optional through Puter in the web app.</p>
    <a className="link" href="#/settings">Manage your data and backups</a>
  </section>
}
export function Auth() {
  if(import.meta.env.VITE_EDITION)return <><Header title="Your workspace"/><LocalWorkspace/></>
  const {user} = useSession()
  const [register, setRegister] = useState(false)
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [busy,setBusy] = useState(false)
  const [deleting,setDeleting] = useState(false)
  const [error,setError] = useState('')
  async function submit(event:FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if(user) {
        await signOut(deleting,password)
        notice(deleting?'Cloud account deleted. Device data is kept.':'Signed out. Your work is still on this device.')
        setDeleting(false)
      } else {
        await api(register?'/auth/signup':'/auth/login','POST',{email,password})
        await refreshSession()
        go('settings')
        notice(register?'Account created. Sync is optional.':'Signed in.')
      }
      setPassword('')
    } catch (error) {
      setError(errorText(error))
    } finally {
      setBusy(false)
    }
  }
  const title = user ? deleting ? 'Delete account' : 'Sign out' : register ? 'Create account' : 'Sign in'
  return <div className="co-account">
    <Header title="Your account"/>
    <form className="card pad stack" onSubmit={submit}>
      <div className="row"><span className="symbol purple"><UserRound/></span><h2>{user?.email||title}</h2></div>
      {user ? <>
        <p>{deleting?'Deleting your account removes your cloud snapshot, personal tutor cache, sessions and linked reports. Confirm with your password. Device data is managed separately in Settings.':'This browser keeps a shared learning workspace. Signing out keeps drafts, notes and progress on the device.'}</p>
        {user.admin && !deleting && <button className="link" type="button" onClick={()=>go('admin')}>Administration</button>}
      </>:<>
        <p className="muted">Use a free account for optional cloud sync and connected services. You can practice offline as a guest.</p>
        <label className="field">Email<input type="email" value={email} autoComplete="email" required maxLength={254} onChange={event=>setEmail(event.target.value)}/></label>
      </>}
      {(!user||deleting)&&<label className="field">Password
        <input type="password" autoComplete={!user&&register?'new-password':'current-password'} value={password} required minLength={8} maxLength={256} placeholder="At least 8 characters" onChange={event=>setPassword(event.target.value)}/>
      </label>}
      {error&&<p className="danger" role="alert">{error}</p>}
      <div className="row wrap">
        <button className="btn" type="submit" disabled={busy}>{busy?'Please wait…':title}</button>
        {user?<button className="btn secondary" disabled={busy} type="button" onClick={()=>{setError('');setDeleting(!deleting);setPassword('')}}>{deleting?'Cancel':'Delete account'}</button>:
          <button className="link" disabled={busy} type="button" onClick={()=>{setError('');setRegister(!register)}}>{register?'Sign in instead':'Create account'}</button>}
      </div>
      {!user&&<a className="link" href="#/dashboard">Continue as guest</a>}
      <a className="link" href="#/settings">Back to settings</a>
    </form>
  </div>
}

function exportBackup() {
  download('codeorigin-'+localDay()+'.json',backup())
}
function SyncPanel(){
  if(import.meta.env.VITE_EDITION)return <LocalWorkspace/>
  const {user}=useSession()
  const state=useSyncMeta()
  const [status]=useStored('local:syncStatus','Off')
  const [conflict]=useStored<{revision:number,data:Record<string,unknown>}|null>('local:conflict',null)
  const [confirm,setConfirm]=useState('')
  const enabled=user && state.owner===user.id
  async function keepVersion(){
    if(!conflict||!enabled)return
    const next={...state,revision:conflict.revision}
    try{
      if(confirm==='cloud')await replaceData(conflict.data,{...next,dirty:false})
      else{
        save('local:sync',{...next,dirty:true})
        save('local:conflict',null)
        await synchronize()
      }
    } catch(error){notice(errorText(error))}
    setConfirm('')
  }
  return <section className="card stack pad co-section">
    <h2><Cloud/> Cloud sync</h2>
    <p>Sync your profile, learning activity, notes and editor drafts with your account. Turning this off keeps your last cloud copy. Offline changes retry while the app is open.</p>
    {user?<label className="row"><input type="checkbox" checked={!!enabled} onChange={e=>setSync(e.target.checked)}/>Sync this device with {user.email}</label>:
      <a href="#/account" className="link">Sign in to enable sync <ChevronRight/></a>}
    {enabled&&<>
      <div className="flexline wrap"><span role="status">{status}</span>
        {!conflict&&<button className="link" onClick={()=>void synchronize()}><RefreshCw/>Sync now</button>}
      </div>
      {conflict&&<>
        <p>Both copies changed. Save a backup of each before choosing a version.</p>
        <div className="row wrap"><button className="link" onClick={exportBackup}>Export device</button>
        <button className="link" onClick={()=>download('codeorigin-cloud.json',{format:'codeorigin-v1',data:conflict.data})}>Export cloud</button></div>
        <div className="row wrap"><button className="btn secondary" onClick={()=>setConfirm('device')}>Keep device</button>
          <button className="btn secondary" onClick={()=>setConfirm('cloud')}>Keep cloud</button></div>
        {confirm&&<Modal title="Replace saved work?" close={()=>setConfirm('')}>
          <p>{confirm==='cloud'?'Use the cloud copy to replace your local learning records and drafts.':'Use this device’s learning records and drafts to replace the cloud copy.'}</p>
          <button className="btn" onClick={keepVersion}>Keep {confirm} version</button>
        </Modal>}
      </>}
    </>}
  </section>
}

function DeviceData(){
  const [file,setFile]=useState<File>()
  const [clear,setClear]=useState(false)
  const [error,setError]=useState('')
  const [storage,setStorage]=useState<StorageEstimate>()
  useEffect(()=>{
    navigator.storage?.estimate?.().then(setStorage).catch(()=>{})
  },[])
  async function restore(){
    if(!file)return
    try{
      if(file.size>50*1024*1024)throw Error('Choose a JSON backup smaller than 50 MB.')
      const archive=JSON.parse(await file.text())
      if(archive?.format!=='codeorigin-v1')throw Error('Choose a CodeOrigin JSON backup.')
      await replaceData(archive.data)
    }catch(error){
      setFile(undefined)
      setError(errorText(error))
    }
  }
  return <section className="card stack pad co-section">
    <h2><Database/> Device storage</h2>
    {storage?.usage!==undefined&&storage.quota?
      <div><p>{(storage.usage/1048576).toFixed(1)} MB used of {(storage.quota/1048576).toFixed(0)} MB available to this site</p>
        <progress max={storage.quota} value={storage.usage} aria-label="Site storage used"/></div>:<p>Storage estimate unavailable in this browser.</p>}
    <p>Export your local data, including drafts and recorded edits, as a private JSON file.</p>
    <div className="row wrap">
      <button className="btn secondary" onClick={exportBackup}><ArrowDownToLine/>Export backup</button>
      <label className="btn secondary co-file">Restore backup<input type="file" accept="application/json,.json" onChange={event=>{
        setFile(event.target.files?.[0]);setError('');event.target.value=''
      }}/></label>
    </div>
    {file&&<Modal title="Restore your backup?" close={()=>setFile(undefined)}>
      <p>Replace this device’s records with {file.name} and turn off sync. Save your current backup first.</p>
      <button className="btn" onClick={restore}>Replace local records</button>
    </Modal>}
    {error&&<p role="alert" className="danger">{error}</p>}
    <button className="link danger" onClick={()=>setClear(true)}>Clear device data</button>
    {clear&&<Modal title="Clear learning data?" close={()=>setClear(false)}>
      <p>This permanently deletes this browser’s local learning data, preferences, saved explanations and drafts. Your cloud account can be managed separately.</p>
      <button className="btn" onClick={()=>clearDevice().catch(error=>notice(errorText(error)))}>Delete device data</button>
    </Modal>}
  </section>
}

function Connection(){
  if(import.meta.env.VITE_EDITION)return null
  const [profile,setProfile]=useProfile()
  const {aiAvailable,user,remaining}=useSession()
  const [status]=useStored('local:syncStatus','Off')
  function mode(value:string){
    setProfile({...profile,mode:value})
    if(value!=='Offline')void refreshSession()
  }
  return <section className="card stack pad co-section">
    <h2><Settings2/> Connectivity</h2>
    <div className="row wrap">{['Automatic','Online','Offline'].map(option=>
      <button className="chip" key={option} aria-pressed={profile.mode===option} onClick={()=>mode(option)}>{option}</button>)}</div>
    <p>{profile.mode==='Offline'?'Online API requests are paused. Use local lessons, exercises and browser runtimes.':'Connected services use the network when available. Your browser keeps your work locally during interruptions.'}</p>
    <div className="co-info">
      <span>On-device tutor</span><strong>Rule-based</strong>
      <span>Model access</span><strong>{!isOnline()?'Offline':!aiAvailable?'Unavailable':!user?'Sign in':remaining+' requests left today'}</strong>
      <span>Sync</span><strong>{status}</strong>
    </div>
    <a href="#/languages" className="link"><Languages/> Language support matrix</a>
  </section>
}

function Reminder() {
  const [time,setTime]=useState('18:00')
  const [profile]=useProfile()
  function add(){
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
    const date=localDay().replaceAll('-','')
    const calendar=[
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CodeOrigin AI//Study//EN','BEGIN:VEVENT',
      'UID:'+crypto.randomUUID()+'@codeorigin','DTSTAMP:'+stamp,
      'DTSTART:'+date+'T'+time.replace(':','')+'00','DURATION:PT'+profile.daily+'M',
      'RRULE:FREQ=DAILY','SUMMARY:CodeOrigin AI practice','BEGIN:VALARM','ACTION:DISPLAY',
      'DESCRIPTION:Time to practice','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR',''
    ]
    exportText('CodeOrigin-practice.ics',calendar.join('\r\n'),'text/calendar')
  }
  return <div className="stack">
    <h3>Daily reminder</h3>
    <div className="row wrap"><input type="time" value={time} aria-label="Study reminder time" onChange={event=>setTime(event.target.value)}/>
      <button className="btn secondary" disabled={!time} onClick={add}>Save calendar event</button></div>
    <p>Import the file into your calendar to enable a daily alert. Manage or remove it there.</p>
  </div>
}

export function Settings(){
  const {user}=useSession()
  const [profile,setProfile]=useProfile()
  return <>
    <Header title="Settings" description="Manage your preferences and saved work."/>
    <div className="split co-settings">
      <div className="stack">
        <section className="card stack pad co-section">
          <h2><UserRound/> {profile.name||user?.email||'Guest workspace'}</h2>
          <div className="row wrap">
            <a className="btn secondary" href="#/profile"><Pencil/>Personalize</a>
            <a className="link" href="#/account">{import.meta.env.VITE_EDITION?'About this workspace':user?'Manage account':'Sign in or register'}<ChevronRight/></a>
          </div>
          <label className="row"><input type="checkbox" checked={profile.dark} onChange={e=>setProfile({...profile,dark:e.target.checked})}/>Dark theme</label>
          <a href="#/offline" className="link"><MonitorSmartphone/> Install and use offline</a>
          {user?.admin&&<a href="#/admin" className="link">Administration</a>}
        </section>
        <Connection/>
        <SyncPanel/>
      </div>
      <div className="stack">
        <DeviceData/>
        <section className="card stack pad co-section">
          <h2><ShieldCheck/> Privacy</h2>
          <label className="row"><input type="checkbox" checked={profile.provenance} onChange={event=>setProfile({...profile,provenance:event.target.checked})}/>Record my local edit timeline</label>
          <p>Replay edits in the code editor. Recorded timelines stay on your device unless you export them.</p>
          {!import.meta.env.VITE_EDITION&&<label className="row"><input type="checkbox" checked={profile.analytics} onChange={event=>setProfile({...profile,analytics:event.target.checked})}/>Send aggregate usage and crash counts</label>}
          <div className="row wrap"><a href="#/privacy" className="link">Privacy policy</a><a href="#/terms" className="link">Terms of service</a></div>
          <hr/><Reminder/>
        </section>
      </div>
    </div>
  </>
}

type InstallEvent = Event & {prompt:()=>Promise<void>,userChoice:Promise<{outcome:string}>}
let promptEvent: InstallEvent|undefined
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event as InstallEvent
  window.dispatchEvent(new Event('co-install'))
})
window.addEventListener('appinstalled',()=>{
  promptEvent=undefined
  window.dispatchEvent(new Event('co-install'))
})

function InstallPanel(){
  if(import.meta.env.VITE_EDITION==='android')return <section className="card pad stack co-section">
    <h2>CodeOrigin AI for Android</h2><strong className="row success"><CheckCircle2/>Offline ready</strong>
    <p>{lessons.length} lessons, {problems.length} coding problems, Python, JavaScript and printed English text recognition are included in the app.</p>
    <a className="link" href="#/learn">Browse courses <ChevronRight/></a>
  </section>
  const [prompt,setPrompt]=useState(promptEvent)
  const [installed,setInstalled]=useState(matchMedia('(display-mode: standalone)').matches)
  const [ready,setReady]=useState(false)
  const [status,setStatus]=useState('Preparing offline files. Leave this page open while connected.')
  useEffect(()=>{
    const change=()=>setPrompt(promptEvent)
    const installed=()=>setInstalled(true)
    window.addEventListener('co-install',change)
    window.addEventListener('appinstalled',installed)
    let active=true
    let timeout=0
    if(!('serviceWorker' in navigator)||!('caches' in window)){
      setStatus('Offline storage requires a secure browser connection. Open the HTTPS app in Chrome or Edge.')
    }else if(import.meta.env.DEV){
      setStatus('Offline files are available in the production build.')
    }else{
      timeout=window.setTimeout(()=>setStatus('Offline setup is taking longer than expected. Check the connection and available storage, then reload to retry.'),60000)
      navigator.serviceWorker.ready.then(async()=>{
        const files=['/index.html','/pyodide/pyodide.asm.wasm','/pyodide/pyodide.js','/pyodide/pyodide.asm.js',
          '/pyodide/python_stdlib.zip','/pyodide/pyodide-lock.json','/ocr/eng.traineddata.gz']
        const cached=await Promise.all(files.map(file=>caches.match(import.meta.env.BASE_URL+file.slice(1),{ignoreSearch:true})))
        if(!active)return
        window.clearTimeout(timeout)
        if(cached.every(Boolean)){
          setReady(true)
          setStatus('Offline ready')
        }else setStatus('Offline files are incomplete. Reconnect and reload before going offline.')
      }).catch(()=>setStatus('Could not verify cached files. Check browser storage permissions and retry.'))
    }
    return ()=>{
      active=false
      window.clearTimeout(timeout)
      window.removeEventListener('co-install',change)
      window.removeEventListener('appinstalled',installed)
    }
  },[])
  async function install(){
    if(!prompt)return
    try{
      await prompt.prompt()
      await prompt.userChoice
    }catch(error){notice(errorText(error))}
    promptEvent=undefined
    setPrompt(undefined)
  }
  return <section className="card pad stack co-section">
    <h2><MonitorSmartphone/> {installed?'Installed app':'Install CodeOrigin AI'}</h2>
    <strong className={'row '+(ready?'success':'')} role="status">{ready&&<CheckCircle2 size={20}/>}{status}</strong>
    {ready&&<p>Access {lessons.length} lessons, {problems.length} programming problems, Python 3, JavaScript and English image recognition offline.{!import.meta.env.VITE_EDITION&&' Reconnect for account services and sync.'}</p>}
    {import.meta.env.VITE_EDITION==='pages'&&<a className="btn secondary" href="../CodeOrigin-AI-v1.2.1.apk" download><ArrowDownToLine/> Download Android APK v1.2.1</a>}
    {!installed&&<>
      {prompt&&<button className="btn" onClick={install}><ArrowDownToLine/>Install now</button>}
      <p><strong>Laptop</strong> · In Chrome or Edge, use the install icon in the address bar or select Install from the browser menu.</p>
      <p><strong>Android</strong> · In Chrome, open the menu and choose Add to Home screen, then Install.</p>
    </>}
    <a className="link" href="#/learn">Browse courses <ChevronRight/></a>
  </section>
}

export function Offline(){
  return <>
    <Header title="Offline access" description="Complete setup on each device before disconnecting."/>
    <div className="split co-settings">
      <div className="stack"><InstallPanel/><Connection/></div>
      <div className="stack"><DeviceData/><SyncPanel/></div>
    </div>
    <Packs/>
  </>
}

export function Matrix(){
  const [server,setServer]=useState<string[]>([])
  const [message,setMessage]=useState('Checking connected runners…')
  const [filter,setFilter]=useState('')
  useEffect(()=>{
    api<{languages:string[]}>('/runtimes').then(({languages})=>{
      setServer(languages)
      setMessage(languages.length?'Server runs require sign-in and a network connection.':'No server runners are connected.')
    }).catch(error=>setMessage(errorText(error)))
  },[])
  const browser=['Python','JavaScript']
  const tier=(language:string)=>browser.includes(language)?'A':server.includes(language)?'B':'D'
  const visible=languages.filter(language=>language.toLowerCase().includes(filter.trim().toLowerCase()))
  return <>
    <Header title="Language support matrix" description={languages.length+' tracks · '+lessons.length+' lessons'}/>
    <div className="stack">
      <section className="card pad stack co-section">
        <div className="co-matrix-key">
          <div><h3>A · Browser</h3><p>Python 3 via Pyodide and JavaScript in isolated workers.</p></div>
          <div><h3>B · Server</h3><p role="status">{message}</p></div>
          <div><h3>C · Local runtime</h3><p>No external device runtimes are connected.</p></div>
          <div><h3>D · Learning</h3><p>Reading, example code and quizzes. Generation requires a configured tutor.</p></div>
        </div>
        <input type="search" aria-label="Filter languages" value={filter} onChange={event=>setFilter(event.target.value)} placeholder="Find a language or technology"/>
        <table className="co-matrix">
          <thead><tr><th>Track</th><th>Tier</th><th>Lessons</th><th>Run</th></tr></thead>
          <tbody>{visible.map(language=>{
            const course=lessons.filter(lesson=>lesson.language===language)
            const capability=tier(language)
            return <tr key={language}>
              <th scope="row"><button className="link" onClick={()=>{save('learning-track',language);go('learn')}}>{language==='Python'?'Python 3':language==='Python 2'?'Python 2 (legacy)':language}</button></th>
              <td>{capability}</td><td>{course.length}</td>
              <td>{capability==='D'?'—':<button className="link" onClick={()=>capability==='A'?go('editor',language.toLowerCase()):go('server',language)}>Open</button>}</td>
            </tr>
          })}</tbody>
        </table>
        {!visible.length&&<p>No matching tracks.</p>}
      </section>
    </div>
  </>
}

export function Legal({privacy}:{privacy:boolean}){
  return <>
    <Header title={privacy?'Privacy policy':'Terms of service'} description="CodeOrigin AI · Developed by Chetkuri Indu"/>
    <article className="stack card pad co-section">
      {privacy?<><h2>Learning data on this device</h2>
        <p>Your profile, answers, notes and drafts are stored in this browser. Other users of this browser profile can see them, including after sign-out. Optional edit recording captures code snapshots. Export a backup, change preferences or clear local learning data in Settings. Browser site controls can clear the entire cached app.</p>
        <h2>Online services</h2>
        <p>Online AI in the photo solver uses Puter. Signing in can keep you connected in this browser. Choose Disconnect Puter after use on a shared device. Generating an answer sends the question and selected photos to Puter and its AI provider. Automatic sending only applies if enabled on the current solver screen. An online request may incur usage charges even if cancelled. The local similarity check stays on this device.</p>
        <p>Registration stores your email and a salted password hash. A session cookie keeps you signed in for up to seven days. Enabling sync sends a learning snapshot including preferences, drafts, submissions and notes to the server. Disabling sync leaves the last cloud copy in place.</p>
        <p>When you request connected assistance, your prompt, selected code or image can be sent to configured model providers. Their retention policies apply. Successful responses can be cached for 24 hours on the server and saved locally until cleared. Connected language runners receive submitted source and input. Repository access requires GitHub authorization. Revoke that grant in GitHub settings.</p>
        <h2>Control and retention</h2>
        <p>Delete your account from the account page to remove your server profile, synced snapshot, sessions, tutor cache and linked reports. Guest reports and anonymous aggregate counts have no account link. If enabled, usage reporting sends event types and applicable problem identifiers. Contact the operator of your installation for data access, correction and privacy concerns.</p></>:<>
        <h2>Educational use</h2><p>Use original material or content you have permission to share. Respect assessment rules and repository access rights. Protect private information and credentials in files, code and feedback.</p>
        <h2>Responsible practice</h2><p>Run educational programs within resource limits. Avoid disruptive workloads, attempts to access other accounts or abusive uploads. Operators can suspend accounts and review problem reports. Use the report option in a practice problem to flag incorrect content.</p>
        <h2>Results and assessments</h2><p>Test reports cover the cases executed. Check generated suggestions before relying on them. Similarity findings describe overlap and cannot establish authorship. Practice assessments rely on browser restrictions and learner honesty.</p>
        <h2>Free access</h2><p>Built-in practice is free. Connected tutoring depends on provider availability and allows up to 20 uncached answers per account per UTC day. Continue with the local rule-based teacher and saved materials when the limit is reached.</p></>}
      <a className="link" href="#/settings">Manage settings</a>
    </article>
  </>
}
