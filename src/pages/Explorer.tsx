import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALGORITHM_REGISTRY, CATEGORIES } from '../algorithms/metadata';
import { Play, GitCompare, Info } from 'lucide-react';

export const Explorer: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('sorting');

  const algorithms = Object.values(ALGORITHM_REGISTRY[selectedCategory] || {});

  return (
    <div className="flex-1 flex flex-col p-4 md:p-8 lg:p-12 max-w-7xl mx-auto w-full gap-8">
      {/* Editorial Title */}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight text-white uppercase font-mono">
          Algorithm Registry & Complexities
        </h2>
        <p className="text-[#8e9aab] text-xs">
          A dictionary of mathematical complexities, performance envelopes, and behaviors of standard algorithms.
        </p>
      </div>

      {/* High-density grid container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left selector panel */}
        <div className="lg:col-span-3 flex flex-col gap-2 bg-[#0d0f12] border border-[#1e242e] rounded p-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#536071] px-2 mb-1">
            Category Filter
          </span>
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`text-left text-xs font-mono uppercase tracking-wider px-3.5 py-2.5 rounded transition-all flex items-center justify-between border ${
                selectedCategory === cat.id
                  ? 'border-[#3b485c] bg-[#1e242e] text-[#d97706]'
                  : 'border-transparent text-[#8e9aab] hover:text-white hover:bg-[#12151c]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-60">
                ({Object.keys(ALGORITHM_REGISTRY[cat.id] || {}).length})
              </span>
            </button>
          ))}
          
          <div className="mt-4 p-3.5 bg-[#060709] border border-[#1e242e] rounded flex items-start gap-2 text-[10px] text-[#8e9aab] leading-relaxed select-text">
            <Info size={14} className="text-[#d97706] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white mb-1">Decoupled Telemetry</p>
              All listed entries run inside the sandboxed Web engine, tracking operations independently from rendering routines.
            </div>
          </div>
        </div>

        {/* Right list pane - technical directory layout */}
        <div className="lg:col-span-9 flex flex-col gap-4">
          <div className="bg-[#0d0f12] border border-[#1e242e] rounded overflow-hidden">
            <div className="bg-[#13171c] border-b border-[#1e242e] px-5 py-2.5 flex items-center justify-between text-[10px] font-mono text-[#8e9aab] uppercase tracking-wider">
              <span>ALGORITHM SPECIFICATION</span>
              <span>COMPLEXITY METRICS</span>
            </div>

            <div className="divide-y divide-[#1e242e]">
              {algorithms.map(alg => (
                <div key={alg.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-[#12151c]/40 transition-all">
                  
                  {/* Name and Description */}
                  <div className="flex-1 flex flex-col gap-2">
                    <h3 className="text-base font-bold text-white tracking-tight">{alg.name}</h3>
                    <p className="text-[#8e9aab] text-xs leading-relaxed max-w-xl select-text">
                      {alg.description}
                    </p>
                    <div className="flex gap-2 mt-1">
                      <button
                        onClick={() => navigate(`/visualize?category=${selectedCategory}&algorithm=${alg.id}`)}
                        className="px-3 py-1.5 bg-[#d97706]/10 border border-[#d97706]/35 hover:bg-[#d97706]/20 text-[#d97706] hover:text-white text-[10px] font-mono uppercase tracking-wider rounded transition-all flex items-center gap-1.5"
                      >
                        <Play size={10} fill="currentColor" /> Visualize
                      </button>
                      <button
                        onClick={() => navigate(`/compare?category=${selectedCategory}&left=${alg.id}`)}
                        className="px-3 py-1.5 bg-[#12151c] hover:bg-[#1e242e] border border-[#1e242e] text-[#f1f3f5] text-[10px] font-mono uppercase tracking-wider rounded transition-all flex items-center gap-1.5"
                      >
                        <GitCompare size={10} /> Compare
                      </button>
                    </div>
                  </div>

                  {/* Complexities Display */}
                  <div className="md:w-64 bg-[#060709] border border-[#1e242e] rounded p-3 flex flex-col gap-2 select-text">
                    <div className="flex items-center justify-between border-b border-[#1e242e]/60 pb-1.5 text-[9px] font-mono uppercase tracking-wider text-[#536071]">
                      <span>Growth Curve</span>
                      <span>Theoretical O</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-mono-tech">
                      <span className="text-[#8e9aab]">Time (Best):</span>
                      <span className="text-white font-bold">{alg.timeComplexity.best}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-mono-tech">
                      <span className="text-[#8e9aab]">Time (Average):</span>
                      <span className="text-[#d97706] font-bold">{alg.timeComplexity.average}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-mono-tech">
                      <span className="text-[#8e9aab]">Time (Worst):</span>
                      <span className="text-[#e11d48] font-bold">{alg.timeComplexity.worst}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#1e242e]/60 pt-1.5 text-[11px] font-mono-tech">
                      <span className="text-[#8e9aab]">Space Overhead:</span>
                      <span className="text-[#0ea5e9] font-bold">{alg.spaceComplexity}</span>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
