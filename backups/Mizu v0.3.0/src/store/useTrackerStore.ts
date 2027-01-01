import { create } from 'zustand';

export type HabitFrequency = 'daily' | 'weekly';

export interface Habit {
  id: string;
  title: string;
  category?: string;
  frequency: HabitFrequency;
  targetDays?: number;
  color?: string;
  created_at: string;
  completedDates: string[]; // YYYY-MM-DD
}

export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepLog {
  id: string;
  date: string; // YYYY-MM-DD
  sleepTime: string; // HH:mm or ISO string
  wakeTime: string; // HH:mm or ISO string
  durationMinutes: number;
  quality: SleepQuality;
  notes?: string;
}

export interface SleepStats {
  averageDurationMinutes: number;
  averageQuality: number;
  totalLogs: number;
}

export interface StepLog {
  id: string;
  date: string; // YYYY-MM-DD
  steps: number;
  target: number;
  calories?: number;
  distanceKm?: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealLog {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  description: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
}

export interface WaterLog {
  date: string; // YYYY-MM-DD
  glasses: number;
  targetGlasses: number;
}

export interface DailyNutrition {
  date: string;
  meals: MealLog[];
  water: WaterLog;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
}

export interface TrackerState {
  // Habits
  habits: Habit[];
  addHabit: (params: {
    id?: string;
    title: string;
    category?: string;
    frequency?: HabitFrequency;
    targetDays?: number;
    color?: string;
    completedDates?: string[];
  }) => Habit;
  toggleHabitDate: (id: string, dateStr: string) => void;
  deleteHabit: (id: string) => void;
  updateHabit: (id: string, updates: Partial<Omit<Habit, 'id'>>) => void;
  getHabitStreak: (id: string) => number;

  // Sleep
  sleepLogs: SleepLog[];
  logSleep: (log: {
    id?: string;
    date: string;
    sleepTime: string;
    wakeTime: string;
    durationMinutes?: number;
    quality: SleepQuality;
    notes?: string;
  }) => SleepLog;
  deleteSleepLog: (id: string) => void;
  getSleepStats: (days?: number) => SleepStats;

  // Steps
  dailyStepTarget: number;
  stepLogs: StepLog[];
  logSteps: (log: {
    id?: string;
    date: string;
    steps: number;
    target?: number;
    calories?: number;
    distanceKm?: number;
  }) => StepLog;
  setDailyTarget: (target: number) => void;
  getWeeklySteps: (endDateStr?: string) => StepLog[];

