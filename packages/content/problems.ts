import { interviewPractice } from "./interviewPractice.ts"
/** The first example of each exercise is deliberately hand-checked. Test inputs
 * are deterministic so the same submission can be replayed offline. */
type Programs = Record<'python' | 'javascript', string>
type Difficulty = 'Beginner' | 'Easy' | 'Medium' | 'Hard' | 'Expert'
export type ProblemTest = { input: string; expected: string }
export type Problem = {
  id: string
  version: number
  status: 'Draft' | 'Verified' | 'Published'
  title: string
  topic: string
  difficulty: Difficulty
  description: string
  input: string
  output: string
  constraints: string
  hints: string[]
  exampleFor?: (raw:number|string|number[], k?:number)=>ProblemTest|undefined
  tests: ProblemTest[]
  starter: Programs
  solution: Programs
  explanation: string
  time: string
  space: string
}

export type Authoring<T> = Pick<Problem,
  'id' | 'title' | 'topic' | 'difficulty' | 'description' | 'output' |
  'hints' | 'explanation' | 'time' | 'space'
> & {
  sample: [T, string, number?]
  min?: number
  max?: number
  parameter?: string
  oracle: (values: T, k: number) => number | string
  python: string
  javascript: string
}

type Domain<T> = {
  minValue: number
  maxValue: number
  decode: (items: number[]) => T
  encode: (values: T) => string
  alphabet: number[]
  format: string
  limits: string
  read: Programs
}

type Generator = (seed: number, depth: number) => ProblemTest[]
export const generators = new Map<string, Generator>()

/** Submissions include exhaustive short sequences. A fresh seed requests just
 * five practice variants. Content review also enumerates longer sequences. */
export function generatedTests(id: string, seed?: number, exhaustive = false): ProblemTest[] {
  const generate = generators.get(id)
  if (!generate) throw new Error('Unknown exercise: ' + id)
  const depth = exhaustive ? 4 : seed === undefined ? 2 : 0
  return generate(seed ?? 42, depth)
}

function author<T extends number[] | string>(source: Authoring<T>, domain: Domain<T>): Problem {
  const { sample, parameter, oracle, python, javascript, min = 0, max = 64, ...details } = source
  const { minValue, maxValue, read } = domain
  // For exercises with a parameter, k is always in 1..n.
  const cases = (values: T, k = 1) => {
    const header = parameter ? values.length + ' ' + k : String(values.length)
    return {
      input: header + (values.length ? '\n' + domain.encode(values) : ''),
      expected: String(oracle(values, k)),
    }
  }
  function generate(seed: number, depth: number) {
    const result: ProblemTest[] = []
    function include(items: number[], k = 1) {
      result.push(cases(domain.decode(items), k))
    }
    const random = (from: number, to: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return from + Math.floor((seed / 4294967296) * (to - from + 1))
    }
    for (let i = 0; i < (depth === 4 ? 36 : 5); i++) {
      const size = random(Math.max(1, min), Math.min(max, 12))
      // A narrow domain makes repeats and cancellations common even for wide limits.
      const values = Array.from({ length: size }, () => i % 2 === 0
        ? random(minValue, maxValue)
        : domain.alphabet[random(0, domain.alphabet.length - 1)])
      include(values, random(1, size))
    }
    if (depth) {
      function visit(values: number[]) {
        if (values.length >= min) {
          for (let k = 1; k <= (parameter ? values.length : 1); k++) include(values, k)
        }
        if (values.length < depth) {
          for (const x of domain.alphabet) visit([...values, x])
        }
      }
      visit([])
    }
    return result
  }
  generators.set(source.id, generate)
  const sampleTest = cases(sample[0], sample[2])
  if (sampleTest.expected !== sample[1]) throw new Error('Oracle fails hand-checked sample: ' + source.id)

  // Defer worst-case brute force until the exercise is opened, especially on mobile.
  let cachedCases: ProblemTest[] | undefined
  function buildTests() {
    const tests = new Map<string, ProblemTest>()
    function add(test: ProblemTest) {
      tests.set(test.input, test)
    }
    add(sampleTest)
    const short = [minValue, minValue, Math.floor((minValue + maxValue) / 2), maxValue]
    const edge = (length: number, x: number) => domain.decode(Array(length).fill(x))
    add(cases(edge(min, minValue)))
    add(cases(edge(1, maxValue)))
    add(cases(edge(2, minValue)))
    add(cases(edge(3, Math.max(0, minValue))))
    add(cases(domain.decode(short), 2))
    add(cases(domain.decode([...short].reverse()), 4))
    add(cases(domain.decode([maxValue, minValue, maxValue, minValue]), 2))
    add(cases(edge(max, maxValue), max))
    add(cases(domain.decode(Array.from({ length: max }, (_, index) => index % 2 ? maxValue : minValue))))
    generate(2026, 0).forEach(add)
    return Array.from(tests.values())
  }
  const reader = {
    python: (parameter ? 'n, k = map(int, input().split())' : 'n = int(input())') + '\n' + read.python,
    javascript: (parameter ? 'const [n, k] = input().split(" ").map(Number);' : 'const n = Number(input());') + '\n' + read.javascript,
  }
  return {
    ...details, version: 1, status: 'Published',
    input: (parameter ? 'First line: n and k (' + parameter + '). ' : 'First line: n. ') +
      domain.format + (min === 0 ? ' For n = 0 omit the second line.' : ''),
    constraints: min + ' ≤ n ≤ ' + max + (parameter ? ', 1 ≤ k ≤ n' : '') + '. ' + domain.limits,
    exampleFor(raw,k){
      if(typeof raw==='number'||raw.length<min||raw.length>max||typeof raw!==typeof sample[0])return
      if(typeof raw==='string'){
        const allowed=domain.decode(Array.from({length:maxValue+1},(_,i)=>i)) as string
        if([...raw].some(c=>!allowed.includes(c)))return
      }else if(raw.some(x=>!Number.isInteger(x)||x<minValue||x>maxValue))return
      if(parameter){
        if(k===undefined||!Number.isInteger(k))return
        if(['two-sum','subarray-k','pair-sum'].includes(source.id)){
          if(Math.abs(k)>1000000000)return
        }else if(k<1||k>(source.id==='coin-change'?500:raw.length))return
      }
      return cases(raw as T,k)
    },
    get tests() {
      return cachedCases ??= buildTests()
    },
    starter: {
      python: reader.python + '\n\n# Write your solution here\n',
      javascript: reader.javascript + '\n\n// Write your solution here\n',
    },
    solution: {
      python: reader.python + '\n' + python,
      javascript: reader.javascript + '\n' + javascript,
    },
  }
}

export function numbers(source: Authoring<number[]> & { range?: [number, number] }): Problem {
  const { range = [-1000000000, 1000000000], ...rest } = source
  const [low, high] = range
  return author(rest, {
    minValue: low, maxValue: high,
    alphabet: low < 0 ? [-1, 0, 1] : [low, low + 1, low + 2].filter(x=>x<=high),
    decode: values => values, encode: values => values.join(' '),
    limits: 'Each integer is in [' + low + ', ' + high + '].',
    format: 'Second line: n space-separated integers.',
    read: {
      python: 'a = list(map(int, input().split())) if n else []',
      javascript: 'const a = n ? input().split(" ").map(Number) : [];'
    }
  })
}

