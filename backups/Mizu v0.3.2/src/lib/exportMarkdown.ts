import type { Note } from '../types/note';

/**
 * Собирает содержимое заметки в полноценный .md файл (с YAML Frontmatter, если есть свойства или теги)
 */
export function serializeNoteToMarkdown(note: Note): string {
  const props = note.properties ?? {};
  const propKeys = Object.keys(props);
  const hasTags = note.tags && note.tags.length > 0;

  let frontmatter = '';
  if (propKeys.length > 0 || hasTags) {
    const lines: string[] = ['---'];
    if (hasTags) {
      lines.push(`tags: [${note.tags.join(', ')}]`);
    }
    for (const [k, v] of Object.entries(props)) {
      lines.push(`${k}: "${String(v).replace(/"/g, '\\"')}"`);
    }
    lines.push('---', '');
    frontmatter = lines.join('\n');
  }

  return `${frontmatter}${note.content}`;
}

/**
 * Скачивает одну заметку как файл .md
 */
export function exportNoteAsMarkdownFile(note: Note): void {
  const markdownText = serializeNoteToMarkdown(note);
  const blob = new Blob([markdownText], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const safeTitle = (note.title || 'Без названия')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim();

  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeTitle}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
