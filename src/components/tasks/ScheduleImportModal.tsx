import React, { useState } from 'react';
import {
  X,
  Upload,
  Check,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore, type TaskItemType, type TaskPriority } from '../../store/useTaskStore';
import { PriorityBadge } from './PriorityBadge';

interface ScheduleImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedItem {
  id: string;
  selected: boolean;
  title: string;
  itemType: TaskItemType;
  dueDate: string | null;
  priority: TaskPriority;
  rawDate?: string;
  rawTime?: string;
}

const SAMPLE_MARKDOWN = `| Дата | Время | Название | Приоритет | Тип |
| 2026-11-24 | 09:30 | Планирование спринта | critical | event |
| 2026-11-24 | 12:00 | Обзор архитектуры базы данных | high | task |
| 2026-11-25 | 15:00 | Релиз Mizu v0.3.1 | epic | event |
| 2026-11-25 | 18:30 | Код-ревью компонентов | medium | task |
| 2026-11-26 | 11:00 | Встреча с дизайнером | low | event |`;

const SAMPLE_CSV = `Дата,Время,Название,Приоритет,Тип
2026-11-24,10:00,Синхронизация команды,high,event
2026-11-24,14:00,Написать тесты для задач,critical,task
2026-11-25,16:30,Демонстрация функций,epic,event
2026-11-26,19:00,Обновить документацию,medium,task`;

