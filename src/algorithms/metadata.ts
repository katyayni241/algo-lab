import type { AlgorithmDefinition } from '../types';
import { runBubbleSort } from './sorting/bubbleSort';
import { runInsertionSort } from './sorting/insertionSort';
import { runMergeSort } from './sorting/mergeSort';
import { runQuickSort } from './sorting/quickSort';
import { runLinearSearch } from './searching/linearSearch';
import { runBinarySearch } from './searching/binarySearch';
import { runBFS } from './graphs/bfs';
import { runDFS } from './graphs/dfs';
import { runDijkstra } from './graphs/dijkstra';

export const ALGORITHM_REGISTRY: Record<string, Record<string, AlgorithmDefinition<any, any>>> = {
  sorting: {
    'bubble-sort': {
      id: 'bubble-sort',
      name: 'Bubble Sort',
      category: 'sorting',
      comparisonFamily: 'sorting',
      description: 'Bubble Sort repeatedly steps through the list, compares adjacent elements, and swaps them if they are in the wrong order. The pass through the list is repeated until the list is sorted.',
      timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
      spaceComplexity: 'O(1)',
      requirements: { inputKind: 'array' },
      run: runBubbleSort
    },
    'insertion-sort': {
      id: 'insertion-sort',
      name: 'Insertion Sort',
      category: 'sorting',
      comparisonFamily: 'sorting',
      description: 'Insertion Sort builds the final sorted array one item at a time by placing each new element into its proper position relative to the already-sorted prefix.',
      timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
      spaceComplexity: 'O(1)',
      requirements: { inputKind: 'array' },
      run: runInsertionSort
    },
    'merge-sort': {
      id: 'merge-sort',
      name: 'Merge Sort',
      category: 'sorting',
      comparisonFamily: 'sorting',
      description: 'Merge Sort is a divide-and-conquer algorithm. It divides the input array into two halves, calls itself recursively on the halves, and then merges the two sorted halves back together.',
      timeComplexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' },
      spaceComplexity: 'O(n)',
      requirements: { inputKind: 'array' },
      run: runMergeSort
    },
    'quick-sort': {
      id: 'quick-sort',
      name: 'Quick Sort',
      category: 'sorting',
      comparisonFamily: 'sorting',
      description: 'Quick Sort is a highly efficient divide-and-conquer sorting algorithm. It works by selecting a pivot element (rightmost element in Lomuto scheme) and partitioning the array so that smaller elements are placed before the pivot and larger elements after it.',
      timeComplexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)' },
      spaceComplexity: 'O(log n)',
      requirements: { inputKind: 'array' },
      run: runQuickSort
    }
  },
  searching: {
    'linear-search': {
      id: 'linear-search',
      name: 'Linear Search',
      category: 'searching',
      comparisonFamily: 'searching',
      description: 'Linear Search sequentially checks each element of the list until a match is found or the whole list has been searched. It is simple but slow on large datasets.',
      timeComplexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)' },
      spaceComplexity: 'O(1)',
      requirements: { inputKind: 'array', requiresTarget: true },
      run: runLinearSearch
    },
    'binary-search': {
      id: 'binary-search',
      name: 'Binary Search',
      category: 'searching',
      comparisonFamily: 'searching',
      description: 'Binary Search finds the position of a target value within a sorted array. It repeatedly divides the search interval in half, reducing search time logarithmically.',
      timeComplexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' },
      spaceComplexity: 'O(1)',
      requirements: { inputKind: 'array', requiresTarget: true, requiresSortedInput: true },
      run: runBinarySearch
    }
  },
  graphs: {
    'bfs': {
      id: 'bfs',
      name: 'Breadth-First Search (BFS)',
      category: 'graphs',
      comparisonFamily: 'graph-traversal',
      description: 'BFS explores a graph layer by layer, visiting all neighbors of a node before moving to the next level. It uses a FIFO queue to manage the traversal frontier.',
      timeComplexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)' },
      spaceComplexity: 'O(V)',
      requirements: { inputKind: 'graph', requiresStartNode: true },
      run: runBFS
    },
    'dfs': {
      id: 'dfs',
      name: 'Depth-First Search (DFS)',
      category: 'graphs',
      comparisonFamily: 'graph-traversal',
      description: 'DFS explores a graph by traversing deep along each branch before backtracking. It uses recursion to manage the exploration path.',
      timeComplexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)' },
      spaceComplexity: 'O(V)',
      requirements: { inputKind: 'graph', requiresStartNode: true },
      run: runDFS
    },
    'dijkstra': {
      id: 'dijkstra',
      name: "Dijkstra's Shortest Path",
      category: 'graphs',
      comparisonFamily: 'shortest-path',
      description: "Dijkstra's Algorithm finds the shortest path between nodes in a weighted graph. It iteratively selects the node with the smallest tentative distance and relaxes its neighbors. Supports non-negative weights only.",
      timeComplexity: { best: 'O((V + E) log V)', average: 'O((V + E) log V)', worst: 'O((V + E) log V)' },
      spaceComplexity: 'O(V)',
      requirements: { inputKind: 'graph', requiresStartNode: true, requiresWeightedGraph: true },
      run: runDijkstra
    }
  }
};

export const CATEGORIES = [
  { id: 'sorting', name: 'Sorting Algorithms', description: 'Reordering sequences of items in structured orders' },
  { id: 'searching', name: 'Searching Algorithms', description: 'Finding target items within element arrays' },
  { id: 'graphs', name: 'Graph Algorithms', description: 'Network traversal and shortest path computations' }
];
