import type { AlgorithmRunResult, VisualEvent, GraphData } from '../../types';

export const runDFS = (input: { graph: GraphData; startNode: string }): AlgorithmRunResult<string[]> => {
  const { graph, startNode } = input;
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let operations = 0;
  const visitOrder: string[] = [];

  const startTime = performance.now();

  // 1. Validation check - Ensure startNode exists
  const nodeExists = graph.nodes.some(n => n.id === startNode);
  if (!nodeExists) {
    const endTime = performance.now();
    return {
      events: [
        {
          type: 'HIGHLIGHT',
          description: `Validation Error: Start node "${startNode}" does not exist in graph.`
        }
      ],
      stats: {
        executionTime: endTime - startTime,
        comparisons: 0,
        swaps: 0,
        updates: 0,
        operations: 0
      },
      output: null,
      error: `Start node "${startNode}" does not exist in graph.`
    };
  }

  // 2. Validation check - Ensure edges only reference existing nodes
  const nodeIds = new Set(graph.nodes.map(n => n.id));
  for (const edge of graph.edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      const endTime = performance.now();
      return {
        events: [
          {
            type: 'HIGHLIGHT',
            description: `Validation Error: Edge references non-existent node: source="${edge.source}", target="${edge.target}".`
          }
        ],
        stats: {
          executionTime: endTime - startTime,
          comparisons: 0,
          swaps: 0,
          updates: 0,
          operations: 0
        },
        output: null,
        error: `Edge references non-existent node: source="${edge.source}", target="${edge.target}".`
      };
    }
  }

  // DFS Core Recursive implementation
  const visited = new Set<string>();

  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize DFS starting at Node "${startNode}".`,
    nodeIds: [startNode]
  });

  const dfs = (node: string, parentNode?: string) => {
    visited.add(node);
    visitOrder.push(node);
    operations++;

    const parentEdge = parentNode ? graph.edges.find(e => 
      (e.source === parentNode && e.target === node) || 
      (!graph.directed && e.source === node && e.target === parentNode)
    ) : undefined;
    const parentEdgeId = parentEdge ? [[parentEdge.source, parentEdge.target]] : undefined;

    events.push({
      type: 'VISIT',
      description: `Visit Node "${node}"${parentNode ? ` from Node "${parentNode}"` : ''}.`,
      nodeIds: [node],
      edgeIds: parentEdgeId
    });

    const neighbors = graph.edges
      .filter(e => {
        if (graph.directed) {
          return e.source === node;
        } else {
          return e.source === node || e.target === node;
        }
      })
      .map(e => (e.source === node ? e.target : e.source));

    for (const neighbor of neighbors) {
      comparisons++;
      operations++;

      const edge = graph.edges.find(e => 
        (e.source === node && e.target === neighbor) || 
        (!graph.directed && e.source === neighbor && e.target === node)
      );
      const edgeId = edge ? [[edge.source, edge.target]] : undefined;

      events.push({
        type: 'COMPARE',
        description: `Explore edge connection: Check adjacent neighbor Node "${neighbor}" from Node "${node}".`,
        nodeIds: [node, neighbor],
        edgeIds: edgeId
      });

      if (!visited.has(neighbor)) {
        events.push({
          type: 'SELECT',
          description: `Node "${neighbor}" is unvisited. Recurse into branch Node "${neighbor}".`,
          nodeIds: [neighbor],
          edgeIds: edgeId
        });

        dfs(neighbor, node);

        // Backtrack
        events.push({
          type: 'HIGHLIGHT',
          description: `Backtrack: Return from Node "${neighbor}" back to Node "${node}".`,
          nodeIds: [node]
        });
      } else {
        events.push({
          type: 'HIGHLIGHT',
          description: `Node "${neighbor}" is already visited. Skip and continue.`,
          nodeIds: [neighbor],
          edgeIds: edgeId
        });
      }
    }
  };

  dfs(startNode);

  events.push({
    type: 'MARK_SORTED',
    description: `DFS completed. Traversed nodes in order: ${visitOrder.join(', ')}.`,
    nodeIds: visitOrder
  });

  const endTime = performance.now();

  return {
    events,
    stats: {
      executionTime: endTime - startTime,
      comparisons,
      swaps: 0,
      updates: visited.size,
      operations: comparisons + operations,
      visitedCount: visited.size
    },
    output: visitOrder
  };
};
