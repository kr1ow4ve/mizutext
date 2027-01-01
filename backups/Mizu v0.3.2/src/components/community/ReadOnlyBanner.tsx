import React from 'react';
import { Eye, ShieldAlert } from 'lucide-react';

export interface ReadOnlyBannerProps {
  message?: string;
  role?: string;
  className?: string;
}

/**
 * Ненавязчивый баннер для роли viewer ('Читатель'), оповещающий об ограничении прав редактирования.
 */
export const ReadOnlyBanner: React.FC<ReadOnlyBannerProps> = ({
  message = 'Только чтение. Вы просматриваете материалы группы.',
  role = 'viewer',
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-label={`Режим только для чтения (${role})`}
      className={`flex items-center justify-between gap-3 px-3.5 py-2 bg-zinc-900/80 dark:bg-zinc-900/90 text-zinc-300 border-b border-zinc-700/50 backdrop-blur-sm text-xs font-medium shadow-sm transition-all ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="p-1 rounded-md bg-zinc-800 text-zinc-400 shrink-0">
          <Eye className="w-3.5 h-3.5 text-zinc-400" />
        </span>
        <span className="text-zinc-200 truncate">{message}</span>
      </div>
      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/60 shrink-0">
        <ShieldAlert className="w-3 h-3 text-amber-400" />
        <span>Режим читателя</span>
      </div>
    </div>
  );
};
