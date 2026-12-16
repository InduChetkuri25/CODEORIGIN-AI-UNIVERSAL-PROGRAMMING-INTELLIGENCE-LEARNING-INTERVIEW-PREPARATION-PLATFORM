import {useState} from 'react'
import {FileDown, FolderInput} from 'lucide-react'
import {lessons, type Lesson} from '../../../packages/content/lessons'
import {download, go, useStored} from './store'

const curve={name:'ECDSA',namedCurve:'P-256'}
const signing={name:'ECDSA',hash:'SHA-256'}
const encode=(object:unknown)=>new TextEncoder().encode(JSON.stringify(object))
const base64=(buffer:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(buffer)))
const decode=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0))
type Pack={version:1,lessons:Lesson[],signature:string,key:string}

async function signedPack(items:Lesson[]):Promise<Pack>{
  const pair=await crypto.subtle.generateKey(curve,false,['sign','verify']) as CryptoKeyPair
  const key=base64(await crypto.subtle.exportKey('raw',pair.publicKey))
  const signature=base64(await crypto.subtle.sign(signing,pair.privateKey,encode(items)))
  return {version:1,lessons:items,signature,key}
}

async function verifyPack(file:File){
  if(file.size>2*1024*1024)throw Error('Pack size exceeds 2 MB.')
  const pack:Pack=JSON.parse(await file.text())
  if(pack.version!==1||!Array.isArray(pack.lessons)||!pack.lessons.length)throw Error('Unknown lesson pack.')
  const key=await crypto.subtle.importKey('raw',decode(pack.key),curve,false,['verify'])
  const valid=await crypto.subtle.verify(signing,key,decode(pack.signature),encode(pack.lessons))
  if(!valid)throw Error('Invalid signature. Request a fresh export.')
  for(const item of pack.lessons){
    const local=lessons.find(l=>l.id===item.id)
    if(!local||JSON.stringify(local)!==JSON.stringify(item))throw Error('This lesson differs from the installed catalog. Check the app version.')
  }
  return pack.lessons.map(item=>item.id)
}

export default function Packs(){
  const [selected,select]=useState('Python')
  const [unit,choose]=useState('')
  const [qr,setQR]=useState('')
  async function showCode() {
    try {
      const {toDataURL}=await import('qrcode')
      const target=options.find(l=>l.id===unit)??options[0]
      const url=new URL(import.meta.env.BASE_URL+'#/learn/'+encodeURIComponent(target.id),location.origin)
      setQR(await toDataURL(url.href,{width:210,margin:3}))
    } catch {
      setError('Unable to generate a QR code. Export the signed pack as a file.')
    }
  }
  const [error,setError]=useState('')
  const [received,setReceived]=useStored<string[]>('local:packs',[])
  const options=lessons.filter(l=>l.language===selected)
  async function handle(file?:File){
    setError('')
    try{
      if(file)setReceived(await verifyPack(file))
      else download(selected+'-pack.json',await signedPack(options.filter(l=>!unit||l.id===unit)))
    }catch(e){
      setError(e instanceof Error?e.message:'Unable to process this pack.')
    }
  }
  return <section className="card pad stack">
    <h2>Share a study pack</h2>
    <p>Send lessons by file without sharing progress. Imports check the included signature and match every lesson against this app’s catalog. The signature checks integrity within the pack. It cannot identify the sender.</p>
    <div className="row wrap">
      <select aria-label="Pack course" value={selected} onChange={e=>{select(e.target.value);choose('');setQR('')}}>
        {[...new Set(lessons.map(l=>l.language))].map(lang=><option key={lang}>{lang}</option>)}
      </select>
      <select aria-label="Pack lesson" value={unit} onChange={e=>{choose(e.target.value);setQR('')}}>
        <option value="">Whole course</option>{options.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
      </select>
      <button className="btn secondary" onClick={()=>handle()}><FileDown/>Export signed pack</button>
      {import.meta.env.VITE_EDITION!=='android'&&location.protocol==='https:'&&<button className="btn secondary" onClick={showCode}>Lesson QR code</button>}
    </div>
    {qr&&<div className="stack"><img width="210" height="210" src={qr} alt="Scan to open this lesson on your device"/><small>Opens the selected lesson or the first lesson of the course. The receiving device needs access to this site.</small></div>}
    <label className="field">Import a signed pack
      <input type="file" accept=".json" onChange={e=>{const file=e.target.files?.[0]; if(file)void handle(file);e.target.value=''}}/>
    </label>
    {error&&<p role="alert">{error}</p>}
    {!!received.length&&<div className="stack"><h3><FolderInput size={17}/> Latest imported lessons</h3>
      {received.map(id=><button key={id} className="link" onClick={()=>go('learn',id)}>{lessons.find(l=>l.id===id)?.title}</button>)}</div>}
  </section>
}
