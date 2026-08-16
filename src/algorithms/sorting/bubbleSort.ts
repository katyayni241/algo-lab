import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runBubbleSort = (input: number[]): AlgorithmRunResult<number[]> => {
  const arr = [...input];
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  const n = arr.length;

  // Initial event showing the initial array
  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Bubble Sort on array of size ${n}.`,
    values: [...arr],
    indices: []
  });

  const startTime = performance.now();

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      comparisons++;
      operations++;
      events.push({
        type: 'COMPARE',
        description: `Compare elements at index ${j} (${arr[j]}) and index ${j + 1} (${arr[j + 1]}).`,
        indices: [j, j + 1],
        values: [...arr]
      });

      if (arr[j] > arr[j + 1]) {
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
        swaps++;
        operations++;
        swapped = true;

        events.push({
          type: 'SWAP',
          description: `Swap element ${arr[j + 1]} at index ${j} with ${arr[j]} at index ${j + 1}.`,
          indices: [j, j + 1],
          values: [...arr]
        });
      }
    }

    // Last element of this pass is now sorted
    const sortedIdx = n - i - 1;
    events.push({
      type: 'MARK_SORTED',
      description: `Element at index ${sortedIdx} (${arr[sortedIdx]}) is in its final position.`,
      indices: [sortedIdx],
      values: [...arr]
    });

    if (!swapped) {
      // If no elements were swapped, array is already sorted
      const remainingIndices = Array.from({ length: n - i - 1 }, (_, k) => k);
      events.push({
        type: 'MARK_SORTED',
        description: 'No swaps occurred in this pass. Array is fully sorted!',
        indices: remainingIndices,
        values: [...arr]
      });
      break;
    }
  }

  // Ensure all elements are marked as sorted at the end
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
      updates: swaps, // Swaps are two writes
      operations: comparisons + swaps
    },
    output: arr
  };
};
