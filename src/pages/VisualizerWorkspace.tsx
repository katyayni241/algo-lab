import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ALGORITHM_REGISTRY, CATEGORIES } from '../algorithms/metadata';
import { usePlayback } from '../hooks/usePlayback';
import { generateArray } from '../utils/inputGenerator';
import { GRAPH_PRESETS } from '../utils/graphPresets';
import type { InputGenerationType, GraphData } from '../types';
import { Play, Pause, RotateCcw, ArrowRight, ArrowLeft, Settings, SkipForward } from 'lucide-react';

export const VisualizerWorkspace: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'sorting';
  const algorithmParam = searchParams.get('algorithm') || 'bubble-sort';

  // State configurations (Input Control Area)
  const [arraySize, setArraySize] = useState<number>(10);
  const [generationType, setGenerationType] = useState<InputGenerationType>('random');
  const [customArrayText, setCustomArrayText] = useState<string>('45, 12, 85, 32, 60, 23, 77, 9, 51, 93');
  const [useCustomArray, setUseCustomArray] = useState<boolean>(false);
  const [searchTarget, setSearchTarget] = useState<number>(32);

  // Graph state configurations
  const [selectedGraphPreset, setSelectedGraphPreset] = useState<string>('simple-graph');
  const [graphStartNode, setGraphStartNode] = useState<string>('A');

  // Custom Graph builder states (Stage 6 QA requirement)
  const [graphSource, setGraphSource] = useState<'preset' | 'custom'>('preset');
  const [customNodesText, setCustomNodesText] = useState<string>('A, B, C, D, E');
  const [customEdges, setCustomEdges] = useState<{ from: string; to: string; weight: number }[]>([
    { from: 'A', to: 'B', weight: 4 },
    { from: 'A', to: 'C', weight: 2 },
    { from: 'B', to: 'D', weight: 5 },
    { from: 'C', to: 'D', weight: 1 }
  ]);
  const [graphDirected, setGraphDirected] = useState<boolean>(false);
  const [dijkstraTargetNode, setDijkstraTargetNode] = useState<string>('');

  // Frozen applied graph states
  const [appliedGraph, setAppliedGraph] = useState<GraphData | null>(null);
  const [appliedGraphStartNode, setAppliedGraphStartNode] = useState<string>('A');
  const [customGraphError, setCustomGraphError] = useState<string | null>(null);

  // Master input state (Only changed on explicit Apply/Generate)
  const [initialArray, setInitialArray] = useState<number[]>([]);
  const [activeArrayText, setActiveArrayText] = useState<string>('');
  const [isInputModified, setIsInputModified] = useState<boolean>(false);

  // Accessibility Check: Prefers Reduced Motion
  const [reducedMotion] = useState<boolean>(
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  // Scroll refs for scroll-containment auto-scroll
  const consoleLogEndRef = useRef<HTMLDivElement | null>(null);
  const logsContainerRef = useRef<HTMLDivElement | null>(null);

  // Retrieve selected algorithm definition
  const algorithm = useMemo(() => {
    return ALGORITHM_REGISTRY[categoryParam]?.[algorithmParam] || ALGORITHM_REGISTRY.sorting['bubble-sort'];
  }, [categoryParam, algorithmParam]);

  // Handle category and algorithm changes
  const handleCategoryChange = (newCategory: string) => {
    const firstAlgId = Object.keys(ALGORITHM_REGISTRY[newCategory] || {})[0] || '';
    setSearchParams({ category: newCategory, algorithm: firstAlgId });
  };

  const handleAlgorithmChange = (newAlgId: string) => {
    setSearchParams({ category: categoryParam, algorithm: newAlgId });
  };

  // Custom nodes parsed (Stage 6 QA requirement)
  const customNodesList = useMemo(() => {
    return customNodesText
      .split(',')
      .map(n => n.trim())
      .filter(n => n.length > 0);
  }, [customNodesText]);

  // Circle layout node coordinate generator (fits viewport 680x400)
  const activeGraphData = useMemo<GraphData>(() => {
    const nodesCount = customNodesList.length;
    const centerX = 340;
    const centerY = 200;
    const radius = 120;

    const nodes = customNodesList.map((id, idx) => {
      const angle = (idx / nodesCount) * 2 * Math.PI - Math.PI / 2;
      const x = Math.round(centerX + radius * Math.cos(angle));
      const y = Math.round(centerY + radius * Math.sin(angle));
      return { id, label: id, x, y };
    });

    const edges = customEdges
      .filter(e => e.from && e.to)
      .map(e => ({
        source: e.from,
        target: e.to,
        weight: e.weight
      }));

    return {
      nodes,
      edges,
      directed: graphDirected,
      weighted: algorithm.id === 'dijkstra'
    };
  }, [customNodesList, customEdges, graphDirected, algorithm.id]);

  const handleAddEdge = () => {
    setCustomEdges(prev => [...prev, { from: '', to: '', weight: 1 }]);
    setIsInputModified(true);
  };

  const handleRemoveEdge = (idx: number) => {
    setCustomEdges(prev => prev.filter((_, i) => i !== idx));
    setIsInputModified(true);
  };

  const handleUpdateEdge = (idx: number, field: 'from' | 'to' | 'weight', val: any) => {
    setCustomEdges(prev => prev.map((edge, i) => {
      if (i === idx) {
        return { ...edge, [field]: val };
      }
      return edge;
    }));
    setIsInputModified(true);
  };

  const validateCustomGraph = (): string | null => {
    const nodesList = customNodesList;
    if (nodesList.length === 0) {
      return 'Graph requires at least one node.';
    }
    const nodeSet = new Set(nodesList);

    if (!nodeSet.has(graphStartNode)) {
      return `Start/Source node "${graphStartNode}" is not present in your nodes list.`;
    }

    if (algorithm.id === 'dijkstra' && dijkstraTargetNode && !nodeSet.has(dijkstraTargetNode)) {
      return `Target destination node "${dijkstraTargetNode}" is not present in your nodes list.`;
    }

    const seenEdges = new Set<string>();
    for (let i = 0; i < customEdges.length; i++) {
      const edge = customEdges[i];
      if (!edge.from || !edge.to) {
        return `Edge #${i + 1} has missing FROM or TO nodes.`;
      }
      if (!nodeSet.has(edge.from)) {
        return `Edge #${i + 1} references non-existent node "${edge.from}".`;
      }
      if (!nodeSet.has(edge.to)) {
        return `Edge #${i + 1} references non-existent node "${edge.to}".`;
      }
      if (edge.from === edge.to) {
        return `Self-loops are not supported: Edge #${i + 1} (${edge.from} → ${edge.to}).`;
      }

      const pair = graphDirected ? `${edge.from}->${edge.to}` : [edge.from, edge.to].sort().join('-');
      if (seenEdges.has(pair)) {
        return `Duplicate edge detected: Edge #${i + 1} (${edge.from} — ${edge.to}).`;
      }
      seenEdges.add(pair);

      if (algorithm.id === 'dijkstra') {
        if (edge.weight === undefined || edge.weight === null || isNaN(edge.weight) || String(edge.weight).trim() === '') {
          return `DIJKSTRA INPUT ERROR — Edge ${edge.from} → ${edge.to} has a missing or invalid weight.`;
        }
        const w = Number(edge.weight);
        if (w < 0) {
          return `DIJKSTRA INPUT ERROR — Edge ${edge.from} → ${edge.to} has weight ${w}. Dijkstra requires non-negative edge weights.`;
        }
      }
    }
    return null;
  };

  const handleApplyGraph = () => {
    const err = validateCustomGraph();
    if (err) {
      setCustomGraphError(err);
      setAppliedGraph(null);
      setIsInputModified(true);
    } else {
      setCustomGraphError(null);
      setAppliedGraph(activeGraphData);
      setAppliedGraphStartNode(graphStartNode);
      setIsInputModified(false);
    }
  };

  // Re-generate dataset array (Triggered on explicit button clicks)
  const handleGenerateInput = () => {
    const base = generateArray(generationType, { size: arraySize });
    setCustomArrayText(base.join(', '));
    // Apply automatically on generate to keep workflow fast
    setInitialArray(base);
    setActiveArrayText(base.join(', '));
    setIsInputModified(false);
  };

  // Apply custom array input (Explicit Apply button)
  const handleApplyInput = () => {
    setIsInputModified(false);
    if (useCustomArray) {
      try {
        const parsed = customArrayText
          .split(',')
          .map(val => parseInt(val.trim(), 10))
          .filter(val => !isNaN(val));
        if (parsed.length > 0) {
          // Cap custom array size to protect render threads
          if (parsed.length > 35) {
            alert('Custom arrays are limited to 35 elements for visualizer clarity.');
            const capped = parsed.slice(0, 35);
            setInitialArray(capped);
            setCustomArrayText(capped.join(', '));
            setActiveArrayText(capped.join(', '));
          } else {
            setInitialArray(parsed);
            setActiveArrayText(parsed.join(', '));
          }
        }
      } catch (err) {
        alert('Invalid comma-separated format.');
      }
    } else {
      handleGenerateInput();
    }
  };

  // Reset inputs back to active loaded array
  const handleResetInput = () => {
    setIsInputModified(false);
    if (useCustomArray) {
      setCustomArrayText(activeArrayText);
    } else {
      handleGenerateInput();
    }
  };

  // Generate initial datasets once on load
  useEffect(() => {
    if (algorithm.requirements.inputKind === 'array') {
      const type = categoryParam === 'searching' ? 'sorted' : 'random';
      setGenerationType(type);
      const base = generateArray(type, { size: arraySize });
      setInitialArray(base);
      setCustomArrayText(base.join(', '));
      setActiveArrayText(base.join(', '));
      setIsInputModified(false);
    }
  }, [categoryParam, algorithmParam]);

  // Load graph preset / custom starting node defaults when preset, source, or custom nodes change
  useEffect(() => {
    if (algorithm.requirements.inputKind === 'graph') {
      if (graphSource === 'preset') {
        const preset = GRAPH_PRESETS[selectedGraphPreset];
        if (preset) {
          setAppliedGraph(preset.data);
          if (preset.data.nodes.length > 0) {
            setGraphStartNode(preset.data.nodes[0].id);
            setAppliedGraphStartNode(preset.data.nodes[0].id);
          }
          setCustomGraphError(null);
          setIsInputModified(false);
        }
      } else {
        const list = customNodesList;
        if (list.length > 0) {
          if (!list.includes(graphStartNode)) {
            setGraphStartNode(list[0]);
          }
        }
        setCustomGraphError(null);
        setIsInputModified(true); // Edit state triggers for custom inputs
      }
    }
  }, [selectedGraphPreset, algorithmParam, graphSource, customNodesText]);

  // Compute visual event trace for playback (Real telemetry only)
  const { events, stats, error } = useMemo(() => {
    if (algorithm.requirements.inputKind === 'graph') {
      if (customGraphError) {
        return { events: [], stats: { executionTime: 0, comparisons: 0, swaps: 0, updates: 0, operations: 0 }, error: customGraphError };
      }
      if (!appliedGraph) {
        return { events: [], stats: { executionTime: 0, comparisons: 0, swaps: 0, updates: 0, operations: 0 }, error: 'Graph not applied. Click "Apply Graph" to build execution trace.' };
      }
      const res = algorithm.run({ graph: appliedGraph, startNode: appliedGraphStartNode });
      return { events: res.events, stats: res.stats, error: res.error };
    } else {
      if (initialArray.length === 0) return { events: [], stats: { executionTime: 0, comparisons: 0, swaps: 0, updates: 0, operations: 0 }, error: undefined };
      
      let dataset = [...initialArray];
      // Do NOT silently sort custom inputs for binary search.
      if (algorithm.requirements.requiresSortedInput && !useCustomArray) {
        dataset = [...initialArray].sort((a, b) => a - b);
      }

      let res;
      if (algorithm.requirements.requiresTarget) {
        res = algorithm.run({ array: dataset, target: searchTarget });
      } else {
        res = algorithm.run(dataset);
      }
      return { events: res.events, stats: res.stats, error: res.error };
    }
  }, [algorithm, initialArray, searchTarget, appliedGraph, appliedGraphStartNode, useCustomArray, customGraphError]);

  // Hook playback engine
  const {
    currentStep,
    isPlaying,
    speed,
    play,
    pause,
    next,
    prev,
    reset,
    setStep,
    setSpeed
  } = usePlayback(events.length);

  // Reset timeline when source events change
  useEffect(() => {
    reset();
  }, [events]);

  // Keyboard shortcut triggers for synchronized play/pause, step next/prev, and restart
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (events.length > 1 && !error) {
          if (isPlaying) pause();
          else play();
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.code === 'KeyR' || e.code === 'Escape') {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, events, error, play, pause, next, prev, reset]);

  // Auto scroll console debugger window to active trace line (No scroll jacking)
  useEffect(() => {
    const container = logsContainerRef.current;
    if (container && isPlaying) {
      const activeElement = container.querySelector('[data-active="true"]');
      if (activeElement) {
        const containerRect = container.getBoundingClientRect();
        const elemRect = activeElement.getBoundingClientRect();
        const isVisible = (
          elemRect.top >= containerRect.top &&
          elemRect.bottom <= containerRect.bottom
        );
        if (!isVisible) {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  }, [currentStep, isPlaying]);

  // Derive graph highlight status for nodes and edges at step k
  const derivedGraphState = useMemo(() => {
    if (algorithm.requirements.inputKind !== 'graph' || events.length === 0 || error || isInputModified) return null;

    const visitedNodes = new Set<string>();
    const traversedEdges = new Set<string>();
    const currentEvent = events[currentStep];

    for (let s = 0; s <= currentStep; s++) {
      const ev = events[s];
      if (ev && (ev.type === 'VISIT' || ev.type === 'MARK_SORTED' || ev.type === 'RELAX_EDGE')) {
        ev.nodeIds?.forEach(id => visitedNodes.add(id));
        ev.edgeIds?.forEach(edge => traversedEdges.add(`${edge[0]}-${edge[1]}`));
      }
    }

    return {
      visitedNodes,
      traversedEdges,
      activeNodes: currentEvent?.nodeIds || [],
      activeEdges: currentEvent?.edgeIds || [],
      currentType: currentEvent?.type
    };
  }, [categoryParam, events, currentStep, algorithm, error]);

  // BFS Queue telemetry inspector
  const bfsQueue = useMemo(() => {
    if (algorithm.id !== 'bfs' || events.length === 0 || error) return [];
    const q: string[] = [graphStartNode];
    const visitedSet = new Set<string>([graphStartNode]);

    for (let s = 1; s <= currentStep; s++) {
      const ev = events[s];
      if (ev.type === 'SELECT' && ev.nodeIds && ev.nodeIds.length > 0) {
        const idx = q.indexOf(ev.nodeIds[0]);
        if (idx !== -1) q.splice(idx, 1);
      } else if (ev.type === 'VISIT' && ev.nodeIds && ev.nodeIds.length > 0) {
        ev.nodeIds.forEach(nid => {
          if (!visitedSet.has(nid)) {
            visitedSet.add(nid);
            q.push(nid);
          }
        });
      }
    }
    return q;
  }, [algorithm, events, currentStep, graphStartNode, error]);

  // DFS Stack path trace inspector
  const dfsStack = useMemo(() => {
    if (algorithm.id !== 'dfs' || events.length === 0 || error) return [];
    const stack: string[] = [graphStartNode];

    for (let s = 1; s <= currentStep; s++) {
      const ev = events[s];
      if (ev.type === 'VISIT' && ev.nodeIds && ev.nodeIds.length > 0) {
        if (!stack.includes(ev.nodeIds[0])) {
          stack.push(ev.nodeIds[0]);
        }
      } else if (ev.type === 'HIGHLIGHT' && ev.description.includes('Backtrack') && ev.nodeIds && ev.nodeIds.length > 0) {
        const node = ev.nodeIds[0];
        const idx = stack.indexOf(node);
        if (idx !== -1) {
          stack.splice(idx + 1);
        }
      }
    }
    return stack;
  }, [algorithm, events, currentStep, graphStartNode, error]);

  // Dijkstra tentative distance states inspector
  const dijkstraDistances = useMemo(() => {
    if (algorithm.id !== 'dijkstra' || events.length === 0 || error) return {};
    const dists: Record<string, number> = {};
    activeGraphData.nodes.forEach(n => {
      dists[n.id] = Infinity;
    });
    dists[graphStartNode] = 0;

    for (let s = 1; s <= currentStep; s++) {
      const ev = events[s];
      if (ev.type === 'UPDATE' && ev.nodeIds && ev.nodeIds.length > 0 && ev.metadata) {
        dists[ev.nodeIds[0]] = ev.metadata.newDistance;
      }
    }
    return dists;
  }, [algorithm, events, currentStep, activeGraphData, graphStartNode, error]);

  // Dijkstra path predecessors tracker (Stage 6 QA requirement)
  const dijkstraPrevious = useMemo(() => {
    if (algorithm.id !== 'dijkstra' || events.length === 0 || error) return {};
    const prev: Record<string, string | null> = {};
    activeGraphData.nodes.forEach(n => {
      prev[n.id] = null;
    });

    for (let s = 1; s <= currentStep; s++) {
      const ev = events[s];
      if (ev.type === 'UPDATE' && ev.nodeIds && ev.nodeIds.length > 0 && ev.metadata) {
        prev[ev.nodeIds[0]] = ev.metadata.prevNode;
      }
    }
    return prev;
  }, [algorithm, events, currentStep, activeGraphData, error]);

  // Dijkstra final path node list re-constructor (Stage 6 QA requirement)
  const dijkstraPath = useMemo<string[]>(() => {
    if (algorithm.id !== 'dijkstra' || !dijkstraTargetNode || events.length === 0 || currentStep !== events.length - 1 || error) {
      return [];
    }
    const path: string[] = [];
    let curr: string | null = dijkstraTargetNode;
    while (curr !== null) {
      path.push(curr);
      if (curr === graphStartNode) break;
      curr = dijkstraPrevious[curr] || null;
    }
    if (path[path.length - 1] !== graphStartNode) return []; // Unreachable
    return path.reverse();
  }, [algorithm.id, dijkstraTargetNode, events, currentStep, graphStartNode, dijkstraPrevious, error]);

  const isPathEdge = useMemo(() => {
    if (dijkstraPath.length === 0) return () => false;
    const pathEdges = new Set<string>();
    for (let i = 0; i < dijkstraPath.length - 1; i++) {
      pathEdges.add(`${dijkstraPath[i]}-${dijkstraPath[i+1]}`);
      pathEdges.add(`${dijkstraPath[i+1]}-${dijkstraPath[i]}`);
    }
    return (src: string, tgt: string) => pathEdges.has(`${src}-${tgt}`);
  }, [dijkstraPath]);

  // Calculate dynamic input profile statistics
  const inputProfile = useMemo(() => {
    if (algorithm.requirements.inputKind !== 'array' || initialArray.length === 0) return null;
    const uniqueValues = new Set(initialArray).size;
    return {
      size: initialArray.length,
      distribution: useCustomArray ? 'Custom Input' : generationType,
      unique: uniqueValues,
      duplicates: initialArray.length - uniqueValues,
      min: Math.min(...initialArray),
      max: Math.max(...initialArray)
    };
  }, [initialArray, generationType, useCustomArray]);

  // Compute percentage progress ratio
  const progressRatio = events.length > 0 ? (currentStep + 1) / events.length : 0;

  // Resolve current active event details
  const activeEvent = events[currentStep];

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-[calc(100dvh-81px)] lg:h-[calc(100dvh-81px)] min-h-0 w-full overflow-hidden select-none text-[#f1f3f5] lg:pb-[140px] relative">
      
      {/* ----------------- LEFT SIDEBAR: CONFIGS & DETAILS ----------------- */}
      <aside className="w-full lg:w-80 lg:h-full bg-[#0d0f12] border-r border-[#1e242e] flex flex-col shrink-0 max-h-[35vh] lg:max-h-full overflow-y-auto">
        
        {/* Workspace selector */}
        <div className="p-4 border-b border-[#1e242e]">
          <h2 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2.5 flex items-center gap-1.5 font-bold">
            <Settings size={12} className="text-[#d97706]" />
            WORKSPACE_INSPECTOR
          </h2>
          <div className="flex flex-col gap-2.5">
            <div>
              <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Category</label>
              <select
                value={categoryParam}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full bg-[#060709] border border-[#1e242e] hover:border-[#3b485c] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none transition-all"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Target Algorithm</label>
              <select
                value={algorithmParam}
                onChange={(e) => handleAlgorithmChange(e.target.value)}
                className="w-full bg-[#060709] border border-[#1e242e] hover:border-[#3b485c] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none transition-all"
              >
                {Object.values(ALGORITHM_REGISTRY[categoryParam] || {}).map(alg => (
                  <option key={alg.id} value={alg.id}>{alg.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Input Control Area */}
        <div className="p-4 border-b border-[#1e242e] flex flex-col gap-3.5">
          <div className="flex justify-between items-center">
            <h3 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] font-bold">
              DATASET_INSPECTOR
            </h3>
            <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border ${
              isInputModified
                ? 'bg-[#d97706]/10 border-[#d97706]/35 text-[#d97706] animate-pulse'
                : 'bg-[#10b981]/10 border-[#10b981]/35 text-[#10b981]'
            }`}>
              {isInputModified ? 'MODIFIED' : 'READY'}
            </span>
          </div>

          {algorithm.requirements.inputKind === 'array' ? (
            <>
              {/* Custom vs Generated Array Source Toggle */}
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-mono uppercase text-[#8e9aab]">Input Source</label>
                <div className="flex bg-[#060709] border border-[#1e242e] rounded p-0.5">
                  <button
                    type="button"
                    onClick={() => { setUseCustomArray(true); setIsInputModified(true); }}
                    className={`flex-1 py-1 text-center text-[9px] font-mono uppercase rounded transition-all ${
                      useCustomArray
                        ? 'bg-[#1e242e] text-[#d97706] font-bold'
                        : 'text-[#8e9aab] hover:text-white'
                    }`}
                  >
                    Custom Input
                  </button>
                  <button
                    type="button"
                    onClick={() => { setUseCustomArray(false); setIsInputModified(true); }}
                    className={`flex-1 py-1 text-center text-[9px] font-mono uppercase rounded transition-all ${
                      !useCustomArray
                        ? 'bg-[#1e242e] text-[#d97706] font-bold'
                        : 'text-[#8e9aab] hover:text-white'
                    }`}
                  >
                    Auto-Generated
                  </button>
                </div>
              </div>

              {!useCustomArray ? (
                <div className="flex flex-col gap-3">
                  <div>
                    <div className="flex justify-between text-[9px] font-mono uppercase text-[#8e9aab] mb-1">
                      <span>Size (Count)</span>
                      <span className="text-[#d97706] font-bold">{arraySize}</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="30"
                      value={arraySize}
                      onChange={(e) => { setArraySize(parseInt(e.target.value, 10)); setIsInputModified(true); }}
                      className="w-full accent-[#d97706] bg-[#1e242e] h-1 rounded cursor-pointer"
                    />
                    <span className="text-[8px] font-mono text-[#536071] block mt-0.5">Recommended max size is 30 for screen layouts.</span>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Dataset Profile</label>
                    <select
                      value={generationType}
                      onChange={(e) => { setGenerationType(e.target.value as InputGenerationType); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      <option value="random">Random Profile</option>
                      <option value="sorted">Sorted Profile</option>
                      <option value="reverse">Reverse Profile</option>
                      <option value="nearly-sorted">Nearly Sorted Profile</option>
                      <option value="few-unique">Duplicate Heavy Profile</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Comma values list</label>
                  <input
                    type="text"
                    id="custom-array-input"
                    value={customArrayText}
                    onChange={(e) => { setCustomArrayText(e.target.value); setIsInputModified(true); }}
                    className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#3b485c]"
                    placeholder="e.g. 45, 12, 85, 32"
                  />
                </div>
              )}

              {/* Target search values */}
              {algorithm.requirements.requiresTarget && (
                <div>
                  <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Search Target Key</label>
                  <input
                    type="number"
                    value={searchTarget}
                    onChange={(e) => { setSearchTarget(parseInt(e.target.value, 10)); setIsInputModified(true); }}
                    className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#3b485c]"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleApplyInput}
                  className="flex-1 py-1.5 bg-[#d97706]/10 border border-[#d97706]/30 hover:bg-[#d97706] hover:text-black font-semibold text-[10px] font-mono uppercase tracking-wider rounded transition-all"
                >
                  Apply
                </button>
                <button
                  onClick={handleResetInput}
                  className="flex-1 py-1.5 bg-[#12151c] border border-[#1e242e] hover:bg-[#1a202c] text-[#8e9aab] hover:text-white text-[10px] font-mono uppercase tracking-wider rounded transition-all"
                >
                  Reset
                </button>
              </div>
            </>
          ) : (
            // Graph Input Source Toggle (Stage 6 QA requirement)
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-mono uppercase text-[#8e9aab]">Graph Source</label>
                <div className="flex bg-[#060709] border border-[#1e242e] rounded p-0.5">
                  <button
                    type="button"
                    onClick={() => { setGraphSource('custom'); setIsInputModified(true); }}
                    className={`flex-1 py-1 text-center text-[9px] font-mono uppercase rounded transition-all ${
                      graphSource === 'custom'
                        ? 'bg-[#1e242e] text-[#d97706] font-bold'
                        : 'text-[#8e9aab] hover:text-white'
                    }`}
                  >
                    Custom Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => { setGraphSource('preset'); setIsInputModified(true); }}
                    className={`flex-1 py-1 text-center text-[9px] font-mono uppercase rounded transition-all ${
                      graphSource === 'preset'
                        ? 'bg-[#1e242e] text-[#d97706] font-bold'
                        : 'text-[#8e9aab] hover:text-white'
                    }`}
                  >
                    Generated Graph
                  </button>
                </div>
              </div>

              {graphSource === 'preset' ? (
                // Preset Dropdown
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Graph Presets</label>
                    <select
                      value={selectedGraphPreset}
                      onChange={(e) => setSelectedGraphPreset(e.target.value)}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      <option value="simple-graph">Simple Loop Graph (4 Nodes)</option>
                      <option value="wide-graph">Wide Tree Network (6 Nodes)</option>
                      <option value="deep-graph">Deep Path Chain (6 Nodes)</option>
                      <option value="disconnected-graph">Disconnected Graph (5 Nodes)</option>
                      <option value="weighted-graph">Weighted Loop Network (6 Nodes)</option>
                      <option value="dense-graph">Dense Clique (5 Nodes)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Start Node</label>
                    <select
                      value={graphStartNode}
                      onChange={(e) => { setGraphStartNode(e.target.value); setAppliedGraphStartNode(e.target.value); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      {GRAPH_PRESETS[selectedGraphPreset]?.data.nodes.map(n => (
                        <option key={n.id} value={n.id}>Node {n.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                // Custom Graph Builder (Stage 6 QA requirement)
                <div className="flex flex-col gap-3 select-text">
                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Custom Nodes (Commas)</label>
                    <input
                      type="text"
                      value={customNodesText}
                      onChange={(e) => { setCustomNodesText(e.target.value); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
                      placeholder="e.g. A, B, C, D"
                    />
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <span className="text-[9px] font-mono uppercase text-[#8e9aab]">Directed Path Layout</span>
                    <input
                      type="checkbox"
                      checked={graphDirected}
                      onChange={(e) => { setGraphDirected(e.target.checked); setIsInputModified(true); }}
                      className="rounded border-[#1e242e] bg-[#060709] text-[#d97706] focus:ring-0 focus:ring-offset-0 w-3 h-3"
                    />
                  </div>

                  {/* Edges List Dynamic Builder Grid */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-mono uppercase text-[#8e9aab] block">Edges list (FROM &rarr; TO)</span>
                    <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                      {customEdges.map((edge, idx) => (
                        <div key={idx} className="flex gap-1 items-center">
                          <select
                            value={edge.from}
                            onChange={(e) => handleUpdateEdge(idx, 'from', e.target.value)}
                            className="flex-1 bg-[#060709] border border-[#1e242e] rounded px-1 py-0.5 text-xs text-white"
                          >
                            <option value="">From</option>
                            {customNodesList.map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                          <span className="text-[#536071] text-[10px] shrink-0">&rarr;</span>
                          <select
                            value={edge.to}
                            onChange={(e) => handleUpdateEdge(idx, 'to', e.target.value)}
                            className="flex-1 bg-[#060709] border border-[#1e242e] rounded px-1 py-0.5 text-xs text-white"
                          >
                            <option value="">To</option>
                            {customNodesList.map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                          {algorithm.id === 'dijkstra' && (
                            <input
                              type="number"
                              min="0"
                              value={isNaN(edge.weight) ? '' : edge.weight}
                              onChange={(e) => handleUpdateEdge(idx, 'weight', parseInt(e.target.value, 10))}
                              className="w-10 bg-[#060709] border border-[#1e242e] rounded px-1 py-0.5 text-xs text-white text-center"
                              placeholder="Wt"
                            />
                          )}
                          <button
                            onClick={() => handleRemoveEdge(idx)}
                            className="p-1 bg-[#e11d48]/10 hover:bg-[#e11d48]/25 text-[#e11d48] rounded text-[10px]"
                            title="Remove Edge"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={handleAddEdge}
                      className="w-full py-1 mt-1 border border-dashed border-[#1e242e] hover:border-[#3b485c] text-[#8e9aab] hover:text-white rounded text-[10px] uppercase font-mono"
                    >
                      + Add Edge
                    </button>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Start / Source Node</label>
                    <select
                      value={graphStartNode}
                      onChange={(e) => { setGraphStartNode(e.target.value); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
                    >
                      {customNodesList.map(n => (
                        <option key={n} value={n}>Node {n}</option>
                      ))}
                    </select>
                  </div>

                  {algorithm.id === 'dijkstra' && (
                    <div>
                      <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Target Node (Path Highlight)</label>
                      <select
                        value={dijkstraTargetNode}
                        onChange={(e) => { setDijkstraTargetNode(e.target.value); setIsInputModified(true); }}
                        className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
                      >
                        <option value="">None (Compute All)</option>
                        {customNodesList.map(n => (
                          <option key={n} value={n}>Node {n}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={handleApplyGraph}
                      className="flex-1 py-1.5 bg-[#d97706]/10 border border-[#d97706]/30 hover:bg-[#d97706] hover:text-black font-semibold text-[10px] font-mono uppercase tracking-wider rounded transition-all"
                    >
                      Apply Graph
                    </button>
                    <button
                      onClick={() => {
                        setCustomNodesText('A, B, C, D, E');
                        setCustomEdges([
                          { from: 'A', to: 'B', weight: 4 },
                          { from: 'A', to: 'C', weight: 2 },
                          { from: 'B', to: 'D', weight: 5 },
                          { from: 'C', to: 'D', weight: 1 }
                        ]);
                        setGraphDirected(false);
                        setDijkstraTargetNode('');
                        setAppliedGraph(null);
                        setIsInputModified(true);
                        setCustomGraphError(null);
                      }}
                      className="flex-1 py-1.5 bg-[#12151c] border border-[#1e242e] hover:bg-[#1a202c] text-[#8e9aab] hover:text-white text-[10px] font-mono uppercase tracking-wider rounded transition-all"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              )}

              {/* Dijkstra Preset Target Node selection option */}
              {graphSource === 'preset' && algorithm.id === 'dijkstra' && (
                <div>
                  <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Target Node (Path Highlight)</label>
                  <select
                    value={dijkstraTargetNode}
                    onChange={(e) => { setDijkstraTargetNode(e.target.value); setIsInputModified(true); }}
                    className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
                  >
                    <option value="">None (Compute All)</option>
                    {GRAPH_PRESETS[selectedGraphPreset]?.data.nodes.map(n => (
                      <option key={n.id} value={n.id}>Node {n.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input Characteristics Profile */}
        {inputProfile && (
          <div className="p-4 border-b border-[#1e242e]">
            <h3 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2.5 font-bold">
              INPUT_PROFILE_METRICS
            </h3>
            <div className="bg-[#060709] border border-[#1e242e] rounded p-3 flex flex-col gap-1.5 select-text">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8e9aab]">Distribution:</span>
                <span className="text-white capitalize">{inputProfile.distribution}</span>
              </div>
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8e9aab]">Unique Items:</span>
                <span className="text-white">{inputProfile.unique}</span>
              </div>
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8e9aab]">Duplicates:</span>
                <span className="text-white">{inputProfile.duplicates}</span>
              </div>
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8e9aab]">Min Val:</span>
                <span className="text-white">{inputProfile.min}</span>
              </div>
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8e9aab]">Max Val:</span>
                <span className="text-white">{inputProfile.max}</span>
              </div>
            </div>
          </div>
        )}

        {/* Complexity Envelope panel */}
        <div className="p-4 select-text">
          <h3 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2.5 font-bold">
            THEORETICAL_COMPLEXITIES
          </h3>
          <div className="bg-[#060709] border border-[#1e242e] rounded p-3 flex flex-col gap-1.5 font-mono text-[10px]">
            <div className="flex justify-between border-b border-[#1e242e]/40 pb-1">
              <span className="text-[#8e9aab]">Best Case Time:</span>
              <span className="text-[#10b981] font-bold">{algorithm.timeComplexity.best}</span>
            </div>
            <div className="flex justify-between border-b border-[#1e242e]/40 pb-1">
              <span className="text-[#8e9aab]">Average Time:</span>
              <span className="text-[#d97706] font-bold">{algorithm.timeComplexity.average}</span>
            </div>
            <div className="flex justify-between border-b border-[#1e242e]/40 pb-1">
              <span className="text-[#8e9aab]">Worst Case Time:</span>
              <span className="text-[#e11d48] font-bold">{algorithm.timeComplexity.worst}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8e9aab]">Space Complexity:</span>
              <span className="text-[#0ea5e9] font-bold">{algorithm.spaceComplexity}</span>
            </div>
          </div>
        </div>

      </aside>

      {/* ----------------- MIDDLE AREA: CANVAS & PLAYBACK ----------------- */}
      <section className="flex-1 flex flex-col min-h-0 bg-[#060709] border-r border-[#1e242e]">
        
        {/* A. Algorithm Header */}
        <div className="bg-[#0d0f12] border-b border-[#1e242e] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 flex flex-col gap-1 select-text">
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-mono px-1.5 py-0.5 bg-[#1e242e] text-[#8e9aab] rounded uppercase tracking-wider">
                {algorithm.category}
              </span>
              <h2 className="text-base font-extrabold text-white tracking-tight uppercase">
                {algorithm.name}
              </h2>
            </div>
            <p className="text-[#8e9aab] text-xs leading-relaxed max-w-2xl">
              {algorithm.description}
            </p>
          </div>

          {/* Current execution state */}
          <div className="flex items-center shrink-0">
            <span className="text-[9px] font-mono uppercase tracking-wider text-[#8e9aab] mr-2">STATE:</span>
            <div className="flex items-center gap-1.5 bg-[#060709] border border-[#1e242e] px-2.5 py-1 rounded">
              <span className={`w-1.5 h-1.5 rounded-full ${
                error
                  ? 'bg-[#e11d48]'
                  : currentStep === events.length - 1 && events.length > 0
                  ? 'bg-[#10b981]'
                  : isPlaying
                  ? 'bg-[#d97706] animate-pulse'
                  : 'bg-[#536071]'
              }`}></span>
              <span className="text-[9px] font-mono text-white uppercase font-bold">
                {error
                  ? 'ERR_HALT'
                  : currentStep === events.length - 1 && events.length > 0
                  ? 'COMPLETED'
                  : isPlaying
                  ? 'RUNNING'
                  : 'PAUSED'}
              </span>
            </div>
          </div>
        </div>

        {/* D. Timeline Slider scrubber track bar */}
        {events.length > 1 && !error && (
          <div className="bg-[#0d0f12]/35 border-b border-[#1e242e] px-5 py-2.5 flex items-center gap-4">
            <span className="text-[9px] font-mono text-[#8e9aab] uppercase whitespace-nowrap">Timeline scrubber:</span>
            <input
              type="range"
              min="0"
              max={events.length - 1}
              value={currentStep}
              onChange={(e) => setStep(parseInt(e.target.value, 10))}
              disabled={isInputModified}
              className={`flex-1 accent-[#d97706] bg-[#1e242e] h-1 rounded cursor-pointer ${isInputModified ? 'opacity-20 cursor-not-allowed' : ''}`}
            />
            <span className="text-[10px] font-mono text-white whitespace-nowrap bg-[#0d0f12] border border-[#1e242e] px-1.5 py-0.5 rounded">
              Step {currentStep + 1} / {events.length}
            </span>
          </div>
        )}

        {/* C. INTERACTIVE VISUALIZATION AREA */}
        <div className="flex-1 p-6 relative flex items-center justify-center overflow-auto grid-bg border-b border-[#1e242e] min-h-[300px]">
          {error ? (
            <div className="max-w-md bg-[#e11d48]/10 border border-[#e11d48]/30 rounded p-6 flex flex-col gap-4 text-center select-text">
              <div className="w-12 h-12 rounded-full bg-[#e11d48]/20 border border-[#e11d48]/40 text-[#e11d48] flex items-center justify-center mx-auto text-xl font-bold font-mono">
                !
              </div>
              <div className="flex flex-col gap-1.5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Engine Verification Warning</h4>
                <p className="text-xs text-[#e11d48] leading-relaxed font-semibold">{error}</p>
                {algorithm.id === 'binary-search' && useCustomArray && (
                  <p className="text-[11px] text-[#8e9aab] mt-2">
                    Binary Search requires a sorted array. Use the **Profile Selection** to generate sorted values, or edit the custom array fields.
                  </p>
                )}
              </div>
              <button
                onClick={handleResetInput}
                className="mx-auto px-4 py-1.5 bg-[#12151c] border border-[#1e242e] hover:bg-[#1e242e] text-[#f1f3f5] hover:text-white text-[10px] font-mono uppercase tracking-wider rounded transition-all"
              >
                Sort / Reset Array
              </button>
            </div>
          ) : events.length === 0 ? (
            <div className="text-center font-mono text-xs text-[#536071]">
              Awaiting dataset inputs to stream simulation state...
            </div>
          ) : algorithm.requirements.inputKind === 'array' ? (
            /* Render Array visualizer for Sorting and Searching */
            algorithm.category === 'searching' ? (
              /* Searching Visualizer Language (Separate from sorting) */
              <div className="flex flex-col gap-6 items-center w-full max-w-xl">
                {/* Search Header state indicators */}
                <div className="bg-[#0d0f12] border border-[#1e242e] p-3 rounded w-full flex items-center justify-between text-[10px] font-mono select-text">
                  <span className="text-[#8e9aab]">Target Value: <strong className="text-white font-bold">{searchTarget}</strong></span>
                  {activeEvent && (
                    <span className="text-[#8e9aab]">
                      Step details: <strong className="text-[#d97706] uppercase">{activeEvent.type}</strong>
                    </span>
                  )}
                </div>

                {/* Inspect status text */}
                {activeEvent && activeEvent.type === 'COMPARE' && activeEvent.indices && (
                  <div className="text-xs font-mono text-center">
                    Inspecting index <span className="text-[#d97706] font-bold font-mono-tech">{activeEvent.indices[0]}</span>: value{' '}
                    <span className="text-[#d97706] font-bold font-mono-tech">
                      {activeEvent.values ? activeEvent.values[activeEvent.indices[0]] : initialArray[activeEvent.indices[0]]}
                    </span>{' '}
                    vs Target <span className="text-white font-bold font-mono-tech">{searchTarget}</span>
                  </div>
                )}

                {/* Array rendering */}
                <div className="flex items-end justify-center gap-2 max-w-full h-40">
                  {(activeEvent?.values || initialArray).map((value, idx) => {
                    const isInspecting = activeEvent?.indices?.includes(idx);
                    const currentType = activeEvent?.type;
                    
                    // Binary search boundaries highlight
                    let lowBound = -1;
                    let highBound = -1;
                    if (algorithm.id === 'binary-search' && activeEvent?.metadata) {
                      lowBound = activeEvent.metadata.low;
                      highBound = activeEvent.metadata.high;
                    }

                    // Determine index highlights for search space
                    const isOutsideSearchSpace = algorithm.id === 'binary-search' && 
                      (lowBound !== -1 && highBound !== -1) && 
                      (idx < lowBound || idx > highBound);

                    let itemColor = 'bg-[#12151c] border-[#1e242e] text-[#8e9aab]'; // Default state
                    let scaleClass = 'scale-100';

                    if (isOutsideSearchSpace) {
                      itemColor = 'bg-[#060709]/40 border-[#1e242e]/30 text-[#536071] opacity-25'; // Eliminated/discarded region
                    } else if (isInspecting) {
                      scaleClass = 'scale-110 -translate-y-1.5';
                      if (currentType === 'COMPARE') {
                        itemColor = 'bg-[#d97706]/20 border-[#d97706] text-[#d97706] font-bold';
                      } else if (currentType === 'SELECT') {
                        itemColor = 'bg-[#0ea5e9]/20 border-[#0ea5e9] text-[#0ea5e9] font-bold'; // Mid element
                      } else if (currentType === 'FOUND') {
                        itemColor = 'bg-[#10b981]/25 border-[#10b981] text-[#10b981] font-bold ring-2 ring-[#10b981]/30';
                      }
                    } else if (currentType === 'VISIT' && activeEvent?.indices?.includes(idx)) {
                      // Eliminated/discarded in this step
                      itemColor = 'bg-[#e11d48]/5 border-[#e11d48]/20 text-[#536071] opacity-40';
                    }

                    return (
                      <div key={idx} className={`flex-1 flex flex-col items-center gap-1.5 min-w-[20px] max-w-[45px] ${reducedMotion ? '' : 'transition-all duration-300'} ${scaleClass}`}>
                        {/* LOW / MID / HIGH Tags for Binary Search */}
                        {algorithm.id === 'binary-search' && activeEvent?.metadata && (
                          <div className="h-4 flex items-center justify-center text-[8px] font-mono font-bold uppercase select-none">
                            {idx === activeEvent.metadata.mid && <span className="text-[#0ea5e9]">MID</span>}
                            {idx === activeEvent.metadata.low && idx !== activeEvent.metadata.mid && <span className="text-[#10b981]">LOW</span>}
                            {idx === activeEvent.metadata.high && idx !== activeEvent.metadata.mid && <span className="text-[#e11d48]">HIGH</span>}
                          </div>
                        )}
                        <span className="text-[10px] font-mono-tech">{value}</span>
                        <div className={`w-full h-12 rounded border flex items-center justify-center text-xs font-mono ${reducedMotion ? '' : 'transition-all duration-300'} ${itemColor}`}>
                          {value}
                        </div>
                        <span className="text-[9px] font-mono text-[#536071]">{idx}</span>
                      </div>
                    );
                })}
              </div>
            </div>
          ) : (
            /* Sorting Visualizer Language (Vertical bars with active highlights) */
            <div className="flex items-end justify-center gap-1.5 max-w-full h-80 px-4">
              {(activeEvent?.values || initialArray).map((value, idx) => {
                const isHighlighted = activeEvent?.indices?.includes(idx);
                const currentType = activeEvent?.type;
                const isComplete = currentStep === events.length - 1;

                // Resolve visual states based on actual events
                let barColor = 'bg-[#12151c] border-[#1e242e] text-[#8e9aab]';
                let barScale = 'scale-100';

                if (isHighlighted) {
                  barScale = 'scale-105';
                  if (currentType === 'COMPARE') {
                    barColor = 'bg-[#d97706]/20 border-[#d97706] text-[#d97706]'; // Comparing
                  } else if (currentType === 'SWAP') {
                    barColor = 'bg-[#e11d48]/25 border-[#e11d48] text-[#e11d48]'; // Swapping
                  } else if (currentType === 'SELECT') {
                    barColor = 'bg-[#0ea5e9]/25 border-[#0ea5e9] text-[#0ea5e9]'; // Pivot/Key Selection
                  } else if (currentType === 'UPDATE') {
                    barColor = 'bg-[#6366f1]/25 border-[#6366f1] text-[#6366f1]'; // Shifts / Merge writes
                  } else if (currentType === 'MARK_SORTED') {
                    barColor = 'bg-[#10b981]/25 border-[#10b981] text-[#10b981]'; // Sorted
                  }
                } else if (isComplete || (currentType === 'MARK_SORTED' && activeEvent?.indices?.includes(idx))) {
                  barColor = 'bg-[#10b981]/15 border-[#10b981]/40 text-[#10b981]';
                }

                return (
                  <div key={idx} className={`flex-1 flex flex-col items-center gap-2 min-w-[12px] max-w-[45px] ${reducedMotion ? '' : 'transition-all duration-300'} ${barScale}`}>
                    <span className="text-[9px] font-mono-tech">{value}</span>
                    <div
                      className={`w-full rounded-sm border ${reducedMotion ? '' : 'transition-all duration-300'} ${barColor}`}
                      style={{ height: `${value * 2.2}px` }}
                    ></div>
                    <span className="text-[8px] font-mono text-[#536071]">{idx}</span>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* Graph rendering canvas using preset/custom coordinates */
            <div className="relative w-full h-full bg-[#060709]/80 rounded overflow-hidden p-4 flex items-center justify-center">
              <svg className="w-full h-full select-none" viewBox="0 0 680 400">
                {/* Arrowhead Markers for Directed Graphs */}
                <defs>
                  <marker
                    id="arrow"
                    viewBox="0 0 10 10"
                    refX="26"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 2 L 10 5 L 0 8 z" fill="#3b485c" />
                  </marker>
                  <marker
                    id="arrow-active"
                    viewBox="0 0 10 10"
                    refX="26"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 2 L 10 5 L 0 8 z" fill="#d97706" />
                  </marker>
                  <marker
                    id="arrow-visited"
                    viewBox="0 0 10 10"
                    refX="26"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 2 L 10 5 L 0 8 z" fill="#6366f1" />
                  </marker>
                  <marker
                    id="arrow-path"
                    viewBox="0 0 10 10"
                    refX="26"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 2 L 10 5 L 0 8 z" fill="#10b981" />
                  </marker>
                </defs>

                {/* Draw Edges */}
                {activeGraphData.edges.map((edge, index) => {
                  const sourceNode = activeGraphData.nodes.find(n => n.id === edge.source);
                  const targetNode = activeGraphData.nodes.find(n => n.id === edge.target);
                  
                  if (!sourceNode || !targetNode) return null;

                  const isVisitedEdge = derivedGraphState?.traversedEdges.has(`${edge.source}-${edge.target}`) ||
                                        (!activeGraphData.directed && derivedGraphState?.traversedEdges.has(`${edge.target}-${edge.source}`));
                  const isActiveEdge = derivedGraphState?.activeEdges.some(e => 
                    (e[0] === edge.source && e[1] === edge.target) || 
                    (!activeGraphData.directed && e[0] === edge.target && e[1] === edge.source)
                  );

                  const isPath = isPathEdge(edge.source, edge.target);

                  let strokeColor = '#1e242e'; // Unvisited
                  let strokeWidth = 1.5;
                  if (isPath) {
                    strokeColor = '#10b981'; // Shortest path highlight
                    strokeWidth = 3.5;
                  } else if (isActiveEdge) {
                    strokeColor = '#d97706'; // Active traversal
                    strokeWidth = 2.5;
                  } else if (isVisitedEdge) {
                    strokeColor = '#6366f1'; // Explored edge
                    strokeWidth = 2;
                  }

                  const midX = (sourceNode.x + targetNode.x) / 2;
                  const midY = (sourceNode.y + targetNode.y) / 2;

                  return (
                    <g key={index}>
                      <line
                        x1={sourceNode.x}
                        y1={sourceNode.y}
                        x2={targetNode.x}
                        y2={targetNode.y}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        markerEnd={activeGraphData.directed ? (isPath ? "url(#arrow-path)" : isActiveEdge ? "url(#arrow-active)" : isVisitedEdge ? "url(#arrow-visited)" : "url(#arrow)") : undefined}
                        className="transition-all duration-300"
                      />
                      {edge.weight !== undefined && (
                        <g>
                          <rect
                            x={midX - 9}
                            y={midY - 8}
                            width="18"
                            height="15"
                            fill="#0d0f12"
                            rx="2"
                            stroke="#1e242e"
                            strokeWidth="1"
                          />
                          <text
                            x={midX}
                            y={midY + 3}
                            textAnchor="middle"
                            fill={isPath ? "#10b981" : "#8e9aab"}
                            className="font-mono text-[8px] font-bold"
                          >
                            {isNaN(edge.weight) ? '' : edge.weight}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Draw Nodes */}
                {activeGraphData.nodes.map((node) => {
                  const isVisitedNode = derivedGraphState?.visitedNodes.has(node.id);
                  const isActiveNode = derivedGraphState?.activeNodes.includes(node.id);
                  const currentType = derivedGraphState?.currentType;
                  const isOnShortestPath = dijkstraPath.includes(node.id);

                  let nodeFill = '#0d0f12';
                  let strokeColor = '#1e242e';
                  let strokeWidth = 1.5;

                  if (node.id === graphStartNode) {
                    nodeFill = 'rgba(16, 185, 129, 0.08)';
                    strokeColor = '#10b981'; // Green source node
                    strokeWidth = 2;
                  }

                  if (isOnShortestPath) {
                    nodeFill = 'rgba(16, 185, 129, 0.15)';
                    strokeColor = '#10b981'; // Path overlay
                    strokeWidth = 3;
                  } else if (isActiveNode) {
                    strokeWidth = 2.5;
                    if (currentType === 'VISIT') {
                      nodeFill = 'rgba(99, 102, 241, 0.2)';
                      strokeColor = '#6366f1';
                    } else if (currentType === 'COMPARE' || currentType === 'SELECT') {
                      nodeFill = 'rgba(217, 119, 6, 0.2)';
                      strokeColor = '#d97706';
                    } else if (currentType === 'RELAX_EDGE') {
                      nodeFill = 'rgba(14, 165, 233, 0.2)';
                      strokeColor = '#0ea5e9';
                    }
                  } else if (isVisitedNode) {
                    nodeFill = 'rgba(99, 102, 241, 0.05)';
                    strokeColor = '#6366f1';
                    strokeWidth = 2;
                  }

                  return (
                    <g key={node.id}>
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="18"
                        fill={nodeFill}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        className="transition-all duration-300"
                      />
                      <text
                        x={node.x}
                        y={node.y + 3}
                        textAnchor="middle"
                        fill={isOnShortestPath ? "#10b981" : "#f1f3f5"}
                        className="font-mono text-[9px] font-bold"
                      >
                        {node.label}
                      </text>

                      {/* Distance tags overlay for Dijkstra */}
                      {algorithm.id === 'dijkstra' && (
                        <g transform={`translate(${node.x - 20}, ${node.y - 30})`}>
                          <rect
                            width="40"
                            height="12"
                            fill="#060709"
                            rx="2"
                            stroke="#1e242e"
                            strokeWidth="1"
                          />
                          <text
                            x="20"
                            y="9"
                            textAnchor="middle"
                            fill={distancesLabelColor(dijkstraDistances[node.id])}
                            className="font-mono text-[8px]"
                          >
                            {dijkstraDistances[node.id] === Infinity ? '∞' : `dist:${dijkstraDistances[node.id]}`}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Upgraded Playback Controls HUD */}
        <div className="bg-[#0d0f12]/90 border-b border-[#1e242e] px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={reset}
              disabled={isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] hover:border-[#3b485c] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
              title="Restart (Step 0)"
            >
              <RotateCcw size={12} />
            </button>
            <button
              onClick={prev}
              disabled={currentStep === 0 || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
              title="Previous Step"
            >
              <ArrowLeft size={12} />
            </button>
            <button
              onClick={isPlaying ? pause : play}
              disabled={events.length <= 1 || !!error || isInputModified}
              className="px-3.5 py-1.5 bg-[#d97706] hover:bg-[#b45309] text-black font-mono font-bold text-[10px] uppercase rounded tracking-wider flex items-center gap-1.5 disabled:opacity-25"
              title={isPlaying ? 'Pause' : 'Play Timeline'}
            >
              {isPlaying ? <Pause size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              onClick={next}
              disabled={currentStep === events.length - 1 || !!error || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
              title="Next Step"
            >
              <ArrowRight size={12} />
            </button>
            <button
              onClick={() => setStep(events.length - 1)}
              disabled={currentStep === events.length - 1 || !!error || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
              title="End Frame"
            >
              <SkipForward size={12} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            {isInputModified && (
              <span className="text-[9px] font-mono text-[#d97706] bg-[#d97706]/10 border border-[#d97706]/20 px-2.5 py-1 rounded animate-pulse">
                [!] Click "Apply" in sidebar to load modified inputs
              </span>
            )}
            {/* Speed Multiplier */}
            <div className="flex items-center gap-2 text-[9px] font-mono text-[#8e9aab]">
              <span>Interval Speed:</span>
              <select
                value={speed}
                onChange={(e) => setSpeed(parseInt(e.target.value, 10))}
                className="bg-[#060709] border border-[#1e242e] rounded text-white text-[9px] px-2 py-1 font-mono focus:outline-none focus:border-[#3b485c]"
              >
                <option value="1500">0.25x (1.5s)</option>
                <option value="1000">0.5x (1.0s)</option>
                <option value="500">1x (0.5s)</option>
                <option value="250">2x (0.25s)</option>
                <option value="80">4x (0.08s)</option>
              </select>
            </div>
          </div>
        </div>

      </section>

      {/* ----------------- RIGHT COLUMN: LIVE STATE & TIMELINE ----------------- */}
      <section className="w-full lg:w-80 lg:h-full bg-[#0d0f12] flex flex-col shrink-0 min-h-0 max-h-[30vh] lg:max-h-full overflow-hidden border-l border-[#1e242e]">
        
        {/* Live Step Inspector */}
        <div className="p-4 border-b border-[#1e242e]">
          <h3 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2.5 font-bold">
            LIVE_STEP_INSPECTOR
          </h3>
          <div className="bg-[#060709] border border-[#1e242e] rounded p-3 text-[10px] font-mono flex flex-col gap-2.5 min-h-[90px] select-text">
            {activeEvent ? (
              <>
                <div className="flex justify-between border-b border-[#1e242e]/60 pb-1">
                  <span className="text-[#536071]">EVENT:</span>
                  <span className="text-[#d97706] font-bold uppercase">{activeEvent.type}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[#536071]">DETAIL:</span>
                  <span className="text-[#8e9aab] text-[9px] leading-relaxed">{activeEvent.description}</span>
                </div>
                {activeEvent.indices && activeEvent.indices.length > 0 && activeEvent.values && (
                  <div className="flex justify-between border-t border-[#1e242e]/60 pt-1">
                    <span className="text-[#536071]">VALUE RANGE:</span>
                    <span className="text-white">
                      {activeEvent.indices.map(idx => `idx[${idx}]: ${activeEvent.values?.[idx]}`).join(' \u2194 ')}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <span className="text-[#536071] italic">Trace inactive...</span>
            )}
          </div>
        </div>

        {/* E. Scrollable Timeline Logs Panel */}
        <div className="flex-1 p-4 flex flex-col min-h-0 overflow-hidden">
          <h3 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2 font-bold flex items-center justify-between">
            <span>TIMELINE_TRACE_LOGS</span>
            <span className="text-[8px] bg-[#1e242e] text-[#8e9aab] px-1.5 rounded">Click step index</span>
          </h3>
          <div ref={logsContainerRef} className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2 overflow-y-auto font-mono text-[9px] text-[#8e9aab] flex flex-col gap-1 select-text">
            {isInputModified ? (
              <div className="text-[#536071] italic p-2 text-center">Graph changed. Apply Graph to update trace.</div>
            ) : (
              events.map((ev, sIdx) => {
                const isActive = sIdx === currentStep;
                let badgeColor = 'text-[#536071]';
                if (ev.type === 'COMPARE') badgeColor = 'text-[#d97706]';
                else if (ev.type === 'SWAP') badgeColor = 'text-[#e11d48]';
                else if (ev.type === 'FOUND' || ev.type === 'MARK_SORTED') badgeColor = 'text-[#10b981]';
                else if (ev.type === 'RELAX_EDGE') badgeColor = 'text-[#0ea5e9]';

                return (
                  <div
                    key={sIdx}
                    data-active={isActive}
                    onClick={() => setStep(sIdx)}
                    className={`p-1 rounded cursor-pointer transition-all flex items-start gap-1 select-none ${
                      isActive ? 'bg-[#1e242e] text-white border-l border-[#d97706]' : 'hover:bg-[#12151c]/60'
                    }`}
                    ref={isActive ? consoleLogEndRef : null}
                  >
                    <span className="text-[#536071] shrink-0 font-normal">[{String(sIdx + 1).padStart(3, '0')}]</span>
                    <span className={`font-bold uppercase shrink-0 ${badgeColor}`}>{ev.type}:</span>
                    <span className={`truncate ${isActive ? 'text-white font-bold' : 'text-[#8e9aab]'}`} title={ev.description}>
                      {ev.description}
                    </span>
                  </div>
                );
              })
            )}
            {!isInputModified && events.length === 0 && <span className="text-[#536071] italic p-1">No steps loaded.</span>}
          </div>
        </div>

      </section>

      {/* ----------------- DIAGNOSTIC FOOTER: METRICS & TRAVERSAL ----------------- */}
      <div className="absolute hidden lg:flex bg-[#0d0f12] border-t border-[#1e242e] left-0 bottom-0 w-full h-[140px] z-20 grid grid-cols-12 select-text">
        
        {/* Empirical metrics matrix left column */}
        <div className="col-span-4 border-r border-[#1e242e] p-3 flex flex-col gap-2">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
            EMPIRICAL_METRICS_MATRIX
          </span>
          <div className="grid grid-cols-4 gap-2 flex-1 select-text">
            <div className="p-1.5 bg-[#060709] border border-[#1e242e] rounded flex flex-col justify-between">
              <span className="text-[8px] text-[#8e9aab] uppercase font-mono">Compares</span>
              <span className="text-xs font-mono-tech font-bold text-[#d97706]">
                {stats && events.length > 0 ? Math.round(stats.comparisons * progressRatio) : 0}
              </span>
            </div>
            <div className="p-1.5 bg-[#060709] border border-[#1e242e] rounded flex flex-col justify-between">
              <span className="text-[8px] text-[#8e9aab] uppercase font-mono">
                {algorithm.id === 'insertion-sort'
                  ? 'Shifts (Ins)'
                  : algorithm.id === 'merge-sort'
                  ? 'Merges (Wrt)'
                  : algorithm.id === 'quick-sort'
                  ? 'Parts (Swp)'
                  : algorithm.id === 'linear-search' || algorithm.id === 'binary-search'
                  ? 'Inspected'
                  : algorithm.id === 'dijkstra'
                  ? 'Relax (Upd)'
                  : algorithm.category === 'graphs'
                  ? 'Visited'
                  : 'Writes/Swps'}
              </span>
              <span className="text-xs font-mono-tech font-bold text-[#e11d48] truncate">
                {stats && events.length > 0 ? (
                  algorithm.id === 'insertion-sort'
                    ? `${Math.round((stats.shifts || 0) * progressRatio)} (${Math.round((stats.insertions || 0) * progressRatio)})`
                    : algorithm.id === 'merge-sort'
                    ? `${Math.round((stats.merges || 0) * progressRatio)} (${Math.round((stats.updates || 0) * progressRatio)})`
                    : algorithm.id === 'quick-sort'
                    ? `${Math.round((stats.partitions || 0) * progressRatio)} (${Math.round((stats.swaps || 0) * progressRatio)})`
                    : algorithm.id === 'linear-search' || algorithm.id === 'binary-search'
                    ? Math.round((stats.inspected || 0) * progressRatio)
                    : algorithm.id === 'dijkstra'
                    ? `${Math.round((stats.relaxations || 0) * progressRatio)} (${Math.round((stats.updates || 0) * progressRatio)})`
                    : algorithm.category === 'graphs'
                    ? Math.round((stats.visitedCount || 0) * progressRatio)
                    : Math.round((stats.swaps + stats.updates) * progressRatio)
                ) : 0}
              </span>
            </div>
            <div className="p-1.5 bg-[#060709] border border-[#1e242e] rounded flex flex-col justify-between">
              <span className="text-[8px] text-[#8e9aab] uppercase font-mono">Time (Obs)</span>
              <span className="text-xs font-mono-tech font-bold text-white">
                {stats ? `${stats.executionTime.toFixed(3)} ms` : '0.000 ms'}
              </span>
            </div>
            <div className="p-1.5 bg-[#060709] border border-[#1e242e] rounded flex flex-col justify-between">
              <span className="text-[8px] text-[#8e9aab] uppercase font-mono">Total Ops</span>
              <span className="text-xs font-mono-tech font-bold text-[#10b981]">
                {stats && events.length > 0 ? Math.round(stats.operations * progressRatio) : 0}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Queue/Stack/Relaxation graph inspectors right columns */}
        <div className="col-span-8 p-3 flex flex-col gap-2">
          
          {algorithm.id === 'bfs' && (
            <>
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                BFS_FIFO_QUEUE_TELEMETRY
              </span>
              <div className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2.5 flex items-center gap-2 overflow-x-auto">
                <span className="text-[#536071] text-[10px] font-mono uppercase shrink-0">Queue contents:</span>
                {bfsQueue.map((nid, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className="px-3 py-1 bg-[#d97706]/10 border border-[#d97706]/30 text-[#d97706] font-mono text-[10px] font-bold rounded">
                      Node {nid}
                    </span>
                    {i < bfsQueue.length - 1 && <span className="text-[#536071] font-bold font-mono text-xs">&lt;&ndash;</span>}
                  </div>
                ))}
                {bfsQueue.length === 0 && <span className="text-[#536071] italic text-[10px]">Queue empty.</span>}
              </div>
            </>
          )}

          {algorithm.id === 'dfs' && (
            <>
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                DFS_LIFO_STACK_PATH_TELEMETRY
              </span>
              <div className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2.5 flex items-center gap-2 overflow-x-auto">
                <span className="text-[#536071] text-[10px] font-mono uppercase shrink-0">Recursion Stack:</span>
                {dfsStack.map((nid, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className="px-3 py-1 bg-[#6366f1]/10 border border-[#6366f1]/30 text-[#6366f1] font-mono text-[10px] font-bold rounded">
                      Node {nid}
                    </span>
                    {i < dfsStack.length - 1 && <span className="text-[#536071] font-bold font-mono text-[10px]">&ndash;&gt;</span>}
                  </div>
                ))}
                {dfsStack.length === 0 && <span className="text-[#536071] italic text-[10px]">Stack empty.</span>}
              </div>
            </>
          )}

          {algorithm.id === 'dijkstra' && (
            <>
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold flex justify-between">
                <span>DIJKSTRA_RELAXATION_TELEMETRY</span>
                {activeEvent && activeEvent.type === 'RELAX_EDGE' && activeEvent.metadata && (
                  <span className="text-[#0ea5e9]">
                    Relaxing edge: {activeEvent.metadata.sourceNode} &rarr; {activeEvent.metadata.targetNode}
                  </span>
                )}
              </span>
              <div className="flex-1 grid grid-cols-12 gap-3 min-h-0">
                {/* Candidates Logger */}
                <div className="col-span-8 bg-[#060709] border border-[#1e242e] rounded p-2 text-[9px] font-mono flex items-center justify-center text-[#8e9aab]">
                  {activeEvent && activeEvent.type === 'RELAX_EDGE' && activeEvent.metadata ? (
                    <div className="flex gap-4">
                      <div>
                        <span>Current target dist:</span>{' '}
                        <strong className="text-white font-bold">
                          {activeEvent.metadata.currentDistance === Infinity ? 'Infinity' : activeEvent.metadata.currentDistance}
                        </strong>
                      </div>
                      <div className="text-[#536071]">|</div>
                      <div>
                        <span>Candidate path:</span>{' '}
                        <strong className="text-[#0ea5e9] font-bold">
                          {activeEvent.metadata.candidateDistance}
                        </strong>
                      </div>
                      <div className="text-[#536071]">|</div>
                      <div>
                        <span>Action:</span>{' '}
                        <strong className={activeEvent.metadata.candidateDistance < activeEvent.metadata.currentDistance ? 'text-[#10b981]' : 'text-[#e11d48]'}>
                          {activeEvent.metadata.candidateDistance < activeEvent.metadata.currentDistance ? 'UPDATE_TENTATIVE' : 'SKIP_REDUNDANT'}
                        </strong>
                      </div>
                    </div>
                  ) : activeEvent && activeEvent.type === 'UPDATE' && activeEvent.metadata ? (
                    <span className="text-[#10b981] font-bold flex items-center gap-1.5">
                      Updated path tentative distance of Node to {activeEvent.metadata.newDistance} via {activeEvent.metadata.prevNode}!
                    </span>
                  ) : (
                    <span className="text-[#536071] italic">Dijkstra relaxations stream inactive.</span>
                  )}
                </div>

                {/* Final shortest distances summary */}
                <div className="col-span-4 bg-[#060709] border border-[#1e242e] rounded p-1.5 overflow-y-auto text-[8px] font-mono leading-normal flex flex-wrap gap-x-3 gap-y-1">
                  <div className="w-full text-[7px] text-[#536071] uppercase border-b border-[#1e242e] pb-0.5 mb-0.5">Final/Tentative path distances</div>
                  {Object.entries(dijkstraDistances).map(([nid, d]) => (
                    <div key={nid} className="flex justify-between w-max gap-1">
                      <span className="text-[#8e9aab]">{nid}:</span>
                      <span className="text-white font-bold">{d === Infinity ? 'Infinity' : d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {algorithm.category === 'sorting' && (
            <>
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                SORTING_SUB-ARRAY_PARTITIONING_TRACE
              </span>
              <div className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2 text-[9px] font-mono text-[#8e9aab] flex flex-col justify-center gap-1">
                {activeEvent && activeEvent.type === 'SELECT' && algorithm.id === 'quick-sort' ? (
                  <span>
                    Partition bounds: Scanning index range. Pivot selected is{' '}
                    <strong className="text-white">arr[{activeEvent.indices?.[0]}] = {activeEvent.values?.[activeEvent.indices?.[0] ?? 0]}</strong>.
                  </span>
                ) : activeEvent && activeEvent.type === 'HIGHLIGHT' && algorithm.id === 'merge-sort' ? (
                  <span>
                    Recursion split: Dividing array segment into sub-halves. Bound indices: [
                    {activeEvent.indices?.join(', ')}].
                  </span>
                ) : (
                  <span className="text-[#536071] italic">Sub-array partitioning tracker inactive.</span>
                )}
              </div>
            </>
          )}

          {algorithm.category === 'searching' && (
            <>
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                SEARCH_SPACE_ELIMINATION_INSIGHT
              </span>
              <div className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2 text-[9px] font-mono text-[#8e9aab] flex flex-col justify-center gap-1">
                {activeEvent && activeEvent.type === 'VISIT' && algorithm.id === 'binary-search' ? (
                  <span>
                    Elimination step: Discarded sub-array indices [
                    {activeEvent.indices?.slice(0, 5).join(', ')}
                    {activeEvent.indices && activeEvent.indices.length > 5 ? '...' : ''}]. Search space halved.
                  </span>
                ) : activeEvent && activeEvent.type === 'FOUND' ? (
                  <span className="text-[#10b981] font-bold">
                    Target successfully located at index {activeEvent.indices?.[0]}!
                  </span>
                ) : (
                  <span className="text-[#536071] italic">Search space updates tracker inactive.</span>
                )}
              </div>
            </>
          )}

        </div>

      </div>

    </div>
  );
};

// Helper function to color code Dijkstra node distance displays
function distancesLabelColor(dist: number): string {
  if (dist === Infinity) return '#536071';
  if (dist === 0) return '#10b981';
  return '#0ea5e9';
}
