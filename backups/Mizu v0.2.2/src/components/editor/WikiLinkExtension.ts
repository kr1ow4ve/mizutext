import { Extension } from '@tiptap/core';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet, EditorView } from '@tiptap/pm/view';
import type { Node as ProsemirrorNode } from '@tiptap/pm/model';
import katex from 'katex';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface WikiLinkOptions {
  onNavigateToNote: (noteTitle: string, quotedText?: string) => void;
}

const WIKILINK_REGEX = /\[\[([^\]\n`]+)\]\]/g;
const COMMENT_REGEX = /%%([\s\S]*?)%%/g;
const HIGHLIGHT_REGEX = /==(?:\/([a-zA-Z]+)\/)?([^=\n]+)==/g;
const UNDERLINE_REGEX = /(?:<u>([\s\S]*?)<\/u>|\+\+([^\+\n]+)\+\+)/g;
const STRIKE_RAW_REGEX = /~~([^~\n]+)~~/g;
const HASHTAG_REGEX = /(?:^|\s)(#([a-zA-Zа-яА-ЯёЁ0-9_-]+))/g;
const MATH_BLOCK_REGEX = /\$\$([\s\S]+?)\$\$/g;
const MATH_INLINE_REGEX = /(?<!\$)\$([^\$\n]+?)\$(?!\$)/g;
const BARE_PREVIEW_LINK_REGEX = /(?:^|\s)(\/p\/(?:https?:\/\/|www\.)[^\s\)]+)/g;
const MARKDOWN_PREVIEW_LINK_REGEX = /\[([^\]]*)\]\(([^)]+)\)/g;
const HTML_VIDEO_REGEX = /<video\b([\s\S]*?)<\/video>|<video\b([^>]*)\/?>/gi;
const HTML_AUDIO_REGEX = /<audio\b([\s\S]*?)<\/audio>|<audio\b([^>]*)\/?>/gi;
const HTML_ORPHAN_CLOSE_REGEX = /<\/(?:video|audio)>/gi;

declare global {
  interface Window {
    katex?: {
      renderToString: (tex: string, options?: { displayMode?: boolean; throwOnError?: boolean }) => string;
    };
    mermaid?: {
      initialize: (config: Record<string, unknown>) => void;
      render: (id: string, text: string) => Promise<{ svg: string }>;
    };
  }
}

let activeEditorView: EditorView | null = null;

function deleteMediaFromDoc(view: EditorView | null, targetUrlOrSrc: string) {
  if (!view) return;
  const doc = view.state.doc;
  const needle = targetUrlOrSrc.length > 40 ? targetUrlOrSrc.slice(0, 40) : targetUrlOrSrc;
  let targetFrom = -1;
  let targetTo = -1;

  doc.descendants((node, pos) => {
    if (targetFrom !== -1) return false;
    if (node.isText && node.text && node.text.includes(needle)) {
      const text = node.text;
      const idx = text.indexOf(needle);

      // 1. Проверяем внутри HTML тега <video ...> или <audio ...>
      const openTag = text.lastIndexOf('<', idx);
      if (openTag !== -1) {
        const closeTagMatch = text.slice(openTag).match(/<\/(?:video|audio)>/i);
        if (closeTagMatch && closeTagMatch.index !== undefined) {
          targetFrom = pos + openTag;
          targetTo = pos + openTag + closeTagMatch.index + closeTagMatch[0].length;
          return false;
        }
        const tagEnd = text.indexOf('>', idx);
        if (tagEnd !== -1) {
          targetFrom = pos + openTag;
          targetTo = pos + tagEnd + 1;
          return false;
        }
      }

      // 2. Проверяем ссылки [[/p/...]]
      const wikiStart = text.lastIndexOf('[[', idx);
      const wikiEnd = text.indexOf(']]', idx);
      if (wikiStart !== -1 && wikiEnd !== -1 && wikiStart < idx && wikiEnd > idx) {
        targetFrom = pos + wikiStart;
        targetTo = pos + wikiEnd + 2;
        return false;
      }

      // 3. Прямая ссылка /p/
      const pStart = text.lastIndexOf('/p/', idx);
      if (pStart !== -1) {
        const spaceEnd = text.indexOf(' ', pStart);
        targetFrom = pos + pStart;
        targetTo = pos + (spaceEnd !== -1 ? spaceEnd : text.length);
        return false;
      }

      targetFrom = pos;
      targetTo = pos + node.nodeSize;
      return false;
    }
  });

  if (targetFrom !== -1 && targetTo !== -1) {
    const tr = view.state.tr.delete(targetFrom, targetTo);
    view.dispatch(tr);
    view.focus();
  }
}

function addParagraphBelowMedia(view: EditorView | null, targetUrlOrSrc: string) {
  if (!view) return;
  const doc = view.state.doc;
  const needle = targetUrlOrSrc.length > 40 ? targetUrlOrSrc.slice(0, 40) : targetUrlOrSrc;
  let insertPos = -1;

  doc.descendants((node, pos) => {
    if (insertPos !== -1) return false;
    if (node.isText && node.text && node.text.includes(needle)) {
      insertPos = pos + node.nodeSize;
      return false;
    }
  });

  if (insertPos === -1) {
    insertPos = doc.content.size;
  }

  const p = view.state.schema.nodes.paragraph.create();
  const tr = view.state.tr.insert(insertPos, p);
  const sel = TextSelection.create(tr.doc, Math.min(insertPos + 1, tr.doc.content.size));
  tr.setSelection(sel);
  view.dispatch(tr);
  view.focus();
}

function unescapeTex(tex: string): string {
  return tex
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function renderMathWidget(tex: string, isBlock: boolean, onClickPos?: () => void): HTMLElement {
  const container = document.createElement(isBlock ? 'div' : 'span');
  container.className = isBlock ? 'mizu-math-block' : 'mizu-math-inline';
  container.title = `Формула TeX: ${tex} (клик для редактирования)`;
  if (onClickPos) {
    container.onclick = (e) => {
      e.stopPropagation();
      onClickPos();
    };
  }

  const cleanTex = unescapeTex(tex);

  try {
    const k = (typeof window !== 'undefined' && window.katex) ? window.katex : katex;
    if (k) {
      container.innerHTML = k.renderToString(cleanTex, {
        displayMode: isBlock,
        throwOnError: false,
        errorColor: '#f87171',
      });
      return container;
    }
  } catch {
    // fallback
  }

  container.innerHTML = `<span class="mizu-math-fallback"><span class="opacity-60 text-xs">∑</span> ${cleanTex}</span>`;
  return container;
}

export function getYouTubeVideoId(rawUrl: string): string | null {
  try {
    const clean = rawUrl.replace(/^\/?p\//, '').trim();
    const urlObj = new URL(clean.startsWith('http') ? clean : `https://${clean}`);
    const host = urlObj.hostname.toLowerCase();

    // youtu.be/ID
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = urlObj.pathname.slice(1).split('/')[0];
      if (id && id.length >= 8) return id;
    }

    // youtube.com
    if (host.includes('youtube.com')) {
      const v = urlObj.searchParams.get('v');
      if (v) return v;

      const parts = urlObj.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'v') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    // fallback
  }

  // Regex fallback
  const match = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([a-zA-Z0-9_-]{11})/i);
  return match ? match[1] : null;
}