export const ScheduleImportModal: React.FC<ScheduleImportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user } = useAuthStore();
  const { addTask } = useTaskStore();

  const [rawText, setRawText] = useState('');
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const normalizeDate = (rawDate: string): string => {
    const clean = rawDate.trim();
    if (!clean) return '';

    const today = new Date();
    const lower = clean.toLowerCase();

    if (lower === 'сегодня' || lower === 'today') {
      return today.toISOString().slice(0, 10);
    }
    if (lower === 'завтра' || lower === 'tomorrow') {
      const tmrw = new Date(today);
      tmrw.setDate(today.getDate() + 1);
      return tmrw.toISOString().slice(0, 10);
    }

    // Match DD.MM.YYYY
    if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(clean)) {
      const [d, m, y] = clean.split('.');
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // Match YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      return clean;
    }

    return clean;
  };

  const normalizePriority = (raw: string): TaskPriority => {
    const p = raw.toLowerCase().trim();
    if (p.includes('epic') || p.includes('легенд') || p.includes('эпич')) return 'epic';
    if (p.includes('crit') || p.includes('критич') || p.includes('срочн')) return 'critical';
    if (p.includes('high') || p.includes('высок')) return 'high';
    if (p.includes('med') || p.includes('средн')) return 'medium';
    if (p.includes('low') || p.includes('низк')) return 'low';
    return 'medium';
  };

  const normalizeType = (raw: string): TaskItemType => {
    const t = raw.toLowerCase().trim();
    if (t.includes('event') || t.includes('событ') || t.includes('встреч')) return 'event';
    return 'task';
  };

  const parseInput = () => {
    setErrorMsg(null);
    const text = rawText.trim();
    if (!text) {
      setErrorMsg('Пожалуйста, вставьте таблицу Markdown или строки CSV.');
      return;
    }

    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      setErrorMsg('Таблица должна содержать заголовок и хотя бы одну строку с данными.');
      return;
    }

    const isMarkdownTable = lines[0].includes('|');
    const items: ParsedItem[] = [];

    if (isMarkdownTable) {
      // Parse markdown table
      const headerLine = lines[0];
      const headers = headerLine
        .split('|')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);

      let dateIdx = headers.findIndex((h) => h.includes('дат') || h.includes('date') || h.includes('день'));
      let timeIdx = headers.findIndex((h) => h.includes('врем') || h.includes('time'));
      let titleIdx = headers.findIndex(
        (h) => h.includes('назван') || h.includes('заголовок') || h.includes('title') || h.includes('задач')
      );
      let prioIdx = headers.findIndex((h) => h.includes('приоритет') || h.includes('priority') || h.includes('сложн'));
      let typeIdx = headers.findIndex((h) => h.includes('тип') || h.includes('type'));

      if (titleIdx === -1) {
        titleIdx = headers.length > 2 ? 2 : 0;
      }

      // Process rows
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('---')) continue; // Separator row

        const rawCells = line.split('|').map((c) => c.trim());
        if (line.startsWith('|')) rawCells.shift();
        if (line.endsWith('|')) rawCells.pop();
        const cells = rawCells;

        if (cells.length < 1) continue;

        const title = titleIdx !== -1 && cells[titleIdx] ? cells[titleIdx] : cells[0] || 'Без названия';
        const rawDate = dateIdx !== -1 && cells[dateIdx] ? cells[dateIdx] : '';
        const rawTime = timeIdx !== -1 && cells[timeIdx] ? cells[timeIdx] : '';
        const rawPrio = prioIdx !== -1 && cells[prioIdx] ? cells[prioIdx] : 'medium';
        const rawType = typeIdx !== -1 && cells[typeIdx] ? cells[typeIdx] : 'task';

        const formattedDate = normalizeDate(rawDate);
        let dueDateTime: string | null = null;
        if (formattedDate) {
          if (rawTime && /^\d{1,2}:\d{2}$/.test(rawTime)) {
            dueDateTime = `${formattedDate}T${rawTime.padStart(5, '0')}`;
          } else {
            dueDateTime = formattedDate;
          }
        }

        items.push({
          id: `import-${i}-${Date.now()}`,
          selected: true,
          title,
          itemType: normalizeType(rawType),
          priority: normalizePriority(rawPrio),
          dueDate: dueDateTime,
          rawDate,
          rawTime,
        });
      }
    } else {
      // Parse CSV
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      let dateIdx = headers.findIndex((h) => h.includes('дат') || h.includes('date'));
      let timeIdx = headers.findIndex((h) => h.includes('врем') || h.includes('time'));
      let titleIdx = headers.findIndex((h) => h.includes('назван') || h.includes('title') || h.includes('задач'));
      let prioIdx = headers.findIndex((h) => h.includes('приоритет') || h.includes('priority'));
      let typeIdx = headers.findIndex((h) => h.includes('тип') || h.includes('type'));

      if (titleIdx === -1) titleIdx = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const cells = line.split(',').map((c) => c.trim());
        if (cells.length === 0 || !cells[0]) continue;

        const title = cells[titleIdx] || 'Без названия';
        const rawDate = dateIdx !== -1 ? cells[dateIdx] : '';
        const rawTime = timeIdx !== -1 ? cells[timeIdx] : '';
        const rawPrio = prioIdx !== -1 ? cells[prioIdx] : 'medium';
        const rawType = typeIdx !== -1 ? cells[typeIdx] : 'task';

        const formattedDate = normalizeDate(rawDate);
        let dueDateTime: string | null = null;
        if (formattedDate) {
          if (rawTime && /^\d{1,2}:\d{2}$/.test(rawTime)) {
            dueDateTime = `${formattedDate}T${rawTime.padStart(5, '0')}`;
          } else {
            dueDateTime = formattedDate;
          }
        }

        items.push({
          id: `import-${i}-${Date.now()}`,
          selected: true,
          title,
          itemType: normalizeType(rawType),
          priority: normalizePriority(rawPrio),
          dueDate: dueDateTime,
          rawDate,
          rawTime,
        });
      }
    }

    if (items.length === 0) {
      setErrorMsg('Не удалось распознать строки данных. Проверьте правильность формата таблицы.');
    } else {
      setParsedItems(items);
    }
  };

  const handleToggleSelectAll = (select: boolean) => {
    setParsedItems(parsedItems.map((item) => ({ ...item, selected: select })));
  };

  const handleToggleItem = (id: string) => {
    setParsedItems(
      parsedItems.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleBatchImport = async () => {
    const selectedList = parsedItems.filter((i) => i.selected);
    if (selectedList.length === 0) return;

    setIsImporting(true);
    try {
      for (const item of selectedList) {
        await addTask(
          {
            title: item.title,
            itemType: item.itemType,
            priority: item.priority,
            dueDate: item.dueDate,
          },
          user?.id
        );
      }
      onClose();
    } catch (err) {
      setErrorMsg('Ошибка при импорте некоторых записей.');
    } finally {
      setIsImporting(false);
    }
  };

  const selectedCount = parsedItems.filter((i) => i.selected).length;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl flex flex-col space-y-4 max-h-[88vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center text-accent">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-normal">
                Импорт расписания и задач из таблицы
              </h3>
              <p className="text-[11px] text-text-muted">
                Поддерживаются таблицы Markdown (`| Дата | Время | Название | ... |`) и CSV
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {/* Quick Sample Buttons */}
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            <span className="text-[11px] text-text-muted">Вставьте текст или используйте шаблон:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_MARKDOWN)}
                className="px-2 py-0.5 rounded-md bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-accent text-[11px] transition"
              >
                Пример Markdown
              </button>
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_CSV)}
                className="px-2 py-0.5 rounded-md bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-accent text-[11px] transition"
              >
                Пример CSV
              </button>
            </div>
          </div>

          {/* Textarea */}
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="| Дата | Время | Название | Приоритет | Тип |&#10;| 2026-11-24 | 10:00 | Встреча | high | event |"
            className="w-full p-2.5 text-xs font-mono rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent resize-none"
          />

          {/* Parse button */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={parseInput}
              disabled={!rawText.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-40 shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Распознать строки ({rawText.split('\n').filter(Boolean).length})</span>
            </button>

            {parsedItems.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleToggleSelectAll(true)}
                  className="text-[11px] text-accent hover:underline"
                >
                  Выбрать все
                </button>
                <span className="text-text-faint">•</span>
                <button
                  type="button"
                  onClick={() => handleToggleSelectAll(false)}
                  className="text-[11px] text-text-muted hover:underline"
                >
                  Снять выбор
                </button>
              </div>
            )}
          </div>

          {/* Error notice */}
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Preview Table */}
          {parsedItems.length > 0 && (
            <div className="space-y-2 pt-1 border-t border-border-subtle">
              <div className="flex items-center justify-between text-xs font-semibold text-text-normal">
                <span>Предпросмотр записей ({parsedItems.length})</span>
                <span className="text-accent text-[11px]">Выбрано: {selectedCount}</span>
              </div>

              <div className="rounded-xl border border-border-subtle overflow-hidden max-h-[220px] overflow-y-auto bg-bg-primary">
                <table className="w-full text-left text-xs">
                  <thead className="bg-bg-secondary text-text-muted text-[10px] font-semibold border-b border-border-subtle sticky top-0">
                    <tr>
                      <th className="p-2 w-8 text-center">
                        <input
                          type="checkbox"
                          checked={selectedCount === parsedItems.length}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="rounded text-accent"
                        />
                      </th>
                      <th className="p-2">Тип</th>
                      <th className="p-2">Название</th>
                      <th className="p-2">Срок / Время</th>
                      <th className="p-2">Приоритет</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {parsedItems.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => handleToggleItem(item.id)}
                        className={`cursor-pointer transition hover:bg-bg-secondary/60 ${
                          item.selected ? 'bg-accent/5' : 'opacity-60'
                        }`}
                      >
                        <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() => handleToggleItem(item.id)}
                            className="rounded text-accent"
                          />
                        </td>
                        <td className="p-2 font-medium text-[11px] whitespace-nowrap">
                          {item.itemType === 'event' ? (
                            <span className="inline-flex items-center gap-1 text-purple-400">
                              <span>🗓️</span> Событие
                            </span>
                          ) : (
                            <span className="text-text-muted">Задача</span>
                          )}
                        </td>
                        <td className="p-2 font-medium text-text-normal truncate max-w-[200px]">
                          {item.title}
                        </td>
                        <td className="p-2 text-[11px] text-text-muted font-mono whitespace-nowrap">
                          {item.dueDate ? item.dueDate.replace('T', ' ') : '—'}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <PriorityBadge priority={item.priority} size="sm" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-border-subtle flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border border-border-subtle hover:bg-bg-primary text-text-muted hover:text-text-normal text-xs font-medium transition"
          >
            Закрыть
          </button>

          <button
            type="button"
            disabled={selectedCount === 0 || isImporting}
            onClick={handleBatchImport}
            className="px-4 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-40 shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {isImporting
                ? 'Импортируем...'
                : `Импортировать ${selectedCount} ${
                    selectedCount === 1 ? 'запись' : selectedCount < 5 ? 'записи' : 'записей'
                  }`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
