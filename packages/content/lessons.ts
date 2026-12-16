import { tracks as webTracks } from './tracks-web.ts'
import { tracks as dataTracks } from './tracks-data.ts'
import { tracks as managedTracks } from './tracks-managed.ts'
import { tracks as nativeTracks } from './tracks-native.ts'
import { tracks as scriptingTracks } from './tracks-scripting.ts'
import { primers } from './lessons-primers.ts'

export const levels = ['Absolute Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Industry Ready']

export interface CourseUnit {
  title: string
  topic: string
  level: number
  description: string
  use: string
  lines: [source: string, explanation: string][]
  alternate: string
  mistake: string
  correction: string
  interview: string
  exercise: string
  quiz: [prompt: string, answer: string, ...other: string[]]
  te?: string
  hi?: string
}

export interface Lesson extends CourseUnit {
  id: string
  language: string
  code: string
}

const python: CourseUnit[] = [
  {
    level: 1, title: 'Variables and Data Types', topic: 'Fundamentals',
    description: 'A variable gives a name to a value. Python decides what operations are possible from the value’s type. An int counts whole items, a float holds a decimal approximation and a str holds text.',
    use: 'A cricket scorer tracks the team as text and the runs as a number. A name lets you update the runs without repeating the old score.',
    te: 'క్రికెట్ స్కోర్‌బోర్డులో team అనేది పేరు (str), runs అనేది సంఖ్య (int). ప్రతి బంతి తర్వాత runs కి కొత్త విలువ ఇవ్వొచ్చు.',
    hi: 'क्रिकेट के स्कोरबोर्ड में team एक नाम (str) है और runs एक संख्या (int) है। हर गेंद के बाद runs को नया मान दे सकते हैं।',
    lines: [
      ['team = "Falcons"', 'Quotation marks make Falcons a string. The name team now refers to it.'],
      ['runs = 12', 'Bind the integer 12 to runs.'],
      ['runs = runs + 4', 'Read the previous score, add four and bind the result to runs.'],
      ['print(team, runs)', 'Print both values with a space between them.'],
    ],
    alternate: 'price = 12.5\nitems = 4\nprint(price * items)',
    mistake: 'Adding "12" to 4 raises TypeError.',
    correction: 'Use int("12") before adding. Quotes make "12" a string.',
    interview: 'Can you change the type of value a Python name refers to? Give an example.',
    exercise: 'Add a variable for extras, update runs and display the total with the team name.',
    quiz: ['Which expression increases a numeric score by one?', 'runs + 1', '"runs" + 1', 'runs + "1"'],
  },
  {
    level: 1, title: 'Reading Input and Making Decisions', topic: 'Conditions',
    description: 'input() reads a line as text. Convert a numeric response before using it in an if condition. Python uses indentation to group statements.',
    use: 'A ticket desk can check an age limit before calculating a fare. Try entering an age in the input panel first.',
    te: 'బస్ టికెట్ కోసం వయసు ఇస్తే input() దాన్ని text గా చదువుతుంది. సంఖ్యతో పోల్చడానికి int() వాడాలి.',
    hi: 'बस टिकट के लिए उम्र दर्ज करने पर input() उसे टेक्स्ट मानता है। संख्या से तुलना के लिए int() लगाएँ।',
    lines: [
      ['age = int(input())', 'Read the first input line and parse its integer value. Try 12.'],
      ['if age >= 12:', 'Include the boundary age of twelve.'],
      ['    print("Standard")', 'Choose the standard fare when the test passes.'],
      ['else:', 'Handle every other integer.'],
      ['    print("Child")', 'Choose the child fare below twelve.'],
    ],
    alternate: 'seats = 2\nif seats > 0:\n    print("Available")',
    mistake: 'Writing age > 12 excludes passengers aged exactly twelve.',
    correction: 'Test the two ages on either side of the boundary and the age on the boundary. Use >= for an inclusive limit.',
    interview: 'What happens if the first input line contains a name or an empty string?',
    exercise: 'Add a senior rate starting at age 60 with elif. Test 11, 12, 59 and 60.',
    quiz: ['What type does input() produce when someone types 42?', 'str', 'int', 'float'],
  },
  {
    level: 1, title: 'Loops and Patterns', topic: 'Loops',
    description: 'A for loop visits one value at a time. range(start, stop) produces consecutive integers up to the exclusive stop. Multiplying a string repeats it.',
    use: 'Text charts convert a small count into a line of marks, one row per day.',
    te: 'పాఠశాల మెట్లలా ఒక్కో వరుసలో ఒక గుర్తు పెంచండి. range చివరి సంఖ్యను తీసుకోదు.',
    hi: 'सीढ़ियों की तरह हर पंक्ति में एक चिह्न बढ़ाएँ। range में आखिरी सीमा शामिल नहीं होती।',
    lines: [
      ['height = 4', 'Choose the number of rows.'],
      ['for row in range(1, height + 1):', 'Take the values from one through height.'],
      ['    print("*" * row)', 'Print as many stars as the current row number.'],
    ],
    alternate: 'for count in range(5, 0, -1):\n    print("#" * count)',
    mistake: 'range(1, height) misses the final row.',
    correction: 'Add one to the stop value for this inclusive count.',
    interview: 'How many stars do you print in total for height n? Count the work across all rows.',
    exercise: 'Use a negative step to print the tallest row first, then alternate the mark on odd rows.',
    quiz: ['Which range includes 1, 2 and 3 only?', 'range(1, 4)', 'range(1, 3)', 'range(3)'],
  },
  {
    level: 2, title: 'Functions and Lists', topic: 'Arrays',
    description: 'A function can summarize a list without changing it. Give each function one job and use return to pass its result back to the caller.',
    use: 'Count warm days from a list of temperature readings before scheduling a delivery.',
    te: 'ఉష్ణోగ్రతల జాబితాలో వేడి రోజులు లెక్కించడానికి function వాడండి. return ఆ లెక్కను తిరిగి ఇస్తుంది.',
    hi: 'तापमान की सूची से गर्म दिन गिनने के लिए function बनाएँ। return उस गिनती को वापस देता है।',
    lines: [
      ['def warm_days(readings):', 'Define a function with a single parameter.'],
      ['    return sum(t >= 30 for t in readings)', 'Each True contributes one and each False contributes zero.'],
      ['print(warm_days([22, 30, 31]))', 'Pass a list to the function and print the returned count.'],
    ],
    alternate: 'def cold_days(days):\n    return len([t for t in days if t < 15])\nprint(cold_days([2, 15, 20]))',
    mistake: 'A function that just prints the count returns None implicitly.',
    correction: 'Return the count from the function and let the caller decide how to display it.',
    interview: 'How much additional memory does a generator expression use compared with a list comprehension here?',
    exercise: 'Pass a threshold as a second parameter and test an empty list.',
    quiz: ['What does sum([True, False, True]) count?', 'Two true values', 'Three values', 'One false value'],
  },
  {
    level: 2, title: 'Searching Sorted Names', topic: 'Strings',
    description: 'sorted creates a new list. bisect_left finds the first position where a value could be inserted without breaking sorted order.',
    use: 'Look up a member in a sorted contact directory while preserving the original order of registrations.',
    te: 'పేర్ల జాబితాను అక్షర క్రమంలో పెట్టాక bisect_left పేరును చేర్చే స్థానాన్ని కనిపెడుతుంది.',
    hi: 'नामों को क्रम में रखने के बाद bisect_left बताता है कि नया नाम कहाँ जोड़ा जा सकता है।',
    lines: [
      ['from bisect import bisect_left', 'Import the left boundary search.'],
      ['names = sorted(["Uma", "Asha", "Ravi"])', 'Build a sorted list of comparable strings.'],
      ['i = bisect_left(names, "Ravi")', 'Find the first candidate position.'],
      ['print(i < len(names) and names[i] == "Ravi")', 'Check the bound before reading the element and then compare.'],
    ],
    alternate: 'from bisect import bisect_left\nprint(bisect_left([3, 3, 5], 3))',
    mistake: 'Treating an insertion point as a guaranteed match can lead to an IndexError.',
    correction: 'Check that the position exists and that the value there is equal to the target.',
    interview: 'When is sorting once and doing repeated binary searches preferable to scanning for each query?',
    exercise: 'Try a missing name that belongs after every existing name and add a duplicate Ravi.',
    quiz: ['What must be true before using bisect_left?', 'The list is sorted', 'The list has an odd length', 'All items are unique'],
  },
  {
    level: 3, title: 'Classes and Shared State', topic: 'Objects',
    description: 'Python calls __init__ when initializing a new instance. An attribute assigned on self belongs to that instance.',
    use: 'Give each shopping cart its own list of products so one customer cannot add items to another customer’s cart.',
    lines: [
      ['class Cart:', 'Define the type.'],
      ['    def __init__(self):', 'Receive a new cart instance.'],
      ['        self.items = []', 'Allocate a fresh list for this cart.'],
      ['a, b = Cart(), Cart()', 'Construct two independent carts.'],
      ['a.items.append("Tea")', 'Change only the first list.'],
      ['print(a.items, b.items)', 'Inspect both carts.'],
    ],
    alternate: 'class Profile:\n    def __init__(self, name):\n        self.name = name\nprint(Profile("Indu").name)',
    mistake: 'A mutable list defined directly on the class is shared until an instance overrides it.',
    correction: 'Allocate mutable per-instance data inside __init__.',
    interview: 'When is a class attribute a good fit? Would a shared tax percentage qualify?',
    exercise: 'Add an add_item method and prevent duplicate product names.',
    quiz: ['Which expression means the current cart’s items?', 'self.items', 'Cart()', 'items.self'],
  },
  {
    level: 3, title: 'Frequency Maps and Windows', topic: 'Hashing',
    description: 'A dictionary maps hashable keys to values. A rolling window adds one new item and removes the expired one, so counts describe only the current slice.',
    use: 'Track the number of distinct services appearing in the most recent three requests.',
    lines: [
      ['from collections import Counter', 'Use a dictionary specialized for counts.'],
      ['events = "abaac"', 'Name each service by a character.'],
      ['counts = Counter()', 'Start with an empty map.'],
      ['for i, name in enumerate(events):', 'Keep each index and the incoming service.'],
      ['    counts[name] += 1', 'Increment the incoming count.'],
      ['    if i >= 3:', 'Start evicting once a fourth item arrives.'],
      ['        counts[events[i-3]] -= 1', 'Subtract the departed item.'],
      ['    print(len(+counts))', 'Count the keys with positive values in a filtered copy.'],
    ],
    alternate: 'from collections import Counter\nprint(Counter("tulip").most_common(2))',
    mistake: 'Zero counts remain present in a Counter.',
    correction: 'Filter out zeros with unary + or explicitly delete each key when its count reaches zero.',
    interview: 'What is the cost of copying all k entries for each window? Can you avoid it?',
    exercise: 'Delete keys at zero and print only full windows of width three.',
    quiz: ['At index 5, which index leaves a width-three window?', '2', '3', '5'],
  },
  {
    level: 4, title: 'Breadth-First Routes', topic: 'Graphs',
    description: 'Breadth-first search uses a first-in, first-out queue. Processing by distance makes the first discovery of a node a shortest route in an unweighted graph.',
    use: 'Find the fewest stops between bus stations when each direct ride counts as one leg.',
    lines: [
      ['from collections import deque', 'Import a queue with efficient end operations.'],
      ['roads = {"A": ["B", "C"], "B": ["C"], "C": []}', 'Map each stop to its outgoing neighbors.'],
      ['queue, dist = deque(["A"]), {"A": 0}', 'Seed the starting stop at distance zero.'],
      ['while queue:', 'Continue while there are stops to expand.'],
      ['    node = queue.popleft()', 'Take the oldest discovery.'],
      ['    for nxt in roads[node]:', 'Inspect each outgoing edge.'],
      ['        if nxt not in dist:', 'Skip previously discovered nodes.'],
      ['            dist[nxt] = dist[node] + 1', 'Record the new distance immediately.'],
      ['            queue.append(nxt)', 'Schedule the next expansion.'],
      ['print(dist)', 'Display all reachable distances.'],
    ],
    alternate: 'from collections import deque\nline = deque(["A", "B"])\nline.append("C")\nprint(line.popleft())',
    mistake: 'Marking nodes only on removal permits duplicate enqueues.',
    correction: 'Set the distance when adding a node to the queue.',
    interview: 'Why can a weighted road network require a priority queue instead?',
    exercise: 'Create a cycle and a disconnected stop. Return the path to C using a parent map.',
    quiz: ['Which operation takes the oldest queued node here?', 'popleft()', 'pop()', 'append()'],
  },
  {
    level: 5, title: 'Fenwick Prefix Queries', topic: 'Data structures',
    description: 'A Fenwick tree stores partial sums in a one-based array. The lowest set bit gives the width of the interval ending at each index. Clearing that bit walks to the next disjoint interval.',
    use: 'Answer prefix sales queries repeatedly while daily totals change.',
    lines: [
      ['tree = [0, 2, 5, 4, 10, 6]', 'Use precomputed blocks for daily values 2, 3, 4, 1 and 6.'],
      ['i, total = 5, 0', 'Begin at the requested prefix length.'],
      ['while i:', 'Stop once all blocks are consumed.'],
      ['    total += tree[i]', 'Include the block ending here.'],
      ['    i -= i & -i', 'Remove its width from the unprocessed prefix.'],
      ['print(total)', 'Inspect the prefix sum.'],
    ],
    alternate: 'for i in range(1, 9):\n    print(i, i & -i)',
    mistake: 'Using a zero-based initial index for updates can make a loop stall at zero.',
    correction: 'Convert array positions to one-based indices before adding or subtracting low bits.',
    interview: 'Why does a prefix query need at most one step per bit in the index?',
    exercise: 'Implement updates by adding the lowest bit while inside the tree, then compare all prefix sums to a direct scan.',
    quiz: ['What is the block width at index 6 (110 in binary)?', '2', '4', '6'],
  },
  {
    level: 6, title: 'Validate a JSON Boundary', topic: 'Testing',
    description: 'Validate incoming data at a boundary. Parse the document separately from checking its business rules so errors remain actionable.',
    use: 'Protect a stock-import service from malformed quantity fields before updating inventory.',
    lines: [
      ['import json', 'Use the standard JSON parser.'],
      ['def quantity(body):', 'Define a small, directly testable boundary.'],
      ['    count = json.loads(body)["quantity"]', 'Read a required field from a parsed JSON object.'],
      ['    if type(count) is not int or count < 0:', 'Reject booleans, fractions and negative numbers.'],
      ['        raise ValueError("Invalid quantity")', 'Stop before storing invalid data.'],
      ['    return count', 'Return the validated integer.'],
      ['print(quantity(\'{"quantity": 0}\'))', 'Exercise the lower bound.'],
    ],
    alternate: 'import json\ntry:\n    json.loads("{")\nexcept json.JSONDecodeError:\n    print("Malformed JSON")',
    mistake: 'isinstance(True, int) succeeds because bool is a subclass of int.',
    correction: 'Use an exact integer type check when booleans are invalid.',
    interview: 'How would you distinguish a missing field, malformed JSON and an out-of-stock item at an API boundary?',
    exercise: 'Write tests for null, a missing field, a negative integer, a boolean and a valid zero.',
    quiz: ['Which value meets the quantity contract?', '0', 'true', '"2"'],
  },
]

