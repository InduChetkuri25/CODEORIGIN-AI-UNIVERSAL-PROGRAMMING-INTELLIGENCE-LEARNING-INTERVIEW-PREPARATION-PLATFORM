import {problems, type Problem} from '../../../packages/content/problems.ts'

// These are search phrases, not claims about where the question appeared.
export const aliases:Record<string,string[]>={
  'two-sum':['two sum','2sum','twosum','two numbers that add up','two indices whose values sum'],
  'pair-sum':['count pairs with given sum','number of pairs with sum'],
  'best-trade':['best time to buy and sell stock','maximum profit from one transaction','stock buy sell'],
  'trade-many':['best time to buy and sell stock ii','best time to buy and sell stock 2'],
  'max-subarray':['maximum sum subarray','largest sum contiguous subarray','kadane','maximum contiguous subarray sum','subarray with the largest sum'],
  'most-water':['container with most water'],'except-self':['product of array except self'],
  'duplicates':['contains duplicates','check for duplicates'],'move-zeroes':['move zeros','move all zeros to the end','move all zeroes to the end'],
  'right-turn':['rotate array','rotate an array to the right'],'rotate':['left rotation','rotate array left'],
  'kth-largest':['kth largest','k th largest'],'subarray-k':['subarray sum equal to k'],
  'positive-gap':['smallest missing positive','first missing positive integer'],
  'consecutive':['longest consecutive subsequence'],'window-max':['maximum of all subarrays of size k'],
  'best-seat':['max consecutive ones'],'near-repeat':['contains duplicate ii'],
  'square-sort':['squares of a sorted array'],'stable-unique':['remove duplicates from sorted array','remove duplicates from an array'],
  'running-sum':['prefix sums of an array'],'equal-bits':['equal number of 0s and 1s'],
  'mirror':['palindrome string','string palindrome','string is a palindrome','string is palindrome','palindromic string','check palindrome','valid palindrome'],
  'pal-number':['number is a palindrome','number is palindrome','palindrome of a number'],
  'reverse-string':['reverse a string','reverse the string','reverse given string','reverse a given string'],
  'reverse-integer':['reverse a number','reverse an integer','reverse digits'],
  'vowel':['count vowels','number of vowels','count the vowels'],
  'stage':['balanced brackets','valid parentheses','balanced parentheses','valid brackets'],
  'almost-pal':['valid palindrome ii'],'adjacent':['remove all adjacent duplicates in string'],
  'bracket-repair':['minimum add to make parentheses valid'],'echo':['count palindromic substrings','palindromic substrings'],
  'free-band':['longest substring without repeating characters','longest substring without repeats','longest non repeating substring','longest unique substring'],
  'hotter':['daily temperatures'],'flat':['count zero sum subarrays'],'gallery':['maximum sum of k consecutive elements'],
  'night-shifts':['house robber','maximum sum of non adjacent elements'],'relay':['jump game ii','minimum jumps','minimum number of jumps'],
  'reservoir':['trapping rain water','trapping rainwater','trap rain water'],'tower-rise':['longest increasing subsequence'],
  'awning':['largest rectangle in histogram','largest rectangle in a histogram'],'balanced-load':['partition equal subset sum'],
  'ring':['maximum sum circular subarray'],'minimums':['sum of subarray minimums'],
  'prime':['prime number','check prime','is prime','prime or not'],'fibonacci':['fibonacci','nth fibonacci'],
  'sqrt':['square root of','floor sqrt'],'count-bits':['hamming weight','number of 1 bits'],
  'zeros':['trailing zeros in factorial','trailing zeroes in factorial','trailing zeros in n factorial'],
  'power-two':['power of 2'],'tree-depth':['maximum depth of binary tree'],'tree-view':['binary tree right side view'],
  'components':['number of connected components'],'cycle-start':['linked list cycle ii'],
  'coin-change':['minimum coins'],'stairs':['climb stairs','ways to climb','climbing a staircase'],
  'wallet':['sum of array elements','sum of an array','sum of two numbers','add two numbers','sum of all elements']
}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const words=(s:string)=>new Set(norm(s).split(' ').filter(x=>x.length>3&&!['given','that','this','with','from','what','print','find','your','return','array','input','output','each','where','there','number','string','first','only','values','value'].includes(x)))
const index=problems.map(problem=>({problem,phrases:[problem.title,...aliases[problem.id]||[]].map(norm),terms:words(problem.description)}))
export function identify(source:string){
  const part=source.slice(0,3600)
  const line=' '+norm(part.split(/\b(?:example|sample|input|output|constraints)\s*\d*\s*:/i)[0])+' '
  const exact=problems.find(p=>norm(part.split('\n')[0])===norm(p.title)&&p.title.includes(' '))
  if(exact)return {match:exact,related:[exact]}
  const terms=words(part)
  const scored=index.map(({problem,phrases,terms:target})=>{
    let points=0
    for(const phrase of phrases)if(line.includes(' '+phrase+' '))points=Math.max(points,100+phrase.length)
    const hits=[...target].filter(t=>terms.has(t)).length
    if(hits>=3&&hits===target.size&&norm(part).includes(norm(problem.description)))points=220
    if(hits>=3)points=Math.max(points,Math.min(95,100*hits/target.size))
    return {problem,points}
  })
  const add=(id:string,condition:boolean)=>{
    if(condition){const entry=scored.find(x=>x.problem.id===id)!;entry.points=Math.max(entry.points,160)}
  }
  add('two-sum',!line.includes('count ')&&/\b(indices|indexes|positions)\b/.test(line)&&/\b(target|sum)\b/.test(line)&&/\b(two|pair)\b/.test(line))
  add('pair-sum',/\bcount\b.*\bpairs\b/.test(line)&&/\b(sum|target|add)\b/.test(line))
  add('reverse-string',/\breverse\b.{0,30}\bstring\b/.test(line)&&!/\b(vowels|words)\b/.test(line))
  add('mirror',/\bpalindrome\b/.test(line)&&/\bstring\b/.test(line)&&!/\b(deletion|longest|permutation|substring|remove)\b/.test(line))
  add('prime',/\bprime\b/.test(line)&&/\b(check|whether|determine|test)\b/.test(line))
  add('zeros',/\btrailing zero(es|s)\b/.test(line)&&/\bfactorial\b/.test(line))
  add('free-band',/\blongest substring\b/.test(line)&&/\b(unique|duplicate|repeat\w*|distinct)\b/.test(line)&&!line.includes('at most'))
  const ranked=scored.filter(m=>m.points).sort((a,b)=>b.points-a.points)
  const first=ranked[0]
  const ambiguous=ranked[1]?.points===first?.points
  return {match:first&&first.points>=68&&!ambiguous?first.problem:undefined,related:ranked.slice(0,4).map(m=>m.problem)}
}

