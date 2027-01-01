import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Clock,
  CircleDot,
  CheckCheck,
  Calendar,
  User,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  X,
  Loader2,
  Sparkles,
  Settings,
} from 'lucide-react';
import { useGroupStore } from '../../store/useGroupStore';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import type { GroupTask, GroupTaskStatus } from '../../types/community';
import { AvatarWithFrame } from '../common/AvatarWithFrame';
import { ReadOnlyBanner } from './ReadOnlyBanner';

export interface GroupKanbanProps {
  groupId?: string | null;
  className?: string;
  readOnly?: boolean;
  onOpenGroupSettings?: () => void;
  onOpenUserProfile?: (userId: string, username?: string) => void;
}

interface ColumnConfig {
  id: GroupTaskStatus;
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
    title: 'На ревью',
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

const STATUS_ORDER: GroupTaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

export const GroupKanban: React.FC<GroupKanbanProps> = ({
  groupId,
  className = '',
  readOnly = false,
  onOpenGroupSettings,
  onOpenUserProfile,
}) => {
  const { user } = useAuthStore();
  const { activeGroupId, getActiveGroup, members, loadGroupMembers } = useGroupStore();

  const resolvedGroupId = groupId || activeGroupId;
  const activeGroup = getActiveGroup();

  const [tasks, setTasks] = useState<GroupTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  // Создание / редактирование задачи
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<GroupTask | null>(null);
  const [quickAddColumn, setQuickAddColumn] = useState<GroupTaskStatus | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');

  // Форма модалки задачи
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState<GroupTaskStatus>('todo');
  const [formPriority, setFormPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [formAssignedTo, setFormAssignedTo] = useState<string>('');
  const [formDueDate, setFormDueDate] = useState<string>('');
  const [formLabelInput, setFormLabelInput] = useState<string>('');
  const [formLabels, setFormLabels] = useState<string[]>([]);

  // Drag and drop состояние
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<GroupTaskStatus | null>(null);

  // Хранилище локальных задач
  const storageKey = useMemo(() => {
    return `mizu_group_tasks_${resolvedGroupId || 'default'}`;
  }, [resolvedGroupId]);

  const loadLocalTasks = useCallback((): GroupTask[] => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  }, [storageKey]);

  const saveLocalTasks = useCallback(
    (newTasks: GroupTask[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(newTasks));
      } catch {
        // ignore
      }
    },
    [storageKey]
  );

  // Загрузка задач (из Supabase или LocalStorage)
  const fetchTasks = useCallback(async () => {
    if (!resolvedGroupId) {
      setTasks([]);
      return;
    }

    setLoading(true);
    const local = loadLocalTasks();
    setTasks(local);

    if (isSupabaseConfigured && user?.id) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .eq('group_id', resolvedGroupId)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });

