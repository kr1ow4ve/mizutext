import React, { useState } from 'react';
import { X, Plus, RotateCcw, Trash2, Check, Sliders } from 'lucide-react';
import { useTaskStore, DEFAULT_PRIORITIES } from '../../store/useTaskStore';
import { PriorityBadge } from './PriorityBadge';

interface PrioritySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrioritySettingsModal: React.FC<PrioritySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    customPriorities,
    addCustomPriority,
    updateCustomPriority,
    deleteCustomPriority,
    resetCustomPriorities,
  } = useTaskStore();

  const [newLabel, setNewLabel] = useState('');
  const [newOpacity, setNewOpacity] = useState(0.5);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;

    const newId = `custom-${Date.now()}`;
    const level = (customPriorities?.length || 0) + 1;

    addCustomPriority({
      id: newId,
      label: clean,
      opacity: newOpacity,
      level,
    });

    setNewLabel('');
    setNewOpacity(0.5);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-4 max-h-[85vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center text-accent">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-normal">
                Настройка уровней приоритета
              </h3>
              <p className="text-[11px] text-text-muted">
                Прозрачность акцентного цвета темы для каждого уровня
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => resetCustomPriorities()}
              title="Сбросить к стандартным настройкам"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition flex items-center gap-1 text-[11px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Сброс</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Existing priorities list */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[140px]">
          {(customPriorities || DEFAULT_PRIORITIES).map((priority) => (
            <div
              key={priority.id}
              className="p-3 rounded-xl bg-bg-primary border border-border-subtle flex flex-col gap-2 transition hover:border-border-normal"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <input
                    type="text"
                    value={priority.label}
                    onChange={(e) =>
                      updateCustomPriority(priority.id, { label: e.target.value })
                    }
                    className="text-xs font-semibold px-2 py-1 rounded bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent w-36"
                  />
                  <PriorityBadge priority={priority.id} size="md" />
                </div>

                {customPriorities.length > 1 && (
                  <button
                    onClick={() => deleteCustomPriority(priority.id)}
                    className="p-1.5 rounded-lg text-text-faint hover:text-red-400 hover:bg-red-500/10 transition"
                    title="Удалить уровень"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Opacity slider */}
              <div className="flex items-center gap-3 text-xs pt-1">
                <span className="text-[11px] text-text-muted shrink-0 w-24">
                  Акцент: {Math.round(priority.opacity * 100)}%
                </span>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={priority.opacity}
                  onChange={(e) =>
                    updateCustomPriority(priority.id, {
                      opacity: parseFloat(e.target.value),
                    })
                  }
                  className="flex-1 accent-[var(--accent-color)] cursor-pointer h-1.5 rounded-lg bg-bg-elevated"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Add new priority form */}
        <form
          onSubmit={handleCreate}
          className="p-3 rounded-xl bg-bg-primary/80 border border-border-subtle space-y-2.5 shrink-0"
        >
          <div className="text-[11px] font-medium text-text-muted">
            Добавить новый уровень приоритета
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Название (например: Срочно)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1 disabled:opacity-40 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Создать</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-[11px] text-text-muted shrink-0 w-24">
              Акцент: {Math.round(newOpacity * 100)}%
            </span>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={newOpacity}
              onChange={(e) => setNewOpacity(parseFloat(e.target.value))}
              className="flex-1 accent-[var(--accent-color)] cursor-pointer h-1.5 rounded-lg bg-bg-elevated"
            />
            <span
              className="text-[10px] px-2 py-0.5 rounded border font-medium shrink-0"
              style={{
                backgroundColor: `color-mix(in srgb, var(--accent-color) ${Math.round(
                  newOpacity * 25
                )}%, transparent)`,
                borderColor: `color-mix(in srgb, var(--accent-color) ${Math.round(
                  newOpacity * 60
                )}%, transparent)`,
                color: `var(--accent-color)`,
              }}
            >
              Превью
            </span>
          </div>
        </form>

        {/* Footer */}
        <div className="pt-2 border-t border-border-subtle flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-accent text-white hover:bg-accent-hover text-xs font-medium transition flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Готово</span>
          </button>
        </div>
      </div>
    </div>
  );
};
