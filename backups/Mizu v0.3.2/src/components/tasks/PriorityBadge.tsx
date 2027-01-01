import React from 'react';
import { Sparkles } from 'lucide-react';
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
      priority === 'epic'
        ? 'Tier 0'
        : priority === 'critical'
        ? 'Критический'
        : priority === 'high'
        ? 'Высокий'
        : priority === 'medium'
        ? 'Средний'
        : priority === 'low'
        ? 'Низкий'
        : priority,
    opacity:
      priority === 'epic'
        ? 1.0
        : priority === 'critical'
        ? 1.0
        : priority === 'high'
        ? 0.75
        : priority === 'medium'
        ? 0.5
        : priority === 'low'
        ? 0.25
        : 0.5,
    level: priority === 'epic' ? 5 : 1,
    color: priority === 'epic' ? '#0ea5e9' : undefined,
    isGradient: priority === 'epic',
    gradientScope: 'card',
  };

  const isGradient = Boolean(config.isGradient || priority === 'epic');
  const baseColor = config.color || (priority === 'epic' ? '#0ea5e9' : 'var(--accent-color)');

  const pct = Math.round(Math.min(Math.max(config.opacity, 0.1), 1.0) * 100);
  const bgOpacity = Math.max(12, Math.round(pct * 0.25));
  const borderOpacity = Math.max(25, Math.round(pct * 0.65));

  const isSmall = size === 'sm';

  if (isGradient) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-md transition-all shadow-sm ${
          isSmall ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'
        } ${className}`}
        style={{
          background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
          color: '#ffffff',
          boxShadow: '0 1px 4px rgba(14, 165, 233, 0.35)',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
        }}
        title={`Приоритет: ${config.label}`}
      >
        <Sparkles className={isSmall ? 'w-2.5 h-2.5 text-white' : 'w-3 h-3 text-white'} />
        <span className="truncate text-white font-medium">
          {config.label}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-md transition-all ${
        isSmall ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'
      } ${className}`}
      style={{
        backgroundColor: `color-mix(in srgb, ${baseColor} ${bgOpacity}%, transparent)`,
        borderColor: `color-mix(in srgb, ${baseColor} ${borderOpacity}%, transparent)`,
        borderWidth: '1px',
        borderStyle: 'solid',
        color: `color-mix(in srgb, ${baseColor} ${Math.max(75, pct)}%, var(--text-normal))`,
      }}
      title={`Приоритет: ${config.label} (интенсивность: ${pct}%)`}
    >
      <span
        className={`rounded-full shrink-0 ${isSmall ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
        style={{
          backgroundColor: `color-mix(in srgb, ${baseColor} ${pct}%, transparent)`,
          boxShadow: `0 0 6px color-mix(in srgb, ${baseColor} ${pct}%, transparent)`,
        }}
      />
      <span className="truncate">{config.label}</span>
    </span>
  );
};