function parseHtmlAttributes(rawAttrs: string): { src?: string; title?: string } {
  const srcMatch = rawAttrs.match(/\bsrc=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const titleMatch =
    rawAttrs.match(/\btitle=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) ||
    rawAttrs.match(/\balt=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);

  const rawSrc = srcMatch ? (srcMatch[1] ?? srcMatch[2] ?? srcMatch[3]) : undefined;
  const rawTitle = titleMatch ? (titleMatch[1] ?? titleMatch[2] ?? titleMatch[3]) : undefined;

  return {
    src: rawSrc ? rawSrc.replace(/&amp;/g, '&') : undefined,
    title: rawTitle ? rawTitle.replace(/&amp;/g, '&').replace(/&quot;/g, '"') : undefined,
  };
}

function extractMediaSrc(attrsStr: string, innerHtml?: string): { src?: string; title?: string } {
  let { src, title } = parseHtmlAttributes(attrsStr);
  if (!src && innerHtml) {
    const sourceMatch = innerHtml.match(/<source\b[^>]*\bsrc=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (sourceMatch) {
      const rawSource = sourceMatch[1] ?? sourceMatch[2] ?? sourceMatch[3];
      src = rawSource?.replace(/&amp;/g, '&');
    }
  }
  return { src, title };
}

const widgetDomCache = new Map<string, HTMLElement>();

function renderVideoWidget(src: string, title?: string): HTMLElement {
  const ytId = getYouTubeVideoId(src);
  if (ytId) {
    return renderLinkPreviewWidget(src, title);
  }

  const cacheKey = `video:${src.trim()}:${title || ''}`;
  const existing = widgetDomCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const container = document.createElement('div');
  container.className = 'mizu-media-card';
  container.contentEditable = 'false';
  container.onmousedown = (e) => e.stopPropagation();
  container.onclick = (e) => e.stopPropagation();

  // Заголовок карточки видео
  const header = document.createElement('div');
  header.className = 'mizu-media-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'mizu-media-title-wrap';
  titleWrap.innerHTML = `<span>📹</span> <span class="truncate max-w-[260px]">${title || 'Видеозапись'}</span>`;

  const actions = document.createElement('div');
  actions.className = 'mizu-media-actions';

  const addBelowBtn = document.createElement('button');
  addBelowBtn.type = 'button';
  addBelowBtn.className = 'mizu-media-btn';
  addBelowBtn.innerHTML = `<span>+ Текст ниже</span>`;
  addBelowBtn.title = 'Добавить новую пустую строку под этим видео';
  addBelowBtn.onclick = (e) => {
    e.stopPropagation();
    addParagraphBelowMedia(activeEditorView, src);
  };
  actions.appendChild(addBelowBtn);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'mizu-media-btn mizu-media-btn-danger';
  deleteBtn.innerHTML = `<span>✕ Удалить</span>`;
  deleteBtn.title = 'Удалить это видео из заметки';
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    deleteMediaFromDoc(activeEditorView, src);
  };
  actions.appendChild(deleteBtn);

  header.appendChild(titleWrap);
  header.appendChild(actions);
  container.appendChild(header);

  // Тело карточки с видеоплеером
  const body = document.createElement('div');
  body.className = 'mizu-media-body';

  const video = document.createElement('video');
  video.controls = true;
  video.src = src;
  video.className = 'mizu-media-video';
  video.setAttribute('preload', 'metadata');
  if (title) {
    video.title = title;
  }

  body.appendChild(video);
  container.appendChild(body);

  widgetDomCache.set(cacheKey, container);
  return container;
}

function renderAudioWidget(src: string, title?: string): HTMLElement {
  const cacheKey = `audio:${src.trim()}:${title || ''}`;
  const existing = widgetDomCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const container = document.createElement('div');
  container.className = 'mizu-media-card';
  container.contentEditable = 'false';
  container.onmousedown = (e) => e.stopPropagation();
  container.onclick = (e) => e.stopPropagation();

  // Заголовок карточки аудио
  const header = document.createElement('div');
  header.className = 'mizu-media-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'mizu-media-title-wrap';
  titleWrap.innerHTML = `<span>🎵</span> <span class="truncate max-w-[260px]">${title || 'Аудиозапись'}</span>`;

  const actions = document.createElement('div');
  actions.className = 'mizu-media-actions';

  const addBelowBtn = document.createElement('button');
  addBelowBtn.type = 'button';
  addBelowBtn.className = 'mizu-media-btn';
  addBelowBtn.innerHTML = `<span>+ Текст ниже</span>`;
  addBelowBtn.title = 'Добавить новую пустую строку под этим аудио';
  addBelowBtn.onclick = (e) => {
    e.stopPropagation();
    addParagraphBelowMedia(activeEditorView, src);
  };
  actions.appendChild(addBelowBtn);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'mizu-media-btn mizu-media-btn-danger';
  deleteBtn.innerHTML = `<span>✕ Удалить</span>`;
  deleteBtn.title = 'Удалить это аудио из заметки';
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    deleteMediaFromDoc(activeEditorView, src);
  };
  actions.appendChild(deleteBtn);

  header.appendChild(titleWrap);
  header.appendChild(actions);
  container.appendChild(header);

  // Тело карточки с аудиоплеером
  const body = document.createElement('div');
  body.className = 'mizu-media-body';

  const audio = document.createElement('audio');
  audio.controls = true;
  audio.src = src;
  audio.className = 'mizu-media-audio';
  audio.setAttribute('preload', 'metadata');
  if (title) {
    audio.title = title;
  }

  body.appendChild(audio);
  container.appendChild(body);

  widgetDomCache.set(cacheKey, container);
  return container;
}

