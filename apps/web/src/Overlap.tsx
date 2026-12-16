import {useDeferredValue,useMemo,useState} from 'react'
import {ScanSearch} from 'lucide-react'
import {problems} from '../../../packages/content/problems'
import {fingerprint,compare,passage} from './codeOverlap'
import {type Attempt,useStored} from './store'

const references=()=>{
  return problems.flatMap(p=>(['python','javascript'] as const).map(language=>({
    title:p.title+' · '+(language==='python'?'Python':'JavaScript'),id:p.id,language,
    fp:fingerprint(p.solution[language],language)
  })))
}
let catalog:ReturnType<typeof references>|undefined
export function Overlap({source,language,origin}:{source:string,language:string,origin?:string}){
  const [other,setOther]=useState('')
  const [attempts]=useStored<Attempt[]>('attempts',[])
  const current=useDeferredValue(source),compareWith=useDeferredValue(other)
  const fp=useMemo(()=>fingerprint(current,language),[current,language])
  const history=useMemo(()=>attempts.slice(0,20).filter(a=>!!a.code).map(a=>({
    title:'Your attempt · '+a.title+' · '+new Date(a.date).toLocaleDateString(),id:'',language:a.language,
    fp:fingerprint(a.code,a.language)
  })),[attempts])
  const {matches,count}=useMemo(()=>{
    const base=(catalog??=references()).filter(r=>r.id!==origin)
    const matches=[...base,...history].map(r=>({...r,...compare(fp,r.fp)}))
      .filter(m=>m.common).sort((a,b)=>b.score-a.score||b.common-a.common).slice(0,3)
    return {matches,count:base.length}
  },[fp,origin,history])
  const supplied=useMemo(()=>fingerprint(compareWith,language),[compareWith,language])
  const best=matches[0]
  const region=best&&passage(fp,best.fp)
  const pair=compare(fp,supplied)
  return <div className="overlap-box">
    <strong><ScanSearch size={17}/> Code similarity</strong>
    {origin&&<p>This is a built-in solution. Its own exercise is excluded.</p>}
    <p>{count} reference programs · {history.length} recent attempts · local comparison</p>
    {fp.count<5?<p>Enter at least five code tokens to compare.</p>:<>
      <b>{best?best.score+'% closest match · '+best.title:'No matching five-token sequences'}</b>
      <p>{best?best.confidence:'Low'} confidence. Shared patterns can match independently. This check cannot establish plagiarism or authorship and does not search the internet.</p>
      {fp.cut&&<p>Comparison limited to 40,000 characters or 6,000 tokens per program.</p>}
      <details><summary>Inspect matches or compare another solution</summary>
        <p>Jaccard overlap of five-token sequences after normalizing names and quoted text. Comments and spacing are ignored.</p>
        {matches.map((m,i)=><p key={i}>{m.title} · {m.score}% overlap · {m.coverage}% of your sequences shared</p>)}
        {region&&<><small>Shared patterns in your code · lines {region.start}–{region.last}</small><pre>{region.text}</pre></>}
        <label>Compare with another program<textarea className="ed-text" rows={4} maxLength={40000} value={other} onChange={e=>setOther(e.target.value)}/></label>
        {other&&<b>{supplied.count<5?'Enter at least five tokens.':pair.score+'% token similarity · '+pair.confidence+' confidence'}</b>}
      </details>
    </>}
  </div>
}
