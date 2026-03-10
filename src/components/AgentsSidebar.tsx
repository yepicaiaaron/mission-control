'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronRight, ChevronLeft, Zap, ZapOff, Loader2, Search, Users } from 'lucide-react';
import { useMissionControl } from '@/lib/store';
import type { Agent, AgentStatus, OpenClawSession } from '@/lib/types';
import { AgentModal } from './AgentModal';
import { DiscoverAgentsModal } from './DiscoverAgentsModal';

type FilterTab = 'all' | 'working' | 'standby';

interface AgentsSidebarProps {
  workspaceId?: string;
  mobileMode?: boolean;
  isPortrait?: boolean;
}

export function AgentsSidebar({ workspaceId, mobileMode = false, isPortrait = true }: AgentsSidebarProps) {
  const { agents, selectedAgent, setSelectedAgent, agentOpenClawSessions, setAgentOpenClawSession } = useMissionControl();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [showDiscoverModal, setShowDiscoverModal] = useState(false);
  const [connectingAgentId, setConnectingAgentId] = useState<string | null>(null);
  const [activeSubAgents, setActiveSubAgents] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);

  const effectiveMinimized = mobileMode ? false : isMinimized;
  const toggleMinimize = () => setIsMinimized(!isMinimized);

  const loadOpenClawSessions = useCallback(async () => {
    for (const agent of agents) {
      try {
        const res = await fetch(`/api/agents/${agent.id}/openclaw`);
        if (res.ok) {
          const data = await res.json();
          if (data.linked && data.session) {
            setAgentOpenClawSession(agent.id, data.session as OpenClawSession);
          }
        }
      } catch (error) {
        console.error(`Failed to load OpenClaw session for ${agent.name}:`, error);
      }
    }
  }, [agents, setAgentOpenClawSession]);

  useEffect(() => {
    if (agents.length > 0) {
      loadOpenClawSessions();
    }
  }, [loadOpenClawSessions, agents.length]);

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

  const handleConnectToOpenClaw = async (agent: Agent, e: React.MouseEvent) => {
    e.stopPropagation();
    setConnectingAgentId(agent.id);

    try {
      const existingSession = agentOpenClawSessions[agent.id];

      if (existingSession) {
        const res = await fetch(`/api/agents/${agent.id}/openclaw`, { method: 'DELETE' });
        if (res.ok) {
          setAgentOpenClawSession(agent.id, null);
        }
      } else {
        const res = await fetch(`/api/agents/${agent.id}/openclaw`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          setAgentOpenClawSession(agent.id, data.session as OpenClawSession);
        } else {
          const error = await res.json();
          console.error('Failed to connect to OpenClaw:', error);
          alert(`Failed to connect: ${error.error || 'Unknown error'}`);
        }
      }
    } catch (error) {
      console.error('OpenClaw connection error:', error);
    } finally {
      setConnectingAgentId(null);
    }
  };

  const filteredAgents = agents.filter((agent) => {
    if (filter === 'all') return true;
    return agent.status === filter;
  });

  const getStatusBadge = (status: AgentStatus) => {
    switch(status) {
      case 'working': return 'bg-green-500/20 text-green-400 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.1)]';
      case 'standby': return 'bg-white/10 text-white/70 border border-white/10 shadow-sm';
      case 'offline': return 'bg-red-500/10 text-red-400 border border-red-500/20 shadow-sm';
      default: return 'bg-white/10 text-white/50 border border-white/5';
    }
  };

  return (
    <aside
      className={`bg-mc-bg-secondary/60 backdrop-blur-xl ${
        mobileMode ? 'border border-white/10 rounded-2xl h-full shadow-2xl' : 'border-r border-white/5 shadow-[10px_0_30px_rgba(0,0,0,0.2)]'
      } flex flex-col transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
        effectiveMinimized ? 'w-16' : mobileMode ? 'w-full' : 'w-72'
      } relative overflow-hidden`}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

      <div className="p-4 border-b border-white/10 relative z-10 bg-black/10 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {!mobileMode && (
              <button
                onClick={toggleMinimize}
                className="p-1.5 rounded-xl hover:bg-white/10 text-white/50 hover:text-white transition-all shadow-inner border border-transparent hover:border-white/5"
                aria-label={effectiveMinimized ? 'Expand agents' : 'Minimize agents'}
              >
                {effectiveMinimized ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
            {!effectiveMinimized && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-mc-accent-cyan drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                <span className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 uppercase tracking-widest drop-shadow-sm">Agents</span>
                <span className="bg-black/40 border border-white/10 shadow-inner text-white/70 text-[10px] font-bold px-2 py-0.5 rounded-full ml-1">
                  {agents.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {!effectiveMinimized && (
          <div className="mt-4">
            {activeSubAgents > 0 && (
              <div className="mb-4 px-3 py-2 bg-gradient-to-r from-green-500/20 to-green-500/5 border border-green-500/30 rounded-xl shadow-[0_0_15px_rgba(34,197,94,0.15)] animate-pulse-slow">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)]" />
                  <span className="text-white/90">Active Sub-Agents:</span>
                  <span className="font-bold text-green-400 drop-shadow-sm">{activeSubAgents}</span>
                </div>
              </div>
            )}

            <div className={`flex gap-2 p-1 bg-black/20 rounded-xl border border-white/5 shadow-inner ${mobileMode && isPortrait ? 'grid grid-cols-3' : ''}`}>
              {(['all', 'working', 'standby'] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`min-h-[38px] text-xs rounded-lg uppercase tracking-wider font-semibold transition-all duration-300 ${
                    mobileMode && isPortrait ? 'px-2 py-2 border border-white/5 shadow-sm' : 'flex-1 py-1.5'
                  } ${
                    filter === tab 
                      ? 'bg-gradient-to-r from-mc-accent-cyan/80 to-blue-500/80 text-white shadow-[0_4px_12px_rgba(6,182,212,0.3)] border border-white/10' 
                      : 'text-white/40 hover:text-white/80 hover:bg-white/5'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 relative z-10 custom-scrollbar pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {filteredAgents.map((agent, index) => {
          const openclawSession = agentOpenClawSessions[agent.id];
          const isWorking = agent.status === 'working';

          if (effectiveMinimized) {
            return (
              <div key={agent.id} className="flex justify-center py-2 relative group cursor-pointer" onClick={() => { setSelectedAgent(agent); setEditingAgent(agent); }}>
                <div className={`relative p-2 rounded-2xl border transition-all duration-300 ${isWorking ? 'bg-mc-accent-cyan/10 border-mc-accent-cyan/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'bg-black/20 border-white/10 hover:border-white/20'}`}>
                  <span className="text-2xl drop-shadow-md relative z-10 block hover:scale-110 transition-transform">{agent.avatar_emoji}</span>
                  {openclawSession && <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-[#1a1b26] shadow-[0_0_8px_rgba(34,197,94,0.6)] z-20" />}
                  {!!agent.is_master && <span className="absolute -top-1 -right-1 text-xs text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.8)] z-20">★</span>}
                  <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full shadow-[0_0_5px_rgba(0,0,0,0.5)] z-20 ${isWorking ? 'bg-green-400' : agent.status === 'standby' ? 'bg-white/40' : 'bg-red-400'}`} />
                </div>
                <div className="absolute left-[calc(100%+12px)] top-1/2 -translate-y-1/2 px-3 py-1.5 bg-black/80 backdrop-blur-md text-white font-medium text-xs rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-white/10 shadow-xl transition-opacity">
                  {agent.name}
                  <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-[5px] border-transparent border-r-black/80" />
                </div>
              </div>
            );
          }

          const isConnecting = connectingAgentId === agent.id;
          return (
            <div 
              key={agent.id} 
              className="animate-fade-in-up" 
              style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
            >
              <div className={`w-full rounded-xl transition-all duration-300 border ${
                selectedAgent?.id === agent.id 
                  ? 'bg-gradient-to-br from-white/10 to-transparent border-white/20 shadow-lg' 
                  : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 hover:shadow-md'
              } overflow-hidden group cursor-pointer`}
              onClick={() => { setSelectedAgent(agent); setEditingAgent(agent); }}
              >
                <div className="flex items-center gap-4 p-3.5">
                  <div className={`relative p-2.5 rounded-xl border shadow-inner transition-transform group-hover:scale-105 ${
                    isWorking ? 'bg-black/30 border-mc-accent-cyan/30 shadow-[inset_0_0_15px_rgba(6,182,212,0.15)]' : 'bg-black/20 border-white/10'
                  }`}>
                    <span className="text-3xl drop-shadow-lg block leading-none">{agent.avatar_emoji}</span>
                    {openclawSession && <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-400 rounded-full border-[3px] border-mc-bg-secondary shadow-[0_0_10px_rgba(34,197,94,0.6)]" />}
                    {!!agent.is_master && <span className="absolute -top-1.5 -right-1.5 text-sm text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)] rotate-12">★</span>}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[15px] truncate text-white/90 drop-shadow-sm">{agent.name}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest ${getStatusBadge(agent.status)}`}>
                        {agent.status}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-white/50 truncate bg-black/20 px-2 py-0.5 rounded border border-white/5 shadow-inner">
                        {agent.role}
                      </span>
                      {agent.source === 'gateway' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-gradient-to-r from-blue-500/30 to-blue-400/20 text-blue-300 border border-blue-500/20 rounded shadow-sm tracking-wider" title="Imported from Gateway">
                          GW
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!!agent.is_master && (
                  <div className="px-3 pb-3">
                    <button
                      onClick={(e) => handleConnectToOpenClaw(agent, e)}
                      disabled={isConnecting}
                      className={`w-full min-h-[36px] flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-bold tracking-wide transition-all duration-300 ${
                        openclawSession
                          ? 'bg-gradient-to-r from-green-500/20 to-green-600/10 text-green-400 border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.15)] hover:from-green-500/30 hover:to-green-600/20'
                          : 'bg-black/30 text-white/60 border border-white/10 shadow-inner hover:bg-white/10 hover:text-white hover:border-white/20 hover:shadow-lg'
                      }`}
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>CONNECTING...</span>
                        </>
                      ) : openclawSession ? (
                        <>
                          <Zap className="w-3.5 h-3.5" />
                          <span>OPENCLAW CONNECTED</span>
                        </>
                      ) : (
                        <>
                          <ZapOff className="w-3.5 h-3.5 opacity-70" />
                          <span>CONNECT TO OPENCLAW</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!effectiveMinimized && (
        <div className="p-4 border-t border-white/10 bg-black/10 backdrop-blur-md relative z-10 space-y-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 bg-gradient-to-r from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/10 hover:border-white/20 shadow-lg hover:shadow-xl rounded-xl text-sm font-bold tracking-wider text-white/80 hover:text-white transition-all duration-300 group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90 group-hover:scale-110" />
            ADD AGENT
          </button>
          
          <button
            onClick={() => setShowDiscoverModal(true)}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 bg-gradient-to-r from-blue-500/15 to-blue-400/5 hover:from-blue-500/25 hover:to-blue-400/15 border border-blue-500/20 hover:border-blue-400/40 shadow-[0_0_15px_rgba(59,130,246,0.1)] hover:shadow-[0_0_20px_rgba(59,130,246,0.2)] rounded-xl text-sm font-bold tracking-wider text-blue-300 hover:text-blue-200 transition-all duration-300 group"
          >
            <Search className="w-4 h-4 transition-transform group-hover:scale-110" />
            IMPORT FROM GATEWAY
          </button>
        </div>
      )}

      {showCreateModal && <AgentModal onClose={() => setShowCreateModal(false)} workspaceId={workspaceId} />}
      {editingAgent && <AgentModal agent={editingAgent} onClose={() => setEditingAgent(null)} workspaceId={workspaceId} />}
      {showDiscoverModal && <DiscoverAgentsModal onClose={() => setShowDiscoverModal(false)} workspaceId={workspaceId} />}
    </aside>
  );
}
