export type Round = 'Technical' | 'Coding' | 'HR & STAR' | 'System design' | 'Aptitude'
export type Question = {text: string, answer?: number, reason?: string}

export const roles: Record<string, string[]> = {
  'Software Engineer': ['An intermittent test fails only when a suite runs in parallel. How do you isolate the cause?', 'How would you roll out a changed API contract to multiple clients?'],
  'Full-Stack': ['How would you implement a resumable upload from a phone?', 'A user sees stale profile data after saving a change. Trace one request from UI to database.'],
  'Frontend': ['A list of 20,000 rows freezes on scroll. What would you measure first?', 'Design keyboard navigation and focus management for an editable table.'],
  'Backend': ['A retried purchase creates two orders. Design a safe retry contract.', 'A database query slowed down after a migration. How would you find the bottleneck?'],
  'Data Analyst': ['Sales doubled after joining two tables. How would you validate the result?', 'What would you check before comparing mobile and desktop conversion rates?'],
  'Data Scientist': ['A model scores well offline but performs poorly after release. How do you check for leakage?', 'How would you design an experiment for two signup forms?'],
  'AI Engineer': ['How would you check whether an assistant cites the right document?', 'How would you enforce a latency and token budget for a tutoring service?'],
  'ML Engineer': ['How would you ensure consistent features at training and serving time?', 'Which signals indicate drift and how would you schedule retraining?'],
  'Data Engineer': ['How do you recover an interrupted batch without double counting?', 'What strategy would you choose for late events in a daily report?'],
  'Cloud Engineer': ['How do you keep a read-heavy service available during a regional outage?', 'How would you set useful autoscaling thresholds and check their cost?'],
  'Cybersecurity Engineer': ['How would you keep personal data out of application logs?', 'Design a least-privilege access review process for a growing engineering team.'],
  'Competitive Programmer': ['Which approaches would you consider for 200,000 values and a one-second limit?', 'How would you validate a greedy algorithm using an exhaustive oracle?']
}

// Original practice scenarios. No employer affiliation or past-interview claims.
export const companies: Record<string, {tech: string, hr: string, design: string}> = {
  'General': {
    tech: 'Take one approach you described. What could go wrong at a million requests per day?',
    hr: 'When did you change your mind after getting feedback from a teammate?',
    design: 'Design a course library with offline downloads and progress sync.'
  },
  'Google': {
    tech: 'How would you check the quality of autocomplete suggestions in several languages?',
    hr: 'Describe a time you resolved an ambiguous requirement with evidence.',
    design: 'Design a low-latency search suggestion service for multilingual readers.'
  },
  'Microsoft': {
    tech: 'How would you keep edits from an offline document when another device updates the same file?',
    hr: 'When did learning a new skill change an outcome for your team?',
    design: 'Design a shared notes workspace with live edits and revision history.'
  },
  'Amazon': {
    tech: 'How would you keep stock counts consistent during a burst of purchases?',
    hr: 'Describe a time you took responsibility for a problem affecting customers.',
    design: 'Design a shopping cart that survives sign-in and handles changing stock.'
  },
  'TCS': {
    tech: 'How would you validate data when moving a client’s legacy records into a new system?',
    hr: 'How did you handle a last-minute change from a client or project mentor?',
    design: 'Design a ticketing portal for multiple organizations with isolated data.'
  }
}

const diagnostic: Question[] = [
  {text:'A team fixes 18 defects in 3 hours at a steady pace. How many can they fix in 5 hours?',answer:30,reason:'The rate is 6 per hour. Multiply by 5.'},
  {text:'Requests increase from 480 to 600 per minute. What is the percentage increase? Enter a number without the % sign.',answer:25,reason:'The increase is 120, a quarter of 480.'},
  {text:'A queue starts with 42 jobs. Each minute 7 arrive and 10 finish. How many minutes pass until it empties?',answer:14,reason:'The queue shrinks by 3 jobs per minute. Divide 42 by 3.'},
  {text:'Two fair coins are tossed. What is the probability of exactly one head? Enter a decimal.',answer:0.5,reason:'HT and TH are the favorable outcomes among 4 equally likely outcomes.'},
  {text:'A course has 5 optional modules. How many distinct pairs of modules can you choose if order does not matter?',answer:10,reason:'There are 5 × 4 ordered choices. Divide by 2 to remove duplicate pairs.'},
  {text:'An app has 120 daily users, two thirds using a phone. One quarter of the phone users enable offline access. How many is that?',answer:20,reason:'The phone group has 80 users. A quarter of 80 is 20.'}
]

