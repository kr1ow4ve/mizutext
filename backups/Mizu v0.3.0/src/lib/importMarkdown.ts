/**
 * Импорт .md-файлов (в том числе многоуровневых папок из Obsidian и при открытии через "Открыть с помощью").
 */

export interface ImportedNote {
  title: string;
  content: string;
  tags: string[];
  properties: Record<string, string>;
  /** Полная цепочка вложенных папок, например: ['Учеба', 'Семестр 1', 'Матан'] */
  folderPath: string[];
}

const MD_EXTENSIONS = ['.md', '.markdown', '.txt'];

export function isMarkdownFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return MD_EXTENSIONS.some((ext) => name.endsWith(ext));
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.(md|markdown|txt)$/i, '');
}

function extractHashtags(markdown: string): string[] {
  const matches = markdown.match(/(?:^|\s)#([a-zA-Zа-яА-ЯёЁ0-9_/-]+)/g) || [];
  return matches.map((m) => m.trim().slice(1).toLowerCase());
}

function unquote(value: string): string {
  return value.trim().replace(/^["']|["']$/g, '');
}

function parseFrontmatter(raw: string): {
  body: string;
  props: Record<string, string>;
  tags: string[];
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { body: raw, props: {}, tags: [] };

  const props: Record<string, string> = {};
  const tags: string[] = [];
  let currentListKey: string | null = null;
  const listValues: Record<string, string[]> = {};

  for (const line of match[1].split(/\r?\n/)) {
    const listItem = line.match(/^\s*-\s+(.*)$/);
    if (listItem && currentListKey) {
      listValues[currentListKey].push(unquote(listItem[1]));
      continue;
    }

    const kv = line.match(/^([^:#\s][^:]*):\s*(.*)$/);
    if (!kv) continue;

    const key = kv[1].trim();
    const value = kv[2].trim();

    if (value === '') {
      currentListKey = key;
      listValues[key] = [];
    } else if (value.startsWith('[') && value.endsWith(']')) {
      currentListKey = null;
      listValues[key] = value
        .slice(1, -1)
        .split(',')
        .map(unquote)
        .filter(Boolean);
    } else {
      currentListKey = null;
      props[key] = unquote(value);
    }
  }

  for (const [key, values] of Object.entries(listValues)) {
    const lower = key.toLowerCase();
    if (lower === 'tags' || lower === 'tag' || lower === 'теги') {
      tags.push(...values.map((v) => v.replace(/^#/, '').toLowerCase()));
    } else if (values.length > 0) {
      props[key] = values.join(', ');
    }
  }

  for (const key of Object.keys(props)) {
    const lower = key.toLowerCase();
    if (lower === 'tags' || lower === 'tag' || lower === 'теги') {
      tags.push(
        ...props[key]
          .split(/[,\s]+/)
          .map((t) => t.replace(/^#/, '').toLowerCase())
          .filter(Boolean)
      );
      delete props[key];
    }
  }

  return { body: raw.slice(match[0].length), props, tags };
}

export async function parseMarkdownFile(file: File): Promise<ImportedNote> {
  const raw = (await file.text()).replace(/^\uFEFF/, '');
  const { body, props, tags: fmTags } = parseFrontmatter(raw);

  const fileTitle = stripExtension(file.name);
  const trimmedBody = body.replace(/^\s+/, '');
  const headingMatch = trimmedBody.match(/^#\s+(.+)/);

  let title: string;
  let content: string;

  if (headingMatch) {
    title = headingMatch[1].trim();
    content = trimmedBody;
  } else {
    title = (props.title || fileTitle).trim() || 'Без названия';
    content = `# ${title}\n\n${trimmedBody}`;
  }
  delete props.title;

  // Сохраняем полную цепочку вложенных папок при импорте директории
  const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
  const pathParts = relPath.split('/').filter(Boolean);
  // pathParts = ['RootFolder', 'Sub1', 'Sub2', 'note.md'] -> берем все папки без имени файла
  const folderPath = pathParts.length >= 2 ? pathParts.slice(0, -1) : [];

  const tags = Array.from(new Set([...fmTags, ...extractHashtags(content)]));

  return { title, content, tags, properties: props, folderPath };
}

export async function parseMarkdownFiles(files: FileList | File[]): Promise<ImportedNote[]> {
  const mdFiles = Array.from(files).filter(isMarkdownFile);
  return Promise.all(mdFiles.map(parseMarkdownFile));
}
