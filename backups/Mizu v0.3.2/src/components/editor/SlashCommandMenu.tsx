import React, { useEffect, useState, useRef } from 'react';

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string[];
  category: 'Блоки текста' | 'Списки' | 'Продвинутое' | 'Медиа';
  action: () => void;
}

interface SlashCommandMenuProps {
  query: string;
  position: { top: number; left: number };
  onClose: () => void;
  items: SlashCommandItem[];
}

export const SlashCommandMenu: React.FC<SlashCommandMenuProps> = ({
  query,
  position,
  onClose,
  items,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const cleanQuery = query.toLowerCase().trim();

  // Фильтрация команд по поисковому запросу
  const filteredItems = items.filter((item) => {
    if (!cleanQuery) return true;
    return (
      item.title.toLowerCase().includes(cleanQuery) ||
      item.description.toLowerCase().includes(cleanQuery) ||
      item.keywords.some((k) => k.toLowerCase().includes(cleanQuery))
    );
  });

  // Сброс индекса при изменении фильтрации
  useEffect(() => {
    setSelectedIndex(0);
  }, [cleanQuery]);

  // Обработка клавиш со стрелками и Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (filteredItems.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        filteredItems[selectedIndex]?.action();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [filteredItems, selectedIndex, onClose]);

  // Скролл выбранного элемента в поле видимости
  useEffect(() => {
    const selectedEl = containerRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    if (selectedEl) {
      selectedEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (filteredItems.length === 0) return null;

  return (
    <div
      ref={containerRef}
      style={{
        top: `${Math.min(position.top + 24, window.innerHeight - 340)}px`,
        left: `${Math.min(position.left, window.innerWidth - 320)}px`,
      }}
      className="fixed z-50 w-72 max-h-80 overflow-y-auto rounded-xl bg-bg-secondary border border-border-subtle p-1.5 shadow-2xl dropdown-anim text-xs select-none backdrop-blur-md"
    >
      <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-text-muted/70">
        Быстрые команды (/)
      </div>

      <div className="space-y-0.5">
        {filteredItems.map((item, index) => {
          const isSelected = index === selectedIndex;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              data-index={index}
              type="button"
              onClick={() => item.action()}
              onMouseEnter={() => setSelectedIndex(index)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition ${
                isSelected
                  ? 'bg-accent text-white font-medium shadow-sm'
                  : 'text-text-normal hover:bg-bg-hover'
              }`}
            >
              <div
                className={`p-1.5 rounded-md flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-bg-elevated text-accent'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium leading-tight truncate">{item.title}</div>
                <div
                  className={`text-[10px] truncate leading-normal ${
                    isSelected ? 'text-white/80' : 'text-text-muted'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
