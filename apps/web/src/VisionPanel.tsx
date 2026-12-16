import {useEffect,useRef,useState} from 'react'
import {Copy,Play,ScanSearch,Sparkles} from 'lucide-react'
import {capability,clearCloudCache,generate,languages,loadCloud,type Mode,type Draft} from './vision'
import {runCode} from '../../../packages/runner'
import {Overlap} from './Overlap'
import {useSession} from './store'

export function useVision(){
  const [mode,select]=useState<Mode>('library')
  const [client,connect]=useState<Awaited<ReturnType<typeof loadCloud>>>()
  const [signed,sign]=useState(false)
  const [automatic,auto]=useState(false)
  const [lang,language]=useState('Python')
  const [model,attach]=useState<File>()
  const [device,detect]=useState<string>()
  const [result,finish]=useState<Draft>()
  const [error,warn]=useState('')
  const [working,status]=useState('')
  const active=useRef<AbortController|null>(null)
  const images=useRef<File[]>([])
  const revision=useRef(0)
  const options=useRef<HTMLDivElement>(null)
  const {user,aiAvailable}=useSession()
  useEffect(()=>{
    void capability().then(kind=>{
      detect(kind)
      if(kind)select(current=>current==='library'?'device':current)
    })
    return ()=>{revision.current++;active.current?.abort();clearCloudCache()}
  },[])
  function reset(){
    revision.current++
    active.current?.abort()
    active.current=null
    status('');finish(undefined);warn('')
  }
  async function solve(source:string){
    reset()
    if(!source.trim()&&!images.current.length)return
    const controller=new AbortController()
    active.current=controller
    const timer=setTimeout(()=>controller.abort(),mode==='file'?300000:95000)
    const signal=controller.signal
    status(mode==='file'?'Generating locally. This may take a few minutes…':'Reading the question and writing a solution…')
    try{
      const response=await Promise.race([
        generate(mode,source,images.current,lang,signal,client,model),
        new Promise<never>((_,reject)=>signal.addEventListener('abort',()=>reject(Error('Answer timed out. Try a shorter question.')),{once:true}))
      ])
      if(active.current===controller){finish(response);return true}
    }catch(e){
      if(active.current===controller){
        warn(e instanceof Error&&e.message.length<170?e.message:'The model did not respond. Check the account, image and connection.')
        options.current?.scrollIntoView({block:'start'})
      }
    }finally{
      clearTimeout(timer)
      if(active.current===controller){status('');active.current=null}
    }
  }
  const remote=mode==='cloud'||mode==='server'
  const ready=(mode==='server'&&!!user&&aiAvailable)||(mode==='cloud'&&signed)||(mode==='file'&&!!model)||(mode==='device'&&!!device)
  async function signIn(){
    try{
      status('Waiting for sign-in…')
      if(!client)return
      if(!client.auth.isSignedIn())await client.auth.signIn()
      sign(client.auth.isSignedIn())
      warn('')
    }catch{warn('Sign-in did not complete. Allow the Puter sign-in window or use an offline option.')}
    finally{status('')}
  }
  async function change(next:Mode){
    reset();select(next);auto(false)
    if(next!=='cloud'||client)return
    try{
      status('Loading Puter…')
      const sdk=await loadCloud()
      connect(sdk);sign(sdk.auth.isSignedIn())
    }catch{warn('Could not load Puter. Check the connection and open the app in a browser tab.')}
    finally{status('')}
  }
  const android=import.meta.env.VITE_EDITION==='android'
  const controls=<div ref={options} className="vision-options">
    <div className="im-top"><h2><Sparkles size={18}/> Answer mode</h2><span className="tag">{remote?'Online':'On device'}</span></div>
    <div className="im-row">
      <button className="chip" aria-pressed={mode==='library'} onClick={()=>change('library')}>Practice library</button>
      {!android&&<button className="chip" aria-pressed={mode==='cloud'} onClick={()=>change('cloud')}>Online AI</button>}
      {device&&<button className="chip" aria-pressed={mode==='device'} onClick={()=>change('device')}>Browser AI</button>}
      <button className="chip" aria-pressed={mode==='file'} onClick={()=>change('file')}>Local model</button>
      {user&&aiAvailable&&<button className="chip" aria-pressed={mode==='server'} onClick={()=>change('server')}>Server AI</button>}
    </div>
    {mode==='library'&&<small>Instant offline answers for known exercises. {android?'Load a GGUF model or open the online solver for other questions.':'For a new question, select Online AI to use Puter. Sign-in and usage limits apply.'}</small>}
    {android&&<><a className="btn secondary" href="https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/#/import">Open online AI in browser</a><small>Choose Online AI there and add your photo. Images stay in this app until you select them in the browser.</small></>}
    {mode==='cloud'&&<>
      <small>Generate sends the selected photos and question text to Puter and its AI provider for GPT-4.1 mini. Remove personal details first. Your Puter account limits and charges may apply.</small>
      {client&&!signed&&<button className="btn" disabled={!!working} onClick={signIn}>Sign in with Puter</button>}
      {signed&&<button className="link" onClick={()=>{reset();auto(false);client?.auth.signOut();sign(false);clearCloudCache()}}>Disconnect Puter</button>}
    </>}
    {mode==='device'&&<small>{device==='vision'?'Your browser model reads the photo and text locally.':'Your browser model uses the extracted text locally.'}</small>}
    {mode==='file'&&<><small>Choose a trusted instruction-tuned GGUF file, such as Qwen2.5-Coder 0.5B Instruct Q4 (around 400 MB). It reads the extracted text offline. No automatic download.</small>
      <input aria-label="Local GGUF model" type="file" accept=".gguf" onChange={e=>{reset();attach(e.target.files?.[0])}}/>
    </>}
    {mode==='server'&&<small>Generate sends one picture and its text to the configured AI server. Remove personal information first.</small>}
    {mode!=='library'&&<label className="im-row">Answer language
      <select aria-label="Answer language" value={lang} onChange={e=>{reset();language(e.target.value)}}>{languages.map(l=><option key={l}>{l}</option>)}</select>
    </label>}
    {remote&&ready&&<label className="im-row"><input type="checkbox" checked={automatic} onChange={e=>{revision.current++;auto(e.target.checked)}}/> Automatically send new photos and their text for answers while this solver stays open. Combined or mixed uploads require Generate. Usage may cost money.</label>}
    {working&&<div className="im-top"><span role="status">{working}</span>{active.current&&<button className="link" onClick={reset}>Cancel</button>}</div>}
    {error&&<p className="im-warn" role="alert">{error}</p>}
  </div>
  const onlineLink=android
    ? <a className="link" href="https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/#/import">Open online AI in browser and add your photo there</a>
    : <button className="btn secondary" onClick={()=>{void change('cloud');options.current?.scrollIntoView({block:'start'})}}>Try Online AI for this question</button>
  return {controls,working,mode,result,ready,images,solve,reset,revision,remote,onlineLink,automatic:ready&&(!remote||automatic)}
}

