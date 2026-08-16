import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runQuickSort = (input: number[]): AlgorithmRunResult<number[]> => {
  const arr = [...input];
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let swaps = 0;
  let partitions = 0;
  let operations = 0;

  const n = arr.length;

  // Initial event showing the initial array
  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Quick Sort on array of size ${n}.`,
    values: [...arr],
    indices: []
  });

  const startTime = performance.now();

  const partition = (low: number, high: number): number => {
    partitions++;
    operations++;

    const pivot = arr[high];
    
    events.push({
      type: 'SELECT',
      description: `Select pivot at index ${high} (value ${pivot}) using Lomuto partitioning.`,
      indices: [high],
      values: [...arr]
    });

    let i = low - 1;

    for (let j = low; j < high; j++) {
      comparisons++;
      operations++;
      events.push({
        type: 'COMPARE',
        description: `Compare element at index ${j} (${arr[j]}) with pivot ${pivot}.`,
        indices: [j, high],
        values: [...arr]
      });

      if (arr[j] < pivot) {
        i++;
        if (i !== j) {
          const temp = arr[i];
          arr[i] = arr[j];
          arr[j] = temp;
          swaps++;
          operations++;
          
          events.push({
            type: 'SWAP',
            description: `Swap element at index ${j} (${arr[j]}) with index ${i} (${arr[i]}) since it is smaller than pivot.`,
            indices: [i, j],
            values: [...arr]
          });
        }
      }
    }

    // Place pivot in correct position
    const pivotIdx = i + 1;
    if (pivotIdx !== high) {
      const temp = arr[pivotIdx];
      arr[pivotIdx] = arr[high];
      arr[high] = temp;
      swaps++;
      operations++;
      
      events.push({
        type: 'SWAP',
        description: `Swap pivot from index ${high} with index ${pivotIdx} to place it in its final position.`,
        indices: [pivotIdx, high],
        values: [...arr]
      });
    }

    // Mark pivot as sorted
    events.push({
      type: 'MARK_SORTED',
      description: `Pivot at index ${pivotIdx} (${arr[pivotIdx]}) is finalized.`,
      indices: [pivotIdx],
      values: [...arr]
    });

    return pivotIdx;
  };

  const solve = (low: number, high: number) => {
    if (low < high) {
      const p = partition(low, high);
      solve(low, p - 1);
      solve(p + 1, high);
    } else if (low === high) {
      // Single element is sorted
      events.push({
        type: 'MARK_SORTED',
        description: `Sub-array of size 1 at index ${low} is sorted.`,
        indices: [low],
        values: [...arr]
      });
    }
  };

  solve(0, n - 1);

  // Ensure all elements are marked sorted at the end
  events.push({
    type: 'MARK_SORTED',
    description: 'Sorting complete!',
    indices: Array.from({ length: n }, (_, k) => k),
    values: [...arr]
  });

  const endTime = performance.now();

  return {
    events,
    stats: {
      executionTime: endTime - startTime,
      comparisons,
      swaps,
      updates: swaps * 2, // Swaps are two writes
      operations: comparisons + swaps + partitions,
      partitions
    },
    output: arr
  };
};
