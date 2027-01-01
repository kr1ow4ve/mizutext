import React, { useState, useMemo } from 'react';
import {
  Moon,
  Sun,
  Clock,
  Star,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  useTrackerStore,
  type SleepQuality,
  calculateSleepDuration,
} from '../../store/useTrackerStore';

export const SleepView: React.FC = () => {
  const { sleepLogs, logSleep, deleteSleepLog, getSleepStats } = useTrackerStore();

  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [sleepTime, setSleepTime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:30');
  const [quality, setQuality] = useState<SleepQuality>(4);
  const [notes, setNotes] = useState('');

  // 7-day stats
  const stats = useMemo(() => getSleepStats(7), [sleepLogs, getSleepStats]);

  const currentDuration = useMemo(
    () => calculateSleepDuration(sleepTime, wakeTime),
    [sleepTime, wakeTime]
  );

  const formatMinutes = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}ч ${m}м`;
  };

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();

    logSleep({
      date,
      sleepTime,
      wakeTime,
      quality,
      notes: notes.trim() || undefined,
    });

    setNotes('');
  };

  // 7-day chart data
  const chartDays = useMemo(() => {
    const list: { dateStr: string; label: string; duration: number; quality: number }[] = [];
    const daysRu = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const log = sleepLogs.find((l) => l.date === dateStr);

      list.push({
        dateStr,
        label: daysRu[d.getDay()],
        duration: log ? log.durationMinutes : 0,
        quality: log ? log.quality : 0,
      });
    }
    return list;
  }, [sleepLogs]);

  const maxDurationInChart = Math.max(
    ...chartDays.map((d) => d.duration),
    600 // at least 10 hours max scale
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Средняя длительность</div>
            <div className="text-base font-bold text-text-normal">
              {stats.averageDurationMinutes > 0
                ? formatMinutes(stats.averageDurationMinutes)
                : 'Нет данных'}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Среднее качество сна</div>
            <div className="text-base font-bold text-text-normal">
              {stats.averageQuality > 0 ? `${stats.averageQuality} / 5` : 'Нет данных'}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-bg-primary border border-border-subtle shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Записей за 7 дней</div>
            <div className="text-base font-bold text-text-normal">
              {stats.totalLogs} из 7 дней
            </div>
          </div>
        </div>
      </div>

      {/* Main split: 7-day chart + Log form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* Left: 7-day sleep chart */}
        <div className="lg:col-span-7 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h4 className="text-xs font-semibold text-text-normal flex items-center gap-2">
                <span>График сна за последние 7 дней</span>
              </h4>
              <span className="text-[11px] text-text-muted">Цель: 8 часов</span>
            </div>

            {/* Visual Bar Chart */}
            <div className="pt-6 pb-2 h-44 flex items-end justify-between gap-2 px-2">
              {chartDays.map((item) => {
                const heightPct =
                  item.duration > 0
                    ? Math.min(100, Math.round((item.duration / maxDurationInChart) * 100))
                    : 4;

                const isTargetReached = item.duration >= 480; // 8 hours

                return (
                  <div
                    key={item.dateStr}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                  >
                    {/* Duration tooltip on hover */}
                    <div className="text-[9px] font-mono text-text-muted opacity-0 group-hover:opacity-100 transition">
                      {item.duration > 0 ? formatMinutes(item.duration) : '—'}
                    </div>

                    {/* Bar */}
                    <div className="w-full max-w-[36px] bg-bg-secondary rounded-xl overflow-hidden flex flex-col justify-end p-0.5 h-full">
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          item.duration === 0
                            ? 'bg-transparent'
                            : isTargetReached
                            ? 'bg-accent shadow-sm'
                            : 'bg-indigo-400/80'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>

                    {/* Day label */}
                    <div className="text-center">
                      <span className="text-[10px] font-semibold text-text-muted block uppercase">
                        {item.label}
                      </span>
                      {item.quality > 0 && (
                        <div className="flex items-center justify-center text-[9px] text-amber-400">
                          ★{item.quality}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle text-[11px] text-text-muted flex items-center justify-between">
            <span>Рекомендуемый сон для взрослого человека: 7-9 часов</span>
            <span className="text-accent font-medium">Здоровый режим</span>
          </div>
        </div>

        {/* Right: Quick log sleep form */}
        <form
          onSubmit={handleSaveSleep}
          className="lg:col-span-5 bg-bg-primary rounded-2xl border border-border-subtle p-4 flex flex-col justify-between shadow-sm space-y-3"
        >
          <div>
            <h4 className="text-xs font-semibold text-text-normal pb-2 border-b border-border-subtle flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>Зафиксировать сон</span>
            </h4>

            <div className="space-y-3 pt-3">
              {/* Date */}
              <div>
                <label className="text-[11px] text-text-muted block mb-1">Дата</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>

              {/* Bedtime & Wake time */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-text-muted flex items-center gap-1 mb-1">
                    <Moon className="w-3 h-3 text-indigo-400" /> Заснул:
                  </label>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-text-muted flex items-center gap-1 mb-1">
                    <Sun className="w-3 h-3 text-amber-400" /> Проснулся:
                  </label>
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Calculated duration preview */}
              <div className="p-2.5 rounded-xl bg-bg-secondary border border-border-subtle flex items-center justify-between text-xs">
                <span className="text-text-muted flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-accent" />
                  <span>Длительность:</span>
                </span>
                <span className="font-bold text-text-normal">
                  {formatMinutes(currentDuration)}
                </span>
              </div>

              {/* Quality rating (1-5 stars) */}
              <div>
                <label className="text-[11px] text-text-muted block mb-1">
                  Качество сна
                </label>
                <div className="flex items-center gap-2">
                  {([1, 2, 3, 4, 5] as SleepQuality[]).map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setQuality(star)}
                      className="p-1.5 rounded-lg hover:bg-bg-secondary transition"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= quality
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-text-faint'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-medium text-text-normal ml-2">
                    {quality === 5
                      ? 'Отлично'
                      : quality === 4
                      ? 'Хорошо'
                      : quality === 3
                      ? 'Нормально'
                      : quality === 2
                      ? 'Плохо'
                      : 'Ужасно'}
                  </span>
                </div>
              </div>

              {/* Notes */}
              <div>
                <input
                  type="text"
                  placeholder="Заметка о самочувствии (необязательно)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm"
          >
            Сохранить запись сна
          </button>
        </form>
      </div>

      {/* Sleep history table */}
      <div className="bg-bg-primary rounded-2xl border border-border-subtle p-3.5 max-h-48 overflow-y-auto shrink-0 shadow-sm">
        <h5 className="text-xs font-semibold text-text-muted mb-2">История сна</h5>
        {sleepLogs.length === 0 ? (
          <div className="text-center py-4 text-xs text-text-muted">
            Пока нет записанных данных о сне.
          </div>
        ) : (
          <div className="space-y-1.5">
            {sleepLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-2 rounded-xl bg-bg-secondary border border-border-subtle text-xs hover:border-border-normal transition group"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-text-muted">
                    {log.date}
                  </span>
                  <span className="font-medium text-text-normal">
                    {log.sleepTime} — {log.wakeTime} ({formatMinutes(log.durationMinutes)})
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-400 text-[10px]">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span>{log.quality}</span>
                  </div>
                  {log.notes && (
                    <span className="text-[11px] text-text-muted italic truncate max-w-[200px]">
                      "{log.notes}"
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => deleteSleepLog(log.id)}
                  className="p-1 rounded-md text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                  title="Удалить запись"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