export function letters(source: Authoring<string> & { alphabet?: string }): Problem {
  const { alphabet = 'abcdefghijklmnopqrstuvwxyz', ...rest } = source
  return author(rest, {
    minValue: 0, maxValue: alphabet.length - 1,
    alphabet: [0, 1, 2].slice(0, alphabet.length),
    decode: values => values.map(x => alphabet[x]).join(''), encode: text => text,
    limits: alphabet.length === 26 ? 'Lowercase English letters only.' : 'Allowed characters: ' + alphabet,
    format: 'Second line: a string of length n.',
    read: {
      python: 's = input() if n else ""',
      javascript: 'const s = n ? input() : "";'
    }
  })
}

const sum = (a: number[]) => a.reduce((total, value) => total + value, 0)
function intervals(n: number, visit: (left: number, end: number) => void) {
  for (let left = 0; left < n; left++) {
    for (let end = left + 1; end <= n; end++) visit(left, end)
  }
}
function pairValues(a: number[], fn: (x: number, y: number) => number) {
  const out: number[] = []
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) out.push(fn(a[i], a[j]))
  }
  return out
}
function palindrome(s: string) {
  return s === s.split('').reverse().join('')
}

export const problems: Problem[] = [
  numbers({
    id: 'pair-sum', title: 'Pair Sum', topic: 'Arrays', difficulty: 'Easy',
    description: 'Two sensor readings balance a calibration tray when they add up to k. Count the distinct index pairs i < j that balance it. Equal readings at different positions count separately.',
    parameter: 'target sum', min: 1, sample: [[1, 3, 2, 2, 1], '3', 4],
    output: 'Print the number of matching pairs.',
    hints: ['Consider each reading as the right member of a pair.', 'How many earlier readings equal k minus this reading?', 'Look up the complement before adding the current reading to a frequency map.'],
    oracle: (a, k) => pairValues(a, (x, y) => x + y).filter(x => x === k).length,
    python: `seen = {}
pairs = 0
for x in a:
    pairs += seen.get(k - x, 0)
    seen[x] = seen.get(x, 0) + 1
print(pairs)`,
    javascript: `const seen = new Map();
let pairs = 0;
for (const x of a) {
  pairs += seen.get(k - x) ?? 0;
  seen.set(x, (seen.get(x) ?? 0) + 1);
}
print(pairs);`,
    explanation: 'At each position the map contains exactly the earlier readings. Every pair is counted once at its right endpoint, including pairs of identical readings.',
    time: 'O(n) expected', space: 'O(n)',
  }),
  numbers({
    id: 'wallet', title: 'Market Ledger', topic: 'Arithmetic', difficulty: 'Beginner',
    description: 'You start a market stall with an empty cash box. Each entry records either income (positive) or spending (negative). Compute the closing balance, even if it is below zero.',
    output: 'Print the closing balance in whole rupees.', sample: [[40, -12, 7, -4], '31'],
    hints: ['Begin with zero.', 'Add each signed amount as written.', 'Print once, after processing all entries.'],
    oracle: a => sum(a.filter(x => x >= 0)) - sum(a.filter(x => x < 0).map(Math.abs)),
    python: `balance = 0
for amount in a:
    balance += amount
print(balance)`,
    javascript: `let balance = 0;
for (const amount of a) balance += amount;
print(balance);`,
    explanation: 'The running balance after each entry equals the sum of every transaction so far. The empty ledger leaves it at zero.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'cold-nights', title: 'Frost Watch', topic: 'Conditions', difficulty: 'Beginner',
    description: 'A nursery covers its seedlings on nights strictly below 0°C. Count how many nightly readings require a cover.',
    output: 'Print the number of nights below zero.', sample: [[0, -3, 2, -1, 0], '2'],
    hints: ['Compare with zero.', 'A reading of zero is safe.', 'Increment a counter only for negative readings.'],
    oracle: a => a.length - a.filter(x => x >= 0).length,
    python: `print(sum(x < 0 for x in a))`,
    javascript: `let nights = 0;
for (const x of a) {
  if (x < 0) nights++;
}
print(nights);`,
    explanation: 'Each negative value contributes one and every other value contributes zero. A strict comparison keeps freezing-point readings out.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'elevation', title: 'Hilltop Radio', topic: 'Arrays', difficulty: 'Beginner', min: 1,
    description: 'A radio survey records elevations along a route, some below sea level. Find the largest height difference between any two stops. A single stop has difference zero.',
    output: 'Print the largest absolute difference.', sample: [[-2, 9, 5, 6], '11'],
    hints: ['Which stop is highest?', 'Find the lowest point too.', 'Subtract the minimum from the maximum.'],
    oracle: a => Math.max(0, ...pairValues(a, (x, y) => Math.abs(x - y))),
    python: 'print(max(a) - min(a))',
    javascript: `let low = a[0], high = a[0];
for (const x of a) {
  low = Math.min(low, x);
  high = Math.max(high, x);
}
print(high - low);`,
    explanation: 'Any two stops lie between the two extreme elevations. Taking both extremes attains that upper bound.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'boat-seats', title: 'Island Shuttle', topic: 'Arithmetic', difficulty: 'Beginner', range: [0, 100000],
    description: 'Each island has a separate ferry queue. A trip carries up to six people from a single queue. Find the fewest trips needed to clear every queue.',
    output: 'Print the total number of trips.', sample: [[6, 1, 0, 13], '5'],
    hints: ['Treat each queue independently.', 'Even one passenger left over needs a trip.', 'For x passengers use integer division of x + 5 by 6.'],
    oracle: a => sum(a.map(x => Math.floor(x / 6) + Number(x % 6 > 0))),
    python: 'print(sum((x + 5) // 6 for x in a))',
    javascript: 'print(a.reduce((trips, x) => trips + Math.ceil(x / 6), 0));',
    explanation: 'For each island divide by six and round up, then add the costs. Queues cannot be combined across islands.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'higher-step', title: 'Climbing Readings', topic: 'Loops', difficulty: 'Beginner',
    description: 'A robot logs the floor it occupies at each minute. Count transitions to a strictly higher floor, regardless of how many floors it climbs at once.',
    output: 'Print the number of upward transitions.', sample: [[1, 2, 2, -1, 4], '2'],
    hints: ['A single reading has no transition.', 'Start comparing at index 1.', 'Count when a[i] exceeds a[i−1].'],
    oracle: a => a.slice(1).filter((x, i) => a[i] < x).length,
    python: 'print(sum(a[i] > a[i-1] for i in range(1, n)))',
    javascript: `let climbs = 0;
for (let i = 1; i < n; i++) {
  if (a[i] > a[i - 1]) climbs++;
}
print(climbs);`,
    explanation: 'The current and immediately previous readings define each transition. Equal floors contribute nothing.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'stamp-stops', title: 'Passport Stamps', topic: 'Hashing', difficulty: 'Beginner',
    description: 'A science fair stamps each visitor’s card with a station code. Repeated visits are allowed. How many different stations appear on the card?',
    output: 'Print the number of distinct codes.', sample: [[9, 2, 9, 4, 2], '3'],
    hints: ['Which visits are repeats?', 'A set keeps only distinct values.', 'Print the size of the set.'],
    oracle: a => a.filter((x, i) => a.indexOf(x) === i).length,
    python: 'print(len(set(a)))',
    javascript: 'print(new Set(a).size);',
    explanation: 'A set has one entry per code, independent of how many visits produced it.',
    time: 'O(n) expected', space: 'O(n)',
  }),
  letters({
    id: 'mirror', title: 'Mirror Label', topic: 'Strings', difficulty: 'Beginner',
    description: 'A luggage label can be read from either end. Check whether its letters appear in the same order forwards and backwards. An empty label qualifies.',
    output: 'Print YES if the label matches its reversal, otherwise NO.', sample: ['kayak', 'YES'],
    hints: ['Look at the outermost letters.', 'Compare positions i and n−1−i.', 'Only half the positions need checking.'],
    oracle: s => palindrome(s) ? 'YES' : 'NO',
    python: `print("YES" if all(s[i] == s[n-1-i] for i in range(n//2)) else "NO")`,
    javascript: `let answer = "YES";
for (let i = 0; i < Math.floor(n / 2); i++) {
  if (s[i] !== s[n - 1 - i]) answer = "NO";
}
print(answer);`,
    explanation: 'Each mirrored pair must match. The middle character of an odd-length label always matches itself.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  letters({
    id: 'vowel', title: 'Jingle Counter', topic: 'Strings', difficulty: 'Beginner',
    description: 'A toy keyboard plays one chime per vowel in a typed word. Count a, e, i, o and u, including repetitions.',
    output: 'Print the number of chimes.', sample: ['coconut', '3'],
    hints: ['Read one character at a time.', 'Test membership in a five-letter string.', 'A repeated vowel still triggers another chime.'],
    oracle: s => (s.match(/[aeiou]/g) ?? []).length,
    python: 'print(sum(c in "aeiou" for c in s))',
    javascript: `let chimes = 0;
for (const c of s) {
  if ("aeiou".includes(c)) chimes++;
}
print(chimes);`,
    explanation: 'Every keypress independently contributes one or zero. Testing against five fixed vowels takes constant time.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  letters({
    id: 'flash-run', title: 'Signal Streak', topic: 'Strings', difficulty: 'Easy',
    description: 'Each flash from a lighthouse is logged as a letter. Find the longest uninterrupted run of a single letter. An empty log has length zero.',
    output: 'Print the longest run length.', sample: ['baaaabbcc', '4'],
    hints: ['Keep track of the current run.', 'A change starts a run of length one.', 'Update the best length even on the final flash.'],
    oracle: s => Math.max(0, ...(s.match(/(.)\1*/g) ?? []).map(run => run.length)),
    python: `best = run = 0
for i, c in enumerate(s):
    run = run + 1 if i and c == s[i-1] else 1
    best = max(best, run)
print(best)`,
    javascript: `let best = 0, run = 0;
for (let i = 0; i < n; i++) {
  run = s[i] === s[i - 1] ? run + 1 : 1;
  best = Math.max(best, run);
}
print(best);`,
    explanation: 'Keep the length of the equal-letter suffix ending here. The longest run must be such a suffix at one position.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'rotate', title: 'Festival Lineup', topic: 'Arrays', difficulty: 'Easy', min: 1,
    parameter: 'acts moved',
    description: 'The first k acts in a concert lineup move together to the end, keeping their original order. Print the updated sequence of act IDs.',
    output: 'Print the IDs separated by single spaces.', sample: [[8, 7, 3, 1, 5], '3 1 5 8 7', 2],
    hints: ['Identify the first act after the move.', 'The split is just before index k.', 'Append the prefix of length k after the remaining suffix.'],
    oracle: (a, k) => a.map((_, i) => a[(i + k) % a.length]).join(' '),
    python: 'print(*(a[k:] + a[:k]))',
    javascript: 'print(a.slice(k).concat(a.slice(0, k)).join(" "));',
    explanation: 'Moving a block preserves the order inside each part. Concatenating the second part and then the first produces the rotated order, even when k equals n.',
    time: 'O(n)', space: 'O(n)',
  }),
  letters({
    id: 'first-alone', title: 'Solo Performer', topic: 'Hashing', difficulty: 'Easy',
    description: 'Each performer has a lowercase letter and may appear in several scenes. Find the earliest scene whose performer appears exactly once in the entire show.',
    output: 'Print its 1-based position, or 0 if none exists.', sample: ['abacbd', '4'],
    hints: ['Count all appearances before choosing.', 'Scan scenes in their original order.', 'Return the first position with a count of one.'],
    oracle: s => [...s].findIndex(c => s.indexOf(c) === s.lastIndexOf(c)) + 1,
    python: `from collections import Counter
counts = Counter(s)
print(next((i for i, c in enumerate(s, 1) if counts[c] == 1), 0))`,
    javascript: `const count = new Map();
for (const c of s) count.set(c, (count.get(c) ?? 0) + 1);
let answer = 0;
for (let i = 0; i < n; i++) {
  if (count.get(s[i]) === 1) {
    answer = i + 1;
    break;
  }
}
print(answer);`,
    explanation: 'The frequency table covers the entire show. The first match in the second scan therefore has the smallest possible position.',
    time: 'O(n)', space: 'O(1) for 26 letters',
  }),
  numbers({
    id: 'median', title: 'Rent Snapshot', topic: 'Sorting', difficulty: 'Easy', range: [0, 1000000000], min: 1,
    description: 'A housing survey needs a typical rent from the actual quotes. After sorting, select the middle rent or the lower of the two middle rents when the count is even.',
    output: 'Print the selected rent.', sample: [[40, 1, 8, 3], '3'],
    hints: ['Sort numerically.', 'Write down the middle index for n = 1, 2, 3, 4.', 'Use the integer part of (n−1)/2 as the zero-based index.'],
    oracle: a => a.find(x => a.filter(y => y <= x).length * 2 >= a.length && a.filter(y => y < x).length * 2 < a.length)!,
    python: 'print(sorted(a)[(n - 1) // 2])',
    javascript: 'print(a.sort((x, y) => x - y)[Math.floor((n - 1) / 2)]);',
    explanation: 'The lower middle has zero-based rank floor((n−1)/2). Numeric sorting places the required quote exactly there.',
    time: 'O(n log n)', space: 'O(n)',
  }),
  numbers({
    id: 'pivot', title: 'Balanced Bridge', topic: 'Prefix sums', difficulty: 'Easy',
    description: 'Each bridge tile has a signed load. Find the first tile where the total load strictly to its left equals the total strictly to its right. An empty side has load zero.',
    output: 'Print the 1-based tile number, or 0 if no tile works.', sample: [[4, -1, 8, 3], '3'],
    hints: ['Leave the current tile out of both sides.', 'Keep the total load and the load already passed.', 'Right load equals total minus left minus current.'],
    oracle: a => a.findIndex((_, i) => sum(a.slice(0, i)) === sum(a.slice(i + 1))) + 1,
    python: `left, right = 0, sum(a)
answer = 0
for i, x in enumerate(a, 1):
    right -= x
    if left == right:
        answer = i
        break
    left += x
print(answer)`,
    javascript: `let left = 0, right = a.reduce((s, x) => s + x, 0);
let answer = 0;
for (let i = 0; i < n; i++) {
  right -= a[i];
  if (left === right) {
    answer = i + 1;
    break;
  }
  left += a[i];
}
print(answer);`,
    explanation: 'Removing the current load from the right before comparison ensures the pivot is excluded. The first equality is the requested tile.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'record', title: 'Record Launches', topic: 'Loops', difficulty: 'Easy',
    description: 'Paper rocket heights arrive in launch order. Count launches strictly higher than all earlier launches. The first always sets a record if present.',
    output: 'Print the number of records.', sample: [[-3, -3, -1, -5, 0], '3'],
    hints: ['Keep only the highest earlier height.', 'Initialize with a value below every height.', 'Count a new record before updating the maximum.'],
    oracle: a => a.filter((x, i) => a.slice(0, i).every(y => y < x)).length,
    python: `high = -float("inf")
records = 0
for height in a:
    if height > high:
        high = height
        records += 1
print(records)`,
    javascript: `let high = -Infinity, records = 0;
for (const height of a) {
  if (height > high) {
    high = height;
    records++;
  }
}
print(records);`,
    explanation: 'To beat all earlier launches it suffices to beat their maximum. Equal heights cannot reset the record.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  letters({
    id: 'stage', title: 'Stage Curtains', topic: 'Stacks', difficulty: 'Easy', alphabet: '()[]',
    description: 'A cue sheet opens curtains with ( or [ and closes them with ) or ]. A closing cue must match the most recently opened curtain still on stage. Decide whether the sheet ends with every curtain closed and has no invalid cue.',
    output: 'Print YES if valid, otherwise NO.', sample: ['([()])[]', 'YES'],
    hints: ['The most recent opening has priority.', 'Use a stack to store expected closing cues.', 'Reject an unexpected close or a nonempty final stack.'],
    oracle: s => {
      while (s.includes('()') || s.includes('[]')) s = s.replace('()', '').replace('[]', '')
      return s.length ? 'NO' : 'YES'
    },
    python: `stack = []
match = {"(": ")", "[": "]"}
valid = True
for c in s:
    if c in match:
        stack.append(match[c])
    elif not stack or stack.pop() != c:
        valid = False
        break
print("YES" if valid and not stack else "NO")`,
    javascript: `const stack = [];
let valid = true;
for (const c of s) {
  if (c === "(") stack.push(")");
  else if (c === "[") stack.push("]");
  else if (stack.pop() !== c) {
    valid = false;
    break;
  }
}
print(valid && !stack.length ? "YES" : "NO");`,
    explanation: 'The stack stores the required closing cues from outermost to innermost. Each close must match the top, and there must be no unmatched openings at the end.',
    time: 'O(n)', space: 'O(n)',
  }),
  numbers({
    id: 'odd-switch', title: 'Lane Changes', topic: 'Bit manipulation', difficulty: 'Easy',
    description: 'Numbered carts use the left lane for even IDs and the right lane for odd IDs. In arrival order, count consecutive pairs that use different lanes. IDs may be negative.',
    output: 'Print the number of lane changes.', sample: [[-1, 1, -2, 0, 5], '2'],
    hints: ['Only parity matters.', 'Check the least significant bit.', 'XOR of consecutive values has a low bit of 1 exactly when their parity differs.'],
    oracle: a => a.slice(1).filter((x, i) => (x - a[i]) % 2 !== 0).length,
    python: 'print(sum((a[i] ^ a[i-1]) & 1 for i in range(1, n)))',
    javascript: `let changes = 0;
for (let i = 1; i < n; i++) changes += (a[i] ^ a[i-1]) & 1;
print(changes);`,
    explanation: 'Parity is the low bit even for negative integers. Exclusive OR exposes bit differences, and masking with one keeps just that bit.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'shelf', title: 'First Free Shelf', topic: 'Hashing', difficulty: 'Easy',
    description: 'A library assigns shelf numbers starting at zero. A log lists occupied shelves and occasional negative maintenance codes. Return the smallest nonnegative shelf number absent from the log.',
    output: 'Print the free shelf number.', sample: [[0, 1, 3, 0, -5], '2'],
    hints: ['Only nonnegative codes matter.', 'With n entries at least one of 0 through n is free.', 'Build a set and test candidates from zero upwards.'],
    oracle: a => Array.from({ length: a.length + 1 }, (_, i) => i).find(x => !a.includes(x))!,
    python: `used = set(a)
shelf = 0
while shelf in used:
    shelf += 1
print(shelf)`,
    javascript: `const used = new Set(a);
let shelf = 0;
while (used.has(shelf)) shelf++;
print(shelf);`,
    explanation: 'At most n different shelf numbers are present, so a scan of 0 through n must encounter a gap. The first gap is minimal.',
    time: 'O(n) expected', space: 'O(n)',
  }),
  numbers({
    id: 'nearest', title: 'Neighboring Towers', topic: 'Sorting', difficulty: 'Easy', min: 1,
    description: 'Cell towers lie along a straight road at signed coordinates. Find the smallest distance between two different towers, allowing shared coordinates. With one tower, print −1.',
    output: 'Print the minimum distance or -1.', sample: [[-7, 8, 3, 5], '2'],
    hints: ['Sort by location.', 'Any non-neighbor gap spans at least one neighbor gap.', 'Take the smallest difference of adjacent sorted coordinates.'],
    oracle: a => a.length === 1 ? -1 : Math.min(...pairValues(a, (x, y) => Math.abs(x - y))),
    python: `a.sort()
print(min((a[i] - a[i-1] for i in range(1, n)), default=-1))`,
    javascript: `a.sort((x, y) => x - y);
let gap = Infinity;
for (let i = 1; i < n; i++) gap = Math.min(gap, a[i] - a[i-1]);
print(n === 1 ? -1 : gap);`,
    explanation: 'Sorted gaps are nonnegative. A distance spanning multiple gaps cannot improve on the smallest gap it includes.',
    time: 'O(n log n)', space: 'O(n) sorting scratch',
  }),
  numbers({
    id: 'bundle', title: 'Festival Bundles', topic: 'Number theory', difficulty: 'Easy', min: 1, range: [1, 500],
    description: 'A florist wants as many identical bouquets as possible using every flower. Each entry gives the number of flowers of one variety. Each bouquet must get the same count of each variety.',
    output: 'Print the maximum number of bouquets.', sample: [[18, 30, 24], '6'],
    hints: ['The answer divides every supply count.', 'Find the greatest common divisor.', 'Fold the list with the Euclidean algorithm.'],
    oracle: a => {
      for (let d = Math.min(...a); d >= 1; d--) if (a.every(x => x % d === 0)) return d
      return 1
    },
    python: `from math import gcd
print(gcd(*a))`,
    javascript: `let d = 0;
for (let x of a) {
  while (x) [d, x] = [x, d % x];
}
print(d);`,
    explanation: 'A valid bouquet count divides each supply exactly. The greatest common divisor is therefore feasible and no larger count can work. V denotes the largest supply.',
    time: 'O(n log(V+1))', space: 'O(1) extra',
  }),
  letters({
    id: 'free-band', title: 'Clear Radio Band', topic: 'Sliding window', difficulty: 'Medium',
    description: 'Each letter names a transmitter. Find the longest contiguous stretch of a broadcast in which no transmitter occurs twice. Empty broadcasts have length zero.',
    output: 'Print the length of that stretch.', sample: ['abbaqrtq', '5'],
    hints: ['Track a conflict-free interval.', 'Remember the last index of each letter.', 'Move the left edge past any matching letter inside the current interval.'],
    oracle: s => {
      let best = 0
      intervals(s.length, (i, j) => {
        if (new Set(s.slice(i, j)).size === j - i) best = Math.max(best, j - i)
      })
      return best
    },
    python: `last = {}
best = left = 0
for i, c in enumerate(s):
    left = max(left, last.get(c, -1) + 1)
    last[c] = i
    best = max(best, i - left + 1)
print(best)`,
    javascript: `const last = new Map();
let best = 0, left = 0;
for (let i = 0; i < n; i++) {
  left = Math.max(left, (last.get(s[i]) ?? -1) + 1);
  last.set(s[i], i);
  best = Math.max(best, i - left + 1);
}
print(best);`,
    explanation: 'The active suffix stays unique. Moving its start just beyond a conflict discards the fewest possible letters while restoring uniqueness.',
    time: 'O(n)', space: 'O(1) for 26 letters',
  }),
  numbers({
    id: 'hotter', title: 'Kiln Monitor', topic: 'Stacks', difficulty: 'Medium', min: 1,
    description: 'For every kiln temperature, compute the number of readings until the next strictly higher temperature. Use zero if there is no hotter reading ahead.',
    output: 'Print the n wait lengths separated by spaces.', sample: [[5, 4, 4, 7, 1], '3 2 1 0 0'],
    hints: ['Keep indices still waiting for a hotter reading.', 'As a new high arrives, resolve smaller values at the stack top.', 'Leave equal values on the stack.'],
    oracle: a => a.map((x, i) => a.slice(i + 1).findIndex(y => y > x) + 1).join(' '),
    python: `wait = [0] * n
stack = []
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x:
        j = stack.pop()
        wait[j] = i - j
    stack.append(i)
print(*wait)`,
    javascript: `const wait = Array(n).fill(0), stack = [];
for (let i = 0; i < n; i++) {
  while (stack.length && a[stack.at(-1)] < a[i]) {
    const j = stack.pop();
    wait[j] = i - j;
  }
  stack.push(i);
}
print(wait.join(" "));`,
    explanation: 'The stack holds unresolved indices in nonincreasing temperature order. Its top is resolved at the first strictly hotter reading. Every index is pushed and popped at most once.',
    time: 'O(n)', space: 'O(n)',
  }),
  numbers({
    id: 'flat', title: 'Round Trip Logs', topic: 'Prefix sums', difficulty: 'Medium',
    description: 'A drone records its signed altitude changes. Count nonempty contiguous stretches with zero net altitude change, including overlapping stretches.',
    output: 'Print the number of such stretches.', sample: [[2, -2, 0, 4, -4], '6'],
    hints: ['What do two identical running totals imply?', 'Start with one occurrence of a zero total.', 'Add the frequency of the current total before incrementing it.'],
    oracle: a => {
      let count = 0
      intervals(a.length, (i, j) => { if (sum(a.slice(i, j)) === 0) count++ })
      return count
    },
    python: `counts = {0: 1}
total = answer = 0
for x in a:
    total += x
    answer += counts.get(total, 0)
    counts[total] = counts.get(total, 0) + 1
print(answer)`,
    javascript: `const counts = new Map([[0, 1]]);
let total = 0, answer = 0;
for (const x of a) {
  total += x;
  const seen = counts.get(total) ?? 0;
  answer += seen;
  counts.set(total, seen + 1);
}
print(answer);`,
    explanation: 'A stretch sums to zero exactly when the prefix totals before and after it agree. Count all earlier matches for each end.',
    time: 'O(n) expected', space: 'O(n)',
  }),
  numbers({
    id: 'gallery', title: 'Gallery Spotlight', topic: 'Sliding window', difficulty: 'Medium', min: 1, parameter: 'number of paintings',
    description: 'A spotlight covers exactly k consecutive paintings. Each contributes a signed popularity score. Find the highest total achievable, even when all scores are negative.',
    output: 'Print the maximum total.', sample: [[-4, 3, -2, 7, -5], '8', 3],
    hints: ['Begin with the sum of the first k values.', 'A step right removes one painting and adds one.', 'Initialize the best to the first sum, even when negative.'],
    oracle: (a, k) => Math.max(...a.slice(k - 1).map((_, i) => sum(a.slice(i, i + k)))),
    python: `window = best = sum(a[i] for i in range(k))
for i in range(k, n):
    window += a[i] - a[i-k]
    best = max(best, window)
print(best)`,
    javascript: `let total = 0;
for (let i = 0; i < k; i++) total += a[i];
let best = total;
for (let i = k; i < n; i++) {
  total += a[i] - a[i-k];
  best = Math.max(best, total);
}
print(best);`,
    explanation: 'Updating just the entering and leaving values produces the exact total for every legal window. The maximum handles negative windows as well.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'min-charge', title: 'Charging Sprint', topic: 'Two pointers', difficulty: 'Medium', range: [0, 20], min: 1, parameter: 'required charge',
    description: 'A solar pack receives a nonnegative amount of charge each minute. Find the shortest consecutive run of minutes supplying at least k units.',
    output: 'Print its length, or 0 if the target is unreachable.', sample: [[0, 2, 0, 3, 1, 1], '2', 4],
    hints: ['Every contribution is nonnegative.', 'Extend right to collect enough charge.', 'While the sum still reaches k, record the length and shrink from the left.'],
    oracle: (a, k) => {
      let best = Infinity
      intervals(a.length, (i, j) => { if (sum(a.slice(i, j)) >= k) best = Math.min(best, j - i) })
      return best === Infinity ? 0 : best
    },
    python: `best = n + 1
left = total = 0
for i, x in enumerate(a):
    total += x
    while total >= k:
        best = min(best, i - left + 1)
        total -= a[left]
        left += 1
print(best if best <= n else 0)`,
    javascript: `let best = n + 1, left = 0, total = 0;
for (let i = 0; i < n; i++) {
  total += a[i];
  while (total >= k) {
    best = Math.min(best, i - left + 1);
    total -= a[left++];
  }
}
print(best <= n ? best : 0);`,
    explanation: 'With nonnegative increments, shrinking cannot increase charge. Every discarded start has already yielded its shortest valid end. Each pointer advances at most n times.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'night-shifts', title: 'Night Shift Offers', topic: 'Dynamic programming', difficulty: 'Medium', max: 16,
    description: 'Each evening offers a signed net earning. You may skip any shifts, but must rest between two shifts. Maximize earnings without working consecutive evenings.',
    output: 'Print the best total, allowing zero shifts.', sample: [[6, 9, 4, -2, 5], '15'],
    hints: ['A schedule either uses the last night or skips it.', 'Taking it rules out the previous night.', 'Keep optimal totals for the last two prefixes.'],
    oracle: a => {
      let best = 0
      for (let mask = 0; mask < 2 ** a.length; mask++) {
        if (mask & (mask << 1)) continue
        best = Math.max(best, sum(a.filter((_, i) => mask & (1 << i))))
      }
      return best
    },
    python: `older = best = 0
for x in a:
    older, best = best, max(best, older + x)
print(best)`,
    javascript: `let older = 0, best = 0;
for (const x of a) [older, best] = [best, Math.max(best, older + x)];
print(best);`,
    explanation: 'Every feasible plan ending here either skips today or takes it after an optimal plan ending two days earlier. The maximum covers both disjoint choices.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'relay', title: 'Relay Stations', topic: 'Greedy', difficulty: 'Medium', range: [0, 20], min: 1,
    description: 'You start at station 1. From each station you may jump forward any positive distance up to the value written there. Find the fewest jumps to station n.',
    output: 'Print the minimum number of jumps, or -1 if unreachable.', sample: [[2, 3, 0, 0, 1], '2'],
    hints: ['Which stations are reachable in one jump?', 'Reachable stations form a prefix.', 'Scan the current frontier and extend it to the farthest reachable station.'],
    oracle: a => {
      const distance = Array(a.length).fill(Infinity)
      distance[0] = 0
      for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length && j <= i + a[i]; j++) {
          distance[j] = Math.min(distance[j], distance[i] + 1)
        }
      }
      return distance.at(-1) === Infinity ? -1 : distance.at(-1)
    },
    python: `end = far = jumps = 0
for i in range(n - 1):
    far = max(far, i + a[i])
    if i == end:
        if far == end:
            jumps = -1
            break
        end = far
        jumps += 1
print(jumps)`,
    javascript: `let end = 0, far = 0, jumps = 0;
for (let i = 0; i < n - 1; i++) {
  far = Math.max(far, i + a[i]);
  if (i === end) {
    if (far === end) { jumps = -1; break; }
    end = far;
    jumps++;
  }
}
print(jumps);`,
    explanation: 'Each frontier is the farthest index available with the current number of jumps. Extending once covers every new station reachable with one more jump. A stationary frontier means failure.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'reservoir', title: 'Rooftop Rain', topic: 'Two pointers', difficulty: 'Medium', range: [0, 100000],
    description: 'A roof cross-section consists of adjacent unit-width columns. Water drains freely at either end. Find how many unit squares of rain can remain between columns.',
    output: 'Print the retained area.', sample: [[3, 1, 2, 0, 4], '6'],
    hints: ['Check the tallest column on each side.', 'The lower wall determines the water level.', 'Process the side with a smaller running wall and advance inwards.'],
    oracle: a => sum(a.map((x, i) => Math.min(Math.max(...a.slice(0, i + 1)), Math.max(...a.slice(i))) - x)),
    python: `left, right = 0, n - 1
low = high = water = 0
while left <= right:
    low = max(low, a[left])
    high = max(high, a[right])
    if low <= high:
        water += low - a[left]
        left += 1
    else:
        water += high - a[right]
        right -= 1
print(water)`,
    javascript: `let left = 0, right = n - 1, low = 0, high = 0, water = 0;
while (left <= right) {
  low = Math.max(low, a[left]);
  high = Math.max(high, a[right]);
  if (low <= high) water += low - a[left++];
  else water += high - a[right--];
}
print(water);`,
    explanation: 'At the lower running wall, the other wall is already tall enough. Future taller walls on that far side cannot alter the current depth, so the column can be finalized.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'tower-rise', title: 'Skyline Sequence', topic: 'Binary search', difficulty: 'Hard', max: 14,
    description: 'A photographer may skip buildings but must preserve their order along the street. What is the largest number of buildings that can appear in strictly increasing height order?',
    output: 'Print the maximum count.', sample: [[5, 1, 4, 2, 2, 3, 7], '4'],
    hints: ['For each length, track the smallest final height.', 'A smaller final height permits all extensions that a larger one permits.', 'Binary-search for the first tail greater than or equal to the new height.'],
    oracle: a => {
      let answer = 0
      for (let mask = 0; mask < 2 ** a.length; mask++) {
        const b = a.filter((_, i) => mask & (1 << i))
        if (b.every((x, i) => !i || x > b[i - 1])) answer = Math.max(answer, b.length)
      }
      return answer
    },
    python: `from bisect import bisect_left
tails = []
for x in a:
    i = bisect_left(tails, x)
    if i == len(tails):
        tails.append(x)
    else:
        tails[i] = x
print(len(tails))`,
    javascript: `const tails = [];
for (const x of a) {
  let lo = 0, hi = tails.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tails[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  tails[lo] = x;
}
print(tails.length);`,
    explanation: 'The first tail at least x can be replaced by x without losing any future extension. If none exists, x extends a longest sequence. Matching tails keep equal heights from extending it.',
    time: 'O(n log(n+1))', space: 'O(n)',
  }),
  numbers({
    id: 'swaps', title: 'Archive Reordering', topic: 'Merge sort', difficulty: 'Hard',
    description: 'Archive folders must end in nondecreasing order. One move swaps two neighboring folders. Find the fewest moves required.',
    output: 'Print the minimum move count.', sample: [[3, 1, 3, 2], '3'],
    hints: ['Count pairs whose earlier value is larger.', 'A neighboring swap changes this count by at most one.', 'During a merge, choosing a smaller right element skips every remaining left element.'],
    oracle: a => pairValues(a, (x, y) => Number(x > y)).reduce((total, x) => total + x, 0),
    python: `def sort_count(items):
    if len(items) < 2:
        return items, 0
    mid = len(items) // 2
    left, x = sort_count(items[:mid])
    right, y = sort_count(items[mid:])
    merged = []
    i = j = 0
    count = x + y
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            count += len(left) - i
            j += 1
    return merged + left[i:] + right[j:], count
print(sort_count(a)[1])`,
    javascript: `let count = 0;
function sorted(items) {
  if (items.length < 2) return items;
  const mid = items.length >> 1;
  const left = sorted(items.slice(0, mid));
  const right = sorted(items.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) out.push(left[i++]);
    else { count += left.length - i; out.push(right[j++]); }
  }
  return out.concat(left.slice(i), right.slice(j));
}
sorted(a);
print(count);`,
    explanation: 'Sorting adjacent inverted pairs can remove one inversion per move. Counting cross-inversions while merging two sorted halves counts every inversion exactly once.',
    time: 'O(n log(n+1))', space: 'O(n)',
  }),
  numbers({
    id: 'awning', title: 'Rainproof Awning', topic: 'Stacks', difficulty: 'Hard', range: [0, 100000],
    description: 'A row of unit-width stalls has different available headroom. An awning spans consecutive stalls and its height cannot exceed the lowest clearance there. Find its maximum rectangular area.',
    output: 'Print the largest area, or zero for no stalls.', sample: [[2, 4, 4, 1, 5], '8'],
    hints: ['Each possible minimum height determines a maximal width.', 'Keep indices of increasing heights.', 'A lower height on the right finishes all taller rectangles. Flush the stack with a zero.'],
    oracle: a => {
      let best = 0
      intervals(a.length, (i, j) => { best = Math.max(best, (j - i) * Math.min(...a.slice(i, j))) })
      return best
    },
    python: `stack = []
best = 0
for i, height in enumerate(a + [0]):
    while stack and a[stack[-1]] >= height:
        h = a[stack.pop()]
        start = stack[-1] + 1 if stack else 0
        best = max(best, h * (i - start))
    stack.append(i)
print(best)`,
    javascript: `const stack = [];
let best = 0;
for (let i = 0; i <= n; i++) {
  const height = a[i] ?? 0;
  while (stack.length && a[stack.at(-1)] >= height) {
    const h = a[stack.pop()];
    const start = (stack.at(-1) ?? -1) + 1;
    best = Math.max(best, h * (i - start));
  }
  stack.push(i);
}
print(best);`,
    explanation: 'At a pop, the previous smaller height bounds the left edge. The current position ends that candidate on the right. Equal heights leave a later representative to cover the widest span.',
    time: 'O(n)', space: 'O(n)',
  }),
  numbers({
    id: 'balanced-load', title: 'Two Cargo Bikes', topic: 'Dynamic programming', difficulty: 'Hard', range: [1, 50], max: 15,
    description: 'Two cargo bikes must carry every parcel exactly once. Parcels cannot be split. Decide whether both bikes can carry exactly the same total mass. An empty load can be split equally.',
    output: 'Print YES if an equal split exists, otherwise NO.', sample: [[6, 4, 3, 2, 1], 'YES'],
    hints: ['An odd total is impossible.', 'Try to make half the total with a subset.', 'Update reachable masses from highest to lowest to avoid reusing parcels.'],
    oracle: a => {
      for (let mask = 0; mask < 2 ** a.length; mask++) {
        if (sum(a.map((x, i) => mask & (1 << i) ? x : -x)) === 0) return 'YES'
      }
      return 'NO'
    },
    python: `total = sum(a)
target = total // 2
can = [True] + [False] * target
for x in a:
    for j in range(target, x - 1, -1):
        can[j] = can[j] or can[j - x]
print("YES" if total % 2 == 0 and can[target] else "NO")`,
    javascript: `const total = a.reduce((s, x) => s + x, 0);
const target = Math.floor(total / 2);
const can = Array(target + 1).fill(false);
can[0] = true;
for (const x of a) {
  for (let j = target; j >= x; j--) can[j] ||= can[j - x];
}
print(total % 2 === 0 && can[target] ? "YES" : "NO");`,
    explanation: 'After each parcel the reachable masses are the old masses and those masses plus its weight. Descending updates ensure a parcel cannot contribute twice. S is total mass.',
    time: 'O(n(S+1))', space: 'O(S+1)',
  }),
  numbers({
    id: 'orbit', title: 'Drone Orbit', topic: 'Graphs', difficulty: 'Hard', min: 1,
    description: 'Stations are arranged on a circular track, numbered 0 through n−1 clockwise. A drone starts at 0. At station i it moves a[i] positions clockwise, wrapping around. Negative offsets move counterclockwise. How many distinct stations are in the eventual repeating cycle?',
    output: 'Print the cycle length, excluding the initial path.', sample: [[1, 1, 1, -2, 0], '3'],
    hints: ['Every station points to exactly one next station.', 'Use slow and fast pointers to meet within the cycle.', 'Keep one pointer fixed and walk around until you return to it.'],
    oracle: a => {
      let i = 0
      const trail: number[] = []
      while (!trail.includes(i)) {
        trail.push(i)
        i = ((i + a[i]) % a.length + a.length) % a.length
      }
      return trail.length - trail.indexOf(i)
    },
    python: `def step(i):
    return (i + a[i]) % n
slow, fast = step(0), step(step(0))
while slow != fast:
    slow = step(slow)
    fast = step(step(fast))
size, slow = 1, step(slow)
while slow != fast:
    slow = step(slow)
    size += 1
print(size)`,
    javascript: `const step = i => ((i + a[i]) % n + n) % n;
let slow = step(0), fast = step(step(0));
while (slow !== fast) {
  slow = step(slow);
  fast = step(step(fast));
}
let size = 1;
for (let i = step(slow); i !== fast; i = step(i)) size++;
print(size);`,
    explanation: 'Once both pointers enter the cycle, their relative position changes by one per step until they meet. A full lap from that meeting station counts only the cycle.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  numbers({
    id: 'ring', title: 'Riverside Parade', topic: 'Dynamic programming', difficulty: 'Hard', min: 1,
    description: 'A circular parade route has signed crowd scores. Pick one or more consecutive stops, traveling forward and using each stop at most once. Maximize the total score.',
    output: 'Print the best nonempty total.', sample: [[5, -6, 4, 2], '11'],
    hints: ['Consider separately whether the chosen interval wraps around.', 'A wrapped interval omits a contiguous segment.', 'Find the ordinary maximum and minimum subarray sums. Handle all-negative scores separately.'],
    oracle: a => {
      let best = -Infinity
      for (let i = 0; i < a.length; i++) {
        let current = 0
        for (let j = 0; j < a.length; j++) {
          current += a[(i + j) % a.length]
          best = Math.max(best, current)
        }
      }
      return best
    },
    python: `high = low = best = worst = total = a[0]
for i in range(1, n):
    x = a[i]
    high = max(x, high + x)
    low = min(x, low + x)
    best = max(best, high)
    worst = min(worst, low)
    total += x
print(best if best < 0 else max(best, total - worst))`,
    javascript: `let high = a[0], low = a[0], best = a[0], worst = a[0], total = a[0];
for (let i = 1; i < n; i++) {
  high = Math.max(a[i], high + a[i]);
  low = Math.min(a[i], low + a[i]);
  best = Math.max(best, high);
  worst = Math.min(worst, low);
  total += a[i];
}
print(best < 0 ? best : Math.max(best, total - worst));`,
    explanation: 'A non-wrapping interval is captured by the best subarray. A wrapping one leaves out a contiguous minimum-sum interval. With all scores negative, the best single stop wins over an illegal empty choice.',
    time: 'O(n)', space: 'O(1) extra',
  }),
  letters({
    id: 'echo', title: 'Echo Frequency', topic: 'Strings', difficulty: 'Medium',
    description: 'An echo is any nonempty consecutive part of a call that reads the same in both directions. Count echoes by their positions, so equal strings at different locations count separately.',
    output: 'Print the total number of echoes.', sample: ['abba', '6'],
    hints: ['Every palindrome has a center.', 'A center can lie at a letter or between two letters.', 'Expand outwards until the letters differ or the string ends.'],
    oracle: s => {
      let count = 0
      intervals(s.length, (i, j) => { if (palindrome(s.slice(i, j))) count++ })
      return count
    },
    python: `count = 0
for center in range(2 * n - 1):
    left, right = center // 2, (center + 1) // 2
    while left >= 0 and right < n and s[left] == s[right]:
        count += 1
        left -= 1
        right += 1
print(count)`,
    javascript: `let count = 0;
for (let center = 0; center < 2 * n - 1; center++) {
  let left = center >> 1, right = (center + 1) >> 1;
  while (left >= 0 && right < n && s[left] === s[right]) {
    count++;
    left--;
    right++;
  }
}
print(count);`,
    explanation: 'Each echo is uniquely identified by a center and radius. Expanding around both kinds of centers visits every such pair exactly once.',
    time: 'O(n²)', space: 'O(1) extra',
  }),
  letters({
    id: 'mirror-cuts', title: 'Mirror Tiles', topic: 'Dynamic programming', difficulty: 'Hard', min: 1, max: 14,
    description: 'A strip of printed tiles must be sliced into pieces that all read identically from left to right and right to left. Find the fewest cuts between tiles.',
    output: 'Print the minimum number of cuts.', sample: ['abaccd', '2'],
    hints: ['Try each possible final piece.', 'Precompute which substrings are palindromes.', 'Use one plus the fewest pieces for the prefix before the final palindrome, then subtract one for cuts.'],
    oracle: s => {
      let best = s.length - 1
      for (let mask = 0; mask < 2 ** (s.length - 1); mask++) {
        const parts: string[] = []
        let start = 0
        for (let i = 1; i < s.length; i++) {
          if (mask & (1 << (i - 1))) {
            parts.push(s.slice(start, i))
            start = i
          }
        }
        parts.push(s.slice(start))
        if (parts.every(palindrome)) best = Math.min(best, parts.length - 1)
      }
      return best
    },
    python: `pal = [[False] * n for _ in range(n)]
pieces = list(range(n + 1))
for j in range(n):
    for i in range(j + 1):
        if s[i] == s[j] and (j - i < 2 or pal[i+1][j-1]):
            pal[i][j] = True
            pieces[j+1] = min(pieces[j+1], pieces[i] + 1)
print(pieces[n] - 1)`,
    javascript: `const pal = Array.from({length: n}, () => Array(n).fill(false));
const pieces = Array.from({length: n + 1}, (_, i) => i);
for (let j = 0; j < n; j++) {
  for (let i = 0; i <= j; i++) {
    if (s[i] === s[j] && (j - i < 2 || pal[i+1][j-1])) {
      pal[i][j] = true;
      pieces[j+1] = Math.min(pieces[j+1], pieces[i] + 1);
    }
  }
}
print(pieces[n] - 1);`,
    explanation: 'The final piece must be a palindrome. Trying each valid start with an optimal prefix includes the best possible partition. Every split into p pieces needs p−1 cuts.',
    time: 'O(n²)', space: 'O(n²)',
  }),
  numbers({
    id: 'tape-join', title: 'Concert Mixdown', topic: 'Interval DP', difficulty: 'Expert', range: [1, 1000], min: 1, max: 9,
    description: 'Audio clips must stay in order. Merging two adjacent clips costs the sum of their lengths and replaces them with one clip of that length. Find the minimum total cost of merging them all.',
    output: 'Print the minimum total cost.', sample: [[5, 1, 2, 4], '22'],
    hints: ['Work backwards from the last merge.', 'The last merge separates an interval into two adjacent subintervals.', 'Try every split, adding both subcosts and the interval sum. Fill shorter intervals first.'],
    oracle: a => {
      function join(row: number[]): number {
        if (row.length === 1) return 0
        let best = Infinity
        for (let i = 0; i + 1 < row.length; i++) {
          const length = row[i] + row[i + 1]
          best = Math.min(best, length + join([...row.slice(0, i), length, ...row.slice(i + 2)]))
        }
        return best
      }
      return join(a)
    },
    python: `from itertools import accumulate
prefix = [0] + list(accumulate(a))
cost = [[0] * n for _ in range(n)]
for width in range(2, n + 1):
    for i in range(n - width + 1):
        j = i + width - 1
        split = min(cost[i][m] + cost[m+1][j] for m in range(i, j))
        cost[i][j] = split + prefix[j+1] - prefix[i]
print(cost[0][n-1])`,
    javascript: `const prefix = [0];
for (const x of a) prefix.push(prefix.at(-1) + x);
const cost = Array.from({length: n}, () => Array(n).fill(0));
for (let width = 2; width <= n; width++) {
  for (let i = 0; i + width <= n; i++) {
    const j = i + width - 1;
    let split = Infinity;
    for (let m = i; m < j; m++) {
      split = Math.min(split, cost[i][m] + cost[m+1][j]);
    }
    cost[i][j] = split + prefix[j+1] - prefix[i];
  }
}
print(cost[0][n-1]);`,
    explanation: 'Every last merge combines a prefix and suffix of the interval. Their optimal costs can be added independently because their internal merges never interact. The final interval length is fixed.',
    time: 'O(n³)', space: 'O(n²)',
  }),
  numbers({
    id: 'nearest-rank', title: 'Survey Distance Rank', topic: 'Binary search', difficulty: 'Expert', min: 1, parameter: 'rank',
    description: 'List the absolute distances of all distinct index pairs of survey markers, with repetitions. Find the kth smallest distance, counting from one. If the list contains fewer than k distances return −1.',
    output: 'Print the ranked distance or -1.', sample: [[2, 7, 3, 2], '1', 3],
    hints: ['Ask how many pair distances are at most d.', 'After sorting, use a sliding left edge for each right marker.', 'Binary-search the first d with count at least k.'],
    oracle: (a, k) => pairValues(a, (x, y) => Math.abs(x - y)).sort((x, y) => x - y)[k - 1] ?? -1,
    python: `a.sort()
lo, hi = 0, a[-1] - a[0]
while lo < hi:
    mid = (lo + hi) // 2
    left = count = 0
    for right, x in enumerate(a):
        while x - a[left] > mid:
            left += 1
        count += right - left
    if count >= k:
        hi = mid
    else:
        lo = mid + 1
print(lo if n * (n - 1) // 2 >= k else -1)`,
    javascript: `a.sort((x, y) => x - y);
let lo = 0, hi = a[n-1] - a[0];
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  let left = 0, count = 0;
  for (let right = 0; right < n; right++) {
    while (a[right] - a[left] > mid) left++;
    count += right - left;
  }
  if (count >= k) hi = mid;
  else lo = mid + 1;
}
print(n * (n - 1) / 2 >= k ? lo : -1);`,
    explanation: 'Sorted valid partners form a consecutive block. Larger distance limits can only increase its size. The first limit reaching the required count is the answer, including ties. R is the coordinate range.',
    time: 'O(n log n + n log(R+1))', space: 'O(n) sorting scratch',
  }),
  numbers({
    id: 'minimums', title: 'Canyon Light', topic: 'Stacks', difficulty: 'Expert',
    description: 'Each section of a canyon has a signed brightness score. The score of a nonempty contiguous trail is its dimmest section. Sum the scores of all such trails.',
    output: 'Print the signed sum of trail scores.', sample: [[3, 1, 2], '9'],
    hints: ['Count how often each position supplies the minimum.', 'Find the nearest strictly smaller value on the left and smaller or equal on the right.', 'Multiply the number of valid starts by the number of valid ends.'],
    oracle: a => {
      let total = 0
      intervals(a.length, (i, j) => { total += Math.min(...a.slice(i, j)) })
      return total
    },
    python: `stack = []
total = 0
for i in range(n + 1):
    while stack and (i == n or a[stack[-1]] >= a[i]):
        j = stack.pop()
        left = stack[-1] if stack else -1
        total += a[j] * (j - left) * (i - j)
    stack.append(i)
print(total)`,
    javascript: `const stack = [];
let total = 0;
for (let i = 0; i <= n; i++) {
  while (stack.length && (i === n || a[stack.at(-1)] >= a[i])) {
    const j = stack.pop();
    const left = stack.at(-1) ?? -1;
    total += a[j] * (j - left) * (i - j);
  }
  stack.push(i);
}
print(total);`,
    explanation: 'Assign each trail to its rightmost minimum. A strictly smaller left boundary and smaller-or-equal right boundary give exactly the admissible starts and ends, with no duplicate credit.',
    time: 'O(n)', space: 'O(n)',
  }),
  numbers({
    id: 'triples', title: 'Three-Step Descent', topic: 'Fenwick trees', difficulty: 'Expert',
    description: 'A skier may choose any three flags in route order. Count index triples i < j < k whose elevations strictly decrease at both transitions.',
    output: 'Print the number of qualifying triples.', sample: [[6, 4, 4, 1], '2'],
    hints: ['Fix the middle flag.', 'Multiply the number of higher flags before it by the number of lower flags after it.', 'Compress elevations to ranks. Use a Fenwick tree from each direction to count smaller ranks.'],
    oracle: a => {
      let count = 0
      for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length; j++) {
          for (let k = j + 1; k < a.length; k++) {
            if (a[i] > a[j] && a[j] > a[k]) count++
          }
        }
      }
      return count
    },
    python: `def smaller_before(values):
    ranks = {x: i + 1 for i, x in enumerate(sorted(set(values)))}
    tree = [0] * (n + 1)
    counts = []
    for x in values:
        i = ranks[x] - 1
        count = 0
        while i:
            count += tree[i]
            i -= i & -i
        counts.append(count)
        i = ranks[x]
        while i <= n:
            tree[i] += 1
            i += i & -i
    return counts
higher = smaller_before([-x for x in a])
lower = smaller_before(a[::-1])[::-1]
print(sum(x * y for x, y in zip(higher, lower)))`,
    javascript: `function smallerBefore(values) {
  const sorted = [...new Set(values)].sort((x, y) => x - y);
  const ranks = new Map(sorted.map((x, i) => [x, i + 1]));
  const tree = Array(n + 1).fill(0);
  return values.map(x => {
    let count = 0;
    for (let i = ranks.get(x) - 1; i > 0; i -= i & -i) count += tree[i];
    for (let i = ranks.get(x); i <= n; i += i & -i) tree[i]++;
    return count;
  });
}
const higher = smallerBefore(a.map(x => -x));
const lower = smallerBefore([...a].reverse()).reverse();
print(higher.reduce((total, x, i) => total + x * lower[i], 0));`,
    explanation: 'For each middle flag any earlier higher flag can be paired with any later lower flag. Negation converts greater-than to less-than, and reversal turns later into earlier. Rank queries exclude ties.',
    time: 'O(n log(n+1))', space: 'O(n)',
  }),
  ...interviewPractice(numbers,letters,generators),
]
