import type { AlgorithmRunResult, VisualEvent, GraphData } from '../../types';

export interface DijkstraOutput {
  distances: Record<string, number>;
  previous: Record<string, string | null>;
}

export const runDijkstra = (input: { graph: GraphData; startNode: string }): AlgorithmRunResult<DijkstraOutput> => {
  const { graph, startNode } = input;
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let updates = 0;
  let operations = 0;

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

  // 3. Validation check - Ensure Dijkstra does not receive negative edge weights
  for (const edge of graph.edges) {
    if (edge.weight !== undefined && edge.weight < 0) {
      const endTime = performance.now();
      return {
        events: [
          {
            type: 'HIGHLIGHT',
            description: `Validation Error: Dijkstra's Algorithm does not support negative edge weights. Found weight: ${edge.weight} on edge "${edge.source}" -> "${edge.target}".`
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
        error: `Dijkstra's Algorithm does not support negative edge weights. Found weight: ${edge.weight} on edge "${edge.source}" -> "${edge.target}".`
      };
    }
  }

  // Dijkstra Core Algorithm
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const visited = new Set<string>();

  for (const node of graph.nodes) {
    distances[node.id] = Infinity;
    previous[node.id] = null;
  }
  distances[startNode] = 0;

  events.push({
    type: 'VISIT',
    description: `Initialize tentative distances. Set distance of source Node "${startNode}" to 0, and all other nodes to Infinity.`,
    nodeIds: [startNode]
  });

  const unvisited = new Set(graph.nodes.map(n => n.id));

  while (unvisited.size > 0) {
    // Select unvisited node with minimum distance
    let current: string | null = null;
    let minDistance = Infinity;

    for (const node of unvisited) {
      if (distances[node] < minDistance) {
        minDistance = distances[node];
        current = node;
      }
    }

    if (current === null || minDistance === Infinity) {
      const unreachableNodes = Array.from(unvisited);
      events.push({
        type: 'HIGHLIGHT',
        description: `Remaining unvisited nodes (${unreachableNodes.join(', ')}) are unreachable from source node "${startNode}". Search complete.`,
        nodeIds: unreachableNodes
      });
      break;
    }

    unvisited.delete(current);
    visited.add(current);
    operations++;

    events.push({
      type: 'SELECT',
      description: `Select Node "${current}" with minimum tentative distance (${minDistance}) to finalize path coordinates.`,
      nodeIds: [current]
    });

    // Relax adjacent edges
    const adjacentEdges = graph.edges.filter(e => {
      if (graph.directed) {
        return e.source === current;
      } else {
        return e.source === current || e.target === current;
      }
    });

    for (const edge of adjacentEdges) {
      const neighbor = edge.source === current ? edge.target : edge.source;
      if (!unvisited.has(neighbor)) continue;

      const weight = edge.weight ?? 1;
      const pathDist = distances[current] + weight;
      comparisons++;
      operations++;

      events.push({
        type: 'RELAX_EDGE',
        description: `Relax edge (${current} -> ${neighbor}, weight: ${weight}). Check if tentative path (${distances[current]} + ${weight} = ${pathDist}) is shorter than current distance (${distances[neighbor]}).`,
        nodeIds: [current, neighbor],
        edgeIds: [[edge.source, edge.target]],
        metadata: {
          currentDistance: distances[neighbor],
          candidateDistance: pathDist,
          edgeWeight: weight,
          sourceNode: current,
          targetNode: neighbor
        }
      });

      if (pathDist < distances[neighbor]) {
        distances[neighbor] = pathDist;
        previous[neighbor] = current;
        updates++;
        operations++;

        events.push({
          type: 'UPDATE',
          description: `Shorter path discovered! Update distance to Node "${neighbor}" to ${pathDist} via Node "${current}".`,
          nodeIds: [neighbor],
          edgeIds: [[edge.source, edge.target]],
          metadata: {
            newDistance: pathDist,
            prevNode: current,
            edgeWeight: weight
          }
        });
      } else {
        events.push({
          type: 'HIGHLIGHT',
          description: `Tentative distance (${pathDist}) is not shorter than current distance (${distances[neighbor]}) to Node "${neighbor}". Keep existing.`,
          nodeIds: [neighbor],
          edgeIds: [[edge.source, edge.target]]
        });
      }
    }

    events.push({
      type: 'VISIT',
      description: `Finalized shortest path to Node "${current}" with total distance ${distances[current]}.`,
      nodeIds: [current]
    });
  }

  events.push({
    type: 'MARK_SORTED',
    description: `Dijkstra completed. All shortest paths finalized.`,
    nodeIds: Array.from(visited)
  });

  const endTime = performance.now();

  return {
    events,
    stats: {
      executionTime: endTime - startTime,
      comparisons,
      swaps: 0,
      updates,
      operations: comparisons + updates + operations,
      relaxations: comparisons,
      visitedCount: visited.size
    },
    output: { distances, previous }
  };
};
