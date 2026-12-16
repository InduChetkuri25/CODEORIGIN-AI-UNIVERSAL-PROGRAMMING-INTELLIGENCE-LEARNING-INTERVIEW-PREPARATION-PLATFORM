import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {lessons, levels} from '../packages/content/lessons.ts'
import {topics, tracePrelude} from '../packages/content/dsa.ts'

const byLanguage=Object.groupBy(lessons,lesson=>lesson.language)
assert.equal(new Set(lessons.map(lesson=>lesson.id)).size,lessons.length)
assert.equal(Object.keys(byLanguage).length,39)
for (const [language,items] of Object.entries(byLanguage)) {
  assert.deepEqual([...new Set(items.map(item=>item.level))].sort(),levels.map((_,i)=>i+1),language)
}
for (const lesson of lessons){
  const {quiz}=lesson
  for(const key of ['title','topic','code','description','use','exercise','interview','mistake','correction','alternate']){
    assert.ok(lesson[key]?.trim(),lesson.id+' needs '+key)
  }
  assert.ok(quiz.length>=3&&quiz.every(item=>item.trim()),lesson.id)
  assert.equal(new Set(quiz.slice(1)).size,quiz.length-1,lesson.id+' duplicate options')
  assert.equal(quiz[1],quiz[1].trim(),lesson.id+' extra whitespace in answer')
  assert.ok(lesson.lines.every(([source,explanation])=>typeof source==='string'&&explanation.trim()),lesson.id+' missing explanation')
}
console.log(lessons.length+' lessons passed structure, identifier, level and quiz checks.')

const server=await createServer({configFile:false,appType:'custom',server:{host:'127.0.0.1',hmr:false,port:4122}})
server.middlewares.use((_req,res)=>{
  res.setHeader('Content-Type','text/html')
  res.end('<body><script type=module>import {runCode} from "/packages/runner/index.ts"; window.runCode = runCode</script>')
})
let browser
try {
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
  const page=await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>typeof window.runCode==='function')
  const run=async (lang,code,stdin)=>page.evaluate(async args=>{
    const [run]=await window.runCode(args.lang,args.code,[args.stdin])
    return run
  },{lang,code,stdin})
  const examples=lessons.filter(l=>['Python','JavaScript'].includes(l.language))
  for(const item of examples){
    for(const source of [item.code,item.alternate]){
      const stdin=source.includes('input()')?'12':source.includes('readline()')?'10':''
      const output=await run(item.language.toLowerCase(),source,stdin)
      assert.equal(output.stderr,'',item.id+' '+output.stderr)
      assert.ok(output.stdout.trim(),item.id+' empty output')
    }
  }
  console.log(examples.length*2+' primary and alternate examples produced output in browser runtimes.')
  for(const topic of topics){
    const output=await run('javascript',tracePrelude+topic.code,'')
    assert.equal(output.stderr,'',topic.id)
    const lines=output.stdout.trim().split('\n')
    assert.ok(lines.pop().trim(),topic.id)
    assert.ok(lines.length>0&&lines.length<=500,topic.id)
    for(const line of lines){
      const frame=JSON.parse(line)
      assert.ok(frame.label && Array.isArray(frame.values)&&Array.isArray(frame.active),topic.id)
    }
  }
  console.log(topics.length+' DSA examples produced valid trace frames.')
} finally {
  await browser?.close()
  await server.close()
}