const javascript: CourseUnit[] = [
  {
    level: 1, title: 'Naming Values with let and const', topic: 'Fundamentals',
    description: 'Use const when a name should keep the same binding. Use let when you plan to assign a new value. JavaScript numbers support whole and fractional quantities.',
    use: 'On a ticket page, keep the venue fixed and update the number of seats after each booking.',
    te: 'సినిమా హాలు పేరు స్థిరం కాబట్టి const వాడండి. మిగిలిన సీట్ల సంఖ్య మారుతుంది కాబట్టి let వాడండి.',
    hi: 'सिनेमा हॉल के नाम के लिए const रखें। खाली सीटों की संख्या बदलती है इसलिए let का उपयोग करें।',
    lines: [
      ['const venue = "Moon Hall";', 'Bind a fixed name to a string.'],
      ['let seats = 20;', 'Create a numeric binding that can change.'],
      ['seats -= 3;', 'Subtract the booked seats and store the new value.'],
      ['console.log(venue, seats);', 'Display both values in order.'],
    ],
    alternate: 'const rate = 2.5;\nlet cost = rate * 3;\nconsole.log(cost);',
    mistake: 'Reassigning a const binding throws an error.',
    correction: 'Use let if a name has to be reassigned. Objects held by const can still have mutable properties.',
    interview: 'Does const make a shopping cart array immutable? How could you prevent shallow changes?',
    exercise: 'Cancel one booking, increment seats and print the revised count.',
    quiz: ['Which declaration supports later reassignment?', 'let seats = 20;', 'const seats = 20;', 'constant seats = 20;'],
  },
  {
    level: 1, title: 'Convert Text and Check Conditions', topic: 'Conditions',
    description: 'Text from input needs a deliberate conversion before numeric comparisons. The === operator compares without converting either operand.',
    use: 'An order form can detect whether a requested number of boxes matches the available stock. Use the input panel to supply a number.',
    te: 'ఆర్డర్ ఫారంలో వచ్చిన సంఖ్య text రూపంలో ఉంటుంది. Number() తో మార్చి స్టాక్‌తో పోల్చండి.',
    hi: 'ऑर्डर फ़ॉर्म में अंक टेक्स्ट के रूप में मिलते हैं। स्टॉक से तुलना करने के लिए Number() लगाएँ।',
    lines: [
      ['const raw = readline();', 'Read one input line with the learning runner’s helper. Try 10.'],
      ['const boxes = Number(raw);', 'Convert the text to a number.'],
      ['if (boxes === 10) {', 'Check for an exact numeric match.'],
      ['  console.log("Exact fit");', 'Report a match.'],
      ['} else {', 'Handle other values.'],
      ['  console.log("Check quantity");', 'Prompt a review.'],
      ['}', 'End the conditional.'],
    ],
    alternate: 'const price = Number("12");\nconsole.log(price === 12);',
    mistake: 'Adding "2" and 3 with + concatenates text.',
    correction: 'Convert the text first. Validate blank strings before calling Number because empty text becomes zero.',
    interview: 'What input cases produce NaN? How can you detect a finite number?',
    exercise: 'Reject empty input and decimal quantities before checking for a match.',
    quiz: ['Which expression is true?', 'Number("10") === 10', '"10" === 10', 'Number("abc") === NaN'],
  },
  {
    level: 1, title: 'Drawing Patterns with Loops', topic: 'Loops',
    description: 'A for loop runs an initialization once, tests a condition before each pass and applies an update after the body. String.repeat creates a repeated pattern.',
    use: 'Show demand as a small horizontal chart without a graphics library.',
    te: 'రద్దీ పెరిగినంతగా గుర్తుల సంఖ్య పెంచండి. ప్రతి వరుస పూర్తి కాగానే row విలువను పెంచండి.',
    hi: 'भीड़ बढ़ने पर चिह्नों की संख्या बढ़ाएँ। हर पंक्ति के बाद row का मान बढ़ाएँ।',
    lines: [
      ['for (let row = 1; row <= 4; row++) {', 'Start with one mark and include the fourth row.'],
      ['  console.log("#".repeat(row));', 'Build and print this row.'],
      ['}', 'Advance the counter and test again.'],
    ],
    alternate: 'for (let i = 3; i > 0; i--) console.log("=".repeat(i));',
    mistake: 'Increasing a positive counter while testing i > 0 may never reach the end.',
    correction: 'Make the update move toward a value that fails the loop test.',
    interview: 'Why can a single loop printing growing rows involve quadratic work?',
    exercise: 'Move the height to a constant. Test zero, one and five rows.',
    quiz: ['Which condition includes row four and stops before row five?', 'row <= 4', 'row < 4', 'row >= 4'],
  },
  {
    level: 2, title: 'Array Methods and Callbacks', topic: 'Arrays',
    description: 'Pass a function to filter to decide which items survive. Use map to transform each survivor into a new item. Both methods return new arrays.',
    use: 'Display the names of books currently available to borrow.',
    te: 'లైబ్రరీలో అందుబాటులో ఉన్న పుస్తకాలను filter తో ఎంచుకోండి. map తో వాటి పేర్లను తీసుకోండి.',
    hi: 'पुस्तकालय की उपलब्ध किताबें filter से चुनें। उनके नाम map की मदद से निकालें।',
    lines: [
      ['const books = [{name: "Sun", free: true}, {name: "Sky", free: false}];', 'Store each book as an object.'],
      ['const available = books.filter(book => book.free);', 'Keep each item whose free property is true.'],
      ['const names = available.map(book => book.name);', 'Read the name field of every survivor.'],
      ['console.log(names.join(", "));', 'Join the strings for display.'],
    ],
    alternate: 'const prices = [3, 4, 5];\nconsole.log(prices.map(p => p * 2).join(" "));',
    mistake: 'An arrow callback with braces and no return produces undefined.',
    correction: 'Use an expression body or an explicit return statement in a block.',
    interview: 'Does filtering an array copy each nested object? Explain the consequences of changing book.name.',
    exercise: 'Include a third book and sort the available names alphabetically.',
    quiz: ['Which method chooses items by a predicate?', 'filter', 'map', 'join'],
  },
  {
    level: 2, title: 'Sort Numbers without Side Effects', topic: 'Sorting',
    description: 'JavaScript’s default array sort compares string representations. A comparator that subtracts b from a orders finite numbers ascending. Its sign tells sort which number goes first.',
    use: 'Show increasing race times while preserving the original registration order.',
    te: 'పరుగు పందెం సమయాలను సంఖ్యల క్రమంలో చూపడానికి comparator వాడండి. అసలు జాబితాను కాపీ చేయండి.',
    hi: 'दौड़ के समय को संख्यात्मक क्रम में रखने के लिए comparator और सूची की कॉपी का प्रयोग करें।',
    lines: [
      ['const times = [12, 3, 18];', 'Store times in registration order.'],
      ['const ranked = [...times].sort((a, b) => a - b);', 'Copy the list, then sort that copy numerically.'],
      ['console.log(ranked.join(", "));', 'Display ranked times.'],
      ['console.log(times.join(", "));', 'Compare the initial order.'],
    ],
    alternate: 'const names = ["Uma", "Asha"];\nconsole.log([...names].sort().join(" "));',
    mistake: 'sort() mutates the receiver and can put 12 before 3 by comparing text.',
    correction: 'Use a copy and a numeric comparator to preserve the original order.',
    interview: 'What should the comparator return for two equal race times?',
    exercise: 'Sort descending and find the first time below ten seconds using find.',
    quiz: ['What does a negative comparator result mean?', 'a should come first', 'b should come first', 'The values are equal'],
  },
  {
    level: 3, title: 'Nested Tags and Stacks', topic: 'Stacks',
    description: 'A stack removes the most recent addition first. Recursive calls use that same order when a nested task finishes before its caller.',
    use: 'Restore the previous formatting context as a document renderer exits a nested tag.',
    lines: [
      ['const stack = [];', 'Create a stack using an array.'],
      ['stack.push("article");', 'Enter an outer element.'],
      ['stack.push("title");', 'Enter its child.'],
      ['while (stack.length) {', 'Continue while a context remains.'],
      ['  console.log(stack.pop());', 'Exit and print the innermost context.'],
      ['}', 'Recheck the number of elements.'],
    ],
    alternate: 'const actions = ["A", "B"];\nconst undone = actions.pop();\nconsole.log(undone, actions.length);',
    mistake: 'shift() removes the earliest element and reverses the required nesting behavior.',
    correction: 'Pair push with pop at the same end of the array.',
    interview: 'How would you detect mismatched closing tags or unclosed opening tags?',
    exercise: 'Extend this idea to check a string containing parentheses and square brackets.',
    quiz: ['Which ordering describes a stack?', 'Last in, first out', 'First in, first out', 'Smallest first'],
  },
  {
    level: 4, title: 'Dynamic Programming on Stairs', topic: 'Dynamic programming',
    description: 'If a move covers one or two stairs, every route ends with exactly one of these moves. Sum the counts for the two preceding positions to count all routes once.',
    use: 'Count ways to cover a strip using tiles of length one and two.',
    lines: [
      ['const n = 6;', 'Select a target height.'],
      ['const ways = [1, 1];', 'Allow one empty path and one route up a single step.'],
      ['for (let i = 2; i <= n; i++) {', 'Compute each answer after its dependencies.'],
      ['  ways[i] = ways[i - 1] + ways[i - 2];', 'Combine the disjoint last moves.'],
      ['}', 'Move to the next position.'],
      ['console.log(ways[n]);', 'Read the final table entry.'],
    ],
    alternate: 'let a = 1, b = 1;\nfor (let i = 2; i <= 6; i++) [a,b] = [b,a+b];\nconsole.log(b);',
    mistake: 'Setting ways[0] to zero loses the direct two-step route.',
    correction: 'Give the empty path count one so a move starting at the bottom contributes exactly once.',
    interview: 'What memory can you remove if only the final count is needed?',
    exercise: 'Allow three-step moves as well. Compare your answers against explicit route lists up to four stairs.',
    quiz: ['Which smaller subproblems determine ways[5] here?', 'ways[4] and ways[3]', 'ways[2] and ways[1]', 'ways[4] alone'],
  },
  {
    level: 5, title: 'Set Bits and Feature Flags', topic: 'Bit manipulation',
    description: 'Represent independent flags with distinct powers of two. Bitwise OR combines flags, AND tests overlap and AND with a complemented mask clears selected bits.',
    use: 'Pack several display options into a single integer for a compact preferences file.',
    lines: [
      ['const GRID = 1 << 0, LABELS = 1 << 1;', 'Reserve distinct bit positions.'],
      ['let flags = GRID | LABELS;', 'Combine both options.'],
      ['flags &= ~GRID;', 'Clear only the grid bit.'],
      ['console.log((flags & LABELS) !== 0);', 'Test for the remaining option.'],
    ],
    alternate: 'const options = 13;\nconsole.log((options & (options - 1)).toString(2));',
    mistake: 'Number bitwise operators coerce values to 32-bit integers.',
    correction: 'Use BigInt operands consistently for masks wider than 32 bits.',
    interview: 'How does x & (x - 1) change a positive integer’s binary representation?',
    exercise: 'Add a third flag and implement toggle using XOR. Show the result of toggling twice.',
    quiz: ['Which operator combines two masks while preserving every set bit?', '|', '&', '&&'],
  },
  {
    level: 6, title: 'Handle Untrusted API Responses', topic: 'Error handling',
    description: 'Treat parsed JSON as untrusted until you check its shape. Use errors to separate invalid data from valid empty results.',
    use: 'Keep a dashboard usable when a response contains malformed rows or a partial payload.',
    lines: [
      ['function readRows(body) {', 'Create a pure parser that is easy to test.'],
      ['  const rows = JSON.parse(body);', 'Parse the response text or raise a syntax error.'],
      ['  if (!Array.isArray(rows)) throw new TypeError("Expected a list");', 'Guard against the wrong container.'],
      ['  return rows.length;', 'Report the count only for arrays.'],
      ['}', 'Close the function.'],
      ['console.log(readRows("[]"));', 'Exercise a valid empty result.'],
    ],
    alternate: 'try {\n  JSON.parse("{");\n} catch (error) {\n  console.log(error.name);\n}',
    mistake: 'A catch block returning zero for every error hides data outages.',
    correction: 'Report a separate failure state. Check row fields before showing or storing values.',
    interview: 'Which response failures justify retrying a request? When could retrying create duplicate work?',
    exercise: 'Test malformed text, an object, null and a list with invalid row fields. Give each case an actionable message.',
    quiz: ['Which parsed value passes the container check?', '[]', '{}', 'null'],
  },
]

function course(language: string, units: CourseUnit[]): Lesson[] {
  return units.map(unit => ({
    ...unit,
    language,
    id: language.toLowerCase().replaceAll('+', 'p').replaceAll('#', 'sharp').replaceAll(/[^a-z0-9]+/g, '-') + '-' + unit.title.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-'),
    code: unit.lines.map(([source]) => source).join('\n'),
  }))
}

export const lessons: Lesson[] = [
  ...course('Python', python),
  ...course('JavaScript', javascript),
  ...[...primers, ...webTracks, ...dataTracks, ...managedTracks, ...nativeTracks, ...scriptingTracks]
    .flatMap(({ language, ...unit }) => course(language, [unit])),
]