function renderLinkPreviewWidget(rawUrl: string, label?: string): HTMLElement {
  const cacheKey = `preview:${rawUrl.trim()}:${label || ''}`;
  const existing = widgetDomCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const container = document.createElement('div');
  container.className = 'mizu-link-preview-card';
  container.contentEditable = 'false';
  container.onmousedown = (e) => e.stopPropagation();
  container.onclick = (e) => e.stopPropagation();

  // Очищаем URL от любого префикса /p/ или p/
  let cleanUrl = rawUrl.trim().replace(/^\/?p\//, '').trim();
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    cleanUrl = `https://${cleanUrl}`;
  }

  let domain = cleanUrl;
  try {
    const parsed = new URL(cleanUrl);
    domain = parsed.hostname;
  } catch {
    // fallback
  }

  const youtubeId = getYouTubeVideoId(cleanUrl);
  const isYouTube = !!youtubeId;
  const titleText = label && label !== rawUrl ? label : (isYouTube ? 'YouTube Видео' : domain);

  const header = document.createElement('div');
  header.className = 'mizu-preview-header';

  const favicon = document.createElement('img');
  favicon.className = 'mizu-preview-favicon';
  favicon.src = isYouTube
    ? 'https://www.youtube.com/s/desktop/f4ff7003/img/favicon_32x32.png'
    : `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  favicon.alt = domain;
  favicon.onerror = () => {
    favicon.style.display = 'none';
  };

  const titleWrap = document.createElement('div');
  titleWrap.className = 'mizu-preview-title-wrap';

  const titleEl = document.createElement('span');
  titleEl.className = 'mizu-preview-title';
  titleEl.textContent = titleText;

  const domainEl = document.createElement('span');
  domainEl.className = 'mizu-preview-domain';
  domainEl.textContent = isYouTube ? 'youtube.com' : domain;

  titleWrap.appendChild(titleEl);
  titleWrap.appendChild(domainEl);

  const actions = document.createElement('div');
  actions.className = 'mizu-preview-actions';

  const addBelowBtn = document.createElement('button');
  addBelowBtn.type = 'button';
  addBelowBtn.className = 'mizu-preview-open-btn';
  addBelowBtn.innerHTML = `<span>+ Текст ниже</span>`;
  addBelowBtn.title = 'Добавить новую пустую строку под этим блоком';
  addBelowBtn.onclick = (e) => {
    e.stopPropagation();
    addParagraphBelowMedia(activeEditorView, rawUrl);
  };
  actions.appendChild(addBelowBtn);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'mizu-preview-open-btn mizu-media-btn-danger';
  deleteBtn.innerHTML = `<span>✕ Удалить</span>`;
  deleteBtn.title = 'Удалить этот блок из заметки';
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    deleteMediaFromDoc(activeEditorView, rawUrl);
  };
  actions.appendChild(deleteBtn);

  const openBtn = document.createElement('a');
  openBtn.href = cleanUrl;
  openBtn.target = '_blank';
  openBtn.rel = 'noopener noreferrer';
  openBtn.className = 'mizu-preview-open-btn';
  openBtn.innerHTML = `<span>Открыть</span> <span>↗</span>`;
  openBtn.title = `Открыть ${cleanUrl} в новой вкладке`;
  openBtn.onclick = (e) => e.stopPropagation();

  actions.appendChild(openBtn);
  header.appendChild(favicon);
  header.appendChild(titleWrap);
  header.appendChild(actions);
  container.appendChild(header);

  // Для YouTube видео сразу выводим готовый адаптивный плеер
  if (isYouTube && youtubeId) {
    const videoWrap = document.createElement('div');
    videoWrap.className = 'mizu-preview-iframe-wrapper';
    videoWrap.style.paddingTop = '0.5rem';

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`;
    iframe.className = 'mizu-preview-iframe-video';
    iframe.setAttribute('title', titleText);
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.setAttribute('allowfullscreen', 'true');

    videoWrap.appendChild(iframe);
    container.appendChild(videoWrap);
    widgetDomCache.set(cacheKey, container);
    return container;
  }

  // Для обычных сайтов - кнопка предпросмотра
  const previewBtn = document.createElement('button');
  previewBtn.type = 'button';
  previewBtn.className = 'mizu-preview-btn';
  previewBtn.innerHTML = `<span>Предпросмотр</span>`;
  actions.insertBefore(previewBtn, openBtn);

  let isExpanded = false;
  let iframeWrapper: HTMLElement | null = null;

  previewBtn.onclick = (e) => {
    e.stopPropagation();
    isExpanded = !isExpanded;

    if (isExpanded) {
      previewBtn.classList.add('active');
      previewBtn.innerHTML = `<span>Свернуть</span>`;

      if (!iframeWrapper) {
        iframeWrapper = document.createElement('div');
        iframeWrapper.className = 'mizu-preview-iframe-wrapper';

        const iframe = document.createElement('iframe');
        iframe.src = cleanUrl;
        iframe.className = 'mizu-preview-iframe';
        iframe.setAttribute('loading', 'lazy');
        iframe.setAttribute('allowfullscreen', 'true');

        const disclaimer = document.createElement('div');
        disclaimer.className = 'mizu-preview-disclaimer';
        disclaimer.innerHTML = `<span>Если сайт защищён от встраивания:</span> <a href="${cleanUrl}" target="_blank" rel="noopener noreferrer">${domain} ↗</a>`;

        iframeWrapper.appendChild(iframe);
        iframeWrapper.appendChild(disclaimer);
        container.appendChild(iframeWrapper);
      } else {
        iframeWrapper.style.display = 'block';
      }
    } else {
      previewBtn.classList.remove('active');
      previewBtn.innerHTML = `<span>Предпросмотр</span>`;
      if (iframeWrapper) {
        iframeWrapper.style.display = 'none';
      }
    }
  };

  widgetDomCache.set(cacheKey, container);
  return container;
}

function renderQuoteLinkWidget(
  sourceTitle: string,
  quoteText: string,
  onNavigate: (t: string) => void
): HTMLElement {
  const wrapper = document.createElement('span');
  wrapper.className = 'mizu-quote-link-wrapper';

  const textSpan = document.createElement('span');
  textSpan.className = 'mizu-quote-text';
  textSpan.textContent = `«${quoteText}»`;
  wrapper.appendChild(textSpan);

  if (sourceTitle) {
    const badge = document.createElement('span');
    badge.className = 'mizu-quote-badge';
    badge.title = `Источник: «${sourceTitle}» (клик для перехода)`;
    badge.innerHTML = `<span>${sourceTitle}</span> <span style="font-size: 10px;">↗</span>`;
    badge.onclick = (e) => {
      e.stopPropagation();
      onNavigate(sourceTitle);
    };
    wrapper.appendChild(badge);
  }

  wrapper.onclick = () => {
    if (sourceTitle) onNavigate(sourceTitle);
  };

  return wrapper;
}

function renderHeadingSyntaxMark(level: number, isActive: boolean): HTMLElement {
  const span = document.createElement('span');
  if (isActive) {
    span.className = 'mizu-heading-syntax-active';
    span.textContent = `${'#'.repeat(level)} `;
  } else {
    span.className = 'mizu-heading-badge-subtle';
    span.textContent = `h${level} `;
  }
  return span;
}

function renderItalicSyntaxMark(): HTMLElement {
  const span = document.createElement('span');
  span.className = 'mizu-mark-syntax';
  span.textContent = '*';
  return span;
}

function renderTablePipeSyntaxMark(): HTMLElement {
  const span = document.createElement('span');
  span.className = 'mizu-table-syntax-active';
  span.textContent = '| ';
  return span;
}

function getActiveWindow(
  view: EditorView | null,
  docSize: number,
  selFrom: number,
  selTo: number,
  buffer = 4000
): { from: number; to: number } {
  if (docSize <= 10000) {
    return { from: 0, to: docSize };
  }

  let viewFrom = selFrom;
  let viewTo = selTo;

  if (view && view.dom && typeof window !== 'undefined') {
    try {
      const rect = view.dom.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const topPos = view.posAtCoords({
          left: rect.left + Math.min(100, Math.max(10, rect.width / 2)),
          top: Math.max(0, rect.top + 10),
        });
        const bottomPos = view.posAtCoords({
          left: rect.left + Math.min(100, Math.max(10, rect.width / 2)),
          top: Math.min(window.innerHeight, Math.max(0, rect.bottom - 10)),
        });

        if (topPos && topPos.pos !== undefined) viewFrom = Math.min(viewFrom, topPos.pos);
        if (bottomPos && bottomPos.pos !== undefined) viewTo = Math.max(viewTo, bottomPos.pos);
      }
    } catch {
      // Игнорируем ошибки расчета координат
    }
  }

  const from = Math.max(0, Math.min(viewFrom, selFrom) - buffer);
  const to = Math.min(docSize, Math.max(viewTo, selTo) + buffer);

  return { from, to };
}

