'use client';

import { useState } from 'react';
import { Plus, ChevronRight, GripVertical, ArrowRightLeft, Target } from 'lucide-react';
import { useMissionControl } from '@/lib/store';
import { triggerAutoDispatch, shouldTriggerAutoDispatch } from '@/lib/auto-dispatch';
import type { Task, TaskStatus } from '@/lib/types';
import { TaskModal } from './TaskModal';
import { formatDistanceToNow } from 'date-fns';

interface MissionQueueProps {
  workspaceId?: string;
  mobileMode?: boolean;
  isPortrait?: boolean;
}

const COLUMNS: { id: TaskStatus; label: string; color: string; borderTop: string }[] = [
  { id: 'planning', label: 'Planning', color: 'from-purple-500/20 to-purple-900/10 border-purple-500/30 text-purple-300', borderTop: 'border-t-purple-500 shadow-[0_-4px_20px_-10px_rgba(168,85,247,0.5)]' },
  { id: 'inbox', label: 'Inbox', color: 'from-pink-500/20 to-pink-900/10 border-pink-500/30 text-pink-300', borderTop: 'border-t-pink-500 shadow-[0_-4px_20px_-10px_rgba(236,72,153,0.5)]' },
  { id: 'assigned', label: 'Assigned', color: 'from-yellow-500/20 to-yellow-900/10 border-yellow-500/30 text-yellow-300', borderTop: 'border-t-yellow-500 shadow-[0_-4px_20px_-10px_rgba(234,179,8,0.5)]' },
  { id: 'in_progress', label: 'In Progress', color: 'from-blue-500/20 to-blue-900/10 border-blue-500/30 text-blue-300', borderTop: 'border-t-blue-500 shadow-[0_-4px_20px_-10px_rgba(59,130,246,0.5)]' },
  { id: 'testing', label: 'Testing', color: 'from-cyan-500/20 to-cyan-900/10 border-cyan-500/30 text-cyan-300', borderTop: 'border-t-cyan-500 shadow-[0_-4px_20px_-10px_rgba(6,182,212,0.5)]' },
  { id: 'review', label: 'Review', color: 'from-indigo-500/20 to-indigo-900/10 border-indigo-500/30 text-indigo-300', borderTop: 'border-t-indigo-500 shadow-[0_-4px_20px_-10px_rgba(99,102,241,0.5)]' },
  { id: 'verification', label: 'Verification', color: 'from-orange-500/20 to-orange-900/10 border-orange-500/30 text-orange-300', borderTop: 'border-t-orange-500 shadow-[0_-4px_20px_-10px_rgba(249,115,22,0.5)]' },
  { id: 'done', label: 'Done', color: 'from-green-500/20 to-green-900/10 border-green-500/30 text-green-300', borderTop: 'border-t-green-500 shadow-[0_-4px_20px_-10px_rgba(34,197,94,0.5)]' },
];

