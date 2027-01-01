import React, { useState, useEffect } from 'react';
import {
  X,
  CheckSquare,
  Plus,
  Trash2,
  Calendar,
  Flag,
  Search,
  Check,
  Clock,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore, type TaskPriority } from '../../store/useTaskStore';

interface TasksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TasksModal: React.FC<TasksModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuthStore();
  const {
    tasks,
    filter,
    priorityFilter,
    searchQuery,
    setFilter,
    setPriorityFilter,
    setSearchQuery,
    loadTasks,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
  } = useTaskStore();

  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newDueDate, setNewDueDate] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      loadTasks(user?.id);
    }
  }, [isOpen, user?.id, loadTasks]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    await addTask(
      {
        title: newTitle.trim(),
        priority: newPriority,
        dueDate: newDueDate || null,
      },
      user?.id
    );

    setNewTitle('');
    setNewDueDate('');
  };

  const activeCount = tasks.filter((t) => !t.is_completed).length;
  const completedCount = tasks.filter((t) => t.is_completed).length;

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active' && t.is_completed) return false;
    if (filter === 'completed' && !t.is_completed) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return t.title.toLowerCase().includes(q);
    }
    return true;
  });

  const getPriorityBadge = (p: TaskPriority) => {
    switch (p) {
      case 'high':
        return (
          <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 font-medium border border-red-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            Высокий
          </span>
        );
      case 'medium':
        return (
          <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-medium border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Средний
          </span>
        );
      case 'low':
        return (
          <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Низкий
          </span>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col dropdown-anim overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center text-accent">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-normal">
                Трекер задач
              </h3>
              <p className="text-[11px] text-text-muted">
                {user ? `Синхронизировано с аккаунтом` : 'Локальное хранилище задач'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Тело */}
        <div className="flex-1 flex flex-col min-h-0 space-y-3 pt-3">
          {/* Форма быстрого создания задачи */}
          <form
            onSubmit={handleCreateTask}
            className="p-2.5 rounded-xl bg-bg-primary border border-border-subtle space-y-2 shrink-0"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Добавить новую задачу... (нажмите Enter)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
              />
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1 disabled:opacity-50 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить</span>
              </button>
            </div>

            {/* Настройки задачи: приоритет и срок */}
            <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-text-muted flex items-center gap-1 mr-1">
                  <Flag className="w-3 h-3" /> Приоритет:
                </span>
                {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setNewPriority(p)}
                    className={`text-[10px] px-2 py-0.5 rounded-md transition font-medium ${
                      newPriority === p
                        ? 'bg-accent text-white'
                        : 'bg-bg-elevated text-text-muted hover:text-text-normal'
                    }`}
                  >
                    {p === 'low' && 'Низкий'}
                    {p === 'medium' && 'Средний'}
                    {p === 'high' && 'Высокий'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[11px] text-text-muted flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Срок:
                </span>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="text-[11px] px-1.5 py-0.5 rounded-md bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                />
              </div>
            </div>
          </form>

          {/* Фильтры и поиск по задачам */}
          <div className="flex items-center justify-between gap-2 shrink-0 text-xs flex-wrap">
            {/* Поиск */}
            <div className="relative flex-1 min-w-[140px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-text-faint" />
              <input
                type="text"
                placeholder="Поиск задач..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
              />
            </div>

            {/* Фильтр по приоритету */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              className="px-2 py-1 rounded-lg text-[11px] bg-bg-primary border border-border-subtle text-text-muted focus:text-text-normal outline-none transition"
            >
              <option value="all">Все приоритеты</option>
              <option value="high">Высокий</option>
              <option value="medium">Средний</option>
              <option value="low">Низкий</option>
            </select>

            {/* Кнопки статуса */}
            <div className="flex items-center gap-1 p-0.5 bg-bg-primary rounded-lg border border-border-subtle">
              <button
                onClick={() => setFilter('all')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  filter === 'all' ? 'bg-accent text-white' : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Все ({tasks.length})
              </button>
              <button
                onClick={() => setFilter('active')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  filter === 'active' ? 'bg-accent text-white' : 'text-text-muted hover:text-text-normal'
                }`}
              >
                В работе ({activeCount})
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  filter === 'completed' ? 'bg-accent text-white' : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Сделано ({completedCount})
              </button>
            </div>
          </div>

          {/* Список задач */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-[180px]">
            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-full bg-bg-elevated flex items-center justify-center text-text-faint">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <span>
                  {tasks.length === 0
                    ? 'Список задач пуст. Добавьте свою первую задачу выше!'
                    : 'Нет задач, соответствующих выбранным фильтрам'}
                </span>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl border transition group ${
                    task.is_completed
                      ? 'bg-bg-primary/50 border-border-subtle/50 opacity-60'
                      : 'bg-bg-primary border-border-subtle hover:border-accent/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id, user?.id)}
                      className={`w-4 h-4 rounded-md border flex items-center justify-center transition shrink-0 ${
                        task.is_completed
                          ? 'bg-accent border-accent text-white'
                          : 'border-border-subtle hover:border-accent bg-bg-secondary'
                      }`}
                    >
                      {task.is_completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-xs block truncate ${
                          task.is_completed
                            ? 'line-through text-text-muted'
                            : 'text-text-normal font-medium'
                        }`}
                      >
                        {task.title}
                      </span>

                      <div className="flex items-center gap-2 mt-0.5">
                        {getPriorityBadge(task.priority)}

                        {task.due_date && (
                          <span className="text-[10px] text-text-muted flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(task.due_date).toLocaleDateString('ru-RU')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id, user?.id)}
                      className="p-1 rounded-md text-text-faint hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
                      title="Удалить задачу"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Подвал задач */}
          {completedCount > 0 && (
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted shrink-0">
              <span>Выполнено: {completedCount}</span>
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
      </div>
    </div>
  );
};
