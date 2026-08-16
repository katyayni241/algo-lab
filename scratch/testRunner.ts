import { runBubbleSort } from '../src/algorithms/sorting/bubbleSort';
import { runInsertionSort } from '../src/algorithms/sorting/insertionSort';
import { runMergeSort } from '../src/algorithms/sorting/mergeSort';
import { runQuickSort } from '../src/algorithms/sorting/quickSort';
import { runLinearSearch } from '../src/algorithms/searching/linearSearch';
import { runBinarySearch } from '../src/algorithms/searching/binarySearch';
import { runBFS } from '../src/algorithms/graphs/bfs';
import { runDFS } from '../src/algorithms/graphs/dfs';
import { runDijkstra } from '../src/algorithms/graphs/dijkstra';
import type { GraphData } from '../src/types';

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    passCount++;
    console.log(`[\u001b[32mPASS\u001b[0m] ${message}`);
  } else {
    failCount++;
    console.error(`[\u001b[31mFAIL\u001b[0m] ${message}`);
  }
}

// Helper to check array equality
function arrayEquals(a: any[], b: any[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, index) => val === b[index]);
}

console.log('----------------------------------------------------');
console.log('STARTING ALGO-LAB ENGINE VERIFICATION TEST SUITE');
console.log('----------------------------------------------------');

// ==========================================
// 1. SORTING ALGORITHMS TESTS
// ==========================================
console.log('\n--- Evaluating Sorting Engines ---');

// Bubble Sort Tests
{
  const input = [5, 2, 8, 1, 9];
  const res = runBubbleSort(input);
  assert(arrayEquals(res.output || [], [1, 2, 5, 8, 9]), 'Bubble Sort: Correctly sorts simple array');
  assert(res.stats.comparisons > 0 && res.stats.swaps > 0, 'Bubble Sort: Captures real comparisons and swaps');
  assert(res.events.length > 2, 'Bubble Sort: Generates execution trace events');
  assert(arrayEquals(input, [5, 2, 8, 1, 9]), 'Bubble Sort: Does not mutate original input');

  // Edge cases
  const emptyRes = runBubbleSort([]);
  assert(arrayEquals(emptyRes.output || [], []), 'Bubble Sort: Handles empty array');
  
  const singleRes = runBubbleSort([42]);
  assert(arrayEquals(singleRes.output || [], [42]), 'Bubble Sort: Handles single element');

  const identicalRes = runBubbleSort([5, 5, 5]);
  assert(arrayEquals(identicalRes.output || [], [5, 5, 5]), 'Bubble Sort: Handles identical duplicates');
  assert(identicalRes.stats.swaps === 0, 'Bubble Sort: Zero swaps performed on identical elements');

  // Determinism
  const res2 = runBubbleSort([5, 2, 8, 1, 9]);
  assert(res.stats.comparisons === res2.stats.comparisons && res.stats.swaps === res2.stats.swaps, 'Bubble Sort: Execution is fully deterministic');
}

// Insertion Sort Tests
{
  const input = [4, 2, 7, 1, 3];
  const res = runInsertionSort(input);
  assert(arrayEquals(res.output || [], [1, 2, 3, 4, 7]), 'Insertion Sort: Correctly sorts simple array');
  assert(res.stats.swaps === 0, 'Insertion Sort: Correctly registers 0 swaps');
  assert((res.stats.shifts || 0) > 0 && (res.stats.insertions || 0) > 0, 'Insertion Sort: Logs shifts and insertions separately');

  // Edge cases
  const emptyRes = runInsertionSort([]);
  assert(arrayEquals(emptyRes.output || [], []), 'Insertion Sort: Handles empty array');

  const sortedRes = runInsertionSort([1, 2, 3]);
  assert(sortedRes.stats.shifts === 0, 'Insertion Sort: Zero shifts on already sorted array');
}

// Merge Sort Tests
{
  const input = [9, 3, 7, 5, 1];
  const res = runMergeSort(input);
  assert(arrayEquals(res.output || [], [1, 3, 5, 7, 9]), 'Merge Sort: Correctly sorts simple array');
  assert(res.stats.swaps === 0, 'Merge Sort: Merge Sort does not swap elements');
  assert(res.stats.updates > 0 && (res.stats.merges || 0) > 0, 'Merge Sort: Logs array writes and merges');
}

// Quick Sort Tests
{
  const input = [12, 4, 5, 6, 1, 15];
  const res = runQuickSort(input);
  assert(arrayEquals(res.output || [], [1, 4, 5, 6, 12, 15]), 'Quick Sort: Correctly sorts simple array');
  assert(res.stats.swaps > 0 && (res.stats.partitions || 0) > 0, 'Quick Sort: Logs swaps and Lomuto partitions');
}

// ==========================================
// 2. SEARCHING ALGORITHMS TESTS
// ==========================================
console.log('\n--- Evaluating Searching Engines ---');

// Linear Search Tests
{
  const array = [10, 45, 3, 85, 23];
  const resFound = runLinearSearch({ array, target: 85 });
  assert(resFound.output === 3, 'Linear Search: Finds target index in array');
  assert(resFound.stats.inspected === 4, 'Linear Search: Inspects exactly 4 elements to find target at index 3');
  assert(resFound.events.some(e => e.type === 'FOUND'), 'Linear Search: Emits FOUND event');

  const resNotFound = runLinearSearch({ array, target: 99 });
  assert(resNotFound.output === -1, 'Linear Search: Returns -1 for missing target');
  assert(resNotFound.stats.inspected === 5, 'Linear Search: Inspects all 5 elements on missing target');
}

