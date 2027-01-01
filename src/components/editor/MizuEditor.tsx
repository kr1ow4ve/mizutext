import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { useEditor, EditorContent, ReactNodeViewRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import CodeBlock from '@tiptap/extension-code-block';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import { Markdown } from 'tiptap-markdown';
import {
  Link2,
  Search,
  X,
  ChevronUp,
  ChevronDown,
  Trash2,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Table as TableIcon,
  Code2,
  Sigma,
  GitFork,
  Image as ImageIcon,
  ExternalLink,
  MessageSquareQuote,
  Minus,
} from 'lucide-react';
import { WikiLinkExtension } from './WikiLinkExtension';
import { CodeBlockComponent } from './CodeBlockComponent';
import { ImageExtension } from './ImageExtension';
import { SlashCommandMenu, type SlashCommandItem } from './SlashCommandMenu';
import { MediaModal, type MediaType } from './MediaModal';
import { useNotesStore } from '../../store/useNotesStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { Note } from '../../types/note';

export interface MizuEditorRef {
  toggleFind: () => void;
  openFind: (initialQuery?: string) => void;
  insertTable: (rows?: number, cols?: number) => void;
  insertHighlight: (colorCode?: string) => void;
  insertStrike: () => void;
  insertUnderline: () => void;
  insertWikiLink: () => void;
  insertBlockquote: () => void;
  insertQuoteLink: () => void;
  insertTaskList: () => void;
  openMediaModal: (type?: MediaType) => void;
  insertCodeBlock: (language?: string) => void;
  insertMermaidDiagram: () => void;
  insertMathBlock: () => void;
}

export interface MizuEditorProps {
  noteId: string;
  title: string;
  initialMarkdown: string;
  onChange?: (targetNoteId: string, markdown: string) => void;
  onTitleChange?: (targetNoteId: string, newTitle: string) => void;
  readOnly?: boolean;
}

function cleanWikiLinksMarkdown(md?: string | null): string {
  return (md || '').replace(/\\\[\\\[/g, '[[').replace(/\\\]\\\]/g, ']]');
}

function extractBodyWithoutTitle(markdown?: string | null, currentTitle?: string): string {
  const safeMd = markdown || '';
  const lines = safeMd.split('\n');
  const firstLine = lines[0]?.trim() ?? '';
  if (firstLine.startsWith('# ')) {
    const headingText = firstLine.replace(/^#+\s*/, '').trim();
    if (headingText.toLowerCase() === (currentTitle || '').trim().toLowerCase()) {
      return lines.slice(1).join('\n').replace(/^\n+/, '');
    }
  }
  return safeMd;
}

export const MizuEditor = forwardRef<MizuEditorRef, MizuEditorProps>(function MizuEditor(
  { noteId, title, initialMarkdown, onChange, onTitleChange, readOnly = false },
  ref
) {
  const { notes, openOrCreateNoteByTitle } = useNotesStore();
  const { editorMode } = useSettingsStore();
  const [wikiSuggestQuery, setWikiSuggestQuery] = useState<string | null>(null);
  const [quoteSourceNote, setQuoteSourceNote] = useState<Note | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Оптимизация производительности: дебаунс сериализации AST и отслеживание последнего сохраненного состояния
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleCallbackRef = useRef<any>(null);
  const rafCoordsRef = useRef<number | null>(null);
  const hasPendingEditsRef = useRef<boolean>(false);
  const lastDispatchedMarkdownRef = useRef<string>(initialMarkdown);
  const lastNoteIdRef = useRef<string>(noteId);
  const noteIdRef = useRef<string>(noteId);
  noteIdRef.current = noteId;
  const titleRef = useRef(title);
  titleRef.current = title;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onTitleChangeRef = useRef(onTitleChange);
  onTitleChangeRef.current = onTitleChange;

  // Состояние поиска внутри заметки (Ctrl+F)
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const findInputRef = useRef<HTMLInputElement>(null);

  // Состояние меню быстрых команд (/)
  const [slashCommandState, setSlashCommandState] = useState<{
    query: string;
    position: { top: number; left: number };
    range: { from: number; to: number };
  } | null>(null);

  // Состояние модального окна мультимедиа
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaDefaultType, setMediaDefaultType] = useState<MediaType>('image');

  // Лайтбокс для просмотра увеличенных картинок
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const initialBody = extractBodyWithoutTitle(initialMarkdown, title);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false, // Заменяем стандартный блок на наш кастомный с подсветкой и Mermaid
      }),
      CodeBlock.extend({
        addNodeView() {
          return ReactNodeViewRenderer(CodeBlockComponent);
        },
      }).configure({
        HTMLAttributes: {
          class: 'mizu-code-block',
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'mizu-table',
        },
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: 'Нажмите / для команд, > для цитаты, [[ для ссылки, ==текст== для маркера, $math$ для формул...',
      }),
      ImageExtension,
      Markdown.configure({
        html: true,
        transformPastedText: true,
        transformCopiedText: true,
      }),
      WikiLinkExtension.configure({
        onNavigateToNote: (targetTitle, quotedText) => {
          openOrCreateNoteByTitle(targetTitle, quotedText);
        },
      }),
    ],
    content: initialBody,
    onUpdate: ({ editor }) => {
      // Помечаем наличие локальных изменений для защиты от перезатирания облаком
      hasPendingEditsRef.current = true;

      // Дебаунс сериализации Markdown (300мс) + requestIdleCallback,
      // чтобы полностью исключить фризы основного потока при вводе и на паузах
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (idleCallbackRef.current !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleCallbackRef.current);
        idleCallbackRef.current = null;
      }

      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        if (!editor || editor.isDestroyed) return;

        const serializeAndDispatch = () => {
          idleCallbackRef.current = null;
          if (!editor || editor.isDestroyed) return;
          try {
            const rawMd = editor.storage.markdown?.getMarkdown();
            if (typeof rawMd !== 'string') return;
            const cleanedBody = cleanWikiLinksMarkdown(rawMd);
            const safeTitle = titleRef.current.trim() || 'Без названия';
            const fullMarkdown = `# ${safeTitle}\n\n${cleanedBody}`;
            lastDispatchedMarkdownRef.current = fullMarkdown;
            hasPendingEditsRef.current = false;
            onChangeRef.current?.(noteIdRef.current, fullMarkdown);
          } catch {
            // Игнорируем в случае демонтирования редактора
          }
        };

        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          idleCallbackRef.current = (window as any).requestIdleCallback(serializeAndDispatch, { timeout: 600 });
        } else {
          serializeAndDispatch();
        }
      }, 300);

      const { from } = editor.state.selection;
      const textBefore = editor.state.doc.textBetween(Math.max(0, from - 60), from, '\n');

      // Автодополнение при вводе [[
      const openBracketMatch = textBefore.match(/\[\[([^\]]*)$/);
      if (openBracketMatch) {
        setWikiSuggestQuery(openBracketMatch[1]);
      } else {
        setWikiSuggestQuery((prev) => (prev !== null ? null : prev));
        setQuoteSourceNote((prev) => (prev !== null ? null : prev));
      }

      // Открытие меню быстрых команд при вводе /
      const slashMatch = textBefore.match(/(?:^|\s)\/([a-zA-Zа-яА-ЯёЁ0-9_-]*)$/);
      if (slashMatch) {
        const query = slashMatch[1];
        const slashStart = from - query.length - 1;

        setSlashCommandState((prev) => {
          // Если меню уже открыто для текущей позиции слэша, обновляем только query
          // без повторного вызова coordsAtPos (устраняет forced layout thrashing на каждый символ)
          if (prev && prev.range.from === slashStart) {
            return {
              ...prev,
              query,
              range: { from: slashStart, to: from },
            };
          }

          // Первичное открытие слэш-меню: откладываем coordsAtPos в requestAnimationFrame,
          // чтобы не блокировать текущий кадр ввода
          if (rafCoordsRef.current) {
            cancelAnimationFrame(rafCoordsRef.current);
          }
          rafCoordsRef.current = requestAnimationFrame(() => {
            rafCoordsRef.current = null;
            if (!editor || editor.isDestroyed) return;
            try {
              const coords = editor.view.coordsAtPos(slashStart);
              setSlashCommandState({
                query,
                position: { top: coords.bottom, left: coords.left },
                range: { from: slashStart, to: from },
              });
            } catch {
              // Игнорируем в случае изменения DOM
            }
          });

          return prev;
        });
      } else {
        if (rafCoordsRef.current) {
          cancelAnimationFrame(rafCoordsRef.current);
          rafCoordsRef.current = null;
        }
        setSlashCommandState((prev) => (prev !== null ? null : prev));
      }
    },
    onBlur: () => {
      // Атомарный сброс отложенных изменений при потере фокуса
      flushPendingChanges();
    },
    editable: editorMode !== 'reading' && !readOnly,
  });

  // Выполнение выбранной слэш-команды
  const executeSlashCommand = (action: () => void) => {
    if (slashCommandState && editor) {
      editor.chain().focus().deleteRange(slashCommandState.range).run();
    }
    setSlashCommandState(null);
    action();
  };

  // Элементы меню слэш-команд
  const slashItems: SlashCommandItem[] = [
    {
      id: 'h1',
      title: 'Заголовок 1 (H1)',
      description: 'Основной заголовок первого уровня',
      icon: Heading1,
      keywords: ['h1', 'заголовок', 'heading', 'title'],
      category: 'Блоки текста',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleHeading({ level: 1 }).run()),
    },
    {
      id: 'h2',
      title: 'Заголовок 2 (H2)',
      description: 'Подзаголовок второго уровня',
      icon: Heading2,
      keywords: ['h2', 'подзаголовок', 'heading'],
      category: 'Блоки текста',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleHeading({ level: 2 }).run()),
    },
    {
      id: 'h3',
      title: 'Заголовок 3 (H3)',
      description: 'Малый заголовок подраздела',
      icon: Heading3,
      keywords: ['h3', 'заголовок', 'sub'],
      category: 'Блоки текста',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleHeading({ level: 3 }).run()),
    },
    {
      id: 'bullet-list',
      title: 'Маркированный список',
      description: 'Простой список с буллетами',
      icon: List,
      keywords: ['list', 'список', 'ul', 'bullet'],
      category: 'Списки',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleBulletList().run()),
    },
    {
      id: 'ordered-list',
      title: 'Нумерованный список',
      description: 'Порядковый список (1, 2, 3...)',
      icon: ListOrdered,
      keywords: ['numbered', 'нумерованный', 'ol', '1'],
      category: 'Списки',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleOrderedList().run()),
    },
    {
      id: 'task-list',
      title: 'Список задач (Чеклист)',
      description: 'Интерактивные чекбоксы для дел',
      icon: CheckSquare,
      keywords: ['todo', 'чеклист', 'task', 'задачи'],
      category: 'Списки',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleTaskList().run()),
    },
    {
      id: 'blockquote',
      title: 'Цитата',
      description: 'Блок с боковой акцентной полосой >',
      icon: Quote,
      keywords: ['quote', 'цитата', 'выноска', '>'],
      category: 'Блоки текста',
      action: () => executeSlashCommand(() => editor?.chain().focus().toggleBlockquote().run()),
    },
    {
      id: 'table',
      title: 'Таблица',
      description: 'Таблица 3x3 с заголовком',
      icon: TableIcon,
      keywords: ['table', 'таблица', 'grid'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()),
    },
    {
      id: 'code-block',
      title: 'Блок кода',
      description: 'Подсветка синтаксиса TS, Python, SQL и др.',
      icon: Code2,
      keywords: ['code', 'код', 'typescript', 'python', 'sql', 'bash', 'js'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => editor?.chain().focus().setCodeBlock({ language: 'typescript' }).run()),
    },
    {
      id: 'mermaid',
      title: 'Диаграмма Mermaid',
      description: 'Блок-схема или граф визуализации',
      icon: GitFork,
      keywords: ['mermaid', 'диаграмма', 'схема', 'flowchart', 'graph'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => {
        editor?.chain().focus().setCodeBlock({ language: 'mermaid' }).insertContent('graph TD\n  A[Начало] --> B{Условие}\n  B -->|Да| C[Успех]\n  B -->|Нет| D[Повтор]').run();
      }),
    },
    {
      id: 'latex-block',
      title: 'Формула LaTeX (Блок)',
      description: 'Математическая формула KaTeX $$...$$',
      icon: Sigma,
      keywords: ['math', 'latex', 'katex', 'формула', 'математика'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => {
        editor?.chain().focus().insertContent('$$\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}$$ ').run();
      }),
    },
    {
      id: 'media',
      title: 'Мультимедиа',
      description: 'Вставить картинку, аудио или видео',
      icon: ImageIcon,
      keywords: ['image', 'photo', 'picture', 'картинка', 'фото', 'видео', 'аудио', 'media'],
      category: 'Медиа',
      action: () => executeSlashCommand(() => {
        setMediaDefaultType('image');
        setMediaModalOpen(true);
      }),
    },
    {
      id: 'link-preview',
      title: 'Предпросмотр ссылки (/p/)',
      description: 'Встроить YouTube видео или карточку сайта',
      icon: ExternalLink,
      keywords: ['preview', 'ссылка', 'link', 'embed', 'url', 'p', 'youtube', 'ютуб'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => {
        editor?.chain().focus().insertContent('/p/https://www.youtube.com/watch?v=dQw4w9WgXcQ ').run();
      }),
    },
    {
      id: 'quote-link',
      title: 'Цитата из заметки (/q/)',
      description: 'Выноска с обратной ссылкой [[/q/...]]',
      icon: MessageSquareQuote,
      keywords: ['quote', 'цитата', 'выноска', 'q'],
      category: 'Продвинутое',
      action: () => executeSlashCommand(() => {
        editor?.chain().focus().insertContent('[[/q/Важная мысль]] ').run();
      }),
    },
    {
      id: 'divider',
      title: 'Разделитель',
      description: 'Горизонтальная черта ---',
      icon: Minus,
      keywords: ['divider', 'line', 'линия', 'hr', '---'],
      category: 'Блоки текста',
      action: () => executeSlashCommand(() => editor?.chain().focus().setHorizontalRule().run()),
    },
  ];

  // Drag and drop загрузка медиафайлов прямо в редактор
  const handleDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    const file = e.dataTransfer.files?.[0];
    if (!file || !editor) return;

    e.preventDefault();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const name = file.name.replace(/\.[^/.]+$/, '');
        if (file.type.startsWith('image/')) {
          editor.chain().focus().insertContent(`\n![${name}](${dataUrl})\n\n`).run();
        } else if (file.type.startsWith('audio/')) {
          editor.chain().focus().insertContent(`\n<audio controls src="${dataUrl}" class="mizu-media-audio" title="${name}"></audio>\n\n`).run();
        } else if (file.type.startsWith('video/')) {
          editor.chain().focus().insertContent(`\n<video controls src="${dataUrl}" class="mizu-media-video" title="${name}"></video>\n\n`).run();
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Клик по картинкам в тексте открывает полноразмерный просмотр
  const handleEditorClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' && target.getAttribute('src')) {
      const src = target.getAttribute('src')!;
      if (!src.includes('favicons?domain=')) {
        setLightboxSrc(src);
      }
    }
  };

  // Экспортируем методы форматирования и поиска наружу
  useImperativeHandle(ref, () => ({
    toggleFind: () => {
      setIsFindOpen((prev) => {
        const next = !prev;
        if (next) {
          setTimeout(() => findInputRef.current?.focus(), 50);
        }
        return next;
      });
    },

    openFind: (initialQuery?: string) => {
      setIsFindOpen(true);
      if (initialQuery !== undefined) {
        setSearchQuery(initialQuery);
      }
      setTimeout(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }, 50);
    },

    insertTable: (rows = 3, cols = 3) => {
      if (!editor) return;
      editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    },

    insertHighlight: (colorCode = '') => {
      if (!editor) return;
      const { from, to, empty } = editor.state.selection;
      const prefix = colorCode ? `==/${colorCode}/` : '==';
      if (empty) {
        editor.chain().focus().insertContent(`${prefix}текст==`).run();
      } else {
        const selected = editor.state.doc.textBetween(from, to);
        editor.chain().focus().insertContentAt({ from, to }, `${prefix}${selected}==`).run();
      }
    },

    insertStrike: () => {
      if (!editor) return;
      const { from, to, empty } = editor.state.selection;
      if (empty) {
        editor.chain().focus().insertContent('~~текст~~').run();
      } else {
        const selected = editor.state.doc.textBetween(from, to);
        editor.chain().focus().insertContentAt({ from, to }, `~~${selected}~~`).run();
      }
    },

    insertUnderline: () => {
      if (!editor) return;
      const { from, to, empty } = editor.state.selection;
      if (empty) {
        editor.chain().focus().insertContent('<u>текст</u>').run();
      } else {
        const selected = editor.state.doc.textBetween(from, to);
        editor.chain().focus().insertContentAt({ from, to }, `<u>${selected}</u>`).run();
      }
    },

    insertWikiLink: () => {
      if (!editor) return;
      editor.chain().focus().insertContent('[[').run();
    },

    insertBlockquote: () => {
      if (!editor) return;
      editor.chain().focus().toggleBlockquote().run();
    },

    insertQuoteLink: () => {
      if (!editor) return;
      editor.chain().focus().insertContent('[[/q/Текст цитаты]] ').run();
    },

    insertTaskList: () => {
      if (!editor) return;
      editor.chain().focus().toggleTaskList().run();
    },

    openMediaModal: (type = 'image') => {
      setMediaDefaultType(type);
      setMediaModalOpen(true);
    },

    insertCodeBlock: (lang = 'typescript') => {
      if (!editor) return;
      editor.chain().focus().setCodeBlock({ language: lang }).run();
    },

    insertMermaidDiagram: () => {
      if (!editor) return;
      editor
        .chain()
        .focus()
        .setCodeBlock({ language: 'mermaid' })
        .insertContent('graph TD\n  A[Начало] --> B[Процесс]\n  B --> C[Конец]')
        .run();
    },

    insertMathBlock: () => {
      if (!editor) return;
      editor.chain().focus().insertContent('$$\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}$$ ').run();
    },
  }));

  const flushPendingChanges = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (idleCallbackRef.current !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
      (window as any).cancelIdleCallback(idleCallbackRef.current);
      idleCallbackRef.current = null;
    }
    if (rafCoordsRef.current) {
      cancelAnimationFrame(rafCoordsRef.current);
      rafCoordsRef.current = null;
    }
    if (!editor || editor.isDestroyed) return;
    try {
      const rawMd = editor.storage.markdown?.getMarkdown();
      if (typeof rawMd !== 'string') return;
      const cleanedBody = cleanWikiLinksMarkdown(rawMd);
      const safeTitle = titleRef.current.trim() || 'Без названия';
      const fullMarkdown = `# ${safeTitle}\n\n${cleanedBody}`;
      if (fullMarkdown !== lastDispatchedMarkdownRef.current) {
        lastDispatchedMarkdownRef.current = fullMarkdown;
        hasPendingEditsRef.current = false;
        onChangeRef.current?.(noteIdRef.current, fullMarkdown);
      }
    } catch {
      // Игнорируем в случае демонтирования
    }
  };

  // Сброс отложенных изменений при размонтировании компонента
  useEffect(() => {
    return () => {
      flushPendingChanges();
    };
  }, [editor]);

  // Обновление контента при переключении заметки или Realtime обновлении
  useEffect(() => {
    if (!editor) return;

    // Переключение на другую заметку
    if (lastNoteIdRef.current !== noteId) {
      flushPendingChanges();
      lastNoteIdRef.current = noteId;
      lastDispatchedMarkdownRef.current = initialMarkdown;
      hasPendingEditsRef.current = false;
      const nextBody = extractBodyWithoutTitle(initialMarkdown, title);
      editor.commands.setContent(nextBody);
      setWikiSuggestQuery(null);
      setQuoteSourceNote(null);
      setSlashCommandState(null);
      return;
    }

    // Защита от перезатирания облаком: если есть несохраненные локальные правки в буфере,
    // категорически запрещено перезаписывать редактор входящим initialMarkdown
    if (hasPendingEditsRef.current) {
      return;
    }

    // Если редактор в фокусе, не запускаем тяжелую сериализацию AST во время ввода
    if (editor.isFocused) {
      return;
    }

    // Если входящий initialMarkdown порожден текущим редактором, повторная сериализация не требуется
    if (initialMarkdown === lastDispatchedMarkdownRef.current) {
      return;
    }

    const nextBody = extractBodyWithoutTitle(initialMarkdown, title);
    const currentBody = cleanWikiLinksMarkdown(editor.storage.markdown.getMarkdown());
    if (nextBody.trim() !== currentBody.trim()) {
      editor.commands.setContent(nextBody);
      lastDispatchedMarkdownRef.current = initialMarkdown;
      setWikiSuggestQuery(null);
      setQuoteSourceNote(null);
      setSlashCommandState(null);
    }
  }, [noteId, initialMarkdown, title, editor]);

  // Синхронизация режима редактирования
  useEffect(() => {
    if (!editor) return;
    const shouldBeEditable = editorMode !== 'reading' && !readOnly;
    if (editor.isEditable !== shouldBeEditable) {
      editor.setEditable(shouldBeEditable);
    }
    editor.view.dispatch(editor.state.tr.setMeta('mizu-mode-update', true));
  }, [editor, editorMode, readOnly]);

  // Поиск в заметке
  useEffect(() => {
    if (!searchQuery.trim() || !editor) {
      setMatchCount(0);
      setCurrentMatchIndex(0);
      return;
    }

    const text = editor.state.doc.textContent.toLowerCase();
    const q = searchQuery.toLowerCase();
    let count = 0;
    let pos = text.indexOf(q);
    while (pos !== -1) {
      count++;
      pos = text.indexOf(q, pos + q.length);
    }
    setMatchCount(count);
    setCurrentMatchIndex(count > 0 ? 1 : 0);
  }, [searchQuery, editor]);

  const insertWikiToken = (token: string) => {
    if (!editor) return;
    const { from } = editor.state.selection;
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 60), from, '\n');
    const openIndex = textBefore.lastIndexOf('[[');
    if (openIndex !== -1) {
      const deleteFrom = from - (textBefore.length - openIndex);
      editor.chain().focus().deleteRange({ from: deleteFrom, to: from }).insertContent(`[[${token}]] `).run();
    } else {
      editor.chain().focus().insertContent(`[[${token}]] `).run();
    }
    setWikiSuggestQuery(null);
    setQuoteSourceNote(null);
  };

  const filteredNotes = notes.filter((n) => {
    if (!wikiSuggestQuery) return true;
    return n.title.toLowerCase().includes(wikiSuggestQuery.toLowerCase());
  });

  return (
    <div
      className="max-w-[740px] mx-auto px-4 md:px-8 py-6 relative"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={handleEditorClick}
    >
      {/* Панель поиска по заметке (Ctrl+F) */}
      {isFindOpen && (
        <div className="sticky top-2 z-30 mb-4 p-2 rounded-xl bg-bg-secondary/95 backdrop-blur-md border border-border-subtle shadow-xl flex items-center gap-2 text-xs dropdown-anim">
          <Search className="w-3.5 h-3.5 text-accent shrink-0 ml-1" />
          <input
            ref={findInputRef}
            type="text"
            placeholder="Найти в тексте..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-text-normal placeholder-text-muted outline-none text-xs"
          />
          {matchCount > 0 && (
            <span className="text-[11px] text-text-muted shrink-0 font-mono">
              {currentMatchIndex} из {matchCount}
            </span>
          )}
          <button
            onClick={() => setCurrentMatchIndex((prev) => (prev > 1 ? prev - 1 : matchCount))}
            disabled={matchCount === 0}
            className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-text-normal transition disabled:opacity-40"
            title="Предыдущее совпадение"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setCurrentMatchIndex((prev) => (prev < matchCount ? prev + 1 : 1))}
            disabled={matchCount === 0}
            className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-text-normal transition disabled:opacity-40"
            title="Следующее совпадение"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setIsFindOpen(false);
              setSearchQuery('');
            }}
            className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-text-normal transition ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Поле редактирования заголовка */}
      <input
        ref={titleInputRef}
        type="text"
        value={title}
        disabled={editorMode === 'reading' || readOnly}
        onChange={(e) => onTitleChangeRef.current?.(noteIdRef.current, e.target.value)}
        placeholder="Заголовок заметки..."
        className="w-full text-2xl md:text-3xl font-bold bg-transparent text-text-normal placeholder-text-muted outline-none mb-6 pb-2 border-b border-transparent focus:border-border-subtle transition font-editor"
      />

      {/* Панель управления таблицей */}
      {editor && editor.isActive('table') && editorMode !== 'reading' && (
        <div className="sticky top-0 z-20 mb-3 p-1.5 rounded-xl bg-bg-secondary/95 backdrop-blur-md border border-border-subtle shadow-md flex items-center gap-1 text-xs select-none">
          <span className="text-[11px] font-semibold text-text-muted px-2">Таблица:</span>
          <button
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="px-2 py-1 rounded-md hover:bg-bg-hover text-text-normal text-xs transition"
          >
            + Строка ↓
          </button>
          <button
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="px-2 py-1 rounded-md hover:bg-bg-hover text-text-normal text-xs transition"
          >
            + Колонка →
          </button>
          <div className="w-[1px] h-3.5 bg-border-subtle mx-0.5" />
          <button
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="px-2 py-1 rounded-md hover:bg-red-500/10 text-text-muted hover:text-red-400 text-xs transition"
          >
            - Строка
          </button>
          <button
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="px-2 py-1 rounded-md hover:bg-red-500/10 text-text-muted hover:text-red-400 text-xs transition"
          >
            - Колонка
          </button>
          <div className="w-[1px] h-3.5 bg-border-subtle mx-0.5" />
          <button
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
            className="px-2 py-1 rounded-md hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs transition"
          >
            Заголовок
          </button>
          <button
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="p-1 rounded-md hover:bg-red-500/20 text-red-400 transition ml-auto"
            title="Удалить таблицу"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Основное поле редактора ProseMirror */}
      <div
        className={`mizu-editor-surface cursor-text pb-48 min-h-[60vh] mizu-mode-${editorMode}`}
        onClick={(e) => {
          if (e.target === e.currentTarget && editor) {
            const doc = editor.state.doc;
            const endPos = doc.content.size;
            const lastNode = doc.lastChild;
            if (lastNode && !lastNode.isTextblock) {
              editor.chain().focus('end').insertContentAt(endPos, { type: 'paragraph' }).run();
            } else {
              editor.chain().focus('end').run();
            }
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Меню быстрых команд (/) */}
      {slashCommandState && (
        <SlashCommandMenu
          query={slashCommandState.query}
          position={slashCommandState.position}
          onClose={() => setSlashCommandState(null)}
          items={slashItems}
        />
      )}

      {/* Модальное окно вставки мультимедиа */}
      {mediaModalOpen && (
        <MediaModal
          isOpen={mediaModalOpen}
          defaultType={mediaDefaultType}
          onClose={() => setMediaModalOpen(false)}
          onInsert={(snippet, meta) => {
            if (editor) {
              if (meta?.type === 'image') {
                editor
                  .chain()
                  .focus()
                  .setImage({
                    src: meta.src,
                    alt: meta.alt,
                    title: meta.alt,
                  })
                  .insertContent('\n\n')
                  .run();
              } else {
                editor.chain().focus().insertContent(snippet).run();
              }
            }
          }}
        />
      )}

      {/* Лайтбокс для картинок */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setLightboxSrc(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={lightboxSrc}
              alt="Увеличенное изображение"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
            />
            <button
              onClick={() => setLightboxSrc(null)}
              className="absolute -top-3 -right-3 p-1.5 rounded-full bg-bg-elevated text-text-normal hover:bg-bg-hover border border-border-subtle shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Выдвижная панель подсказок автодополнения [[ */}
      {wikiSuggestQuery !== null && (
        <div className="fixed bottom-4 right-4 md:right-8 z-40 w-[92vw] max-w-md p-3 rounded-2xl bg-bg-secondary/95 backdrop-blur-md border border-border-subtle shadow-2xl dropdown-anim text-sm">
          {!quoteSourceNote ? (
            <div>
              <div className="flex items-center justify-between text-xs text-text-muted mb-2 pb-1.5 border-b border-border-subtle">
                <span className="flex items-center gap-1.5 font-medium text-text-normal">
                  <Link2 className="w-3.5 h-3.5 text-accent" />
                  Ссылка [[...]] или цитата [[/q/...]]
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => insertWikiToken(`/q/${wikiSuggestQuery || ''}`)}
                    className="text-[10px] px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 font-medium"
                    title="Создать быструю инлайн-выноску"
                  >
                    + цитата /q/
                  </button>
                  <button
                    onClick={() => insertWikiToken(`/p/https://${wikiSuggestQuery || ''}`)}
                    className="text-[10px] px-2 py-0.5 rounded bg-accent-soft text-accent hover:bg-accent/20 font-medium"
                    title="Вставить ссылку с предпросмотром"
                  >
                    + предпросмотр /p/
                  </button>
                </div>
              </div>

              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {filteredNotes.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-bg-hover text-text-normal transition group"
                  >
                    <button
                      onClick={() => insertWikiToken(n.title)}
                      className="flex-1 text-left truncate text-xs font-medium"
                    >
                      {n.title}
                    </button>
                    <button
                      onClick={() => setQuoteSourceNote(n)}
                      className="opacity-0 group-hover:opacity-100 text-[10px] px-1.5 py-0.5 rounded bg-bg-elevated text-text-muted hover:text-accent transition ml-2"
                      title="Цитировать текст из этой заметки"
                    >
                      цитировать ↗
                    </button>
                  </div>
                ))}
              </div>

              {filteredNotes.length === 0 && (
                <div className="py-2 text-xs text-text-muted text-center flex items-center justify-center gap-2">
                  <span>
                    Нажмите{' '}
                    <button
                      onClick={() => insertWikiToken(wikiSuggestQuery || 'Новая заметка')}
                      className="text-accent underline font-medium"
                    >
                      [[{wikiSuggestQuery || 'Новая заметка'}]]
                    </button>{' '}
                    для создания
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between text-xs text-text-muted mb-2 pb-1.5 border-b border-border-subtle">
                <span className="font-medium text-text-normal truncate max-w-[240px]">
                  Цитата из «{quoteSourceNote.title}»
                </span>
                <button
                  onClick={() => setQuoteSourceNote(null)}
                  className="text-xs hover:text-text-normal"
                >
                  ← Назад
                </button>
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {(quoteSourceNote.content || '')
                  .split('\n')
                  .map((line) => line.replace(/^[#>*-\s]+/, '').trim())
                  .filter((line) => line.length > 5)
                  .map((line, idx) => (
                    <button
                      key={idx}
                      onClick={() => insertWikiToken(`${quoteSourceNote.title}/q/${line}`)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-bg-hover text-xs text-text-normal truncate block transition"
                    >
                      «{line}»
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
