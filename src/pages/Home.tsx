import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, GitCompare, Terminal, Sparkles } from 'lucide-react';
export const Home: React.FC = () => {
  // Live simulation states for the hero visualizer
  const [array, setArray] = useState<number[]>([45, 12, 85, 32, 60, 23, 77, 9, 51, 93]);
  const [activeIndices, setActiveIndices] = useState<number[]>([]);
  const [sortedIndices, setSortedIndices] = useState<number[]>([]);
  const [logs, setLogs] = useState<string[]>([
    'SYSTEM: Initialized Core Engine',
    'LOAD: Loaded 9 algorithm models',
    'IDLE: Awaiting user instructions...'
  ]);

  // Run a continuous bubble-sort simulation loop to demonstrate algorithmic action
  useEffect(() => {
    let currentArray = [...array];
    let isSorting = true;
    let i = 0;
    let j = 0;
    let stepCount = 0;
    let comparisons = 0;
    let swaps = 0;

    const interval = setInterval(() => {
      if (!isSorting) {
        // Reset and shuffle
        currentArray = Array.from({ length: 10 }, () => Math.floor(Math.random() * 90) + 10);
        setArray(currentArray);
        setActiveIndices([]);
        setSortedIndices([]);
        setLogs(prev => [
          `[cycle ${++stepCount}] SHUFFLE: Dataset randomized.`,
          ...prev.slice(0, 4)
        ]);
        isSorting = true;
        i = 0;
        j = 0;
        comparisons = 0;
        swaps = 0;
        return;
      }

      const n = currentArray.length;
      if (i < n - 1) {
        setActiveIndices([j, j + 1]);
        comparisons++;
        
        if (currentArray[j] > currentArray[j + 1]) {
          // Swap
          const temp = currentArray[j];
          currentArray[j] = currentArray[j + 1];
          currentArray[j + 1] = temp;
          swaps++;
          setArray([...currentArray]);
          setLogs(prev => [
            `[step ${comparisons}] SWAP: idx ${j} and ${j+1} (${currentArray[j+1]} > ${currentArray[j]})`,
            ...prev.slice(0, 4)
          ]);
        } else {
          setLogs(prev => [
            `[step ${comparisons}] COMPARE: idx ${j} (${currentArray[j]}) and ${j+1} (${currentArray[j+1]})`,
            ...prev.slice(0, 4)
          ]);
        }

        j++;
        if (j >= n - i - 1) {
          setSortedIndices(prev => [...prev, n - i - 1]);
          j = 0;
          i++;
        }
      } else {
        // Finished sorting
        setSortedIndices(Array.from({ length: n }, (_, k) => k));
        setActiveIndices([]);
        isSorting = false;
        setLogs(prev => [
          `COMPLETE: Sorted array in ${comparisons} compares and ${swaps} swaps.`,
          ...prev.slice(0, 4)
        ]);
      }
    }, 850);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 lg:p-16 max-w-7xl mx-auto w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full">
        
        {/* Editorial Text Column */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#d97706]/10 border border-[#d97706]/25 rounded text-xs font-mono text-[#d97706] w-max">
            <Sparkles size={13} />
            <span>INTERACTIVE COMPUTATIONAL WORKBENCH</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Visualize. Compare.<br />
            <span className="text-[#d97706]">Understand Algorithms.</span>
          </h2>

          <p className="text-[#8e9aab] text-sm md:text-base leading-relaxed max-w-lg">
            Algo-Lab is a technical development environment for testing and evaluating computer science algorithms. By decoupling algorithm runtime models from visual rendering layers, the platform delivers microsecond-accurate data benchmarking, side-by-side comparative execution, and state telemetry.
          </p>

          <div className="flex flex-wrap gap-3.5 mt-2">
            <Link
              to="/visualize"
              className="px-5 py-2.5 bg-[#d97706] hover:bg-[#b45309] text-black font-semibold text-xs uppercase tracking-wider rounded font-mono transition-all flex items-center gap-2"
            >
              <Play size={13} fill="currentColor" /> Enter Visualizer
            </Link>
            <Link
              to="/compare"
              className="px-5 py-2.5 bg-[#12151c] hover:bg-[#1a202c] border border-[#1e242e] text-[#f1f3f5] font-semibold text-xs uppercase tracking-wider rounded font-mono transition-all flex items-center gap-2"
            >
              <GitCompare size={13} /> Compare Workbench
            </Link>
          </div>
        </div>

        {/* Technical Visual Representation (oscilloscope / lab widget) */}
        <div className="lg:col-span-6 bg-[#0d0f12] border border-[#1e242e] rounded-lg overflow-hidden flex flex-col h-[380px] w-full">
          {/* Diagnostic Window Header */}
          <div className="bg-[#13171c] border-b border-[#1e242e] px-4 py-2 flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#8e9aab] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d97706] animate-ping"></span>
              LIVE_ENGINE_MONITOR
            </span>
            <div className="flex gap-1">
              <span className="w-2 h-2 rounded-full bg-[#1e242e]"></span>
              <span className="w-2 h-2 rounded-full bg-[#1e242e]"></span>
              <span className="w-2 h-2 rounded-full bg-[#1e242e]"></span>
            </div>
          </div>

          {/* Oscilloscope Grid Visualizer */}
          <div className="flex-1 relative bg-[#060709] p-6 flex flex-col justify-end border-b border-[#1e242e] grid-bg">
            {/* Simulation Canvas */}
            <div className="flex items-end justify-between h-40 gap-1.5 md:gap-2.5">
              {array.map((value, idx) => {
                const isActive = activeIndices.includes(idx);
                const isSorted = sortedIndices.includes(idx);
                
                let barColor = 'bg-[#1e242e] border-[#3b485c]'; // Default state
                if (isActive) barColor = 'bg-[#d97706]/75 border-[#d97706]'; // Comparing
                else if (isSorted) barColor = 'bg-[#10b981]/25 border-[#10b981]/60'; // Sorted

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[9px] font-mono text-[#8e9aab]">{value}</span>
                    <div
                      className={`w-full rounded-sm border transition-all duration-300 ${barColor}`}
                      style={{ height: `${value * 1.2}px` }}
                    ></div>
                    <span className="text-[8px] font-mono text-[#536071]">{idx}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Running Engine Trace Logs */}
          <div className="bg-[#0c0d0f] p-3.5 h-[100px] overflow-y-hidden font-mono text-[9px] text-[#8e9aab] flex flex-col gap-1">
            <div className="text-[#536071] border-b border-[#1e242e]/60 pb-1 mb-1 uppercase tracking-wider flex items-center gap-1">
              <Terminal size={10} /> console log stream:
            </div>
            {logs.map((log, index) => (
              <div key={index} className="truncate select-text">
                <span className="text-[#536071] mr-1">&gt;</span> {log}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
