import React, { useState, useMemo } from 'react';
import {
  CircleDot,
  Clock,
  Sparkles,
  CheckCheck,
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import {
  useTaskStore,
  type Task,
  type TaskStatus,
  type TaskPriority,
} from '../../store/useTaskStore';
import { PriorityBadge } from './PriorityBadge';
import { TaskEditModal } from './TaskEditModal';

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  icon: React.FC<{ className?: string }>;
  colorClass: string;
  bgHeaderClass: string;
}

const COLUMNS: ColumnConfig[] = [
  {
    id: 'todo',
    title: 'К выполнению',
    icon: CircleDot,
    colorClass: 'text-zinc-400',
    bgHeaderClass: 'bg-zinc-500/10 border-zinc-500/20 text-zinc-300',
  },
  {
    id: 'in_progress',
    title: 'В работе',
    icon: Clock,
    colorClass: 'text-amber-400',
    bgHeaderClass: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  },
  {
    id: 'review',
    title: 'На проверке / Ревью',
    icon: Sparkles,
    colorClass: 'text-cyan-400',
    bgHeaderClass: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
  },
  {
    id: 'done',
    title: 'Готово',
    icon: CheckCheck,
    colorClass: 'text-emerald-400',
    bgHeaderClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  },
];

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

interface PersonalKanbanProps {
  onOpenNote?: (noteId: string) => void;
}

