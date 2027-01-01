import React, { useState } from 'react';
import {
  Flame,
  Plus,
  Trash2,
  Check,
  Sparkles,
  Target,
  Award,
} from 'lucide-react';
import { useTrackerStore, type HabitFrequency } from '../../store/useTrackerStore';

export const HabitsView: React.FC = () => {
  const {
    habits,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    getHabitStreak,
  } = useTrackerStore();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [showAddForm, setShowAddForm] = useState(false);

  // Generate the last 7 days (oldest to today)
  const last7Days = React.useMemo(() => {
    const list: { dateStr: string; dayName: string; dayNumber: number; isToday: boolean }[] = [];
    const daysRu = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      list.push({
        dateStr,
        dayName: daysRu[d.getDay()],
        dayNumber: d.getDate(),
        isToday: i === 0,
      });
    }
    return list;
  }, []);

  const todayStr = last7Days[last7Days.length - 1].dateStr;

  // Calculate statistics
  const todayCompletedCount = habits.filter((h) =>
    h.completedDates.includes(todayStr)
  ).length;

  const completionRate =
    habits.length > 0 ? Math.round((todayCompletedCount / habits.length) * 100) : 0;

  const maxStreak = habits.reduce(
    (max, h) => Math.max(max, getHabitStreak(h.id)),
    0
  );

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addHabit({
      title: title.trim(),
      category: category.trim() || undefined,
      frequency,
    });

    setTitle('');
    setCategory('');
    setShowAddForm(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Максимальный стрик</div>
            <div className="text-base font-bold text-text-normal">
              {maxStreak} {maxStreak === 1 ? 'день' : 'дней'}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center font-bold">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Выполнено сегодня</div>
            <div className="text-base font-bold text-text-normal">
              {todayCompletedCount} из {habits.length}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span>Прогресс дня</span>
              <span className="font-semibold text-text-normal">{completionRate}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-bg-secondary mt-1.5 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action row & Add form toggle */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h4 className="text-sm font-semibold text-text-normal flex items-center gap-2">
          <span>Матрица трекинга привычек</span>
          <span className="text-xs font-normal text-text-muted">
            (нажмите на кружок для отметки)
          </span>
        </h4>

        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Новая привычка</span>
        </button>
      </div>

      {/* Quick Add Habit Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleCreateHabit}
          className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle space-y-3 shrink-0 shadow-sm animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-normal">
              Создание новой полезной привычки
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-text-muted hover:text-text-normal text-xs"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Название (например: 20 минут чтения)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
            <input
              type="text"
              placeholder="Категория (Здоровье, Разум...)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
            <div className="flex items-center gap-2">
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent flex-1"
              >
                <option value="daily">Каждый день</option>
                <option value="weekly">Еженедельно</option>
              </select>
              <button
                type="submit"
                disabled={!title.trim()}
                className="px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition disabled:opacity-40 shrink-0"
              >
                Создать
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Habits Matrix Table */}
      <div className="flex-1 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 flex flex-col min-h-0 overflow-hidden shadow-sm">
        {/* Table Header: Days of the week */}
        <div className="flex items-center justify-between pb-2.5 border-b border-border-subtle shrink-0">
          <div className="text-xs font-semibold text-text-muted w-48 sm:w-64 truncate">
            Привычка
          </div>

          <div className="flex items-center gap-2 sm:gap-4 flex-1 justify-end">
            {last7Days.map((d) => (
              <div
                key={d.dateStr}
                className={`flex flex-col items-center justify-center w-8 sm:w-9 py-1 rounded-lg text-center ${
                  d.isToday ? 'bg-accent/15 text-accent font-bold' : 'text-text-muted'
                }`}
              >
                <span className="text-[10px] uppercase font-semibold">{d.dayName}</span>
                <span className="text-xs">{d.dayNumber}</span>
              </div>
            ))}
            <div className="w-16 text-center text-[10px] font-semibold text-text-muted shrink-0 hidden sm:block">
              Стрик
            </div>
            <div className="w-6 shrink-0" />
          </div>
        </div>

        {/* Habit items */}
        <div className="flex-1 overflow-y-auto divide-y divide-border-subtle/50 pr-1 min-h-[140px]">
          {habits.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted flex flex-col items-center justify-center gap-2">
              <div className="w-10 h-10 rounded-2xl bg-bg-secondary flex items-center justify-center text-text-faint">
                <Sparkles className="w-5 h-5 text-accent" />
              </div>
              <span>
                Привычки еще не добавлены. Создайте первую полезную привычку выше!
              </span>
            </div>
          ) : (
            habits.map((habit) => {
              const streak = getHabitStreak(habit.id);

              return (
                <div
                  key={habit.id}
                  className="py-2.5 flex items-center justify-between gap-2 hover:bg-bg-secondary/40 px-2 rounded-xl transition group"
                >
                  {/* Habit info */}
                  <div className="w-48 sm:w-64 min-w-0 pr-2">
                    <div className="text-xs font-medium text-text-normal truncate">
                      {habit.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {habit.category && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-bg-secondary border border-border-subtle text-text-muted">
                          {habit.category}
                        </span>
                      )}
                      <span className="text-[9px] text-text-faint">
                        {habit.frequency === 'daily' ? 'Ежедневно' : 'Еженедельно'}
                      </span>
                    </div>
                  </div>

                  {/* 7 Days check-in matrix */}
                  <div className="flex items-center gap-2 sm:gap-4 flex-1 justify-end">
                    {last7Days.map((d) => {
                      const isCompleted = habit.completedDates.includes(d.dateStr);

                      return (
                        <button
                          key={d.dateStr}
                          type="button"
                          onClick={() => toggleHabitDate(habit.id, d.dateStr)}
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all ${
                            isCompleted
                              ? 'bg-accent border-accent text-white shadow-sm scale-105'
                              : d.isToday
                              ? 'bg-bg-secondary border-accent/40 text-transparent hover:border-accent'
                              : 'bg-bg-secondary border-border-subtle text-transparent hover:border-border-normal'
                          }`}
                          title={`${d.dateStr}: ${isCompleted ? 'Выполнено' : 'Не отмечено'}`}
                        >
                          <Check className={`w-4 h-4 stroke-[2.5] ${isCompleted ? 'opacity-100' : 'opacity-0'}`} />
                        </button>
                      );
                    })}

                    {/* Streak badge */}
                    <div className="w-16 text-center shrink-0 hidden sm:flex items-center justify-center gap-1 text-xs font-semibold text-orange-400">
                      <Flame className="w-3.5 h-3.5 fill-orange-400" />
                      <span>{streak}</span>
                    </div>

                    {/* Delete action */}
                    <div className="w-6 shrink-0 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        className="p-1 rounded-md text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                        title="Удалить привычку"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
