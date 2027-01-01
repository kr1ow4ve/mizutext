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
  Pencil,
  FileSpreadsheet,
  Tag,
  Sparkles,
  Columns,
  Sun,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import {
  useTaskStore,
  type Task,
  type TaskPriority,
  type TaskItemType,
} from '../../store/useTaskStore';
import { useNotesStore } from '../../store/useNotesStore';
import { PriorityBadge } from './PriorityBadge';
import { PrioritySettingsModal } from './PrioritySettingsModal';
import { TaskEditModal } from './TaskEditModal';
import { ScheduleImportModal } from './ScheduleImportModal';

interface CalendarTasksViewProps {
  onOpenNote?: (noteId: string) => void;
}

type CalendarViewMode = 'day' | 'week' | 'month' | 'agenda';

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

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(null);

  // Quick task form state
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDateTime, setDueDateTime] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string>('');

  // Modals state
  const [isPriorityModalOpen, setIsPriorityModalOpen] = useState(false);
  const [showNotePickerModal, setShowNotePickerModal] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Calendar dates calculation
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

  // Navigation handlers
  const handlePrev = () => {
    if (viewMode === 'day') {
      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 1);
      setCurrentDate(prev);
    } else if (viewMode === 'week') {
      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 7);
      setCurrentDate(prev);
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'day') {
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 1);
      setCurrentDate(next);
    } else if (viewMode === 'week') {
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 7);
      setCurrentDate(next);
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDayStr(null);
  };

  const handleDateJump = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val) {
      const target = new Date(val);
      if (!isNaN(target.getTime())) {
        setCurrentDate(target);
        setSelectedDayStr(val);
      }
    }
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

  // Current Week Days (Monday to Sunday)
  const currentWeekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const dayOfWeek = (curr.getDay() + 6) % 7; // Monday = 0
    const monday = new Date(curr);
    monday.setDate(curr.getDate() - dayOfWeek);

    const days: { date: Date; dateStr: string; dayName: string; dayNum: number }[] = [];
    const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      days.push({
        date: d,
        dateStr,
        dayName: dayNames[i],
        dayNum: d.getDate(),
      });
    }
    return days;
  }, [currentDate]);

  // Quick create handler
  const handleQuickCreate = async (itemType: TaskItemType = 'task') => {
    if (!title.trim()) return;

    const matchedNote = notes.find((n) => n.id === selectedNoteId);

    await addTask(
      {
        title: title.trim(),
        itemType,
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

  // Create task with extracted note properties
  const handleCreateFromNote = async (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;

    // Extract excerpt (first 150 chars, trimmed)
    const excerpt = note.content
      ? note.content.replace(/[#*`_~>[\]]/g, '').slice(0, 150).trim()
      : '';

    await addTask(
      {
        title: `Изучить: ${note.title || 'Безымянная заметка'}`,
        description: excerpt,
        itemType: 'task',
        priority: 'high',
        dueDate: new Date().toISOString().slice(0, 16),
        noteId: note.id,
        noteTitle: note.title || 'Безымянная заметка',
        tags: Array.isArray(note.tags) ? [...note.tags] : [],
      },
      user?.id
    );

    setShowNotePickerModal(false);
  };

  // Filtered tasks for agenda/list view
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active' && t.is_completed) return false;
      if (filter === 'completed' && !t.is_completed) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (selectedDayStr && t.due_date && !t.due_date.startsWith(selectedDayStr)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = t.title.toLowerCase().includes(q);
        const inDesc = t.description?.toLowerCase().includes(q);
        const inNote = t.note_title?.toLowerCase().includes(q);
        const inTag = t.tags?.some((tag) => tag.toLowerCase().includes(q));
        return inTitle || inDesc || inNote || inTag;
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

  // Helper to check if task card should render with full gradient
  const isCardGradient = (taskPriority: TaskPriority) => {
    const config = customPriorities.find((p) => p.id === taskPriority);
    return Boolean(
      config?.isGradient && (config.gradientScope === 'card' || !config.gradientScope)
    );
  };

  const currentDateIso = currentDate.toISOString().slice(0, 10);

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
      {/* Top action row: Mode toggle, filters, schedule import, priority editor */}
      <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
        {/* View Mode Toggle: День, Неделя, Месяц, Список */}
        <div className="flex items-center gap-1 p-1 bg-bg-primary rounded-xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'day'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>День</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'week'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Неделя</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'month'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Месяц</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === 'agenda'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Список</span>
          </button>
        </div>

        {/* Action buttons: Import schedule, Note task, Priorities */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition"
            title="Импортировать расписание из таблицы Markdown или CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-accent" />
            <span className="hidden sm:inline">Импорт расписания</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotePickerModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition"
            title="Создать задачу с привязкой свойств и фрагмента заметки"
          >
            <FileText className="w-3.5 h-3.5 text-accent" />
            <span className="hidden sm:inline">Из заметки</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPriorityModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-normal text-xs font-medium transition"
            title="Настройка уровней сложности и системных стилей (/grad/)"
          >
            <Sliders className="w-3.5 h-3.5 text-accent" />
            <span className="hidden sm:inline">Приоритеты</span>
          </button>
        </div>
      </div>

      {/* Quick Add Form: Distinct "+ Задача" and "+ Событие" buttons */}
      <div className="p-3 rounded-2xl bg-bg-primary border border-border-subtle space-y-2.5 shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Что нужно сделать или запланировать?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleQuickCreate('task');
              }
            }}
            className="flex-1 px-3 py-2 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
          />

          {/* Distinct + Задача button */}
          <button
            type="button"
            onClick={() => handleQuickCreate('task')}
            disabled={!title.trim()}
            className="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1 disabled:opacity-40 shrink-0 shadow-sm"
            title="Добавить как обычную задачу"
          >
            <Plus className="w-4 h-4" />
            <span>+ Задача</span>
          </button>

          {/* Distinct + Событие button */}
          <button
            type="button"
            onClick={() => handleQuickCreate('event')}
            disabled={!title.trim()}
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium transition flex items-center gap-1 disabled:opacity-40 shrink-0 shadow-sm"
            title="Добавить как событие календаря"
          >
            <span>🗓️</span>
            <span>+ Событие</span>
          </button>
        </div>

        {/* Task properties row */}
        <div className="flex items-center justify-between text-xs pt-0.5 flex-wrap gap-2">
          {/* Priority selector */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-text-muted">Сложность:</span>
            {customPriorities.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPriority(p.id)}
                className={`text-[10px] px-2 py-0.5 rounded-md transition font-medium border ${
                  priority === p.id
                    ? 'border-accent shadow-sm ring-1 ring-accent'
                    : 'border-transparent bg-bg-secondary text-text-muted hover:text-text-normal'
                }`}
                style={
                  priority === p.id && !p.isGradient
                    ? {
                        backgroundColor: `color-mix(in srgb, ${p.color || 'var(--accent-color)'} 25%, transparent)`,
                        borderColor: p.color || 'var(--accent-color)',
                        color: p.color || 'var(--accent-color)',
                      }
                    : priority === p.id && p.isGradient
                    ? {
                        background: 'var(--accent-gradient)',
                        borderColor: 'var(--accent-color)',
                        color: '#ffffff',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
                      }
                    : undefined
                }
              >
                {p.isGradient && <Sparkles className="w-2.5 h-2.5 inline mr-1 text-white" />}
                {p.label}
              </button>
            ))}
          </div>

          {/* Date & Note attachment picker */}
          <div className="flex items-center gap-2 flex-wrap">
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

            <div className="flex items-center gap-1">
              <span className="text-[11px] text-text-muted flex items-center gap-1">
                <FileText className="w-3 h-3 text-accent" /> Заметка:
              </span>
              <select
                value={selectedNoteId}
                onChange={(e) => setSelectedNoteId(e.target.value)}
                className="text-[11px] max-w-[140px] px-2 py-1 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent truncate"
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
      </div>

      {/* Navigation Header for Day / Week / Month */}
      {viewMode !== 'agenda' && (
        <div className="flex items-center justify-between bg-bg-primary rounded-xl border border-border-subtle px-3 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-text-normal">
              {viewMode === 'day'
                ? currentDate.toLocaleDateString('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    weekday: 'short',
                  })
                : viewMode === 'week'
                ? `Неделя: ${currentWeekDays[0].dayNum} ${monthNames[currentWeekDays[0].date.getMonth()]} — ${
                    currentWeekDays[6].dayNum
                  } ${monthNames[currentWeekDays[6].date.getMonth()]} ${year}`
                : `${monthNames[month]} ${year}`}
            </h4>
            {selectedDayStr && (
              <button
                onClick={() => setSelectedDayStr(null)}
                className="text-[10px] px-2 py-0.5 rounded-md bg-accent/15 text-accent hover:bg-accent/25 transition"
              >
                Сброс фильтра дня ({selectedDayStr})
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Direct date picker / search jump */}
            <div className="flex items-center gap-1 mr-1">
              <input
                type="date"
                value={currentDateIso}
                onChange={handleDateJump}
                className="text-[11px] px-2 py-1 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                title="Перейти к выбранной дате"
              />
            </div>

            <button
              type="button"
              onClick={handleToday}
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={handlePrev}
              className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
              title="Назад"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-secondary transition"
              title="Вперед"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 1. Day View (Hourly Time Breakdown) */}
      {viewMode === 'day' && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-3 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-border-subtle shrink-0">
            <span className="font-semibold text-text-normal">
              Почасовой распорядок дня ({currentDateIso})
            </span>
            <span className="text-text-muted text-[11px]">
              Задач/событий: {(tasksByDate.get(currentDateIso) || []).length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {/* Whole day or tasks without exact time */}
            {(() => {
              const dayTasks = tasksByDate.get(currentDateIso) || [];
              const allDayTasks = dayTasks.filter((t) => !t.due_date?.includes('T'));
              if (allDayTasks.length === 0 && dayTasks.length === 0) {
                return (
                  <div className="py-12 text-center text-xs text-text-muted">
                    На этот день нет запланированных задач или событий.
                  </div>
                );
              }
              return (
                <div className="space-y-2">
                  {allDayTasks.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-bg-secondary/60 border border-border-subtle space-y-1.5">
                      <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                        Весь день / Без точного часа
                      </div>
                      <div className="space-y-1.5">
                        {allDayTasks.map((task) => renderTaskCard(task))}
                      </div>
                    </div>
                  )}

                  {/* Hourly slots 07:00 to 22:00 */}
                  {Array.from({ length: 16 }).map((_, idx) => {
                    const hour = idx + 7;
                    const hourStr = String(hour).padStart(2, '0');
                    const hourPrefix = `${currentDateIso}T${hourStr}`;
                    const slotTasks = dayTasks.filter((t) => t.due_date?.startsWith(hourPrefix));

                    return (
                      <div
                        key={hourStr}
                        className={`p-2 rounded-xl border flex items-start gap-3 transition ${
                          slotTasks.length > 0
                            ? 'bg-bg-secondary/70 border-border-normal'
                            : 'bg-bg-secondary/20 border-border-subtle/40 hover:bg-bg-secondary/40'
                        }`}
                      >
                        <div className="w-12 text-[11px] font-mono font-bold text-accent shrink-0 pt-0.5">
                          {hourStr}:00
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          {slotTasks.length === 0 ? (
                            <span className="text-[11px] text-text-faint italic">Свободно</span>
                          ) : (
                            slotTasks.map((task) => renderTaskCard(task))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 2. Week View (7 Day Columns) */}
      {viewMode === 'week' && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-3 overflow-hidden shadow-sm">
          <div className="grid grid-cols-7 gap-2 flex-1 min-h-0 overflow-x-auto">
            {currentWeekDays.map((w) => {
              const dayTasks = tasksByDate.get(w.dateStr) || [];
              const isToday = new Date().toISOString().slice(0, 10) === w.dateStr;

              return (
                <div
                  key={w.dateStr}
                  className={`flex flex-col min-h-0 rounded-xl border p-2 min-w-[130px] transition ${
                    isToday
                      ? 'bg-accent/5 border-accent/40 shadow-sm'
                      : 'bg-bg-secondary/50 border-border-subtle hover:border-border-normal'
                  }`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border-subtle shrink-0">
                    <div>
                      <div className="text-[10px] font-semibold text-text-muted uppercase">
                        {w.dayName}
                      </div>
                      <div
                        className={`text-sm font-bold ${
                          isToday ? 'text-accent' : 'text-text-normal'
                        }`}
                      >
                        {w.dayNum}
                      </div>
                    </div>
                    {dayTasks.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/20 text-accent font-semibold">
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  {/* Tasks List in Column */}
                  <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
                    {dayTasks.length === 0 ? (
                      <span className="text-[10px] text-text-faint italic block text-center py-4">
                        Нет задач
                      </span>
                    ) : (
                      dayTasks.map((t) => {
                        const timeStr = formatTaskTime(t.due_date);
                        const isEvent = t.item_type === 'event';
                        return (
                          <div
                            key={t.id}
                            onClick={() => setEditingTask(t)}
                            className={`p-1.5 rounded-lg border text-xs cursor-pointer transition hover:scale-[1.02] shadow-sm ${
                              t.is_completed
                                ? 'line-through opacity-50 bg-bg-primary border-border-subtle'
                                : isEvent
                                ? 'bg-purple-500/10 border-purple-500/30 text-purple-200'
                                : 'bg-bg-primary border-border-subtle hover:border-accent'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px] mb-1">
                              <span className="font-semibold truncate">
                                {isEvent ? '🗓️' : '•'} {timeStr || 'День'}
                              </span>
                              <PriorityBadge priority={t.priority} size="sm" />
                            </div>
                            <div className="text-[11px] font-medium text-text-normal truncate">
                              {t.title}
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
      )}

      {/* 3. Month View (Redesigned with Volume Indicators & Priority Pills) */}
      {viewMode === 'month' && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-2 overflow-hidden shadow-sm">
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
                className="rounded-xl border border-border-subtle/20 bg-bg-secondary/15 min-h-[72px]"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const dayTasks = tasksByDate.get(dateKey) || [];
              const isToday = new Date().toISOString().slice(0, 10) === dateKey;
              const isSelected = selectedDayStr === dateKey;

              // Priority pills distribution calculation
              const countEpic = dayTasks.filter((t) => t.priority === 'epic').length;
              const countCrit = dayTasks.filter((t) => t.priority === 'critical').length;
              const countHigh = dayTasks.filter((t) => t.priority === 'high').length;
              const countEvents = dayTasks.filter((t) => t.item_type === 'event').length;

              // Volume density indicator (0 = none, 1-2 = low, 3-4 = med, 5+ = high)
              const volumeLevel =
                dayTasks.length === 0 ? 0 : dayTasks.length <= 2 ? 1 : dayTasks.length <= 4 ? 2 : 3;

              return (
                <div
                  key={dateKey}
                  onClick={() => setSelectedDayStr(isSelected ? null : dateKey)}
                  className={`rounded-xl border p-1.5 flex flex-col min-h-[74px] transition cursor-pointer select-none group ${
                    isSelected
                      ? 'border-accent bg-accent/15 ring-1 ring-accent'
                      : isToday
                      ? 'border-accent/50 bg-bg-secondary'
                      : 'border-border-subtle bg-bg-secondary/40 hover:bg-bg-secondary hover:border-border-normal'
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

                    {/* Task count and event count badge */}
                    {dayTasks.length > 0 && (
                      <div className="flex items-center gap-1">
                        {countEvents > 0 && <span className="text-[10px]">🗓️</span>}
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-accent/20 text-accent font-semibold">
                          {dayTasks.length}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Volume indicator bar */}
                  {volumeLevel > 0 && (
                    <div className="w-full h-1 rounded-full bg-bg-elevated overflow-hidden mb-1">
                      <div
                        className={`h-full rounded-full transition-all ${
                          volumeLevel === 3
                            ? 'bg-gradient-to-r from-red-500 to-pink-500 w-full'
                            : volumeLevel === 2
                            ? 'bg-amber-500 w-3/4'
                            : 'bg-accent w-1/3'
                        }`}
                      />
                    </div>
                  )}

                  {/* Priority pills (colored dots showing load type) */}
                  {dayTasks.length > 0 && (
                    <div className="flex items-center gap-1 mb-1">
                      {countEpic > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse"
                          title={`${countEpic} легендарных задач`}
                        />
                      )}
                      {countCrit > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-red-500"
                          title={`${countCrit} критических задач`}
                        />
                      )}
                      {countHigh > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-orange-500"
                          title={`${countHigh} высоких задач`}
                        />
                      )}
                    </div>
                  )}

                  {/* Task preview pills */}
                  <div className="space-y-1 overflow-y-auto max-h-[50px] pr-0.5">
                    {dayTasks.slice(0, 2).map((t) => {
                      const timeStr = formatTaskTime(t.due_date);
                      const isEvent = t.item_type === 'event';
                      return (
                        <div
                          key={t.id}
                          className={`text-[9px] px-1 py-0.5 rounded truncate flex items-center gap-1 ${
                            t.is_completed
                              ? 'line-through opacity-50 bg-bg-elevated text-text-muted'
                              : isEvent
                              ? 'bg-purple-500/20 text-purple-200 font-medium'
                              : 'bg-bg-elevated text-text-normal font-medium'
                          }`}
                        >
                          {isEvent ? (
                            <span className="text-[8px]">🗓️</span>
                          ) : (
                            timeStr && (
                              <span className="text-[8px] text-accent font-mono">
                                {timeStr}
                              </span>
                            )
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

      {/* 4. Agenda & Tasks List View (Always visible below or as main view) */}
      {(viewMode === 'agenda' || selectedDayStr) && (
        <div className="flex-1 flex flex-col min-h-0 bg-bg-primary rounded-2xl border border-border-subtle p-3.5 space-y-3 overflow-hidden shadow-sm">
          {/* Filters and search row */}
          <div className="flex items-center justify-between gap-2 shrink-0 text-xs flex-wrap">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-text-faint" />
              <input
                type="text"
                placeholder="Поиск по задачам, тегам и заметкам..."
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
                    ? 'Список задач пока пуст. Добавьте задачу или событие сверху!'
                    : 'Нет задач по заданным критериям фильтрации.'}
                </span>
              </div>
            ) : (
              filteredTasks.map((task) => renderTaskCard(task))
            )}
          </div>

          {/* Footer */}
          {completedCount > 0 && (
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted shrink-0">
              <span>
                Завершено: {completedCount} из {tasks.length}
              </span>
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
              Выберите заметку. Задача автоматически унаследует заголовок, фрагмент текста и теги:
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
                      {note.tags && note.tags.length > 0 && (
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {note.tags.map((t) => (
                            <span
                              key={t}
                              className="text-[9px] px-1.5 py-0.2 rounded bg-accent/10 text-accent font-mono"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <Plus className="w-4 h-4 text-accent shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      <TaskEditModal
        task={editingTask}
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onOpenNote={onOpenNote}
      />

      {/* Schedule Import Modal */}
      <ScheduleImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />

      {/* Priority Settings Modal */}
      <PrioritySettingsModal
        isOpen={isPriorityModalOpen}
        onClose={() => setIsPriorityModalOpen(false)}
      />
    </div>
  );

  // Helper render function for reusable Task Card
  function renderTaskCard(task: Task) {
    const overdue = isOverdue(task.due_date, task.is_completed);
    const timeStr = formatTaskTime(task.due_date);
    const dateStr = formatTaskDate(task.due_date);
    const isEvent = task.item_type === 'event';
    const cardGradient = isCardGradient(task.priority);

    return (
      <div
        key={task.id}
        className={`flex items-center justify-between p-3 rounded-xl border transition-all group ${
          task.is_completed
            ? 'bg-bg-secondary/40 border-border-subtle/40 opacity-60'
            : cardGradient
            ? 'border-purple-500/50 shadow-md shadow-purple-500/10'
            : overdue
            ? 'bg-bg-secondary border-red-500/30 hover:border-red-500/60'
            : 'bg-bg-secondary border-border-subtle hover:border-accent/40 shadow-sm'
        }`}
        style={
          !task.is_completed && cardGradient
            ? {
                background:
                  'linear-gradient(to right, color-mix(in srgb, var(--bg-secondary) 92%, transparent), color-mix(in srgb, var(--bg-secondary) 86%, transparent)), var(--accent-gradient)',
                borderColor: 'color-mix(in srgb, var(--accent-color) 60%, var(--border-subtle))',
                boxShadow: '0 2px 12px -2px color-mix(in srgb, var(--accent-color) 25%, transparent)',
              }
            : undefined
        }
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
            <div className="flex items-center gap-1.5">
              {isEvent && (
                <span className="text-xs" title="Событие календаря">
                  🗓️
                </span>
              )}
              <span
                className={`text-xs block truncate ${
                  task.is_completed
                    ? 'line-through text-text-muted'
                    : 'text-text-normal font-medium'
                }`}
              >
                {task.title}
              </span>
            </div>

            {/* Description excerpt if present */}
            {task.description && (
              <p className="text-[11px] text-text-muted line-clamp-1 italic">
                {task.description}
              </p>
            )}

            <div className="flex items-center gap-2 flex-wrap text-[10px]">
              {/* Event / Priority badge */}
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
                  {overdue && <AlertCircle className="w-2.5 h-2.5 text-red-400 ml-0.5" />}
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

              {/* Tags */}
              {task.tags && task.tags.length > 0 && (
                <div className="flex items-center gap-1">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-bg-primary border border-border-subtle text-text-muted font-mono text-[9px]"
                    >
                      <Tag className="w-2 h-2 text-accent" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action icons: Edit (Pencil) & Delete */}
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <button
            type="button"
            onClick={() => setEditingTask(task)}
            className="p-1.5 rounded-lg text-text-faint hover:text-accent hover:bg-accent/10 transition opacity-0 group-hover:opacity-100"
            title="Редактировать запись"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteTask(task.id, user?.id)}
            className="p-1.5 rounded-lg text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
            title="Удалить запись"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }
};
