import type { InputGenerationType } from '../types';

export interface ArrayGeneratorConfig {
  size: number;
  min?: number;
  max?: number;
}

export function generateArray(type: InputGenerationType, config: ArrayGeneratorConfig): number[] {
  const { size, min = 5, max = 99 } = config;
  const arr: number[] = [];

  for (let i = 0; i < size; i++) {
    arr.push(Math.floor(Math.random() * (max - min + 1)) + min);
  }

  switch (type) {
    case 'sorted':
      return arr.sort((a, b) => a - b);
    case 'reverse':
      return arr.sort((a, b) => b - a);
    case 'nearly-sorted': {
      const sorted = arr.sort((a, b) => a - b);
      const swapsCount = Math.max(1, Math.floor(size / 8));
      for (let s = 0; s < swapsCount; s++) {
        const idx = Math.floor(Math.random() * (size - 1));
        const temp = sorted[idx];
        sorted[idx] = sorted[idx + 1];
        sorted[idx + 1] = temp;
      }
      return sorted;
    }
    case 'few-unique': {
      const poolSize = Math.max(2, Math.min(4, Math.floor(size / 3)));
      const pool = Array.from({ length: poolSize }, () => Math.floor(Math.random() * (max - min + 1)) + min);
      return Array.from({ length: size }, () => pool[Math.floor(Math.random() * pool.length)]);
    }
    case 'random':
    default:
      return arr;
  }
}