export const PersonalKanban: React.FC<PersonalKanbanProps> = React.memo(({ onOpenNote }) => {
  const { user } = useAuthStore();
  const {
    tasks,
    addTask,
    updateTaskStatus,
    deleteTask,
    customPriorities,
  } = useTaskStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [quickAddColumn, setQuickAddColumn] = useState<TaskStatus | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Group tasks by status with fallback for tasks without status
  const tasksByColumn = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };

    tasks.forEach((task) => {
      // Filter by search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = task.title.toLowerCase().includes(q);
        const inDesc = task.description?.toLowerCase().includes(q);
        const inTag = task.tags?.some((t) => t.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inTag) return;
      }

      // Filter by priority
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return;
      }

      let status: TaskStatus = task.status || (task.is_completed ? 'done' : 'todo');
      if (!map[status]) status = 'todo';
      map[status].push(task);
    });

    // Sort each column by deadline / schedule
    Object.keys(map).forEach((colKey) => {
      const col = colKey as TaskStatus;
      map[col].sort((a, b) => {
        const dateA = a.due_date || a.start_date || a.end_date;
        const dateB = b.due_date || b.start_date || b.end_date;
        if (dateA && dateB) return dateA.localeCompare(dateB);
        if (dateA && !dateB) return -1;
        if (!dateA && dateB) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    });

    return map;
  }, [tasks, searchQuery, priorityFilter]);

  // Quick Add Wrapper - always called to maintain hook consistency
  const handleQuickAddWrapper = async (status: TaskStatus) => {
    if (!quickAddTitle.trim()) return;
    await addTask(
      {
        title: quickAddTitle.trim(),
        status,
        itemType: 'task',
        priority: 'medium',
      },
      user?.id
    );
    setQuickAddTitle('');
    setQuickAddColumn(null);
  };

  // Use the wrapper consistently - no duplicate logic
  const handleQuickAdd = handleQuickAddWrapper;

  const handleMoveStatus = (task: Task, direction: 'left' | 'right') => {
    const currentStatus = task.status || (task.is_completed ? 'done' : 'todo');
    const currentIndex = STATUS_ORDER.indexOf(currentStatus);
    const nextIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;

    if (nextIndex >= 0 && nextIndex < STATUS_ORDER.length) {
      updateTaskStatus(task.id, STATUS_ORDER[nextIndex], user?.id);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3">
      {/* Top Filter Bar */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex-wrap text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-text-faint" />
            <input
              type="text"
              placeholder="Поиск по канбан-доске..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="px-2.5 py-1 rounded-xl text-[11px] bg-bg-secondary border border-border-subtle text-text-muted focus:text-text-normal outline-none"
          >
            <option value="all">Все приоритеты</option>
            {customPriorities.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-text-muted">
          Всего на доске: <b className="text-text-normal">{tasks.length}</b> задач
        </div>
      </div>

      {/* 4 Kanban Columns */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3 min-h-0 overflow-x-auto">
        {COLUMNS.map((col) => {
          const colTasks = tasksByColumn[col.id] || [];
          const IconComponent = col.icon;
          const isQuickAdding = quickAddColumn === col.id;

          return (
            <div
              key={col.id}
              className="flex flex-col min-h-[300px] bg-bg-primary rounded-2xl border border-border-subtle p-3 shadow-sm overflow-hidden"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-border-subtle shrink-0">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center border ${col.bgHeaderClass}`}
                  >
                    <IconComponent className={`w-3.5 h-3.5 ${col.colorClass}`} />
                  </div>
                  <span className="text-xs font-semibold text-text-normal">
                    {col.title}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-bg-secondary text-text-muted font-bold">
                    {colTasks.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddColumn(isQuickAdding ? null : col.id);
                      setQuickAddTitle('');
                    }}
                    className="p-1 rounded-lg hover:bg-bg-secondary text-text-muted hover:text-text-normal transition"
                    title="Быстро добавить задачу в эту колонку"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Add Form in Column */}
              {isQuickAdding && (
                <div className="pt-2 pb-1 shrink-0">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleQuickAdd(col.id);
                    }}
                    className="space-y-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      placeholder="Название задачи..."
                      value={quickAddTitle}
                      onChange={(e) => setQuickAddTitle(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuickAddColumn(null)}
                        className="px-2 py-0.5 text-[11px] text-text-muted hover:text-text-normal"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-0.5 text-[11px] rounded-lg bg-accent text-white font-medium shadow-sm"
                      >
                        Добавить
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Column Tasks List */}
              <div className="flex-1 overflow-y-auto space-y-2 pt-2.5 pr-0.5 min-h-0">
                {colTasks.length === 0 ? (
                  <div className="py-12 text-center text-[11px] text-text-faint italic">
                    Колонка пуста
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const currentIndex = STATUS_ORDER.indexOf(col.id);
                    const canMoveLeft = currentIndex > 0;
                    const canMoveRight = currentIndex < STATUS_ORDER.length - 1;

                    return (
                      <div
                        key={task.id}
                        className="p-2.5 rounded-xl bg-bg-secondary hover:bg-bg-elevated border border-border-subtle hover:border-accent/40 shadow-sm transition space-y-2 group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            onClick={() => setEditingTask(task)}
                            className={`text-xs font-medium cursor-pointer transition flex-1 line-clamp-2 ${
                              col.id === 'done'
                                ? 'line-through text-text-muted'
                                : 'text-text-normal hover:text-accent'
                            }`}
                          >
                            {task.title}
                          </span>
                          <PriorityBadge priority={task.priority} size="sm" />
                        </div>
                        {task.description && (
                          <p className="text-[10px] text-text-muted line-clamp-2 italic">
                            {task.description}
                          </p>
                        )}
                        {/* Badges row: Date, Habit, Recurrence, Tags */}
                        <div className="flex items-center gap-1.5 flex-wrap text-[9px]">
                          {(task.due_date || task.start_date) && (
                            <span className="px-1.5 py-0.2 rounded bg-bg-primary text-text-muted font-mono flex items-center gap-1 border border-border-subtle">
                              <Clock className="w-2.5 h-2.5 text-accent" />
                              <span>{(task.due_date || task.start_date)?.slice(5, 16).replace('T', ' ')}</span>
                            </span>
                          )}
                          {task.recurrence && task.recurrence !== 'none' && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-mono border border-indigo-500/20">
                              🔁 {task.recurrence === 'daily' ? 'Ежедневно' : task.recurrence === 'weekdays' ? 'Будни' : 'Еженедельно'}
                            </span>
                          )}
                          {task.linked_habit_id && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-mono border border-rose-500/20">
                              ❤️ Привычка
                            </span>
                          )}
                          {task.tags && task.tags.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded bg-accent/10 text-accent font-mono border border-accent/20"
                              >
                              #{t}
                            </span>
                          ))}
                        </div>
                        {/* Card Footer: Move left/right, edit, delete */}
                        <div className="pt-1.5 border-t border-border-subtle/50 flex items-center justify-between text-text-faint">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!canMoveLeft}
                              onClick={() => handleMoveStatus(task, 'left')}
                              className="p-1 rounded hover:bg-bg-primary text-text-muted hover:text-text-normal disabled:opacity-20 transition"
                              title="Переместить влево"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!canMoveRight}
                              onClick={() => handleMoveStatus(task, 'right')}
                              className="p-1 rounded hover:bg-bg-primary text-text-muted hover:text-text-normal disabled:opacity-20 transition"
                              title="Переместить вправо"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingTask(task)}
                              className="p-1 rounded hover:bg-bg-primary text-text-faint hover:text-accent transition"
                              title="Редактировать задачу"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id, user?.id)}
                              className="p-1 rounded hover:bg-bg-primary text-text-faint hover:text-red-400 transition"
                              title="Удалить задачу"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
      <TaskEditModal
        task={editingTask}
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onOpenNote={onOpenNote}
      />
    </div>
  );
});

export default PersonalKanban;
