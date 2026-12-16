import assert from 'node:assert/strict'
import {identify,readExample,theory} from '../apps/web/src/matches.ts'
import {problems} from '../packages/content/problems.ts'
import {plans} from '../packages/content/plans.ts'
import {lessons} from '../packages/content/lessons.ts'
for(const p of problems){
  const sample=p.tests[0]
  const prompt=p.title+'\n'+p.description+'\nInput: '+sample.input+'\nOutput: '+sample.expected
  for(const text of [p.title,p.description,prompt])assert.equal(identify(text).match?.id,p.id,text)
  assert.deepEqual(readExample(p,prompt),sample,p.id)
}
for(const p of Object.values(plans)){
  assert.equal(new Set(p.ids).size,20)
  for(const id of p.ids)assert(problems.some(x=>x.id===id))
}
for(const l of lessons)assert.equal(theory(l.quiz[0])?.answer,l.quiz[1],l.quiz[0])
for(const [text,id,answer] of [
 ['Given a string s, find the length of the longest substring without duplicate characters. Input: s = "abcabcbb"','free-band','3'],
 ['Two Sum\nInput: nums = [2,7,11,15], target = 9','two-sum','0 1'],
 ['Check whether 29 is a prime number','prime','YES'],
 ['Reverse a string\nInput: hello','reverse-string','olleh'],
 ['Jump Game II\nInput: [2,3,1,1,4]','relay','2'],
 ['Find the sum of two numbers 5 and 7','wallet','12'],
 ['Factorial of 6','factorial','720']]){
  const p=identify(text).match
  assert.equal(p?.id,id,text)
  assert.equal(readExample(p,text)?.expected,answer,text)
}
assert.equal(identify('what is the national currency of Brazil').match,undefined)
assert.equal(readExample(identify('Factorial').match,'Factorial of 9999999'),undefined)
console.log('All problem prompts, example answers, quizzes and plans verified')
import {fingerprint,compare,passage} from '../apps/web/src/codeOverlap.ts'
const left=fingerprint('# source\nresult = n // 5\nprint(result + 2)','python')
const right=fingerprint('value = number // 5 # comment\nprint(value+2)','Python')
assert.equal(compare(left,right).score,100)
assert.equal(passage(left,right).start,2)
assert.equal(passage(left,right).last,3)
assert.equal(compare(left,fingerprint('while True: break','python')).score,0)
assert.equal(fingerprint('x '.repeat(6500),'C++').cut,true)
assert.equal(compare(fingerprint('let x = 3; // example','javascript'),fingerprint('/* example */ let renamed=3;','JavaScript')).score,100)
console.log('Code overlap checks passed')
