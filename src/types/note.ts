export interface Note {
  id: string;
  user_id: string;
  group_id?: string | null;
  folder_id: string | null;
  title: string;
  content: string; // Markdown строка
  tags: string[];
  properties?: Record<string, string>; // Скрытые свойства заметки (Obsidian Properties / Frontmatter)
  is_pinned: boolean;
  is_deleted: boolean;
  is_public?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  group_id?: string | null;
  parent_id: string | null;
  name: string;
  icon?: string;
  sort_order: number;
  is_pinned?: boolean;
}

export type SyncStatus = 'synced' | 'saving' | 'offline' | 'error';
