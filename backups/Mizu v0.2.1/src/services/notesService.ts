import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Folder, Note } from '../types/note';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | null | undefined): id is string {
  return Boolean(id && UUID_REGEX.test(id));
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Сервис работы с PostgreSQL (Supabase): заметки, папки и Realtime-синхронизация.
 */
export const notesService = {
  async fetchAllNotes(userId?: string | null): Promise<Note[]> {
    try {
      let query = supabase
        .from('notes')
        .select('*')
        .eq('is_deleted', false);

      if (userId && isValidUuid(userId)) {
        query = query.or(`user_id.eq.${userId},group_id.not.is.null`);
      }

      const { data, error } = await query.order('updated_at', { ascending: false });

      if (error) {
        console.warn('[notesService] fetchAllNotes query error, attempting fallback:', error.message);
        if (userId && isValidUuid(userId)) {
          const { data: directNotes, error: directErr } = await supabase
            .from('notes')
            .select('*')
            .eq('is_deleted', false)
            .eq('user_id', userId)
            .order('updated_at', { ascending: false });
          if (!directErr && directNotes) {
            return directNotes.map((row) => ({
              ...row,
              title: row.title ?? 'Без названия',
              content: row.content ?? '',
              tags: Array.isArray(row.tags) ? row.tags : [],
              properties: row.properties ?? {},
            }));
          }
        }
        // General fallback
        const { data: allNotes } = await supabase
          .from('notes')
          .select('*')
          .eq('is_deleted', false)
          .order('updated_at', { ascending: false });
        if (allNotes) {
          return allNotes.map((row) => ({
            ...row,
            title: row.title ?? 'Без названия',
            content: row.content ?? '',
            tags: Array.isArray(row.tags) ? row.tags : [],
            properties: row.properties ?? {},
          }));
        }
        throw error;
      }
      return (data ?? []).map((row) => ({
        ...row,
        title: row.title ?? 'Без названия',
        content: row.content ?? '',
        tags: Array.isArray(row.tags) ? row.tags : [],
        properties: row.properties ?? {},
      }));
    } catch (err) {
      console.warn('[notesService] fetchAllNotes error:', err);
      return [];
    }
  },

  async fetchAllFolders(userId?: string | null): Promise<Folder[]> {
    try {
      let query = supabase
        .from('folders')
        .select('*');

      if (userId && isValidUuid(userId)) {
        query = query.or(`user_id.eq.${userId},group_id.not.is.null`);
      }

      const { data, error } = await query.order('sort_order', { ascending: true });

      if (error) {
        console.warn('[notesService] fetchAllFolders query error, attempting fallback:', error.message);
        if (userId && isValidUuid(userId)) {
          const { data: directFolders, error: directErr } = await supabase
            .from('folders')
            .select('*')
            .eq('user_id', userId)
            .order('sort_order', { ascending: true });
          if (!directErr && directFolders) {
            return directFolders;
          }
        }
        const { data: allFolders } = await supabase
          .from('folders')
          .select('*')
          .order('sort_order', { ascending: true });
        if (allFolders) return allFolders;
        throw error;
      }
      return data ?? [];
    } catch (err) {
      console.warn('[notesService] fetchAllFolders error:', err);
      return [];
    }
  },

  async pullVaultFromCloud(userId: string): Promise<{ notes: Note[]; folders: Folder[] }> {
    const [folders, notes] = await Promise.all([
      this.fetchAllFolders(userId),
      this.fetchAllNotes(userId),
    ]);
    return { notes, folders };
  },

  /**
   * Получить заметки конкретной группы (публичные или доступные участнику)
   */
  async fetchNotesByGroupId(groupId: string): Promise<Note[]> {
    if (!isSupabaseConfigured || !isValidUuid(groupId)) return [];
    try {
      // 1. Попытка запросить все заметки группы
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('group_id', groupId)
        .eq('is_deleted', false)
        .order('updated_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          ...row,
          title: row.title ?? 'Без названия',
          content: row.content ?? '',
          tags: Array.isArray(row.tags) ? row.tags : [],
          properties: row.properties ?? {},
          is_public: row.is_public ?? true,
        }));
      }

      // 2. Фолбэк на фильтр по is_public
      const { data: pubData, error: pubErr } = await supabase
        .from('notes')
        .select('*')
        .eq('group_id', groupId)
        .eq('is_deleted', false)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      if (!pubErr && pubData && pubData.length > 0) {
        return pubData.map((row) => ({
          ...row,
          title: row.title ?? 'Без названия',
          content: row.content ?? '',
          tags: Array.isArray(row.tags) ? row.tags : [],
          properties: row.properties ?? {},
          is_public: true,
        }));
      }
      return [];
    } catch (err) {
      console.warn('[notesService] fetchNotesByGroupId error:', err);
      return [];
    }
  },

  /**
   * Получить папки конкретной группы
   */
  async fetchFoldersByGroupId(groupId: string): Promise<Folder[]> {
    if (!isSupabaseConfigured || !isValidUuid(groupId)) return [];
    try {
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .eq('group_id', groupId)
        .order('sort_order', { ascending: true });

      if (!error && data) {
        return data;
      }
      return [];
    } catch (err) {
      console.warn('[notesService] fetchFoldersByGroupId error:', err);
      return [];
    }
  },

  async createNote(userId: string, partial: Partial<Note> & { id?: string }): Promise<Note> {
    const payload: Record<string, unknown> = {
      user_id: userId,
      title: partial.title ?? 'Новая заметка',
      content: partial.content ?? '# Новая заметка\n\n',
      folder_id: isValidUuid(partial.folder_id) ? partial.folder_id : null,
      tags: partial.tags ?? [],
      properties: partial.properties ?? {},
    };
    if (isValidUuid(partial.group_id)) {
      payload.group_id = partial.group_id;
    }
    if (isValidUuid(partial.id)) {
      payload.id = partial.id;
    }

    try {
      const { data, error } = await supabase
        .from('notes')
        .insert(payload)
        .select()
        .single();

      if (!error && data) return data;
      if (error) {
        console.warn('[notesService] createNote remote error, keeping note local:', error.message);
      }
    } catch (err) {
      console.warn('[notesService] createNote fallback to local:', err);
    }

    return {
      id: partial.id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : 'note-' + Date.now()),
      user_id: userId,
      title: partial.title ?? 'Новая заметка',
      content: partial.content ?? '# Новая заметка\n\n',
      folder_id: partial.folder_id ?? null,
      group_id: partial.group_id ?? null,
      tags: partial.tags ?? [],
      properties: partial.properties ?? {},
      is_pinned: false,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  },

  /**
   * Пакетная вставка заметок (для импорта .md) — один запрос вместо сотни
   */
  async createNotesBatch(userId: string, notes: Note[]): Promise<void> {
    if (notes.length === 0) return;
    const payload = notes.map((n) => ({
      id: n.id,
      user_id: userId,
      title: n.title,
      content: n.content,
      folder_id: isValidUuid(n.folder_id) ? n.folder_id : null,
      tags: n.tags,
      properties: n.properties ?? {},
    }));

    // Разбиваем на пачки по 100, чтобы не упереться в лимит размера запроса
    for (let i = 0; i < payload.length; i += 100) {
      const { error } = await supabase.from('notes').insert(payload.slice(i, i + 100));
      if (error) throw error;
    }
  },

  async updateNote(
    id: string,
    changes: Partial<Pick<Note, 'title' | 'content' | 'folder_id' | 'group_id' | 'tags' | 'properties' | 'is_pinned' | 'is_public'>>
  ): Promise<void> {
    if (!isValidUuid(id)) return;
    try {
      const { error } = await supabase.from('notes').update(changes).eq('id', id);
      if (error) {
        if (changes.group_id !== undefined) {
          const { group_id: _gid, ...rest } = changes;
          await supabase.from('notes').update(rest).eq('id', id);
        } else {
          throw error;
        }
      }
    } catch (err) {
      console.warn('[notesService] updateNote error:', err);
    }
  },

  /**
   * Переместить заметку между группами или между личным хранилищем (null) и группой.
   */
  async transferNoteToGroup(
    noteId: string,
    targetGroupId: string | null,
    targetFolderId: string | null = null
  ): Promise<void> {
    if (!isValidUuid(noteId)) return;
    const { error } = await supabase
      .from('notes')
      .update({
        group_id: isValidUuid(targetGroupId) ? targetGroupId : null,
        folder_id: isValidUuid(targetFolderId) ? targetFolderId : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', noteId);
    if (error) throw error;
  },

  /**
   * Пакетный перенос заметок между группами или личным хранилищем.
   */
  async transferNotesBatch(
    noteIds: string[],
    targetGroupId: string | null,
    targetFolderId: string | null = null
  ): Promise<void> {
    const validIds = noteIds.filter(isValidUuid);
    if (validIds.length === 0) return;

    const { error } = await supabase
      .from('notes')
      .update({
        group_id: isValidUuid(targetGroupId) ? targetGroupId : null,
        folder_id: isValidUuid(targetFolderId) ? targetFolderId : null,
        updated_at: new Date().toISOString(),
      })
      .in('id', validIds);

    if (error) throw error;
  },

  async softDeleteNote(id: string): Promise<void> {
    if (!isValidUuid(id)) return;
    const { error } = await supabase
      .from('notes')
      .update({ is_deleted: true })
      .eq('id', id);
    if (error) throw error;
  },

  async createFolder(
    userId: string,
    name: string,
    parentId: string | null = null,
    id?: string,
    groupId?: string | null
  ): Promise<Folder> {
    const payload: Record<string, unknown> = {
      user_id: userId,
      name,
      parent_id: isValidUuid(parentId) ? parentId : null,
    };
    if (isValidUuid(groupId)) {
      payload.group_id = groupId;
    }
    if (isValidUuid(id)) {
      payload.id = id;
    }

    try {
      const { data, error } = await supabase
        .from('folders')
        .insert(payload)
        .select()
        .single();

      if (!error && data) return data;
      if (error) {
        console.warn('[notesService] createFolder remote error, keeping folder local:', error.message);
      }
    } catch {
      // fallback
    }

    return {
      id: id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : 'folder-' + Date.now()),
      user_id: userId,
      name,
      parent_id: parentId,
      group_id: groupId ?? null,
      sort_order: 0,
    };
  },

  async deleteFolder(id: string): Promise<void> {
    if (!isValidUuid(id)) return;
    const { error } = await supabase.from('folders').delete().eq('id', id);
    if (error) throw error;
  },

  /**
   * Выгружает весь локальный Vault (все заметки и папки) в облачную БД PostgreSQL пользователя
   */
  async uploadVaultToCloud(
    userId: string,
    notes: Note[],
    folders: Folder[]
  ): Promise<{
    notesCount: number;
    foldersCount: number;
    updatedNotes: Note[];
    updatedFolders: Folder[];
  }> {
    const idMap = new Map<string, string>();

    // Сопоставляем ID папок: если ID не является валидным UUID, генерируем новый UUID
    for (const f of folders) {
      if (isValidUuid(f.id)) {
        idMap.set(f.id, f.id);
      } else {
        idMap.set(f.id, generateUuid());
      }
    }

    // Сопоставляем ID заметок: если ID не является валидным UUID, генерируем новый UUID
    for (const n of notes) {
      if (isValidUuid(n.id)) {
        idMap.set(n.id, n.id);
      } else {
        idMap.set(n.id, generateUuid());
      }
    }

    // 1. Выгружаем папки
    const folderPayload = folders.map((f) => ({
      id: idMap.get(f.id)!,
      user_id: userId,
      name: f.name || 'Новая папка',
      parent_id: f.parent_id && idMap.has(f.parent_id)
        ? idMap.get(f.parent_id)!
        : (isValidUuid(f.parent_id) ? f.parent_id : null),
      group_id: isValidUuid(f.group_id) ? f.group_id : null,
      is_pinned: f.is_pinned ?? false,
      sort_order: f.sort_order ?? 0,
    }));

    if (folderPayload.length > 0) {
      for (let i = 0; i < folderPayload.length; i += 50) {
        const batch = folderPayload.slice(i, i + 50);
        const { error } = await supabase.from('folders').upsert(batch, { onConflict: 'id' });
        if (error) {
          console.error('[notesService] Ошибка выгрузки папок:', error);
          throw new Error(`Ошибка выгрузки папок: ${error.message}`);
        }
      }
    }

    // 2. Выгружаем заметки (исключая помеченные как удаленные)
    const activeNotes = notes.filter((n) => !n.is_deleted);
    const notePayload = activeNotes.map((n) => ({
      id: idMap.get(n.id)!,
      user_id: userId,
      title: n.title ?? 'Без названия',
      content: n.content ?? '',
      folder_id: n.folder_id && idMap.has(n.folder_id)
        ? idMap.get(n.folder_id)!
        : (isValidUuid(n.folder_id) ? n.folder_id : null),
      group_id: isValidUuid(n.group_id) ? n.group_id : null,
      tags: Array.isArray(n.tags) ? n.tags : [],
      properties: n.properties ?? {},
      is_pinned: n.is_pinned ?? false,
      is_deleted: false,
      is_public: n.is_public ?? true,
    }));

    if (notePayload.length > 0) {
      for (let i = 0; i < notePayload.length; i += 50) {
        const batch = notePayload.slice(i, i + 50);
        const { error } = await supabase.from('notes').upsert(batch, { onConflict: 'id' });
        if (error) {
          console.error('[notesService] Ошибка выгрузки заметок:', error);
          throw new Error(`Ошибка выгрузки заметок: ${error.message}`);
        }
      }
    }

    const updatedFolders: Folder[] = folders.map((f) => ({
      ...f,
      id: idMap.get(f.id) || f.id,
      parent_id: f.parent_id ? (idMap.get(f.parent_id) || f.parent_id) : null,
    }));

    const updatedNotes: Note[] = notes.map((n) => ({
      ...n,
      id: idMap.get(n.id) || n.id,
      folder_id: n.folder_id ? (idMap.get(n.folder_id) || n.folder_id) : null,
      is_public: n.is_public ?? true,
    }));

    return {
      notesCount: notePayload.length,
      foldersCount: folderPayload.length,
      updatedNotes,
      updatedFolders,
    };
  },

  subscribeToChanges(
    onNoteChanged: (note: Note) => void,
    onFolderChanged?: (folder: Folder) => void
  ) {
    const channel = supabase
      .channel('mizu-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object' && 'id' in payload.new) {
            onNoteChanged(payload.new as Note);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'folders' },
        (payload) => {
          if (
            payload.new &&
            typeof payload.new === 'object' &&
            'id' in payload.new &&
            onFolderChanged
          ) {
            onFolderChanged(payload.new as Folder);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
