import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useTrackerStore } from './useTrackerStore';

export type StandardTaskPriority = 'epic' | 'critical' | 'high' | 'medium' | 'low';
export type TaskPriority = StandardTaskPriority | (string & {});
export type TaskItemType = 'task' | 'event';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'custom';

export interface CustomPriority {
  id: string;
  label: string;
  opacity: number;
  level: number;
  color?: string; // hex color or preset CSS color
  isGradient?: boolean;
  gradientScope?: 'badge' | 'card'; // applies gradient to badge only or entire card
}

export const DEFAULT_PRIORITIES: CustomPriority[] = [
  {
    id: 'epic',
    label: 'Tier 0',
    opacity: 1.0,
    level: 5,
    color: '#0ea5e9',
    isGradient: true,
    gradientScope: 'card',
  },
  { id: 'critical', label: 'Критический', opacity: 1.0, level: 4, color: '#ef4444' },
  { id: 'high', label: 'Высокий', opacity: 0.75, level: 3, color: '#f97316' },
  { id: 'medium', label: 'Средний', opacity: 0.50, level: 2, color: '#eab308' },
  { id: 'low', label: 'Низкий', opacity: 0.25, level: 1, color: '#3b82f6' },
];

const CUSTOM_PRIORITIES_KEY = 'mizu_custom_priorities';

export function loadCustomPriorities(): CustomPriority[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRIORITIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Миграция старых меток со словом "градиент" или "Легендарный" -> Tier 0
        const migrated = parsed.map((p: CustomPriority) =>
          p.id === 'epic' || p.label?.toLowerCase().includes('градиент') || p.label?.toLowerCase().includes('легендарный')
            ? {
                ...p,
                id: 'epic',
                label: 'Tier 0',
                color: p.color || '#0ea5e9',
                isGradient: true,
              }
            : p
        );
        const hasEpic = migrated.some((p: CustomPriority) => p.id === 'epic' || p.isGradient);
        if (!hasEpic) {
          return [DEFAULT_PRIORITIES[0], ...migrated];
        }
        return migrated;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PRIORITIES;
}

export function saveCustomPriorities(priorities: CustomPriority[]): void {
  try {
    localStorage.setItem(CUSTOM_PRIORITIES_KEY, JSON.stringify(priorities));
  } catch {
    // ignore
  }
}

export interface Task {
  id: string;
  user_id?: string;
  item_type?: TaskItemType; // 'task' | 'event'
  title: string;
  description?: string;
  is_completed: boolean;
  status?: TaskStatus; // 'todo' | 'in_progress' | 'review' | 'done'
  priority: TaskPriority;
  due_date?: string | null; // ISO string, YYYY-MM-DDTHH:mm, or YYYY-MM-DD
  start_date?: string | null; // YYYY-MM-DDTHH:mm (start time)
  end_date?: string | null; // YYYY-MM-DDTHH:mm (end time)
  recurrence?: TaskRecurrence; // 'none' | 'daily' | 'weekdays' | 'weekly' | 'custom'
  recurrence_days?: number[]; // [1, 2, 3, 4, 5] (1 = Mon)
  linked_habit_id?: string | null;
  note_id?: string | null;
  note_title?: string | null;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

interface TaskState {
  tasks: Task[];
  loading: boolean;
  filter: 'all' | 'active' | 'completed';
  priorityFilter: 'all' | TaskPriority;
  searchQuery: string;
  customPriorities: CustomPriority[];

  setFilter: (f: 'all' | 'active' | 'completed') => void;
  setPriorityFilter: (p: 'all' | TaskPriority) => void;
  setSearchQuery: (q: string) => void;

  // Custom Priorities management
  addCustomPriority: (priority: CustomPriority) => void;
  updateCustomPriority: (id: string, updates: Partial<CustomPriority>) => void;
  deleteCustomPriority: (id: string) => void;
  resetCustomPriorities: () => void;
  getPriorityConfig: (idOrLevel: string) => CustomPriority | undefined;

  loadTasks: (userId?: string | null) => Promise<void>;
  addTask: (params: {
    title: string;
    description?: string;
    itemType?: TaskItemType;
    priority?: TaskPriority;
    dueDate?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    recurrence?: TaskRecurrence;
    recurrenceDays?: number[];
    linkedHabitId?: string | null;
    status?: TaskStatus;
    noteId?: string | null;
    noteTitle?: string | null;
    tags?: string[];
  }, userId?: string | null) => Promise<Task>;
  createTaskFromNote: (
    noteId: string,
    noteTitle: string,
    dueDate?: string | null,
    priority?: string,
    tags?: string[],
    excerpt?: string,
    options?: {
      startDate?: string | null;
      endDate?: string | null;
      recurrence?: TaskRecurrence;
      linkedHabitId?: string | null;
    }
  ) => Promise<Task>;
  toggleTask: (id: string, userId?: string | null) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus, userId?: string | null) => Promise<void>;
  updateTask: (id: string, changes: Partial<Task>, userId?: string | null) => Promise<void>;
  deleteTask: (id: string, userId?: string | null) => Promise<void>;
  clearCompleted: (userId?: string | null) => Promise<void>;
}

