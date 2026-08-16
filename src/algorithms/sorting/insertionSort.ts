import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runInsertionSort = (input: number[]): AlgorithmRunResult<number[]> => {
  const arr = [...input];
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let shifts = 0;
  let insertions = 0;
  let operations = 0;

  const n = arr.length;

  // Initial event showing the initial array
  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Insertion Sort on array of size ${n}.`,
    values: [...arr],
    indices: []
  });

  const startTime = performance.now();

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    operations++;
    
    events.push({
      type: 'SELECT',
      description: `Select element ${key} at index ${i} to insert.`,
      indices: [i],
      values: [...arr]
    });

    let j = i - 1;
    while (j >= 0) {
      comparisons++;
      operations++;
      events.push({
        type: 'COMPARE',
        description: `Compare key ${key} with element at index ${j} (${arr[j]}).`,
        indices: [j, j + 1],
        values: [...arr]
      });

      if (arr[j] > key) {
        arr[j + 1] = arr[j];
        shifts++;
        operations++;
        
        events.push({
          type: 'UPDATE',
          description: `Shift element ${arr[j]} from index ${j} to index ${j + 1}.`,
          indices: [j, j + 1],
          values: [...arr]
        });
        
        j--;
      } else {
        break;
      }
    }

    arr[j + 1] = key;
    insertions++;
    operations++;
    
    events.push({
      type: 'UPDATE',
      description: `Insert key ${key} at index ${j + 1}.`,
      indices: [j + 1],
      values: [...arr]
    });

    // Sub-array up to i is sorted
    const sortedIndices = Array.from({ length: i + 1 }, (_, k) => k);
    events.push({
      type: 'MARK_SORTED',
      description: `Sub-array from index 0 to index ${i} is now sorted.`,
      indices: sortedIndices,
      values: [...arr]
    });
  }

  // Final event marking all sorted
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
      swaps: 0, // Insertion sort does not swap, it shifts!
      updates: shifts + insertions, // Number of memory writes
      operations: comparisons + shifts + insertions,
      shifts,
      insertions
    },
    output: arr
  };
};
