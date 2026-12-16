// Original study sequences. Company names identify a learner's goal, not the source.
const plan = (focus:string, ids:string) => ({focus, ids:ids.split(' ')})
export const plans:Record<string,ReturnType<typeof plan>>={
  Google:plan('Graph search, binary search and dynamic programming',
    'two-sum running-sum tree-depth free-band consecutive subarray-k portal components cycle-start tree-view decode coin-change tower-rise orbit window-max split-array mirror-cuts tape-join nearest-rank triples'),
  Amazon:plan('Inventory, delivery routes and scheduling',
    'two-sum duplicates stable-unique best-trade near-repeat kth-largest window-distinct subarray-k next-greater relay jump-count portal tree-view night-shifts most-water reservoir split-array window-max awning tape-join'),
  Microsoft:plan('Collections, strings and tree traversal',
    'reverse-string two-sum move-zeroes stage first-alone reverse-vowels rotate majority cycle-start tree-depth tree-view components max-subarray except-self next-order consecutive coin-change pal-phrase tower-rise positive-gap'),
  Meta:plan('Sequence matching, windows and data structures',
    'two-sum mirror almost-pal move-zeroes best-trade majority bracket-repair free-band window-distinct equal-bits subarray-k three-zero tree-view tree-depth cycle-start except-self portal pal-phrase window-max parenthesis'),
  Apple:plan('Device data, memory and stream processing',
    'count-bits power-two reverse-integer mirror stage run-encoding adjacent first-alone running-sum right-turn near-repeat next-greater hotter binary-flips free-band except-self best-trade max-subarray window-max minimums'),
  Netflix:plan('Streaming data and sequence optimization',
    'best-trade duplicates running-sum near-repeat run-encoding free-band gallery window-distinct kth-largest consecutive equal-bits trade-many night-shifts max-subarray ring window-max split-array tape-join mirror-cuts minimums'),
  Adobe:plan('Text processing, stacks and optimization',
    'mirror reverse-vowels first-alone stage run-encoding adjacent shuffle-pal period border free-band bracket-repair almost-pal pal-phrase echo diff-substrings decode parenthesis mirror-cuts awning tape-join'),
  Uber:plan('Routing, demand and greedy algorithms',
    'closest-zero nearest best-trade two-sum pivot gallery min-charge pair-sum relay jump-count portal components orbit max-subarray kth-largest consecutive most-water window-max split-array nearest-rank'),
  TCS:plan('Placement fundamentals, arithmetic and arrays',
    'wallet cold-nights higher-step running-sum factorial fibonacci prime reverse-integer pal-number vowel mirror reverse-string stamp-stops duplicates move-zeroes closest-zero right-turn median two-sum stairs'),
  Infosys:plan('Placement coding, strings and patterns',
    'boat-seats elevation prime fibonacci factorial count-bits power-two reverse-string mirror flash-run unique-word best-seat stable-unique square-sort binary-flips stage adjacent pivot two-sum max-subarray')
}
