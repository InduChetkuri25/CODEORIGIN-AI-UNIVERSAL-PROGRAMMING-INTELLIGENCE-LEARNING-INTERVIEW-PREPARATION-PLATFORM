import {useVision, Generated} from './VisionPanel'
import {PhotoAnswer} from './PhotoAnswer'
import {readExample} from './matches'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, CodeXml, FileUp, Laptop, Play, Trash2 } from 'lucide-react'
import { runCode, type Language, type RunResult } from '../../../packages/runner'
import { diagnose, saveFile } from './EditorTools'
import { chooseStrategy, parseProblem, readMaterials, starter, type Sample } from './importTools'
import { api, askTutor, download, get, go, isOnline, save, useSession, useStored } from './store'
import './import.css'

const stages = ['Understand', 'Observe', 'Explore', 'Develop logic', 'Compare', 'Implement', 'Verify', 'Refine', 'Deliver']
const tasks = [
  'Identify missing requirements and ambiguities.',
  'List edge cases and important constraints.',
  'Suggest alternative data structures and strategies.',
  'Explain a possible invariant and give a correctness argument.',
  'Compare brute force, intermediate and faster candidates, time and space (best, average, worst), and practical tradeoffs.',
  'Produce a complete solution inside one fenced code block.',
  'Design independent boundary tests, predictions and metamorphic relations.',
  'Diagnose the failure and return a proposed fix in a fenced code block.',
  'Review the solution and propose interview follow-ups.',
]
const emptyCase = { input: '', output: '' }
const accepted = 'image/*,application/pdf,text/*,.js,.ts,.py,.java,.cpp,.sql,.md,.log,.json,.go,.rs,.c,.rb'
const formatError = (e: unknown) => e instanceof Error ? e.message : 'Unable to finish. Try again.'

function Github({ append }: { append: (text: string) => void }) {
  if(import.meta.env.VITE_EDITION)return null
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<{ configured: boolean; linked: boolean }>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user } = useSession()
  async function check() {
    setError('')
    try { setStatus(await api('/github/status')) }
    catch (e) { setError(formatError(e)) }
  }
  async function request(unlink = false) {
    setBusy(true)
    setError('')
    try {
      if (unlink) {
        await api('/github/link', 'DELETE', {})
        await check()
      } else {
        const file = await api('/github/file', 'POST', { url })
        append(file.content)
      }
    } catch (e) { setError(formatError(e)) }
    finally { setBusy(false) }
  }
  return <details onToggle={e => { if (e.currentTarget.open && user) void check() }}>
    <summary>Import from GitHub</summary>
    {!user ? <p>Sign in to connect a read-only GitHub App.</p>
      : !status ? !error && <p>Checking GitHub access…</p>
      : !status.configured ? <p>GitHub is unavailable on this server. Import a local copy of a file you can use.</p>
      : !status.linked ? <a href="/api/github/start">Authorize read-only access on GitHub</a> : <>
        <p>Paste an authorized repository URL for its README, or a file URL with a branch or commit.</p>
        <input type="url" aria-label="GitHub URL" placeholder="https://github.com/owner/repo" value={url} onChange={e => setUrl(e.target.value)} />
        <div className="im-row">
          <button className="btn secondary" disabled={!url || busy} onClick={() => request()}>Read file</button>
          <button className="btn secondary" disabled={busy} onClick={() => request(true)}>Forget link</button>
        </div>
        <small>Revoke the app in GitHub Settings → Applications.</small>
      </>}
    {error && <p role="alert">{error}</p>}
  </details>
}

