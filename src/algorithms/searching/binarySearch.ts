import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runBinarySearch = (input: { array: number[]; target: number }): AlgorithmRunResult<number> => {
  const { array, target } = input;
  const events: VisualEvent[] = [];
  let comparisons = 0;

  const n = array.length;

  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Binary Search for target ${target} on array of size ${n}.`,
    values: [...array],
    indices: []
  });

  const startTime = performance.now();

  // 1. Validation check - Ensure input array is sorted
  for (let k = 0; k < n - 1; k++) {
    if (array[k] > array[k + 1]) {
      const endTime = performance.now();
      return {
        events: [
          {
            type: 'HIGHLIGHT',
            description: `Validation Error: Binary Search requires a pre-sorted array. Element at index ${k} (${array[k]}) is greater than element at index ${k+1} (${array[k+1]}).`,
            values: [...array]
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
        error: `Binary Search requires a pre-sorted array. The input array is not sorted.`
      };
    }
  }

  // 2. Binary search algorithm
  let low = 0;
  let high = n - 1;
  let foundIndex = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    
    events.push({
      type: 'SELECT',
      description: `Compute mid-point at index ${mid} (${array[mid]}). Active search range low: ${low}, high: ${high}.`,
      indices: [mid],
      values: [...array],
      metadata: { low, high, mid }
    });

    comparisons++;
    events.push({
      type: 'COMPARE',
      description: `Compare mid-point value (${array[mid]}) with target ${target}.`,
      indices: [mid],
      values: [...array]
    });

    if (array[mid] === target) {
      foundIndex = mid;
      events.push({
        type: 'FOUND',
        description: `Target ${target} matches mid-point element at index ${mid}!`,
        indices: [mid],
        values: [...array]
      });
      break;
    } else if (array[mid] < target) {
      low = mid + 1;
      // Mark elements outside search space
      const eliminated = Array.from({ length: mid + 1 }, (_, k) => k);
      events.push({
        type: 'VISIT',
        description: `Since ${array[mid]} < ${target}, eliminate the left half of search space (indices 0 to ${mid}). Set low bounds to ${low}.`,
        indices: eliminated,
        values: [...array]
      });
    } else {
      high = mid - 1;
      // Mark elements outside search space
      const eliminated = Array.from({ length: n - mid }, (_, k) => mid + k);
      events.push({
        type: 'VISIT',
        description: `Since ${array[mid]} > ${target}, eliminate the right half of search space (indices ${mid} to ${n-1}). Set high bounds to ${high}.`,
        indices: eliminated,
        values: [...array]
      });
    }
  }

  if (foundIndex === -1) {
    events.push({
      type: 'NOT_FOUND',
      description: `Target ${target} was not found in the array.`,
      indices: [],
      values: [...array]
    });
  }

  const endTime = performance.now();

  return {
    events,
    stats: {
      executionTime: endTime - startTime,
      comparisons,
      swaps: 0,
      updates: 0,
      operations: comparisons,
      inspected: comparisons
    },
    output: foundIndex
  };
};
