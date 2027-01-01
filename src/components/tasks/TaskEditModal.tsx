import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Trash2,
  Clock,
  FileText,
  Tag,
  AlignLeft,
  Sparkles,
  Repeat,
  Heart,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import {
  useTaskStore,
  type Task,
  type TaskPriority,
  type TaskItemType,
  type TaskRecurrence,
} from '../../store/useTaskStore';
import { useTrackerStore } from '../../store/useTrackerStore';
import { useNotesStore } from '../../store/useNotesStore';
import { PriorityBadge } from './PriorityBadge';

interface TaskEditModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenNote?: (noteId: string) => void;
}

export const TaskEditModal: React.FC<TaskEditModalProps> = ({
  task,
  isOpen,
  onClose,
  onOpenNote,
}) => {
  const { user } = useAuthStore();
  const { updateTask, deleteTask, customPriorities } = useTaskStore();
  const { notes } = useNotesStore();
  const habits = useTrackerStore((s) => s.habits);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemType, setItemType] = useState<TaskItemType>('task');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [linkedHabitId, setLinkedHabitId] = useState<string>('');
  const [noteId, setNoteId] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  // Safeguard against closing when mouse is released outside modal during text selection
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setItemType(task.item_type || 'task');
      setPriority(task.priority || 'medium');
      setStartDate(task.start_date || (task.due_date && task.item_type === 'event' ? task.due_date : ''));
      setEndDate(task.end_date || task.due_date || '');
      setRecurrence(task.recurrence || 'none');
      setLinkedHabitId(task.linked_habit_id || '');
      setNoteId(task.note_id || '');
      setTags(task.tags || []);
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const handleNoteSelect = (selectedId: string) => {
    setNoteId(selectedId);
    if (!selectedId) return;

    const matchedNote = notes.find((n) => n.id === selectedId);
    if (!matchedNote) return;

    // Pull note tags
    if (matchedNote.tags && matchedNote.tags.length > 0) {
      setTags((prev) => Array.from(new Set([...prev, ...matchedNote.tags])));
    }

    // Pull note properties (Obsidian-style frontmatter / properties)
    const props = matchedNote.properties || {};
    if (props.start && !startDate) {
      setStartDate(props.start);
    }
    const endVal = props.deadline || props.due || props.end;
    if (endVal && !endDate) {
      setEndDate(endVal);
    }

    const priorityVal = (props.priority || props.tier || '').toLowerCase();
    if (priorityVal) {
      if (['0', 'tier 0', 'tier0', 'epic', 'legendary', 'легендарный'].includes(priorityVal)) {
        setPriority('epic');
      } else if (['critical', 'критический', '1', 'tier 1'].includes(priorityVal)) {
        setPriority('critical');
      } else if (['high', 'высокий', '2', 'tier 2'].includes(priorityVal)) {
        setPriority('high');
      } else if (['medium', 'средний', '3', 'tier 3'].includes(priorityVal)) {
        setPriority('medium');
      } else if (['low', 'низкий', '4', 'tier 4'].includes(priorityVal)) {
        setPriority('low');
      }
    }

    if (props.recurrence) {
      const rec = props.recurrence.toLowerCase();
      if (['daily', 'ежедневно'].includes(rec)) setRecurrence('daily');
      else if (['weekdays', 'по будням'].includes(rec)) setRecurrence('weekdays');
      else if (['weekly', 'еженедельно'].includes(rec)) setRecurrence('weekly');
    }

    if (props.habit || props.linked_habit) {
      const matchedHabit = habits.find(
        (h) =>
          h.id === props.habit ||
          h.title.toLowerCase().includes((props.habit || props.linked_habit || '').toLowerCase())
      );
      if (matchedHabit) setLinkedHabitId(matchedHabit.id);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedNote = notes.find((n) => n.id === noteId);
    const resolvedDueDate = endDate || startDate || null;

    await updateTask(
      task.id,
      {
        title: title.trim(),
        description: description.trim(),
        item_type: itemType,
        priority,
        start_date: startDate || null,
        end_date: endDate || null,
        due_date: resolvedDueDate,
        recurrence,
        linked_habit_id: linkedHabitId || null,
        note_id: noteId || null,
        note_title: matchedNote ? matchedNote.title : null,
        tags,
      },
      user?.id
    );

    onClose();
  };

  const handleDelete = async () => {
    if (window.confirm('Вы уверены, что хотите удалить эту запись?')) {
      await deleteTask(task.id, user?.id);
      onClose();
    }
  };

  const handleAddTag = () => {
    const clean = newTagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDownTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-4 max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-base">{itemType === 'event' ? '🗓️' : '✅'}</span>
            <h3 className="text-sm font-semibold text-text-normal">
              {itemType === 'event' ? 'Редактирование события' : 'Редактирование задачи'}
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDelete}
              className="p-1.5 rounded-lg text-text-faint hover:text-red-400 hover:bg-red-500/10 transition"
              title="Удалить"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* Type Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted w-24 shrink-0">Тип записи:</span>
            <div className="flex items-center gap-1 p-0.5 bg-bg-primary rounded-xl border border-border-subtle">
              <button
                type="button"
                onClick={() => setItemType('task')}
                className={`px-3 py-1 text-xs rounded-lg font-medium transition ${
                  itemType === 'task'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Задача
              </button>
              <button
                type="button"
                onClick={() => setItemType('event')}
                className={`px-3 py-1 text-xs rounded-lg font-medium transition flex items-center gap-1 ${
                  itemType === 'event'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <span>🗓️ Событие</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-muted">Название:</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent font-medium"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
              <AlignLeft className="w-3.5 h-3.5 text-accent" /> Описание / Содержимое:
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Дополнительные детали или фрагмент заметки..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent resize-none"
            />
          </div>

          {/* Time Span: Start Time to End Time (Schedule) */}
          <div className="space-y-2 p-3 rounded-xl bg-bg-primary/50 border border-border-subtle">
            <div className="flex items-center justify-between text-xs font-medium text-text-muted">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-accent" /> Срок действия / Расписание:
              </span>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-[10px] text-text-faint hover:text-red-400"
                >
                  Очистить время
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-text-faint block mb-0.5">С (начало):</label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-[11px] text-text-faint block mb-0.5">По (дедлайн / конец):</label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          {/* Recurrence & Habits Linking Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Recurrence */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 text-accent" /> Регулярность:
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
              >
                <option value="none">Однократно</option>
                <option value="daily">Ежедневно (расписание)</option>
                <option value="weekdays">По будням (Пн-Пт)</option>
                <option value="weekly">Еженедельно</option>
              </select>
            </div>

            {/* Linked Habit */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-400" /> Связь с привычкой:
              </label>
              <select
                value={linkedHabitId}
                onChange={(e) => setLinkedHabitId(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
              >
                <option value="">Без привязки к привычке</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.title} {h.category ? `(${h.category})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Priority selection (matches Screen 2 vibrant Tier 0 cyan) */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-muted flex items-center justify-between">
              <span>Приоритет / Сложность:</span>
              <PriorityBadge priority={priority} size="sm" />
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {customPriorities.map((p) => {
                const isSelected = priority === p.id;
                const isEpic = p.id === 'epic' || p.isGradient;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`text-xs px-2.5 py-1 rounded-lg transition font-medium border flex items-center gap-1 ${
                      isSelected
                        ? isEpic
                          ? 'border-sky-400 shadow-md ring-1 ring-sky-400'
                          : 'border-accent shadow-sm ring-1 ring-accent'
                        : 'border-border-subtle bg-bg-primary text-text-muted hover:text-text-normal'
                    }`}
                    style={
                      isSelected
                        ? isEpic
                          ? {
                              background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                              borderColor: '#38bdf8',
                              color: '#ffffff',
                              boxShadow: '0 1px 4px rgba(14, 165, 233, 0.4)',
                            }
                          : {
                              backgroundColor: `color-mix(in srgb, ${p.color || 'var(--accent-color)'} 25%, transparent)`,
                              borderColor: p.color || 'var(--accent-color)',
                              color: p.color || 'var(--accent-color)',
                            }
                        : undefined
                    }
                  >
                    {isEpic && <Sparkles className="w-3 h-3 text-white shrink-0" />}
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Linked Note with Auto-Property Extraction */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-accent" /> Связанная заметка:
              </label>
              {noteId && onOpenNote && (
                <button
                  type="button"
                  onClick={() => onOpenNote(noteId)}
                  className="text-[11px] text-accent hover:underline flex items-center gap-0.5"
                >
                  Открыть в редакторе
                </button>
              )}
            </div>

            <select
              value={noteId}
              onChange={(e) => handleNoteSelect(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
            >
              <option value="">Без привязки к заметке</option>
              {notes.map((note) => (
                <option key={note.id} value={note.id}>
                  {note.title || 'Безымянная заметка'}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-accent" /> Теги:
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-accent/15 text-accent border border-accent/25"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-red-400 transition"
                  >
                    ×
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="Добавить тег..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={handleKeyDownTag}
                  className="px-2 py-0.5 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent w-28"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2 py-0.5 text-xs rounded-lg bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-normal"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-border-subtle hover:bg-bg-primary text-text-muted hover:text-text-normal text-xs font-medium transition"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Сохранить</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