// Binary Search Tests
{
  const sortedArray = [3, 10, 23, 45, 85];
  const resFound = runBinarySearch({ array: sortedArray, target: 23 });
  assert(resFound.output === 2, 'Binary Search: Finds target in sorted array');
  assert(resFound.stats.comparisons > 0 && resFound.stats.comparisons < 4, 'Binary Search: Finds target in logarithmic steps');

  const resNotFound = runBinarySearch({ array: sortedArray, target: 99 });
  assert(resNotFound.output === -1, 'Binary Search: Returns -1 for missing target');

  // Input validation unsorted check
  const unsorted = [10, 5, 20];
  const errRes = runBinarySearch({ array: unsorted, target: 5 });
  assert(errRes.output === null && errRes.error !== undefined, 'Binary Search: Captures unsorted input array and returns validation error');
  assert(errRes.error === 'Binary Search requires a pre-sorted array. The input array is not sorted.', 'Binary Search: Returns exact correct validation message');
}

// ==========================================
// 3. GRAPH TRAVERSAL TESTS
// ==========================================
console.log('\n--- Evaluating Graph Engines ---');

// Standard Mesh mock graph
const mockGraph: GraphData = {
  nodes: [
    { id: 'A', label: 'A', x: 0, y: 0 },
    { id: 'B', label: 'B', x: 0, y: 0 },
    { id: 'C', label: 'C', x: 0, y: 0 },
    { id: 'D', label: 'D', x: 0, y: 0 }
  ],
  edges: [
    { source: 'A', target: 'B', weight: 3 },
    { source: 'A', target: 'C', weight: 10 },
    { source: 'B', target: 'C', weight: 2 },
    { source: 'C', target: 'D', weight: 4 }
  ],
  directed: false,
  weighted: true
};

// BFS Tests
{
  const res = runBFS({ graph: mockGraph, startNode: 'A' });
  assert(res.output !== null && res.output[0] === 'A', 'BFS: Starts traversal at selected start node');
  assert(res.output?.length === 4, 'BFS: Explores all connected nodes');
  assert(res.error === undefined, 'BFS: Runs without graph errors');

  // Missing node error check
  const errRes = runBFS({ graph: mockGraph, startNode: 'X' });
  assert(errRes.error === 'Start node "X" does not exist in graph.', 'BFS: Correctly warns about nonexistent starting node');
}

// DFS Tests
{
  const res = runDFS({ graph: mockGraph, startNode: 'A' });
  assert(res.output !== null && res.output[0] === 'A', 'DFS: Traverses graph from selected start node');
  assert(res.output?.length === 4, 'DFS: Explores all nodes');
  assert(res.events.some(e => e.description.includes('Backtrack')), 'DFS: Traces recursion backtracking events');
}

// Dijkstra Tests
{
  const res = runDijkstra({ graph: mockGraph, startNode: 'A' });
  assert(res.output !== null && res.output.distances['A'] === 0, 'Dijkstra: Source node distance is 0');
  assert(res.output !== null && res.output.distances['C'] === 5, 'Dijkstra: Correctly computes shortest path to Node C (A->B->C is 5, not A->C is 10)');
  assert(res.stats.comparisons > 0, 'Dijkstra: Logs relaxation checks');

  // Negative weight check
  const negGraph: GraphData = {
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 0 },
      { id: 'B', label: 'B', x: 0, y: 0 }
    ],
    edges: [
      { source: 'A', target: 'B', weight: -5 }
    ],
    directed: false,
    weighted: true
  };
  const negRes = runDijkstra({ graph: negGraph, startNode: 'A' });
  assert(negRes.error !== undefined, 'Dijkstra: Rejects graphs with negative weights');
  assert(negRes.error === 'Dijkstra\'s Algorithm does not support negative edge weights. Found weight: -5 on edge "A" -> "B".', 'Dijkstra: Returns specific weight validation message');

  // Requirement 9 exact graph check
  const req9Graph: GraphData = {
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 0 },
      { id: 'B', label: 'B', x: 0, y: 0 },
      { id: 'C', label: 'C', x: 0, y: 0 },
      { id: 'D', label: 'D', x: 0, y: 0 }
    ],
    edges: [
      { source: 'A', target: 'B', weight: 4 },
      { source: 'A', target: 'C', weight: 2 },
      { source: 'B', target: 'D', weight: 5 },
      { source: 'C', target: 'D', weight: 1 }
    ],
    directed: true,
    weighted: true
  };
  const req9Res = runDijkstra({ graph: req9Graph, startNode: 'A' });
  assert(req9Res.output !== null && req9Res.output.distances['D'] === 3, 'Dijkstra: A->C->D shortest path distance is 3');

  // Reconstruct path to D
  const prevs = req9Res.output?.previous || {};
  const path = [];
  let curr: string | null = 'D';
  while (curr) {
    path.push(curr);
    curr = prevs[curr] || null;
  }
  path.reverse();
  assert(arrayEquals(path, ['A', 'C', 'D']), 'Dijkstra: A->C->D path sequence matches');
}

console.log('\n----------------------------------------------------');
console.log(`VERIFICATION RESULT: ${passCount} PASSED, ${failCount} FAILED.`);
console.log('----------------------------------------------------');

if (failCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
