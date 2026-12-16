// Compare code structure locally. Keep language keywords and operators, normalize
// identifiers by first occurrence, and ignore whitespace and ordinary comments.
const keywords=new Set(('and as assert async await break case catch class const continue def default del do elif else enum except export extends false False final finally for from function if import in instanceof is lambda let new None not null of or pass private public raise return static super switch this throw true True try typeof undefined var void while with yield int float char double long bool boolean string str print input range len list map set dict max min sum sorted abs enumerate console log Math Number String Array push append pop').split(' '))
export type Fingerprint={windows:Set<string>, count:number, lines:number[], source:string, sequence:string[], cut:boolean}
export function fingerprint(source:string,language:string):Fingerprint{
  const raw=source.slice(0,40000)
  const python=/^py/i.test(language)
  const lexer=python
    ? /#[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|\/\/|\*\*|==|!=|<=|>=|:=|[^\s]/g
    : /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|===|!==|==|!=|<=|>=|=>|\+\+|--|&&|\|\||[^\s]/g
  const vars=new Map<string,number>(),sequence:string[]=[],lines:number[]=[]
  let last=0,line=1
  for(const m of raw.matchAll(lexer)){
    const token=m[0]
    if(python?token.startsWith('#'):token.startsWith('//')||token.startsWith('/*'))continue
    line+=raw.slice(last,m.index).split('\n').length-1
    last=m.index
    lines.push(line)
    if(/^[a-z_$]/i.test(token)&&!keywords.has(token)){
      if(!vars.has(token))vars.set(token,vars.size)
      sequence.push('id'+vars.get(token))
    }else sequence.push(/^["']/.test(token)?'literal':token)
    if(sequence.length>=6000)break
  }
  const windows=new Set<string>()
  for(let i=4;i<sequence.length;i++)windows.add(sequence.slice(i-4,i+1).join(' '))
  return {windows,sequence,count:sequence.length,lines,source:raw,cut:raw.length<source.length||sequence.length>=6000}
}
export function compare(a:Fingerprint,b:Fingerprint){
  let common=0
  const smaller=a.windows.size<=b.windows.size?a:b,larger=smaller===a?b:a
  for(const gram of smaller.windows)if(larger.windows.has(gram))common++
  const union=a.windows.size+b.windows.size-common
  return {score:union?Math.round(100*common/union):0,common,
    coverage:a.windows.size?Math.round(100*common/a.windows.size):0,
    confidence:Math.min(a.windows.size,b.windows.size)<35?'Low':'Moderate'}
}
export function passage(a:Fingerprint,b:Fingerprint){
  let longest=0,end=0,run=0
  for(let i=4;i<a.count;i++){
    run=b.windows.has(a.sequence.slice(i-4,i+1).join(' '))?run+1:0
    if(run>longest){longest=run;end=i}
  }
  if(!longest)return
  const start=a.lines[end-longest-3],last=a.lines[end]
  return {start,last,text:a.source.split('\n').slice(start-1,Math.min(last,start+6)).join('\n').slice(0,500)}
}
