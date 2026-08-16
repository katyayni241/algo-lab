import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runLinearSearch = (input: { array: number[]; target: number }): AlgorithmRunResult<number> => {
  const { array, target } = input;
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let inspected = 0;

  const n = array.length;

  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Linear Search for target ${target} on array of size ${n}.`,
    values: [...array],
    indices: []
  });

  const startTime = performance.now();
  let foundIndex = -1;

  for (let i = 0; i < n; i++) {
    inspected++;
    comparisons++;
    
    events.push({
      type: 'COMPARE',
      description: `Inspect index ${i}: Is element (${array[i]}) equal to target ${target}?`,
      indices: [i],
      values: [...array]
    });

    if (array[i] === target) {
      foundIndex = i;
      events.push({
        type: 'FOUND',
        description: `Target ${target} found at index ${i}!`,
        indices: [i],
        values: [...array]
      });
      break;
    }
  }

  if (foundIndex === -1) {
    events.push({
      type: 'NOT_FOUND',
      description: `Target ${target} was not found in the array after checking all ${n} elements.`,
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
      inspected
    },
    output: foundIndex
  };
};
