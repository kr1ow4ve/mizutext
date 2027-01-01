export interface BroadcastRelease {
  id: string; // e.g. "release-0-1-2a"
  version: string; // "0.1.2a"
  title: string; // "Патчноут 0.1.2a: Грандиозное обновление тем и галереи"
  date: string; // "2026-11-18"
  badge?: string; // "Обновление" | "Важно" | "Патч"
  type: 'patchnote' | 'announcement' | 'alert';
  summary: string;
  content: string; // Полный Markdown
  tags: string[];
}
