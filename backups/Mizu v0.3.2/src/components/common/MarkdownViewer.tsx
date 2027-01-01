import React, { useState } from 'react';
import { Eye, Code2 } from 'lucide-react';

export interface MarkdownViewerProps {
  content: string;
  className?: string;
  onNavigateToNote?: (noteTitle: string) => void;
  mode?: 'rendered' | 'code' | 'raw';
  showModeToggle?: boolean;
}

export function MarkdownViewer({
  content,
  className = '',
  onNavigateToNote,
  mode: controlledMode,
  showModeToggle = false,
}: MarkdownViewerProps) {
  const [internalMode, setInternalMode] = useState<'rendered' | 'code'>('rendered');
  const activeMode = controlledMode || internalMode;

  // Режим просмотра исходного кода (Code View):
  // Символы списков (-, *, 1.) и таблиц (|, -, +) отображаются прямо как текстовые символы без искажений и обрезки
  if (activeMode === 'code' || activeMode === 'raw') {
    return (
      <div className={`space-y-2 ${className}`}>
        {showModeToggle && (
          <div className="flex items-center justify-end pb-2">
            <div className="flex items-center bg-bg-secondary p-0.5 rounded-lg border border-border-subtle text-[11px]">
              <button
                type="button"
                onClick={() => setInternalMode('rendered')}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md text-text-muted hover:text-text-normal transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Просмотр</span>
              </button>
              <button
                type="button"
                onClick={() => setInternalMode('code')}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent text-white font-medium shadow-sm transition"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Код</span>
              </button>
            </div>
          </div>
        )}
        <pre className="p-4 rounded-xl bg-bg-secondary/70 border border-border-subtle font-mono text-xs text-text-normal leading-relaxed overflow-x-auto whitespace-pre-wrap select-text">
          <code>{content}</code>
        </pre>
      </div>
    );
  }

  const lines = content.split('\n');

  // Парсинг инлайн-разметки с поддержкой рекурсивной вложенности (bold внутри highlight и наоборот)
  const parseInline = (text: string, depth = 0): React.ReactNode[] => {
    if (!text || depth > 5) return [text];

    const tokenRegex =
      /==(?:\/([a-zA-Z]+)\/)?([^=\n]+)==|\*\*(.+?)\*\*|__(.+?)__|(?<!\*)\*([^*\n]+?)\*(?!\*)|(?<!_)_([^_\n]+?)_(?!_)|`([^`\n]+?)`|\[\[([^\]\n|]+(?:\|[^\]\n]+)?)\]\]|~~([^~\n]+?)~~|\+\+([^\+\n]+?)\+\+|(?<=^|\s)#[a-zA-Zа-яА-ЯёЁ0-9_-]+/g;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      const fullMatch = match[0];
      const key = `${depth}-${match.index}-${fullMatch.slice(0, 5)}`;

      if (fullMatch.startsWith('==')) {
        const colorMatch = fullMatch.match(/^==(?:\/([a-zA-Z]+)\/)?([^=\n]+)==$/);
        const color = colorMatch?.[1]?.toLowerCase();
        const highlightText = colorMatch?.[2] || '';
        let colorClass = 'mizu-highlight';
        if (color === 'c' || color === 'cyan') colorClass = 'mizu-highlight mizu-highlight-cyan';
        else if (color === 'g' || color === 'green') colorClass = 'mizu-highlight mizu-highlight-green';
        else if (color === 'p' || color === 'purple') colorClass = 'mizu-highlight mizu-highlight-purple';
        else if (color === 'r' || color === 'red') colorClass = 'mizu-highlight mizu-highlight-red';
        else if (color === 'b' || color === 'blue') colorClass = 'mizu-highlight mizu-highlight-blue';
        else if (color === 'grad' || color === 'gradient') colorClass = 'mizu-highlight mizu-highlight-grad';
        else if (color) colorClass = `mizu-highlight mizu-highlight-${color}`;

        parts.push(
          <mark key={key} className={`${colorClass} px-1 py-0.5 rounded font-medium`}>
            {parseInline(highlightText, depth + 1)}
          </mark>
        );
      } else if (fullMatch.startsWith('**') || fullMatch.startsWith('__')) {
        const boldText = fullMatch.slice(2, -2);
        parts.push(
          <strong key={key} className="font-bold text-text-normal">
            {parseInline(boldText, depth + 1)}
          </strong>
        );
      } else if (fullMatch.startsWith('*') || fullMatch.startsWith('_')) {
        const italicText = fullMatch.slice(1, -1);
        parts.push(
          <em key={key} className="italic text-text-normal">
            {parseInline(italicText, depth + 1)}
          </em>
        );
      } else if (fullMatch.startsWith('`')) {
        const codeText = fullMatch.slice(1, -1);
        parts.push(
          <code
            key={key}
            className="px-1.5 py-0.5 rounded bg-bg-elevated border border-border-subtle text-[11px] font-mono text-accent"
          >
            {codeText}
          </code>
        );
      } else if (fullMatch.startsWith('[[')) {
        const inner = fullMatch.slice(2, -2);
        const [target, alias] = inner.split('|');
        const cleanTarget = target.trim();
        const label = alias?.trim() || cleanTarget;
        parts.push(
          <span
            key={key}
            onClick={() => onNavigateToNote?.(cleanTarget)}
            className="inline-flex items-center gap-0.5 text-accent hover:underline cursor-pointer font-medium"
            title={`Заметка: [[${cleanTarget}]]`}
          >
            <span className="opacity-60 text-xs">[[</span>
            {label}
            <span className="opacity-60 text-xs">]]</span>
          </span>
        );
      } else if (fullMatch.startsWith('~~')) {
        const strikeText = fullMatch.slice(2, -2);
        parts.push(
          <del key={key} className="line-through text-text-muted">
            {parseInline(strikeText, depth + 1)}
          </del>
        );
      } else if (fullMatch.startsWith('++')) {
        const underlineText = fullMatch.slice(2, -2);
        parts.push(
          <ins key={key} className="underline decoration-accent/60">
            {parseInline(underlineText, depth + 1)}
          </ins>
        );
      } else {
        const tag = fullMatch.trim();
        parts.push(
          <span
            key={key}
            className="inline-block px-1.5 py-0.2 rounded text-[11px] font-medium bg-accent/15 text-accent border border-accent/25"
          >
            {tag}
          </span>
        );
      }

      lastIndex = match.index + fullMatch.length;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts;
  };

  // Построчный парсинг блоков
  const blocks: React.ReactNode[] = [];
  let inList = false;
  let listItems: React.ReactNode[] = [];

  let inOrderedList = false;
  let orderedItems: React.ReactNode[] = [];

  let inTable = false;
  let tableRows: string[] = [];

  const flushUnorderedList = () => {
    if (inList && listItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${blocks.length}`}
          className="space-y-1.5 pl-5 list-disc text-xs text-text-normal marker:text-accent"
        >
          {listItems}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };

  const flushOrderedList = () => {
    if (inOrderedList && orderedItems.length > 0) {
      blocks.push(
        <ol
          key={`ol-${blocks.length}`}
          className="space-y-1.5 pl-5 list-decimal text-xs text-text-normal marker:text-accent font-medium"
        >
          {orderedItems}
        </ol>
      );
      orderedItems = [];
      inOrderedList = false;
    }
  };

  const flushTable = () => {
    if (inTable && tableRows.length > 0) {
      const headerRow = tableRows[0];
      const hasDelimiter = tableRows.length > 1 && /^\|?[\s-:]+\|[\s-:|]*$/.test(tableRows[1].trim());
      const bodyRows = hasDelimiter ? tableRows.slice(2) : tableRows.slice(1);

      const parseCells = (rowText: string) => {
        let trimmed = rowText.trim();
        if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
        if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
        return trimmed.split('|').map((c) => c.trim());
      };

      const headerCells = parseCells(headerRow);

      blocks.push(
        <div key={`table-${blocks.length}`} className="overflow-x-auto my-3">
          <table className="w-full text-xs border-collapse border border-border-subtle rounded-xl overflow-hidden">
            <thead className="bg-bg-secondary border-b border-border-subtle">
              <tr>
                {headerCells.map((cell, cIdx) => (
                  <th
                    key={cIdx}
                    className="px-3 py-2 text-left font-semibold text-text-normal border-r border-border-subtle last:border-r-0"
                  >
                    {parseInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {bodyRows.map((r, rIdx) => {
                const cells = parseCells(r);
                return (
                  <tr key={rIdx} className="hover:bg-bg-hover/50 transition">
                    {cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 text-text-muted border-r border-border-subtle last:border-r-0"
                      >
                        {parseInline(cell)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );

      tableRows = [];
      inTable = false;
    }
  };

  const flushAllLists = () => {
    flushUnorderedList();
    flushOrderedList();
    flushTable();
  };

  let inCodeBlock = false;
  let codeBlockLang = '';
  let codeBlockLines: string[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const trimmed = line.trim();

    // Блоки кода ``` ... ```
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        // Закрытие блока кода
        blocks.push(
          <div
            key={`code-${idx}`}
            className="my-3 rounded-xl bg-bg-secondary/80 border border-border-subtle overflow-hidden"
          >
            {codeBlockLang && (
              <div className="px-3 py-1 bg-bg-primary/50 text-[10px] font-mono text-text-muted border-b border-border-subtle">
                {codeBlockLang}
              </div>
            )}
            <pre className="p-3 text-xs font-mono overflow-x-auto text-text-normal whitespace-pre">
              <code>{codeBlockLines.join('\n')}</code>
            </pre>
          </div>
        );
        inCodeBlock = false;
        codeBlockLines = [];
        codeBlockLang = '';
      } else {
        flushAllLists();
        inCodeBlock = true;
        codeBlockLang = trimmed.slice(3).trim();
        codeBlockLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      // Внутри блока кода сохраняем любые символы (-, *, 1., |, +, -) без преобразования в списки или таблицы
      codeBlockLines.push(line);
      continue;
    }

    // Таблицы markdown (| col1 | col2 |)
    const isTableRow = /^\|(.+)\|$/.test(trimmed);
    if (isTableRow) {
      flushUnorderedList();
      flushOrderedList();
      inTable = true;
      tableRows.push(trimmed);
      continue;
    } else if (inTable) {
      flushTable();
    }

    // Горизонтальный разделитель ---
    if (/^---{3,}$/.test(trimmed)) {
      flushAllLists();
      blocks.push(<hr key={idx} className="my-4 border-border-subtle" />);
      continue;
    }

    // Заголовки
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushAllLists();
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const parsedText = parseInline(text);

      if (level === 1) {
        blocks.push(
          <h1
            key={idx}
            className="text-xl font-bold text-text-normal mt-5 mb-2 pb-1.5 border-b border-border-subtle"
          >
            {parsedText}
          </h1>
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={idx}
            className="text-base font-semibold text-text-normal mt-4 mb-2"
          >
            {parsedText}
          </h2>
        );
      } else {
        blocks.push(
          <h3
            key={idx}
            className="text-sm font-semibold text-text-normal mt-3 mb-1"
          >
            {parsedText}
          </h3>
        );
      }
      continue;
    }

    // Цитата / Выноска (> Цитата)
    if (line.startsWith('>')) {
      flushAllLists();
      const quoteText = line.replace(/^>\s?/, '');
      blocks.push(
        <blockquote
          key={idx}
          className="my-2.5 pl-3.5 py-1 border-l-2 border-accent bg-bg-primary/40 rounded-r-lg text-xs italic text-text-muted"
        >
          {parseInline(quoteText)}
        </blockquote>
      );
      continue;
    }

    // Нумерованные списки (1. пункт)
    const orderedListMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (orderedListMatch) {
      flushUnorderedList();
      flushTable();
      inOrderedList = true;
      const indent = orderedListMatch[1].length;
      const itemText = orderedListMatch[3];
      orderedItems.push(
        <li key={idx} className={`leading-relaxed ${indent > 0 ? 'ml-4' : ''}`}>
          {parseInline(itemText)}
        </li>
      );
      continue;
    }

    // Маркированные списки (- пункт или * пункт)
    const listMatch = line.match(/^(\s*)[-*]\s+(.+)$/);
    if (listMatch) {
      flushOrderedList();
      flushTable();
      inList = true;
      const indent = listMatch[1].length;
      const itemText = listMatch[2];
      listItems.push(
        <li key={idx} className={`leading-relaxed ${indent > 0 ? 'ml-4' : ''}`}>
          {parseInline(itemText)}
        </li>
      );
      continue;
    }

    // Пустая строка
    if (!trimmed) {
      flushAllLists();
      continue;
    }

    // Обычный абзац текста
    flushAllLists();
    blocks.push(
      <p key={idx} className="text-xs text-text-normal leading-relaxed my-1.5">
        {parseInline(line)}
      </p>
    );
  }

  flushAllLists();

  // Если был незакрытый блок кода
  if (inCodeBlock && codeBlockLines.length > 0) {
    blocks.push(
      <div
        key="unclosed-code"
        className="my-3 rounded-xl bg-bg-secondary/80 border border-border-subtle overflow-hidden"
      >
        <pre className="p-3 text-xs font-mono overflow-x-auto text-text-normal whitespace-pre">
          <code>{codeBlockLines.join('\n')}</code>
        </pre>
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {showModeToggle && (
        <div className="flex items-center justify-end pb-2">
          <div className="flex items-center bg-bg-secondary p-0.5 rounded-lg border border-border-subtle text-[11px]">
            <button
              type="button"
              onClick={() => setInternalMode('rendered')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent text-white font-medium shadow-sm transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Просмотр</span>
            </button>
            <button
              type="button"
              onClick={() => setInternalMode('code')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-text-muted hover:text-text-normal transition"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Код</span>
            </button>
          </div>
        </div>
      )}
      {blocks}
    </div>
  );
}
