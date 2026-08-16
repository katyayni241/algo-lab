import type { AlgorithmRunResult, VisualEvent, GraphData } from '../../types';

export const runBFS = (input: { graph: GraphData; startNode: string }): AlgorithmRunResult<string[]> => {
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

  // BFS Core Algorithm
  const visited = new Set<string>();
  const queue: string[] = [startNode];
  visited.add(startNode);

  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize BFS starting at Node "${startNode}".`,
    nodeIds: [startNode]
  });

  while (queue.length > 0) {
    const current = queue.shift()!;
    visitOrder.push(current);
    operations++;

    events.push({
      type: 'SELECT',
      description: `Dequeue Node "${current}" from frontier.`,
      nodeIds: [current]
    });

    // Explore neighbors
    const neighbors = graph.edges
      .filter(e => {
        if (graph.directed) {
          return e.source === current;
        } else {
          return e.source === current || e.target === current;
        }
      })
      .map(e => (e.source === current ? e.target : e.source));

    for (const neighbor of neighbors) {
      comparisons++;
      operations++;
      
      const edge = graph.edges.find(e => 
        (e.source === current && e.target === neighbor) || 
        (!graph.directed && e.source === neighbor && e.target === current)
      );
      const edgeId = edge ? [[edge.source, edge.target]] : undefined;

      events.push({
        type: 'COMPARE',
        description: `Explore edge connection: Check adjacent neighbor Node "${neighbor}".`,
        nodeIds: [current, neighbor],
        edgeIds: edgeId
      });

      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);

        events.push({
          type: 'VISIT',
          description: `Node "${neighbor}" is unvisited. Mark as visited and add to traversal queue.`,
          nodeIds: [neighbor],
          edgeIds: edgeId
        });
      } else {
        events.push({
          type: 'HIGHLIGHT',
          description: `Node "${neighbor}" is already visited. Skip.`,
          nodeIds: [neighbor],
          edgeIds: edgeId
        });
      }
    }
  }

  events.push({
    type: 'MARK_SORTED',
    description: `BFS completed. Traversed nodes in order: ${visitOrder.join(', ')}.`,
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
