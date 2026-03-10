'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, Settings, ChevronLeft, LayoutGrid } from 'lucide-react';
import { useMissionControl } from '@/lib/store';
import { format } from 'date-fns';
import type { Workspace } from '@/lib/types';

interface HeaderProps {
  workspace?: Workspace;
  isPortrait?: boolean;
}

export function Header({ workspace, isPortrait = true }: HeaderProps) {
  const router = useRouter();
  const { agents, tasks, isOnline } = useMissionControl();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeSubAgents, setActiveSubAgents] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadSubAgentCount = async () => {
      try {
        const res = await fetch('/api/openclaw/sessions?session_type=subagent&status=active');
        if (res.ok) {
          const sessions = await res.json();
          setActiveSubAgents(sessions.length);
        }
      } catch (error) {
        console.error('Failed to load sub-agent count:', error);
      }
    };

    loadSubAgentCount();
    const interval = setInterval(loadSubAgentCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const workingAgents = agents.filter((a) => a.status === 'working').length;
  const activeAgents = workingAgents + activeSubAgents;
  const tasksInQueue = tasks.filter((t) => t.status !== 'done' && t.status !== 'review').length;

  const portraitWorkspaceHeader = !!workspace && isPortrait;

  return (
    <header
      className={`bg-gradient-to-r from-mc-bg-secondary/80 to-mc-bg-tertiary/80 backdrop-blur-2xl border-b border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.1)] px-3 md:px-6 z-50 transition-all duration-300 ${
        portraitWorkspaceHeader ? 'py-3 space-y-3' : 'h-16 flex items-center justify-between gap-4'
      }`}
    >
      {portraitWorkspaceHeader ? (
        <>
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/" className="flex items-center gap-1.5 p-1.5 rounded-full hover:bg-white/5 text-mc-text-secondary hover:text-white transition-all shrink-0">
                <ChevronLeft className="w-5 h-5" />
                <LayoutGrid className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl shadow-inner min-w-0 backdrop-blur-md">
                <span className="text-lg drop-shadow-md">{workspace.icon}</span>
                <span className="font-semibold truncate text-sm bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">{workspace.name}</span>
              </div>
            </div>

            <button onClick={() => router.push('/settings')} className="min-h-11 min-w-11 p-2.5 hover:bg-white/10 hover:shadow-lg rounded-full text-mc-text-secondary hover:text-white transition-all shrink-0" title="Settings">
              <Settings className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex items-center gap-2.5 px-4 min-h-11 rounded-full border shadow-sm text-xs font-bold tracking-wider transition-all ${
                isOnline
                  ? 'bg-green-500/10 border-green-500/30 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.15)]'
                  : 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shadow-lg ${isOnline ? 'bg-green-400 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]' : 'bg-red-500'}`} />
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </div>

            <div className="flex-1 grid grid-cols-2 gap-3">
              <div className="min-h-11 rounded-xl border border-white/5 bg-black/20 backdrop-blur-md shadow-inner px-3 flex items-center justify-center gap-2 text-xs transition-all hover:bg-black/30">
                <span className="text-mc-accent-cyan font-bold text-sm drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]">{activeAgents}</span>
                <span className="text-white/60 uppercase tracking-widest text-[10px]">active</span>
              </div>
              <div className="min-h-11 rounded-xl border border-white/5 bg-black/20 backdrop-blur-md shadow-inner px-3 flex items-center justify-center gap-2 text-xs transition-all hover:bg-black/30">
                <span className="text-mc-accent-purple font-bold text-sm drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]">{tasksInQueue}</span>
                <span className="text-white/60 uppercase tracking-widest text-[10px]">queued</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 md:gap-6 min-w-0">
            <div className="hidden sm:flex items-center gap-2.5 group cursor-pointer">
              <div className="p-2 rounded-xl bg-gradient-to-br from-mc-accent-cyan/20 to-blue-500/20 border border-white/10 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-105 transition-transform">
                <Zap className="w-5 h-5 text-mc-accent-cyan drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
              </div>
              <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 uppercase tracking-widest text-sm drop-shadow-sm">Mission Control</span>
            </div>

            {workspace ? (
              <div className="flex items-center gap-3 min-w-0">
                <Link href="/" className="hidden sm:flex items-center gap-1.5 p-1.5 rounded-full hover:bg-white/5 text-mc-text-secondary hover:text-white transition-all">
                  <ChevronLeft className="w-4 h-4" />
                  <LayoutGrid className="w-4 h-4" />
                </Link>
                <div className="hidden sm:block w-px h-5 bg-white/10" />
                <div className="flex items-center gap-2.5 px-3 md:px-4 py-1.5 bg-white/5 border border-white/10 shadow-inner backdrop-blur-md rounded-xl min-w-0 hover:bg-white/10 transition-colors cursor-default">
                  <span className="text-base md:text-lg drop-shadow-md">{workspace.icon}</span>
                  <span className="font-semibold truncate text-sm md:text-base text-white/90">{workspace.name}</span>
                </div>
              </div>
            ) : (
              <Link href="/" className="flex items-center gap-2.5 px-4 py-2 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl hover:bg-white/10 hover:shadow-lg transition-all">
                <LayoutGrid className="w-4 h-4 text-white/70" />
                <span className="text-sm font-medium text-white/90">All Workspaces</span>
              </Link>
            )}
          </div>

          {workspace && (
            <div className="hidden lg:flex items-center gap-12">
              <div className="flex flex-col items-center group cursor-default">
                <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-mc-accent-cyan to-blue-400 drop-shadow-[0_0_12px_rgba(6,182,212,0.4)] group-hover:scale-110 transition-transform">
                  {activeAgents}
                </div>
                <div className="text-[10px] text-white/50 uppercase tracking-widest font-semibold mt-0.5">Agents Active</div>
              </div>
              <div className="w-px h-8 bg-gradient-to-b from-transparent via-white/10 to-transparent" />
              <div className="flex flex-col items-center group cursor-default">
                <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-mc-accent-purple to-pink-400 drop-shadow-[0_0_12px_rgba(168,85,247,0.4)] group-hover:scale-110 transition-transform">
                  {tasksInQueue}
                </div>
                <div className="text-[10px] text-white/50 uppercase tracking-widest font-semibold mt-0.5">Tasks in Queue</div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/20 border border-white/5 shadow-inner">
              <span className="text-white/70 text-sm font-mono tracking-wider">{format(currentTime, 'HH:mm:ss')}</span>
            </div>
            
            <div
              className={`flex items-center gap-2.5 px-3 md:px-4 py-1.5 rounded-full border shadow-sm text-xs md:text-sm font-bold tracking-wider transition-all ${
                isOnline
                  ? 'bg-green-500/10 border-green-500/30 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.15)]'
                  : 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shadow-lg ${isOnline ? 'bg-green-400 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]' : 'bg-red-500'}`} />
              <span className="hidden sm:inline">{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
            </div>
            
            <button onClick={() => router.push('/settings')} className="p-2.5 hover:bg-white/10 border border-transparent hover:border-white/10 hover:shadow-lg rounded-full text-white/60 hover:text-white transition-all" title="Settings">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </>
      )}
    </header>
  );
}
