export type EventType =
  | 'COMPARE'      // Comparing two values or elements
  | 'SWAP'         // Swapping two elements in an array
  | 'UPDATE'       // General state update (e.g., write to temp index)
  | 'VISIT'        // Visiting a node or element
  | 'SELECT'       // Selecting a specific element (e.g., pivot)
  | 'DESELECT'     // Deselecting an element
  | 'MARK_SORTED'  // Marking elements as sorted
  | 'RELAX_EDGE'   // Relaxing an edge in shortest path algorithm
  | 'HIGHLIGHT'    // General highlight state for custom messages
  | 'FOUND'        // Element found in search
  | 'NOT_FOUND';   // Element not found in search

export interface VisualEvent {
  type: EventType;
  description: string;
  indices?: number[];       // Affected array indices
  values?: number[];        // Associated array values
  nodeIds?: string[];       // Affected graph node IDs
  edgeIds?: string[][];     // Affected graph edge IDs (e.g., [["A", "B"]])
  metadata?: Record<string, any>;
}

export interface BenchmarkStats {
  executionTime: number;    // Time taken in milliseconds
  comparisons: number;      // Comparisons performed
  swaps: number;            // Swaps performed
  updates: number;          // Memory writes or state updates
  operations: number;       // General operation counter
  
  // Specific metrics for searching/sorting/graphs
  shifts?: number;         // For Insertion Sort
  insertions?: number;     // For Insertion Sort
  merges?: number;         // For Merge Sort
  partitions?: number;     // For Quick Sort
  inspected?: number;      // For Linear Search
  visitedCount?: number;   // For Graph BFS/DFS/Dijkstra
  relaxations?: number;    // For Dijkstra
}

export interface GraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight?: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  directed: boolean;
  weighted: boolean;
}

export interface AlgorithmRequirements {
  inputKind: 'array' | 'graph';
  requiresTarget?: boolean;
  requiresSortedInput?: boolean;
  requiresStartNode?: boolean;
  requiresWeightedGraph?: boolean;
}

export type ComparisonFamily = 'sorting' | 'searching' | 'graph-traversal' | 'shortest-path';

export interface AlgorithmRunResult<TOutput> {
  events: VisualEvent[];
  stats: BenchmarkStats;
  output: TOutput | null;
  error?: string;
}

export interface AlgorithmDefinition<TInput, TOutput> {
  id: string;
  name: string;
  category: 'sorting' | 'searching' | 'graphs';
  comparisonFamily: ComparisonFamily;
  description: string;
  timeComplexity: {
    best: string;
    average: string;
    worst: string;
  };
  spaceComplexity: string;
  requirements: AlgorithmRequirements;
  
  // Execution function for visualization (returns events, stats, and optional error)
  run: (input: TInput) => AlgorithmRunResult<TOutput>;
  
  // Pure execution function for benchmarking (no event logging)
  runRaw?: (input: TInput) => {
    stats: BenchmarkStats;
    output: TOutput;
  };
}

export interface PlaybackState {
  currentStep: number;
  isPlaying: boolean;
  speed: number; // Speed in milliseconds between steps
}

export type InputGenerationType = 'random' | 'sorted' | 'reverse' | 'nearly-sorted' | 'few-unique';
