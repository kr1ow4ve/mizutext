import React, { useState, useEffect } from 'react';
import {
  X,
  CheckSquare,
  Calendar,
  Flame,
  Moon,
  Footprints,
  Utensils,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore } from '../../store/useTaskStore';
import { CalendarTasksView } from './CalendarTasksView';
import { HabitsView } from './HabitsView';
import { SleepView } from './SleepView';
import { StepsView } from './StepsView';
import { NutritionView } from './NutritionView';

export type TrackerTab = 'tasks' | 'habits' | 'sleep' | 'steps' | 'nutrition';

interface TasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNote?: (noteId: string) => void;
  initialTab?: TrackerTab;
}

export const TasksModal: React.FC<TasksModalProps> = ({
  isOpen,
  onClose,
  onOpenNote,
  initialTab = 'tasks',
}) => {
  const { user } = useAuthStore();
  const { loadTasks, tasks } = useTaskStore();

  const [activeTab, setActiveTab] = useState<TrackerTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      loadTasks(user?.id);
    }
  }, [isOpen, user?.id, loadTasks]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeTaskCount = tasks.filter((t) => !t.is_completed).length;

  const tabs: {
    id: TrackerTab;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }[] = [
    {
      id: 'tasks',
      label: 'Задачи & Календарь',
      icon: <Calendar className="w-4 h-4" />,
      badge: activeTaskCount > 0 ? activeTaskCount : undefined,
    },
    {
      id: 'habits',
      label: 'Привычки',
      icon: <Flame className="w-4 h-4" />,
    },
    {
      id: 'sleep',
      label: 'Сон',
      icon: <Moon className="w-4 h-4" />,
    },
    {
      id: 'steps',
      label: 'Шаги',
      icon: <Footprints className="w-4 h-4" />,
    },
    {
      id: 'nutrition',
      label: 'Питание & Вода',
      icon: <Utensils className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-[94vw] max-w-6xl h-[88vh] rounded-2xl bg-bg-secondary border border-border-subtle p-4 sm:p-6 shadow-2xl flex flex-col dropdown-anim overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-border-subtle shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center text-accent shrink-0 shadow-sm">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-text-normal truncate">
                  Mizu Life & Health Tracker
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-accent font-semibold hidden sm:inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> 2.0 Dashboard
                </span>
              </div>
              <p className="text-[11px] text-text-muted truncate">
                {user ? 'Синхронизировано с аккаунтом' : 'Локальное безопасное хранилище'}
              </p>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-text-muted hover:text-text-normal hover:bg-bg-hover transition shrink-0"
            title="Закрыть (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1.5 py-3 border-b border-border-subtle shrink-0 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                  isActive
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-bg-primary text-text-muted hover:text-text-normal hover:bg-bg-elevated border border-border-subtle'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-accent/20 text-accent'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 min-h-0 pt-3.5 flex flex-col overflow-hidden">
          {activeTab === 'tasks' && <CalendarTasksView onOpenNote={onOpenNote} />}
          {activeTab === 'habits' && <HabitsView />}
          {activeTab === 'sleep' && <SleepView />}
          {activeTab === 'steps' && <StepsView />}
          {activeTab === 'nutrition' && <NutritionView />}
        </div>
      </div>
    </div>
  );
};