export default function Import({ files }: { files?: File[] }) {
  const [source, setSource] = useStored('import:source', '')
  const [caseList, setCases] = useStored<Sample[]>('import:cases', [emptyCase])
  const [logic, setLogic] = useStored('import:logic', '')
  const [language, setLanguage] = useStored<Language>('import:language', 'python')
  const [program, setProgram] = useStored('import:code', '')
  const [stage, setStage] = useStored('import:stage', 0)
  const [style, setStyle] = useStored('import:style', { level: 'Beginner', format: 'Full program', preferences: 'Readable names, comments and simple loops' })
  const [busy, setBusy] = useState('')
  const [warning, setWarning] = useState('')
  const [answer, setAnswer] = useState('')
  const [results, setResults] = useState<RunResult[]>([])
  const ai=useVision()
  const [dragging, setDragging] = useState(false)
  const run = useRef<AbortController | undefined>(undefined)
  const [merge,setMerge]=useState(false)
  const [lastText,remember]=useState('')
  const [imageUrl,preview]=useState('')
  const nativePaste=useRef<HTMLInputElement>(null)
  const answerPanel=useRef<HTMLDivElement>(null)
  useEffect(()=>()=>{if(imageUrl)URL.revokeObjectURL(imageUrl)},[imageUrl])
  const picked = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const imported = useRef<File[] | undefined>(undefined)
  const session = useSession()
  const parsed = useMemo(() => parseProblem(source), [source])
  const [strategy, explain, invariant] = chooseStrategy(source)
  const candidate = answer.match(/\x60{3}(?:\w+)?\s*\n([\s\S]*?)\x60{3}/)?.[1]
  const passed = results.filter((result, i) => !result.stderr && result.stdout.trimEnd() === caseList[i]?.output.trimEnd()).length

  function updateSource(text: string) {
    ai.reset()
    setSource(text)
    setStage(0)
    setAnswer('')
    setResults([])
    setWarning('')
  }
  function append(text: string) {
    ai.images.current=[];preview('')
    const old = get('import:source', '')
    if (old.length + text.length + 2 > 100000) throw new Error('The combined text exceeds 100,000 characters.')
    updateSource(old ? old + '\n\n' + text : text)
  }
  async function pasteImage(){
    if(import.meta.env.VITE_EDITION==='android'){
      nativePaste.current?.click()
      return
    }
    try{
      const items=await navigator.clipboard.read()
      for(const item of items){
        const type=item.types.find(t=>t.startsWith('image/'))
        if(type){
          const file=new File([await item.getType(type)],'clipboard.png',{type})
          await importFiles([file])
          return
        }
      }
      setWarning('No image found. Copy a screenshot first or choose an image file.')
    }catch{setWarning('Clipboard unavailable. Use Ctrl+V or choose the image from your files.')}
  }
  async function importFiles(items: File[]) {
    if (busy || !items.length) return
    ai.reset()
    const revision=ai.revision.current
    setBusy('Opening files…')
    setWarning('')
    try {
      const pictures=items.filter(f=>f.type.startsWith('image/'))
      if(pictures.some(f=>f.size>12*1024*1024))throw Error('Each picture must be under 12 MiB.')
      const image=pictures[0]
      const batch=merge?[...ai.images.current,...pictures]:pictures
      if(batch.length>10)throw Error('Combine up to ten photos at a time.')
      const output=await readMaterials(items,setBusy)
      const old=get('import:source','')
      const text=output.text||(image?'[unreadable]':'')
      if(text){
        const next=image&&!merge?text:[old,text].filter(Boolean).join('\n\n')
        if(next.length>100000)throw Error('Keep the combined question under 100,000 characters.')
        if(image&&!merge)remember(old)
        preview(image?URL.createObjectURL(image):'')
        ai.images.current=batch
        const generateNow=ai.automatic&&revision===ai.revision.current&&(!ai.remote||(!merge&&pictures.length===items.length))
        updateSource(next)
        if(image&&generateNow)void solve(next)
        else if(image&&ai.mode==='library')requestAnimationFrame(()=>answerPanel.current?.scrollIntoView({block:'start',behavior:'smooth'}))
      }
      setWarning(output.warnings.join('\n'))
    } catch (e) { setWarning(formatError(e)) }
    finally { setBusy('') }
  }
  useEffect(() => {
    if (files?.length && files !== imported.current) {
      imported.current = files
      void importFiles(files)
    }
  }, [files])
  useEffect(() => () => run.current?.abort(), [])

  function jump(to: number) {
    setWarning('')
    setAnswer('')
    setStage(to)
  }
  function replaceCode(text: string) {
    if (program && program !== text && !confirm('Replace your code in this workspace?')) return
    setProgram(text)
    setResults([])
  }
  function analyze() {
    ai.reset()
    if (parsed.samples.length && (!caseList.some(sample => sample.input || sample.output)
      || JSON.stringify(parsed.samples) === JSON.stringify(caseList)
      || confirm('Use the sample inputs and outputs from the text instead of the current test cases?'))) {
      setCases(parsed.samples)
    }
    if (!program && parsed.code) {
      if (/javascript/i.test(parsed.language)) setLanguage('javascript')
      if (/python/i.test(parsed.language)) setLanguage('python')
      setProgram(parsed.code)
    }
    jump(1)
  }
  function openEditor() {
    const id = 'scratch-' + language
    if ((get('code:' + id, '') || get('stdin:' + id, '')) &&
      !confirm('Replace the main file and standard input in your playground?')) return
    save('code:' + id, program)
    save('stdin:' + id, caseList[0]?.input ?? '')
    go('editor', language)
  }
  async function verify() {
    const controller = new AbortController()
    run.current = controller
    setBusy('Running cases on this device…')
    setWarning('')
    setResults([])
    try {
      setResults(await runCode(language, program, caseList.map(c => c.input), controller.signal))
    } catch (e) { setWarning(formatError(e)) }
    finally { setBusy('') }
  }
  async function ask() {
    if (!confirm('Send the statement, plan, code and sample results to the configured tutor? Remove private details first.')) return
    setBusy('Asking the tutor…')
    setAnswer('')
    setWarning('')
    const prompt = [
      tasks[stage], language, style.level, style.format, style.preferences,
      'Preserve any signature and boilerplate. Flag uncertainty. Do not claim to have run any code.',
      source, logic, program,
      ...results.slice(0, 3).map((r, i) => JSON.stringify([caseList[i], r])),
    ].join('\n')
    try {
      if (new TextEncoder().encode(prompt).length > 6000) throw new Error('Shorten the statement, code or samples to fit the 6,000-byte tutor limit.')
      setAnswer(await askTutor(prompt))
    } catch (e) { setWarning(formatError(e)) }
    finally { setBusy('') }
  }
  async function solve(text:string){
    jump(0)
    if(!await ai.solve(text))return
    requestAnimationFrame(()=>answerPanel.current?.scrollIntoView({block:'start',behavior:'smooth'}))
  }
  function clear() {
    if (!confirm('Clear this imported problem, approach, code and cases on this device?')) return
    updateSource('')
    ai.images.current=[]
    remember('')
    preview('')
    setProgram('')
    setCases([emptyCase])
    setLogic('')
  }
  return <div className="importer">
    <div className="page-head">
      <div><h1>Photo solver</h1><p>Paste a question or photo for a code-only solution.</p></div>
      <button className="btn secondary" disabled={!!busy} onClick={clear}><Trash2 size={16}/> Clear</button>
    </div>
    <div className="im-grid">
      <section className="card im-panel"
        onPaste={e => {
          if (e.clipboardData.files.length) {
            e.preventDefault()
            void importFiles(Array.from(e.clipboardData.files))
          }
        }}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
        onDrop={e => { e.preventDefault(); setDragging(false); void importFiles(Array.from(e.dataTransfer.files)) }}>
        {ai.controls}
        <h2>Question</h2>
        <div className={'im-drop' + (dragging ? ' active' : '')}>
          <FileUp size={26}/>
          <b>Drop an image or paste with Ctrl + V</b>
          {imageUrl&&<img className="photo-preview" src={imageUrl} alt="Question to check against the extracted text"/>}
          <span>Images, PDF, text or source code · 12 MiB each</span>
          <div className="im-row">
            <button className="btn" disabled={!!busy} onClick={pasteImage}>Paste image</button>
            <button className="btn secondary" disabled={!!busy} onClick={() => picked.current?.click()}>Choose files</button>
            <input hidden type="file" ref={nativePaste} accept="image/*,application/x-codeorigin-clipboard" onChange={e=>{void importFiles(Array.from(e.target.files??[]));e.target.value=''}}/>
            <button className="btn secondary" disabled={!!busy} onClick={() => camera.current?.click()}><Camera size={16}/> Take photo</button>
          </div>
          <input type="file" hidden ref={picked} multiple accept={accepted} onChange={e => {
            void importFiles(Array.from(e.target.files ?? [])); e.target.value = ''
          }}/>
          <input type="file" hidden ref={camera} accept="image/*" capture="environment" onChange={e => {
            void importFiles(Array.from(e.target.files ?? [])); e.target.value = ''
          }}/>
        </div>
        {ai.mode!=='library'&&<><button className="btn" disabled={!ai.ready||!!ai.working||!!busy||(!source.trim()&&!ai.images.current.length)} onClick={()=>solve(source)}>Generate answer {ai.images.current.length?'· '+ai.images.current.length+' photo(s)':''} <ArrowRight size={16}/></button>
        {ai.images.current.length>0&&<button className="link" onClick={()=>{ai.reset();ai.images.current=[];preview('')}}>Remove photos and use text only</button>}</>}
        {busy&&<p role="status">{busy}</p>}
        {warning&&<p className="im-warn" role="alert">{warning}</p>}
        <small>Printed English works best. Check the extracted text, especially digits and operators. Check the problem requirements before using a solution.</small>
        <label className="im-row"><input type="checkbox" checked={merge} onChange={e=>setMerge(e.target.checked)}/> Combine photos of one question</label>
        {lastText&&<button className="link" onClick={()=>{updateSource(lastText);ai.images.current=[];remember('');preview('')}}>Restore previous text</button>}
        <Github append={append}/>
        <label>Problem, sample I/O or code
          <textarea rows={7} readOnly={!!busy} spellCheck={false} maxLength={100000} value={source} onChange={e => updateSource(e.target.value)}
            placeholder={'Paste your task here…\n\nInput format:\nOutput format:\nConstraints:\nSample input:\nSample output:'}/>
        </label>
        <button className="btn" disabled={!source.trim() || !!busy} onClick={()=>{ai.reset();jump(0);requestAnimationFrame(()=>answerPanel.current?.scrollIntoView({block:'start'}))}}>Show practice answer <ArrowRight size={16}/></button>
        <button className="btn secondary" disabled={!source.trim() || !!busy} onClick={analyze}>Analyze problem <ArrowRight size={16}/></button>
        <small><Laptop size={14}/> Your draft is saved on this device. Editor files can sync if enabled.</small>

      </section>
      <div className="stack photo-right" ref={answerPanel}>
      {stage===0&&!busy&&ai.result&&<Generated draft={ai.result} showLibrary={ai.reset}/>}
      {stage===0&&!busy&&!ai.result&&!ai.working&&<PhotoAnswer onlineLink={ai.mode==='library'?ai.onlineLink:null} source={source} load={(problem,lang)=>{
        if(program&&program!==problem.solution[lang]&&!confirm('Replace the code and test cases in this workflow?'))return
        const example=readExample(problem,source)
        const suite=example?[example,...problem.tests]:problem.tests
        setCases(suite.slice(0,3).map(t=>({input:t.input,output:t.expected})))
        setLanguage(lang)
        setProgram(problem.solution[lang])
        setResults([])
        jump(6)
      }}/>}
      <details key={stage===0?source:'steps'} open={stage!==0||!source.trim()} className="card workflow-panel">
        <summary>Solving workflow</summary>
      <section className="im-panel">
        <div className="im-top">
          <h2>Solving workflow</h2><small>Step {stage + 1} of {stages.length}</small>
        </div>
        <nav aria-label="Problem solving steps" className="im-nav">
          {stages.map((name, index) => <button key={name} aria-current={stage === index ? 'step' : undefined}
            disabled={!!busy} onClick={() => jump(index)}>{name}</button>)}
        </nav>
        <h3>{stages[stage]}</h3>
        {stage === 0 && <>
          {!source.trim() ? <div className="im-empty"><CodeXml size={32}/><b>Start with your problem</b>
            <p>Check the extracted fields here. Add missing details to the source before choosing an approach.</p></div>
          : <>
            {parsed.unreadable && <p className="im-warn">Unclear text detected. Correct it against the original.</p>}
            <dl>{Object.entries(parsed.details).map(([field, value]) =>
              <div key={field}><dt>{field}</dt><dd>{value || <em>Unspecified</em>}</dd></div>)}</dl>
            <small>Rule-based extraction can miss unlabelled fields. Confirm language and sample pairs before running.</small>
          </>}
        </>}
        {stage === 1 && <>
          <p>Verify the bounds and whether zero, negative values, ties or empty input are valid. Write an expected answer for each allowed edge case.</p>
          <pre>{parsed.details.Constraints || 'No labelled constraints found. Check the original task.'}</pre>
          <p>{parsed.samples.length} sample pairs recognized. Review them in Verify.</p>
          {(parsed.size ?? 0) >= 100000 && <p className="im-warn">A full quadratic scan at this bound is usually impractical. Investigate a linear or n log n approach.</p>}
        </>}
        {stage === 2 && <><small>Keyword-based suggestion</small><b>{strategy}</b><p>{explain}</p>
          <p>Start with the direct method as a small-input oracle. Confirm the suggested strategy applies to all allowed inputs.</p></>}
        {stage === 3 && <><p>{invariant}</p>
          <label>Approach and correctness argument<textarea rows={7} value={logic} onChange={e => setLogic(e.target.value)}
            placeholder="State the invariant, show how each operation preserves it and explain why the algorithm terminates."/></label></>}
        {stage === 4 && <>
          <p>{strategy} · {explain}</p>
          <small>Illustrative growth at n = {(parsed.size ?? 1000).toLocaleString()}{!parsed.size && ' (example)'} · estimates, not timings</small>
          <dl>{['All pairs · n²', 'Sorting · n log₂ n', 'One pass · n'].map((label, i) => {
            const n = parsed.size ?? 1000
            const cost = [n * n, n * Math.log2(Math.max(1, n)), n][i]
            return <div key={label}><dt>{label}</dt><dd>{Math.round(cost).toLocaleString()}</dd></div>
          })}</dl>
          <p>Compare auxiliary space and the best, average and worst cases for each valid candidate. Prove the faster method before replacing the baseline.</p>
        </>}
        {[5,6,7].includes(stage) && <>
          <div className="im-row">
            <label>Runtime<select value={language} disabled={!!busy} onChange={e => {
              setLanguage(e.target.value as Language); setResults([])
            }}><option value="python">Python 3</option><option value="javascript">JavaScript</option></select></label>
            {stage === 5 && <label>Structure<select value={style.format} onChange={e => setStyle({ ...style, format: e.target.value })}>
              <option>Full program</option><option>Function only</option></select></label>}
          </div>
          {stage === 5 && <>
            <details><summary>Tutor code preferences</summary>
              <label>Style<select value={style.level} onChange={e => setStyle({ ...style, level: e.target.value })}>
                {['Beginner','Intermediate','Advanced','Competitive','Professional'].map(level => <option key={level}>{level}</option>)}
              </select></label>
              <label>Names, comments, libraries and approach<input value={style.preferences} onChange={e => setStyle({ ...style, preferences: e.target.value })}/></label>
            </details>
            <div className="im-row">
              {parsed.code && <button className="btn secondary" onClick={() => replaceCode(parsed.code)}>Use source code</button>}
              <button className="btn secondary" onClick={() => replaceCode(starter(language, parsed.details.Signature, style.format === 'Full program'))}>Insert starter</button>
            </div>
          </>}
          <label>Solution<textarea spellCheck={false} value={program} rows={8} disabled={!!busy}
            onChange={e => { setProgram(e.target.value); setResults([]) }} placeholder="Write a solution. Read with input() and print the result."/></label>
          {stage >= 6 && <>
            <small>Check expected results yourself. Matching samples alone cannot establish correctness. Add a driver to call a standalone function.</small>
            {caseList.map((sample, index) => {
              const result = results[index]
              const ok = result && !result.stderr && result.stdout.trimEnd() === sample.output.trimEnd()
              return <div className="im-case" key={index}>
                <div className="im-top"><b>Case {index + 1}</b>
                  {caseList.length > 1 && <button className="icon-btn" disabled={!!busy} aria-label={'Remove case ' + (index + 1)}
                    onClick={() => { setCases(caseList.filter((_, i) => i !== index)); setResults([]) }}><Trash2 size={16}/></button>}
                </div>
                <div className="im-pair">{(['input','output'] as const).map(key => <label key={key}>{key === 'input' ? 'Input' : 'Expected output'}
                  <textarea disabled={!!busy} rows={3} value={sample[key]} onChange={e => {
                    setCases(caseList.map((item, i) => i === index ? { ...item, [key]: e.target.value } : item)); setResults([])
                  }}/></label>)}</div>
                {result && <><b>{ok ? 'Matched' : 'Failed'} · {result.ms.toFixed(2)} ms</b>
                  <pre>{result.stdout || '(No output)'}{result.stderr && '\n' + result.stderr}</pre>
                  {!ok && <p>{diagnose(result.stderr, program, result.stdout, sample.output)}</p>}</>}
              </div>
            })}
            <div className="im-row">
              <button className="btn secondary" disabled={!!busy || caseList.length >= 100} onClick={() => {
                setCases([...caseList, emptyCase]); setResults([])
              }}>Add case</button>
              {busy.startsWith('Running') ? <button className="btn" onClick={() => run.current?.abort()}>Stop</button>
                : <button className="btn" disabled={!program.trim() || !!busy} onClick={verify}><Play size={16}/>{stage === 7 ? 'Retest' : 'Run cases'}</button>}
            </div>
          </>}
        </>}
        {stage === 8 && <>
          <p>{results.length ? passed + ' of ' + results.length + ' cases matched.' : 'No current test results. Run your cases in Verify.'}</p>
          <p>{logic || 'Record your approach in Develop logic to include it with the export.'}</p>
          <div className="im-row">
            <button className="btn secondary" disabled={!program} onClick={() => saveFile(language === 'python' ? 'main.py' : 'main.js', program)}>Download code</button>
            <button className="btn secondary" onClick={() => download('problem.json', {
              source, fields: parsed.details, logic, program, language, cases: caseList, results,
            })}>Export problem</button>
          </div>
        </>}
        {stage >= 5 && <button className="btn secondary" disabled={!program || !!busy} onClick={openEditor}>Open in editor <CodeXml size={16}/></button>}
        {source && <details><summary>Optional AI help</summary>
          <p>{tasks[stage]}</p>
          <button className="btn secondary" onClick={ask} disabled={!!busy}>Ask tutor</button>
          <small>Requires a configured account or a saved answer. Review generated code before running it.</small>
          {answer && <pre>{answer}</pre>}
          {candidate && <button className="btn secondary" onClick={() => { replaceCode(candidate); jump(5) }}>Use proposed code</button>}
        </details>}
        <div className="im-top im-bottom">
          <button className="btn secondary" disabled={!stage || !!busy} onClick={() => jump(stage-1)}><ArrowLeft size={16}/> Back</button>
          {stage < stages.length - 1 && <button className="btn" disabled={!!busy || (!source && !stage)}
            onClick={() => stage === 0 ? analyze() : jump(stage + 1)}>{stages[stage+1]} <ArrowRight size={16}/></button>}
        </div>
      </section>
      </details>
      </div>
    </div>
  </div>
}
