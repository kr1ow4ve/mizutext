import React, { useState, useMemo } from 'react';
import {
  Utensils,
  Droplets,
  Flame,
  Plus,
  Trash2,
  Coffee,
  Cookie,
  PieChart,
  RotateCcw,
  History,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  useTrackerStore,
  type MealType,
} from '../../store/useTrackerStore';

export const NutritionView: React.FC = () => {
  // Direct state subscriptions for instant reactivity
  const waterLogs = useTrackerStore((s) => s.waterLogs);
  const meals = useTrackerStore((s) => s.meals);
  const addMeal = useTrackerStore((s) => s.addMeal);
  const deleteMeal = useTrackerStore((s) => s.deleteMeal);
  const setWaterGlasses = useTrackerStore((s) => s.setWaterGlasses);

  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  // Quick meal form state
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [description, setDescription] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');

  // Daily water data directly derived from waterLogs
  const currentWater = waterLogs[date] || { date, glasses: 0, targetGlasses: 8 };
  const waterGlasses = currentWater.glasses || 0;
  const targetGlasses = currentWater.targetGlasses || 8;
  const waterProgressPercent = Math.min(100, Math.round((waterGlasses / targetGlasses) * 100));

  const [showWaterHistory, setShowWaterHistory] = useState(false);

  // Status evaluation for current water level
  const hydrationStatus = useMemo(() => {
    if (waterGlasses <= 2) {
      return {
        level: 'danger',
        label: 'Критически мало воды',
        badge: 'Критично',
        color: 'text-red-400 bg-red-500/10 border-red-500/20',
        icon: <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />,
        advice:
          'Тяжело пить воду? Не пейте через силу стаканами: поставьте стакан прямо перед глазами и делайте всего по 2-3 глотка каждые 20-30 минут.',
        minReached: false,
      };
    }
    if (waterGlasses <= 4) {
      return {
        level: 'warning',
        label: 'Ниже нормы, не хватает до минимума',
        badge: 'Мало',
        color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
        icon: <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
        advice:
          'Остался всего 1 стакан до базового физиологического минимума (1250 мл)! Можно добавить ломтик лимона или огурца для свежести.',
        minReached: false,
      };
    }
    if (waterGlasses === 5) {
      return {
        level: 'minimum',
        label: 'Базовый минимум закрыт (1.25 л) ⭐',
        badge: 'Минимум 1.25 л',
        color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
        advice:
          'Отличный рубеж! 1250 мл — это базовый минимум, предотвращающий сухость, сонливость и головную боль.',
        minReached: true,
      };
    }
    if (waterGlasses <= 7) {
      return {
        level: 'good',
        label: 'Хороший здоровый баланс (1.5 – 1.75 л) 👍',
        badge: 'Хорошо',
        color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
        icon: <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
        advice:
          'Организм прекрасно гидратирован, метаболизм ускоряется, ясность ума на высоте.',
        minReached: true,
      };
    }
    return {
      level: 'optimal',
      label: 'Идеальная дневная норма выполнена (2+ л) 🌊',
      badge: 'Идеально',
      color: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
      icon: <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
      advice: 'Великолепно! Полная дневная норма закрыта на 100%.',
      minReached: true,
    };
  }, [waterGlasses]);

  // Last 14 days hydration history
  const waterHistory = useMemo(() => {
    const list: {
      dateStr: string;
      glasses: number;
      ml: number;
      targetGlasses: number;
      percent: number;
      statusBadge: { label: string; color: string };
    }[] = [];

    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const entry = waterLogs[dateStr] || { date: dateStr, glasses: 0, targetGlasses: 8 };
      const g = entry.glasses || 0;
      const t = entry.targetGlasses || 8;
      const ml = g * 250;
      const percent = Math.min(100, Math.round((g / t) * 100));

      let statusBadge = { label: 'Критично', color: 'bg-red-500/10 text-red-400 border-red-500/20' };
      if (g > 2 && g <= 4) {
        statusBadge = { label: 'Мало', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
      } else if (g === 5) {
        statusBadge = { label: 'Минимум ⭐', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
      } else if (g > 5 && g <= 7) {
        statusBadge = { label: 'Хорошо 👍', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' };
      } else if (g >= 8) {
        statusBadge = { label: 'Норма 🌊', color: 'bg-sky-500/10 text-sky-400 border-sky-500/20' };
      }

      list.push({
        dateStr,
        glasses: g,
        ml,
        targetGlasses: t,
        percent,
        statusBadge,
      });
    }

    return list;
  }, [waterLogs]);

  // Daily meals directly derived from meals
  const dayMeals = useMemo(() => meals.filter((m) => m.date === date), [meals, date]);

  const totalCalories = useMemo(
    () => dayMeals.reduce((sum, m) => sum + (m.calories || 0), 0),
    [dayMeals]
  );
  const totalProtein = useMemo(
    () => dayMeals.reduce((sum, m) => sum + (m.protein || 0), 0),
    [dayMeals]
  );
  const totalCarbs = useMemo(
    () => dayMeals.reduce((sum, m) => sum + (m.carbs || 0), 0),
    [dayMeals]
  );
  const totalFats = useMemo(
    () => dayMeals.reduce((sum, m) => sum + (m.fats || 0), 0),
    [dayMeals]
  );

  const handleWaterClick = (index: number) => {
    const targetCount = index + 1;
    // If clicking on the highest active glass, step down by 1; otherwise fill up to clicked glass
    const newCount = targetCount === waterGlasses ? index : targetCount;
    setWaterGlasses(date, newCount, targetGlasses);
  };

  const handleWaterAdjust = (delta: number) => {
    const next = Math.max(0, waterGlasses + delta);
    setWaterGlasses(date, next, targetGlasses);
  };

  const handleAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    addMeal({
      date,
      mealType,
      description: description.trim(),
      calories: calories ? parseInt(calories, 10) : undefined,
      protein: protein ? parseFloat(protein) : undefined,
      carbs: carbs ? parseFloat(carbs) : undefined,
      fats: fats ? parseFloat(fats) : undefined,
    });

    setDescription('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFats('');
  };

  const mealTypeConfig: Record<
    MealType,
    { label: string; icon: React.ReactNode; color: string }
  > = {
    breakfast: {
      label: 'Завтрак',
      icon: <Coffee className="w-3.5 h-3.5" />,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    lunch: {
      label: 'Обед',
      icon: <Utensils className="w-3.5 h-3.5" />,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    dinner: {
      label: 'Ужин',
      icon: <PieChart className="w-3.5 h-3.5" />,
      color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    },
    snack: {
      label: 'Перекус',
      icon: <Cookie className="w-3.5 h-3.5" />,
      color: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
    },
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top action: Date picker & Macro summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 shrink-0">
        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-text-muted">Дата дневника</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-xs font-semibold rounded bg-transparent text-text-normal outline-none focus:text-accent cursor-pointer"
              />
              {date !== todayStr && (
                <button
                  type="button"
                  onClick={() => setDate(todayStr)}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-accent/15 text-accent font-semibold hover:bg-accent/25 transition"
                  title="Вернуться к сегодня"
                >
                  Сегодня
                </button>
              )}
            </div>
          </div>
          <Utensils className="w-5 h-5 text-accent opacity-80" />
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Калории за день</div>
            <div className="text-base font-bold text-text-normal">
              {totalCalories} ккал
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Водный баланс</div>
            <div className="text-base font-bold text-text-normal">
              {waterGlasses} / {targetGlasses} стак. ({waterGlasses * 250} мл)
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-2">
          <div className="flex-1 space-y-0.5">
            <div className="text-[10px] text-text-muted flex justify-between">
              <span>Б: <b className="text-text-normal">{totalProtein}г</b></span>
              <span>Ж: <b className="text-text-normal">{totalFats}г</b></span>
              <span>У: <b className="text-text-normal">{totalCarbs}г</b></span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-bg-secondary flex overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{
                  width: `${
                    (totalProtein / Math.max(1, totalProtein + totalFats + totalCarbs)) * 100
                  }%`,
                }}
              />
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{
                  width: `${
                    (totalFats / Math.max(1, totalProtein + totalFats + totalCarbs)) * 100
                  }%`,
                }}
              />
              <div
                className="h-full bg-cyan-400 transition-all duration-300"
                style={{
                  width: `${
                    (totalCarbs / Math.max(1, totalProtein + totalFats + totalCarbs)) * 100
                  }%`,
                }}
              />
            </div>
            <div className="text-[9px] text-text-faint text-center">
              Баланс БЖУ
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Water Tracker Card with History & Hydration Evaluation */}
      <div className="bg-bg-primary rounded-2xl border border-border-subtle p-3.5 shrink-0 shadow-sm space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <Droplets className="w-4 h-4 fill-cyan-400/20" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-text-normal">
                  Трекер воды: {waterGlasses * 250} мл из {targetGlasses * 250} мл
                </h4>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/10 text-cyan-400 font-bold">
                  {waterProgressPercent}%
                </span>
                <span className={`text-[10px] px-2 py-0.2 rounded-full border font-semibold ${hydrationStatus.color}`}>
                  {hydrationStatus.badge}
                </span>
              </div>
              <p className="text-[10px] text-text-muted">
                Базовый минимум для здоровья: <b className="text-emerald-400 font-medium">1250 мл (5 стаканов)</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* History Toggle Button */}
            <button
              type="button"
              onClick={() => setShowWaterHistory(!showWaterHistory)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition cursor-pointer"
              title="Открыть историю потребления воды"
            >
              <History className="w-3.5 h-3.5 text-cyan-400" />
              <span>История</span>
              {showWaterHistory ? (
                <ChevronUp className="w-3 h-3 text-text-muted" />
              ) : (
                <ChevronDown className="w-3 h-3 text-text-muted" />
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleWaterAdjust(-1)}
                disabled={waterGlasses <= 0}
                className="w-7 h-7 rounded-lg bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-normal flex items-center justify-center text-xs font-bold transition disabled:opacity-40"
                title="Уменьшить на 1 стакан"
              >
                -
              </button>
              <span className="text-xs font-bold text-text-normal min-w-[20px] text-center">
                {waterGlasses}
              </span>
              <button
                type="button"
                onClick={() => handleWaterAdjust(1)}
                className="w-7 h-7 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-white flex items-center justify-center text-xs font-bold transition shadow-sm"
                title="Добавить 1 стакан (+250 мл)"
              >
                +
              </button>
              {waterGlasses > 0 && (
                <button
                  type="button"
                  onClick={() => setWaterGlasses(date, 0, targetGlasses)}
                  className="w-7 h-7 rounded-lg bg-bg-secondary hover:bg-red-500/10 hover:text-red-400 border border-border-subtle text-text-muted flex items-center justify-center transition ml-1"
                  title="Сбросить счетчик воды за этот день"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Status Alert & Empathetic Advice Box */}
        <div className={`p-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${hydrationStatus.color}`}>
          <div className="pt-0.5">{hydrationStatus.icon}</div>
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="font-semibold text-[11px]">{hydrationStatus.label}</div>
            <div className="text-[10px] opacity-90 leading-relaxed">{hydrationStatus.advice}</div>
          </div>
        </div>

        {/* Progress bar with Minimum Marker */}
        <div className="space-y-1">
          <div className="w-full h-2 bg-bg-secondary rounded-full overflow-hidden relative">
            {/* 1250 ml minimum indicator line at 62.5% */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-emerald-400/80 z-10"
              style={{ left: `${(5 / targetGlasses) * 100}%` }}
              title="Базовый минимум (1250 мл)"
            />
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 rounded-full transition-all duration-300"
              style={{ width: `${waterProgressPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[9px] text-text-faint px-0.5">
            <span>0 мл</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-0.5">
              <span>⭐ Минимум: 1250 мл (5 стак.)</span>
            </span>
            <span>{targetGlasses * 250} мл</span>
          </div>
        </div>

        {/* 8 Interactive Glass Buttons with Minimum highlighted */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-0.5">
          {Array.from({ length: targetGlasses }).map((_, idx) => {
            const isFilled = idx < waterGlasses;
            const isMinimumThreshold = idx === 4; // 5th glass

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleWaterClick(idx)}
                className={`py-2 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer select-none active:scale-95 relative ${
                  isFilled
                    ? 'bg-cyan-500 border-cyan-500 text-white shadow-sm shadow-cyan-500/20'
                    : isMinimumThreshold
                    ? 'bg-emerald-500/5 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10'
                    : 'bg-bg-secondary border-border-subtle text-text-muted hover:border-cyan-400/50 hover:text-cyan-400 hover:bg-cyan-500/5'
                }`}
                title={`Стакан #${idx + 1} (250 мл)${isMinimumThreshold ? ' — БАЗОВЫЙ МИНИМУМ' : ''}`}
              >
                {isMinimumThreshold && (
                  <span
                    className={`absolute -top-1 -right-1 text-[8px] px-1 rounded-full font-bold ${
                      isFilled ? 'bg-emerald-500 text-white' : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    ⭐
                  </span>
                )}
                <Droplets className={`w-4 h-4 ${isFilled ? 'fill-white stroke-white' : ''}`} />
                <span
                  className={`text-[10px] font-mono font-semibold ${
                    isFilled ? 'text-white' : isMinimumThreshold ? 'text-emerald-400' : 'text-text-muted'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Collapsible 14-day Hydration History Panel */}
        {showWaterHistory && (
          <div className="pt-2 border-t border-border-subtle space-y-2 animate-in fade-in duration-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-text-normal flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-accent" />
                <span>История гидратации за последние 14 дней</span>
              </span>
              <span className="text-[10px] text-text-muted">
                Нажмите на день для перехода
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
              {waterHistory.map((h) => {
                const isSelectedDate = h.dateStr === date;
                const isDayToday = h.dateStr === todayStr;

                return (
                  <div
                    key={h.dateStr}
                    onClick={() => setDate(h.dateStr)}
                    className={`p-2 rounded-xl border cursor-pointer transition flex flex-col justify-between gap-1.5 select-none ${
                      isSelectedDate
                        ? 'border-accent bg-accent/15 ring-1 ring-accent'
                        : 'bg-bg-secondary hover:bg-bg-elevated border-border-subtle hover:border-border-normal'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-mono font-bold ${isDayToday ? 'text-accent' : 'text-text-normal'}`}>
                        {h.dateStr.slice(5)}
                      </span>
                      <span className={`text-[8px] px-1 py-0.2 rounded font-semibold border ${h.statusBadge.color}`}>
                        {h.statusBadge.label}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-text-normal">
                        {h.ml} мл
                        <span className="text-[9px] text-text-muted font-normal ml-1">
                          ({h.glasses} ст.)
                        </span>
                      </div>

                      <div className="w-full h-1 bg-bg-primary rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            h.glasses >= 5 ? 'bg-cyan-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${h.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main split: Add Meal form + Meals Log List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* Left: Add Meal form */}
        <form
          onSubmit={handleAddMeal}
          className="lg:col-span-5 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm space-y-3"
        >
          <div>
            <h4 className="text-xs font-semibold text-text-normal pb-2 border-b border-border-subtle flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>Добавить прием пищи</span>
            </h4>

            <div className="space-y-3 pt-3">
              {/* Meal Type radio buttons */}
              <div>
                <label className="text-[11px] text-text-muted block mb-1.5">
                  Прием пищи:
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((t) => {
                    const cfg = mealTypeConfig[t];
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setMealType(t)}
                        className={`py-1.5 px-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                          mealType === t
                            ? `${cfg.color} border-current shadow-sm`
                            : 'border-border-subtle bg-bg-secondary text-text-muted hover:text-text-normal'
                        }`}
                      >
                        {cfg.icon}
                        <span>{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-[11px] text-text-muted block mb-1">
                  Блюдо / Описание:
                </label>
                <input
                  type="text"
                  placeholder="Например: Овсяная каша с ягодами и медом"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>

              {/* Calories & Macros */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] text-text-muted block mb-0.5">
                    Ккал
                  </label>
                  <input
                    type="number"
                    placeholder="350"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-text-muted block mb-0.5">
                    Белки (г)
                  </label>
                  <input
                    type="number"
                    placeholder="15"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-text-muted block mb-0.5">
                    Углеводы (г)
                  </label>
                  <input
                    type="number"
                    placeholder="45"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-text-muted block mb-0.5">
                    Жиры (г)
                  </label>
                  <input
                    type="number"
                    placeholder="10"
                    value={fats}
                    onChange={(e) => setFats(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!description.trim()}
            className="w-full py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition disabled:opacity-40 shadow-sm mt-3"
          >
            Сохранить прием пищи
          </button>
        </form>

        {/* Right: Meals List */}
        <div className="lg:col-span-7 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm min-h-0">
          <div className="flex-1 overflow-y-auto pr-1 space-y-2">
            <h4 className="text-xs font-semibold text-text-normal pb-2 border-b border-border-subtle">
              Приемы пищи за {date}
            </h4>

            {dayMeals.length === 0 ? (
              <div className="py-12 text-center text-xs text-text-muted flex flex-col items-center justify-center gap-2">
                <Utensils className="w-8 h-8 text-text-faint" />
                <span>Записей о приеме пищи за этот день еще нет.</span>
              </div>
            ) : (
              dayMeals.map((meal) => {
                const cfg = mealTypeConfig[meal.mealType];
                return (
                  <div
                    key={meal.id}
                    className="p-3 rounded-xl bg-bg-secondary border border-border-subtle flex items-center justify-between gap-2 hover:border-border-normal transition group"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md font-medium border flex items-center gap-1 ${cfg.color}`}
                        >
                          {cfg.icon}
                          {cfg.label}
                        </span>
                        <span className="text-xs font-semibold text-text-normal truncate">
                          {meal.description}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-text-muted">
                        {meal.calories !== undefined && (
                          <span className="font-semibold text-text-normal">
                            {meal.calories} ккал
                          </span>
                        )}
                        {meal.protein !== undefined && <span>Б: {meal.protein}г</span>}
                        {meal.fats !== undefined && <span>Ж: {meal.fats}г</span>}
                        {meal.carbs !== undefined && <span>У: {meal.carbs}г</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteMeal(meal.id)}
                      className="p-1 rounded-md text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                      title="Удалить прием пищи"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