export function Generated({draft,showLibrary}:{draft:Draft,showLibrary:()=>void}){
  const [input,setInput]=useState(draft.example?.input||'')
  const [result,report]=useState('')
  const [copied,feedback]=useState('')
  const [running,setRunning]=useState(false)
  const run=useRef<AbortController|null>(null)
  useEffect(()=>()=>run.current?.abort(),[])
  const runtime=draft.language==='Python'?'python':draft.language==='JavaScript'?'javascript':null
  async function test(){
    if(!runtime)return
    const task=new AbortController()
    run.current=task
    setRunning(true);report('')
    try{
      const [r]=await runCode(runtime,draft.code,[input],task.signal)
      const compare=draft.example?.input===input
      report(r.stderr||((compare?(draft.example?.output.trimEnd()===r.stdout.trimEnd()?'Matches the proposed sample':'Differs from the proposed sample'):'Output')+'\n'+(r.stdout||'(no output)')))
    }catch{report('The run stopped. Check the code and runtime.')}
    finally{setRunning(false)}
  }
  return <section className="card im-panel photo-answer">
    <div className="im-top"><h2><ScanSearch size={20}/> {draft.code?draft.language+' solution':'Answer'}</h2><span className="tag">{draft.provider}</span></div>
    {draft.code&&<>
      <pre className="vision-code">{draft.code}</pre>
      <div className="im-row">
        <button className="btn secondary" onClick={async()=>{
          try{await navigator.clipboard.writeText(draft.code);feedback('Copied')}
          catch{feedback('Select the code above to copy it.')}
        }}><Copy/> Copy code</button><span>{copied}</span>

      </div>
      <details><summary>Similarity check</summary><Overlap source={draft.code} language={draft.language}/></details>
    </>}
    {!draft.code&&<div className="vision-logic">{draft.explanation}</div>}
    {!!draft.code&&runtime&&<details><summary>Test code</summary>
      <small>Review the generated code before running it.</small>
      <label>Standard input<textarea aria-label="Generated program input" rows={3} value={input} readOnly={running} onChange={e=>{setInput(e.target.value);report('')}}/></label>
      <button className="btn" onClick={()=>running?run.current?.abort():test()}><Play/>{running?'Stop':'Run code'}</button>
      {result&&<pre role="status">{result}</pre>}
    </details>}
    <button className="link" onClick={showLibrary}>View practice matches</button>
  </section>
}