export function questionsFor(kind: Round, role: string, company: string): Question[] {
  const context = companies[company]
  switch (kind) {
    case 'Technical':
      return [...roles[role],context.tech].map(text => ({text}))
    case 'HR & STAR':
      return [
        {text:'Why is the ' + role + ' role a good match for your experience and goals?'},
        {text:context.hr},
        {text:'Describe a time you missed a deadline. What did you do, and what changed afterward?'}
      ]
    case 'System design':
      return [
        {text:context.design + ' Clarify the requirements and draw a request path.'},
        {text:'Which records must be consistent? Describe how your design responds to partial failure.'},
        {text:'Traffic grows tenfold. Explain a bottleneck, a trade-off and a metric you would monitor.'}
      ]
    case 'Aptitude':
      return diagnostic
    case 'Coding':
      return [
        {text:'Walk through your approach. What assumptions are you making?'},
        {text:'Implement your solution, then run the tests.'},
        {text:'How does your implementation scale?'}
      ]
  }
}

export function codeFollowup(source: string) {
  if (/\.sort\(|sorted\(/.test(source)) return 'Your code uses sorting. Can you avoid the sort, and what would that cost in memory?'
  if (/new (Map|Set)\(|\bdict\(|\bset\(|=\s*\{\}/.test(source)) return 'Your code uses a keyed collection. Can you reduce extra storage to O(1)? Which trade-off would you accept?'
  if ((source.match(/\b(for|while)\b/g) ?? []).length >= 2) return 'You used multiple loops. How many times can the innermost work run when n reaches one million?'
  if (/\.slice\(|\.split\(|\.map\(|\.filter\(/.test(source)) return 'Your implementation builds intermediate collections. What could you stream for a million inputs?'
  return 'What happens to time and memory for a million inputs? Give a boundary case that tests your reasoning.'
}

type Cue = [string,RegExp,string]
const technical: Cue[] = [
  ['Assumptions', /assum|constraint|require|goal|input|limit/i,'State one measurable constraint before choosing a solution.'],
  ['Reasoning', /because|since|therefore|so that|first|then|hence/i,'Walk through an example and justify one decision.'],
  ['Trade-offs', /trade|instead|alternativ|cost|memory|latency|complexity|space|O\s*\(/i,'Compare an alternative on time, cost or memory.'],
  ['Validation', /check|test|validat|verify|fail|edge|boundary|metric|monitor/i,'Describe a failure case and how you would detect it.']
]
const star: Cue[] = [
  ['Situation', /when|during|while|project|context|team|situation/i,'Give the context in a sentence.'],
  ['Task', /task|goal|asked|responsib|assigned|needed|had to|deadline/i,'Name your specific responsibility.'],
  ['Action', /\bI (built|changed|designed|decided|fixed|made|created|organized|tested|worked|started|wrote|implemented|led|asked|helped|took)/i,'Describe one action you personally took.'],
  ['Result', /result|outcome|reduc|improv|learnt|learned|deliver|saved|%/i,'Close with an outcome or lesson.']
]
const resume: Cue[] = [
  ['Ownership', /built|led|implemented|designed|analyzed|delivered|created|automated/i,'Start a bullet with a concrete action you took.'],
  ['Evidence', /\d+%|\d+\s*(users|minutes|hours|seconds|ms|requests|records)/i,'Include a real measure of scale or outcome where available.'],
  ['Relevant tools', /python|javascript|typescript|java|react|sql|excel|aws|kotlin|html|api|go\b|rust/i,'Tie one relevant technology to a project deliverable.'],
  ['Work samples', /github|portfolio|https?:\/\/|demo/i,'Include a link to a project or portfolio you can share.']
]
const project: Cue[] = [
  ['Problem', /problem|goal|need|user|require/i,'Define the user and the problem.'],
  ['Design', /architecture|component|data|database|service|design|model/i,'Explain how two components interact.'],
  ['Testing', /test|benchmark|validate|metric/i,'Give a test case and an actual observed outcome.'],
  ['Reflection', /next|improve|lessons|learn|future|limitation/i,'Identify one limitation and how you would address it.']
]
export function evaluate(kind: Round | 'Resume' | 'Project', text: string) {
  const cues = kind === 'Resume' ? resume : kind === 'Project' ? project : kind === 'HR & STAR' ? star : technical
  return cues.map(([label, pattern, suggestion]) => ({label, found: pattern.test(text), suggestion}))
}