export function MissionQueue({ workspaceId, mobileMode = false, isPortrait = true }: MissionQueueProps) {
  const { tasks, updateTaskStatus, addEvent } = useMissionControl();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [mobileStatus, setMobileStatus] = useState<TaskStatus>('planning');
  const [statusMoveTask, setStatusMoveTask] = useState<Task | null>(null);

  const getTasksByStatus = (status: TaskStatus) => tasks.filter((task) => task.status === status);

  const updateTaskStatusWithPersist = async (task: Task, targetStatus: TaskStatus) => {
    if (task.status === targetStatus) return;

    updateTaskStatus(task.id, targetStatus);

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus }),
      });

      if (res.ok) {
        addEvent({
          id: task.id + '-' + Date.now(),
          type: targetStatus === 'done' ? 'task_completed' : 'task_status_changed',
          task_id: task.id,
          message: `Task "${task.title}" moved to ${targetStatus}`,
          created_at: new Date().toISOString(),
        });

        if (shouldTriggerAutoDispatch(task.status, targetStatus, task.assigned_agent_id)) {
          const result = await triggerAutoDispatch({
            taskId: task.id,
            taskTitle: task.title,
            agentId: task.assigned_agent_id,
            agentName: task.assigned_agent?.name || 'Unknown Agent',
            workspaceId: task.workspace_id,
          });

          if (!result.success) {
            console.error('Auto-dispatch failed:', result.error);
          }
        }
      }
    } catch (error) {
      console.error('Failed to update task status:', error);
      updateTaskStatus(task.id, task.status);
    }
  };

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    if (mobileMode) return;
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (mobileMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    if (mobileMode) return;
    e.preventDefault();
    if (!draggedTask || draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    await updateTaskStatusWithPersist(draggedTask, targetStatus);
    setDraggedTask(null);
  };

  const mobileTasks = getTasksByStatus(mobileStatus);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-mc-bg-tertiary/20 via-mc-bg to-mc-bg-secondary/40">
      <div className="p-4 md:px-6 border-b border-white/10 flex items-center justify-between bg-black/20 backdrop-blur-xl relative z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-white/10 shadow-[0_0_15px_rgba(236,72,153,0.2)]">
            <Target className="w-5 h-5 text-pink-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]" />
          </div>
          <span className="text-sm font-bold uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70 drop-shadow-sm">Mission Queue</span>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-5 min-h-[44px] bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white rounded-xl text-sm font-bold tracking-wider shadow-[0_4px_15px_rgba(236,72,153,0.4)] hover:shadow-[0_6px_25px_rgba(236,72,153,0.6)] transition-all duration-300 transform hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          NEW TASK
        </button>
      </div>

      {!mobileMode ? (
        <div className="flex-1 flex gap-5 p-5 overflow-x-auto custom-scrollbar relative z-0">
          {COLUMNS.map((column, index) => {
            const columnTasks = getTasksByStatus(column.id);
            return (
              <div
                key={column.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, column.id)}
              >
                <div
                  className={`flex-1 w-[280px] h-full flex flex-col bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 border-t-[3px] shadow-xl ${column.borderTop} transition-all duration-300 hover:shadow-2xl overflow-hidden group`}
                >
                  <div className={`p-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r ${column.color} relative overflow-hidden`}>
                    <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-sm font-bold uppercase tracking-widest drop-shadow-md z-10">{column.label}</span>
                    <span className="text-xs bg-black/40 border border-white/10 px-2.5 py-1 rounded-full text-white/90 font-bold shadow-inner z-10 backdrop-blur-sm">
                      {columnTasks.length}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                    {columnTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onDragStart={handleDragStart}
                        onClick={() => setEditingTask(task)}
                        onMoveStatus={() => setStatusMoveTask(task)}
                        isDragging={draggedTask?.id === task.id}
                        mobileMode={false}
                        portraitMode={false}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`flex-1 overflow-y-auto ${isPortrait ? 'p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]' : 'p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'}`}>
          <div className={`flex gap-3 overflow-x-auto custom-scrollbar ${isPortrait ? 'pb-4' : 'pb-3'}`}>
            {COLUMNS.map((column) => {
              const count = getTasksByStatus(column.id).length;
              const selected = mobileStatus === column.id;
              return (
                <button
                  key={column.id}
                  onClick={() => setMobileStatus(column.id)}
                  className={`min-h-[44px] px-5 rounded-xl border whitespace-nowrap font-bold tracking-wider transition-all duration-300 shadow-sm ${isPortrait ? 'text-sm' : 'text-xs'} ${
                    selected
                      ? 'bg-gradient-to-r from-mc-accent-cyan to-blue-500 text-white border-transparent shadow-[0_4px_15px_rgba(6,182,212,0.4)] transform scale-105'
                      : 'bg-black/30 backdrop-blur-md border-white/10 text-white/60 hover:text-white/90 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  {column.label} ({count})
                </button>
              );
            })}
          </div>

          <div className={`min-w-0 ${isPortrait ? 'space-y-4' : 'space-y-3'}`}>
            {mobileTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 bg-black/20 border border-white/5 rounded-2xl shadow-inner backdrop-blur-md">
                <Target className="w-10 h-10 text-white/20 mb-3" />
                <div className="text-sm font-bold tracking-widest text-white/40 uppercase">No tasks in this status</div>
              </div>
            ) : (
              mobileTasks.map((task, index) => (
                <div key={task.id} className="animate-fade-in-up" style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}>
                  <TaskCard
                    task={task}
                    onDragStart={handleDragStart}
                    onClick={() => setEditingTask(task)}
                    onMoveStatus={() => setStatusMoveTask(task)}
                    isDragging={false}
                    mobileMode
                    portraitMode={isPortrait}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showCreateModal && <TaskModal onClose={() => setShowCreateModal(false)} workspaceId={workspaceId} />}
      {editingTask && <TaskModal task={editingTask} onClose={() => setEditingTask(null)} workspaceId={workspaceId} />}

      {mobileMode && statusMoveTask && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 flex items-end sm:items-center sm:justify-center transition-opacity" onClick={() => setStatusMoveTask(null)}>
          <div
            className="w-full sm:max-w-md bg-mc-bg-secondary/90 border border-white/10 rounded-[2rem] rounded-b-none sm:rounded-[2rem] p-6 shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-xl bg-gradient-to-br from-mc-accent-cyan/20 to-blue-500/20 border border-white/10 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <ArrowRightLeft className="w-5 h-5 text-mc-accent-cyan" />
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-widest text-white/50 uppercase mb-1">Move Task</div>
                <div className="font-bold text-lg leading-tight line-clamp-2 drop-shadow-sm text-white/90">{statusMoveTask.title}</div>
              </div>
            </div>
            
            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto custom-scrollbar pr-2">
              {COLUMNS.map((column) => {
                const isCurrent = statusMoveTask.status === column.id;
                return (
                  <button
                    key={column.id}
                    onClick={async () => {
                      await updateTaskStatusWithPersist(statusMoveTask, column.id);
                      setStatusMoveTask(null);
                    }}
                    disabled={isCurrent}
                    className={`w-full min-h-[52px] px-5 rounded-xl border text-left text-sm font-bold tracking-wider transition-all duration-300 flex items-center justify-between ${
                      isCurrent 
                        ? 'bg-black/40 border-transparent text-white/30 cursor-not-allowed shadow-inner' 
                        : 'bg-gradient-to-r from-white/5 to-white/10 border-white/10 text-white/80 hover:text-white hover:from-white/10 hover:to-white/15 hover:border-white/20 hover:shadow-lg'
                    }`}
                  >
                    {column.label}
                    {isCurrent && <span className="text-[10px] bg-black/40 px-2 py-1 rounded-md border border-white/5">CURRENT</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface TaskCardProps {
  task: Task;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onClick: () => void;
  onMoveStatus: () => void;
  isDragging: boolean;
  mobileMode: boolean;
  portraitMode?: boolean;
}

function TaskCard({ task, onDragStart, onClick, onMoveStatus, isDragging, mobileMode, portraitMode = true }: TaskCardProps) {
  const priorityStyles = {
    low: 'text-white/40 drop-shadow-none',
    normal: 'text-mc-accent drop-shadow-[0_0_5px_rgba(168,85,247,0.5)]',
    high: 'text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]',
    urgent: 'text-red-400 drop-shadow-[0_0_5px_rgba(248,113,113,0.5)]',
  };

  const priorityDots = {
    low: 'bg-white/20 shadow-inner',
    normal: 'bg-mc-accent shadow-[0_0_8px_rgba(168,85,247,0.8)]',
    high: 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)] animate-pulse-slow',
    urgent: 'bg-red-500 shadow-[0_0_8px_rgba(248,113,113,0.8)] animate-pulse',
  };

  const isPlanning = task.status === 'planning';
  const isAssigned = task.status === 'assigned';
  const dispatchError = task.planning_dispatch_error;

  return (
    <div
      draggable={!mobileMode}
      onDragStart={(e) => onDragStart(e, task)}
      onClick={onClick}
      className={`group bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm border rounded-xl cursor-pointer transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:-translate-y-1 relative overflow-hidden ${
        isDragging ? 'opacity-40 scale-95 shadow-inner border-white/5' : ''
      } ${isPlanning ? 'border-purple-500/40 hover:border-purple-400/80 shadow-[inset_0_0_15px_rgba(168,85,247,0.1)]' : 'border-white/10 hover:border-white/30'}`}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      {!mobileMode && (
        <div className="flex items-center justify-center py-1.5 border-b border-white/5 opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 backdrop-blur-md">
          <GripVertical className="w-4 h-4 text-white/30 cursor-grab hover:text-white/60 transition-colors" />
        </div>
      )}

      <div className={`${portraitMode ? 'p-4' : 'p-3.5'} relative z-10`}>
        <h4 className={`font-bold leading-tight line-clamp-2 drop-shadow-md text-white/90 ${portraitMode ? 'text-[15px] mb-4' : 'text-sm mb-3'}`}>{task.title}</h4>

        {isPlanning && (
          <div className={`flex items-center gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-purple-500/20 to-purple-500/5 rounded-lg border border-purple-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(168,85,247,0.8)] flex-shrink-0" />
            <span className="text-[11px] text-purple-300 font-bold uppercase tracking-wider drop-shadow-sm">Continue planning</span>
          </div>
        )}

        {isAssigned && dispatchError && (
          <div className={`flex items-start gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-red-500/20 to-red-500/5 rounded-lg border border-red-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-red-400 rounded-full mt-1 flex-shrink-0 shadow-[0_0_8px_rgba(248,113,113,0.8)] animate-pulse" />
            <span className="text-[11px] text-red-300 font-medium leading-tight">Blocked: {dispatchError}</span>
          </div>
        )}

        {isAssigned && !dispatchError && (
          <div className={`flex items-center gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-yellow-500/20 to-yellow-500/5 rounded-lg border border-yellow-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-yellow-400 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
            <span className="text-[11px] text-yellow-200 font-medium leading-tight">Validating — auto-start pending.</span>
          </div>
        )}

        {task.status === 'inbox' && !task.assigned_agent_id && (
          <div className={`flex items-center gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-amber-500/20 to-amber-500/5 rounded-lg border border-amber-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-amber-400 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            <span className="text-[11px] text-amber-200 font-bold uppercase tracking-wider">Needs Agent</span>
          </div>
        )}

        {['testing', 'verification'].includes(task.status) && dispatchError && (
          <div className={`flex items-start gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-red-500/20 to-red-500/5 rounded-lg border border-red-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-red-400 rounded-full mt-1 flex-shrink-0 shadow-[0_0_8px_rgba(248,113,113,0.8)] animate-pulse" />
            <span className="text-[11px] text-red-300 font-medium leading-tight">{dispatchError}</span>
          </div>
        )}

        {task.status === 'review' && !dispatchError && (
          <div className={`flex items-center gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-gradient-to-r from-cyan-500/20 to-cyan-500/5 rounded-lg border border-cyan-500/30 shadow-inner`}>
            <div className="w-2 h-2 bg-cyan-400 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(6,182,212,0.8)] animate-pulse-slow" />
            <span className="text-[11px] text-cyan-200 font-bold uppercase tracking-wider">Awaiting Verification</span>
          </div>
        )}

        {task.assigned_agent && (
          <div className={`flex items-center gap-2.5 ${portraitMode ? 'mb-4 py-2 px-3' : 'mb-3 py-1.5 px-2.5'} bg-black/30 rounded-lg border border-white/5 shadow-inner`}>
            <span className="text-lg drop-shadow-md block">{(task.assigned_agent as unknown as { avatar_emoji: string }).avatar_emoji}</span>
            <span className="text-xs font-bold text-white/70 truncate tracking-wide">{(task.assigned_agent as unknown as { name: string }).name}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10 mt-auto">
          <div className="flex items-center gap-2 bg-black/20 px-2 py-1 rounded-md border border-white/5 shadow-inner">
            <div className={`w-2 h-2 rounded-full ${priorityDots[task.priority]}`} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${priorityStyles[task.priority]}`}>{task.priority}</span>
          </div>
          <span className="text-[10px] font-medium text-white/40 uppercase tracking-wider bg-black/20 px-2 py-1 rounded-md border border-white/5">{formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}</span>
        </div>

        {mobileMode && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMoveStatus();
            }}
            className={`w-full min-h-[44px] rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 text-white/80 font-bold tracking-wider shadow-sm transition-all hover:shadow-md ${portraitMode ? 'mt-4 text-xs' : 'mt-3 text-[11px]'}`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            MOVE STATUS
          </button>
        )}
      </div>
    </div>
  );
}
