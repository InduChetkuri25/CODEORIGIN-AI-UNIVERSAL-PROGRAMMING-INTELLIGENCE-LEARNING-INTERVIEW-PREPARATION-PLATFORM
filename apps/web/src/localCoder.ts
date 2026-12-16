import {Wllama} from '@wllama/wllama/esm/index.js'
import wasm from '@wllama/wllama/esm/single-thread/wllama.wasm?url'

// Load only a file the learner selected. Keep model weights off the network.
export async function runFile(file:File,prompt:string,signal:AbortSignal){
  if(file.size>1600*1024*1024||await file.slice(0,4).text()!=='GGUF')throw Error('Select a valid single GGUF file under 1,600 MiB.')
  if(prompt.length>6000)throw Error('Shorten the question to fit the local model.')
  signal.throwIfAborted()
  const engine=new Wllama({'single-thread/wllama.wasm':wasm},{suppressNativeLog:true,allowOffline:true})
  try{
    await engine.loadModel([file],{n_ctx:4096,n_threads:1})
    signal.throwIfAborted()
    return await engine.createChatCompletion([{role:'user',content:prompt}],{nPredict:1400,abortSignal:signal,sampling:{temp:0.3}})
  }finally{await engine.exit().catch(()=>{})}
}
