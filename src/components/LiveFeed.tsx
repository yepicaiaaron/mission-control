'use client';

import { useState } from 'react';
import { ChevronRight, ChevronLeft, Clock, Activity } from 'lucide-react';
import { useMissionControl } from '@/lib/store';
import type { Event } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';

type FeedFilter = 'all' | 'tasks' | 'agents';

interface LiveFeedProps {
  mobileMode?: boolean;
  isPortrait?: boolean;
}

export function LiveFeed({ mobileMode = false, isPortrait = true }: LiveFeedProps) {
  const { events } = useMissionControl();
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [isMinimized, setIsMinimized] = useState(false);

  const effectiveMinimized = mobileMode ? false : isMinimized;
  const toggleMinimize = () => setIsMinimized(!isMinimized);

  const filteredEvents = events.filter((event) => {
    if (filter === 'all') return true;
    if (filter === 'tasks') return ['task_created', 'task_assigned', 'task_status_changed', 'task_completed'].includes(event.type);
    if (filter === 'agents') return ['agent_joined', 'agent_status_changed', 'message_sent'].includes(event.type);
    return true;
  });

  return (
    <aside
      className={`bg-mc-bg-secondary/60 backdrop-blur-xl ${
        mobileMode ? 'border border-white/10 rounded-2xl h-full shadow-2xl' : 'border-l border-white/5 shadow-[-10px_0_30px_rgba(0,0,0,0.2)]'
      } flex flex-col transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
        effectiveMinimized ? 'w-16' : mobileMode ? 'w-full' : 'w-80'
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
                aria-label={effectiveMinimized ? 'Expand feed' : 'Minimize feed'}
              >
                {effectiveMinimized ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            )}
            {!effectiveMinimized && (
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-mc-accent-purple drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
                <span className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 uppercase tracking-widest drop-shadow-sm">Live Feed</span>
              </div>
            )}
          </div>
        </div>

        {!effectiveMinimized && (
          <div className={`mt-4 ${mobileMode && isPortrait ? 'grid grid-cols-3 gap-2' : 'flex gap-2 p-1 bg-black/20 rounded-xl border border-white/5 shadow-inner'}`}>
            {(['all', 'tasks', 'agents'] as FeedFilter[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`min-h-[38px] text-xs rounded-lg uppercase tracking-wider font-semibold transition-all duration-300 ${
                  mobileMode && isPortrait ? 'px-2 py-2 border border-white/5 shadow-sm' : 'flex-1 py-1.5'
                } ${
                  filter === tab 
                    ? 'bg-gradient-to-r from-mc-accent-purple/80 to-mc-accent-pink/80 text-white shadow-[0_4px_12px_rgba(168,85,247,0.3)] border border-white/10' 
                    : 'text-white/40 hover:text-white/80 hover:bg-white/5'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}
      </div>

      {!effectiveMinimized && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2 pb-[calc(1rem+env(safe-area-inset-bottom))] relative z-10 custom-scrollbar">
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full opacity-50 space-y-3">
              <Activity className="w-8 h-8 text-white/20" />
              <div className="text-sm font-medium tracking-wider uppercase text-white/40">No events yet</div>
            </div>
          ) : (
            filteredEvents.map((event, index) => (
              <div key={event.id} className="animate-fade-in-up" style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}>
                <EventItem event={event} />
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  );
}

function EventItem({ event }: { event: Event }) {
  const getEventIcon = (type: string) => {
    switch (type) {
      case 'task_created': return '📋';
      case 'task_assigned': return '👤';
      case 'task_status_changed': return '🔄';
      case 'task_completed': return '✅';
      case 'message_sent': return '💬';
      case 'agent_joined': return '🎉';
      case 'agent_status_changed': return '🔔';
      case 'system': return '⚙️';
      default: return '📌';
    }
  };

  const isTaskEvent = ['task_created', 'task_assigned', 'task_completed'].includes(event.type);
  const isHighlight = event.type === 'task_created' || event.type === 'task_completed';

  return (
    <div
      className={`p-3 rounded-xl border transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 cursor-default ${
        isHighlight 
          ? 'bg-gradient-to-br from-mc-accent-pink/10 to-transparent border-mc-accent-pink/30 shadow-[0_4px_15px_rgba(236,72,153,0.1)]' 
          : 'bg-white/5 border-white/5 hover:border-white/10 hover:bg-white/10 shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`flex items-center justify-center w-8 h-8 rounded-lg text-sm bg-black/20 border shadow-inner ${
          isHighlight ? 'border-mc-accent-pink/40 shadow-[inset_0_0_10px_rgba(236,72,153,0.2)]' : 'border-white/10'
        }`}>
          <span className="drop-shadow-md">{getEventIcon(event.type)}</span>
        </div>
        
        <div className="flex-1 min-w-0 pt-0.5">
          <p className={`text-sm leading-snug font-medium drop-shadow-sm ${isTaskEvent ? 'text-mc-accent-pink/90' : 'text-white/80'}`}>
            {event.message}
          </p>
          <div className="flex items-center gap-1.5 mt-2 text-[10px] font-bold tracking-wider text-white/40 uppercase">
            <Clock className="w-3 h-3" />
            {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
          </div>
        </div>
      </div>
    </div>
  );
}
