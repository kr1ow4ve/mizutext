import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Trash2,
  Clock,
  FileText,
  Tag,
  AlignLeft,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore, type Task, type TaskPriority, type TaskItemType } from '../../store/useTaskStore';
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

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemType, setItemType] = useState<TaskItemType>('task');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [noteId, setNoteId] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setItemType(task.item_type || 'task');
      setPriority(task.priority || 'medium');
      setDueDate(task.due_date || '');
      setNoteId(task.note_id || '');
      setTags(task.tags || []);
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedNote = notes.find((n) => n.id === noteId);

    await updateTask(
      task.id,
      {
        title: title.trim(),
        description: description.trim(),
        item_type: itemType,
        priority,
        due_date: dueDate || null,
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
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-4 max-h-[90vh] overflow-hidden"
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
            <span className="text-xs text-text-muted w-20 shrink-0">Тип записи:</span>
            <div className="flex items-center gap-1 p-0.5 bg-bg-primary rounded-xl border border-border-subtle">
              <button
                type="button"
                onClick={() => setItemType('task')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition ${
                  itemType === 'task'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <span>Задача</span>
              </button>
              <button
                type="button"
                onClick={() => setItemType('event')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition ${
                  itemType === 'event'
                    ? 'bg-accent text-white shadow-sm'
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
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Дополнительные детали или фрагмент заметки..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent resize-none"
            />
          </div>

          {/* Due date & time */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-accent" /> Срок выполнения / Время:
            </label>
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
              />
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="px-2 py-1 text-[11px] rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-primary transition"
                >
                  Очистить
                </button>
              )}
            </div>
          </div>

          {/* Priority selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-muted flex items-center justify-between">
              <span>Приоритет / Сложность:</span>
              <PriorityBadge priority={priority} size="sm" />
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {customPriorities.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`text-xs px-2.5 py-1 rounded-lg transition font-medium border ${
                    priority === p.id
                      ? 'border-accent shadow-sm ring-1 ring-accent'
                      : 'border-border-subtle bg-bg-primary text-text-muted hover:text-text-normal'
                  }`}
                  style={
                    priority === p.id && !p.isGradient
                      ? {
                          backgroundColor: `color-mix(in srgb, ${p.color || 'var(--accent-color)'} 25%, transparent)`,
                          color: p.color || 'var(--accent-color)',
                        }
                      : p.isGradient && priority === p.id
                      ? {
                          background: 'var(--accent-gradient)',
                          borderColor: 'var(--accent-color)',
                          color: '#ffffff',
                          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.25)',
                        }
                      : undefined
                  }
                >
                  {p.isGradient && <Sparkles className="w-3 h-3 inline mr-1 text-white" />}
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Linked Note */}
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
              onChange={(e) => setNoteId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
            >
              <option value="">Без привязки к заметке</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title || 'Безымянная заметка'}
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
