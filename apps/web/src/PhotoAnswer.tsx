import {useEffect,useMemo,useState} from 'react'
import {ArrowRight,Copy,Play,ScanText} from 'lucide-react'
import {problems,type Problem} from '../../../packages/content/problems'
import {Overlap} from './Overlap'
import {identify,readExample,theory} from './matches'
import {runCode,type Language} from '../../../packages/runner'
import {go} from './store'

function walk(p:Problem,input:string,output:string){
  const [head,body]=input.split('\n')
  const target=head.split(' ')[1]
  if(p.id==='two-sum'&&output!=='-1'&&body){
    const [i,j]=output.split(' ').map(Number),a=body.split(' ')
    return 'At position '+j+', I see '+a[j]+'. To reach '+target+', I need '+a[i]+'. I already saw it at position '+i+', so the answer is ['+i+', '+j+']. Positions start at zero.'
  }
  if(p.id==='factorial'&&Number(head)<=12)return Number(head)<2?'There is exactly one arrangement.':Array.from({length:Number(head)},(_,i)=>i+1).join(' × ')+' = '+output+'.'
  if(p.id==='mirror'&&body)return 'Reading “'+body+'” backwards gives “'+[...body].reverse().join('')+'”. '+(output==='YES'?'The letters match.':'The order changes.')
  if(p.id==='max-subarray'&&body){
    const a=body.split(' ').map(Number)
    for(let i=0;i<a.length;i++){
      let total=0
      for(let j=i;j<a.length;j++){
        total+=a[j]
        if(String(total)===output)return 'The stretch ['+a.slice(i,j+1).join(', ')+'] gives '+output+'. No other contiguous stretch scores higher.'
      }
    }
  }
  if(p.id==='wallet'&&body)return body.split(' ').join(' + ')+' = '+output
  if(p.id==='fibonacci'&&Number(head)<15){
    const seq=[0,1]
    for(let i=2;i<=Number(head);i++)seq.push(seq[i-1]+seq[i-2])
    return 'Counting from index zero gives '+seq.slice(0,Number(head)+1).join(', ')+'.'
  }
  return ''
}

export function PhotoAnswer({source,load,onlineLink}:{source:string,onlineLink:React.ReactNode,load:(p:Problem,lang:Language)=>void}){
  const {match,related}=useMemo(()=>identify(source),[source])
  const [chosen,choose]=useState('')
  const [lang,language]=useState<Language>('python')
  const [feedback,set]=useState('')
  const [running,run]=useState(false)
  const concept=useMemo(()=>theory(source),[source])
  const problem=problems.find(p=>p.id===chosen)||(concept?.route==='learn'&&concept.title.endsWith('?')?undefined:match)
  const custom=useMemo(()=>problem&&readExample(problem,source),[problem,source])
  useEffect(()=>{choose('');set('')},[source])
  useEffect(()=>{set('')},[problem,lang])
  if(!source.trim())return null
  const sample=custom??problem?.tests[0]
  async function check(){
    if(!problem||!sample)return
    run(true)
    try{
      const [answer]=await runCode(lang,problem.solution[lang],[sample.input])
      set(answer.stderr||(answer.stdout.trimEnd()===sample.expected?'Passed · '+answer.stdout.trimEnd():'Unexpected output · '+answer.stdout))
    }catch{set('Could not run this example. Check offline access.')}
    finally{run(false)}
  }
  return <section className="photo-answer card im-panel" aria-label="Photo answer">
    <div className="im-top"><h2><ScanText size={20}/> {problem?.title||(concept?'Library answer':'Check the question')}</h2><span className="tag">On this device</span></div>
    {!problem&&concept&&<>
      <h3>{concept.title}</h3><strong>{concept.answer}</strong><p>{concept.explanation}</p><pre>{concept.example}</pre>
      <button className="link" onClick={()=>go(concept.route,concept.id)}>Study this topic <ArrowRight/></button>
    </>}
    {!problem&&!concept&&<><p>No clear match in the practice library. Check the extracted text or choose a similar task below.</p>{onlineLink}</>}
    {problem&&<>
    <div className="im-row">{(['python','javascript'] as const).map(l=><button key={l} className="chip" disabled={running} aria-pressed={l===lang} onClick={()=>language(l)}>{l==='python'?'Python':'JavaScript'}</button>)}</div>
    <pre className="vision-code">{problem.solution[lang]}</pre>
    <div className="im-row">
      <button className="btn" disabled={running} onClick={check}><Play/>{running?'Running…':'Run example'}</button>
      <button className="btn secondary" onClick={async()=>{try{await navigator.clipboard.writeText(problem.solution[lang]);set('Copied')}catch{set('Select the code above to copy it.')}}}><Copy/>Copy code</button>
      <button className="link" onClick={()=>go('solve',problem.id)}>Practice <ArrowRight/></button>
    </div>
    {feedback&&<pre role="status">{feedback}</pre>}
    <details key={'check-'+problem.id+lang}><summary>Similarity check</summary>
    <Overlap origin={problem.id} source={problem.solution[lang]} language={lang}/>
    </details>
    <details key={source+lang+problem.id}><summary>Example and explanation</summary>
    <small>{problem.input}</small>
    <div><p>{problem.description}</p><small>{problem.output} Check that this is what your question asks.</small></div>
    {sample&&<div className="answer-example">
      <strong>{custom?'Answer for the input I read':'Practice example'}</strong>
      {!custom&&<p>I couldn’t confirm your input. Here’s a sample from this exercise.</p>}
      <div className="im-pair"><div><small>Input</small><pre>{sample.input}</pre></div><div><small>Output</small><pre>{sample.expected||'(empty)'}</pre></div></div>
      <p>{walk(problem,sample.input,sample.expected)}</p>
    </div>}
    <h3>How to think it through</h3>
    <ol>{problem.hints.map(h=><li key={h}>{h}</li>)}</ol>
    {problem.explanation!==problem.hints.join(' ')&&<p>{problem.explanation}</p>}
    <small>Time {problem.time} · Space {problem.space}</small>
    <button className="link" onClick={()=>load(problem,lang)}>Use in solving workflow <ArrowRight/></button>
    </details>
    </>}

    <details open={!problem&&!concept}><summary>{problem?'Different question?':'Choose a practice task'}</summary>
      <div className="im-row">{related.filter(p=>p!==problem).map(p=><button className="chip" key={p.id} onClick={()=>choose(p.id)}>{p.title}</button>)}</div>
      <select aria-label="Choose a matching problem" disabled={running} value={chosen} onChange={e=>choose(e.target.value)}>
        <option value="">Automatic match</option>
        {[...problems].sort((a,b)=>a.title.localeCompare(b.title)).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
    </details>
  </section>
}
