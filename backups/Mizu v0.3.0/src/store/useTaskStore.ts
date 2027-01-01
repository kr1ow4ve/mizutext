import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export type StandardTaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskPriority = StandardTaskPriority | (string & {});

export interface CustomPriority {
  id: string;
  label: string;
  opacity: number;
  level: number;
}

export const DEFAULT_PRIORITIES: CustomPriority[] = [
  { id: 'critical', label: 'Critical', opacity: 1.0, level: 4 },
  { id: 'high', label: 'High', opacity: 0.75, level: 3 },
  { id: 'medium', label: 'Medium', opacity: 0.50, level: 2 },
  { id: 'low', label: 'Low', opacity: 0.25, level: 1 },
];

const CUSTOM_PRIORITIES_KEY = 'mizu_custom_priorities';

export function loadCustomPriorities(): CustomPriority[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRIORITIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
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
  title: string;
  is_completed: boolean;
  priority: TaskPriority;
  due_date?: string | null; // ISO string, YYYY-MM-DDTHH:mm, or YYYY-MM-DD
  note_id?: string | null;
  note_title?: string | null;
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
    priority?: TaskPriority;
    dueDate?: string | null;
    noteId?: string | null;
    noteTitle?: string | null;
  }, userId?: string | null) => Promise<Task>;
  createTaskFromNote: (
    noteId: string,
    noteTitle: string,
    dueDate?: string | null,
    priority?: string
  ) => Promise<Task>;
  toggleTask: (id: string, userId?: string | null) => Promise<void>;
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
            title: t.title,
            is_completed: t.is_completed,
            priority: (t.priority as TaskPriority) || 'medium',
            due_date: t.due_date,
            note_id: t.note_id,
            note_title: t.note_title,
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
    { title, priority = 'medium', dueDate = null, noteId = null, noteTitle = null },
    userId
  ) => {
    const cleanTitle = title.trim();
    const newTask: Task = {
      id: crypto.randomUUID(),
      user_id: userId || 'local',
      title: cleanTitle || 'Новая задача',
      is_completed: false,
      priority,
      due_date: dueDate,
      note_id: noteId,
      note_title: noteTitle,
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
          is_completed: false,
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

  createTaskFromNote: async (noteId, noteTitle, dueDate = null, priority = 'medium') => {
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
        priority: (priority as TaskPriority) || 'medium',
        dueDate,
        noteId,
        noteTitle,
      },
      currentUserId
    );
  },

  toggleTask: async (id, userId) => {
    const nextTasks = get().tasks.map((t) =>
      t.id === id ? { ...t, is_completed: !t.is_completed, updated_at: new Date().toISOString() } : t
    );
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

    const target = nextTasks.find((t) => t.id === id);
    if (isSupabaseConfigured && userId && target) {
      try {
        await supabase.from('tasks').update({ is_completed: target.is_completed }).eq('id', id);
      } catch (err) {
        console.warn('Ошибка обновления статуса задачи в Supabase:', err);
      }
    }
  },

  updateTask: async (id, changes, userId) => {
    const nextTasks = get().tasks.map((t) =>
      t.id === id ? { ...t, ...changes, updated_at: new Date().toISOString() } : t
    );
    set({ tasks: nextTasks });
    saveLocalTasks(nextTasks, userId);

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
