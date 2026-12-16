export type Topic = {
  id: string
  title: string
  group: string
  description: string
  time: string
  space: string
  code: string
  mistake: string
  extension: string
  interview: string
}

function topic(title: string, group: string, description: string, time: string, space: string,
               code: string, mistake: string, extension: string, interview: string): Topic {
  return {
    id: title.toLowerCase().replaceAll(' ', '-'), title, group, description,
    time, space, code, mistake, extension, interview
  }
}

const foundations = 'Foundations'
const linear = 'Linear structures'
const trees = 'Trees & graphs'
const strategies = 'Problem solving'
const maths = 'Mathematics'

// Each program emits immutable snapshots through mark(), then prints a scalar result.
export const topics: Topic[] = [
  topic('Arrays', foundations,
    'An array keeps a sequence of values at numbered positions. Scan the scores once and remember the index of the largest score seen so far.',
    'O(n)', 'O(1)', `const scores = [4, 7, 2, 9, 3];
let best = 0;
for (let i = 0; i < scores.length; i++) {
  if (scores[i] > scores[best]) best = i;
  mark("Read index " + i + " · best at " + best, scores, [i, best]);
}
print(scores[best]);`,
    'Starting the best value at zero fails when every score is negative. Start at the first valid element and handle empty input explicitly.',
    'Track the runner-up distinct score in the same pass.',
    'How would you maintain the top k scores from an unbounded stream?'),
  topic('Strings', foundations,
    'A string represents an ordered sequence of text. Count vowel occurrences by visiting each code point and folding its case.',
    'O(n)', 'O(n) for the character array', `const letters = Array.from("Idea");
let count = 0;
for (const [i, ch] of letters.entries()) {
  if ("aeiou".includes(ch.toLowerCase())) count++;
  mark(ch + " · " + count + " vowels", letters, [i]);
}
print(count);`,
    'JavaScript indexing counts UTF-16 units. Array.from handles code points, but some visible characters contain several code points.',
    'Report the first vowel that appears only once.',
    'How would you count visible characters in a multilingual chat log with combining marks?'),
  topic('Hashing', foundations,
    'A hash map translates a key into a storage location. Count votes by updating one entry for each arriving ballot.',
    'O(n) expected', 'O(k) distinct keys', `const votes = ["A", "B", "A", "C", "B", "A"];
const counts = new Map();
for (const v of votes) {
  counts.set(v, (counts.get(v) ?? 0) + 1);
  const keys = [...counts.keys()];
  mark("Vote for " + v, keys.map(k => k + ": " + counts.get(k)), [keys.indexOf(v)]);
}
print(counts.get("A"));`,
    'Incrementing a missing count produces NaN. Supply a default count before adding.',
    'Find all pairs with the same frequency.',
    'How could a small-memory frequency estimate replace an exact map for billions of keys?'),
  topic('Sorting', foundations,
    'Insertion sort grows a sorted prefix. Each new card moves left until it follows a card of equal or smaller value.',
    'O(n²) worst, O(n) sorted', 'O(1)', `const cards = [6, 2, 5, 1, 3];
for (let i = 1; i < cards.length; i++) {
  let j = i;
  while (j > 0 && cards[j - 1] > cards[j]) {
    [cards[j - 1], cards[j]] = [cards[j], cards[j - 1]];
    j--;
    mark("Move card left", cards, [j, j + 1]);
  }
  mark("Sorted through index " + i, cards, [i]);
}
print(cards[2]);`,
    'Swapping equal keys changes their relative order and loses stability.',
    'Count the swaps made by insertion sort on a reverse-sorted deck.',
    'How would you sort a file several times larger than memory while preserving ties?'),
  topic('Searching', foundations,
    'A linear search checks items one at a time. Stop at the first matching ID, even when the sequence has duplicates.',
    'O(n) worst', 'O(1)', `const ids = [8, 1, 6, 4, 6];
let found = -1;
for (let i = 0; i < ids.length; i++) {
  mark("Compare with 6", ids, [i]);
  if (ids[i] === 6) {
    found = i;
    break;
  }
}
print(found);`,
    'The first valid index is zero. Check found !== -1 instead of testing truthiness.',
    'Return the last match without reversing or copying the list.',
    'For frequent queries on changing data, when would building a secondary index pay off?'),
  topic('Binary search', foundations,
    'On sorted values, a comparison can discard half of the remaining interval. Find the first value at least as large as the target.',
    'O(log n)', 'O(1)', `const a = [2, 4, 4, 5, 8, 9, 11];
let lo = 0, hi = a.length;
while (lo < hi) {
  const mid = lo + Math.floor((hi - lo) / 2);
  mark("Find 4 in [" + lo + ", " + hi + ")", a, [mid]);
  if (a[mid] < 4) lo = mid + 1;
  else hi = mid;
}
print(lo);`,
    'The upper bound here is exclusive. Mixing inclusive and exclusive rules can skip a candidate or cause an infinite loop.',
    'Find the number of target occurrences using two boundary searches.',
    'How could you find a minimum feasible capacity using a monotone predicate?'),
  topic('Two pointers', strategies,
    'Move inward from both ends of a sorted list. A sum below the target eliminates the left endpoint, and a larger sum eliminates the right.',
    'O(n)', 'O(1)', `const a = [1, 3, 4, 6, 10];
let i = 0, j = a.length - 1;
while (i < j) {
  const sum = a[i] + a[j];
  mark("Target 9 · sum " + sum, a, [i, j]);
  if (sum === 9) break;
  if (sum < 9) i++;
  else j--;
}
print(i < j ? i : -1);`,
    'Always establish the ordering invariant before discarding an endpoint.',
    'Count distinct value pairs even when adjacent items repeat.',
    'How would you find the closest triple sum in quadratic time?'),
  topic('Sliding window', strategies,
    'Reuse the previous window sum. Add the newest reading and remove the expired reading to find the largest sum of three neighbors.',
    'O(n)', 'O(1)', `const a = [1, 6, 2, 7, 3, 1];
let sum = 0, best = -Infinity;
for (let i = 0; i < a.length; i++) {
  sum += a[i];
  if (i >= 3) sum -= a[i - 3];
  if (i < 2) continue;
  best = Math.max(best, sum);
  mark("Sum " + sum + " · best " + best, a, [i - 2, i - 1, i]);
}
print(best);`,
    'Only compare full windows. A short prefix may otherwise win when later values are negative.',
    'Find the longest substring containing at most two distinct letters.',
    'For a variable sum threshold with negative numbers, why can a monotone deque help?'),
  topic('Prefix sums', strategies,
    'Save cumulative totals at each boundary. Subtract two totals to query any half-open interval in constant time.',
    'O(n) build, O(1) query', 'O(n)', `const p = [0];
for (const value of [3, 1, 7, 4]) {
  p.push(p[p.length - 1] + value);
  mark("Add " + value, p, [p.length - 1]);
}
mark("Query indices 1 through 3", p, [1, 4]);
print(p[4] - p[1]);`,
    'Include an initial zero at the left boundary to support ranges starting at index zero.',
    'Count subarrays summing to zero using a map of prefix frequencies.',
    'How would four prefix totals answer a rectangle sum in a grid?'),
  topic('Difference arrays', strategies,
    'Capture each range increment by marking where it begins and where it ends. A prefix scan reconstructs all values after the updates.',
    'O(n + q) for q updates', 'O(n)', `const diff = Array(6).fill(0);
for (const [l, r, amount] of [[0, 3, 2], [1, 5, 4]]) {
  diff[l] += amount;
  diff[r] -= amount;
  mark("Add " + amount + " on [" + l + ", " + r + ")", diff, [l, r]);
}
for (let i = 1; i < 5; i++) {
  diff[i] += diff[i - 1];
  mark("Restore position " + i, diff, [i]);
}
print(diff[3]);`,
    'Reserve a sentinel after the final index so that an update ending at n can be closed.',
    'Find the busiest minute given a list of start and end times.',
    'Which structure supports online range increments and point queries?'),
  topic('Linked lists', linear,
    'Each node stores its successor. Reverse the arrows one at a time while retaining the unprocessed suffix.',
    'O(n)', 'O(1) extra', `let node = {v: 4, next: {v: 7, next: {v: 3, next: null}}};
let prev = null;
while (node) {
  const next = node.next;
  node.next = prev;
  prev = node;
  node = next;
  const view = [];
  for (let p = prev; p; p = p.next) view.push(p.v);
  mark("Reversed prefix · head first", view, [0]);
}
print(prev.v);`,
    'Save the next pointer before rewiring the link or the remaining nodes become unreachable.',
    'Find the middle node using two pointers with different speeds.',
    'How could you find the start of a cycle without extra storage?'),
  topic('Stacks', linear,
    'A stack removes the most recently added item first. Track unfinished groups by pushing opening parentheses and popping their partners.',
    'O(n)', 'O(n)', `const stack = [];
let peak = 0;
for (const ch of "(()(()))") {
  if (ch === "(") stack.push(ch);
  else stack.pop();
  peak = Math.max(peak, stack.length);
  mark("Read " + ch + " · depth " + stack.length, stack, [stack.length - 1]);
}
print(peak);`,
    'This example assumes balanced input. A validator must reject unmatched closing and leftover opening symbols.',
    'Check balanced groups across three types of brackets.',
    'Use a monotone stack to compute the largest rectangle under a histogram.'),
  topic('Queues', linear,
    'A queue serves the oldest pending item first. A moving head index avoids shifting the remaining entries after every removal.',
    'O(1) per removal', 'O(n) backing array', `const q = [14, 9, 7, 3];
let head = 0;
while (q.length - head > 1) {
  const served = q[head++];
  mark("Served " + served + " · waiting", q.slice(head), [0]);
}
print(q[head]);`,
    'Keeping the consumed prefix forever wastes memory. Recycle it using a circular buffer.',
    'Design a queue with a fixed capacity of five people.',
    'How can two stacks implement amortized constant-time queue operations?'),
  topic('Deques', linear,
    'A double-ended queue accepts actions at either end. Represent its endpoints with integer keys to promote urgent arrivals to the front.',
    'O(1) expected per operation', 'O(n)', `const d = new Map();
let front = 0, rear = 0;
for (const [job, urgent] of [[3, false], [5, true], [7, false], [2, true]]) {
  d.set(urgent ? --front : rear++, job);
  const view = Array.from({length: rear - front}, (_, i) => d.get(front + i));
  mark(urgent ? "Push front" : "Push back", view, [urgent ? 0 : view.length - 1]);
}
print(d.get(front));`,
    'Keep rear just past the last item consistently, including when the deque becomes empty.',
    'Implement pop from each end and test an empty deque.',
    'How can a deque maintain sliding maxima in linear time?'),
  topic('Recursion', strategies,
    'A recursive call solves a smaller instance. Factorial waits on the result below it, then multiplies on the way back.',
    'O(n) arithmetic operations', 'O(n) call stack', `const path = [];
function factorial(n) {
  path.push(n);
  mark("Call factorial(" + n + ")", path, [path.length - 1]);
  const value = n <= 1 ? 1 : n * factorial(n - 1);
  mark("Return " + value, path, [path.length - 1]);
  path.pop();
  return value;
}
print(factorial(4));`,
    'The input must move toward a base case. Large depths can exceed the runtime stack.',
    'Use recursion to sum the digits of a positive integer.',
    'Convert recursive tree traversal into an explicit stack machine.'),
  topic('Backtracking', strategies,
    'Extend a partial choice and undo it after exploring each branch. Enumerate binary strings of length three without consecutive ones.',
    'O(2ⁿ) upper bound', 'O(n) depth', `const path = [];
function count() {
  if (path.length === 3) return 1;
  let total = 0;
  for (const bit of [0, 1]) {
    if (bit && path.at(-1)) continue;
    path.push(bit);
    mark("Choose " + bit, path, [path.length - 1]);
    total += count();
    path.pop();
    mark("Undo choice", path, []);
  }
  return total;
}
print(count());`,
    'Undo each choice after exploring the branch so that siblings start in the correct state.',
    'List combinations with exactly two selected positions.',
    'How could memoizing the last bit and remaining length avoid repeat work?'),
  topic('Trees', trees,
    'A rooted tree has a unique parent for each non-root node. Compute height by taking one plus the height of the taller child.',
    'O(n)', 'O(h) stack', `const a = [8, 3, 6, 1, 5, null, 9];
function height(i) {
  if (a[i] == null) return 0;
  const h = 1 + Math.max(height(2 * i + 1), height(2 * i + 2));
  mark("Height at " + a[i] + " = " + h, a, [i]);
  return h;
}
print(height(0));`,
    'Specify whether height counts nodes or edges. This implementation counts nodes.',
    'Count leaves in one postorder traversal.',
    'How can the same traversal find the longest path between any two nodes?'),
  topic('Binary search trees', trees,
    'Smaller keys belong in the left subtree and larger keys in the right. Choose a branch by comparing the query against the current root.',
    'O(h), O(n) worst', 'O(1) extra', `const a = [8, 4, 12, 3, 6, 10, 14];
const key = 10;
let i = 0;
while (a[i] != null) {
  mark("Compare " + key + " with " + a[i], a, [i]);
  if (key === a[i]) break;
  i = key < a[i] ? 2 * i + 1 : 2 * i + 2;
}
print(a[i] == null ? -1 : i);`,
    'Checking only immediate child ordering misses deeper violations. Propagate valid lower and upper bounds.',
    'Find the next larger key even if the query is absent.',
    'Which balancing strategy would you choose for a write-heavy index?'),
  topic('Heaps', trees,
    'In a min-heap a parent never exceeds a child. Insert at the end and swap upward until every parent-child comparison holds.',
    'O(log n) insert', 'O(1) extra per insert', `const heap = [3, 7, 6, 9, 8];
heap.push(2);
let i = heap.length - 1;
mark("Append 2", heap, [i]);
while (i > 0) {
  const p = Math.floor((i - 1) / 2);
  if (heap[p] <= heap[i]) break;
  [heap[p], heap[i]] = [heap[i], heap[p]];
  mark("Bubble up", heap, [p, i]);
  i = p;
}
print(heap[0]);`,
    'Heap order guarantees a minimum at the root but gives no ordering between siblings.',
    'Remove the minimum and restore order by sifting downward.',
    'Why can bottom-up heap construction run in linear time?'),
  topic('Priority queues', trees,
    'A priority queue selects a job by urgency. This small implementation keeps unsorted entries and scans when a job is requested. Lower keys win.',
    'O(1) append amortized, O(n) remove', 'O(n)', `const jobs = [5, 9, 2, 7];
function serve() {
  let best = 0;
  for (let i = 1; i < jobs.length; i++) {
    if (jobs[i] < jobs[best]) best = i;
    mark("Best priority " + jobs[best], jobs, [best]);
  }
  return jobs.splice(best, 1)[0];
}
serve();
print(serve());`,
    'Set a tie-breaking policy. Scanning from the beginning with strict comparisons keeps earlier arrivals first.',
    'Replace the scan with a min-heap and compare operation costs.',
    'How would you support updating an existing priority in logarithmic time?'),
  topic('Tries', trees,
    'A trie shares prefixes between words. Traverse character edges and keep a count of how many words pass through each prefix.',
    'O(total characters) build, O(m) query', 'O(total characters)', `const root = {count: 0, next: new Map()};
for (const word of ["can", "car", "cat", "cup"]) {
  let node = root;
  for (const ch of word) {
    if (!node.next.has(ch)) node.next.set(ch, {count: 0, next: new Map()});
    node = node.next.get(ch);
    node.count++;
  }
}
let node = root;
for (const ch of "ca") {
  const keys = [...node.next.keys()];
  mark("Choose " + ch, keys, [keys.indexOf(ch)]);
  node = node.next.get(ch);
}
print(node.count);`,
    'Check for missing edges on arbitrary queries. Use an end-of-word marker for exact matches.',
    'Add an exact lookup method and distinguish a word from a prefix.',
    'How can compressed edges reduce the cost of storing a large dictionary?'),
  topic('Graphs', trees,
    'A graph connects vertices through edges. Build an undirected adjacency list, then inspect the number of neighbors at each vertex.',
    'O(V + E)', 'O(V + E)', `const graph = Array.from({length: 4}, () => []);
for (const [a, b] of [[0, 1], [0, 3], [1, 2], [1, 3]]) {
  graph[a].push(b);
  graph[b].push(a);
  mark("Connect " + a + " and " + b + " · degrees", graph.map(n => n.length), [a, b]);
}
print(graph[1].length);`,
    'Use a different array for each vertex. Filling with one shared array aliases every neighbor list.',
    'Verify that total degree equals twice the undirected edge count.',
    'When would a dense adjacency matrix outperform an adjacency list?'),
  topic('Breadth-first search', trees,
    'Breadth-first search (BFS) visits a graph in distance layers. Assign a vertex its shortest unweighted distance when adding it to the queue.',
    'O(V + E)', 'O(V)', `const g = [[1, 2], [3], [3, 4], [5], [], []];
const d = [0, -1, -1, -1, -1, -1];
const queue = [0];
for (let i = 0; i < queue.length; i++) {
  const v = queue[i];
  for (const u of g[v]) {
    if (d[u] !== -1) continue;
    d[u] = d[v] + 1;
    queue.push(u);
    mark("Discover " + u + " from " + v, d, [v, u]);
  }
}
print(d[5]);`,
    'Mark vertices when enqueuing so several parents cannot add the same vertex repeatedly.',
    'Store predecessor pointers to recover the shortest route.',
    'How can a single traversal find the nearest exit for every cell of a grid?'),
  topic('Depth-first search', trees,
    'Depth-first search (DFS) follows an unexplored branch before returning to alternatives. A visited set allows safe traversal of cycles.',
    'O(V + E)', 'O(V)', `const g = [[1, 2], [3], [], [0], [1]];
const seen = new Set();
function visit(v) {
  if (seen.has(v)) return;
  seen.add(v);
  mark("Enter " + v, [...seen], [seen.size - 1]);
  for (const u of g[v]) visit(u);
  mark("Return from " + v, [...seen], [[...seen].indexOf(v)]);
}
visit(0);
print(seen.size);`,
    'Starting from one vertex only explores its reachable component. Repeat for unseen vertices to cover the entire graph.',
    'Collect vertices in finishing order.',
    'How would you detect a directed cycle using the current recursion path?'),
  topic('Shortest paths', trees,
    'Dijkstra’s algorithm settles the nearest unfinished vertex, then relaxes each outgoing edge. It requires nonnegative edge costs.',
    'O(V² + E) with a linear minimum scan', 'O(V)', `const g = [[[1, 6], [2, 2]], [[3, 1]], [[1, 2], [3, 9]], []];
const d = [0, Infinity, Infinity, Infinity];
const done = new Set();
while (done.size < g.length) {
  let v = -1;
  for (let i = 0; i < g.length; i++) {
    if (!done.has(i) && (v < 0 || d[i] < d[v])) v = i;
  }
  done.add(v);
  for (const [u, cost] of g[v]) d[u] = Math.min(d[u], d[v] + cost);
  mark("Settle " + v, d.map(x => x === Infinity ? "∞" : x), [v]);
}
print(d[3]);`,
    'Negative edges invalidate the settled-distance guarantee. Choose a compatible algorithm for those graphs.',
    'Recover a shortest path by storing the predecessor of each improved distance.',
    'How would you detect a reachable negative-cost cycle?'),
  topic('Topological sort', trees,
    'To order dependent tasks in a directed acyclic graph, schedule vertices whose incoming edge count is zero. Removing their edges unlocks more tasks.',
    'O(V + E)', 'O(V)', `const edges = [[2], [2, 3], [4], [], []];
const indegree = Array(edges.length).fill(0);
for (const list of edges) for (const v of list) indegree[v]++;
const order = [];
for (let i = 0; i < edges.length; i++) if (!indegree[i]) order.push(i);
for (let i = 0; i < order.length; i++) {
  const u = order[i];
  for (const v of edges[u]) if (--indegree[v] === 0) order.push(v);
  mark("Finished " + u + " · incoming counts", indegree, [u]);
}
print(order.length);`,
    'A partial order with fewer entries than vertices signals a directed cycle.',
    'Choose the smallest available task ID when several tasks are ready.',
    'Find the critical path when each task has a duration and no resource constraints.'),
  topic('Greedy algorithms', strategies,
    'To select as many nonoverlapping appointments as possible, take the earliest finish among compatible choices. That leaves at least as much room as any competing first choice.',
    'O(n log n) including sorting', 'O(n) sorting budget', `const jobs = [[0, 4], [1, 2], [3, 5], [5, 8], [6, 7]];
jobs.sort((a, b) => a[1] - b[1]);
let end = -Infinity, count = 0;
for (const [i, [s, e]] of jobs.entries()) {
  const take = s >= end;
  if (take) { count++; end = e; }
  mark(take ? "Accept" : "Overlap", jobs.map(j => j.join("–")), [i]);
}
print(count);`,
    'The earliest-finish rule maximizes count. Different rewards per appointment change the objective.',
    'Find a counterexample to choosing the earliest starting appointment.',
    'How would you maximize total reward if every appointment had a different value?'),
  topic('Dynamic programming', strategies,
    'Dynamic programming (DP) reuses answers to overlapping subproblems. For one- or two-step moves, each route reaches a stair from one of its two predecessors.',
    'O(n) arithmetic operations', 'O(n)', `const ways = [1, 1];
for (let n = 2; n <= 6; n++) {
  ways[n] = ways[n - 1] + ways[n - 2];
  mark("Routes to stair " + n, ways, [n - 2, n - 1, n]);
}
print(ways[6]);`,
    'There is one empty route to stair zero. Missing that base case undercounts direct two-step moves.',
    'Compute the answer with two rolling values.',
    'Count routes with forbidden stairs and an arbitrary list of allowed jump sizes.'),
  topic('Disjoint sets', trees,
    'Union-find groups items by representative. Merge smaller components into larger ones and shorten parent paths during lookups.',
    'O(α(n)) amortized per operation', 'O(n)', `const p = [0, 1, 2, 3, 4];
const size = p.map(() => 1);
function find(v) {
  if (p[v] !== v) p[v] = find(p[v]);
  return p[v];
}
for (const [a, b] of [[0, 1], [2, 3], [1, 3]]) {
  let u = find(a), v = find(b);
  if (u === v) continue;
  if (size[u] < size[v]) [u, v] = [v, u];
  p[v] = u;
  size[u] += size[v];
  mark("Union " + a + " and " + b + " · parents", p, [u, v]);
}
print(size[find(3)]);`,
    'Merge roots, then update only the winning root’s size. Merging an already connected pair must do nothing.',
    'Determine which newly added edge first creates a cycle.',
    'How can union-find support a minimum spanning tree construction?'),
  topic('Segment trees', trees,
    'Store range totals in a binary tree. A query climbs from two boundaries, adding disjoint nodes that cover its interval.',
    'O(n) build, O(log n) query', 'O(n)', `const t = [0, 0, 0, 0, 3, 8, 2, 5];
for (let i = 3; i > 0; i--) {
  t[i] = t[i * 2] + t[i * 2 + 1];
  mark("Build node " + i, t, [i, 2 * i, 2 * i + 1]);
}
let l = 4 + 1, r = 4 + 4, sum = 0;
while (l < r) {
  if (l % 2) { mark("Add left", t, [l]); sum += t[l++]; }
  if (r % 2) { mark("Add right", t, [r - 1]); sum += t[--r]; }
  l >>= 1; r >>= 1;
}
print(sum);`,
    'Here the root is at index one and the right boundary is excluded. Confusing either convention changes the covered range.',
    'Implement a point update by recomputing the path to the root.',
    'How can deferred updates support range additions and range queries efficiently?'),
  topic('Fenwick trees', trees,
    'A Fenwick tree stores overlapping partial totals. The least significant set bit determines how far to move between the blocks of a prefix.',
    'O(log n) per add or prefix query', 'O(n)', `const t = Array(7).fill(0);
for (const [i, x] of [4, 1, 2, 6, 8, 3].entries()) {
  for (let j = i + 1; j < t.length; j += j & -j) t[j] += x;
  mark("Add " + x + " at " + (i + 1), t, [i + 1]);
}
let total = 0;
for (let i = 6; i > 0; i -= i & -i) {
  total += t[i];
  mark("Prefix block · total " + total, t, [i]);
}
print(total);`,
    'Updates must start at a positive index. At zero, the least significant set bit is zero and the update stalls.',
    'Calculate an arbitrary interval total with two prefix queries.',
    'How would coordinate compression and a Fenwick tree count inversions?'),
  topic('Bit manipulation', maths,
    'Subtracting one flips the lowest set bit and all trailing zeros. A bitwise AND with the original clears that set bit.',
    'O(k) for k set bits', 'O(1) for a 32-bit word', `let x = 45, count = 0;
while (x) {
  const bits = x.toString(2).padStart(6, "0").split("");
  mark("Clear the last 1", bits, [bits.lastIndexOf("1")]);
  x &= x - 1;
  count++;
}
print(count);`,
    'JavaScript number bitwise operations use 32-bit integers. Use BigInt consistently for larger bitsets.',
    'Test whether a positive integer is a power of two in one bitwise expression.',
    'How could you enumerate every submask of a given bitmask without duplicates?'),
  topic('Number theory', maths,
    'Euclid’s algorithm replaces a pair by the divisor and remainder. The common divisors are unchanged and the remainder strictly decreases.',
    'O(log min(a,b)) modulo operations for positive inputs', 'O(1)', `let a = 84, b = 30;
while (b) {
  const r = a % b;
  mark("Dividend, divisor, remainder", [a, b, r], [2]);
  [a, b] = [b, r];
}
print(a);`,
    'Handle zero before division and normalize signs for negative inputs.',
    'Compute the least common multiple while minimizing intermediate products.',
    'How would you find a multiplicative inverse using the extended Euclidean algorithm?'),
  topic('Combinatorics', maths,
    'A selection either contains the newest item or omits it. Pascal’s recurrence adds these two counts to form a binomial coefficient.',
    'O(nk)', 'O(k)', `const row = [1, 0, 0];
for (let n = 1; n <= 5; n++) {
  for (let k = Math.min(n, 2); k >= 1; k--) {
    row[k] += row[k - 1];
    mark("Choose " + k + " of " + n, row, [k]);
  }
}
print(row[2]);`,
    'Update from right to left. A forward pass reuses updated values from the current row.',
    'Count paths across a grid with only right and down moves.',
    'How would you answer many large binomial queries modulo a prime?')
]

export const tracePrelude = `function mark(label, values, active) {
  print(JSON.stringify({label, values, active}));
}
`