function getBlockRange(doc: ProsemirrorNode, pos: number): { start: number; end: number } {
  const safePos = Math.max(0, Math.min(doc.content.size, pos));
  const $pos = doc.resolve(safePos);
  if ($pos.depth > 0) {
    return {
      start: Math.max(0, $pos.start($pos.depth)),
      end: Math.min(doc.content.size, $pos.end($pos.depth)),
    };
  }
  try {
    const { node: child, offset } = (doc as any).childAfter(safePos);
    if (child) {
      return { start: offset, end: Math.min(doc.content.size, offset + child.nodeSize) };
    }
  } catch {
    // fallback
  }
  return { start: 0, end: doc.content.size };
}

function findBlockMathRanges(
  doc: ProsemirrorNode,
  searchFrom: number,
  searchTo: number,
  selFrom: number,
  selTo: number
): Array<{ from: number; to: number; tex: string; isCursorInside: boolean }> {
  const blockMathRanges: Array<{
    from: number;
    to: number;
    tex: string;
    isCursorInside: boolean;
  }> = [];

  let inMathBlock = false;
  let mathStartPos = 0;
  let mathTexParts: string[] = [];
  let mathHasCursor = false;

  doc.nodesBetween(searchFrom, searchTo, (blockNode, blockPos) => {
    if (blockNode.isTextblock) {
      const rawText = blockNode.textContent.trim();
      const isCursorInBlock = selFrom <= blockPos + blockNode.nodeSize && selTo >= blockPos;

      if (!inMathBlock) {
        if (rawText.startsWith('$$')) {
          if (rawText.length >= 4 && rawText.endsWith('$$') && rawText !== '$$') {
            // Формула в одном абзаце: $$ formula $$
            const tex = rawText.slice(2, -2).trim();
            blockMathRanges.push({
              from: blockPos,
              to: blockPos + blockNode.nodeSize,
              tex,
              isCursorInside: isCursorInBlock,
            });
          } else {
            // Начало многострочного блока формулы
            inMathBlock = true;
            mathStartPos = blockPos;
            mathTexParts = [rawText.slice(2).trim()];
            mathHasCursor = isCursorInBlock;
          }
        }
      } else {
        mathHasCursor = mathHasCursor || isCursorInBlock;
        if (rawText.endsWith('$$')) {
          // Конец многострочного блока формулы
          inMathBlock = false;
          const lastPart = rawText.slice(0, -2).trim();
          if (lastPart) mathTexParts.push(lastPart);
          const fullTex = mathTexParts.filter(Boolean).join('\n');
          blockMathRanges.push({
            from: mathStartPos,
            to: blockPos + blockNode.nodeSize,
            tex: fullTex,
            isCursorInside: mathHasCursor,
          });
        } else {
          mathTexParts.push(rawText);
        }
      }
    } else {
      inMathBlock = false;
    }
  });

  return blockMathRanges;
}

