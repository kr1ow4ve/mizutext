import React, { useState, useMemo } from 'react';
import {
  Footprints,
  Flame,
  MapPin,
  Target,
  Plus,
  CheckCircle2,
  Settings,
} from 'lucide-react';
import { useTrackerStore } from '../../store/useTrackerStore';

export const StepsView: React.FC = () => {
  const {
    dailyStepTarget,
    stepLogs,
    logSteps,
    setDailyTarget,
    getWeeklySteps,
  } = useTrackerStore();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayLog = stepLogs.find((l) => l.date === todayStr);

  const [inputSteps, setInputSteps] = useState(todayLog ? String(todayLog.steps) : '');
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [newTargetInput, setNewTargetInput] = useState(String(dailyStepTarget));

  const weeklyLogs = useMemo(() => getWeeklySteps(todayStr), [getWeeklySteps, todayStr, stepLogs]);

  const currentSteps = todayLog ? todayLog.steps : 0;
  const currentTarget = dailyStepTarget || 10000;
  const progressPercent = Math.min(100, Math.round((currentSteps / currentTarget) * 100));

  const currentCalories = todayLog?.calories ?? Math.round(currentSteps * 0.04);
  const currentDistanceKm =
    todayLog?.distanceKm ?? Number(((currentSteps * 0.75) / 1000).toFixed(2));

  const handleSaveSteps = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(inputSteps, 10);
    if (isNaN(val) || val < 0) return;

    logSteps({
      date: todayStr,
      steps: val,
      target: currentTarget,
    });
  };

  const handleQuickAdd = (addCount: number) => {
    const nextVal = currentSteps + addCount;
    setInputSteps(String(nextVal));
    logSteps({
      date: todayStr,
      steps: nextVal,
      target: currentTarget,
    });
  };

  const handleUpdateTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newTargetInput, 10);
    if (!isNaN(val) && val > 0) {
      setDailyTarget(val);
      setIsEditingTarget(false);
    }
  };

  const maxStepsInWeekly = Math.max(
    ...weeklyLogs.map((l) => l.steps),
    currentTarget * 1.1
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center font-bold">
            <Footprints className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Шаги сегодня</div>
            <div className="text-base font-bold text-text-normal">
              {currentSteps.toLocaleString('ru-RU')}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Сожжено калорий</div>
            <div className="text-base font-bold text-text-normal">
              {currentCalories} ккал
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Пройденная дистанция</div>
            <div className="text-base font-bold text-text-normal">
              {currentDistanceKm} км
            </div>
          </div>
        </div>
      </div>

      {/* Main split: Progress / Circular ring + Quick Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* Left: Today's Goal Ring & Visual progress */}
        <div className="lg:col-span-5 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
            <h4 className="text-xs font-semibold text-text-normal flex items-center gap-2">
              <Target className="w-3.5 h-3.5 text-accent" />
              <span>Цель на сегодня</span>
            </h4>

            {isEditingTarget ? (
              <form onSubmit={handleUpdateTarget} className="flex items-center gap-1">
                <input
                  type="number"
                  value={newTargetInput}
                  onChange={(e) => setNewTargetInput(e.target.value)}
                  className="w-20 px-2 py-0.5 text-xs rounded bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded bg-accent text-white text-[10px] font-medium"
                >
                  ОК
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTarget(true)}
                className="text-[11px] text-text-muted hover:text-accent transition flex items-center gap-1"
                title="Изменить дневную цель шагов"
              >
                <span>{currentTarget.toLocaleString('ru-RU')} шагов</span>
                <Settings className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Large circular/curved progress graphic */}
          <div className="py-6 flex flex-col items-center justify-center">
            <div className="relative w-40 h-40 flex items-center justify-center">
              {/* SVG Ring */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  strokeWidth="8"
                  className="stroke-bg-secondary"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  strokeWidth="8"
                  style={{
                    stroke: 'var(--accent-color)',
                    strokeDasharray: 2 * Math.PI * 42,
                    strokeDashoffset:
                      2 * Math.PI * 42 * (1 - progressPercent / 100),
                    transition: 'stroke-dashoffset 0.8s ease',
                  }}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <Footprints className="w-5 h-5 text-accent mb-1" />
                <span className="text-xl font-extrabold text-text-normal">
                  {progressPercent}%
                </span>
                <span className="text-[10px] text-text-muted">
                  из {currentTarget.toLocaleString('ru-RU')}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted">
            {progressPercent >= 100 ? (
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Цель выполнена! Отличная работа!
              </span>
            ) : (
              <span>
                Осталось {(currentTarget - currentSteps).toLocaleString('ru-RU')} шагов
              </span>
            )}
          </div>
        </div>

        {/* Right: Quick Steps Logger & Quick Add buttons */}
        <div className="lg:col-span-7 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-text-normal pb-2 border-b border-border-subtle flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>Зафиксировать шаги за сегодня</span>
            </h4>

            <form onSubmit={handleSaveSteps} className="space-y-3 pt-3">
              <div>
                <label className="text-[11px] text-text-muted block mb-1">
                  Текущее количество шагов:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Например: 7500"
                    value={inputSteps}
                    onChange={(e) => setInputSteps(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm"
                  >
                    Сохранить
                  </button>
                </div>
              </div>

              {/* Quick Increment Buttons */}
              <div>
                <label className="text-[11px] text-text-muted block mb-1.5">
                  Быстрое добавление шагов:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[500, 1000, 2500, 5000].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleQuickAdd(count)}
                      className="py-1.5 px-2 rounded-xl bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-xs font-medium text-text-normal transition hover:border-accent"
                    >
                      +{count.toLocaleString('ru-RU')}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* 7-day Weekly Bar Chart */}
          <div className="pt-2 border-t border-border-subtle">
            <h5 className="text-[11px] font-semibold text-text-muted mb-2">
              Активность за последние 7 дней
            </h5>

            <div className="h-28 flex items-end justify-between gap-2 px-1">
              {weeklyLogs.map((log) => {
                const dayDate = new Date(log.date);
                const daysRu = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
                const dayName = daysRu[dayDate.getDay()];
                const heightPct =
                  log.steps > 0
                    ? Math.min(100, Math.round((log.steps / maxStepsInWeekly) * 100))
                    : 4;

                const isGoalReached = log.steps >= currentTarget;
                const isToday = log.date === todayStr;

                return (
                  <div
                    key={log.date}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  >
                    <div className="text-[9px] font-mono text-text-muted opacity-0 group-hover:opacity-100 transition">
                      {log.steps.toLocaleString('ru-RU')}
                    </div>

                    <div className="w-full max-w-[28px] bg-bg-secondary rounded-lg overflow-hidden flex flex-col justify-end p-0.5 h-full">
                      <div
                        className={`w-full rounded-md transition-all duration-500 ${
                          log.steps === 0
                            ? 'bg-transparent'
                            : isGoalReached
                            ? 'bg-accent shadow-sm'
                            : isToday
                            ? 'bg-accent/60'
                            : 'bg-emerald-500/60'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>

                    <span
                      className={`text-[10px] font-semibold uppercase ${
                        isToday ? 'text-accent font-bold' : 'text-text-muted'
                      }`}
                    >
                      {dayName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