// Never evaluate photographed code. Only typed, bounded inputs reach a catalog oracle.
export function readExample(p:Problem,source:string){
  const part=source.slice(0,5000).replace(/[−–]/g,'-').replace(/[“”]/g,'"')
  const after=part.split(/(?:sample\s*)?input(?:\s+\d+)?\s*[:=]\s*/i)[1]?.split(/\b(?:output|explanation|constraints)\b/i)[0]?.trim()
  if(p.input==='One integer n.'){
    const raw=after?.match(/^(?:n\s*=\s*)?(\d+)\b/i)?.[1]??part.match(/\bn\s*=\s*(\d+)\b/i)?.[1]??part.match(/\b(?:of|for|is|factorial|fibonacci)\s+(\d+)\b/i)?.[1]
    const number=raw??part.match(/\b(\d+)\s+(?:is|a prime|factorial|stairs|steps|th fibonacci)\b/i)?.[1]
    if(number)return p.exampleFor?.(Number(number))
    return
  }
  const [header,body]=after?.split('\n').map(s=>s.trim())??[]
  if(p.input.includes('string of length')){
    const value=part.match(/(?:\bs\s*=|input\s*:|string\s*:|reverse\s+)\s*["']([^"'\n]+)["']/i)?.[1]??
      (body&&Number(header)===body.length?body:after?.match(/^(?:s\s*=\s*)?([a-z()\[\]01]+)$/)?.[1])
    if(value)return p.exampleFor?.(value)
    return
  }
  if(p.id==='wallet'){
    const pair=part.match(/(?:add|sum of)(?: two numbers)?\s*:?\s*(-?\d+)\s*(?:and|,|\+)\s*(-?\d+)\b/i)
    if(pair)return p.exampleFor?.([Number(pair[1]),Number(pair[2])])
  }
  const param=part.match(/\b(?:target|k|amount)\s*(?:=|:)\s*(-?\d+)\b/i)?.[1]
  const array=(after||part).match(/\[\s*(-?\d+(?:[\s,]+-?\d+)*)\s*\]/)?.[1]
  const standard=header&&/^\d+(?:\s+-?\d+)?$/.test(header)&&body&&/^[-0-9 ,]+$/.test(body)
  const data=array||(standard?body:after?.match(/^-?\d+(?:[\s,]+-?\d+)*$/)?.[0])
  if(!data)return
  const values=data.trim().split(/[,\s]+/).map(Number)
  const parts=standard?header.split(/\s+/).map(Number):[]
  if(!array&&standard&&parts[0]!==values.length)return
  return p.exampleFor?.(values,param!==undefined?Number(param):parts[1])
}

import {lessons} from '../../../packages/content/lessons.ts'
import {topics} from '../../../packages/content/dsa.ts'
const quiz=lessons.map(lesson=>({lesson,key:norm(lesson.quiz[0])}))
export function theory(source:string){
  const line=' '+norm(source.slice(0,2200))+' '
  const hit=quiz.find(({key})=>key.length>12&&line.includes(' '+key+' '))?.lesson
  if(hit)return {title:hit.quiz[0],answer:hit.quiz[1],explanation:hit.description,example:hit.use,route:'learn',id:hit.id}
  if(!/\b(what|why|explain|define|describe|how|meaning|example|understand)\b/.test(line))return
  const topic=topics.filter(t=>{
    const key=norm(t.title)
    return line.includes(' '+key+' ')||(key.endsWith('s')&&line.includes(' '+key.slice(0,-1)+' '))
  }).sort((a,b)=>b.title.length-a.title.length)[0]
  if(topic)return {title:topic.title,answer:topic.description,explanation:topic.mistake,example:topic.extension,route:'dsa',id:topic.id}
  const lesson=lessons.find(l=>line.includes(' '+norm(l.title)+' '))
  if(lesson)return {title:lesson.title,answer:lesson.description,explanation:lesson.use,example:lesson.code,route:'learn',id:lesson.id}
}