  // Nutrition
  meals: MealLog[];
  waterLogs: Record<string, WaterLog>;
  addMeal: (meal: {
    id?: string;
    date: string;
    mealType: MealType;
    description: string;
    calories?: number;
    protein?: number;
    carbs?: number;
    fats?: number;
  }) => MealLog;
  deleteMeal: (id: string) => void;
  setWaterGlasses: (date: string, glasses: number, targetGlasses?: number) => void;
  getDailyNutrition: (date: string) => DailyNutrition;
}

const STORAGE_KEYS = {
  HABITS: 'mizu_tracker_habits',
  SLEEP: 'mizu_tracker_sleep',
  STEPS: 'mizu_tracker_steps',
  NUTRITION: 'mizu_tracker_nutrition',
} as const;

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function calculateSleepDuration(sleepTime: string, wakeTime: string): number {
  if (!sleepTime || !wakeTime) return 0;

  // ISO string check
  if (sleepTime.includes('T') && wakeTime.includes('T')) {
    const start = new Date(sleepTime).getTime();
    const end = new Date(wakeTime).getTime();
    if (!isNaN(start) && !isNaN(end) && end > start) {
      return Math.round((end - start) / (1000 * 60));
    }
  }

  // HH:mm check
  const [sH, sM] = sleepTime.split(':').map(Number);
  const [wH, wM] = wakeTime.split(':').map(Number);
  if (!isNaN(sH) && !isNaN(sM) && !isNaN(wH) && !isNaN(wM)) {
    let diff = wH * 60 + wM - (sH * 60 + sM);
    if (diff < 0) diff += 24 * 60;
    return diff;
  }

  return 0;
}

// Initial state loaders
function getInitialHabits(): Habit[] {
  const loaded = loadLocal<Habit[]>(STORAGE_KEYS.HABITS, []);
  return Array.isArray(loaded) ? loaded : [];
}

function getInitialSleep(): SleepLog[] {
  const loaded = loadLocal<SleepLog[]>(STORAGE_KEYS.SLEEP, []);
  return Array.isArray(loaded) ? loaded : [];
}

interface StepsStorageShape {
  target?: number;
  logs?: StepLog[];
}

function getInitialSteps(): { target: number; logs: StepLog[] } {
  const raw = loadLocal<StepsStorageShape | StepLog[]>(STORAGE_KEYS.STEPS, []);
  if (Array.isArray(raw)) {
    return { target: 10000, logs: raw };
  }
  return {
    target: typeof raw.target === 'number' ? raw.target : 10000,
    logs: Array.isArray(raw.logs) ? raw.logs : [],
  };
}

interface NutritionStorageShape {
  meals?: MealLog[];
  water?: Record<string, WaterLog>;
}

function getInitialNutrition(): { meals: MealLog[]; water: Record<string, WaterLog> } {
  const raw = loadLocal<NutritionStorageShape>(STORAGE_KEYS.NUTRITION, {});
  return {
    meals: Array.isArray(raw.meals) ? raw.meals : [],
    water: raw.water && typeof raw.water === 'object' ? raw.water : {},
  };
}

export const useTrackerStore = create<TrackerState>((set, get) => {
  const initialSteps = getInitialSteps();
  const initialNutrition = getInitialNutrition();

  return {
    // Habits
    habits: getInitialHabits(),

    addHabit: (params) => {
      const newHabit: Habit = {
        id: params.id || crypto.randomUUID(),
        title: params.title.trim(),
        category: params.category?.trim() || undefined,
        frequency: params.frequency || 'daily',
        targetDays: params.targetDays,
        color: params.color,
        created_at: new Date().toISOString(),
        completedDates: params.completedDates || [],
      };

      const updated = [newHabit, ...get().habits];
      set({ habits: updated });
      saveLocal(STORAGE_KEYS.HABITS, updated);
      return newHabit;
    },

    toggleHabitDate: (id, dateStr) => {
      const updated = get().habits.map((habit) => {
        if (habit.id !== id) return habit;
        const exists = habit.completedDates.includes(dateStr);
        const completedDates = exists
          ? habit.completedDates.filter((d) => d !== dateStr)
          : [...habit.completedDates, dateStr].sort();
        return { ...habit, completedDates };
      });

      set({ habits: updated });
      saveLocal(STORAGE_KEYS.HABITS, updated);
    },

    deleteHabit: (id) => {
      const updated = get().habits.filter((h) => h.id !== id);
      set({ habits: updated });
      saveLocal(STORAGE_KEYS.HABITS, updated);
    },

    updateHabit: (id, updates) => {
      const updated = get().habits.map((h) => (h.id === id ? { ...h, ...updates } : h));
      set({ habits: updated });
      saveLocal(STORAGE_KEYS.HABITS, updated);
    },

    getHabitStreak: (id) => {
      const habit = get().habits.find((h) => h.id === id);
      if (!habit || habit.completedDates.length === 0) return 0;

      const dateSet = new Set(habit.completedDates);
      let streak = 0;
      const cursor = new Date();
      const todayStr = cursor.toISOString().slice(0, 10);

      if (!dateSet.has(todayStr)) {
        // If not completed today, start checking from yesterday
        cursor.setDate(cursor.getDate() - 1);
      }

      while (true) {
        const key = cursor.toISOString().slice(0, 10);
        if (dateSet.has(key)) {
          streak++;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }

      return streak;
    },

    // Sleep
    sleepLogs: getInitialSleep(),

    logSleep: (log) => {
      const duration =
        log.durationMinutes !== undefined
          ? log.durationMinutes
          : calculateSleepDuration(log.sleepTime, log.wakeTime);

      const entry: SleepLog = {
        id: log.id || crypto.randomUUID(),
        date: log.date,
        sleepTime: log.sleepTime,
        wakeTime: log.wakeTime,
        durationMinutes: duration,
        quality: log.quality,
        notes: log.notes,
      };

      const existingIndex = get().sleepLogs.findIndex(
        (l) => l.id === entry.id || l.date === entry.date
      );
      let updated: SleepLog[];
      if (existingIndex >= 0) {
        updated = [...get().sleepLogs];
        updated[existingIndex] = entry;
      } else {
        updated = [entry, ...get().sleepLogs];
      }

      // Sort newest date first
      updated.sort((a, b) => b.date.localeCompare(a.date));

      set({ sleepLogs: updated });
      saveLocal(STORAGE_KEYS.SLEEP, updated);
      return entry;
    },

    deleteSleepLog: (id) => {
      const updated = get().sleepLogs.filter((l) => l.id !== id);
      set({ sleepLogs: updated });
      saveLocal(STORAGE_KEYS.SLEEP, updated);
    },

    getSleepStats: (days = 7) => {
      const logs = get().sleepLogs;
      if (logs.length === 0) {
        return { averageDurationMinutes: 0, averageQuality: 0, totalLogs: 0 };
      }

      let relevant = logs;
      if (days > 0) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        relevant = logs.filter((l) => l.date >= cutoffStr);
      }

      if (relevant.length === 0) {
        return { averageDurationMinutes: 0, averageQuality: 0, totalLogs: 0 };
      }

      const totalMinutes = relevant.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
      const totalQuality = relevant.reduce((sum, l) => sum + (l.quality || 0), 0);

      return {
        averageDurationMinutes: Math.round(totalMinutes / relevant.length),
        averageQuality: Number((totalQuality / relevant.length).toFixed(1)),
        totalLogs: relevant.length,
      };
    },

    // Steps
    dailyStepTarget: initialSteps.target,
    stepLogs: initialSteps.logs,

    logSteps: (log) => {
      const target = log.target || get().dailyStepTarget;
      const calories = log.calories ?? Math.round(log.steps * 0.04);
      const distanceKm =
        log.distanceKm ?? Number(((log.steps * 0.75) / 1000).toFixed(2));

      const entry: StepLog = {
        id: log.id || crypto.randomUUID(),
        date: log.date,
        steps: log.steps,
        target,
        calories,
        distanceKm,
      };

      const existingIndex = get().stepLogs.findIndex(
        (l) => l.id === entry.id || l.date === entry.date
      );
      let updated: StepLog[];
      if (existingIndex >= 0) {
        updated = [...get().stepLogs];
        updated[existingIndex] = entry;
      } else {
        updated = [entry, ...get().stepLogs];
      }

      updated.sort((a, b) => b.date.localeCompare(a.date));

      set({ stepLogs: updated });
      saveLocal(STORAGE_KEYS.STEPS, {
        target: get().dailyStepTarget,
        logs: updated,
      });
      return entry;
    },

    setDailyTarget: (target) => {
      set({ dailyStepTarget: target });
      saveLocal(STORAGE_KEYS.STEPS, {
        target,
        logs: get().stepLogs,
      });
    },

    getWeeklySteps: (endDateStr) => {
      const end = endDateStr ? new Date(endDateStr) : new Date();
      const logs = get().stepLogs;
      const target = get().dailyStepTarget;
      const result: StepLog[] = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        const dateKey = d.toISOString().slice(0, 10);
        const existing = logs.find((l) => l.date === dateKey);

        if (existing) {
          result.push(existing);
        } else {
          result.push({
            id: `empty-${dateKey}`,
            date: dateKey,
            steps: 0,
            target,
            calories: 0,
            distanceKm: 0,
          });
        }
      }

      return result;
    },

    // Nutrition
    meals: initialNutrition.meals,
    waterLogs: initialNutrition.water,

    addMeal: (meal) => {
      const entry: MealLog = {
        id: meal.id || crypto.randomUUID(),
        date: meal.date,
        mealType: meal.mealType,
        description: meal.description.trim(),
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fats: meal.fats,
      };

      const updated = [entry, ...get().meals];
      set({ meals: updated });
      saveLocal(STORAGE_KEYS.NUTRITION, {
        meals: updated,
        water: get().waterLogs,
      });
      return entry;
    },

    deleteMeal: (id) => {
      const updated = get().meals.filter((m) => m.id !== id);
      set({ meals: updated });
      saveLocal(STORAGE_KEYS.NUTRITION, {
        meals: updated,
        water: get().waterLogs,
      });
    },

    setWaterGlasses: (date, glasses, targetGlasses = 8) => {
      const updatedWater = {
        ...get().waterLogs,
        [date]: {
          date,
          glasses: Math.max(0, glasses),
          targetGlasses,
        },
      };

      set({ waterLogs: updatedWater });
      saveLocal(STORAGE_KEYS.NUTRITION, {
        meals: get().meals,
        water: updatedWater,
      });
    },

    getDailyNutrition: (date) => {
      const dayMeals = get().meals.filter((m) => m.date === date);
      const water = get().waterLogs[date] || {
        date,
        glasses: 0,
        targetGlasses: 8,
      };

      const totalCalories = dayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
      const totalProtein = dayMeals.reduce((sum, m) => sum + (m.protein || 0), 0);
      const totalCarbs = dayMeals.reduce((sum, m) => sum + (m.carbs || 0), 0);
      const totalFats = dayMeals.reduce((sum, m) => sum + (m.fats || 0), 0);

      return {
        date,
        meals: dayMeals,
        water,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFats,
      };
    },
  };
});
