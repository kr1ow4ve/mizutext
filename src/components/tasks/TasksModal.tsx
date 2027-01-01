import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CheckSquare,
  Calendar,
  Flame,
  Moon,
  Footprints,
  Utensils,
  Sparkles,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Kanban,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useTrackerStore } from '../../store/useTrackerStore';
import { CalendarTasksView } from './CalendarTasksView';
import { PersonalKanban } from './PersonalKanban';
import { HabitsView } from './HabitsView';
import { SleepView } from './SleepView';
import { StepsView } from './StepsView';
import { NutritionView } from './NutritionView';

export type TrackerTab = 'tasks' | 'kanban' | 'habits' | 'sleep' | 'steps' | 'nutrition';

interface TasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNote?: (noteId: string) => void;
  initialTab?: TrackerTab;
}

interface ToastFeedback {
  type: 'success' | 'error';
  message: string;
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
  const [feedback, setFeedback] = useState<ToastFeedback | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backdropMouseDownRef = useRef(false);

  const showToast = (type: 'success' | 'error', message: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setFeedback({ type, message });
    toastTimeoutRef.current = setTimeout(() => {
      setFeedback(null);
    }, 4500);
  };

  useEffect(() => {
    loadTasks(user?.id);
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

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const activeTaskCount = tasks.filter((t) => !t.is_completed).length;

  const handleExport = () => {
    try {
      const trackerData = useTrackerStore.getState().exportTrackerData();
      const currentTasks = useTaskStore.getState().tasks;

      const exportPayload = {
        app: 'Mizu',
        type: 'tracker-progress-backup',
        ...trackerData,
        tasks: currentTasks,
      };

      const dataStr =
        'data:text/json;charset=utf-8,' +
        encodeURIComponent(JSON.stringify(exportPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      const dateKey = new Date().toISOString().slice(0, 10);
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `mizu-progress-${dateKey}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      showToast('success', 'Прогресс успешно экспортирован в JSON!');
    } catch (err) {
      console.error('Export failed:', err);
      showToast('error', 'Не удалось экспортировать данные прогресса.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Некорректный формат файла. Ожидался JSON объект.');
      }

      // Import habits, sleep, steps, and nutrition data
      const summary = useTrackerStore.getState().importTrackerData(parsed, true);

      // Import tasks into useTaskStore if available
      let importedTasksCount = 0;
      if (Array.isArray(parsed.tasks)) {
        const existingTasks = useTaskStore.getState().tasks;
        const taskMap = new Map(existingTasks.map((t) => [t.id, t]));
        parsed.tasks.forEach((t: any) => {
          if (t && t.id && t.title) {
            taskMap.set(t.id, t);
            importedTasksCount++;
          }
        });
        const mergedTasks = Array.from(taskMap.values());
        useTaskStore.setState({ tasks: mergedTasks });

        try {
          const key = `mizu_tasks_${user?.id || 'guest'}`;
          localStorage.setItem(key, JSON.stringify(mergedTasks));
        } catch {
          // ignore
        }
      }

      showToast(
        'success',
        `Импорт успешно выполнен! Загружено: ${summary.habitsCount} привычек, ${importedTasksCount} задач, ${summary.mealsCount} приемов пищи.`
      );
    } catch (err: any) {
      console.error('Import failed:', err);
      showToast('error', `Ошибка импорта: ${err.message || 'Не удалось обработать файл'}`);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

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
      id: 'kanban',
      label: 'Канбан-доска',
      icon: <Kanban className="w-4 h-4" />,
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
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="w-[94vw] max-w-6xl h-[88vh] rounded-2xl bg-bg-secondary border border-border-subtle p-4 sm:p-6 shadow-2xl flex flex-col dropdown-anim overflow-hidden relative"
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

          {/* Action buttons & Close */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Export Progress */}
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition shadow-xs cursor-pointer"
              title="Экспортировать весь прогресс в JSON"
            >
              <Download className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Экспорт прогресса</span>
              <span className="sm:hidden">Экспорт</span>
            </button>

            {/* Import Progress */}
            <label
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition shadow-xs cursor-pointer"
              title="Импортировать прогресс из JSON"
            >
              <Upload className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Импорт прогресса</span>
              <span className="sm:hidden">Импорт</span>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportFile}
                accept=".json,application/json"
                className="hidden"
              />
            </label>

            {/* Close button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-text-muted hover:text-text-normal hover:bg-bg-hover transition shrink-0 ml-1"
              title="Закрыть (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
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
          {activeTab === 'tasks' && (
  // DEBUG: Adding key to ensure consistent rendering
  <div key="calendar-tasks-{activeTab}">
    <CalendarTasksView onOpenNote={onOpenNote} />
  </div>
  )}
          {activeTab === 'kanban' && <PersonalKanban onOpenNote={onOpenNote} />}
          {activeTab === 'habits' && <HabitsView />}
          {activeTab === 'sleep' && <SleepView />}
          {activeTab === 'steps' && <StepsView />}
          {activeTab === 'nutrition' && <NutritionView />}
        </div>

        {/* Toast / Feedback notification */}
        {feedback && (
          <div
            className={`absolute bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border shadow-2xl text-xs font-medium backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 ${
              feedback.type === 'success'
                ? 'bg-bg-primary/95 border-emerald-500/40 text-emerald-400'
                : 'bg-bg-primary/95 border-red-500/40 text-red-400'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
            <button
              onClick={() => setFeedback(null)}
              className="ml-2 text-text-muted hover:text-text-normal p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