function scanDecorationsInRange(
  doc: ProsemirrorNode,
  rangeFrom: number,
  rangeTo: number,
  editorMode: string,
  selFrom: number,
  selTo: number,
  onNavigateToNote: (t: string, q?: string) => void,
  currentView: EditorView | null,
  activeWindow: { from: number; to: number }
): Decoration[] {
  const decorations: Decoration[] = [];
  const safeRangeFrom = Math.max(0, Math.min(doc.content.size, rangeFrom));
  const safeRangeTo = Math.max(safeRangeFrom, Math.min(doc.content.size, rangeTo));

  const effectiveFrom = Math.max(safeRangeFrom, activeWindow.from);
  const effectiveTo = Math.min(safeRangeTo, activeWindow.to);
  if (effectiveFrom >= effectiveTo) {
    return decorations;
  }

  const shouldHideToken = (tokenStart: number, tokenEnd: number): boolean => {
    if (editorMode === 'editing') return false;
    if (editorMode === 'reading') return true;
    const isCursorInside = selFrom <= tokenEnd && selTo >= tokenStart;
    return !isCursorInside;
  };

  // 0. Поиск блочных формул $$
  const mathSearchFrom = Math.max(0, effectiveFrom - 1000);
  const mathSearchTo = Math.min(doc.content.size, effectiveTo + 1000);
  const blockMathRanges = findBlockMathRanges(doc, mathSearchFrom, mathSearchTo, selFrom, selTo);

  for (const range of blockMathRanges) {
    if (range.to < effectiveFrom || range.from > effectiveTo) continue;

    const shouldHide =
      editorMode === 'reading' || (editorMode === 'live' && !range.isCursorInside);

    if (shouldHide) {
      doc.nodesBetween(range.from, range.to, (node, pos) => {
        if (node.isTextblock && pos >= range.from && pos < range.to) {
          decorations.push(
            Decoration.node(pos, pos + node.nodeSize, { class: 'mizu-flag-hidden' })
          );
        }
      });

      decorations.push(
        Decoration.widget(
          range.from,
          () =>
            renderMathWidget(range.tex, true, () => {
              if (!currentView) return;
              const tr = currentView.state.tr.setSelection(
                TextSelection.create(currentView.state.doc, range.from + 2)
              );
              currentView.dispatch(tr);
              currentView.focus();
            }),
          { side: -1 }
        )
      );
    }
  }

  doc.nodesBetween(effectiveFrom, effectiveTo, (node, pos) => {
    // 1. Хедеры (H1 - H6) в стиле Obsidian
    if (node.type.name === 'heading') {
      const level = (node.attrs.level as number) || 1;
      const isCursorInHeading = selFrom <= pos + node.nodeSize && selTo >= pos;

      if (editorMode === 'editing' || (editorMode === 'live' && isCursorInHeading)) {
        decorations.push(
          Decoration.widget(pos + 1, () => renderHeadingSyntaxMark(level, true), {
            side: -1,
            ignoreSelection: true,
          })
        );
      } else if (editorMode === 'live') {
        decorations.push(
          Decoration.widget(pos + 1, () => renderHeadingSyntaxMark(level, false), {
            side: -1,
            ignoreSelection: true,
          })
        );
      }
    }

    // 2. Цитаты стилизуются нативно через border-left blockquote

    // 2.2. Таблицы (| символы разделителей колонок) в режиме просмотра кода
    if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
      const isCursorInCell = selFrom <= pos + node.nodeSize && selTo >= pos;
      if (editorMode === 'editing' || (editorMode === 'live' && isCursorInCell)) {
        decorations.push(
          Decoration.widget(pos + 1, () => renderTablePipeSyntaxMark(), {
            side: -1,
            ignoreSelection: true,
          })
        );
      }
    }

    // 3. Обработка текстовых узлов
    if (node.isText && node.text) {
      if (blockMathRanges.some((r) => pos >= r.from && pos < r.to)) {
        return true;
      }
      const text = node.text;

      // Ограничение тяжелых регулярок (KaTeX формулы, маркеры, ссылки, медиа, карточки превью) активным окном видимости
      const isHeavyAllowed = pos + node.nodeSize >= activeWindow.from && pos <= activeWindow.to;
      if (!isHeavyAllowed) {
        return true;
      }

      // 3.1. Курсив (italic)
      const hasItalic = node.marks.some((m) => m.type.name === 'italic');
      if (hasItalic) {
        const isCursorInMark = selFrom <= pos + node.nodeSize && selTo >= pos;
        if (editorMode === 'editing' || (editorMode === 'live' && isCursorInMark)) {
          decorations.push(
            Decoration.widget(pos, () => renderItalicSyntaxMark(), { side: -1 }),
            Decoration.widget(pos + node.nodeSize, () => renderItalicSyntaxMark(), {
              side: 1,
            })
          );
        }
      }

      let match: RegExpExecArray | null;

      if (isHeavyAllowed) {
        // 3.2. Блочная математика ($$formula$$)
        MATH_BLOCK_REGEX.lastIndex = 0;
        while ((match = MATH_BLOCK_REGEX.exec(text)) !== null) {
          const start = pos + match.index;
          const end = start + match[0].length;
          const tex = match[1].trim();
          const hideFlags = shouldHideToken(start, end);

          if (hideFlags) {
            decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-hidden' }));
            decorations.push(
              Decoration.widget(
                end,
                () =>
                  renderMathWidget(tex, true, () => {
                    if (!currentView) return;
                    const tr = currentView.state.tr.setSelection(
                      TextSelection.create(currentView.state.doc, start + 2)
                    );
                    currentView.dispatch(tr);
                    currentView.focus();
                  }),
                { side: 1 }
              )
            );
          } else {
            decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-syntax' }));
          }
        }

        // 3.3. Инлайн-математика ($formula$)
        MATH_INLINE_REGEX.lastIndex = 0;
        while ((match = MATH_INLINE_REGEX.exec(text)) !== null) {
          const start = pos + match.index;
          const end = start + match[0].length;
          const tex = match[1].trim();
          const hideFlags = shouldHideToken(start, end);

          if (hideFlags) {
            decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-hidden' }));
            decorations.push(
              Decoration.widget(
                end,
                () =>
                  renderMathWidget(tex, false, () => {
                    if (!currentView) return;
                    const tr = currentView.state.tr.setSelection(
                      TextSelection.create(currentView.state.doc, start + 1)
                    );
                    currentView.dispatch(tr);
                    currentView.focus();
                  }),
                { side: 1 }
              )
            );
          } else {
            decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-syntax' }));
          }
        }
      }

      // 3.4. Комментарии %%серый блёклый текст%%
      COMMENT_REGEX.lastIndex = 0;
      while ((match = COMMENT_REGEX.exec(text)) !== null) {
        const start = pos + match.index;
        const end = start + match[0].length;

        if (editorMode === 'reading') {
          decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-hidden' }));
        } else {
          const hideDelimiters = shouldHideToken(start, end);
          decorations.push(
            Decoration.inline(start, end, {
              class: 'mizu-comment',
              title: 'Комментарий (%%)',
            })
          );
          if (hideDelimiters) {
            decorations.push(
              Decoration.inline(start, start + 2, { class: 'mizu-flag-hidden' }),
              Decoration.inline(end - 2, end, { class: 'mizu-flag-hidden' })
            );
          }
        }
      }

      // 3.5. Подсветка маркером: ==текст== и ==/c/текст==
      HIGHLIGHT_REGEX.lastIndex = 0;
      while ((match = HIGHLIGHT_REGEX.exec(text)) !== null) {
        const start = pos + match.index;
        const end = start + match[0].length;
        const colorCode = match[1]?.toLowerCase();
        const openLen = colorCode ? 2 + 1 + colorCode.length + 1 : 2;
        const closeLen = 2;
        const hideTokens = shouldHideToken(start, end);

        let colorClass = 'mizu-highlight-yellow';
        if (colorCode === 'c') colorClass = 'mizu-highlight-cyan';
        else if (colorCode === 'g') colorClass = 'mizu-highlight-green';
        else if (colorCode === 'p') colorClass = 'mizu-highlight-purple';
        else if (colorCode === 'r') colorClass = 'mizu-highlight-red';
        else if (colorCode === 'b') colorClass = 'mizu-highlight-blue';
        else if (colorCode === 'grad' || colorCode === 'gradient')
          colorClass = 'mizu-highlight-grad';

        decorations.push(
          Decoration.inline(start, end, {
            class: `mizu-highlight ${colorClass}`,
            title: `Выделение маркером (${colorCode || 'default'})`,
          })
        );

        if (hideTokens) {
          decorations.push(
            Decoration.inline(start, start + openLen, { class: 'mizu-flag-hidden' }),
            Decoration.inline(end - closeLen, end, { class: 'mizu-flag-hidden' })
          );
        } else {
          decorations.push(
            Decoration.inline(start, start + openLen, { class: 'mizu-flag-syntax' }),
            Decoration.inline(end - closeLen, end, { class: 'mizu-flag-syntax' })
          );
        }
      }

      // 3.6. Подчеркивание (<u> или ++)
      UNDERLINE_REGEX.lastIndex = 0;
      while ((match = UNDERLINE_REGEX.exec(text)) !== null) {
        const start = pos + match.index;
        const end = start + match[0].length;
        const isHtmlTag = match[0].startsWith('<u>');
        const openLen = isHtmlTag ? 3 : 2;
        const closeLen = isHtmlTag ? 4 : 2;
        const hideTokens = shouldHideToken(start, end);

        decorations.push(
          Decoration.inline(start, end, {
            class: 'mizu-underline',
          })
        );

        if (hideTokens) {
          decorations.push(
            Decoration.inline(start, start + openLen, { class: 'mizu-flag-hidden' }),
            Decoration.inline(end - closeLen, end, { class: 'mizu-flag-hidden' })
          );
        } else {
          decorations.push(
            Decoration.inline(start, start + openLen, { class: 'mizu-flag-syntax' }),
            Decoration.inline(end - closeLen, end, { class: 'mizu-flag-syntax' })
          );
        }
      }

      // 3.7. Зачеркивание (~~)
      STRIKE_RAW_REGEX.lastIndex = 0;
      while ((match = STRIKE_RAW_REGEX.exec(text)) !== null) {
        const start = pos + match.index;
        const end = start + match[0].length;
        const hideTokens = shouldHideToken(start, end);

        decorations.push(
          Decoration.inline(start, end, {
            class: 'line-through opacity-75',
          })
        );

        if (hideTokens) {
          decorations.push(
            Decoration.inline(start, start + 2, { class: 'mizu-flag-hidden' }),
            Decoration.inline(end - 2, end, { class: 'mizu-flag-hidden' })
          );
        } else {
          decorations.push(
            Decoration.inline(start, start + 2, { class: 'mizu-flag-syntax' }),
            Decoration.inline(end - 2, end, { class: 'mizu-flag-syntax' })
          );
        }
      }

      // 3.8. Хэштеги (#тег)
      HASHTAG_REGEX.lastIndex = 0;
      while ((match = HASHTAG_REGEX.exec(text)) !== null) {
        const matchOffset = match[0].indexOf('#');
        const start = pos + match.index + matchOffset;
        const end = start + match[2].length + 1;

        decorations.push(
          Decoration.inline(start, end, {
            class: 'mizu-hashtag',
            title: `Тег: #${match[2]}`,
          })
        );
      }

      // 3.9. Ссылки [[Заметка]] и цитаты [[Заметка/q/Текст]]
      WIKILINK_REGEX.lastIndex = 0;
      while ((match = WIKILINK_REGEX.exec(text)) !== null) {
        const start = pos + match.index;
        const end = start + match[0].length;
        const inner = match[1].trim();
        const hideTokens = shouldHideToken(start, end);

        // 3.9.1. Предпросмотр внешней ссылки [[/p/https://...]] или [[/p/url|Заголовок]]
        if (inner.startsWith('/p/')) {
          if (!isHeavyAllowed) {
            decorations.push(Decoration.inline(start, end, { class: 'mizu-flag-syntax' }));
            continue;
          }
          const rawUrlPart = inner.slice(3).trim();
          const pipeIndex = rawUrlPart.indexOf('|');
          const targetUrl = pipeIndex !== -1 ? rawUrlPart.slice(0, pipeIndex).trim() : rawUrlPart;
          const label = pipeIndex !== -1 ? rawUrlPart.slice(pipeIndex + 1).trim() : '';

          if (editorMode !== 'editing') {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderLinkPreviewWidget(targetUrl, label),
                {
                  side: 1,
                  key: `preview:${targetUrl}:${label}`,
                  stopEvent: () => true,
                  ignoreSelection: true,
                }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
          continue;
        }

        // Цитата [[/q/текст]] или [[Заметка/q/текст]]
        const qIndex = inner.indexOf('/q/');
        if (qIndex !== -1) {
          const sourceTitle = inner.slice(0, qIndex).trim();
          const quoteText = inner.slice(qIndex + 3).trim();

          if (hideTokens) {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderQuoteLinkWidget(sourceTitle, quoteText, onNavigateToNote),
                { side: 1 }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
          continue;
        }

        // Ссылка [[ИмяФайла|Псевдоним]] или [[ИмяФайла]]
        const pipeIndex = match[1].indexOf('|');
        let targetNote = inner;
        let displayText = inner;
        if (pipeIndex !== -1) {
          targetNote = match[1].slice(0, pipeIndex).trim();
          displayText = match[1].slice(pipeIndex + 1).trim() || targetNote;
        }

        decorations.push(
          Decoration.inline(start, end, {
            class: 'mizu-wikilink',
            title:
              pipeIndex !== -1
                ? `Перейти к «${targetNote}»`
                : `Заметка «${targetNote}»`,
            'data-wikilink': targetNote,
            'data-display': displayText,
          })
        );

        if (hideTokens) {
          if (pipeIndex !== -1) {
            decorations.push(
              Decoration.inline(start, start + 2 + pipeIndex + 1, {
                class: 'mizu-flag-hidden',
              }),
              Decoration.inline(end - 2, end, { class: 'mizu-flag-hidden' })
            );
          } else {
            decorations.push(
              Decoration.inline(start, start + 2, { class: 'mizu-flag-hidden' }),
              Decoration.inline(end - 2, end, { class: 'mizu-flag-hidden' })
            );
          }
        } else {
          if (pipeIndex !== -1) {
            decorations.push(
              Decoration.inline(start, start + 2 + pipeIndex + 1, {
                class: 'mizu-flag-syntax',
              }),
              Decoration.inline(end - 2, end, { class: 'mizu-flag-syntax' })
            );
          } else {
            decorations.push(
              Decoration.inline(start, start + 2, { class: 'mizu-flag-syntax' }),
              Decoration.inline(end - 2, end, { class: 'mizu-flag-syntax' })
            );
          }
        }
      }

      if (isHeavyAllowed) {
        // 3.10. Прямые ссылки с флагом /p/: /p/https://...
        BARE_PREVIEW_LINK_REGEX.lastIndex = 0;
        while ((match = BARE_PREVIEW_LINK_REGEX.exec(text)) !== null) {
          const fullMatch = match[1];
          const offset = match[0].indexOf(fullMatch);
          const start = pos + match.index + offset;
          const end = start + fullMatch.length;
          const hideTokens = editorMode !== 'editing';

          if (hideTokens) {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderLinkPreviewWidget(fullMatch),
                {
                  side: 1,
                  key: `preview:${fullMatch}`,
                  stopEvent: () => true,
                  ignoreSelection: true,
                }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
        }

        // 3.11. Markdown-ссылки с флагом /p/: [/p/Заголовок](url) или [Заголовок](/p/url)
        MARKDOWN_PREVIEW_LINK_REGEX.lastIndex = 0;
        while ((match = MARKDOWN_PREVIEW_LINK_REGEX.exec(text)) !== null) {
          const rawLabel = match[1].trim();
          const rawUrl = match[2].trim();

          const isPreview =
            rawLabel.startsWith('/p/') ||
            rawUrl.startsWith('/p/') ||
            rawLabel === '/p/' ||
            rawUrl.includes('/p/http');

          if (!isPreview) continue;

          const start = pos + match.index;
          const end = start + match[0].length;
          const label = rawLabel.replace(/^\/?p\//, '').trim();
          const targetUrl = rawUrl.replace(/^\/?p\//, '').trim();
          const hideTokens = editorMode !== 'editing';

          if (hideTokens) {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderLinkPreviewWidget(targetUrl, label),
                {
                  side: 1,
                  key: `preview:${targetUrl}:${label}`,
                  stopEvent: () => true,
                  ignoreSelection: true,
                }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
        }

        // 3.12. HTML Видео: <video ...></video> или <video .../>
        HTML_VIDEO_REGEX.lastIndex = 0;
        while ((match = HTML_VIDEO_REGEX.exec(text)) !== null) {
          const rawTag = match[0];
          const attrs = match[1] || match[2] || '';
          const { src, title: mediaTitle } = extractMediaSrc(attrs);

          if (!src) continue;

          const start = pos + match.index;
          const end = start + rawTag.length;
          const hideTokens = editorMode !== 'editing';

          if (hideTokens) {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderVideoWidget(src, mediaTitle),
                {
                  side: 1,
                  key: `video:${src}:${mediaTitle || ''}`,
                  stopEvent: () => true,
                  ignoreSelection: true,
                }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
        }

        // 3.13. HTML Аудио: <audio ...></audio> или <audio .../>
        HTML_AUDIO_REGEX.lastIndex = 0;
        while ((match = HTML_AUDIO_REGEX.exec(text)) !== null) {
          const rawTag = match[0];
          const attrs = match[1] || match[2] || '';
          const { src, title: mediaTitle } = extractMediaSrc(attrs);

          if (!src) continue;

          const start = pos + match.index;
          const end = start + rawTag.length;
          const hideTokens = editorMode !== 'editing';

          if (hideTokens) {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
            decorations.push(
              Decoration.widget(
                end,
                () => renderAudioWidget(src, mediaTitle),
                {
                  side: 1,
                  key: `audio:${src}:${mediaTitle || ''}`,
                  stopEvent: () => true,
                  ignoreSelection: true,
                }
              )
            );
          } else {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-syntax' })
            );
          }
        }

        // 3.14. Очистка любых оставшихся одиночных закрывающих тегов </video> и </audio>
        HTML_ORPHAN_CLOSE_REGEX.lastIndex = 0;
        while ((match = HTML_ORPHAN_CLOSE_REGEX.exec(text)) !== null) {
          const start = pos + match.index;
          const end = start + match[0].length;
          if (editorMode !== 'editing') {
            decorations.push(
              Decoration.inline(start, end, { class: 'mizu-flag-hidden' })
            );
          }
        }
      }
    }
    return true;
  });

  return decorations;
}

interface PluginState {
  decos: DecorationSet;
  lastEditorMode: string;
  lastSelFrom: number;
  lastSelTo: number;
}

const richMarkdownPluginKey = new PluginKey<PluginState>('mizu-rich-markdown-decorations');

export const WikiLinkExtension = Extension.create<WikiLinkOptions>({
  name: 'wikiLinkExtended',

  addOptions() {
    return {
      onNavigateToNote: () => {},
    };
  },

  addProseMirrorPlugins() {
    const { onNavigateToNote } = this.options;
    let currentView: EditorView | null = null;

    return [
      new Plugin<PluginState>({
        key: richMarkdownPluginKey,
        view(editorView) {
          currentView = editorView;
          activeEditorView = editorView;

          let scrollTimer: ReturnType<typeof setTimeout> | null = null;
          let idleCallbackId: any = null;
          let lastScrollTime = 0;
          const SCROLL_THROTTLE_MS = 140;

          const cancelScheduledScroll = () => {
            if (scrollTimer !== null) {
              clearTimeout(scrollTimer);
              scrollTimer = null;
            }
            if (idleCallbackId !== null) {
              if (typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
                (window as any).cancelIdleCallback(idleCallbackId);
              }
              idleCallbackId = null;
            }
          };

          const dispatchViewportScroll = () => {
            cancelScheduledScroll();
            if (editorView.isDestroyed) return;

            const run = () => {
              idleCallbackId = null;
              if (!editorView.isDestroyed) {
                editorView.dispatch(editorView.state.tr.setMeta('mizu-viewport-scroll', true));
              }
            };

            if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
              idleCallbackId = (window as any).requestIdleCallback(run, { timeout: 250 });
            } else {
              scrollTimer = setTimeout(run, 50);
            }
          };

          const handleScroll = () => {
            if (editorView.state.doc.content.size <= 10000) return;
            const now = Date.now();

            cancelScheduledScroll();

            const timeSinceLast = now - lastScrollTime;
            if (timeSinceLast >= SCROLL_THROTTLE_MS) {
              lastScrollTime = now;
              dispatchViewportScroll();
            } else {
              scrollTimer = setTimeout(() => {
                lastScrollTime = Date.now();
                dispatchViewportScroll();
              }, SCROLL_THROTTLE_MS - timeSinceLast);
            }
          };

          window.addEventListener('scroll', handleScroll, { passive: true });
          const scrollParent =
            editorView.dom.closest('.overflow-y-auto') || editorView.dom.parentElement;
          if (scrollParent) {
            scrollParent.addEventListener('scroll', handleScroll, { passive: true });
          }

          // Первичный фоновый прогон для видимой области через requestIdleCallback
          let initIdleId: any = null;
          if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
            initIdleId = (window as any).requestIdleCallback(
              () => {
                initIdleId = null;
                if (!editorView.isDestroyed) {
                  editorView.dispatch(editorView.state.tr.setMeta('mizu-viewport-scroll', true));
                }
              },
              { timeout: 300 }
            );
          } else {
            initIdleId = setTimeout(() => {
              initIdleId = null;
              if (!editorView.isDestroyed) {
                editorView.dispatch(editorView.state.tr.setMeta('mizu-viewport-scroll', true));
              }
            }, 300);
          }

          return {
            update(updatedView) {
              currentView = updatedView;
              activeEditorView = updatedView;
            },
            destroy() {
              window.removeEventListener('scroll', handleScroll);
              if (scrollParent) {
                scrollParent.removeEventListener('scroll', handleScroll);
              }
              cancelScheduledScroll();
              if (initIdleId !== null) {
                if (typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
                  (window as any).cancelIdleCallback(initIdleId);
                } else {
                  clearTimeout(initIdleId);
                }
                initIdleId = null;
              }
              if (currentView === editorView) {
                currentView = null;
                activeEditorView = null;
              }
            },
          };
        },
        state: {
          init(_, state) {
            const { editorMode } = useSettingsStore.getState();
            const docSize = state.doc.content.size;
            // Ограничиваем первичный расчет только активным окном видимости первого экрана
            const activeWindow = getActiveWindow(
              null,
              docSize,
              state.selection.from,
              state.selection.to,
              3000
            );
            const initialDecos = scanDecorationsInRange(
              state.doc,
              activeWindow.from,
              activeWindow.to,
              editorMode,
              state.selection.from,
              state.selection.to,
              onNavigateToNote,
              null,
              activeWindow
            );
            return {
              decos: DecorationSet.create(state.doc, initialDecos),
              lastEditorMode: editorMode,
              lastSelFrom: state.selection.from,
              lastSelTo: state.selection.to,
            };
          },
          apply(tr, oldPluginState, _oldState, newState) {
            const { editorMode } = useSettingsStore.getState();

            // Если сменился режим редактора (editing / reading / live), пересчитываем декорации только для активного окна
            if (oldPluginState.lastEditorMode !== editorMode) {
              const activeWindow = getActiveWindow(
                currentView,
                newState.doc.content.size,
                newState.selection.from,
                newState.selection.to,
                4000
              );
              const allDecos = scanDecorationsInRange(
                newState.doc,
                activeWindow.from,
                activeWindow.to,
                editorMode,
                newState.selection.from,
                newState.selection.to,
                onNavigateToNote,
                currentView,
                activeWindow
              );
              return {
                decos: DecorationSet.create(newState.doc, allDecos),
                lastEditorMode: editorMode,
                lastSelFrom: newState.selection.from,
                lastSelTo: newState.selection.to,
              };
            }

            // Мета-транзакция обновления видимой области при скролле больших заметок
            if (tr.getMeta('mizu-viewport-scroll')) {
              const activeWindow = getActiveWindow(
                currentView,
                newState.doc.content.size,
                newState.selection.from,
                newState.selection.to,
                4000
              );
              const winFrom = activeWindow.from;
              const winTo = activeWindow.to;

              let decos = oldPluginState.decos;
              const toRemove = decos.find(winFrom, winTo);
              if (toRemove.length > 0) {
                decos = decos.remove(toRemove);
              }

              // Для больших документов (>15000 символов) выполняем куллинг дальних декораций
              // за пределами окна ±8000 символов, предотвращая разрастание сета при скролле
              if (newState.doc.content.size > 15000) {
                const cullMargin = 8000;
                const cullFrom = Math.max(0, winFrom - cullMargin);
                const cullTo = Math.min(newState.doc.content.size, winTo + cullMargin);
                const farLeft = decos.find(0, cullFrom);
                const farRight = decos.find(cullTo, newState.doc.content.size);
                if (farLeft.length > 0) decos = decos.remove(farLeft);
                if (farRight.length > 0) decos = decos.remove(farRight);
              }

              const freshDecos = scanDecorationsInRange(
                newState.doc,
                winFrom,
                winTo,
                editorMode,
                newState.selection.from,
                newState.selection.to,
                onNavigateToNote,
                currentView,
                activeWindow
              );

              if (freshDecos.length > 0) {
                decos = decos.add(newState.doc, freshDecos);
              }

              return {
                decos,
                lastEditorMode: editorMode,
                lastSelFrom: newState.selection.from,
                lastSelTo: newState.selection.to,
              };
            }

            // Сценарий 1: Документ изменился (ввод символов, удаление, форматирование)
            if (tr.docChanged) {
              let sourceDecos = oldPluginState.decos;
              const oldDocSize = _oldState.doc.content.size;

              // Оптимизация на больших документах: куллинг дальних декораций перед tr.mapping
              // Маппим только nearDecos (активная зона редактирования ±6000 символов вокруг курсора),
              // снижая задержку маппинга с 30-80 мс до < 1 мс
              if (oldDocSize > 15000) {
                const cursor = Math.min(_oldState.selection.from, oldDocSize);
                const nearMargin = 6000;
                const nearFrom = Math.max(0, cursor - nearMargin);
                const nearTo = Math.min(oldDocSize, cursor + nearMargin);

                const farLeft = sourceDecos.find(0, nearFrom);
                const farRight = sourceDecos.find(nearTo, oldDocSize);
                if (farLeft.length > 0) sourceDecos = sourceDecos.remove(farLeft);
                if (farRight.length > 0) sourceDecos = sourceDecos.remove(farRight);
              }

              // Проецируем только компактный сет активных декораций
              let decos = sourceDecos.map(tr.mapping, tr.doc);

              let changeStart = tr.doc.content.size;
              let changeEnd = 0;
              for (const step of tr.steps) {
                step.getMap().forEach((_oldStart, _oldEnd, newStart, newEnd) => {
                  changeStart = Math.min(changeStart, newStart);
                  changeEnd = Math.max(changeEnd, newEnd);
                });
              }

              // Если шаги не затронули диапазоны текста, используем текущий курсор
              if (changeStart > changeEnd) {
                changeStart = Math.min(newState.selection.from, tr.doc.content.size);
                changeEnd = Math.min(newState.selection.to, tr.doc.content.size);
              }

              const isHugeChange = (changeEnd - changeStart) > 20000;
              let scanStart: number;
              let scanEnd: number;

              if (isHugeChange) {
                // Для массовых замен парсим только активное окно видимости (первый экран)
                const activeWindow = getActiveWindow(
                  currentView,
                  tr.doc.content.size,
                  newState.selection.from,
                  newState.selection.to,
                  4000
                );
                scanStart = activeWindow.from;
                scanEnd = activeWindow.to;
                // Сбрасываем старые декорации полностью при тотальной замене
                if (changeStart === 0 && changeEnd >= tr.doc.content.size - 10) {
                  decos = DecorationSet.empty;
                } else {
                  const toRemove = decos.find(scanStart, scanEnd);
                  if (toRemove.length > 0) decos = decos.remove(toRemove);
                }
              } else {
                // Инкрементальное обновление: находим границы измененного узла / абзаца
                const fromBlock = getBlockRange(tr.doc, changeStart);
                const toBlock = getBlockRange(tr.doc, changeEnd);
                scanStart = fromBlock.start;
                scanEnd = toBlock.end;

                // Расширяем диапазон, если рядом есть блочные формулы $$
                const textBefore = tr.doc.textBetween(Math.max(0, scanStart - 300), scanStart, '\n');
                if (textBefore.includes('$$')) {
                  scanStart = Math.max(0, scanStart - 300);
                }
                const textAfter = tr.doc.textBetween(
                  scanEnd,
                  Math.min(tr.doc.content.size, scanEnd + 300),
                  '\n'
                );
                if (textAfter.includes('$$')) {
                  scanEnd = Math.min(tr.doc.content.size, scanEnd + 300);
                }

                // Удаляем старые декорации только внутри измененного блока
                const toRemove = decos.find(scanStart, scanEnd);
                if (toRemove.length > 0) {
                  decos = decos.remove(toRemove);
                }
              }

              // Пересчитываем только этот небольшой диапазон без вызова тяжелого getActiveWindow / posAtCoords
              const activeWin = isHugeChange
                ? { from: scanStart, to: scanEnd }
                : { from: Math.max(0, scanStart - 1000), to: Math.min(tr.doc.content.size, scanEnd + 1000) };

              const freshDecos = scanDecorationsInRange(
                tr.doc,
                scanStart,
                scanEnd,
                editorMode,
                newState.selection.from,
                newState.selection.to,
                onNavigateToNote,
                currentView,
                activeWin
              );

              if (freshDecos.length > 0) {
                decos = decos.add(tr.doc, freshDecos);
              }

              return {
                decos,
                lastEditorMode: editorMode,
                lastSelFrom: newState.selection.from,
                lastSelTo: newState.selection.to,
              };
            }

            // Сценарий 2: Документ НЕ изменился (смещение курсора, выделение текста)
            if (editorMode !== 'live') {
              return oldPluginState;
            }

            const selFrom = newState.selection.from;
            const selTo = newState.selection.to;
            if (oldPluginState.lastSelFrom === selFrom && oldPluginState.lastSelTo === selTo) {
              return oldPluginState;
            }

            // В Live Preview обновляем только блок старого курсора и блок нового курсора
            let decos = oldPluginState.decos;
            const doc = newState.doc;
            const oldPos = Math.min(doc.content.size, Math.max(0, oldPluginState.lastSelFrom));
            const newPos = Math.min(doc.content.size, Math.max(0, selFrom));
            const oldBlock = getBlockRange(doc, oldPos);
            const newBlock = getBlockRange(doc, newPos);

            const ranges: Array<{ from: number; to: number }> = [];
            ranges.push({ from: oldBlock.start, to: oldBlock.end });

            if (newBlock.start !== oldBlock.start || newBlock.end !== oldBlock.end) {
              ranges.push({ from: newBlock.start, to: newBlock.end });
            }

            // Ограничиваем активное окно только затронутыми блоками, устраняя posAtCoords
            const minBlockFrom = Math.min(oldBlock.start, newBlock.start);
            const maxBlockTo = Math.max(oldBlock.end, newBlock.end);
            const activeWindow = {
              from: Math.max(0, minBlockFrom - 500),
              to: Math.min(doc.content.size, maxBlockTo + 500),
            };

            for (const r of ranges) {
              const toRemove = decos.find(r.from, r.to);
              if (toRemove.length > 0) {
                decos = decos.remove(toRemove);
              }
              const fresh = scanDecorationsInRange(
                doc,
                r.from,
                r.to,
                editorMode,
                selFrom,
                selTo,
                onNavigateToNote,
                currentView,
                activeWindow
              );
              if (fresh.length > 0) {
                decos = decos.add(doc, fresh);
              }
            }

            return {
              decos,
              lastEditorMode: editorMode,
              lastSelFrom: selFrom,
              lastSelTo: selTo,
            };
          },
        },
        props: {
          decorations(state) {
            return richMarkdownPluginKey.getState(state)?.decos ?? DecorationSet.empty;
          },

          handleClick(_view, _pos, event) {
            const target = event.target as HTMLElement | null;
            if (!target) return false;

            const linkEl = target.closest('[data-wikilink]') as HTMLElement | null;
            if (!linkEl) return false;

            const { editorMode } = useSettingsStore.getState();
            const noteTitle = linkEl.getAttribute('data-wikilink') || '';
            if (
              noteTitle &&
              (editorMode === 'reading' ||
                (event as MouseEvent).ctrlKey ||
                (event as MouseEvent).metaKey ||
                editorMode === 'live')
            ) {
              onNavigateToNote(noteTitle);
              return true;
            }
            return false;
          },
        },
      }),
    ];
  },
});
