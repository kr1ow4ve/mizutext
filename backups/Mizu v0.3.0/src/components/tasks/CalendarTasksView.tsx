import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  List,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  Check,
  FileText,
  Search,
  Sliders,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore, type Task, type TaskPriority } from '../../store/useTaskStore';
import { useNotesStore } from '../../store/useNotesStore';
import { PriorityBadge } from './PriorityBadge';
import { PrioritySettingsModal } from './PrioritySettingsModal';

interface CalendarTasksViewProps {
  onOpenNote?: (noteId: string) => void;
}

export const CalendarTasksView: React.FC<CalendarTasksViewProps> = ({ onOpenNote }) => {
  const { user } = useAuthStore();
  const {
    tasks,
    filter,
    priorityFilter,
    searchQuery,
    customPriorities,
    setFilter,
    setPriorityFilter,
    setSearchQuery,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
  } = useTaskStore();

  const { notes } = useNotesStore();

  const [viewMode, setViewMode] = useState<'agenda' | 'month'>('agenda');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(null);

  // Quick task form state
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDateTime, setDueDateTime] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string>('');
  const [isPriorityModalOpen, setIsPriorityModalOpen] = useState(false);
  const [showNotePickerModal, setShowNotePickerModal] = useState(false);

  // Month navigation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0

  const monthNames = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedDayStr(null);
  };

  // Group tasks by date string (YYYY-MM-DD)
  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach((t) => {
      if (t.due_date) {
        const dStr = t.due_date.slice(0, 10);
        const list = map.get(dStr) || [];
        list.push(t);
        map.set(dStr, list);
      }
    });
    return map;
  }, [tasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedNote = notes.find((n) => n.id === selectedNoteId);

    await addTask(
      {
        title: title.trim(),
        priority,
        dueDate: dueDateTime || selectedDayStr || null,
        noteId: selectedNoteId || null,
        noteTitle: matchedNote ? matchedNote.title : null,
      },
      user?.id
    );

    setTitle('');
    setDueDateTime('');
    setSelectedNoteId('');
  };

  const handleCreateFromNote = async (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    await addTask(
      {
        title: `Изучить: ${note.title || 'Безымянная заметка'}`,
        priority: 'high',
        dueDate: new Date().toISOString().slice(0, 16),
        noteId: note.id,
        noteTitle: note.title || 'Безымянная заметка',
      },
      user?.id
    );

    setShowNotePickerModal(false);
  };

  // Filtered tasks for agenda view
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active' && t.is_completed) return false;
      if (filter === 'completed' && !t.is_completed) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (selectedDayStr && t.due_date && !t.due_date.startsWith(selectedDayStr)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = t.title.toLowerCase().includes(q);
        const inNote = t.note_title?.toLowerCase().includes(q);
        return inTitle || inNote;
      }
      return true;
    });
  }, [tasks, filter, priorityFilter, selectedDayStr, searchQuery]);

  const activeCount = tasks.filter((t) => !t.is_completed).length;
  const completedCount = tasks.filter((t) => t.is_completed).length;

  const formatTaskTime = (dueDateStr?: string | null) => {
    if (!dueDateStr) return null;
    if (dueDateStr.includes('T')) {
      const parts = dueDateStr.split('T');
      if (parts[1]) {
        return parts[1].slice(0, 5); // HH:mm
      }
    }
    return null;
  };

  const formatTaskDate = (dueDateStr?: string | null) => {
    if (!dueDateStr) return null;
    try {
      const d = new Date(dueDateStr);
      return d.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return dueDateStr.slice(0, 10);
    }
  };

  const isOverdue = (dueDateStr?: string | null, isCompleted?: boolean) => {
    if (!dueDateStr || isCompleted) return false;
    const now = new Date();
    const target = new Date(dueDateStr);
    return target.getTime() < now.getTime();
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top action row: Mode toggle, filters, priority editor */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 p-1 bg-bg-primary rounded-xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'agenda'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Список & Сроки</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'month'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Календарь</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowNotePickerModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition"
            title="Создать задачу с привязкой к существующей заметке"
          >
            <FileText className="w-3.5 h-3.5 text-accent" />
            <span className="hidden sm:inline">Задача из заметки</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPriorityModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-normal text-xs font-medium transition"
            title="Настроить уровни и прозрачности приоритетов"
          >
            <Sliders className="w-3.5 h-3.5 text-accent" />
            <span className="hidden sm:inline">Приоритеты</span>
          </button>
        </div>
      </div>

      {/* Quick Add Task Form */}
      <form
        onSubmit={handleCreateTask}
        className="p-3 rounded-2xl bg-bg-primary border border-border-subtle space-y-2.5 shrink-0 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Что нужно сделать? (нажмите Enter для сохранения)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 px-3 py-2 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-40 shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить</span>
          </button>
        </div>

        {/* Task properties row */}
        <div className="flex items-center justify-between text-xs pt-0.5 flex-wrap gap-2">
          {/* Priority selector */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-text-muted">Приоритет:</span>
            {customPriorities.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPriority(p.id)}
                className={`text-[10px] px-2 py-0.5 rounded-md transition font-medium border ${
                  priority === p.id
                    ? 'border-accent shadow-sm'
                    : 'border-transparent bg-bg-secondary text-text-muted hover:text-text-normal'
                }`}
                style={
                  priority === p.id
                    ? {
                        backgroundColor: `color-mix(in srgb, var(--accent-color) ${Math.round(
                          p.opacity * 25
                        )}%, transparent)`,
                        borderColor: `color-mix(in srgb, var(--accent-color) ${Math.round(
                          p.opacity * 60
                        )}%, transparent)`,
                        color: `var(--accent-color)`,
                      }
                    : undefined
                }
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Date & Note attachment picker */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Due date with exact time */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-text-muted flex items-center gap-1">
                <Clock className="w-3 h-3 text-accent" /> Срок:
              </span>
              <input
                type="datetime-local"
                value={dueDateTime}
                onChange={(e) => setDueDateTime(e.target.value)}
                className="text-[11px] px-2 py-1 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
              />
            </div>

            {/* Note attachment selector */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-text-muted flex items-center gap-1">
                <FileText className="w-3 h-3 text-accent" /> Заметка:
              </span>
              <select
                value={selectedNoteId}
                onChange={(e) => setSelectedNoteId(e.target.value)}
                className="text-[11px] max-w-[150px] px-2 py-1 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent truncate"
              >
                <option value="">Без привязки</option>
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title || 'Безымянная'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </form>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-3 overflow-hidden shadow-sm">
          {/* Calendar Header */}
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-text-normal">
                {monthNames[month]} {year}
              </h4>
              {selectedDayStr && (
                <button
                  onClick={() => setSelectedDayStr(null)}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-accent/15 text-accent hover:bg-accent/25 transition"
                >
                  Сбросить день ({selectedDayStr})
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToday}
                className="px-2.5 py-1 rounded-lg text-xs font-medium text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
              >
                Сегодня
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-muted pb-1 border-b border-border-subtle shrink-0">
            <span>Пн</span>
            <span>Вт</span>
            <span>Ср</span>
            <span>Чт</span>
            <span>Пт</span>
            <span>Сб</span>
            <span>Вс</span>
          </div>

          {/* Calendar Day Grid */}
          <div className="flex-1 grid grid-cols-7 gap-1.5 overflow-y-auto">
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="rounded-xl border border-border-subtle/30 bg-bg-secondary/20 min-h-[64px]"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const dayTasks = tasksByDate.get(dateKey) || [];
              const isToday =
                new Date().toISOString().slice(0, 10) === dateKey;
              const isSelected = selectedDayStr === dateKey;

              return (
                <div
                  key={dateKey}
                  onClick={() => setSelectedDayStr(isSelected ? null : dateKey)}
                  className={`rounded-xl border p-1.5 flex flex-col min-h-[68px] transition cursor-pointer select-none ${
                    isSelected
                      ? 'border-accent bg-accent/10'
                      : isToday
                      ? 'border-accent/40 bg-bg-secondary'
                      : 'border-border-subtle bg-bg-secondary/50 hover:bg-bg-secondary hover:border-border-normal'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span
                      className={`w-5 h-5 flex items-center justify-center rounded-full font-medium ${
                        isToday
                          ? 'bg-accent text-white font-bold'
                          : 'text-text-normal'
                      }`}
                    >
                      {day}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-accent/20 text-accent font-semibold">
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  {/* Task preview pills */}
                  <div className="space-y-1 overflow-y-auto max-h-[50px] pr-0.5">
                    {dayTasks.slice(0, 2).map((t) => {
                      const timeStr = formatTaskTime(t.due_date);
                      return (
                        <div
                          key={t.id}
                          className={`text-[9px] px-1 py-0.5 rounded truncate flex items-center gap-1 ${
                            t.is_completed
                              ? 'line-through opacity-50 bg-bg-elevated text-text-muted'
                              : 'bg-bg-elevated text-text-normal font-medium'
                          }`}
                        >
                          {timeStr && (
                            <span className="text-[8px] text-accent font-mono">
                              {timeStr}
                            </span>
                          )}
                          <span className="truncate">{t.title}</span>
                        </div>
                      );
                    })}
                    {dayTasks.length > 2 && (
                      <span className="text-[8px] text-text-muted block text-center">
                        +{dayTasks.length - 2} еще
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agenda & Tasks List View */}
      {(viewMode === 'agenda' || selectedDayStr) && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-3 overflow-hidden shadow-sm">
          {/* Filters and search row */}
          <div className="flex items-center justify-between gap-2 shrink-0 text-xs flex-wrap">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-text-faint" />
              <input
                type="text"
                placeholder="Поиск по задачам и заметкам..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
              />
            </div>

            {/* Priority filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              className="px-2.5 py-1 rounded-xl text-[11px] bg-bg-secondary border border-border-subtle text-text-muted focus:text-text-normal outline-none transition"
            >
              <option value="all">Все приоритеты</option>
              {customPriorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            {/* Status tabs */}
            <div className="flex items-center gap-1 p-0.5 bg-bg-secondary rounded-xl border border-border-subtle">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  filter === 'all'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Все ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('active')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  filter === 'active'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                В работе ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('completed')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition ${
                  filter === 'completed'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Сделано ({completedCount})
              </button>
            </div>
          </div>

          {/* List of Tasks */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-[140px]">
            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-text-muted flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-bg-secondary flex items-center justify-center text-text-faint">
                  <Check className="w-5 h-5" />
                </div>
                <span>
                  {tasks.length === 0
                    ? 'Список задач пока пуст. Добавьте первую задачу сверху!'
                    : 'Нет задач по заданным критериям фильтрации.'}
                </span>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const overdue = isOverdue(task.due_date, task.is_completed);
                const timeStr = formatTaskTime(task.due_date);
                const dateStr = formatTaskDate(task.due_date);

                return (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all group ${
                      task.is_completed
                        ? 'bg-bg-secondary/40 border-border-subtle/40 opacity-60'
                        : overdue
                        ? 'bg-bg-secondary border-red-500/30 hover:border-red-500/60'
                        : 'bg-bg-secondary border-border-subtle hover:border-accent/40 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id, user?.id)}
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center transition shrink-0 ${
                          task.is_completed
                            ? 'bg-accent border-accent text-white shadow-sm'
                            : 'border-border-subtle hover:border-accent bg-bg-primary'
                        }`}
                      >
                        {task.is_completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <span
                          className={`text-xs block truncate ${
                            task.is_completed
                              ? 'line-through text-text-muted'
                              : 'text-text-normal font-medium'
                          }`}
                        >
                          {task.title}
                        </span>

                        <div className="flex items-center gap-2 flex-wrap text-[10px]">
                          {/* Priority badge with accent opacity */}
                          <PriorityBadge priority={task.priority} size="sm" />

                          {/* Date and time badge */}
                          {task.due_date && (
                            <span
                              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md font-mono ${
                                overdue
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                  : 'bg-bg-primary text-text-muted border border-border-subtle'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              <span>{dateStr}</span>
                              {timeStr && <span className="font-bold">{timeStr}</span>}
                              {overdue && (
                                <AlertCircle className="w-2.5 h-2.5 text-red-400 ml-0.5" />
                              )}
                            </span>
                          )}

                          {/* Linked Note badge */}
                          {task.note_id && (
                            <button
                              type="button"
                              onClick={() => task.note_id && onOpenNote?.(task.note_id)}
                              className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/10 hover:bg-accent/20 border border-accent/20 text-accent transition font-medium"
                              title="Открыть связанную заметку"
                            >
                              <FileText className="w-2.5 h-2.5" />
                              <span className="max-w-[120px] truncate">
                                {task.note_title || 'Заметка'}
                              </span>
                              <ExternalLink className="w-2 h-2 opacity-70" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id, user?.id)}
                        className="p-1.5 rounded-lg text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                        title="Удалить задачу"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {completedCount > 0 && (
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted shrink-0">
              <span>Завершено: {completedCount} из {tasks.length}</span>
              <button
                type="button"
                onClick={() => clearCompleted(user?.id)}
                className="text-xs text-red-400 hover:underline"
              >
                Очистить выполненные
              </button>
            </div>
          )}
        </div>
      )}

      {/* Note Picker Modal for creating task from existing note */}
      {showNotePickerModal && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowNotePickerModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-3 max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                <h4 className="text-sm font-semibold text-text-normal">
                  Создать задачу из заметки
                </h4>
              </div>
              <button
                onClick={() => setShowNotePickerModal(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-normal"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-text-muted">
              Выберите заметку из хранилища. Задача будет автоматически связана с ней:
            </p>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[160px]">
              {notes.length === 0 ? (
                <div className="py-8 text-center text-xs text-text-muted">
                  В хранилище пока нет заметок.
                </div>
              ) : (
                notes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => handleCreateFromNote(note.id)}
                    className="w-full text-left p-2.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle hover:border-accent/40 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-text-normal truncate">
                        {note.title || 'Безымянная заметка'}
                      </div>
                      <div className="text-[10px] text-text-muted truncate mt-0.5">
                        {note.content?.slice(0, 60) || 'Пустая заметка'}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-accent shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Priority Settings Modal */}
      <PrioritySettingsModal
        isOpen={isPriorityModalOpen}
        onClose={() => setIsPriorityModalOpen(false)}
      />
    </div>
  );
};
