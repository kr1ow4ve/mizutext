import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, FileText, Folder, Hash, ArrowRight } from 'lucide-react';
import { useNotesStore } from '../../store/useNotesStore';
import { useGroupStore } from '../../store/useGroupStore';
import type { Note } from '../../types/note';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectNote: (noteId: string, query?: string) => void;
}

interface SearchMatch {
  note: Note;
  snippet: string;
  folderName: string;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectNote,
}) => {
  const { notes, folders } = useNotesStore();
  const activeGroupId = useGroupStore((s) => s.activeGroupId);

  const scopedNotes = useMemo(() => {
    return notes.filter((n) =>
      activeGroupId === null ? !n.group_id : n.group_id === activeGroupId
    );
  }, [notes, activeGroupId]);

  const scopedFolders = useMemo(() => {
    return folders.filter((f) =>
      activeGroupId === null ? !f.group_id : f.group_id === activeGroupId
    );
  }, [folders, activeGroupId]);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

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

  // Маппинг папок: id -> name
  const folderMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of scopedFolders) {
      map.set(f.id, f.name);
    }
    return map;
  }, [scopedFolders]);

  // Фильтрация и поиск фрагментов
  const results: SearchMatch[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // При пустом запросе показываем последние измененные заметки текущего пространства
      return scopedNotes
        .filter((n) => !n.is_deleted)
        .slice(0, 15)
        .map((n) => ({
          note: n,
          snippet: n.content?.slice(0, 120).replace(/[#*`>]/g, '') || '',
          folderName: n.folder_id ? folderMap.get(n.folder_id) || 'Папка' : 'Корень',
        }));
    }

    const matches: SearchMatch[] = [];
    for (const n of scopedNotes) {
      if (n.is_deleted) continue;

      const titleMatch = n.title?.toLowerCase().includes(q);
      const content = n.content || '';
      const lowerContent = content.toLowerCase();
      const contentIdx = lowerContent.indexOf(q);

      if (titleMatch || contentIdx !== -1) {
        let snippet = '';
        if (contentIdx !== -1) {
          const start = Math.max(0, contentIdx - 45);
          const end = Math.min(content.length, contentIdx + q.length + 55);
          snippet = (start > 0 ? '...' : '') + content.slice(start, end).replace(/\n/g, ' ') + (end < content.length ? '...' : '');
        } else {
          snippet = content.slice(0, 100).replace(/\n/g, ' ');
        }

        matches.push({
          note: n,
          snippet,
          folderName: n.folder_id ? folderMap.get(n.folder_id) || 'Папка' : 'Корень',
        });
      }
    }

    return matches;
  }, [scopedNotes, query, folderMap]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const match = results[selectedIndex];
      if (match) {
        onSelectNote(match.note.id, query.trim());
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-16 md:pt-24 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[75vh] rounded-2xl bg-bg-secondary border border-border-subtle shadow-2xl flex flex-col dropdown-anim overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Поисковая строка */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle bg-bg-primary/50">
          <Search className="w-5 h-5 text-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Поиск по всем заметкам и их содержимому..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm text-text-normal placeholder-text-muted outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
              }}
              className="p-1 rounded text-text-muted hover:text-text-normal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="text-[10px] text-text-faint font-mono px-1.5 py-0.5 rounded border border-border-subtle bg-bg-secondary hidden sm:inline">
            ESC
          </span>
        </div>

        {/* Результаты поиска */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted">
              Ничего не найдено по запросу «{query}»
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.note.id}
                  onClick={() => {
                    onSelectNote(item.note.id, query.trim());
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-2.5 rounded-xl transition cursor-pointer flex flex-col gap-1 border ${
                    isSelected
                      ? 'bg-accent/15 border-accent/30 text-text-normal'
                      : 'border-transparent hover:bg-bg-primary text-text-muted hover:text-text-normal'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-accent' : 'text-text-faint'}`} />
                      <span className="font-semibold text-xs text-text-normal truncate">
                        {item.note.title || 'Без названия'}
                      </span>
                      <span className="text-[10px] text-text-faint flex items-center gap-1 shrink-0">
                        <Folder className="w-3 h-3" />
                        {item.folderName}
                      </span>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] text-accent flex items-center gap-1 font-medium shrink-0">
                        <span>Открыть</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  {item.snippet && (
                    <div className="text-[11px] text-text-faint line-clamp-2 pl-5 font-sans leading-relaxed">
                      {item.snippet}
                    </div>
                  )}

                  {item.note.tags && item.note.tags.length > 0 && (
                    <div className="flex items-center gap-1 pl-5 pt-0.5">
                      {item.note.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="text-[9px] text-text-faint flex items-center">
                          <Hash className="w-2.5 h-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Нижняя подсказка */}
        <div className="px-4 py-2 border-t border-border-subtle bg-bg-secondary/60 flex items-center justify-between text-[11px] text-text-faint">
          <div className="flex items-center gap-3">
            <span>↑↓ Навигация</span>
            <span>↵ Выбрать</span>
            <span>ESC Закрыть</span>
          </div>
          <span>Найдено: {results.length}</span>
        </div>
      </div>
    </div>
  );
};
