import type { Problem, numbers, letters, generators } from './problems.ts'

type Level=Problem['difficulty']
type Options={parameter?:string,range?:[number,number],alphabet?:string,max?:number}
const asc=(a:number,b:number)=>a-b
const sum=(a:number[])=>a.reduce((x,y)=>x+y,0)
const product=(a:number[])=>a.reduce((x,y)=>x*y,1)
const spans=<T extends number[]|string>(a:T)=>{
  const result:T[]=[]
  for(let i=0;i<a.length;i++)for(let j=i+1;j<=a.length;j++)result.push(a.slice(i,j) as T)
  return result
}
const pairs=(a:number[],f:(x:number,y:number,i:number,j:number)=>number)=>{
  const scores:number[]=[]
  for(let j=1;j<a.length;j++)for(let i=0;i<j;i++)scores.push(f(a[i],a[j],i,j))
  return scores
}
const reverse=(s:string)=>[...s].reverse().join('')
const yes=(ok:boolean)=>ok?'YES':'NO'
const nonnegative:Options={range:[0,100]}
const k:Options={parameter:'window length'}
export function interviewPractice(nums:typeof numbers,text:typeof letters, register:typeof generators):Problem[]{
  const list:Problem[]=[]
  function build<T extends string|number[]>(make:(options:import('./problems.ts').Authoring<T> & Options)=>Problem){
    return (id:string,title:string,topic:string,difficulty:Level,description:string,output:string,
      sample:[T,string,number?],oracle:(a:T,k:number)=>number|string,
      hints:string[],python:string,javascript:string,time='O(n)',space='O(n)',options:Options={})=>{
      list.push(make({id,title,topic,difficulty,description,output:'Print '+output+'.',sample,oracle,
        hints,explanation:hints.join(' '),python,javascript,time,space,min:1,...options}))
    }
  }
  const A=build<number[]>(nums), S=build<string>(text)
  A('two-sum','Two Sum Indices','Hashing','Easy',
    'Find two distinct positions whose values sum to k. Use the earliest possible second position, then the earliest first position.',
    'two zero-based indices in increasing order or -1 if no pair exists',[[2,3,1,4,1],'0 2',3],
    (a,k)=>{for(let j=1;j<a.length;j++){const i=a.indexOf(k-a[j]);if(i>=0&&i<j)return i+' '+j}return -1},
    ['Imagine you have just read a 3 and need a total of 5. You only need to know where a 2 appeared.',
    'Keep the first index of each number in a lookup table. Check for the missing value before storing the current index.',
    'The first match wins because we move from left to right. Looking back also prevents reusing a position.'],
    `first = {}
for j, value in enumerate(a):
    need = k - value
    if need in first:
        print(first[need], j)
        break
    first.setdefault(value, j)
else:
    print(-1)`,
    `const first = new Map();
let answer = "-1";
for (let j = 0; j < n; j++) {
  const need = k - a[j];
  if (first.has(need)) {
    answer = first.get(need) + " " + j;
    break;
  }
  if (!first.has(a[j])) first.set(a[j], j);
}
print(answer);`,'O(n) expected','O(n)',{parameter:'target sum'})
  A('best-trade','Best Single Trade','Greedy','Easy',
    'Daily prices arrive in order. Buy once and sell on a later day, or skip trading. Find the best profit.',
    'the maximum profit',[[7,1,5,3,6,4],'5'],a=>Math.max(0,...pairs(a,(x,y)=>y-x)),
    ['Think of today as the selling day.','The cheapest earlier price gives the best purchase for today.','Save the largest gain seen, starting at zero so a falling market costs nothing.'],
    `low = a[0]
gain = 0
for price in a:
    gain = max(gain, price - low)
    low = min(low, price)
print(gain)`,`let low = a[0], gain = 0;
for (const price of a) {
  gain = Math.max(gain, price - low);
  low = Math.min(low, price);
}
print(gain);`,'O(n)','O(1)',nonnegative)
  A('trade-many','Trading Across Peaks','Greedy','Medium',
    'You can own one share at a time. Each day you may buy or sell at the listed price with no fees. Finish with no shares.',
    'the largest total profit',[[3,6,1,5],'7'],a=>{let cash=0,stock=-Infinity;for(const x of a)[cash,stock]=[Math.max(cash,stock+x),Math.max(stock,cash-x)];return cash},
    ['Look at one uphill stretch of prices.','The gain from bottom to top equals the sum of its daily increases.','Collect every positive change and skip the downhill steps.'],
    `profit = 0
for i in range(1, n):
    profit += max(0, a[i] - a[i-1])
print(profit)`,`let profit = 0;
for (let i=1; i<n; i++) profit += Math.max(0, a[i]-a[i-1]);
print(profit);`,'O(n)','O(1)',nonnegative)
  A('max-subarray','Maximum Subarray','Dynamic programming','Medium',
    'Choose a nonempty contiguous stretch with the largest sum, including when every reading is negative.',
    'the best sum',[[-2,1,-3,4,-1,2,1,-5,4],'6'],a=>Math.max(...spans(a).map(sum)),
    ['Ask what the best stretch ending exactly here looks like.','If the previous total is negative, start fresh. Otherwise extend it.','Track the best ending sum across the whole array. Starting with the first value handles all-negative arrays.'],
    `end = best = a[0]
for i in range(1,n):
    end = max(a[i], end + a[i])
    best = max(best, end)
print(best)`,`let end = a[0], best = end;
for (let i=1; i<n; i++) {
  end = Math.max(a[i], end+a[i]);
  best = Math.max(best, end);
}
print(best);`,'O(n)','O(1)')
  A('most-water','Widest Water Tank','Two pointers','Medium',
    'Choose two vertical walls at unit-spaced positions. The tank volume equals the distance between them times the shorter height.',
    'the largest volume, or 0 for a single wall',[[1,8,6,2,5,4,8,3,7],'49'],a=>Math.max(0,...pairs(a,(x,y,i,j)=>Math.min(x,y)*(j-i))),
    ['Start with the widest pair.','Moving only the taller wall cannot improve the shorter height and loses width.','Discard the shorter wall after scoring that pair. Repeat until the walls meet.'],
    `left, right, best = 0, n-1, 0
while left < right:
    best = max(best, (right-left) * min(a[left], a[right]))
    if a[left] < a[right]:
        left += 1
    else:
        right -= 1
print(best)`,`let left = 0, right = n-1, best = 0;
while (left < right) {
  best = Math.max(best, (right-left)*Math.min(a[left],a[right]));
  if (a[left] < a[right]) left++;
  else right--;
}
print(best);`,'O(n)','O(1)',nonnegative)
  A('except-self','Product Except Self','Prefix sums','Medium',
    'Replace each number by the product of all other entries. Use no division. A product with no factors is one.',
    'the products in order separated by spaces',[[1,2,3,4],'24 12 8 6'],a=>a.map((_,i)=>product(a.filter((_,j)=>j!==i))).join(' '),
    ['Split the other entries into the ones before you and those after you.','Write the product so far before multiplying by each entry.','Walk backwards multiplying each saved result by the suffix product. This also handles zeros.'],
    `out = [1] * n
left = right = 1
for i in range(n):
    out[i] = left
    left *= a[i]
for i in range(n-1, -1, -1):
    out[i] *= right
    right *= a[i]
print(*out)`,`const out = [];
let left = 1, right = 1;
for (const x of a) { out.push(left); left *= x; }
for (let i=n-1; i>=0; i--) { out[i] *= right; right *= a[i]; }
print(out.join(" "));`,'O(n)','O(n)',{range:[-5,5],max:18})
  A('max-product','Maximum Product Subarray','Dynamic programming','Medium',
    'Choose a nonempty consecutive block with maximum product.', 'the maximum product',[[-2,3,-4],'24'],a=>Math.max(...spans(a).map(product)),
    ['A negative multiplier turns a large negative product into a positive one.','Keep both the largest and smallest products ending at the previous position.','Compare both extensions with starting again at the current value.'],
    `lo = hi = best = a[0]
for i in range(1, n):
    x = a[i]
    values = (x, lo*x, hi*x)
    lo, hi = min(values), max(values)
    best = max(best, hi)
print(best)`,`let lo=a[0], hi=lo, best=hi;
for (let i=1; i<n; i++) {
  const options = [a[i], lo*a[i], hi*a[i]];
  lo=Math.min(...options); hi=Math.max(...options);
  best=Math.max(best, hi);
}
print(best);`,'O(n)','O(1)',{range:[-5,5],max:18})
  A('move-zeroes','Move Zeroes','Arrays','Easy',
    'Move all zero values to the end while preserving the order of the other entries.',
    'the resulting space-separated values',[[0,1,0,3,12],'1 3 12 0 0'],a=>[...a.filter(Boolean),...a.filter(x=>x===0)].join(' '),
    ['Picture a cursor at the next free slot.','Copy each nonzero number to that slot and advance the cursor.','Fill the remaining slots with zeros. The cursor never overtakes unread numbers.'],
    `write = 0
for x in a:
    if x != 0:
        a[write] = x
        write += 1
for i in range(write,n):
    a[i] = 0
print(*a)`,`let write = 0;
for (const x of a) if (x !== 0) a[write++] = x;
a.fill(0, write);
print(a.join(" "));`)
  A('duplicates','Contains Duplicate','Hashing','Easy','Decide whether any value occurs at least twice.',
    'YES for a repeat or NO otherwise',[[5,1,5],'YES'],a=>yes(a.some((x,i)=>a.indexOf(x)!==i)),
    ['Duplicates take up extra slots.','Put all readings into a set.','A shorter set means at least two readings shared a value.'],
    'print("YES" if len(set(a)) < n else "NO")','print(new Set(a).size < n ? "YES" : "NO");')
  A('majority','Majority Element','Hashing','Easy','Find a value occupying strictly more than half the positions.',
    'the value or NONE if no majority exists',[[4,2,4,4],'4'],a=>a.find(x=>a.filter(y=>x===y).length> a.length/2)??'NONE',
    ['Pair off unlike values.','A true majority survives every cancellation.','Check the surviving candidate in a second pass because a majority is not guaranteed.'],
    `votes = 0
for x in a:
    if votes == 0:
        candidate = x
    votes += 1 if x == candidate else -1
print(candidate if a.count(candidate)*2 > n else "NONE")`,`let candidate, votes=0;
for (const x of a) {
  if (!votes) candidate=x;
  votes += x===candidate ? 1 : -1;
}
let count=0;
for (const x of a) if (x===candidate) count++;
print(count*2 > n ? candidate : "NONE");`,'O(n)','O(1)')

  A('consecutive','Longest Consecutive Sequence','Hashing','Medium','Find the longest chain of consecutive integer values. Input order and duplicates do not matter.',
    'the length',[[100,4,200,1,3,2],'4'],a=>{let best=0;for(const x of a){let end=x;while(a.includes(end))end++;best=Math.max(best,end-x)}return best},
    ['A chain begins where the previous number is missing.','Store each number once so membership checks are cheap.','Walk forward only from chain starts. That way each number joins one walk.'],
    `values = set(a)
best = 0
for x in values:
    if x-1 not in values:
        end = x
        while end in values:
            end += 1
        best = max(best, end-x)
print(best)`,`const values = new Set(a);
let best = 0;
for (const x of values) if (!values.has(x-1)) {
  let end=x;
  while (values.has(end)) end++;
  best=Math.max(best, end-x);
}
print(best);`)
  A('subarray-k','Subarray Sum Equals K','Prefix sums','Medium','Count nonempty contiguous blocks with sum exactly k. Values may be negative.',
    'the count',[[1,1,1],'2',2],(a,k)=>spans(a).filter(b=>sum(b)===k).length,
    ['Write down the running totals, including zero before the first item.','A block with sum k starts after a total exactly k below the current one.','Count every earlier occurrence of that total before recording the new one.'],
    `freq = {0: 1}
total = count = 0
for x in a:
    total += x
    count += freq.get(total-k, 0)
    freq[total] = freq.get(total, 0)+1
print(count)`,`const freq = new Map([[0,1]]);
let total=0, count=0;
for(const x of a){
  total+=x;
  count+=freq.get(total-k) || 0;
  freq.set(total, (freq.get(total)||0)+1);
}
print(count);`,'O(n)','O(n)',{parameter:'target total'})
  A('kth-largest','Kth Largest Element','Sorting','Medium','Rank prices from largest to smallest, counting equal prices separately. Find the price at rank k.',
    'the price',[[3,2,1,5,6,4],'5',2],(a,k)=>a.find(x=>a.filter(y=>y>x).length<k&&a.filter(y=>y>=x).length>=k)!,
    ['Ties take up several places.','Sort in descending numeric order.','Rank one belongs at index zero, so read index k minus one.'],
    'print(sorted(a, reverse=True)[k-1])','a.sort((x,y)=>y-x);\nprint(a[k-1]);','O(n log n)','O(n)',{parameter:'rank'})
  A('positive-gap','First Missing Positive','Arrays','Hard','Find the smallest strictly positive integer missing from the array.',
    'the missing value',[[3,4,-1,1],'2'],a=>Array.from({length:a.length+1},(_,i)=>i+1).find(x=>!a.includes(x))!,
    ['With n items the gap cannot lie beyond n+1.','Move each relevant value x to slot x−1, skipping a slot already holding x.','Each swap settles a new slot. The first unsettled slot gives the gap.'],
    `for i in range(n):
    while 1 <= a[i] <= n and a[a[i]-1] != a[i]:
        j = a[i]-1
        a[i], a[j] = a[j], a[i]
print(next((i+1 for i in range(n) if a[i] != i+1), n+1))`,`for (let i=0;i<n;i++) {
  while (a[i]>=1 && a[i]<=n && a[a[i]-1]!==a[i]) {
    const j=a[i]-1;
    [a[i],a[j]]=[a[j],a[i]];
  }
}
const gap=a.findIndex((x,i)=>x!==i+1);
print(gap<0 ? n+1 : gap+1);`,'O(n)','O(1)')
  A('three-zero','Three Sum Count','Two pointers','Medium','Count distinct sorted triples of values summing to zero, using three different positions. Count a value triple only once.',
    'the number of unique triples',[[-1,0,1,2,-1,-4],'2'],a=>{const s=new Set();for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(let l=j+1;l<a.length;l++)if(a[i]+a[j]+a[l]===0)s.add([a[i],a[j],a[l]].sort(asc).join());return s.size},
    ['Sort the values and fix the first member.','Search the remaining range from both ends. Move the left end for a low sum and the right end for a high sum.','Skip repeated first values and repeated left values after a hit to avoid duplicate triples.'],
    `a.sort()
count = 0
for i in range(n-2):
    if i and a[i] == a[i-1]:
        continue
    l, r = i+1, n-1
    while l < r:
        total = a[i]+a[l]+a[r]
        if total == 0:
            count += 1
            l += 1
            while l < r and a[l] == a[l-1]:
                l += 1
        elif total < 0:
            l += 1
        else:
            r -= 1
print(count)`,`a.sort((x,y)=>x-y);
let count=0;
for(let i=0;i<n-2;i++){
  if(i && a[i]===a[i-1]) continue;
  let l=i+1, r=n-1;
  while(l<r){
    const total=a[i]+a[l]+a[r];
    if(total===0){
      count++;
      do { l++; } while(l<r && a[l]===a[l-1]);
    } else if(total<0) l++;
    else r--;
  }
}
print(count);`,'O(n²)')
  A('right-turn','Rotate Array Right','Arrays','Easy','Rotate a sequence k positions to the right. Items passing the end reappear at the beginning.',
    'the new sequence separated by spaces',[[1,2,3,4,5],'4 5 1 2 3',2],(a,k)=>a.map((_,i)=>a[(i+a.length-k)%a.length]).join(' '),
    ['The last k entries become the first part.','Cut at n−k.','Join the suffix to the prefix, keeping both in order.'],
    'print(*(a[n-k:] + a[:n-k]))','print(a.slice(n-k).concat(a.slice(0,n-k)).join(" "));','O(n)','O(n)',{parameter:'rightward steps'})
  A('square-sort','Sorted Squares','Sorting','Easy','Arrange the squares of the readings in ascending order. The input may be unsorted.',
    'the sorted squares separated by spaces',[[-4,-1,0,3,10],'0 1 9 16 100'],a=>a.map(x=>x*x).sort(asc).join(' '),
    ['A large negative value can give the largest square.','Order the readings by absolute value.','Square each reading in that order and keep duplicates.'],
    'print(*(x*x for x in sorted(a, key=abs)))','a.sort((x,y)=>Math.abs(x)-Math.abs(y));\nprint(a.map(x=>x*x).join(" "));','O(n log n)','O(n)',{range:[-1000,1000]})
  A('closest-zero','Closest to Zero','Arrays','Easy','Find the measurement nearest to zero. Prefer the positive value when distances tie.',
    'the chosen reading',[[-5,-2,2,6],'2'],a=>[...a].sort((x,y)=>Math.abs(x)-Math.abs(y)||y-x)[0],
    ['Distance from zero is the absolute value.','Compare distances first.','Break ties by choosing the larger signed value.'],
    'print(min(a, key=lambda x: (abs(x), -x)))',`let best=a[0];
for(const x of a) {
  const gap=Math.abs(x)-Math.abs(best);
  if(gap<0 || (gap===0 && x>best)) best=x;
}
print(best);`,'O(n)','O(1)')
  A('stable-unique','Remove Duplicate Values','Hashing','Easy','Keep the first occurrence of each number in arrival order.',
    'the remaining values separated by spaces',[[4,1,4,2,1],'4 1 2'],a=>a.filter((x,i)=>a.indexOf(x)===i).join(' '),
    ['Sorting changes arrival order.','Remember each value the first time it arrives.','An insertion-ordered collection keeps only the first position of each key.'],
    'print(*dict.fromkeys(a))','print([...new Set(a)].join(" "));')
  A('running-sum','Running Sum','Prefix sums','Beginner','For every position report the sum from the start through that position.',
    'all running totals separated by spaces',[[1,-2,4],'1 -1 3'],a=>a.map((_,i)=>sum(a.slice(0,i+1))).join(' '),
    ['The first total is the first reading.','Each new reading changes the total by exactly its value.','Update a single running total and store each result.'],
    `total = 0
for i in range(n):
    total += a[i]
    a[i] = total
print(*a)`,`let total=0;
print(a.map(x => total+=x).join(" "));`)
  A('window-max','Sliding Window Maximum','Sliding window','Hard','For every consecutive block of k values, report its maximum from left to right.',
    'the maxima separated by spaces',[[1,3,-1,-3,5,3,6,7],'3 3 5 5 6 7',3],(a,k)=>spans(a).filter(b=>b.length===k).map(b=>Math.max(...b)).join(' '),
    ['Keep positions of possible winners in a queue.','Discard expired positions at the front and smaller values at the back. Newer larger values last longer.','The first position now points to the largest live item. Each entry joins and leaves at most once.'],
    `from collections import deque
q, out = deque(), []
for i,x in enumerate(a):
    while q and q[0] <= i-k:
        q.popleft()
    while q and a[q[-1]] <= x:
        q.pop()
    q.append(i)
    if i >= k-1:
        out.append(a[q[0]])
print(*out)`,`const q=[], out=[];
let head=0;
for(let i=0;i<n;i++){
  while(head<q.length && q[head]<=i-k) head++;
  while(head<q.length && a[q[q.length-1]]<=a[i]) q.pop();
  q.push(i);
  if(i>=k-1) out.push(a[q[head]]);
}
print(out.join(" "));`,'O(n)','O(n)',k)
  A('window-distinct','Distinct Values per Window','Sliding window','Medium','Count different numbers in each block of k consecutive entries.',
    'the counts separated by spaces',[[1,2,1,3,4],'2 3 3',3],(a,k)=>spans(a).filter(b=>b.length===k).map(b=>new Set(b).size).join(' '),
    ['Two identical entries share a frequency counter.','On each slide, increase the incoming counter and decrease the outgoing one.','Delete empty counters so the table size is always the distinct count.'],
    `from collections import Counter
freq, out = Counter(), []
for i,x in enumerate(a):
    freq[x] += 1
    if i >= k:
        y = a[i-k]
        freq[y] -= 1
        if not freq[y]:
            del freq[y]
    if i >= k-1:
        out.append(len(freq))
print(*out)`,`const counts=new Map(), out=[];
for(let i=0;i<n;i++){
  counts.set(a[i],(counts.get(a[i])||0)+1);
  if(i>=k){
    const y=a[i-k], left=counts.get(y)-1;
    if(left) counts.set(y,left); else counts.delete(y);
  }
  if(i>=k-1) out.push(counts.size);
}
print(out.join(" "));`,'O(n)','O(n)',k)
  A('near-repeat','Nearby Duplicate','Hashing','Easy','Decide if two equal readings appear at different positions at most k steps apart.',
    'YES or NO',[[3,1,3,2],'YES',2],(a,k)=>yes(pairs(a,(x,y,i,j)=>+(x===y&&j-i<=k)).includes(1)),
    ['For a new reading, the nearest earlier match is the most recent one.','Save its index in a map.','Compare the gap with k before replacing the old index.'],
    `last = {}
for i,x in enumerate(a):
    if x in last and i-last[x] <= k:
        print("YES")
        break
    last[x] = i
else:
    print("NO")`,`const last=new Map();
let found=false;
for(let i=0;i<n;i++){
  if(i-last.get(a[i])<=k) found=true;
  last.set(a[i],i);
}
print(found?"YES":"NO");`,'O(n)','O(n)',{parameter:'maximum spacing'})
  A('best-seat','Longest Run of Ones','Arrays','Easy','One means an occupied seat and zero means an empty one. Find the longest uninterrupted line of occupied seats.',
    'the run length',[[1,1,0,1,1,1],'3'],a=>Math.max(0,...a.join('').split('0').map(x=>x.length)),
    ['A zero ends the current run.','Count seats since the last zero.','Save the best length at every step so the last run counts too.'],
    `run = best = 0
for x in a:
    run = run+1 if x else 0
    best = max(best,run)
print(best)`,`let run=0,best=0;
for(const x of a){
  run=x ? run+1 : 0;
  best=Math.max(best,run);
}
print(best);`,'O(n)','O(1)',{range:[0,1]})
  A('equal-bits','Equal Zeros and Ones','Prefix sums','Medium','Find the longest contiguous block with as many zeros as ones.',
    'the maximum length or 0',[[0,1,1,0,1],'4'],a=>Math.max(0,...spans(a).filter(b=>sum(b)*2===b.length).map(b=>b.length)),
    ['Treat zero as a step down and one as a step up.','Equal heights mark the two ends of a balanced interval.','Keep only the earliest visit to each height to maximize distance.'],
    `first = {0: -1}
height = best = 0
for i,x in enumerate(a):
    height += 2*x - 1
    first.setdefault(height,i)
    best = max(best,i-first[height])
print(best)`,`const first = new Map([[0,-1]]);
let height=0,best=0;
for(let i=0;i<n;i++){
  height+=2*a[i]-1;
  if(!first.has(height)) first.set(height,i);
  best=Math.max(best,i-first.get(height));
}
print(best);`,'O(n)','O(n)',{range:[0,1]})

  const steps=(text:string)=>text.split(/(?<=\.) /)
  S('reverse-string','Reverse String','Strings','Beginner','Reverse the letters on a station sign.','the reversed string',['train','niart'],s=>Array.from(s,(_,i)=>s[s.length-i-1]).join(''),
    steps('The last letter goes first. Start at the end. Read one character at a time back to the start.'),'print(s[::-1])','print([...s].reverse().join(""));')
  S('reverse-vowels','Reverse Vowels','Two pointers','Easy','Reverse only the vowels a, e, i, o, u. Keep other positions unchanged.','the updated word',['hello','holle'],s=>{const a=[...s].filter(x=>'aeiou'.includes(x));return s.replace(/[aeiou]/g,()=>a.pop()!)},
    steps('Keep consonants anchored. Collect vowels in their original order. Take one from the end for each vowel slot you encounter.'),
    `vowels = [c for c in s if c in "aeiou"]
print("".join(vowels.pop() if c in "aeiou" else c for c in s))`,
    `const vowels=[...s].filter(c=>"aeiou".includes(c));
print(s.replace(/[aeiou]/g,()=>vowels.pop()));`)
  S('unique-word','First Unique Character','Hashing','Easy','Report the first letter that appears exactly once.','the letter itself or NONE',['bubble','u'],s=>[...s].find(c=>s.indexOf(c)===s.lastIndexOf(c))??'NONE',
    steps('One pass can tell you how common each letter is. A second pass restores the original order. Stop on the first count of one.'),
    `from collections import Counter
counts = Counter(s)
print(next((c for c in s if counts[c]==1), "NONE"))`,
    `const counts={};
for(const c of s) counts[c]=(counts[c]||0)+1;
print([...s].find(c=>counts[c]===1) || "NONE");`)
  S('run-encoding','Run Length Encoding','Strings','Easy','Represent each maximal run by its letter followed by its length, even if the length is one.','the encoded string',['aaabbc','a3b2c1'],s=>s.match(/(.)\1*/g)!.map(x=>x[0]+x.length).join(''),
    steps('A run ends when the next letter differs. Measure the distance from its first to its final position. Emit the letter and its length before starting another run.'),
    `from itertools import groupby
print("".join(c+str(len(list(group))) for c,group in groupby(s)))`,
    `const out=[];
for(let i=0;i<n;){
  let j=i+1;
  while(j<n && s[j]===s[i]) j++;
  out.push(s[i]+(j-i));
  i=j;
}
print(out.join(""));`)
  S('adjacent','Cancel Adjacent Duplicates','Stacks','Easy','Erase matching neighboring letters in pairs until no such pair remains.','the remainder or EMPTY',['abbaca','ca'],s=>{while(/(.)\1/.test(s))s=s.replace(/(.)\1/,'');return s||'EMPTY'},
    steps('Deleting a pair exposes the previous letter again. A stack keeps that letter within reach. Pop a matching top or push a new letter.'),
    `stack = []
for c in s:
    if stack and stack[-1] == c:
        stack.pop()
    else:
        stack.append(c)
print("".join(stack) or "EMPTY")`,
    `const stack=[];
for(const c of s){
  if(stack[stack.length-1]===c) stack.pop();
  else stack.push(c);
}
print(stack.join("") || "EMPTY");`)
  S('pal-phrase','Longest Palindromic Substring','Strings','Medium','Find the longest contiguous palindrome. Break ties in favor of the earliest start.','the substring',['babad','bab'],s=>spans(s).filter(x=>x===reverse(x)).sort((a,b)=>b.length-a.length)[0],
    steps('Every mirror has a center. Try each letter and each gap between letters. Expand while both ends agree and remember the longest span.'),
    `start = size = 0
for center in range(2*n-1):
    l, r = center//2, (center+1)//2
    while l >= 0 and r < n and s[l] == s[r]:
        if r-l+1 > size:
            start, size = l, r-l+1
        l -= 1
        r += 1
print(s[start:start+size])`,
    `let start=0, size=0;
for(let c=0;c<2*n-1;c++){
  let l=Math.floor(c/2), r=Math.ceil(c/2);
  while(l>=0 && r<n && s[l]===s[r]){
    if(r-l+1>size){ start=l; size=r-l+1; }
    l--; r++;
  }
}
print(s.slice(start,start+size));`,'O(n²)','O(n)')
  S('shuffle-pal','Palindrome Permutation','Hashing','Easy','Can rearranging all letters produce a palindrome?','YES or NO',['carrace','YES'],s=>yes([...new Set(s)].filter(x=>s.split(x).length%2===0).length<=1),
    steps('Most letters need a partner on the opposite side. Only the center can hold an unpaired letter. Toggle each letter in a set to count unpaired ones.'),
    `odd = set()
for c in s:
    odd ^= {c}
print("YES" if len(odd)<=1 else "NO")`,
    `const odd=new Set();
for(const c of s) if(!odd.delete(c)) odd.add(c);
print(odd.size<=1?"YES":"NO");`,'O(n)','O(1) for 26 letters')
  S('almost-pal','One Deletion Palindrome','Two pointers','Medium','Decide whether removing at most one letter leaves a palindrome.','YES or NO',['abca','YES'],s=>yes([s,...[...s].map((_,i)=>s.slice(0,i)+s.slice(i+1))].some(x=>x===reverse(x))),
    steps('Match letters from both ends. At the first mismatch you must skip one of those two positions. Test the two shorter ranges without allowing another skip.'),
    `def valid(l,r,skip):
    while l < r:
        if s[l] != s[r]:
            return skip and (valid(l+1,r,False) or valid(l,r-1,False))
        l, r = l+1, r-1
    return True
print("YES" if valid(0,n-1,True) else "NO")`,
    `function valid(l,r,skip){
  while(l<r){
    if(s[l]!==s[r]) return skip && (valid(l+1,r,false)||valid(l,r-1,false));
    l++; r--;
  }
  return true;
}
print(valid(0,n-1,true)?"YES":"NO");`,'O(n)','O(1)')
  S('period','Repeated Substring Pattern','Strings','Medium','Is the word made by repeating a shorter nonempty block at least twice?','YES or NO',['abcabc','YES'],s=>yes((s+s).slice(1,-1).includes(s)),
    steps('The block length must divide the full length. Try divisors up to half the word length. Rebuild the word from each candidate prefix and compare.'),
    `ok = any(n%i==0 and s[:i]*(n//i)==s for i in range(1,n//2+1))
print("YES" if ok else "NO")`,
    `let ok=false;
for(let len=1;len<=n/2;len++){
  if(n%len===0 && s.slice(0,len).repeat(n/len)===s) ok=true;
}
print(ok?"YES":"NO");`,'O(n²) upper bound')
  S('border','Longest Proper Border','Strings','Medium','Find the longest proper prefix also appearing as a suffix. Overlap is allowed.','its length',['ababa','3'],s=>Math.max(0,...[...s].map((_,i)=>s.endsWith(s.slice(0,i))?i:0)),
    steps('The whole word cannot be its own proper border. Start one letter short. The first matching prefix and suffix give the longest possible length.'),
    `length = n-1
while length and s[:length] != s[n-length:]:
    length -= 1
print(length)`,
    `let len=n-1;
while(len && s.slice(0,len)!==s.slice(n-len)) len--;
print(len);`,'O(n²)')
  S('parenthesis','Longest Valid Parentheses','Stacks','Hard','Find the longest contiguous sequence of correctly nested round parentheses.','the length',[')()())','4'],s=>Math.max(0,...spans(s).filter(x=>{while(x.includes('()'))x=x.replace('()','');return !x}).map(x=>x.length)),
    steps('Keep indices of unmatched opening brackets. A spare closing bracket creates a boundary that a valid run cannot cross. After a match measure from the nearest remaining boundary.'),
    `stack, best = [-1], 0
for i,c in enumerate(s):
    if c == "(":
        stack.append(i)
    else:
        stack.pop()
        if stack:
            best = max(best, i-stack[-1])
        else:
            stack.append(i)
print(best)`,
    `const stack=[-1];
let best=0;
for(let i=0;i<n;i++){
  if(s[i]==="(") stack.push(i);
  else {
    stack.pop();
    if(!stack.length) stack.push(i);
    else best=Math.max(best,i-stack[stack.length-1]);
  }
}
print(best);`,'O(n)','O(n)',{alphabet:'()'})
  S('bracket-repair','Minimum Parenthesis Insertions','Greedy','Medium','Insert the fewest round brackets to balance the string without removing any characters.','the number inserted',['()))((','4'],s=>{while(s.includes('()'))s=s.replace('()','');return s.length},
    steps('A closing bracket needs an opener to its left. Add one only if none is available. At the end add a closer for every opener still waiting.'),
    `waiting = extra = 0
for c in s:
    if c == "(":
        waiting += 1
    elif waiting:
        waiting -= 1
    else:
        extra += 1
print(waiting + extra)`,`let waiting=0,extra=0;
for(const c of s){
  if(c==="(") waiting++;
  else if(waiting) waiting--;
  else extra++;
}
print(waiting+extra);`,'O(n)','O(1)',{alphabet:'()'})
  S('binary-flips','Alternating Bits','Greedy','Easy','Flip individual bits to make neighboring bits different.','the fewest flips',['0011','2'],s=>Math.min(...[0,1].map(b=>[...s].filter((c,i)=>+c!==(b+i)%2).length)),
    steps('There are only two possible alternating strings. Count mismatches against the one starting at zero. Every match becomes a mismatch for the other pattern, so choose the smaller count.'),
    'wrong = sum(int(c) != i%2 for i,c in enumerate(s))\nprint(min(wrong,n-wrong))',
    'let wrong=0;\nfor(let i=0;i<n;i++) if(Number(s[i])!==i%2) wrong++;\nprint(Math.min(wrong,n-wrong));','O(n)','O(1)',{alphabet:'01'})
  S('diff-substrings','Distinct Substrings','Strings','Medium','How many different nonempty contiguous strings can be cut from a word?','the number of distinct strings',['aba','5'],s=>new Set(spans(s)).size,
    steps('A substring is fixed by two boundaries. Try each start and every possible end after it. A set stores identical slices just once.'),
    'parts = {s[i:j] for i in range(n) for j in range(i+1,n+1)}\nprint(len(parts))',
    'const parts=new Set();\nfor(let i=0;i<n;i++) for(let j=i+1;j<=n;j++) parts.add(s.slice(i,j));\nprint(parts.size);','O(n³) including copying','O(n³) characters')
  S('decode','Decode Ways','Dynamic programming','Medium','A message uses codes 1 through 26 for letters. Count complete decodings of a digit string. Leading zeros in a code are forbidden.',
    'the count',['226','3'],s=>{const f=(i:number):number=>i===s.length?1:s[i]==='0'?0:f(i+1)+(i+1<s.length&&Number(s.slice(i,i+2))<=26?f(i+2):0);return f(0)},
    steps('The final letter consumes one or two digits. A single zero is invalid, while a two-digit code must be between 10 and 26. Add the counts for the shorter prefixes that leave a valid final code.'),
    `ways = [1]+[0]*n
for i in range(1,n+1):
    if s[i-1] != "0":
        ways[i] += ways[i-1]
    if i>=2 and 10 <= int(s[i-2:i]) <= 26:
        ways[i] += ways[i-2]
print(ways[n])`,
    `const ways=Array(n+1).fill(0);
ways[0]=1;
for(let i=1;i<=n;i++){
  if(s[i-1]!=="0") ways[i]+=ways[i-1];
  const pair=Number(s.slice(i-2,i));
  if(i>=2 && pair>=10 && pair<=26) ways[i]+=ways[i-2];
}
print(ways[n]);`,'O(n)','O(n)',{alphabet:'0123456789',max:18})

  function scalar(id:string,title:string,topic:string,difficulty:Level,description:string,output:string,
    max:number,example:number,answer:string,oracle:(n:number)=>number|string,explanation:string,
    py:string,js:string,time:string,space='O(1)'){
    const test=(n:number)=>({input:String(n),expected:String(oracle(n))})
    if(test(example).expected!==answer)throw Error('Example mismatch for '+id)
    const tests=[...new Set([example,0,1,2,3,5,7,9,10,11,13,16,19,max-1,max])].filter(x=>x<=max).map(test)
    register.set(id,(seed,depth)=>Array.from({length:depth===4?80:8},()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      return test(seed%(max+1))
    }))
    const python='n = int(input())\n',javascript='const n = Number(input());\n'
    list.push({id,title,topic,difficulty,version:1,status:'Published',description,tests,
      exampleFor: raw=>typeof raw==='number' && Number.isInteger(raw) && raw>=0 && raw<=max?test(raw):undefined,
      input:'One integer n.',constraints:'0 ≤ n ≤ '+max,output:'Print '+output+'.',
      explanation,hints:steps(explanation),time,space,starter:{python,javascript},
      solution:{python:python+py,javascript:javascript+js}})
  }
  const fib=(n:number):number=>n<2?n:Math.round(((1+Math.sqrt(5))/2)**n/Math.sqrt(5))
  scalar('fibonacci','Nth Fibonacci Number','Dynamic programming','Easy','The sequence starts with 0 and 1. Every later term adds the previous two. Indexing starts at zero.','the term at index n',60,10,'55',fib,
    'Keep a pair of neighboring terms. A step replaces the first term by the second and the second by their sum. After n steps the first number is the answer.',
    'x, y = 0, 1\nfor _ in range(n):\n    x, y = y, x+y\nprint(x)','let x=0,y=1;\nfor(let i=0;i<n;i++) [x,y]=[y,x+y];\nprint(x);','O(n)')
  scalar('stairs','Climbing Stairs','Dynamic programming','Easy','Reach exactly n stairs with strides of one or two. Different orders count separately. Standing still is one way to reach zero.',
    'the number of ways',60,5,'8',n=>fib(n+1),
    'Look at the final step. It comes from one or two stairs lower, so add the ways of reaching those positions. Start with one way each for zero and one stair.',
    'x, y = 1, 1\nfor _ in range(n):\n    x, y = y, x+y\nprint(x)','let x=1,y=1;\nfor(let i=0;i<n;i++) [x,y]=[y,x+y];\nprint(x);','O(n)')
  scalar('prime','Prime Number Check','Number theory','Easy','Determine whether n has exactly two positive divisors.','YES for prime or NO otherwise',10000,29,'YES',
    n=>yes(n>1&&!Array.from({length:Math.max(0,n-2)},(_,i)=>i+2).some(x=>n%x===0)),
    'Zero and one are outside the prime numbers. Every composite has a factor no larger than its square root. Try each possible divisor up to that boundary and stop at the first exact division.',
    'd = 2\nwhile d*d <= n and n%d:\n    d += 1\nprint("YES" if n>=2 and d*d>n else "NO")',
    'let d=2;\nwhile(d*d<=n && n%d!==0) d++;\nprint(n>=2 && d*d>n?"YES":"NO");','O(√n)')
  scalar('factorial','Factorial','Arithmetic','Beginner','Count the ways to arrange n distinct cards in a row. An empty row counts once.','n factorial',18,5,'120',
    n=>product(Array.from({length:n},(_,i)=>i+1)),
    'There are n choices for the first card. Each new position has one fewer choice. Multiply those counts together, starting at one for the empty row.',
    'ways = 1\nfor i in range(2,n+1):\n    ways *= i\nprint(ways)','let ways=1;\nfor(let i=2;i<=n;i++) ways*=i;\nprint(ways);','O(n)')
  scalar('sqrt','Integer Square Root','Binary search','Easy','Without using a square-root function find the largest integer whose square is at most n.',
    'the integer',1000000000,80,'8',n=>Math.floor(Math.sqrt(n)),
    'All feasible numbers form one prefix. Keep a feasible left boundary and an infeasible right boundary. Test the midpoint until the two boundaries are neighbors.',
    'lo, hi = 0, n+1\nwhile hi-lo > 1:\n    mid = (lo+hi)//2\n    if mid*mid <= n:\n        lo = mid\n    else:\n        hi = mid\nprint(lo)',
    'let lo=0,hi=n+1;\nwhile(hi-lo>1){\n  const mid=Math.floor((lo+hi)/2);\n  if(mid*mid<=n) lo=mid; else hi=mid;\n}\nprint(lo);','O(log(n+1))')
  scalar('count-bits','Count Set Bits','Bit manipulation','Easy','Count the ones in the binary representation of n.','the count',1000000000,13,'3',n=>n.toString(2).split('1').length-1,
    'Subtracting one flips the lowest set bit and the bits after it. AND with the original integer clears exactly that set bit. Count how many times you can do this before reaching zero.',
    'count = 0\nwhile n:\n    n &= n-1\n    count += 1\nprint(count)','let x=n,count=0;\nwhile(x){ x &= x-1; count++; }\nprint(count);','O(log(n+1))')
  scalar('power-two','Power of Two','Bit manipulation','Easy','Decide whether n equals two raised to a nonnegative integer power.','YES or NO',1000000000,64,'YES',n=>yes(Number.isInteger(Math.log2(n))),
    'A power of two has a single one bit. Clearing its lowest one leaves zero. Exclude zero itself because it has no set bit.',
    'print("YES" if n>0 and (n & (n-1))==0 else "NO")','print(n>0 && (n & (n-1))===0?"YES":"NO");','O(1)')
  scalar('reverse-integer','Reverse Integer','Arithmetic','Easy','Reverse the decimal digits of a nonnegative integer. Drop leading zeros in the result.',
    'the reversed number',1000000000,120,'21',n=>Number(reverse(String(n))),
    'The remainder after division by ten gives the last digit. Move that digit to the right of the answer built so far. Remove the digit from the original number and repeat.',
    'answer = 0\nwhile n:\n    answer = answer*10 + n%10\n    n //= 10\nprint(answer)',
    'let x=n,answer=0;\nwhile(x){\n  answer=answer*10+x%10;\n  x=Math.floor(x/10);\n}\nprint(answer);','O(log(n+1))')
  scalar('pal-number','Palindrome Number','Arithmetic','Easy','Does n read the same forwards and backwards in decimal notation?','YES or NO',1000000000,1221,'YES',n=>yes(String(n)===reverse(String(n))),
    'Save the starting number. Reverse its digits by moving the last digit to a new number one step at a time. Compare the saved value with the reversal.',
    'x, rev = n, 0\nwhile x:\n    rev = rev*10 + x%10\n    x //= 10\nprint("YES" if n==rev else "NO")',
    'let x=n, rev=0;\nwhile(x){ rev=10*rev+x%10; x=Math.floor(x/10); }\nprint(n===rev?"YES":"NO");','O(log(n+1))')
  scalar('zeros','Factorial Trailing Zeroes','Number theory','Medium','How many zeros end the decimal representation of n factorial? Avoid constructing the factorial.',
    'the number of trailing zeros',10000,25,'6',n=>{let count=0;for(let i=5;i<=n;i+=5)for(let x=i;x%5===0;x/=5)count++;return count},
    'A trailing zero needs factors two and five. Fives are scarcer, and every multiple of five contributes one. Count multiples of 25 again for the extra five, then continue with higher powers.',
    'count = 0\nwhile n:\n    n //= 5\n    count += n\nprint(count)',
    'let x=n, count=0;\nwhile(x){ x=Math.floor(x/5); count+=x; }\nprint(count);','O(log(n+1))')
  A('jump-count','Jump Game','Greedy','Medium','Starting on the first tile, you may jump up to the number on your current tile. Is the last tile reachable?',
    'YES or NO',[[3,2,1,0,4],'NO'],a=>{const seen=new Set([0]);for(const i of seen)for(let j=i+1;j<a.length&&j<=i+a[i];j++)seen.add(j);return yes(seen.has(a.length-1))},
    steps('Every shorter jump is allowed. The reachable tiles therefore form a continuous prefix. Extend its farthest point while the next tile is inside the prefix.'),
    `far = 0
for i,x in enumerate(a):
    if i > far:
        break
    far = max(far,i+x)
print("YES" if far>=n-1 else "NO")`,
    `let far=0;
for(let i=0;i<n && i<=far;i++) far=Math.max(far,i+a[i]);
print(far>=n-1?"YES":"NO");`,'O(n)','O(1)',nonnegative)
  A('coin-change','Coin Change','Dynamic programming','Medium','Use any number of coins from the given positive denominations to pay exactly k units.',
    'the fewest coins, or -1 if impossible',[[1,2,5,7],'2',4],(a,k)=>{const q=[0],seen=new Set(q);let d=0;while(q.length){for(const x of q.splice(0)){if(x===k)return d;for(const y of a)if(x+y<=k&&!seen.has(x+y)){seen.add(x+y);q.push(x+y)}}d++}return -1},
    steps('Paying zero takes zero coins. For each higher amount try each possible last coin. Add one to the cheapest reachable remainder, leaving impossible totals above k.'),
    `dp = [0]+[k+1]*k
for total in range(1,k+1):
    for coin in a:
        if coin <= total:
            dp[total] = min(dp[total],dp[total-coin]+1)
print(dp[k] if dp[k]<=k else -1)`,
    `const dp=Array(k+1).fill(k+1);
dp[0]=0;
for(let total=1;total<=k;total++)
  for(const coin of a)
    if(coin<=total) dp[total]=Math.min(dp[total],1+dp[total-coin]);
print(dp[k]<=k?dp[k]:-1);`,'O(nk)','O(k)',{parameter:'amount',range:[1,50]})
  A('next-greater','Next Greater Element','Stacks','Medium','For each entry find the first strictly greater value to its right. Use -1 when there is none.',
    'the answers in order separated by spaces',[[2,1,2,4,3],'4 2 4 -1 -1'],a=>a.map((x,i)=>a.slice(i+1).find(y=>y>x)??-1).join(' '),
    steps('Keep the indices still waiting for a larger value. The newest entry resolves smaller entries on top of the stack. Each position enters and leaves once, and unresolved entries keep their default.'),
    `out, stack = [-1]*n, []
for i,x in enumerate(a):
    while stack and a[stack[-1]] < x:
        out[stack.pop()] = x
    stack.append(i)
print(*out)`,`const out=Array(n).fill(-1), stack=[];
for(let i=0;i<n;i++){
  while(stack.length && a[stack[stack.length-1]]<a[i]) out[stack.pop()]=a[i];
  stack.push(i);
}
print(out.join(" "));`)
  A('next-order','Next Permutation','Arrays','Medium','Find the next lexicographically larger permutation of the array. Wrap around to the smallest permutation if necessary.',
    'the new order separated by spaces',[[1,3,2],'2 1 3'],a=>{for(let i=a.length-2;i>=0;i--){const tail=a.slice(i+1).sort(asc),j=tail.findIndex(x=>x>a[i]);if(j>=0){const [v]=tail.splice(j,1);return [...a.slice(0,i),v,...tail.concat(a[i]).sort(asc)].join(' ')}}return [...a].sort(asc).join(' ')},
    steps('Keep the longest possible prefix. Find the last position before the descending suffix and swap it with the smallest larger value to its right. Reverse the suffix to make the change as small as possible.'),
    `i = n-2
while i>=0 and a[i]>=a[i+1]:
    i -= 1
if i>=0:
    j = n-1
    while a[j]<=a[i]:
        j -= 1
    a[i],a[j] = a[j],a[i]
a[i+1:] = reversed(a[i+1:])
print(*a)`,
    `let i=n-2;
while(i>=0 && a[i]>=a[i+1]) i--;
if(i>=0){
  let j=n-1;
  while(a[j]<=a[i]) j--;
  [a[i],a[j]]=[a[j],a[i]];
}
print(a.slice(0,i+1).concat(a.slice(i+1).reverse()).join(" "));`)
  A('tree-depth','Binary Tree Depth','Trees','Easy','A tree uses zero-based heap slots. Zero denotes an absent node. Slots 2i+1 and 2i+2 are children of i. Ignore any slot with a missing ancestor.',
    'the number of occupied levels on the longest root path',[[1,1,1,0,1],'3'],a=>{let d=0;for(let i=0;i<a.length;i++){let j=i,h=0;while(j>=0&&a[j]){h++;j=Math.floor((j-1)/2)}if(j<0)d=Math.max(d,h)}return d},
    steps('A missing node has depth zero. Ask both children for the depth below them. The deeper child plus the current node gives the depth here.'),
    `def depth(i):
    if i>=n or not a[i]:
        return 0
    return 1+max(depth(2*i+1),depth(2*i+2))
print(depth(0))`,
    `function depth(i){
  if(i>=n || !a[i]) return 0;
  return 1+Math.max(depth(2*i+1),depth(2*i+2));
}
print(depth(0));`,'O(n)','O(log(n+1))',{range:[0,1]})
  A('tree-view','Right Side View','Trees','Medium','A zero-based tree has children at 2i+1 and 2i+2. Zero means a missing node with no reachable descendants. Look from the right and take one visible value per level.',
    'values top down separated by spaces, or EMPTY',[[1,2,3,0,5,0,4],'1 3 4'],a=>{const r:number[]=[];const visit=(i:number,d:number)=>{if(a[i]){r[d]=a[i];visit(2*i+1,d+1);visit(2*i+2,d+1)}};visit(0,0);return r.join(' ')||'EMPTY'},
    steps('Visit nodes one level at a time. Queue left children before right children. The last value on each level is the one visible from the right.'),
    `level = [0] if a[0] else []
out = []
while level:
    out.append(a[level[-1]])
    level = [j for i in level for j in (2*i+1,2*i+2) if j<n and a[j]]
print(" ".join(map(str,out)) or "EMPTY")`,
    `let level=a[0]?[0]:[];
const out=[];
while(level.length){
  out.push(a[level[level.length-1]]);
  level=level.flatMap(i=>[2*i+1,2*i+2]).filter(j=>j<n && a[j]);
}
print(out.join(" ") || "EMPTY");`,'O(n)','O(n)',nonnegative)

  const graph:Options={range:[0,63]}
  A('cycle-start','Linked List Cycle Entry','Linked lists','Medium','Start at slot 0. Each value points to the next zero-based slot. An out-of-range pointer ends the list. Find the first slot visited twice.',
    'the cycle entry or -1 for a finite list',[[1,2,3,1],'1'],a=>{const path:number[]=[];let i=0;while(i<a.length&&!path.includes(i)){path.push(i);i=a[i]}return i<a.length?i:-1},
    steps('Imagine leaving a mark at every visited slot. Follow only valid pointers. A return to a marked slot identifies the entrance to the cycle.'),
    `seen = set()
i = 0
while i < n and i not in seen:
    seen.add(i)
    i = a[i]
print(i if i<n else -1)`,`let i=0;
const seen=new Set();
while(i<n && !seen.has(i)){
  seen.add(i);
  i=a[i];
}
print(i<n?i:-1);`,'O(n)','O(n)',graph)
  A('components','Connected Components','Graphs','Medium','Each vertex i connects by an undirected edge to a[i] when a[i] is a valid zero-based vertex. Include isolated vertices.',
    'the number of connected groups',[[1,0,3,2,8],'3'],a=>{const labels=a.map((_,i)=>i);a.forEach((x,i)=>{if(x<a.length){const id=labels[x];for(let j=0;j<a.length;j++)if(labels[j]===id)labels[j]=labels[i]}});return new Set(labels).size},
    steps('An undirected edge works in both directions. From each unvisited vertex, explore every neighbor you can reach. Count how many times you need to start a fresh exploration.'),
    `edges = [[] for _ in a]
for i,j in enumerate(a):
    if j<n:
        edges[i].append(j)
        edges[j].append(i)
seen, groups = set(), 0
for i in range(n):
    if i in seen:
        continue
    groups += 1
    stack = [i]
    while stack:
        j = stack.pop()
        if j not in seen:
            seen.add(j)
            stack.extend(edges[j])
print(groups)`,
    `const edges=a.map(()=>[]), seen=new Set();
a.forEach((j,i)=>{ if(j<n){ edges[i].push(j); edges[j].push(i); } });
let groups=0;
for(let i=0;i<n;i++){
  if(seen.has(i)) continue;
  groups++;
  const stack=[i];
  while(stack.length){
    const j=stack.pop();
    if(seen.has(j)) continue;
    seen.add(j);
    stack.push(...edges[j]);
  }
}
print(groups);`,'O(n)','O(n)',graph)
  A('portal','Shortest Portal Route','Graphs','Medium','From index i, step one position forward or teleport to index a[i] for the same cost. Ignore moves outside the array. Reach the last index from zero.',
    'the minimum number of moves',[[3,0,0,4,0],'2'],a=>{const d=a.map(()=>Infinity);d[0]=0;for(let r=0;r<a.length;r++)a.forEach((x,i)=>{for(const j of [x,i+1])if(j<a.length)d[j]=Math.min(d[j],d[i]+1)});return d.at(-1)!},
    steps('Both kinds of move cost one. A queue explores all positions at one distance before the next. Mark each destination on arrival so a portal loop cannot trap you.'),
    `from collections import deque
q = deque([0])
dist = [-1]*n
dist[0] = 0
while q:
    i = q.popleft()
    for j in (i+1,a[i]):
        if j<n and dist[j]<0:
            dist[j] = dist[i]+1
            q.append(j)
print(dist[-1])`,`const q=[0], dist=Array(n).fill(-1);
dist[0]=0;
for(let h=0;h<q.length;h++){
  const i=q[h];
  for(const j of [i+1,a[i]]) if(j<n && dist[j]<0){
    dist[j]=dist[i]+1;
    q.push(j);
  }
}
print(dist[n-1]);`,'O(n)','O(n)',graph)
  A('split-array','Split Array Largest Sum','Binary search','Hard','Split the array into exactly k contiguous, nonempty batches. Minimize the heaviest batch sum.',
    'the smallest possible maximum sum',[[7,2,5,10,8],'18',2],(a,k)=>{const dp=Array(a.length+1).fill(Infinity);dp[0]=0;for(let b=1;b<=k;b++)for(let end=a.length;end>=b;end--){dp[end]=Infinity;let tail=0;for(let j=end-1;j>=b-1;j--){tail+=a[j];dp[end]=Math.min(dp[end],Math.max(dp[j],tail))}}return dp[a.length]},
    steps('A feasible limit must fit the largest item. Fill each batch as far as the limit permits to find the minimum number needed. Binary search for the first limit allowing at most k batches, since splitting nonnegative batches further cannot increase the heaviest sum.'),
    `lo, hi = max(a), sum(a)
while lo < hi:
    mid = (lo+hi)//2
    groups, load = 1, 0
    for x in a:
        if load+x > mid:
            groups += 1
            load = 0
        load += x
    if groups <= k:
        hi = mid
    else:
        lo = mid+1
print(lo)`,`let lo=Math.max(...a),hi=a.reduce((x,y)=>x+y,0);
while(lo<hi){
  const mid=Math.floor((lo+hi)/2);
  let groups=1,load=0;
  for(const x of a){
    if(load+x>mid){ groups++; load=0; }
    load+=x;
  }
  if(groups<=k) hi=mid; else lo=mid+1;
}
print(lo);`,'O(n log(sum+1))','O(1)',{...nonnegative,parameter:'number of batches'})
  return list
}
