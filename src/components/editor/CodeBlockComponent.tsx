import React, { useState, useEffect } from 'react';
import { NodeViewWrapper, NodeViewContent, type NodeViewProps } from '@tiptap/react';
import { Copy, Check, Eye, Code2, AlertTriangle } from 'lucide-react';

export const SUPPORTED_LANGUAGES = [
  { label: 'TypeScript', value: 'typescript' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'Python', value: 'python' },
  { label: 'HTML / XML', value: 'html' },
  { label: 'CSS', value: 'css' },
  { label: 'JSON', value: 'json' },
  { label: 'Bash / Shell', value: 'bash' },
  { label: 'SQL', value: 'sql' },
  { label: 'Rust', value: 'rust' },
  { label: 'Go', value: 'go' },
  { label: 'C++', value: 'cpp' },
  { label: 'Markdown', value: 'markdown' },
  { label: 'Mermaid', value: 'mermaid' },
] as const;

let mermaidCounter = 0;

function cleanMermaidCode(text: string): string {
  return text
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/^\s*```(?:mermaid)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export const CodeBlockComponent: React.FC<NodeViewProps> = ({
  node,
  updateAttributes,
}) => {
  const [copied, setCopied] = useState(false);
  const [showDiagram, setShowDiagram] = useState(true);
  const [mermaidSvg, setMermaidSvg] = useState<string>('');
  const [mermaidError, setMermaidError] = useState<string | null>(null);
  const [isRenderingMermaid, setIsRenderingMermaid] = useState(false);

  const language = node.attrs.language || 'plaintext';
  const isMermaid = language.toLowerCase() === 'mermaid';

  // Копирование кода в буфер
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const clean = unescapeHtml(node.textContent);
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  // Рендеринг диаграммы Mermaid
  useEffect(() => {
    if (!isMermaid) {
      setMermaidSvg('');
      setMermaidError(null);
      return;
    }

    const rawText = node.textContent;
    const code = cleanMermaidCode(rawText);
    if (!code) {
      setMermaidSvg('');
      setMermaidError(null);
      return;
    }

    let isMounted = true;
    setIsRenderingMermaid(true);

    const renderDiagram = async () => {
      try {
        const mermaid = (window as unknown as { mermaid?: {
          initialize: (config: Record<string, unknown>) => void;
          render: (id: string, text: string) => Promise<{ svg: string }>;
        } }).mermaid;

        if (!mermaid) {
          throw new Error('Библиотека Mermaid загружается...');
        }

        const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'default',
          securityLevel: 'loose',
          fontFamily: 'Inter, system-ui, sans-serif',
        });

        const diagramId = `mizu-mermaid-${++mermaidCounter}`;
        const { svg } = await mermaid.render(diagramId, code);

        if (isMounted) {
          setMermaidSvg(svg);
          setMermaidError(null);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : String(err);
          setMermaidError(msg.replace(/^Error:\s*/, ''));
        }
      } finally {
        if (isMounted) {
          setIsRenderingMermaid(false);
        }
      }
    };

    const timer = setTimeout(renderDiagram, 100);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [node.textContent, isMermaid]);

  return (
    <NodeViewWrapper className="mizu-codeblock-wrapper my-2.5 rounded-xl border border-border-subtle bg-bg-secondary overflow-hidden shadow-sm">
      {/* Лаконичный минималистичный заголовок */}
      <div
        contentEditable={false}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex items-center justify-between px-3 py-1.5 bg-bg-elevated/70 border-b border-border-subtle/80 text-xs select-none"
      >
        <div className="flex items-center gap-2">
          {/* Селектор языка */}
          <select
            value={language}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              updateAttributes({ language: e.target.value });
            }}
            className="bg-transparent hover:bg-bg-hover text-text-muted hover:text-text-normal font-mono text-xs rounded px-1.5 py-0.5 outline-none cursor-pointer border border-transparent hover:border-border-subtle transition font-medium"
          >
            <option value="plaintext">текст</option>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>

          {/* Переключатель для Mermaid */}
          {isMermaid && (
            <div className="flex items-center bg-bg-primary/80 rounded p-0.5 border border-border-subtle text-[11px]">
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDiagram(true);
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded transition ${
                  showDiagram
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Диаграмма</span>
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDiagram(false);
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded transition ${
                  !showDiagram
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Код</span>
              </button>
            </div>
          )}
        </div>

        {/* Кнопка копирования */}
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-0.5 rounded text-text-muted hover:text-text-normal hover:bg-bg-hover transition text-[11px]"
          title="Скопировать содержимое"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Скопировано</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Копировать</span>
            </>
          )}
        </button>
      </div>

      {/* Отрендеренная диаграмма Mermaid (если режим диаграммы активен) */}
      {isMermaid && showDiagram && (
        <div
          contentEditable={false}
          className="p-4 bg-bg-primary/40 flex flex-col items-center justify-center min-h-[100px] border-b border-border-subtle/50"
        >
          {isRenderingMermaid && !mermaidSvg ? (
            <div className="text-xs text-text-muted flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
              Отрисовка диаграммы...
            </div>
          ) : mermaidError ? (
            <div className="w-full p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Ошибка синтаксиса Mermaid:</span>
              </div>
              <pre className="text-[11px] font-mono text-red-300 overflow-x-auto whitespace-pre-wrap">
                {mermaidError}
              </pre>
              <button
                type="button"
                onClick={() => setShowDiagram(false)}
                className="self-start text-[11px] text-accent hover:underline font-medium mt-1"
              >
                Редактировать код диаграммы →
              </button>
            </div>
          ) : mermaidSvg ? (
            <div
              className="mizu-mermaid-svg-container w-full flex justify-center overflow-x-auto cursor-pointer"
              onClick={() => setShowDiagram(false)}
              title="Кликните для редактирования кода"
              dangerouslySetInnerHTML={{ __html: mermaidSvg }}
            />
          ) : (
            <div
              className="text-xs text-text-muted cursor-pointer hover:text-accent transition"
              onClick={() => setShowDiagram(false)}
            >
              Диаграмма пуста. Нажмите для ввода кода.
            </div>
          )}
        </div>
      )}

      {/* Поле кода: напрямую NodeViewContent as="pre", кликабельно на 100% площади */}
      <NodeViewContent
        as="pre"
        className={`p-3 m-0 bg-transparent font-mono text-xs md:text-sm text-text-normal outline-none overflow-x-auto leading-relaxed cursor-text ${
          isMermaid && showDiagram ? 'hidden' : 'block'
        }`}
      />
    </NodeViewWrapper>
  );
};
