# Algo-Lab

Algo-Lab is an interactive, browser-based algorithm visualization and comparative analysis platform. Built with a focus on real performance metrics and theoretical complexity synchronization, it allows developers, computer science students, and enthusiasts to investigate, compare, and benchmark 9 fundamental sorting, searching, and graph-traversal algorithms.

Live Demo: [deployment link]

## Features

- **Interactive Algorithm Visualization**: View real-time representations of algorithm steps mapped precisely to SVG canvases and visual bars.
- **Sorting Algorithms**: Step-by-step telemetry of data swaps, comparisons, and auxiliary memory writes.
- **Searching Algorithms**: Telemetry and inspection pointer mapping for indexing values.
- **Graph Algorithms**: Full visual layout mapping nodes, edges, direction, path weights, and source-to-target pathways.
- **Custom Inputs**: Parse comma-separated array lists and configure custom nodes, edges, weights, and directed paths directly.
- **Generated Inputs**: Generate random, sorted, reverse, nearly-sorted, or duplicate-heavy array datasets and mesh presets automatically.
- **Algorithm Comparison**: Dual split-screen workspace to benchmark two algorithms against the exact same copy of inputs side-by-side.
- **Performance Analysis**: Empirical performance matrix detailing exact comparison steps, write counts, total operations, and observed execution times.
- **Time and Space Complexity Comparison**: Compact tabular grid displaying theoretical complexities (Best, Average, Worst, and Space) synchronized directly from algorithm metadata registry structures.
- **Execution Traces**: A unified execution event telemetry console that scrolls internally to track active trace lines.
- **Interactive Playback**: Sync playback panel controls containing pause/play toggles, speed multipliers, back-step, and forward-step scrubbing sliders.
- **BFS / DFS / Dijkstra Visualization**: Color-coded node and predecessor path highlights showing queue, stack, and relaxed edge configurations.

## Algorithms

### Sorting
- **Bubble Sort**: Classical comparison-based array sorting showing adjacent swap traces.
- **Insertion Sort**: Shifts and insertion offsets highlighting sorted versus unsorted elements.
- **Merge Sort**: Divide-and-conquer mapping with auxiliary array writes and interval divisions.
- **Quick Sort**: Lomuto partitioning visualizer with active pivot tracking.

### Searching
- **Linear Search**: Sequential pointer inspections traversing elements.
- **Binary Search**: Logarithmic range-splitting interval tracker (validates and warns if custom input is unsorted).

### Graph
- **BFS**: Breadth-First Search queue traversal overlaying adjacent layers.
- **DFS**: Depth-First Search recursive backtracking stack tracing.
- **Dijkstra**: Single-source shortest path calculator rendering non-negative edge weights and predecessor path overlays.

## Tech Stack

- **Framework**: React 19 (TypeScript)
- **Bundler / Dev Server**: Vite 8
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React
- **Verification Engine**: Node tsx

## Running Locally

To run the application locally on your machine, follow these steps:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the local development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the local address:
   `http://localhost:5173/`

## Production Build

To compile a minified production bundle of the application, run:
```bash
npm run build
```
Production assets will compile to the `dist/` directory, ready to be deployed to standard static hosting providers (such as Vercel, Netlify, Github Pages, or Cloudflare Pages).

## Project Structure

* `/src/algorithms` - Core reusable, framework-independent TypeScript engine logic for all 9 sorting, searching, and graph-traversal algorithms.
* `/src/pages` - Interactive visual workspaces, configuration sidebars, and comparative bench pages (e.g. `VisualizerWorkspace.tsx`, `CompareWorkspace.tsx`).
* `/src/types` - Shared type declarations and payload schemas (e.g. `GraphData`, `VisualEvent`, `AlgorithmRunResult`).
* `/scratch` - Custom automation helper tools and programmatic correctness verification test suites (e.g. `testRunner.ts`).

## Future Improvements

- **Interactive Node Dragging**: Allow nodes to be dragged and rearranged in real-time on the SVG canvas while preserving connections.
- **Save Custom Presets**: Let users save custom graph networks or array datasets to local storage for quick retrieval during comparative benchmarks.
