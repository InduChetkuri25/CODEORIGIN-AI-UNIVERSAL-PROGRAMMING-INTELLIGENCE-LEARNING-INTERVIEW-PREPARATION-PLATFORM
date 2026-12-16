import { exportText } from './exportText'
import Dexie, {type Table} from 'dexie'
import {useCallback, useSyncExternalStore, type Dispatch, type SetStateAction} from 'react'
import {Bookmark as BookmarkIcon} from 'lucide-react'

type Entry = {key:string,value:unknown}
class LocalData extends Dexie {
  entries!: Table<Entry,string>
  constructor(){
    super('codeorigin')
    this.version(1).stores({entries:'key'})
    this.version(2).stores({entries:'key',queue:'key'}).upgrade(tx=>tx.table('entries').toCollection().modify(row=>{
      if(row.key==='profile') row.value={...defaults,...row.value}
    }))
  }
}
const db=new LocalData()
const data = new Map<string,unknown>()
const subscribers=new Set<()=>void>()
const changed=()=>subscribers.forEach(listener=>listener())
function subscribe(listener:()=>void){
  subscribers.add(listener)
  return ()=>{subscribers.delete(listener)}
}
export const defaults={
  name:'', language:'Python', explanation:'Simple English', experience:'Absolute Beginner',
  career:'Software Engineer', daily:30, interests:[] as string[], languages:['Python'], goals:'',
  interview:'', strengths:'', weaknesses:'', provenance:false, analytics:false, reminder:false,
  onboarded:false, dark:false, mode:'Automatic'
}
type Profile=typeof defaults
export type User={id:string,email:string,admin:boolean}
export type Session={user:User|null,aiAvailable:boolean,remaining?:number}
const anonymous:Session={user:null,aiAvailable:false}
let currentSession=anonymous
export function useSession(){return useSyncExternalStore(subscribe,()=>currentSession)}
export function get<T>(key:string,fallback:T):T{
  return data.has(key) ? data.get(key) as T : fallback
}
export function go(kind:string,id?:string){
  location.hash = '#/'+kind+(id?'/'+encodeURIComponent(id):'')
}
type SyncState={owner:string,revision:number,dirty:boolean}
const noSync:SyncState={owner:'',revision:0,dirty:false}
export const syncMeta=()=>get('local:sync',noSync)
export function useSyncMeta(){return useSyncExternalStore(subscribe,syncMeta)}
const syncable=(key:string)=>! /^(local:|timeline:|ai:|import:|session:)/.test(key)
let syncTimer:number|undefined
let active=false
let generation=0
export function notice(message:string){
  window.dispatchEvent(new CustomEvent('notice',{detail:message}))
}
function storageError(){
  notice('Storage unavailable. Export a backup before closing this tab.')
}
function persist(rows:Entry[]){
  for(const row of rows)data.set(row.key,row.value)
  changed()
  return db.entries.bulkPut(rows).catch(storageError)
}
// Commit related device-only changes in one transaction before revealing a finished report.
export async function commitLocal(values:Record<string,unknown>){
  const rows=Object.entries(values).map(([key,value])=>({key:'local:'+key,value}))
  await db.entries.bulkPut(rows)
  for(const row of rows)data.set(row.key,row.value)
  changed()
}
export function save<T>(key:string,value:T) {
  const rows:Entry[]=[{key,value}]
  if(syncable(key) && syncMeta().owner){
    generation++
    rows.push({key:'local:sync',value:{...syncMeta(),dirty:true}})
    window.clearTimeout(syncTimer)
    syncTimer=window.setTimeout(()=>void synchronize(),2400)
  }
  void persist(rows)
}
export function useStored<T>(key:string,fallback:T):[T,Dispatch<SetStateAction<T>>] {
  const stored=useSyncExternalStore(subscribe,()=>data.get(key))
  const set=useCallback((input:SetStateAction<T>)=>{
    save(key, typeof input==='function' ? (input as (previous:T)=>T)(get(key,fallback)) : input)
  },[key,fallback])
  return [stored===undefined?fallback:stored as T,set]
}
export const useProfile=()=>useStored<Profile>('profile',defaults)
export function isOnline(){return navigator.onLine && get('profile',defaults).mode!=='Offline'}
export async function api<T=any>(path:string,method='GET',body?:unknown):Promise<T>{
  if(import.meta.env.VITE_EDITION) throw new Error('This edition saves progress on this device. Cloud services are unavailable.')
  if(!isOnline()) throw new Error('Offline. Reconnect or switch to Automatic mode.')
  const res=await fetch('/api'+path,{method,body:body===undefined?undefined:JSON.stringify(body),
    headers:body===undefined?{}:{'Content-Type':'application/json'},signal:AbortSignal.timeout(path==='/tutor'?65000:15000)})
  const payload=await res.json().catch(()=>({error:'Online service unavailable. Your local workspace is still available.'}))
  if(!res.ok || payload.error)throw Object.assign(new Error(payload.error||'Request failed'),{status:res.status,payload})
  return payload
}
export async function refreshSession(){
  if(import.meta.env.VITE_EDITION||!isOnline())return
  try{
    currentSession=await api<Session>('/auth/session')
    changed()
    if(currentSession.user?.id===syncMeta().owner) void synchronize()
  }catch{ /* Device data stays accessible on connection errors. */ }
}
export async function signOut(remove=false,password=''){
  await api(remove?'/auth/account':'/auth/logout',remove?'DELETE':'POST',remove?{password}:{})
  currentSession=anonymous
  save('local:sync',noSync)
  save('local:conflict',null)
  save('local:syncStatus','Off')
}
export async function askTutor(prompt:string,image?:string):Promise<string>{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prompt))
  const key='ai:'+Array.from(new Uint8Array(bytes)).join('-')
  const cached=!image && get(key,'')
  if(cached)return 'Saved explanation · '+cached
  const output=await api('/tutor','POST',{prompt,image})
  currentSession={...currentSession,remaining:output.remaining}
  changed()
  const answer=output.provider+' · '+output.answer
  if(!image)save(key,answer)
  return answer
}
export function snapshot(){
  return Object.fromEntries([...data].filter(([key])=>syncable(key)))
}
export function backup(){
  return {format:'codeorigin-v1',data:Object.fromEntries([...data].filter(([key])=>!key.startsWith('local:')))}
}
export function download(name:string,obj:unknown){
  exportText(name,JSON.stringify(obj,null,2),'application/json')
}
function validate(payload:Record<string,unknown>){
  if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid backup format.')
  for(const [key,val] of Object.entries(payload)){
    if(key.startsWith('local:')||['constructor','__proto__','prototype'].includes(key))throw Error('Invalid backup key.')
    if(['attempts','bookmarks','reviews'].includes(key)||key.startsWith('done:')){
      if(!Array.isArray(val))throw Error('Expected a list in '+key)
    }
    if(key==='profile'){
      for(const [field,defaultValue] of Object.entries(defaults)){
        const v=(val as Profile)[field as keyof Profile]
        if(typeof v!==typeof defaultValue||Array.isArray(v)!==Array.isArray(defaultValue))throw Error('Invalid profile data.')
      }
    }
  }
}
export async function replaceData(payload:Record<string,unknown>,sync?:SyncState){
  validate(payload)
  const keep=[...data].filter(([key])=>sync?!syncable(key):key.startsWith('local:'))
  const next=new Map([...keep,...Object.entries(payload)])
  next.set('local:sync',sync||noSync)
  next.set('local:conflict',null)
  next.set('local:syncStatus',sync?'Synced':'Off')
  await db.transaction('rw',db.entries,async()=>{
    await db.entries.clear()
    await db.entries.bulkPut([...next].map(([key,value])=>({key,value})))
  })
  location.reload()
}
export async function clearDevice(){
  await db.delete()
  location.replace(location.pathname)
  location.reload()
}
export function setSync(enabled:boolean) {
  const id=currentSession.user?.id
  if(!id)return
  save('local:conflict',null)
  save('local:sync',enabled?{owner:id,revision:0,dirty:true}:noSync)
  save('local:syncStatus',enabled?'Checking…':'Off')
  if(enabled)void synchronize()
}
export async function synchronize(){
  const state=syncMeta()
  if(active||!state.owner||state.owner!==currentSession.user?.id||get('local:conflict',null))return
  if(!isOnline()){save('local:syncStatus','Waiting for connection');return}
  active=true
  const started=generation
  save('local:syncStatus','Syncing…')
  try{
    const result=state.dirty
      ? await api('/sync','PUT',{revision:state.revision,data:snapshot()})
      : await api('/sync')
    if(state.owner!==syncMeta().owner)return
    if(!state.dirty && result.revision!==state.revision && result.data){
      if(started!==generation)throw Object.assign(Error('Changes on both devices'),{status:409,payload:result})
      await replaceData(result.data,{...state,revision:result.revision})
    }else{
      save('local:sync',{...state,revision:result.revision,dirty:started!==generation})
      save('local:syncStatus',started===generation?'Synced':'Changes pending')
    }
  }catch(error:any){
    if(state.owner!==syncMeta().owner)return
    if(error.status===409){
      save('local:conflict',error.payload)
      save('local:syncStatus','Choose a version in Settings')
    }else save('local:syncStatus','Retry pending · '+error.message)
  }finally{active=false}
}
export type Attempt={id:string,title:string,language:string,code:string,stdin:string,passed:boolean,error?:string,hints:number,viewed:boolean,duration:number,topic:string,date:number}
export function analytics(type:string,problemId?:string){
  if(get('profile',defaults).analytics)void api('/events','POST',{type,problemId}).catch(()=>{})
}
export function recordAttempt(attempt:Omit<Attempt,'date'>){
  save('attempts',[{...attempt,date:Date.now()},...get<Attempt[]>('attempts',[])])
  analytics(attempt.passed?'solved':'failure',attempt.id)
}
export function useCompleted(kind:string){return useStored<string[]>('done:'+kind,[])[0]}
export function complete(kind:string,id:string){
  const key='done:'+kind
  const list=get<string[]>(key,[])
  if(!list.includes(id))save(key,[...list,id])
}
export type Mark={kind:string,id:string,title:string}
export function Bookmark({id,kind,title}:Mark){
  const [marks,set]=useStored<Mark[]>('bookmarks',[])
  const marked=marks.some(m=>m.kind===kind&&m.id===id)
  return <button className="icon-btn" aria-label={(marked?'Remove bookmark for ':'Bookmark ')+title} aria-pressed={marked} onClick={e=>{
    e.stopPropagation()
    set(marked?marks.filter(m=>m.kind!==kind||m.id!==id):[...marks,{kind,id,title}])
  }}><BookmarkIcon size={18} fill={marked?'currentColor':'none'}/></button>
}
export const localDay=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
export async function init(){
  try{
    const rows=await db.entries.toArray()
    for(const {key,value} of rows)data.set(key,value)
  }catch{setTimeout(storageError,1000)}
  void refreshSession()
  window.addEventListener('online',refreshSession)
  setInterval(()=>void synchronize(),60000)
  let lastActivity=Date.now()
  for(const event of ['pointerdown','keydown','scroll','touchstart']){
    window.addEventListener(event,()=>{lastActivity=Date.now()},{passive:true})
  }
  setInterval(()=>{
    if(document.hidden||Date.now()-lastActivity>120000||!/^#\/(learn|solve|editor|interview|exam|dsa|review|import|tutor)/.test(location.hash))return
    const key='time:'+localDay()
    save(key,get(key,0)+15)
  },15000)
}
