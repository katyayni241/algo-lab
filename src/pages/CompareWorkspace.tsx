import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ALGORITHM_REGISTRY } from '../algorithms/metadata';
import { usePlayback } from '../hooks/usePlayback';
import { generateArray } from '../utils/inputGenerator';
import { GRAPH_PRESETS } from '../utils/graphPresets';
import type { InputGenerationType, AlgorithmRunResult, GraphData } from '../types';
import { Play, Pause, RotateCcw, ArrowRight, ArrowLeft, Settings, SkipForward } from 'lucide-react';

interface CompareHistoryItem {
  timestamp: string;
  leftName: string;
  rightName: string;
  category: string;
  size: number;
  leftOps: number;
  rightOps: number;
  leftComps: number;
  rightComps: number;
  winner: string;
}

export const CompareWorkspace: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'sorting';
  const leftParam = searchParams.get('left') || '';
  const rightParam = searchParams.get('right') || '';

  // Config state
  const [category, setCategory] = useState<string>(categoryParam);
  const [leftAlgorithmId, setLeftAlgorithmId] = useState<string>(
    leftParam || (Object.keys(ALGORITHM_REGISTRY[categoryParam] || {})[0] || 'bubble-sort')
  );
  const [rightAlgorithmId, setRightAlgorithmId] = useState<string>(
    rightParam || (Object.keys(ALGORITHM_REGISTRY[categoryParam] || {}).filter(k => k !== leftParam)[0] || 'insertion-sort')
  );

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const algs = Object.keys(ALGORITHM_REGISTRY[newCat] || {});
    const defaultLeft = algs[0] || '';
    const defaultRight = algs[1] || algs[0] || '';
    setLeftAlgorithmId(defaultLeft);
    setRightAlgorithmId(defaultRight);
    setSearchParams({ category: newCat, left: defaultLeft, right: defaultRight });
  };

  // Input states
  const [arraySize, setArraySize] = useState<number>(10);
  const [generationType, setGenerationType] = useState<InputGenerationType>('nearly-sorted');
  const [customArrayText, setCustomArrayText] = useState<string>('45, 12, 85, 32, 60, 23, 77, 9, 51, 93');
  const [useCustomArray, setUseCustomArray] = useState<boolean>(false);
  const [searchTarget, setSearchTarget] = useState<number>(32);
  const [graphPresetId, setGraphPresetId] = useState<string>('simple-graph');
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

  // Frozen applied graph states
  const [customGraphError, setCustomGraphError] = useState<string | null>(null);

  const [sharedArray, setSharedArray] = useState<number[]>([]);
  const [isInputModified, setIsInputModified] = useState<boolean>(true);

  // Accessibility Check: Prefers Reduced Motion
  const [reducedMotion] = useState<boolean>(
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  // Local Session History State (Stage 4 requirement)
  const [compareHistory, setCompareHistory] = useState<CompareHistoryItem[]>([]);

  // Mobile navigation tabs state (Stage 6 QA requirement)
  const [mobileTab, setMobileTab] = useState<'left' | 'right' | 'analysis'>('left');

  // Frozen Input Snapshot representing the exact state at execution time
  const [frozenInput, setFrozenInput] = useState<{
    array: number[];
    target: number;
    graphPresetId: string;
    graphStartNode: string;
    useCustomArray: boolean;
    generationType: InputGenerationType;
    graphSource: 'preset' | 'custom';
    appliedGraph: GraphData | null;
    appliedGraphStartNode: string;
  } | null>(null);

  // Individual inspection trace states
  const [inspectionSide, setInspectionSide] = useState<'none' | 'left' | 'right'>('none');
  const [individualLeftStep, setIndividualLeftStep] = useState<number>(0);
  const [individualRightStep, setIndividualRightStep] = useState<number>(0);

  // Dynamic filter lists for Selector A
  const leftCategoryAlgorithms = useMemo(() => {
    const list = Object.values(ALGORITHM_REGISTRY[category] || {});
    // Filter Dijkstra out of standard BFS/DFS graph comparisons
    if (category === 'graphs') {
      return list.filter(alg => alg.id !== 'dijkstra');
    }
    return list;
  }, [category]);

  // Dynamic filter lists for Selector B (ensures category compatibility & excludes self)
  const rightCategoryAlgorithms = useMemo(() => {
    return leftCategoryAlgorithms.filter(alg => alg.id !== leftAlgorithmId);
  }, [leftCategoryAlgorithms, leftAlgorithmId]);

  // Enforce correct Compatible selections when categories modify
  useEffect(() => {
    const listA = leftCategoryAlgorithms;
    if (listA.length > 0) {
      const defaultLeft = listA[0].id;
      setLeftAlgorithmId(defaultLeft);
      
      const listB = listA.filter(alg => alg.id !== defaultLeft);
      if (listB.length > 0) {
        setRightAlgorithmId(listB[0].id);
      }
    }
  }, [category, leftCategoryAlgorithms]);

  // Keep Selector B valid if Selector A is updated by user
  useEffect(() => {
    if (leftAlgorithmId === rightAlgorithmId) {
      const compatibleNext = rightCategoryAlgorithms.find(alg => alg.id !== leftAlgorithmId);
      if (compatibleNext) {
        setRightAlgorithmId(compatibleNext.id);
      }
    }
  }, [leftAlgorithmId, rightCategoryAlgorithms, rightAlgorithmId]);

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
      weighted: false
    };
  }, [customNodesList, customEdges, graphDirected]);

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

    const isDijkstraActive = category === 'graphs' && (leftAlgorithmId === 'dijkstra' || rightAlgorithmId === 'dijkstra');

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

      if (isDijkstraActive) {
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

  // Generate shared array
  const handleRegenerateDataset = () => {
    const arr = generateArray(generationType, { size: arraySize });
    setSharedArray(arr);
    setCustomArrayText(arr.join(', '));
    setIsInputModified(true);
  };

  useEffect(() => {
    if (category !== 'graphs') {
      handleRegenerateDataset();
    } else {
      setIsInputModified(true);
    }
  }, [category, arraySize, generationType]);

  // Load graph preset / custom starting node defaults when preset, source, or custom nodes change
  useEffect(() => {
    if (category === 'graphs') {
      if (graphSource === 'preset') {
        const preset = GRAPH_PRESETS[graphPresetId];
        if (preset) {
          if (preset.data.nodes.length > 0) {
            setGraphStartNode(preset.data.nodes[0].id);
          }
          setCustomGraphError(null);
        }
      } else {
        const list = customNodesList;
        if (list.length > 0) {
          if (!list.includes(graphStartNode)) {
            setGraphStartNode(list[0]);
          }
        }
        setCustomGraphError(null);
      }
    }
    setIsInputModified(true);
  }, [category, graphPresetId, graphSource, customNodesText]);

  // Parse textbox manually
  const handleApplyCustomArray = () => {
    try {
      const parsed = customArrayText
        .split(',')
        .map(val => parseInt(val.trim(), 10))
        .filter(val => !isNaN(val));
      if (parsed.length > 0) {
        const capped = parsed.slice(0, 30);
        setSharedArray(capped);
        setCustomArrayText(capped.join(', '));
        setIsInputModified(true);
      }
    } catch (err) {
      alert('Invalid format.');
    }
  };

  // Run/Freeze snapshot triggers execution
  const handleRunComparison = () => {
    setInspectionSide('none');

    let finalGraph: GraphData | null = null;
    let finalGraphStartNode = graphStartNode;

    if (category === 'graphs') {
      if (graphSource === 'custom') {
        const err = validateCustomGraph();
        if (err) {
          setCustomGraphError(err);
          setIsInputModified(true);
          return;
        }
        setCustomGraphError(null);
        finalGraph = activeGraphData;
      } else {
        const presetData = GRAPH_PRESETS[graphPresetId]?.data;
        if (presetData) {
          finalGraph = presetData;
        }
      }
    }

    setFrozenInput({
      array: [...sharedArray],
      target: searchTarget,
      graphPresetId: graphPresetId,
      graphStartNode: finalGraphStartNode,
      useCustomArray,
      generationType,
      graphSource,
      appliedGraph: finalGraph,
      appliedGraphStartNode: finalGraphStartNode
    });
    setIsInputModified(false);
  };

  // Auto-initialize benchmark run on mount
  useEffect(() => {
    if (sharedArray.length > 0 || category === 'graphs') {
      handleRunComparison();
    }
  }, [sharedArray.length, category]);

  // Resolve left/right algorithm definitions
  const leftAlg = useMemo(() => {
    return ALGORITHM_REGISTRY[category]?.[leftAlgorithmId];
  }, [category, leftAlgorithmId]);

  const rightAlg = useMemo(() => {
    return ALGORITHM_REGISTRY[category]?.[rightAlgorithmId];
  }, [category, rightAlgorithmId]);

  // Execute Left Algorithm against frozen snapshot copy
  const leftResult = useMemo((): AlgorithmRunResult<any> => {
    const emptyResult: AlgorithmRunResult<any> = {
      events: [],
      stats: { executionTime: 0, comparisons: 0, swaps: 0, updates: 0, operations: 0 },
      output: null
    };

    if (!leftAlg || !frozenInput) return emptyResult;

    if (category === 'graphs') {
      if (customGraphError) return emptyResult;
      const g = frozenInput.appliedGraph;
      if (!g) return emptyResult;
      return leftAlg.run({ graph: g, startNode: frozenInput.appliedGraphStartNode });
    } else {
      if (frozenInput.array.length === 0) return emptyResult;
      let dataset = [...frozenInput.array];
      // Do NOT silently sort custom inputs for binary search.
      if (leftAlg.requirements.requiresSortedInput && !frozenInput.useCustomArray) {
        dataset = [...frozenInput.array].sort((a, b) => a - b);
      }

      if (leftAlg.requirements.requiresTarget) {
        return leftAlg.run({ array: dataset, target: frozenInput.target });
      } else {
        return leftAlg.run(dataset);
      }
    }
  }, [leftAlg, category, frozenInput, customGraphError]);

  // Execute Right Algorithm against frozen snapshot copy
  const rightResult = useMemo((): AlgorithmRunResult<any> => {
    const emptyResult: AlgorithmRunResult<any> = {
      events: [],
      stats: { executionTime: 0, comparisons: 0, swaps: 0, updates: 0, operations: 0 },
      output: null
    };

    if (!rightAlg || !frozenInput) return emptyResult;

    if (category === 'graphs') {
      if (customGraphError) return emptyResult;
      const g = frozenInput.appliedGraph;
      if (!g) return emptyResult;
      return rightAlg.run({ graph: g, startNode: frozenInput.appliedGraphStartNode });
    } else {
      if (frozenInput.array.length === 0) return emptyResult;
      let dataset = [...frozenInput.array];
      // Do NOT silently sort custom inputs for binary search.
      if (rightAlg.requirements.requiresSortedInput && !frozenInput.useCustomArray) {
        dataset = [...frozenInput.array].sort((a, b) => a - b);
      }

      if (rightAlg.requirements.requiresTarget) {
        return rightAlg.run({ array: dataset, target: frozenInput.target });
      } else {
        return rightAlg.run(dataset);
      }
    }
  }, [rightAlg, category, frozenInput, customGraphError]);

  // Unified graph coordinates resolution helper (Stage 6 QA requirement)
  const comparedGraphData = useMemo<GraphData>(() => {
    if (isInputModified) {
      if (graphSource === 'custom') {
        return activeGraphData;
      }
      return GRAPH_PRESETS[graphPresetId]?.data || activeGraphData;
    }
    if (!frozenInput) return activeGraphData;
    if (frozenInput.graphSource === 'custom') {
      return frozenInput.appliedGraph || activeGraphData;
    }
    return GRAPH_PRESETS[frozenInput.graphPresetId]?.data || activeGraphData;
  }, [isInputModified, graphSource, graphPresetId, frozenInput, activeGraphData]);

  // Push run details to compare session history when statistics compile
  useEffect(() => {
    if (frozenInput && leftAlg && rightAlg && leftResult.stats && rightResult.stats) {
      // Avoid inserting duplicates of identical parameters
      const isDuplicate = compareHistory.some(
        h => h.leftName === leftAlg.name && 
             h.rightName === rightAlg.name && 
             h.size === (category === 'graphs' ? GRAPH_PRESETS[frozenInput.graphPresetId]?.data.nodes.length : frozenInput.array.length) &&
             h.leftOps === leftResult.stats.operations &&
             h.rightOps === rightResult.stats.operations
      );

      if (!isDuplicate) {
        const item: CompareHistoryItem = {
          timestamp: new Date().toLocaleTimeString(),
          leftName: leftAlg.name,
          rightName: rightAlg.name,
          category,
          size: category === 'graphs' ? GRAPH_PRESETS[frozenInput.graphPresetId]?.data.nodes.length : frozenInput.array.length,
          leftOps: leftResult.stats.operations,
          rightOps: rightResult.stats.operations,
          leftComps: leftResult.stats.comparisons,
          rightComps: rightResult.stats.comparisons,
          winner: leftResult.stats.operations < rightResult.stats.operations 
            ? leftAlg.name 
            : leftResult.stats.operations > rightResult.stats.operations 
            ? rightAlg.name 
            : 'Draw'
        };
        setCompareHistory(prev => [item, ...prev].slice(0, 8));
      }
    }
  }, [leftResult.stats, rightResult.stats, frozenInput]);

  // Synchronized playback based on the longer event stream
  const maxSteps = useMemo(() => {
    return Math.max(leftResult.events.length, rightResult.events.length);
  }, [leftResult, rightResult]);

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
  } = usePlayback(maxSteps);

  // Keyboard shortcut triggers for synchronized play/pause, step next/prev, and restart
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (maxSteps > 1 && !leftResult.error && !rightResult.error) {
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
  }, [isPlaying, maxSteps, leftResult.error, rightResult.error, play, pause, next, prev, reset]);

  // NORMALIZED PROGRESS SYNCHRONIZATION STRATEGY:
  // Instead of synchronizing by raw step indices (which causes the shorter trace to freeze early),
  // we synchronize both playback tracks by normalized progress ratio (currentStep / (maxSteps - 1)).
  // This maps the master slider frame index dynamically to the relative execution percentage
  // of each algorithm's respective trace.
  const leftStepIndex = useMemo(() => {
    if (leftResult.events.length <= 1) return 0;
    return Math.round((currentStep / (maxSteps - 1)) * (leftResult.events.length - 1));
  }, [currentStep, maxSteps, leftResult.events.length]);

  const rightStepIndex = useMemo(() => {
    if (rightResult.events.length <= 1) return 0;
    return Math.round((currentStep / (maxSteps - 1)) * (rightResult.events.length - 1));
  }, [currentStep, maxSteps, rightResult.events.length]);

  // Clamp step indexes individually for safety
  const finalLeftIndex = inspectionSide === 'left' ? individualLeftStep : leftStepIndex;
  const finalRightIndex = inspectionSide === 'right' ? individualRightStep : rightStepIndex;

  // Determine current individual events
  const leftEvent = leftResult.events[finalLeftIndex];
  const rightEvent = rightResult.events[finalRightIndex];

  // Derive graph states for side-by-side maps
  const leftGraphState = useMemo(() => {
    if (category !== 'graphs' || leftResult.events.length === 0 || leftResult.error || isInputModified) return null;
    const visited = new Set<string>();
    const traversed = new Set<string>();
    for (let s = 0; s <= finalLeftIndex; s++) {
      const ev = leftResult.events[s];
      if (ev && (ev.type === 'VISIT' || ev.type === 'MARK_SORTED' || ev.type === 'RELAX_EDGE')) {
        ev.nodeIds?.forEach((id: string) => visited.add(id));
        ev.edgeIds?.forEach((edge: string[]) => traversed.add(`${edge[0]}-${edge[1]}`));
      }
    }
    return { visitedNodes: visited, traversedEdges: traversed, activeNodes: leftEvent?.nodeIds || [], activeEdges: leftEvent?.edgeIds || [], currentType: leftEvent?.type };
  }, [category, leftResult.events, finalLeftIndex, leftEvent, leftResult.error, isInputModified]);

  const rightGraphState = useMemo(() => {
    if (category !== 'graphs' || rightResult.events.length === 0 || rightResult.error || isInputModified) return null;
    const visited = new Set<string>();
    const traversed = new Set<string>();
    for (let s = 0; s <= finalRightIndex; s++) {
      const ev = rightResult.events[s];
      if (ev && (ev.type === 'VISIT' || ev.type === 'MARK_SORTED' || ev.type === 'RELAX_EDGE')) {
        ev.nodeIds?.forEach((id: string) => visited.add(id));
        ev.edgeIds?.forEach((edge: string[]) => traversed.add(`${edge[0]}-${edge[1]}`));
      }
    }
    return { visitedNodes: visited, traversedEdges: traversed, activeNodes: rightEvent?.nodeIds || [], activeEdges: rightEvent?.edgeIds || [], currentType: rightEvent?.type };
  }, [category, rightResult.events, finalRightIndex, rightEvent, rightResult.error, isInputModified]);

  // Click on left/right trace log triggers desynced inspection
  const handleLeftLogClick = (idx: number) => {
    setInspectionSide('left');
    setIndividualLeftStep(idx);
    pause();
  };

  const handleRightLogClick = (idx: number) => {
    setInspectionSide('right');
    setIndividualRightStep(idx);
    pause();
  };

  const handleResumeSync = () => {
    setInspectionSide('none');
  };

  // Rule-based, Input-Aware Performance Analysis Engine (Stage 4 requirement)
  const analysisReport = useMemo(() => {
    if (!frozenInput || !leftAlg || !rightAlg || !leftResult.stats || !rightResult.stats) return '';

    if (leftResult.error || rightResult.error) {
      return 'Comparison halted due to engine validation errors on the loaded dataset.';
    }

    const leftOps = leftResult.stats.operations;
    const rightOps = rightResult.stats.operations;
    const leftComps = leftResult.stats.comparisons;
    const rightComps = rightResult.stats.comparisons;

    const opRatio = leftOps > 0 && rightOps > 0 ? (Math.max(leftOps, rightOps) / Math.min(leftOps, rightOps)).toFixed(2) : '1.00';
    const efficientName = leftOps < rightOps ? leftAlg.name : rightAlg.name;
    const redundantName = leftOps > rightOps ? leftAlg.name : rightAlg.name;

    let analysisText = `ANALYSIS: ${efficientName} demonstrated superior efficiency, executing ${opRatio}\u00d7 fewer total operations than ${redundantName} (${Math.min(leftOps, rightOps)} vs ${Math.max(leftOps, rightOps)}). `;

    // 1. Sorting Category Insights
    if (category === 'sorting') {
      const isReverse = frozenInput.generationType === 'reverse';
      const isNearlySorted = frozenInput.generationType === 'nearly-sorted';
      const isDuplicate = frozenInput.generationType === 'few-unique';

      if (isNearlySorted && (leftAlgorithmId === 'insertion-sort' || rightAlgorithmId === 'insertion-sort')) {
        analysisText += `On nearly-sorted inputs, Insertion Sort operates close to linear time O(n) because elements require very few shifts. `;
      }
      if (isReverse && (leftAlgorithmId === 'quick-sort' || rightAlgorithmId === 'quick-sort')) {
        analysisText += `Using Lomuto partitioning (rightmost element as pivot) degrades Quick Sort performance on reverse-sorted arrays, leading to increased partition overhead. `;
      }
      if (isDuplicate) {
        analysisText += `Duplicate-heavy profiles cause redundant comparisons in partitioning systems. Merge Sort maintains stable O(n log n) division branches regardless of unique key distributions. `;
      }
      if (leftAlgorithmId === 'bubble-sort' || rightAlgorithmId === 'bubble-sort') {
        analysisText += `Bubble Sort's strict adjacent swapping algorithm yields quadratic operations even on optimized frames, illustrating why divide-and-conquer strategies scale better. `;
      }
    }

    // 2. Searching Category Insights
    if (category === 'searching') {
      if (leftAlgorithmId === 'binary-search' || rightAlgorithmId === 'binary-search') {
        analysisText += `Binary Search successfully bisects the remaining index range in logarithmic steps O(log n), reducing inspections from a sequential linear scan to just ${Math.min(leftComps, rightComps)} comparisons. `;
      }
    }

    // 3. Graph Traversal Insights
    if (category === 'graphs') {
      analysisText = `BFS (Breadth-First) explores layer-by-layer traversing neighbors, while DFS (Depth-First) recurses down deep trees before backtracking. Traversal order differs fundamentally, though both check equivalent nodes. `;
    }

    // 4. Runtime Javascript noise notice
    const timeDiff = Math.abs(leftResult.stats.executionTime - rightResult.stats.executionTime);
    if (timeDiff < 0.5) {
      analysisText += `Observed execution time differences are negligible (${timeDiff.toFixed(3)} ms) and subject to browser thread noise. Operation counts represent the accurate comparison metric here.`;
    }

    return analysisText;
  }, [leftResult, rightResult, category, leftAlgorithmId, rightAlgorithmId, frozenInput]);

  const complexityInterpretation = useMemo(() => {
    if (!leftAlg || !rightAlg) return '';
    let desc = `${leftAlg.name} vs ${rightAlg.name}: `;
    if (leftAlg.timeComplexity.average === rightAlg.timeComplexity.average) {
      desc += `They share the same average time complexity of ${leftAlg.timeComplexity.average}. However, their real-world performance depends heavily on the input data structures. `;
    } else {
      desc += `Theoretical average case scales at ${leftAlg.timeComplexity.average} (Left) versus ${rightAlg.timeComplexity.average} (Right). `;
    }
    if (leftAlg.spaceComplexity === rightAlg.spaceComplexity) {
      desc += `Both allocate similar asymptotic memory bounds of ${leftAlg.spaceComplexity}.`;
    } else {
      desc += `Left requires auxiliary space of ${leftAlg.spaceComplexity}, while Right requires ${rightAlg.spaceComplexity}.`;
    }
    return desc;
  }, [leftAlg, rightAlg]);

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-[calc(100dvh-81px)] lg:h-[calc(100dvh-81px)] min-h-0 w-full overflow-hidden relative select-none text-[#f1f3f5] lg:pb-[155px]">
      
      {/* ----------------- LEFT CONTROL PANEL ----------------- */}
      <aside className="w-full lg:w-80 lg:h-full bg-[#0d0f12] border-r border-[#1e242e] flex flex-col shrink-0 max-h-[35vh] lg:max-h-full overflow-y-auto">
        
        {/* Comparison configurations */}
        <div className="p-4 border-b border-[#1e242e]">
          <h2 className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2.5 flex items-center gap-1.5 font-bold">
            <Settings size={12} className="text-[#d97706]" />
            COMPARATIVE_WORKBENCH
          </h2>
          <div className="flex flex-col gap-2.5">
            <div>
              <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Benchmark Family</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
              >
                <option value="sorting">Sorting Algorithms</option>
                <option value="searching">Searching Algorithms</option>
                <option value="graphs">Graph Traversal (BFS/DFS)</option>
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Engine A</label>
                <select
                  value={leftAlgorithmId}
                  onChange={(e) => setLeftAlgorithmId(e.target.value)}
                  className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1.5 text-xs font-mono text-white focus:outline-none"
                >
                  {leftCategoryAlgorithms.map(alg => (
                    <option key={alg.id} value={alg.id}>{alg.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Engine B</label>
                <select
                  value={rightAlgorithmId}
                  onChange={(e) => setRightAlgorithmId(e.target.value)}
                  className="w-full bg-[#060709] border border-[#1e242e] rounded px-2 py-1.5 text-xs font-mono text-white focus:outline-none"
                >
                  {rightCategoryAlgorithms.map(alg => (
                    <option key={alg.id} value={alg.id}>{alg.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* SHARED INPUT CONFIGURATION */}
        <div className="p-4 border-b border-[#1e242e] flex flex-col gap-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#d97706] font-bold block">
            SHARED INPUT SPECIMEN
          </span>

          {category !== 'graphs' ? (
            <>
              {/* Custom vs Generated Toggle */}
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
                <>
                  <div className="flex justify-between items-center text-[9px] font-mono text-[#8e9aab]">
                    <span>Array Size</span>
                    <span className="text-white font-bold">{arraySize}</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="25"
                    value={arraySize}
                    onChange={(e) => { setArraySize(parseInt(e.target.value, 10)); setIsInputModified(true); }}
                    className="w-full accent-[#d97706] bg-[#1e242e] h-1 rounded cursor-pointer"
                  />

                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Profile Distribution</label>
                    <select
                      value={generationType}
                      onChange={(e) => { setGenerationType(e.target.value as InputGenerationType); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      <option value="random">Random Profile</option>
                      <option value="sorted">Sorted Profile</option>
                      <option value="reverse">Reverse Profile</option>
                      <option value="nearly-sorted">Nearly Sorted</option>
                      <option value="few-unique">Duplicate Heavy</option>
                    </select>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-mono uppercase text-[#8e9aab] block">Comma values list</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customArrayText}
                      onChange={(e) => { setCustomArrayText(e.target.value); setIsInputModified(true); }}
                      className="flex-1 bg-[#060709] border border-[#1e242e] rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
                    />
                    <button
                      onClick={handleApplyCustomArray}
                      className="px-2 py-1 bg-[#1e242e] hover:bg-[#3b485c] text-white rounded text-[9px] font-mono uppercase font-bold"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}

              {category === 'searching' && (
                <div>
                  <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Search Target</label>
                  <input
                    type="number"
                    value={searchTarget}
                    onChange={(e) => { setSearchTarget(parseInt(e.target.value, 10)); setIsInputModified(true); }}
                    className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1 text-xs font-mono text-white focus:outline-none"
                  />
                </div>
              )}
            </>
          ) : (
            <>
              {/* Graph Source Selection Toggle */}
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
                // Preset Selector
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Shared Graph Presets</label>
                    <select
                      value={graphPresetId}
                      onChange={(e) => { setGraphPresetId(e.target.value); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      <option value="simple-graph">Simple Graph (4 Nodes)</option>
                      <option value="wide-graph">Wide Tree Network (6 Nodes)</option>
                      <option value="deep-graph">Deep Path Chain (6 Nodes)</option>
                      <option value="disconnected-graph">Disconnected Graph (5 Nodes)</option>
                      <option value="dense-graph">Dense Clique (5 Nodes)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Start Node</label>
                    <select
                      value={graphStartNode}
                      onChange={(e) => { setGraphStartNode(e.target.value); setIsInputModified(true); }}
                      className="w-full bg-[#060709] border border-[#1e242e] rounded px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    >
                      {GRAPH_PRESETS[graphPresetId]?.data.nodes.map(n => (
                        <option key={n.id} value={n.id}>Node {n.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                // Custom Graph Builder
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
                    <div className="flex flex-col gap-1.5 max-h-[120px] overflow-y-auto pr-1">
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
                          {(leftAlgorithmId === 'dijkstra' || rightAlgorithmId === 'dijkstra') && (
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
                    <label className="text-[9px] font-mono uppercase text-[#8e9aab] block mb-1">Start Node</label>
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
                </div>
              )}
            </>
          )}

          {customGraphError && (
            <div className="bg-[#e11d48]/10 border border-[#e11d48]/30 rounded p-2.5 text-[9px] text-[#e11d48] font-mono leading-relaxed select-text">
              <strong className="block uppercase font-bold text-white mb-0.5">Validation Error:</strong>
              {customGraphError}
            </div>
          )}

          <button
            onClick={handleRunComparison}
            disabled={!isInputModified}
            className="w-full mt-2 py-2 bg-[#d97706] hover:bg-[#b45309] disabled:opacity-20 text-black font-mono font-bold text-[10px] uppercase rounded tracking-wider transition-all"
          >
            {isInputModified ? 'Apply & Run Benchmark' : 'Comparison Loaded'}
          </button>
        </div>

        {/* COMPARISON HISTORY */}
        <div className="p-4 flex-1 flex flex-col min-h-[140px] overflow-hidden select-text">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#536071] mb-2 font-bold block">
            COMPARISON HISTORY
          </span>
          <div className="flex-1 overflow-y-auto bg-[#060709] border border-[#1e242e] rounded p-2 flex flex-col gap-1.5 font-mono text-[9px] text-[#8e9aab]">
            {compareHistory.map((h, i) => (
              <div key={i} className="border-b border-[#1e242e]/60 pb-1.5 last:border-b-0">
                <div className="flex justify-between text-white font-bold">
                  <span>{h.leftName} vs {h.rightName}</span>
                  <span className="text-[#536071] font-normal">{h.timestamp}</span>
                </div>
                <div className="flex justify-between mt-0.5">
                  <span>Size: {h.size} | Ops: {h.leftOps} / {h.rightOps}</span>
                  <span className="text-[#10b981] font-semibold">Winner: {h.winner}</span>
                </div>
              </div>
            ))}
            {compareHistory.length === 0 && <span className="text-[#536071] italic">No comparisons recorded.</span>}
          </div>
        </div>

      </aside>

      {/* ----------------- MIDDLE COMPILER DUAL GRID ----------------- */}
      <section className="flex-1 flex flex-col min-h-0 bg-[#060709]">
        
        {/* Sync Timeline Controls bar */}
        <div className="bg-[#0d0f12] border-b border-[#1e242e] p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={reset}
              className="p-1.5 bg-[#060709] border border-[#1e242e] hover:border-[#3b485c] text-[#8e9aab] hover:text-white rounded"
              title="Restart Step 0"
            >
              <RotateCcw size={12} />
            </button>
            <button
              onClick={prev}
              disabled={currentStep === 0 || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
            >
              <ArrowLeft size={12} />
            </button>
            <button
              onClick={isPlaying ? pause : play}
              disabled={maxSteps <= 1 || !!leftResult.error || !!rightResult.error || isInputModified}
              className="px-3.5 py-1.5 bg-[#d97706] hover:bg-[#b45309] text-black font-mono font-bold text-[10px] uppercase rounded tracking-wider flex items-center gap-1.5 disabled:opacity-25"
            >
              {isPlaying ? <Pause size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
              <span>{isPlaying ? 'Pause' : 'Sync Play'}</span>
            </button>
            <button
              onClick={next}
              disabled={currentStep === maxSteps - 1 || !!leftResult.error || !!rightResult.error || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
            >
              <ArrowRight size={12} />
            </button>
            <button
              onClick={() => setStep(maxSteps - 1)}
              disabled={currentStep === maxSteps - 1 || !!leftResult.error || !!rightResult.error || isInputModified}
              className="p-1.5 bg-[#060709] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded disabled:opacity-20"
            >
              <SkipForward size={12} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[9px] font-mono text-[#8e9aab]">Normalized Speed:</span>
            <select
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value, 10))}
              className="bg-[#060709] border border-[#1e242e] rounded text-white text-[9px] px-2 py-1 font-mono focus:outline-none"
            >
              <option value="1500">0.25x</option>
              <option value="1000">0.5x</option>
              <option value="500">1x</option>
              <option value="250">2x</option>
              <option value="100">4x</option>
            </select>
          </div>
        </div>

        {/* Master sync progress scrubber slider bar */}
        {maxSteps > 1 && !leftResult.error && !rightResult.error && !isInputModified && (
          <div className="bg-[#0d0f12]/35 border-b border-[#1e242e] px-4 py-2 flex items-center gap-4">
            <span className="text-[9px] font-mono text-[#8e9aab] uppercase whitespace-nowrap">Sync Scrubber:</span>
            <input
              type="range"
              min="0"
              max={maxSteps - 1}
              value={currentStep}
              onChange={(e) => setStep(parseInt(e.target.value, 10))}
              className="flex-1 accent-[#d97706] bg-[#1e242e] h-1 rounded cursor-pointer"
            />
            <span className="text-[10px] font-mono text-white whitespace-nowrap bg-[#0d0f12] border border-[#1e242e] px-1.5 py-0.5 rounded">
              Frame {currentStep + 1} / {maxSteps}
            </span>
          </div>
        )}

        {/* Desync Inspection banner HUD warning */}
        {inspectionSide !== 'none' && (
          <div className="bg-[#d97706]/15 border-b border-[#d97706]/30 px-4 py-2 flex justify-between items-center text-[10px] font-mono text-white">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d97706] animate-ping"></span>
              INDIVIDUAL TRACE INSPECTION: {inspectionSide === 'left' ? leftAlg?.name : rightAlg?.name} (Step {inspectionSide === 'left' ? individualLeftStep + 1 : individualRightStep + 1})
            </span>
            <button
              onClick={handleResumeSync}
              className="px-2 py-0.5 bg-[#d97706] hover:bg-[#b45309] text-black font-bold uppercase rounded text-[9px]"
            >
              Resume Synced Playback
            </button>
          </div>
        )}

        {/* FROZEN INPUT SNAPSHOT HEADER CARD */}
        {frozenInput && (
          <div className="bg-[#0d0f12]/50 border-b border-[#1e242e] px-4 py-1.5 flex items-center justify-between text-[8px] font-mono text-[#8e9aab] select-text">
            <span>
              SPECIMEN SNAPSHOT: Size {category === 'graphs' ? GRAPH_PRESETS[frozenInput.graphPresetId]?.data.nodes.length : frozenInput.array.length} | Profile: {frozenInput.generationType}
            </span>
            <span className="truncate max-w-sm">
              Values: [{category === 'graphs' ? 'GraphPreset network' : frozenInput.array.slice(0, 10).join(', ')}{frozenInput.array.length > 10 ? '...' : ''}]
            </span>
          </div>
        )}

        {/* Mobile Tab Switcher Toolbar (Stage 6 QA requirement) */}
        <div className="flex md:hidden bg-[#0d0f12] border-b border-[#1e242e] text-[9px] font-mono font-bold uppercase tracking-wider select-none shrink-0">
          <button
            onClick={() => setMobileTab('left')}
            className={`flex-1 py-3 text-center border-r border-[#1e242e] ${mobileTab === 'left' ? 'text-[#d97706] bg-[#1e242e]/30' : 'text-[#8e9aab]'}`}
          >
            Engine A: {leftAlg?.name || 'A'}
          </button>
          <button
            onClick={() => setMobileTab('right')}
            className={`flex-1 py-3 text-center border-r border-[#1e242e] ${mobileTab === 'right' ? 'text-[#d97706] bg-[#1e242e]/30' : 'text-[#8e9aab]'}`}
          >
            Engine B: {rightAlg?.name || 'B'}
          </button>
          <button
            onClick={() => setMobileTab('analysis')}
            className={`flex-1 py-3 text-center ${mobileTab === 'analysis' ? 'text-[#d97706] bg-[#1e242e]/30' : 'text-[#8e9aab]'}`}
          >
            Analysis & Stats
          </button>
        </div>

        {/* SIDE-BY-SIDE SPLIT VIEW */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1e242e] min-h-0 border-b border-[#1e242e]">
          
          {/* Left Visualizer Canvas */}
          <div className={`flex-col min-h-0 ${mobileTab === 'left' ? 'flex' : 'hidden md:flex'}`}>
            <div className="bg-[#13171c]/45 border-b border-[#1e242e] px-4 py-2 flex items-center justify-between text-[10px] font-mono text-[#8e9aab]">
              <span className="text-white font-bold">{leftAlg?.name || 'Left Engine'}</span>
              <span>Frame: {finalLeftIndex + 1} / {leftResult.events.length}</span>
            </div>
            
            <div className="flex-1 p-4 relative flex items-center justify-center overflow-auto grid-bg min-h-[160px]">
              {leftResult.error ? (
                <div className="max-w-xs bg-[#e11d48]/10 border border-[#e11d48]/30 rounded p-4 text-center select-text">
                  <h4 className="text-[10px] font-bold text-white uppercase tracking-wider font-mono mb-1">Engine Error</h4>
                  <p className="text-[9px] text-[#e11d48] leading-relaxed">{leftResult.error}</p>
                </div>
              ) : leftResult.events.length === 0 ? (
                <div className="font-mono text-[10px] text-[#536071]">Awaiting comparison setup...</div>
              ) : category !== 'graphs' ? (
                <div className="flex items-end justify-center gap-1 h-36 w-full max-w-sm px-2">
                  {(leftEvent?.values || frozenInput?.array || []).map((value: number, idx: number) => {
                    const isHighlighted = leftEvent?.indices?.includes(idx);
                    const currentType = leftEvent?.type;
                    const isComplete = finalLeftIndex === leftResult.events.length - 1;

                    let barColor = 'bg-[#12151c] border-[#1e242e] text-[#8e9aab]';
                    if (isHighlighted) {
                      if (currentType === 'COMPARE') barColor = 'bg-[#d97706]/20 border-[#d97706] text-[#d97706]';
                      else if (currentType === 'SWAP') barColor = 'bg-[#e11d48]/20 border-[#e11d48] text-[#e11d48]';
                      else if (currentType === 'SELECT') barColor = 'bg-[#0ea5e9]/20 border-[#0ea5e9] text-[#0ea5e9]';
                      else if (currentType === 'MARK_SORTED' || currentType === 'FOUND') barColor = 'bg-[#10b981]/25 border-[#10b981] text-[#10b981]';
                    } else if (isComplete || (currentType === 'MARK_SORTED' && leftEvent?.indices?.includes(idx))) {
                      barColor = 'bg-[#10b981]/15 border-[#10b981]/40 text-[#10b981]';
                    }

                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 min-w-[8px]">
                        <span className="text-[8px] font-mono-tech">{value}</span>
                        <div
                          className={`w-full rounded-sm border ${reducedMotion ? '' : 'transition-all duration-300'} ${barColor}`}
                          style={{ height: `${value * 1}px` }}
                        ></div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="relative w-full h-full bg-[#060709]/80 rounded overflow-hidden p-2 flex items-center justify-center">
                  <svg className="w-full h-full select-none" viewBox="0 0 680 400">
                    <defs>
                      <marker id="arrow" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#3b485c" />
                      </marker>
                      <marker id="arrow-active" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#d97706" />
                      </marker>
                      <marker id="arrow-visited" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#6366f1" />
                      </marker>
                    </defs>
                    {/* Draw Edges */}
                    {comparedGraphData.edges.map((edge: any, index: number) => {
                      const sourceNode = comparedGraphData.nodes.find((n: any) => n.id === edge.source);
                      const targetNode = comparedGraphData.nodes.find((n: any) => n.id === edge.target);
                      if (!sourceNode || !targetNode) return null;
                      const isVisitedEdge = leftGraphState?.traversedEdges.has(`${edge.source}-${edge.target}`) ||
                                            (!comparedGraphData.directed && leftGraphState?.traversedEdges.has(`${edge.target}-${edge.source}`));
                      const isActiveEdge = leftGraphState?.activeEdges.some((e: string[]) => 
                        (e[0] === edge.source && e[1] === edge.target) || 
                        (!comparedGraphData.directed && e[0] === edge.target && e[1] === edge.source)
                      );
                      let strokeColor = '#1e242e';
                      let strokeWidth = 1.5;
                      if (isActiveEdge) { strokeColor = '#d97706'; strokeWidth = 2.5; }
                      else if (isVisitedEdge) { strokeColor = '#6366f1'; strokeWidth = 2; }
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
                            markerEnd={comparedGraphData.directed ? (isActiveEdge ? "url(#arrow-active)" : isVisitedEdge ? "url(#arrow-visited)" : "url(#arrow)") : undefined}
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
                                fill={isActiveEdge ? "#d97706" : isVisitedEdge ? "#6366f1" : "#8e9aab"}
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
                    {comparedGraphData.nodes.map((node: any) => {
                      const isVisitedNode = leftGraphState?.visitedNodes.has(node.id);
                      const isActiveNode = leftGraphState?.activeNodes.includes(node.id);
                      let nodeFill = '#0d0f12';
                      let strokeColor = '#1e242e';
                      if (node.id === graphStartNode) { nodeFill = 'rgba(16, 185, 129, 0.08)'; strokeColor = '#10b981'; }
                      if (isActiveNode) { nodeFill = 'rgba(217, 119, 6, 0.2)'; strokeColor = '#d97706'; }
                      else if (isVisitedNode) { nodeFill = 'rgba(99, 102, 241, 0.05)'; strokeColor = '#6366f1'; }
                      return (
                        <g key={node.id}>
                          <circle cx={node.x} cy={node.y} r="18" fill={nodeFill} stroke={strokeColor} strokeWidth="1.5" className="transition-all duration-300" />
                          <text x={node.x} y={node.y + 3} textAnchor="middle" fill="#f1f3f5" className="font-mono text-[9px] font-bold">{node.label}</text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {/* Left Console Logs */}
            <div className="h-24 p-2 bg-[#060709] border-t border-[#1e242e] flex flex-col min-h-0">
              <span className="text-[8px] font-mono text-[#536071] border-b border-[#1e242e] pb-0.5 mb-1 uppercase font-bold">
                Left Telemetry stream
              </span>
              <div className="flex-1 overflow-y-auto font-mono text-[8px] text-[#8e9aab] flex flex-col gap-0.5 select-text">
                {isInputModified ? (
                  <div className="text-[#536071] italic p-1.5 text-center">Graph changed. Apply & Run to update trace.</div>
                ) : (
                  leftResult.events.map((ev, sIdx) => (
                    <div
                      key={sIdx}
                      onClick={() => handleLeftLogClick(sIdx)}
                      className={`p-0.5 rounded cursor-pointer leading-tight ${
                        sIdx === finalLeftIndex ? 'bg-[#1e242e] text-white font-bold' : 'hover:bg-[#12151c]/60'
                      }`}
                    >
                      [{String(sIdx + 1).padStart(3, '0')}] {ev.type}: {ev.description}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* Right Visualizer Canvas */}
          <div className={`flex flex-col min-h-0 ${mobileTab === 'right' ? 'flex' : 'hidden md:flex'}`}>
            <div className="bg-[#13171c]/45 border-b border-[#1e242e] px-4 py-2 flex items-center justify-between text-[10px] font-mono text-[#8e9aab]">
              <span className="text-white font-bold">{rightAlg?.name || 'Right Engine'}</span>
              <span>Frame: {finalRightIndex + 1} / {rightResult.events.length}</span>
            </div>

            <div className="flex-1 p-4 relative flex items-center justify-center overflow-auto grid-bg min-h-[160px]">
              {rightResult.error ? (
                <div className="max-w-xs bg-[#e11d48]/10 border border-[#e11d48]/30 rounded p-4 text-center select-text">
                  <h4 className="text-[10px] font-bold text-white uppercase tracking-wider font-mono mb-1">Engine Error</h4>
                  <p className="text-[9px] text-[#e11d48] leading-relaxed">{rightResult.error}</p>
                </div>
              ) : rightResult.events.length === 0 ? (
                <div className="font-mono text-[10px] text-[#536071]">Awaiting comparison setup...</div>
              ) : category !== 'graphs' ? (
                <div className="flex items-end justify-center gap-1 h-36 w-full max-w-sm px-2">
                  {(rightEvent?.values || frozenInput?.array || []).map((value: number, idx: number) => {
                    const isHighlighted = rightEvent?.indices?.includes(idx);
                    const currentType = rightEvent?.type;
                    const isComplete = finalRightIndex === rightResult.events.length - 1;

                    let barColor = 'bg-[#12151c] border-[#1e242e] text-[#8e9aab]';
                    if (isHighlighted) {
                      if (currentType === 'COMPARE') barColor = 'bg-[#d97706]/20 border-[#d97706] text-[#d97706]';
                      else if (currentType === 'SWAP') barColor = 'bg-[#e11d48]/20 border-[#e11d48] text-[#e11d48]';
                      else if (currentType === 'SELECT') barColor = 'bg-[#0ea5e9]/20 border-[#0ea5e9] text-[#0ea5e9]';
                      else if (currentType === 'MARK_SORTED' || currentType === 'FOUND') barColor = 'bg-[#10b981]/25 border-[#10b981] text-[#10b981]';
                    } else if (isComplete || (currentType === 'MARK_SORTED' && rightEvent?.indices?.includes(idx))) {
                      barColor = 'bg-[#10b981]/15 border-[#10b981]/40 text-[#10b981]';
                    }

                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 min-w-[8px]">
                        <span className="text-[8px] font-mono-tech">{value}</span>
                        <div
                          className={`w-full rounded-sm border ${reducedMotion ? '' : 'transition-all duration-300'} ${barColor}`}
                          style={{ height: `${value * 1}px` }}
                        ></div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="relative w-full h-full bg-[#060709]/80 rounded overflow-hidden p-2 flex items-center justify-center">
                  <svg className="w-full h-full select-none" viewBox="0 0 680 400">
                    <defs>
                      <marker id="arrow" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#3b485c" />
                      </marker>
                      <marker id="arrow-active" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#d97706" />
                      </marker>
                      <marker id="arrow-visited" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 2 L 10 5 L 0 8 z" fill="#6366f1" />
                      </marker>
                    </defs>
                    {/* Draw Edges */}
                    {comparedGraphData.edges.map((edge: any, index: number) => {
                      const sourceNode = comparedGraphData.nodes.find((n: any) => n.id === edge.source);
                      const targetNode = comparedGraphData.nodes.find((n: any) => n.id === edge.target);
                      if (!sourceNode || !targetNode) return null;
                      const isVisitedEdge = rightGraphState?.traversedEdges.has(`${edge.source}-${edge.target}`) ||
                                            (!comparedGraphData.directed && rightGraphState?.traversedEdges.has(`${edge.target}-${edge.source}`));
                      const isActiveEdge = rightGraphState?.activeEdges.some((e: string[]) => 
                        (e[0] === edge.source && e[1] === edge.target) || 
                        (!comparedGraphData.directed && e[0] === edge.target && e[1] === edge.source)
                      );
                      let strokeColor = '#1e242e';
                      let strokeWidth = 1.5;
                      if (isActiveEdge) { strokeColor = '#d97706'; strokeWidth = 2.5; }
                      else if (isVisitedEdge) { strokeColor = '#6366f1'; strokeWidth = 2; }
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
                            markerEnd={comparedGraphData.directed ? (isActiveEdge ? "url(#arrow-active)" : isVisitedEdge ? "url(#arrow-visited)" : "url(#arrow)") : undefined}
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
                                fill={isActiveEdge ? "#d97706" : isVisitedEdge ? "#6366f1" : "#8e9aab"}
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
                    {comparedGraphData.nodes.map((node: any) => {
                      const isVisitedNode = rightGraphState?.visitedNodes.has(node.id);
                      const isActiveNode = rightGraphState?.activeNodes.includes(node.id);
                      let nodeFill = '#0d0f12';
                      let strokeColor = '#1e242e';
                      if (node.id === graphStartNode) { nodeFill = 'rgba(16, 185, 129, 0.08)'; strokeColor = '#10b981'; }
                      if (isActiveNode) { nodeFill = 'rgba(217, 119, 6, 0.2)'; strokeColor = '#d97706'; }
                      else if (isVisitedNode) { nodeFill = 'rgba(99, 102, 241, 0.05)'; strokeColor = '#6366f1'; }
                      return (
                        <g key={node.id}>
                          <circle cx={node.x} cy={node.y} r="18" fill={nodeFill} stroke={strokeColor} strokeWidth="1.5" className="transition-all duration-300" />
                          <text x={node.x} y={node.y + 3} textAnchor="middle" fill="#f1f3f5" className="font-mono text-[9px] font-bold">{node.label}</text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {/* Right Console Logs */}
            <div className="h-24 p-2 bg-[#060709] border-t border-[#1e242e] flex flex-col min-h-0">
              <span className="text-[8px] font-mono text-[#536071] border-b border-[#1e242e] pb-0.5 mb-1 uppercase font-bold">
                Right Telemetry stream
              </span>
              <div className="flex-1 overflow-y-auto font-mono text-[8px] text-[#8e9aab] flex flex-col gap-0.5 select-text">
                {isInputModified ? (
                  <div className="text-[#536071] italic p-1.5 text-center">Graph changed. Apply & Run to update trace.</div>
                ) : (
                  rightResult.events.map((ev, sIdx) => (
                    <div
                      key={sIdx}
                      onClick={() => handleRightLogClick(sIdx)}
                      className={`p-0.5 rounded cursor-pointer leading-tight ${
                        sIdx === finalRightIndex ? 'bg-[#1e242e] text-white font-bold' : 'hover:bg-[#12151c]/60'
                      }`}
                    >
                      [{String(sIdx + 1).padStart(3, '0')}] {ev.type}: {ev.description}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* Mobile Analysis Panel (Stage 6 QA requirement) */}
          {mobileTab === 'analysis' && (
            <div className="flex md:hidden flex-col flex-1 min-h-0 bg-[#060709] p-4 gap-4 overflow-y-auto select-text">
              {/* Performance Table */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                  COMPARATIVE_PERFORMANCE_GRID
                </span>
                <table className="w-full text-left font-mono text-[9px] text-[#8e9aab] leading-normal">
                  <thead>
                    <tr className="border-b border-[#1e242e] text-[#536071] font-bold">
                      <th className="py-0.5 px-1 uppercase">Engine</th>
                      <th className="py-0.5 px-1 uppercase text-center">Ops</th>
                      <th className="py-0.5 px-1 text-right uppercase">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e242e]/40">
                    <tr>
                      <td className="py-1 px-1 font-sans text-white font-bold">{leftAlg?.name}</td>
                      <td className="py-1 px-1 text-center font-bold text-[#10b981]">{leftResult.stats?.operations}</td>
                      <td className="py-1 px-1 text-right font-bold text-white">{leftResult.stats ? `${leftResult.stats.executionTime.toFixed(3)} ms` : '0.000 ms'}</td>
                    </tr>
                    <tr>
                      <td className="py-1 px-1 font-sans text-white font-bold">{rightAlg?.name}</td>
                      <td className="py-1 px-1 text-center font-bold text-[#10b981]">{rightResult.stats?.operations}</td>
                      <td className="py-1 px-1 text-right font-bold text-white">{rightResult.stats ? `${rightResult.stats.executionTime.toFixed(3)} ms` : '0.000 ms'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Operations Chart */}
              <div className="flex flex-col gap-2 border-t border-[#1e242e] pt-3">
                <span className="text-[8px] font-mono text-[#536071] uppercase font-bold">Operations Comparison</span>
                {leftResult.stats && rightResult.stats && (
                  <div className="flex flex-col gap-1.5 font-mono text-[8px] text-[#8e9aab]">
                    <div>
                      <div className="flex justify-between text-white font-bold">
                        <span className="truncate max-w-[120px]">{leftAlg?.name}</span>
                        <span>{leftResult.stats.operations}</span>
                      </div>
                      <div className="w-full bg-[#1e242e] h-1.5 rounded-sm overflow-hidden mt-0.5">
                        <div
                          className="bg-[#10b981] h-full"
                          style={{ width: `${Math.round((leftResult.stats.operations / Math.max(leftResult.stats.operations, rightResult.stats.operations)) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-white font-bold">
                        <span className="truncate max-w-[120px]">{rightAlg?.name}</span>
                        <span>{rightResult.stats.operations}</span>
                      </div>
                      <div className="w-full bg-[#1e242e] h-1.5 rounded-sm overflow-hidden mt-0.5">
                        <div
                          className="bg-[#10b981] h-full"
                          style={{ width: `${Math.round((rightResult.stats.operations / Math.max(leftResult.stats.operations, rightResult.stats.operations)) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Analysis Text */}
              <div className="flex flex-col gap-1 border-t border-[#1e242e] pt-3">
                <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
                  EMPIRICAL_ANALYSIS_STREAM
                </span>
                <div className="bg-[#0c0d10] border border-[#1e242e] rounded p-2.5 font-mono text-[9px] text-[#8e9aab] leading-relaxed">
                  {analysisReport || 'Awaiting metrics analysis...'}
                </div>
              </div>
            </div>
          )}

        </div>

      </section>

      {/* ----------------- DIAGNOSTIC FOOTER: METRICS & ANALYSIS ----------------- */}
      <div className="absolute hidden lg:flex bg-[#0d0f12] border-t border-[#1e242e] left-0 bottom-0 w-full h-[155px] z-20 grid grid-cols-12 select-text">
        
        {/* Empirical Table & CSS Chart Comparison */}
        <div className="col-span-5 border-r border-[#1e242e] p-3 flex flex-col gap-1.5 overflow-y-auto">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
            COMPARATIVE_PERFORMANCE_GRID
          </span>
          <div className="flex gap-4">
            <table className="flex-1 text-left font-mono text-[9px] text-[#8e9aab] leading-normal">
              <thead>
                <tr className="border-b border-[#1e242e] text-[#536071] font-bold">
                  <th className="py-0.5 px-1 uppercase">Engine</th>
                  <th className="py-0.5 px-1 uppercase text-center">Compares</th>
                  <th className="py-0.5 px-1 uppercase text-center">Writes/Swps</th>
                  <th className="py-0.5 px-1 uppercase text-center">Total Ops</th>
                  <th className="py-0.5 px-1 text-right uppercase">Obs Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e242e]/40">
                <tr>
                  <td className="py-1 px-1 font-sans text-white font-bold">{leftAlg?.name}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#d97706]">{leftResult.stats?.comparisons}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#e11d48]">{leftResult.stats ? (leftResult.stats.swaps + leftResult.stats.updates) : 0}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#10b981]">{leftResult.stats?.operations}</td>
                  <td className="py-1 px-1 text-right font-bold text-white">{leftResult.stats ? `${leftResult.stats.executionTime.toFixed(3)} ms` : '0.000 ms'}</td>
                </tr>
                <tr>
                  <td className="py-1 px-1 font-sans text-white font-bold">{rightAlg?.name}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#d97706]">{rightResult.stats?.comparisons}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#e11d48]">{rightResult.stats ? (rightResult.stats.swaps + rightResult.stats.updates) : 0}</td>
                  <td className="py-1 px-1 text-center font-bold text-[#10b981]">{rightResult.stats?.operations}</td>
                  <td className="py-1 px-1 text-right font-bold text-white">{rightResult.stats ? `${rightResult.stats.executionTime.toFixed(3)} ms` : '0.000 ms'}</td>
                </tr>
              </tbody>
            </table>

            {/* Custom CSS Bar Charts representing total operation counts visually */}
            <div className="w-40 flex flex-col gap-2 justify-center border-l border-[#1e242e] pl-4 shrink-0">
              <span className="text-[8px] font-mono text-[#536071] uppercase font-bold">Operations Comparison</span>
              {leftResult.stats && rightResult.stats && (
                <div className="flex flex-col gap-1.5 font-mono text-[8px] text-[#8e9aab]">
                  <div>
                    <div className="flex justify-between text-white font-bold">
                      <span className="truncate max-w-[70px]">{leftAlg?.name}</span>
                      <span>{leftResult.stats.operations}</span>
                    </div>
                    <div className="w-full bg-[#1e242e] h-1.5 rounded-sm overflow-hidden mt-0.5">
                      <div
                        className="bg-[#10b981] h-full"
                        style={{ width: `${Math.round((leftResult.stats.operations / Math.max(leftResult.stats.operations, rightResult.stats.operations)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-white font-bold">
                      <span className="truncate max-w-[70px]">{rightAlg?.name}</span>
                      <span>{rightResult.stats.operations}</span>
                    </div>
                    <div className="w-full bg-[#1e242e] h-1.5 rounded-sm overflow-hidden mt-0.5">
                      <div
                        className="bg-[#10b981] h-full"
                        style={{ width: `${Math.round((rightResult.stats.operations / Math.max(leftResult.stats.operations, rightResult.stats.operations)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Analysis engine display center column */}
        <div className="col-span-4 border-r border-[#1e242e] p-3 flex flex-col gap-1 overflow-y-auto">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
            EMPIRICAL_ANALYSIS_STREAM
          </span>
          <div className="flex-1 bg-[#060709] border border-[#1e242e] rounded p-2.5 font-mono text-[9px] text-[#8e9aab] leading-relaxed select-text">
            {analysisReport || 'Awaiting metrics analysis...'}
          </div>
        </div>

        {/* Theoretical complexities metadata summary */}
        <div className="col-span-3 p-3 flex flex-col gap-1 overflow-y-auto">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#536071] border-b border-[#1e242e]/60 pb-1 font-bold">
            COMPLEXITY COMPARISON
          </span>
          <table className="w-full text-left font-mono text-[8px] text-[#8e9aab] leading-normal border-collapse">
            <thead>
              <tr className="text-[#536071] border-b border-[#1e242e]/40 font-bold">
                <th className="py-0.5 px-0.5">METRIC</th>
                <th className="py-0.5 px-0.5 text-center text-white truncate max-w-[50px]" title={leftAlg?.name}>{leftAlg?.name ? (leftAlg.name.length > 8 ? leftAlg.name.slice(0, 6) + '..' : leftAlg.name) : 'Left'}</th>
                <th className="py-0.5 px-0.5 text-center text-white truncate max-w-[50px]" title={rightAlg?.name}>{rightAlg?.name ? (rightAlg.name.length > 8 ? rightAlg.name.slice(0, 6) + '..' : rightAlg.name) : 'Right'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e242e]/20">
              <tr>
                <td className="py-0.5 px-0.5 font-bold text-white">BEST TIME</td>
                <td className="py-0.5 px-0.5 text-center text-[#10b981] font-bold">{leftAlg?.timeComplexity.best || 'N/A'}</td>
                <td className="py-0.5 px-0.5 text-center text-[#10b981] font-bold">{rightAlg?.timeComplexity.best || 'N/A'}</td>
              </tr>
              <tr>
                <td className="py-0.5 px-0.5 font-bold text-white">AVG TIME</td>
                <td className="py-0.5 px-0.5 text-center text-[#d97706] font-bold">{leftAlg?.timeComplexity.average || 'N/A'}</td>
                <td className="py-0.5 px-0.5 text-center text-[#d97706] font-bold">{rightAlg?.timeComplexity.average || 'N/A'}</td>
              </tr>
              <tr>
                <td className="py-0.5 px-0.5 font-bold text-white">WORST TIME</td>
                <td className="py-0.5 px-0.5 text-center text-[#e11d48] font-bold">{leftAlg?.timeComplexity.worst || 'N/A'}</td>
                <td className="py-0.5 px-0.5 text-center text-[#e11d48] font-bold">{rightAlg?.timeComplexity.worst || 'N/A'}</td>
              </tr>
              <tr>
                <td className="py-0.5 px-0.5 font-bold text-white">SPACE</td>
                <td className="py-0.5 px-0.5 text-center text-[#0ea5e9] font-bold">{leftAlg?.spaceComplexity || 'N/A'}</td>
                <td className="py-0.5 px-0.5 text-center text-[#0ea5e9] font-bold">{rightAlg?.spaceComplexity || 'N/A'}</td>
              </tr>
            </tbody>
          </table>
          <div className="text-[7.5px] text-[#536071] leading-relaxed border-t border-[#1e242e]/40 pt-1 mt-1 font-sans">
            {complexityInterpretation}
          </div>
        </div>

      </div>

    </div>
  );
};
