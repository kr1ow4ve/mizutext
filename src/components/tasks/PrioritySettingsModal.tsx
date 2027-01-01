import React, { useState } from 'react';
import { X, Plus, RotateCcw, Trash2, Check, Sliders, Sparkles, Palette } from 'lucide-react';
import { useTaskStore, DEFAULT_PRIORITIES, type CustomPriority } from '../../store/useTaskStore';
import { PriorityBadge } from './PriorityBadge';

interface PrioritySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COLOR_PRESETS = [
  { label: 'Тема', value: '' },
  { label: 'Красный', value: '#ef4444' },
  { label: 'Оранжевый', value: '#f97316' },
  { label: 'Янтарный', value: '#f59e0b' },
  { label: 'Зеленый', value: '#10b981' },
  { label: 'Голубой', value: '#06b6d4' },
  { label: 'Индиго', value: '#6366f1' },
  { label: 'Фиолетовый', value: '#a855f7' },
  { label: 'Розовый', value: '#ec4899' },
];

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
  const [newOpacity, setNewOpacity] = useState(0.75);
  const [newColor, setNewColor] = useState('');
  const [newIsGradient, setNewIsGradient] = useState(false);
  const [newGradientScope, setNewGradientScope] = useState<'badge' | 'card'>('card');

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
      color: newColor || undefined,
      isGradient: newIsGradient,
      gradientScope: newIsGradient ? newGradientScope : undefined,
    });

    setNewLabel('');
    setNewOpacity(0.75);
    setNewColor('');
    setNewIsGradient(false);
    setNewGradientScope('card');
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-4 max-h-[88vh] overflow-hidden"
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
                Настройка уровней сложности и приоритетов
              </h3>
              <p className="text-[11px] text-text-muted">
                Цвета, прозрачность и системный стиль фона (/grad/) для карточек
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
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[140px]">
          {(customPriorities || DEFAULT_PRIORITIES).map((priority: CustomPriority) => (
            <div
              key={priority.id}
              className="p-3 rounded-xl bg-bg-primary border border-border-subtle flex flex-col gap-2.5 transition hover:border-border-normal"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <input
                    type="text"
                    value={priority.label}
                    onChange={(e) =>
                      updateCustomPriority(priority.id, { label: e.target.value })
                    }
                    className="text-xs font-semibold px-2 py-1 rounded bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent w-40"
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

              {/* Color Presets & Gradient Switch */}
              <div className="flex items-center gap-2 flex-wrap text-xs pt-0.5">
                <span className="text-[11px] text-text-muted flex items-center gap-1">
                  <Palette className="w-3 h-3 text-accent" /> Цвет:
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() =>
                        updateCustomPriority(priority.id, {
                          color: c.value || undefined,
                          isGradient: false,
                        })
                      }
                      className={`w-4 h-4 rounded-full border transition ${
                        priority.color === c.value && !priority.isGradient
                          ? 'ring-2 ring-accent scale-110'
                          : 'border-border-subtle hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: c.value || 'var(--accent-color)',
                      }}
                      title={c.label}
                    />
                  ))}
                </div>

                {/* Custom Hex input */}
                <input
                  type="color"
                  value={priority.color || '#3b82f6'}
                  onChange={(e) =>
                    updateCustomPriority(priority.id, {
                      color: e.target.value,
                      isGradient: false,
                    })
                  }
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0 ml-1"
                  title="Выбрать свой HEX цвет"
                />

                {/* Theme /grad/ Style Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    updateCustomPriority(priority.id, {
                      isGradient: !priority.isGradient,
                      gradientScope: priority.gradientScope || 'card',
                    })
                  }
                  className={`ml-auto flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border transition ${
                    priority.isGradient
                      ? 'bg-accent/20 text-accent border-accent/40 font-semibold shadow-sm'
                      : 'bg-bg-secondary text-text-muted border-border-subtle hover:text-text-normal'
                  }`}
                  style={
                    priority.isGradient
                      ? {
                          background: 'var(--accent-gradient)',
                          color: '#ffffff',
                          borderColor: 'var(--accent-color)',
                        }
                      : undefined
                  }
                >
                  <Sparkles className="w-3 h-3 text-white" />
                  <span>Стиль темы (/grad/)</span>
                </button>
              </div>

              {/* Scope selector if /grad/ active */}
              {priority.isGradient && (
                <div className="flex items-center justify-between text-[11px] bg-accent/10 p-2 rounded-lg border border-accent/20">
                  <span className="text-text-muted">Область применения фона (/grad/):</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomPriority(priority.id, { gradientScope: 'badge' })
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                        priority.gradientScope === 'badge'
                          ? 'bg-accent text-white shadow'
                          : 'text-text-muted hover:text-text-normal'
                      }`}
                    >
                      Только бейдж
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCustomPriority(priority.id, { gradientScope: 'card' })
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                        priority.gradientScope === 'card'
                          ? 'bg-accent text-white shadow'
                          : 'text-text-muted hover:text-text-normal'
                      }`}
                    >
                      Вся карточка
                    </button>
                  </div>
                </div>
              )}

              {/* Opacity slider */}
              <div className="flex items-center gap-3 text-xs pt-0.5">
                <span className="text-[11px] text-text-muted shrink-0 w-24">
                  Интенсивность: {Math.round(priority.opacity * 100)}%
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
          className="p-3.5 rounded-xl bg-bg-primary/90 border border-border-subtle space-y-2.5 shrink-0"
        >
          <div className="text-[11px] font-medium text-text-muted flex items-center justify-between">
            <span>Добавить новый уровень приоритета / сложности</span>
            <div className="flex items-center gap-1.5">
              <label className="flex items-center gap-1 cursor-pointer text-text-normal">
                <input
                  type="checkbox"
                  checked={newIsGradient}
                  onChange={(e) => setNewIsGradient(e.target.checked)}
                  className="rounded text-accent accent-accent"
                />
                <span className="text-[11px]">Фон темы (/grad/)</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Название уровня (например: Легендарный, Срочно)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1 disabled:opacity-40 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Создать</span>
            </button>
          </div>

          {newIsGradient ? (
            <div className="flex items-center justify-between text-[11px] bg-accent/10 p-2 rounded-lg border border-accent/20">
              <span className="text-text-muted">Область фона (/grad/):</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNewGradientScope('badge')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                    newGradientScope === 'badge'
                      ? 'bg-accent text-white'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  Только бейдж
                </button>
                <button
                  type="button"
                  onClick={() => setNewGradientScope('card')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                    newGradientScope === 'card'
                      ? 'bg-accent text-white'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  Вся карточка
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-[11px] text-text-muted">Цвет:</span>
              <div className="flex items-center gap-1">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={`new-${c.label}`}
                    type="button"
                    onClick={() => setNewColor(c.value)}
                    className={`w-3.5 h-3.5 rounded-full border transition ${
                      newColor === c.value ? 'ring-2 ring-accent scale-110' : 'border-border-subtle'
                    }`}
                    style={{ backgroundColor: c.value || 'var(--accent-color)' }}
                    title={c.label}
                  />
                ))}
              </div>
              <input
                type="color"
                value={newColor || '#3b82f6'}
                onChange={(e) => setNewColor(e.target.value)}
                className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
              />
            </div>
          )}

          <div className="flex items-center gap-3 text-xs">
            <span className="text-[11px] text-text-muted shrink-0 w-24">
              Интенсивность: {Math.round(newOpacity * 100)}%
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