        if (!error && data) {
          const mapped: GroupTask[] = data.map((t) => ({
            id: t.id,
            user_id: t.user_id,
            group_id: t.group_id,
            title: t.title,
            description: t.description || null,
            status: (t.status as GroupTaskStatus) || (t.is_completed ? 'done' : 'todo'),
            priority: (t.priority as 'low' | 'medium' | 'high') || 'medium',
            assigned_to: t.assigned_to || null,
            labels: Array.isArray(t.labels) ? t.labels : [],
            sort_order: t.sort_order ?? 0,
            due_date: t.due_date || null,
            note_id: t.note_id || null,
            created_at: t.created_at,
            updated_at: t.updated_at,
          }));

          setTasks(mapped);
          saveLocalTasks(mapped);
        }
      } catch (e) {
        console.warn('[GroupKanban] Supabase fetch error, using local:', e);
      }
    }

    setLoading(false);
  }, [resolvedGroupId, user?.id, loadLocalTasks, saveLocalTasks]);

  useEffect(() => {
    void fetchTasks();
    if (resolvedGroupId) {
      void loadGroupMembers(resolvedGroupId);
    }
  }, [resolvedGroupId, fetchTasks, loadGroupMembers]);

  // Realtime подписка на изменения задач группы
  useEffect(() => {
    if (!isSupabaseConfigured || !resolvedGroupId) return;

    const channel = supabase
      .channel(`group_kanban_${resolvedGroupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `group_id=eq.${resolvedGroupId}`,
        },
        () => {
          void fetchTasks();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [resolvedGroupId, fetchTasks]);

  // Фильтрация задач
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all') {
        if (assigneeFilter === 'unassigned' && task.assigned_to) return false;
        if (assigneeFilter === 'me' && task.assigned_to !== user?.id) return false;
        if (assigneeFilter !== 'unassigned' && assigneeFilter !== 'me' && task.assigned_to !== assigneeFilter) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(q);
        const matchesDesc = (task.description || '').toLowerCase().includes(q);
        const matchesLabel = (task.labels || []).some((l) => l.toLowerCase().includes(q));
        if (!matchesTitle && !matchesDesc && !matchesLabel) return false;
      }
      return true;
    });
  }, [tasks, priorityFilter, assigneeFilter, searchQuery, user?.id]);

  // Сгруппированные по колонкам задачи
  const tasksByColumn = useMemo(() => {
    const acc: Record<GroupTaskStatus, GroupTask[]> = {
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };

    for (const t of filteredTasks) {
      const col = acc[t.status] ? t.status : 'todo';
      acc[col].push(t);
    }
    return acc;
  }, [filteredTasks]);

  // Открытие формы новой задачи
  const handleOpenCreateModal = (defaultStatus: GroupTaskStatus = 'todo') => {
    setEditingTask(null);
    setFormTitle('');
    setFormDescription('');
    setFormStatus(defaultStatus);
    setFormPriority('medium');
    setFormAssignedTo(user?.id || '');
    setFormDueDate('');
    setFormLabels([]);
    setFormLabelInput('');
    setShowTaskModal(true);
  };

  // Открытие редактирования существующей задачи
  const handleOpenEditModal = (task: GroupTask) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDescription(task.description || '');
    setFormStatus(task.status);
    setFormPriority(task.priority);
    setFormAssignedTo(task.assigned_to || '');
    setFormDueDate(task.due_date ? task.due_date.slice(0, 10) : '');
    setFormLabels(task.labels || []);
    setFormLabelInput('');
    setShowTaskModal(true);
  };

  // Сохранение задачи (создание или обновление)
  const handleSaveTaskForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const now = new Date().toISOString();
    const taskPayload: GroupTask = {
      id: editingTask?.id || crypto.randomUUID(),
      user_id: editingTask?.user_id || user?.id || 'guest',
      group_id: resolvedGroupId || null,
      title: formTitle.trim(),
      description: formDescription.trim() || null,
      status: formStatus,
      priority: formPriority,
      assigned_to: formAssignedTo || null,
      labels: formLabels,
      sort_order: editingTask?.sort_order ?? tasks.length,
      due_date: formDueDate || null,
      note_id: editingTask?.note_id || null,
      created_at: editingTask?.created_at || now,
      updated_at: now,
    };

    let updatedTasks: GroupTask[];
    if (editingTask) {
      updatedTasks = tasks.map((t) => (t.id === editingTask.id ? taskPayload : t));
    } else {
      updatedTasks = [taskPayload, ...tasks];
    }

    setTasks(updatedTasks);
    saveLocalTasks(updatedTasks);
    setShowTaskModal(false);

    // Сохранение в Supabase
    if (isSupabaseConfigured && user?.id && resolvedGroupId) {
      try {
        await supabase.from('tasks').upsert({
          id: taskPayload.id,
          user_id: taskPayload.user_id,
          group_id: taskPayload.group_id,
          title: taskPayload.title,
          description: taskPayload.description,
          status: taskPayload.status,
          is_completed: taskPayload.status === 'done',
          priority: taskPayload.priority,
          assigned_to: taskPayload.assigned_to,
          labels: taskPayload.labels,
          sort_order: taskPayload.sort_order,
          due_date: taskPayload.due_date,
          updated_at: now,
        });
      } catch (err) {
        console.warn('[GroupKanban] Supabase upsert error:', err);
      }
    }
  };

  // Быстрое создание карточки прямо из колонки
  const handleQuickAddSubmit = async (col: GroupTaskStatus) => {
    if (!quickAddTitle.trim()) {
      setQuickAddColumn(null);
      return;
    }

    const now = new Date().toISOString();
    const newTask: GroupTask = {
      id: crypto.randomUUID(),
      user_id: user?.id || 'guest',
      group_id: resolvedGroupId || null,
      title: quickAddTitle.trim(),
      description: null,
      status: col,
      priority: 'medium',
      assigned_to: user?.id || null,
      labels: [],
      sort_order: tasks.length,
      due_date: null,
      note_id: null,
      created_at: now,
      updated_at: now,
    };

    const nextTasks = [newTask, ...tasks];
    setTasks(nextTasks);
    saveLocalTasks(nextTasks);
    setQuickAddTitle('');
    setQuickAddColumn(null);

    if (isSupabaseConfigured && user?.id && resolvedGroupId) {
      try {
        await supabase.from('tasks').insert({
          id: newTask.id,
          user_id: newTask.user_id,
          group_id: newTask.group_id,
          title: newTask.title,
          status: newTask.status,
          is_completed: newTask.status === 'done',
          priority: newTask.priority,
          assigned_to: newTask.assigned_to,
          labels: newTask.labels,
          sort_order: newTask.sort_order,
        });
      } catch (err) {
        console.warn('[GroupKanban] Quick add error:', err);
      }
    }
  };

  // Удаление задачи
  const handleDeleteTask = async (taskId: string) => {
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);
    saveLocalTasks(nextTasks);

    if (isSupabaseConfigured && user?.id) {
      try {
        await supabase.from('tasks').delete().eq('id', taskId);
      } catch (err) {
        console.warn('[GroupKanban] Delete error:', err);
      }
    }
  };

  // Перемещение статуса задачи
  const handleMoveTaskStatus = async (taskId: string, targetStatus: GroupTaskStatus) => {
    const now = new Date().toISOString();
    const updated = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            status: targetStatus,
            updated_at: now,
          }
        : t
    );

    setTasks(updated);
    saveLocalTasks(updated);

    if (isSupabaseConfigured && user?.id) {
      try {
        await supabase
          .from('tasks')
          .update({
            status: targetStatus,
            is_completed: targetStatus === 'done',
            updated_at: now,
          })
          .eq('id', taskId);
      } catch (err) {
        console.warn('[GroupKanban] Move status error:', err);
      }
    }
  };

  // Перемещение задачи на соседнюю колонку
  const handleShiftColumn = (task: GroupTask, direction: 'left' | 'right') => {
    const currentIndex = STATUS_ORDER.indexOf(task.status);
    if (currentIndex === -1) return;

    const nextIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;
    if (nextIndex >= 0 && nextIndex < STATUS_ORDER.length) {
      void handleMoveTaskStatus(task.id, STATUS_ORDER[nextIndex]);
    }
  };

  // Обработка Drag and Drop
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, columnId: GroupTaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetColumn: GroupTaskStatus) => {
    e.preventDefault();
    const taskId = draggedTaskId || e.dataTransfer.getData('text/plain');
    if (taskId) {
      void handleMoveTaskStatus(taskId, targetColumn);
    }
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  // Добавление тега в форму
  const handleAddLabel = () => {
    const clean = formLabelInput.trim().replace(/^#/, '');
    if (clean && !formLabels.includes(clean)) {
      setFormLabels([...formLabels, clean]);
      setFormLabelInput('');
    }
  };

  const handleRemoveLabel = (label: string) => {
    setFormLabels(formLabels.filter((l) => l !== label));
  };

  return (
    <div
      className={`flex flex-col h-full w-full bg-bg-primary text-text-normal overflow-hidden ${className}`}
    >
      {/* Баннер только для чтения */}
      {readOnly && (
        <ReadOnlyBanner
          message="Только чтение. В этой группе у вас роль наблюдателя — создание и перемещение задач ограничено."
          className="border-b"
        />
      )}

      {/* Шапка Kanban доски */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-border-subtle bg-bg-secondary/40">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/15 text-accent border border-accent/25">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-text-normal">
                {activeGroup ? `Канбан: ${activeGroup.name}` : 'Задачи группы'}
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-bg-elevated border border-border-subtle text-text-muted">
                {tasks.length} задач
              </span>
            </div>
            <p className="text-[11px] text-text-muted">
              Командная доска для отслеживания спринтов, заметок и задач
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Поиск */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-2 pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск задач..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs pl-8 pr-6 py-1.5 rounded-lg bg-bg-elevated border border-border-subtle text-text-normal placeholder:text-text-muted focus:outline-none focus:border-accent w-36 sm:w-44"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-2 text-text-muted hover:text-text-normal"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Фильтр по приоритету */}
          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as 'all' | 'low' | 'medium' | 'high')
              }
              className="text-xs bg-bg-elevated text-text-normal border border-border-subtle rounded-lg px-2 py-1.5 cursor-pointer focus:outline-none focus:border-accent"
            >
              <option value="all">Любой приоритет</option>
              <option value="high">🔴 Высокий</option>
              <option value="medium">🟡 Средний</option>
              <option value="low">🟢 Низкий</option>
            </select>
          </div>

          {/* Фильтр по исполнителю */}
          {members.length > 0 && (
            <div className="relative">
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="text-xs bg-bg-elevated text-text-normal border border-border-subtle rounded-lg px-2 py-1.5 cursor-pointer focus:outline-none focus:border-accent"
              >
                <option value="all">Все участники</option>
                {user && <option value="me">Назначено мне</option>}
                <option value="unassigned">Без исполнителя</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.display_name || m.profile?.username || `ID ${m.user_id.slice(0, 4)}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Кнопка настроек группы */}
          {onOpenGroupSettings && (
            <button
              onClick={onOpenGroupSettings}
              title="Настройки группы и участники"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal bg-bg-elevated hover:bg-bg-hover border border-border-subtle transition"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {/* Кнопка создания новой задачи */}
          {!readOnly && (
            <button
              onClick={() => handleOpenCreateModal('todo')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white hover:opacity-90 transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Новая задача</span>
            </button>
          )}
        </div>
      </div>

      {/* Колонки Канбан доски */}
      <div className="flex-1 overflow-x-auto p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 h-full min-w-[760px] xl:min-w-0">
          {COLUMNS.map((column) => {
            const ColumnIcon = column.icon;
            const columnTasks = tasksByColumn[column.id];
            const isDragTarget = dragOverColumn === column.id;
            const isQuickAdding = quickAddColumn === column.id;

            return (
              <div
                key={column.id}
                onDragOver={(e) => handleDragOver(e, column.id)}
                onDrop={(e) => handleDrop(e, column.id)}
                className={`flex flex-col h-full rounded-2xl bg-bg-secondary/40 border transition-all ${
                  isDragTarget
                    ? 'border-accent ring-2 ring-accent/30 bg-accent/5'
                    : 'border-border-subtle'
                }`}
              >
                {/* Заголовок колонки */}
                <div className="flex items-center justify-between px-3.5 py-3 border-b border-border-subtle bg-bg-elevated/70 rounded-t-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-lg border ${column.bgHeaderClass}`}
                    >
                      <ColumnIcon className="w-3 h-3" />
                      <span>{column.title}</span>
                    </span>
                    <span className="text-[11px] font-medium text-text-muted">
                      {columnTasks.length}
                    </span>
                  </div>

                  {!readOnly && (
                    <button
                      onClick={() => {
                        setQuickAddColumn(isQuickAdding ? null : column.id);
                        setQuickAddTitle('');
                      }}
                      title="Быстро добавить задачу"
                      className="p-1 rounded-md text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Инлайн-поле быстрого создания */}
                {isQuickAdding && (
                  <div className="p-2 border-b border-border-subtle bg-bg-elevated/90 animate-in fade-in">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Название задачи... (Enter)"
                      value={quickAddTitle}
                      onChange={(e) => setQuickAddTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          void handleQuickAddSubmit(column.id);
                        } else if (e.key === 'Escape') {
                          setQuickAddColumn(null);
                        }
                      }}
                      className="w-full text-xs px-2.5 py-1.5 rounded-lg bg-bg-primary border border-accent/40 text-text-normal focus:outline-none focus:border-accent"
                    />
                    <div className="flex items-center justify-end gap-1.5 mt-1.5">
                      <button
                        onClick={() => setQuickAddColumn(null)}
                        className="text-[10px] px-2 py-0.5 rounded text-text-muted hover:text-text-normal"
                      >
                        Отмена
                      </button>
                      <button
                        onClick={() => void handleQuickAddSubmit(column.id)}
                        className="text-[10px] px-2.5 py-0.5 rounded bg-accent text-white font-medium hover:opacity-90"
                      >
                        Добавить
                      </button>
                    </div>
                  </div>
                )}

                {/* Контейнер карточек */}
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-[120px]">
                  {loading && columnTasks.length === 0 ? (
                    <div className="flex items-center justify-center py-8 text-text-muted text-xs gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                      <span>Загрузка...</span>
                    </div>
                  ) : columnTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center text-text-muted text-[11px] border border-dashed border-border-subtle/70 rounded-xl m-1">
                      <span>Нет задач</span>
                    </div>
                  ) : (
                    columnTasks.map((task) => {
                      const assignee = members.find((m) => m.user_id === task.assigned_to);
                      const priorityDot =
                        task.priority === 'high'
                          ? 'bg-red-400'
                          : task.priority === 'medium'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400';

                      const colIndex = STATUS_ORDER.indexOf(task.status);
                      const canMoveLeft = colIndex > 0;
                      const canMoveRight = colIndex < STATUS_ORDER.length - 1;

                      return (
                        <div
                          key={task.id}
                          draggable={!readOnly}
                          onDragStart={(e) => !readOnly && handleDragStart(e, task.id)}
                          onClick={!readOnly ? () => handleOpenEditModal(task) : undefined}
                          className={`group relative p-3 rounded-xl bg-bg-elevated border border-border-subtle hover:border-accent/50 hover:shadow-md transition-all ${
                            readOnly ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                          } space-y-2 select-none`}
                        >
                          {/* Верх карточки: приоритет и действия */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${priorityDot}`} />
                              <span className="text-[10px] uppercase font-semibold text-text-muted tracking-wider">
                                {task.priority}
                              </span>
                            </div>

                            {!readOnly && (
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {canMoveLeft && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleShiftColumn(task, 'left');
                                    }}
                                    title="Переместить влево"
                                    className="p-1 rounded text-text-muted hover:text-text-normal hover:bg-bg-hover"
                                  >
                                    <ChevronLeft className="w-3 h-3" />
                                  </button>
                                )}
                                {canMoveRight && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleShiftColumn(task, 'right');
                                    }}
                                    title="Переместить вправо"
                                    className="p-1 rounded text-text-muted hover:text-text-normal hover:bg-bg-hover"
                                  >
                                    <ChevronRight className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleDeleteTask(task.id);
                                  }}
                                  title="Удалить задачу"
                                  className="p-1 rounded text-text-muted hover:text-red-400 hover:bg-red-500/10"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Заголовок задачи */}
                          <div className="text-xs font-semibold text-text-normal leading-snug line-clamp-2">
                            {task.title}
                          </div>

                          {/* Краткое описание */}
                          {task.description && (
                            <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}

                          {/* Лейблы */}
                          {task.labels && task.labels.length > 0 && (
                            <div className="flex items-center gap-1 flex-wrap pt-0.5">
                              {task.labels.map((lbl) => (
                                <span
                                  key={lbl}
                                  className="text-[9px] px-1.5 py-0.2 rounded font-medium bg-bg-primary text-text-muted border border-border-subtle"
                                >
                                  #{lbl}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Подвал карточки: дедлайн + исполнитель */}
                          <div className="flex items-center justify-between pt-1.5 border-t border-border-subtle/50 text-[10px] text-text-muted">
                            <div className="flex items-center gap-1">
                              {task.due_date ? (
                                <span className="flex items-center gap-1 text-text-muted">
                                  <Calendar className="w-2.5 h-2.5" />
                                  <span>{new Date(task.due_date).toLocaleDateString('ru-RU')}</span>
                                </span>
                              ) : (
                                <span className="opacity-40">Без дедлайна</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {assignee ? (
                                <div
                                  className="cursor-pointer hover:opacity-80 transition shrink-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenUserProfile?.(assignee.user_id, assignee.profile?.username);
                                  }}
                                  title={`Назначено: ${
                                    assignee.profile?.display_name || assignee.profile?.username || 'Участник'
                                  }${activeGroup?.tag ? ` [${activeGroup.tag}]` : ''}`}
                                >
                                  <AvatarWithFrame
                                    src={assignee.profile?.avatar_url}
                                    username={assignee.profile?.username || assignee.profile?.display_name || undefined}
                                    frameStyle={activeGroup?.frame_style}
                                    clanTag={activeGroup?.tag}
                                    size="sm"
                                    showTagBadge={false}
                                  />
                                </div>
                              ) : (
                                <User className="w-3 h-3 text-text-muted opacity-40" />
                              )}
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
      </div>

      {/* Модальное окно создания / редактирования задачи */}
      {showTaskModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in"
          onClick={() => setShowTaskModal(false)}
        >
          <div
            className="relative flex flex-col w-full max-w-lg rounded-2xl bg-bg-elevated border border-border-subtle shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Шапка формы */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-bg-secondary/70">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-accent" />
                <h3 className="text-sm font-bold text-text-normal">
                  {editingTask ? 'Редактировать задачу' : 'Новая задача'}
                </h3>
              </div>
              <button
                onClick={() => setShowTaskModal(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-normal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Тело формы */}
            <form onSubmit={handleSaveTaskForm} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">
                  Название задачи <span className="text-accent">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Что необходимо сделать..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Описание</label>
                <textarea
                  rows={3}
                  placeholder="Дополнительные детали, ссылки или критерии готовности..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Колонка</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as GroupTaskStatus)}
                    className="w-full text-xs bg-bg-primary text-text-normal border border-border-subtle rounded-xl px-2.5 py-2 cursor-pointer focus:outline-none focus:border-accent"
                  >
                    <option value="todo">К выполнению</option>
                    <option value="in_progress">В работе</option>
                    <option value="review">На ревью</option>
                    <option value="done">Готово</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Приоритет</label>
                  <select
                    value={formPriority}
                    onChange={(e) =>
                      setFormPriority(e.target.value as 'low' | 'medium' | 'high')
                    }
                    className="w-full text-xs bg-bg-primary text-text-normal border border-border-subtle rounded-xl px-2.5 py-2 cursor-pointer focus:outline-none focus:border-accent"
                  >
                    <option value="low">🟢 Низкий</option>
                    <option value="medium">🟡 Средний</option>
                    <option value="high">🔴 Высокий</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">
                    Исполнитель
                  </label>
                  <select
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full text-xs bg-bg-primary text-text-normal border border-border-subtle rounded-xl px-2.5 py-2 cursor-pointer focus:outline-none focus:border-accent"
                  >
                    <option value="">Без исполнителя</option>
                    {members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile?.display_name ||
                          m.profile?.username ||
                          `Пользователь ${m.user_id.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Срок сдачи</label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Метки / Теги */}
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Метки (теги)</label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="добавить тег (например: ui, backend)..."
                    value={formLabelInput}
                    onChange={(e) => setFormLabelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddLabel();
                      }
                    }}
                    className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={handleAddLabel}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-bg-secondary hover:bg-bg-hover text-text-normal border border-border-subtle"
                  >
                    Добавить
                  </button>
                </div>

                {formLabels.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {formLabels.map((lbl) => (
                      <span
                        key={lbl}
                        className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-accent/15 text-accent border border-accent/25"
                      >
                        <span>#{lbl}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLabel(lbl)}
                          className="hover:opacity-75"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Кнопки формы */}
              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={!formTitle.trim()}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                >
                  {editingTask ? 'Сохранить изменения' : 'Создать задачу'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default GroupKanban;
