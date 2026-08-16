import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Terminal, Database, Cpu, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#060709] text-[#f1f3f5] flex flex-col grid-bg select-none">
      {/* High-density Laboratory Header */}
      <header className="bg-[#0d0f12] border-b border-[#1e242e] px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
            <div className="p-1.5 bg-[#d97706]/10 border border-[#d97706]/35 rounded text-[#d97706]">
              <Cpu size={18} />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight uppercase text-white flex items-center gap-2">
                ALGO-LAB <span className="text-[10px] font-mono bg-[#1e242e] text-[#8e9aab] px-1.5 py-0.5 rounded font-normal lowercase">v1.0.0-beta</span>
              </h1>
              <p className="text-[9px] text-[#8e9aab] font-mono uppercase tracking-wider">Universal Computational Engine</p>
            </div>
          </Link>
        </div>

        {/* Desktop Workspace Navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider px-3.5 py-1.5 border rounded transition-all ${
                isActive
                  ? 'border-[#3b485c] bg-[#1e242e]/55 text-white'
                  : 'border-transparent text-[#8e9aab] hover:text-white hover:bg-[#0d0f12]/80'
              }`
            }
          >
            Overview
          </NavLink>
          <NavLink
            to="/explorer"
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider px-3.5 py-1.5 border rounded transition-all ${
                isActive
                  ? 'border-[#3b485c] bg-[#1e242e]/55 text-white'
                  : 'border-transparent text-[#8e9aab] hover:text-white hover:bg-[#0d0f12]/80'
              }`
            }
          >
            Explorer
          </NavLink>
          <NavLink
            to="/visualize"
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider px-3.5 py-1.5 border rounded transition-all ${
                isActive
                  ? 'border-[#3b485c] bg-[#1e242e]/55 text-white'
                  : 'border-transparent text-[#8e9aab] hover:text-white hover:bg-[#0d0f12]/80'
              }`
            }
          >
            Visualizer
          </NavLink>
          <NavLink
            to="/compare"
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider px-3.5 py-1.5 border rounded transition-all ${
                isActive
                  ? 'border-[#3b485c] bg-[#1e242e]/55 text-white'
                  : 'border-transparent text-[#8e9aab] hover:text-white hover:bg-[#0d0f12]/80'
              }`
            }
          >
            Comparison Mode
          </NavLink>
        </nav>

        {/* Mobile Navigation Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-1.5 bg-[#12151c] border border-[#1e242e] text-[#8e9aab] hover:text-white rounded"
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {/* Mobile Menu Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0d0f12] border-b border-[#1e242e] flex flex-col p-4 gap-2 z-40">
          <NavLink
            to="/"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider p-2.5 border rounded transition-all ${
                isActive ? 'border-[#3b485c] bg-[#1e242e]/55 text-white' : 'border-transparent text-[#8e9aab]'
              }`
            }
          >
            Overview
          </NavLink>
          <NavLink
            to="/explorer"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider p-2.5 border rounded transition-all ${
                isActive ? 'border-[#3b485c] bg-[#1e242e]/55 text-white' : 'border-transparent text-[#8e9aab]'
              }`
            }
          >
            Explorer
          </NavLink>
          <NavLink
            to="/visualize"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider p-2.5 border rounded transition-all ${
                isActive ? 'border-[#3b485c] bg-[#1e242e]/55 text-white' : 'border-transparent text-[#8e9aab]'
              }`
            }
          >
            Visualizer
          </NavLink>
          <NavLink
            to="/compare"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `text-xs font-mono uppercase tracking-wider p-2.5 border rounded transition-all ${
                isActive ? 'border-[#3b485c] bg-[#1e242e]/55 text-white' : 'border-transparent text-[#8e9aab]'
              }`
            }
          >
            Comparison Mode
          </NavLink>
        </div>
      )}

      {/* Main Workspace Body */}
      <main className="flex-1 flex flex-col min-h-0">
        {children}
      </main>

      {/* Diagnostics Status Bar */}
      <footer className="bg-[#0d0f12] border-t border-[#1e242e] px-4 md:px-6 py-1.5 flex items-center justify-between text-[10px] font-mono text-[#8e9aab]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse"></span>
            SYS_STATUS: ONLINE
          </span>
          <span className="text-[#536071] hidden sm:inline">|</span>
          <span className="hidden sm:flex items-center gap-1"><Terminal size={11} /> PIPELINE: DECOUPLED_UI</span>
        </div>
        <div className="flex items-center gap-3">
          <span>FPS: 60 / s</span>
          <span className="text-[#536071]">|</span>
          <span className="flex items-center gap-1"><Database size={11} /> BUF_STATE: OK</span>
        </div>
      </footer>
    </div>
  );
};
