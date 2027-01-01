import React from 'react';
import { useTaskStore, type CustomPriority } from '../../store/useTaskStore';

interface PriorityBadgeProps {
  priority: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  priority,
  size = 'sm',
  className = '',
}) => {
  const { customPriorities } = useTaskStore();

  const config: CustomPriority = customPriorities?.find((p) => p.id === priority) || {
    id: priority,
    label:
      priority === 'critical'
        ? 'Критический'
        : priority === 'high'
        ? 'Высокий'
        : priority === 'medium'
        ? 'Средний'
        : priority === 'low'
        ? 'Низкий'
        : priority,
    opacity:
      priority === 'critical'
        ? 1.0
        : priority === 'high'
        ? 0.75
        : priority === 'medium'
        ? 0.5
        : priority === 'low'
        ? 0.25
        : 0.5,
    level: 1,
  };

  const pct = Math.round(Math.min(Math.max(config.opacity, 0.1), 1.0) * 100);
  const bgOpacity = Math.max(12, Math.round(pct * 0.25));
  const borderOpacity = Math.max(25, Math.round(pct * 0.65));

  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-md transition-all ${
        isSmall ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'
      } ${className}`}
      style={{
        backgroundColor: `color-mix(in srgb, var(--accent-color) ${bgOpacity}%, transparent)`,
        borderColor: `color-mix(in srgb, var(--accent-color) ${borderOpacity}%, transparent)`,
        borderWidth: '1px',
        borderStyle: 'solid',
        color: `color-mix(in srgb, var(--accent-color) ${Math.max(70, pct)}%, var(--text-normal))`,
      }}
      title={`Приоритет: ${config.label} (прозрачность акцента: ${pct}%)`}
    >
      <span
        className={`rounded-full shrink-0 ${isSmall ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
        style={{
          backgroundColor: `color-mix(in srgb, var(--accent-color) ${pct}%, transparent)`,
          boxShadow: `0 0 6px color-mix(in srgb, var(--accent-color) ${pct}%, transparent)`,
        }}
      />
      <span className="truncate">{config.label}</span>
    </span>
  );
};
