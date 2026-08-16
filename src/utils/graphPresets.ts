import type { GraphData } from '../types';

export interface GraphPreset {
  id: string;
  name: string;
  description: string;
  data: GraphData;
}

export const GRAPH_PRESETS: Record<string, GraphPreset> = {
  'simple-graph': {
    id: 'simple-graph',
    name: 'Simple Graph (4 Nodes)',
    description: 'A basic undirected graph with a cycle. Ideal for demonstrating simple BFS/DFS loops.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 150, y: 200 },
        { id: 'B', label: 'B', x: 300, y: 100 },
        { id: 'C', label: 'C', x: 300, y: 300 },
        { id: 'D', label: 'D', x: 450, y: 200 }
      ],
      edges: [
        { source: 'A', target: 'B', weight: 1 },
        { source: 'A', target: 'C', weight: 1 },
        { source: 'B', target: 'D', weight: 1 },
        { source: 'C', target: 'D', weight: 1 }
      ],
      directed: false,
      weighted: false
    }
  },
  'wide-graph': {
    id: 'wide-graph',
    name: 'Wide Tree Network (6 Nodes)',
    description: 'A tree-like structure with high branching factor. Visually contrasts DFS depth search vs BFS level search.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 300, y: 80 },
        { id: 'B', label: 'B', x: 120, y: 200 },
        { id: 'C', label: 'C', x: 300, y: 200 },
        { id: 'D', label: 'D', x: 480, y: 200 },
        { id: 'E', label: 'E', x: 80, y: 320 },
        { id: 'F', label: 'F', x: 160, y: 320 }
      ],
      edges: [
        { source: 'A', target: 'B' },
        { source: 'A', target: 'C' },
        { source: 'A', target: 'D' },
        { source: 'B', target: 'E' },
        { source: 'B', target: 'F' }
      ],
      directed: false,
      weighted: false
    }
  },
  'deep-graph': {
    id: 'deep-graph',
    name: 'Deep Path Chain (6 Nodes)',
    description: 'A linear chain of nodes with a side branch. Demonstrates DFS path exploration before backtracking.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 100, y: 200 },
        { id: 'B', label: 'B', x: 200, y: 200 },
        { id: 'C', label: 'C', x: 300, y: 200 },
        { id: 'D', label: 'D', x: 400, y: 200 },
        { id: 'E', label: 'E', x: 500, y: 200 },
        { id: 'F', label: 'F', x: 300, y: 80 }
      ],
      edges: [
        { source: 'A', target: 'B' },
        { source: 'B', target: 'C' },
        { source: 'C', target: 'D' },
        { source: 'D', target: 'E' },
        { source: 'B', target: 'F' }
      ],
      directed: false,
      weighted: false
    }
  },
  'disconnected-graph': {
    id: 'disconnected-graph',
    name: 'Disconnected Graph (5 Nodes)',
    description: 'Contains two completely isolated subgraphs (A-B-C and D-E) to test unreachable edge limits.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 150, y: 150 },
        { id: 'B', label: 'B', x: 280, y: 100 },
        { id: 'C', label: 'C', x: 150, y: 300 },
        { id: 'D', label: 'D', x: 450, y: 150 },
        { id: 'E', label: 'E', x: 450, y: 280 }
      ],
      edges: [
        { source: 'A', target: 'B' },
        { source: 'A', target: 'C' },
        { source: 'B', target: 'C' },
        { source: 'D', target: 'E' }
      ],
      directed: false,
      weighted: false
    }
  },
  'weighted-graph': {
    id: 'weighted-graph',
    name: 'Weighted Loop Network (6 Nodes)',
    description: 'A weighted undirected mesh. Perfect for observing Dijkstra distance calculations and relaxations.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 100, y: 200 },
        { id: 'B', label: 'B', x: 250, y: 90 },
        { id: 'C', label: 'C', x: 250, y: 310 },
        { id: 'D', label: 'D', x: 420, y: 90 },
        { id: 'E', label: 'E', x: 420, y: 310 },
        { id: 'F', label: 'F', x: 580, y: 200 }
      ],
      edges: [
        { source: 'A', target: 'B', weight: 4 },
        { source: 'A', target: 'C', weight: 2 },
        { source: 'B', target: 'C', weight: 1 },
        { source: 'B', target: 'D', weight: 5 },
        { source: 'C', target: 'D', weight: 8 },
        { source: 'C', target: 'E', weight: 10 },
        { source: 'D', target: 'E', weight: 2 },
        { source: 'D', target: 'F', weight: 6 },
        { source: 'E', target: 'F', weight: 3 }
      ],
      directed: false,
      weighted: true
    }
  },
  'dense-graph': {
    id: 'dense-graph',
    name: 'Dense Clique (5 Nodes)',
    description: 'A dense graph where almost all nodes are connected to each other, resulting in many redundant edge check events.',
    data: {
      nodes: [
        { id: 'A', label: 'A', x: 300, y: 80 },
        { id: 'B', label: 'B', x: 450, y: 180 },
        { id: 'C', label: 'C', x: 390, y: 320 },
        { id: 'D', label: 'D', x: 210, y: 320 },
        { id: 'E', label: 'E', x: 150, y: 180 }
      ],
      edges: [
        { source: 'A', target: 'B' },
        { source: 'A', target: 'C' },
        { source: 'A', target: 'D' },
        { source: 'A', target: 'E' },
        { source: 'B', target: 'C' },
        { source: 'B', target: 'D' },
        { source: 'B', target: 'E' },
        { source: 'C', target: 'D' },
        { source: 'C', target: 'E' },
        { source: 'D', target: 'E' }
      ],
      directed: false,
      weighted: false
    }
  }
};

export const DEFAULT_PRESET_FOR_ALGORITHM = (category: string) => {
  return category === 'shortest-path' || category === 'dijkstra' ? 'weighted-graph' : 'simple-graph';
};
