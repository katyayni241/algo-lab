import type { AlgorithmRunResult, VisualEvent } from '../../types';

export const runMergeSort = (input: number[]): AlgorithmRunResult<number[]> => {
  const arr = [...input];
  const events: VisualEvent[] = [];
  let comparisons = 0;
  let writes = 0;
  let merges = 0;
  let operations = 0;

  const n = arr.length;

  // Initial event showing the initial array
  events.push({
    type: 'HIGHLIGHT',
    description: `Initialize Merge Sort on array of size ${n}.`,
    values: [...arr],
    indices: []
  });

  const startTime = performance.now();

  const merge = (low: number, mid: number, high: number) => {
    merges++;
    operations++;
    
    // Highlight partition to be merged
    events.push({
      type: 'HIGHLIGHT',
      description: `Prepare to merge sub-arrays [${low}..${mid}] and [${mid + 1}..${high}].`,
      indices: Array.from({ length: high - low + 1 }, (_, k) => low + k),
      values: [...arr]
    });

    const temp: number[] = [];
    let i = low;
    let j = mid + 1;

    while (i <= mid && j <= high) {
      comparisons++;
      operations++;
      events.push({
        type: 'COMPARE',
        description: `Compare elements at index ${i} (${arr[i]}) and index ${j} (${arr[j]}).`,
        indices: [i, j],
        values: [...arr]
      });

      if (arr[i] <= arr[j]) {
        temp.push(arr[i++]);
      } else {
        temp.push(arr[j++]);
      }
    }

    while (i <= mid) {
      temp.push(arr[i++]);
    }

    while (j <= high) {
      temp.push(arr[j++]);
    }

    // Write sorted temp array back to original array and record event for each write
    for (let k = 0; k < temp.length; k++) {
      arr[low + k] = temp[k];
      writes++;
      operations++;
      
      events.push({
        type: 'UPDATE',
        description: `Merge: Write value ${temp[k]} to index ${low + k}.`,
        indices: [low + k],
        values: [...arr]
      });
    }

    // Mark current merged section as sorted
    const mergedIndices = Array.from({ length: high - low + 1 }, (_, k) => low + k);
    events.push({
      type: 'MARK_SORTED',
      description: `Sub-array [${low}..${high}] is merged and sorted.`,
      indices: mergedIndices,
      values: [...arr]
    });
  };

  const solve = (low: number, high: number) => {
    if (low >= high) return;
    
    const mid = Math.floor((low + high) / 2);
    
    events.push({
      type: 'HIGHLIGHT',
      description: `Split partition [${low}..${high}] into [${low}..${mid}] and [${mid + 1}..${high}].`,
      indices: [low, mid, high],
      values: [...arr]
    });

    solve(low, mid);
    solve(mid + 1, high);
    merge(low, mid, high);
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
      swaps: 0, // Merge Sort does not swap elements directly, it writes them!
      updates: writes,
      operations: comparisons + writes + merges,
      merges
    },
    output: arr
  };
};