function getStorageKey(userId?: string | null): string {
  return `mizu_tasks_${userId || 'guest'}`;
}

function loadLocalTasks(userId?: string | null): Task[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function saveLocalTasks(tasks: Task[], userId?: string | null) {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(tasks));
  } catch {
    // ignore
  }
}

export function isDeadlineOverdue(dueDate?: string | null): boolean {
  if (!dueDate) return false;
  try {
    const dueTime = new Date(dueDate).getTime();
    if (isNaN(dueTime)) return false;
    return dueTime < Date.now();
  } catch {
    return false;
  }
}

export function formatDeadline(dueDate?: string | null, locale = 'ru-RU'): string | null {
  if (!dueDate) return null;
  try {
    const date = new Date(dueDate);
    if (isNaN(date.getTime())) return dueDate;

    const hasTime = dueDate.includes('T') || dueDate.includes(':');
    if (hasTime) {
      return date.toLocaleString(locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    return date.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dueDate;
  }
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  loading: false,
  filter: 'all',
  priorityFilter: 'all',
  searchQuery: '',
  customPriorities: loadCustomPriorities(),

  setFilter: (filter) => set({ filter }),
  setPriorityFilter: (priorityFilter) => set({ priorityFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  addCustomPriority: (priority) => {
    const existing = get().customPriorities.filter((p) => p.id !== priority.id);
    const updated = [...existing, priority].sort((a, b) => b.level - a.level);
    set({ customPriorities: updated });
    saveCustomPriorities(updated);
  },

  updateCustomPriority: (id, updates) => {
    const updated = get().customPriorities.map((p) =>
      p.id === id ? { ...p, ...updates } : p
    ).sort((a, b) => b.level - a.level);
    set({ customPriorities: updated });
    saveCustomPriorities(updated);
  },

  deleteCustomPriority: (id) => {
    const updated = get().customPriorities.filter((p) => p.id !== id);
    set({ customPriorities: updated });
    saveCustomPriorities(updated);
  },

  resetCustomPriorities: () => {
    set({ customPriorities: DEFAULT_PRIORITIES });
    saveCustomPriorities(DEFAULT_PRIORITIES);
  },

  getPriorityConfig: (idOrLevel) => {
    const target = idOrLevel.toLowerCase();
    return get().customPriorities.find(
      (p) => p.id.toLowerCase() === target || p.label.toLowerCase() === target
    );
  },

  loadTasks: async (userId) => {
    set({ loading: true });
    const local = loadLocalTasks(userId);
    set({ tasks: local });

    if (isSupabaseConfigured && userId) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (!error && data) {
          const cloudTasks: Task[] = data.map((t) => ({
            id: t.id,
            user_id: t.user_id,
            item_type: (t.item_type as TaskItemType) || 'task',
            title: t.title,
            description: t.description || '',
            is_completed: t.is_completed,
            priority: (t.priority as TaskPriority) || 'medium',
            due_date: t.due_date,
            note_id: t.note_id,
            note_title: t.note_title,
            tags: Array.isArray(t.tags) ? t.tags : [],
            created_at: t.created_at,
            updated_at: t.updated_at,
          }));

          // Объединяем локальные и облачные задачи
          const mergedMap = new Map<string, Task>();
          cloudTasks.forEach((t) => mergedMap.set(t.id, t));
          local.forEach((t) => {
            if (!mergedMap.has(t.id)) mergedMap.set(t.id, t);
          });

          const merged = Array.from(mergedMap.values());
          set({ tasks: merged });
          saveLocalTasks(merged, userId);
        }
      } catch (err) {
        console.warn('Не удалось загрузить задачи из Supabase:', err);
      }
    }
    set({ loading: false });
  },

  addTask: async (
    {
      title,
      description = '',
      itemType = 'task',
      priority = 'medium',
      dueDate = null,
      startDate = null,
      endDate = null,
      recurrence = 'none',
      recurrenceDays = [],
      linkedHabitId = null,
      status = 'todo',
      noteId = null,
      noteTitle = null,
      tags = [],
    },
    userId
  ) => {
    const cleanTitle = title.trim();
    const isCompleted = status === 'done';
    const newTask: Task = {
      id: crypto.randomUUID(),
      user_id: userId || 'local',
      item_type: itemType,
      title: cleanTitle || (itemType === 'event' ? 'Новое событие' : 'Новая задача'),
      description,
      is_completed: isCompleted,
      status,
      priority,
      due_date: dueDate || endDate,
      start_date: startDate,
      end_date: endDate,
      recurrence,
      recurrence_days: recurrenceDays,
      linked_habit_id: linkedHabitId,
      note_id: noteId,
      note_title: noteTitle,
      tags,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const nextTasks = [newTask, ...get().tasks];
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    if (isSupabaseConfigured && userId) {
      try {
        await supabase.from('tasks').insert({
          id: newTask.id,
          user_id: userId,
          title: newTask.title,
          is_completed: newTask.is_completed,
          priority: newTask.priority,
          due_date: newTask.due_date,
          note_id: newTask.note_id,
        });
      } catch (err) {
        console.warn('Задача сохранена локально, ошибка отправки в Supabase:', err);
      }
    }

    return newTask;
  },

  createTaskFromNote: async (
    noteId,
    noteTitle,
    dueDate = null,
    priority = 'medium',
    tags = [],
    excerpt = '',
    options = {}
  ) => {
    const taskTitle = noteTitle ? `Задача: ${noteTitle}` : 'Новая задача к заметке';
    let currentUserId: string | null = null;

    if (isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getUser();
        currentUserId = data?.user?.id || null;
      } catch {
        // ignore
      }
    }

    return get().addTask(
      {
        title: taskTitle,
        description: excerpt,
        itemType: options.startDate ? 'event' : 'task',
        priority: (priority as TaskPriority) || 'medium',
        dueDate: dueDate || options.endDate || null,
        startDate: options.startDate || null,
        endDate: options.endDate || null,
        recurrence: options.recurrence || 'none',
        linkedHabitId: options.linkedHabitId || null,
        noteId,
        noteTitle,
        tags,
      },
      currentUserId
    );
  },

  toggleTask: async (id, userId) => {
    const current = get().tasks.find((t) => t.id === id);
    if (!current) return;
    const willBeCompleted = !current.is_completed;
    const nextStatus: TaskStatus = willBeCompleted ? 'done' : 'todo';

    const nextTasks = get().tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            is_completed: willBeCompleted,
            status: nextStatus,
            updated_at: new Date().toISOString(),
          }
        : t
    );
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    // Auto-complete linked habit if present
    if (willBeCompleted && current.linked_habit_id) {
      const dateStr = (current.due_date || current.start_date || new Date().toISOString()).slice(0, 10);
      try {
        const tracker = useTrackerStore.getState();
        const habit = tracker.habits.find((h) => h.id === current.linked_habit_id);
        if (habit && !habit.completedDates.includes(dateStr)) {
          tracker.toggleHabitDate(current.linked_habit_id, dateStr);
        }
      } catch (err) {
        console.warn('Не удалось обновить связанную привычку:', err);
      }
    }

    const target = nextTasks.find((t) => t.id === id);
    if (isSupabaseConfigured && userId && target) {
      try {
        await supabase.from('tasks').update({ is_completed: target.is_completed }).eq('id', id);
      } catch (err) {
        console.warn('Ошибка обновления статуса задачи в Supabase:', err);
      }
    }
  },

  updateTaskStatus: async (id, status, userId) => {
    const isCompleted = status === 'done';
    await get().updateTask(id, { status, is_completed: isCompleted }, userId);
  },

  updateTask: async (id, changes, userId) => {
    const targetBefore = get().tasks.find((t) => t.id === id);
    let resolvedChanges = { ...changes };

    if (changes.status && changes.is_completed === undefined) {
      resolvedChanges.is_completed = changes.status === 'done';
    } else if (changes.is_completed !== undefined && !changes.status) {
      resolvedChanges.status = changes.is_completed ? 'done' : 'todo';
    }

    const nextTasks = get().tasks.map((t) =>
      t.id === id ? { ...t, ...resolvedChanges, updated_at: new Date().toISOString() } : t
    );
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    const targetAfter = nextTasks.find((t) => t.id === id);
    if (
      targetAfter &&
      targetAfter.is_completed &&
      targetAfter.linked_habit_id &&
      (!targetBefore || !targetBefore.is_completed)
    ) {
      const dateStr = (targetAfter.due_date || targetAfter.start_date || new Date().toISOString()).slice(0, 10);
      try {
        const tracker = useTrackerStore.getState();
        const habit = tracker.habits.find((h) => h.id === targetAfter.linked_habit_id);
        if (habit && !habit.completedDates.includes(dateStr)) {
          tracker.toggleHabitDate(targetAfter.linked_habit_id, dateStr);
        }
      } catch (err) {
        console.warn('Не удалось обновить связанную привычку:', err);
      }
    }

    if (isSupabaseConfigured && userId) {
      try {
        await supabase.from('tasks').update(changes).eq('id', id);
      } catch (err) {
        console.warn('Ошибка обновления задачи в Supabase:', err);
      }
    }
  },

  deleteTask: async (id, userId) => {
    const nextTasks = get().tasks.filter((t) => t.id !== id);
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    if (isSupabaseConfigured && userId) {
      try {
        await supabase.from('tasks').delete().eq('id', id);
      } catch (err) {
        console.warn('Ошибка удаления задачи из Supabase:', err);
      }
    }
  },

  clearCompleted: async (userId) => {
    const completedIds = get().tasks.filter((t) => t.is_completed).map((t) => t.id);
    const nextTasks = get().tasks.filter((t) => !t.is_completed);
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    if (isSupabaseConfigured && userId && completedIds.length > 0) {
      try {
        await supabase.from('tasks').delete().in('id', completedIds);
      } catch (err) {
        console.warn('Ошибка удаления выполненных задач из Supabase:', err);
      }
    }
  },
}));
