import { useState } from 'react'
import { useStored } from './store'
import { Assistant, type Language, type Result } from './EditorTools'

const examples = {
  python: {
    bug: 'levels = list(map(int, input().split()))\nrises = 0\nfor i in range(1, len(levels)):\n    if levels[i] >= levels[i - 1]:\n        rises += 1\nprint(rises)',
    puzzle: 'tiles = input()\nresult = ""\nfor i, tile in enumerate(tiles):\n    if i % 2:\n        result = tile + result\nprint(result)',
    ticket: 'prices = list(map(int, input().split()))\n# Calculate the amount due in rupees.\n',
  },
  javascript: {
    bug: 'const levels = input().split(" ").map(Number);\nlet rises = 0;\nfor (let i = 1; i < levels.length; i++) {\n  if (levels[i] >= levels[i-1]) rises++;\n}\nconsole.log(rises);',
    puzzle: 'const tiles = input();\nlet result = "";\nfor (let i = 1; i < tiles.length; i += 2) {\n  result = tiles[i] + result;\n}\nconsole.log(result);',
    ticket: 'const prices = input().split(" ").map(Number);\n// Calculate the amount due in rupees.\n',
  },
}
const tickets = [
  {input:'90', total:'90'}, {input:'100 99',total:'199'}, {input:'115 85',total:'180'},
  {input:'225 310 11',total:'492'}, {input:'0 15 20 10',total:'45'},
]
const exercises = ['Break My Code', 'Predict output', 'Mini-project', 'Translate'] as const

export function Lab({language, run, busy}: {
  language:Language
  run:(code:string, inputs:string[])=>Promise<Result[] | undefined>
  busy:boolean
}) {
  const [exercise, setExercise] = useState<typeof exercises[number]>('Break My Code')
  const [input,setInput] = useState('7 8 6')
  const [prediction,setPrediction] = useState('')
  const [feedback,setFeedback] = useState('')
  const [ticket,setTicket] = useStored('lab-ticket:'+language,examples[language].ticket)
  const [translation,setTranslation] = useStored('lab-translate:'+language,'')
  const opposite = language==='python'?'javascript':'python'
  const programs = examples[language]
  const digits = input.trim().split(/\s+/)
  const valid = digits.length >= 2 && digits.length <= 30 && digits.every(item=>/^\d{1,3}$/.test(item))

  async function check() {
    setFeedback('')
    if (exercise === 'Break My Code') {
      const numbers = digits.map(Number)
      const expected = numbers.slice(1).filter((number,i)=>number>numbers[i]).length
      const result = await run(programs.bug,[digits.join(' ')])
      if (result) {
        const value = result[0]
        setFeedback(value.stderr || (value.stdout.trim()!==String(expected)
          ? '1/1 · Bug exposed! The code printed '+value.stdout.trim()+' instead of '+expected+'. It counts equal neighbors as rises.'
          : '0/1 · Both results were '+expected+'. Try a different relationship between neighbors.'))
      }
    } else if (exercise === 'Predict output') {
      const result = await run(programs.puzzle,['MONSOON'])
      if (result) {
        const value = result[0]
        setFeedback(value.stderr || (value.stdout.trimEnd()===prediction ? 'Correct! ' : 'Try tracing the odd indices. ')+'The program printed '+value.stdout.trimEnd()+'.')
      }
    } else {
      const cases = exercise==='Mini-project' ? tickets : [
        {input:'A',total:''},{input:'MONSOON',total:'OSO'},{input:'ABCDEFGH',total:'HFDB'},
        {input:'TIGER',total:'EI'},
      ]
      const result = await run(exercise==='Mini-project'?ticket:translation,cases.map(item=>item.input))
      if (!result) return
      const failure = result.findIndex((r,i)=>r.stderr || r.stdout.trimEnd()!==cases[i].total)
      if (failure<0) setFeedback('All '+cases.length+' local acceptance tests passed.')
      else setFeedback(result[failure].stderr || 'For '+cases[failure].input+', expected '+JSON.stringify(cases[failure].total)+' but received '+JSON.stringify(result[failure].stdout.trimEnd())+'.')
    }
  }

  return <div className="ed-stack">
    <div className="ed-row">
      {exercises.map(name=><button key={name} className="ed-action" disabled={busy} aria-pressed={exercise===name} onClick={()=>{setExercise(name);setFeedback('')}}>{name}</button>)}
    </div>
    {exercise==='Break My Code' && <>
      <p>Count how often a reading strictly exceeds its immediate predecessor. Review this program and find a valid input that makes it return the wrong count.</p>
      <pre className="ed-code">{programs.bug}</pre>
      <label>2–30 integers from 0 to 999, separated by spaces
        <input className="ed-text" value={input} onChange={e=>{setInput(e.target.value);setFeedback('')}} aria-invalid={!valid}/>
      </label>
    </>}
    {exercise==='Predict output' && <>
      <p>Trace the loop for <code>MONSOON</code>. What output will it print?</p>
      <pre className="ed-code">{programs.puzzle}</pre>
      <label>Your prediction<input className="ed-text" value={prediction} onChange={e=>{setPrediction(e.target.value);setFeedback('')}}/></label>
    </>}
    {exercise==='Mini-project' && <>
      <h3>Checkout ticket · Loyalty discount</h3>
      <p>The shop needs a till that accepts a line of nonnegative integer prices. Give a 10% discount when the subtotal reaches ₹200. Round the discount down to whole rupees. Print only the final integer amount due.</p>
      <label>Your program<textarea className="ed-text" rows={7} value={ticket} onChange={e=>{setTicket(e.target.value);setFeedback('')}}/></label>
    </>}
    {exercise==='Translate' && <>
      <p>Recreate this {opposite==='python'?'Python':'JavaScript'} transformation in {language==='python'?'Python':'JavaScript'}. Match its behavior for uppercase English strings.</p>
      <pre className="ed-code">{examples[opposite].puzzle}</pre>
      <label>Your translation<textarea className="ed-text" rows={7} value={translation} onChange={e=>{setTranslation(e.target.value);setFeedback('')}}/></label>
    </>}
    <button className="btn secondary" disabled={busy || (exercise==='Break My Code'&&!valid) || (exercise==='Predict output'&&!prediction)} onClick={check}>Check with execution</button>
    {feedback && <pre className="ed-code">{feedback}</pre>}
    {exercise==='Mini-project' && <details><summary>Request a code review</summary>
      <Assistant code={ticket} language={language} workspace={'lab-ticket:'+language}/>
    </details>}
  </div>
}
