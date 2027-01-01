import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Folder, Note, SyncStatus } from '../types/note';
import { isValidUuid, notesService } from '../services/notesService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ImportedNote } from '../lib/importMarkdown';
import { useGroupStore } from './useGroupStore';

interface NotesState {
  userId: string | null;
  folders: Folder[];
  notes: Note[];
  activeFolderId: string | null;
  activeNoteId: string | null;
  openTabIds: string[];
  syncStatus: SyncStatus;

  // Actions
  setUserId: (userId: string | null) => void;
  loadCloudVault: (userId: string) => Promise<void>;
  loadGroupNotes: (groupId: string) => Promise<void>;
  pullVaultFromCloud: (targetUserId?: string) => Promise<{ notesCount: number; foldersCount: number }>;
  resetToDefaultVault: () => void;
  resetVaultToDefault: () => void;
  setActiveFolder: (folderId: string | null) => void;
  setActiveNote: (id: string) => void;
  openTab: (noteId: string) => void;
  closeTab: (noteId: string) => void;
  nextTab: () => void;
  prevTab: () => void;
  updateActiveNoteTitle: (targetNoteIdOrTitle: string, newTitle?: string) => void;
  updateActiveNoteContent: (targetNoteIdOrContent: string, content?: string) => void;
  setNoteProperty: (key: string, value: string) => void;
  removeNoteProperty: (key: string) => void;
  createNote: (partial?: { title?: string; content?: string; folderId?: string | null; groupId?: string | null }) => Promise<Note>;
  moveNoteToFolder: (noteId: string, folderId: string | null) => Promise<void>;
  transferNoteToGroup: (noteId: string, targetGroupId: string | null, targetFolderId?: string | null) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  createFolder: (name: string, parentId?: string | null, groupId?: string | null) => Promise<void>;
  togglePinFolder: (folderId: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  openOrCreateNoteByTitle: (title: string, quotedText?: string) => Promise<void>;
  importNotes: (items: ImportedNote[]) => Promise<number>;
  pushVaultToCloud: () => Promise<{ notesCount: number; foldersCount: number }>;
  applyRemoteUpdate: (updatedNote: Note) => void;
  applyRemoteFolderUpdate: (folder: Folder) => void;
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function extractHashtags(markdown?: string | null): string[] {
  const matches = (markdown || '').match(/(?:^|\s)#([a-zA-Zа-яА-ЯёЁ0-9_-]+)/g) || [];
  const unique = new Set(matches.map((m) => m.trim().slice(1).toLowerCase()));
  return Array.from(unique);
}

/**
 * Проверка на устаревший системный патчноут 0.1.2a (demo-3), подлежащий удалению
 */
export function isDeprecatedPatchnote(note: Partial<Note>): boolean {
  if (note.id === 'demo-3') return true;
  const title = (note.title || '').trim().toLowerCase();
  if (title === 'patchnote 0.1.2a' || title.startsWith('patchnote 0.1.2a')) return true;
  if (Array.isArray(note.tags) && note.tags.some((t) => t.toLowerCase() === 'v0.1.2a')) return true;
  return false;
}

export const DEFAULT_FOLDERS: Folder[] = [
  {
    id: 'folder-demo-1',
    user_id: 'local',
    parent_id: null,
    name: 'База знаний',
    sort_order: 0,
  },
  {
    id: 'folder-demo-2',
    user_id: 'local',
    parent_id: 'folder-demo-1',
    name: 'Гайды и архитектура',
    sort_order: 1,
  },
];

export const DEFAULT_NOTES: Note[] = [
  {
    id: 'demo-1',
    user_id: 'local',
    folder_id: 'folder-demo-1',
    title: 'Добро пожаловать в Mizu',
    content: `# Добро пожаловать в Mizu

Тихое, умиротворяющее пространство для ваших мыслей, заметок и вдохновения. Здесь ничто не отвлекает от главного — чистого потока идей и спокойного творчества. #mizu #welcome

## Искусство красивых мыслей
Иногда достаточно одной правильной цитаты, чтобы день заиграл новыми красками:

> Мысли как капли воды — сливаясь вместе, они образуют безбрежный океан замыслов и открытий.

## Нити между заметками
Все ваши заметки в Mizu связаны невидимыми нитями. Достаточно коснуться ссылки [[Архитектура Mizu]] или ввести \`[[\` в любой строке, чтобы перенестись в другой уголок своего виртуального сада мыслей.

## Отдельные выноски и цитирование
Если вам встретилась мысль, к которой хочется возвращаться снова и снова, используйте нежные выноски:

[[/q/Тишина — это не отсутствие звука, а пространство, в котором слышно себя]]`,
    tags: ['mizu', 'welcome'],
    properties: {
      статус: 'вдохновение',
      настроение: 'спокойное',
    } as Record<string, string>,
    is_pinned: true,
    is_deleted: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-2',
    user_id: 'local',
    folder_id: 'folder-demo-2',
    title: 'Архитектура Mizu',
    content: `# Архитектура Mizu

Философия Mizu строится вокруг ощущения лёгкости: как плавное течение реки, слова ложатся на экран без задержек и суеты. #architecture #philosophy

## Гармония и порядок
У каждой мысли должно быть своё уютное место. Структурируйте идеи в иерархические папки, помечайте важные записи звёздочками и закрепляйте их на вершине списка.

## Свобода передвижения
Возвращайтесь к началу пути в [[Добро пожаловать в Mizu]].

## Принципы пространства
- Мгновенный отклик каждого нажатия клавиши
- Нежные оттенки и бережное отношение к вашему взгляду
- Полная свобода творить офлайн и плавная синхронизация, когда вы возвращаетесь к сети`,
    tags: ['architecture', 'philosophy'],
    properties: {
      философия: 'минимализм',
      стихия: 'вода',
    } as Record<string, string>,
    is_pinned: false,
    is_deleted: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const useNotesStore = create<NotesState>()(
  persist(
    (set, get) => ({
      userId: null,
      folders: DEFAULT_FOLDERS,
      notes: DEFAULT_NOTES,
      activeFolderId: null,
      activeNoteId: 'demo-1',
      openTabIds: ['demo-1', 'demo-2'],
      syncStatus: 'synced',

      setUserId: (userId) => set({ userId }),

      loadCloudVault: async (userId) => {
        if (!isSupabaseConfigured || !userId) return;
        set({ syncStatus: 'saving', userId });
        try {
          const [cloudFolders, cloudNotes] = await Promise.all([
            notesService.fetchAllFolders(userId),
            notesService.fetchAllNotes(userId),
          ]);

          if (cloudNotes.length > 0 || cloudFolders.length > 0) {
            const currentLocalNotes = get().notes;
            const currentLocalFolders = get().folders;

            const validCloudNotes = cloudNotes.filter((n) => !isDeprecatedPatchnote(n));
            const cloudNoteIds = new Set(validCloudNotes.map((n) => n.id));
            const preservedGroupNotes = currentLocalNotes.filter(
              (n) => n.group_id && !cloudNoteIds.has(n.id) && !isDeprecatedPatchnote(n)
            );
            const enrichedCloudNotes = validCloudNotes.map((cn) => {
              const localMatch = currentLocalNotes.find((ln) => ln.id === cn.id);
              if (localMatch?.group_id && !cn.group_id) {
                return { ...cn, group_id: localMatch.group_id };
              }
              return cn;
            });
            const mergedNotes = [...enrichedCloudNotes, ...preservedGroupNotes].filter(
              (n) => !isDeprecatedPatchnote(n)
            );

            const cloudFolderIds = new Set(cloudFolders.map((f) => f.id));
            const preservedGroupFolders = currentLocalFolders.filter(
              (f) => f.group_id && !cloudFolderIds.has(f.id)
            );
            const enrichedCloudFolders = cloudFolders.map((cf) => {
              const localMatch = currentLocalFolders.find((lf) => lf.id === cf.id);
              if (localMatch?.group_id && !cf.group_id) {
                return { ...cf, group_id: localMatch.group_id };
              }
              return cf;
            });
            const mergedFolders = [...enrichedCloudFolders, ...preservedGroupFolders];

            const activeGroupId = useGroupStore.getState().activeGroupId;
            const scopeNotes = activeGroupId === null
              ? mergedNotes.filter((n) => !n.group_id)
              : mergedNotes.filter((n) => n.group_id === activeGroupId);

            const currentActiveId = get().activeNoteId;
            const currentFolderId = get().activeFolderId;
            const currentTabs = get().openTabIds;

            const nextActiveId = currentActiveId && mergedNotes.some((n) => n.id === currentActiveId)
              ? currentActiveId
              : (scopeNotes[0]?.id ?? mergedNotes[0]?.id ?? null);

            const nextTabs = currentTabs.filter((id) => id !== 'demo-3' && mergedNotes.some((n) => n.id === id));
            const finalTabs = nextTabs.length > 0
              ? nextTabs
              : (nextActiveId ? [nextActiveId] : []);

            const nextFolder = currentFolderId && mergedFolders.some((f) => f.id === currentFolderId)
              ? currentFolderId
              : null;

            set({
              folders: mergedFolders,
              notes: mergedNotes,
              activeFolderId: nextFolder,
              activeNoteId: nextActiveId,
              openTabIds: finalTabs,
              syncStatus: 'synced',
            });
          } else {
            // Если в облаке пока пусто, сохраняем локальные заметки без сброса
            set({ syncStatus: 'synced' });
          }
        } catch (err) {
          console.warn('Не удалось загрузить облачное хранилище Supabase:', err);
          set({ syncStatus: 'error' });
        }
      },

      loadGroupNotes: async (groupId: string) => {
        if (!isSupabaseConfigured || !groupId) return;
        try {
          const [groupFolders, groupNotes] = await Promise.all([
            notesService.fetchFoldersByGroupId(groupId),
            notesService.fetchNotesByGroupId(groupId),
          ]);

          if (groupNotes.length > 0 || groupFolders.length > 0) {
            set((state) => {
              const otherNotes = state.notes.filter((n) => n.group_id !== groupId);
              const otherFolders = state.folders.filter((f) => f.group_id !== groupId);

              const mergedNotes = [...otherNotes, ...groupNotes];
              const mergedFolders = [...otherFolders, ...groupFolders];

              const currentActiveNote = mergedNotes.find(
                (n) => n.id === state.activeNoteId && n.group_id === groupId
              );
              const nextActiveId = currentActiveNote?.id ?? groupNotes[0]?.id ?? state.activeNoteId;

              const validTabs = state.openTabIds.filter((tid) => tid !== 'demo-3' && mergedNotes.some((n) => n.id === tid));
              const finalTabs = validTabs.length > 0 ? validTabs : (nextActiveId ? [nextActiveId] : []);

              return {
                notes: mergedNotes,
                folders: mergedFolders,
                activeNoteId: nextActiveId,
                openTabIds: finalTabs,
              };
            });
          }
        } catch (err) {
          console.warn('[useNotesStore] loadGroupNotes error:', err);
        }
      },

      pullVaultFromCloud: async (targetUserId?: string) => {
        const uid = targetUserId || get().userId;
        if (!isSupabaseConfigured || !uid) {
          return { notesCount: 0, foldersCount: 0 };
        }
        set({ syncStatus: 'saving', userId: uid });
        try {
          const { notes: cloudNotes, folders: cloudFolders } = await notesService.pullVaultFromCloud(uid);

          const validCloudNotes = cloudNotes.filter((n) => !isDeprecatedPatchnote(n));
          const currentLocalNotes = get().notes;
          const currentLocalFolders = get().folders;

          // Если в облаке пока пусто, не стираем локальные файлы
          if (validCloudNotes.length === 0 && cloudFolders.length === 0) {
            set({ syncStatus: 'synced' });
            return { notesCount: 0, foldersCount: 0 };
          }

          const cloudNoteIds = new Set(validCloudNotes.map((n) => n.id));
          const preservedGroupNotes = currentLocalNotes.filter(
            (n) => n.group_id && !cloudNoteIds.has(n.id) && !isDeprecatedPatchnote(n)
          );
          const mergedNotes = [...validCloudNotes, ...preservedGroupNotes].filter(
            (n) => !isDeprecatedPatchnote(n)
          );

          const cloudFolderIds = new Set(cloudFolders.map((f) => f.id));
          const preservedGroupFolders = currentLocalFolders.filter(
            (f) => f.group_id && !cloudFolderIds.has(f.id)
          );
          const mergedFolders = [...cloudFolders, ...preservedGroupFolders];

          const currentActiveId = get().activeNoteId;
          const currentFolderId = get().activeFolderId;
          const currentTabs = get().openTabIds;

          const activeGroupId = useGroupStore.getState().activeGroupId;
          const scopeNotes = activeGroupId === null
            ? mergedNotes.filter((n) => !n.group_id)
            : mergedNotes.filter((n) => n.group_id === activeGroupId);

          const nextActiveId = currentActiveId && mergedNotes.some((n) => n.id === currentActiveId)
            ? currentActiveId
            : (scopeNotes[0]?.id ?? mergedNotes[0]?.id ?? null);

          const nextTabs = currentTabs.filter((id) => id !== 'demo-3' && mergedNotes.some((n) => n.id === id));
          const finalTabs = nextTabs.length > 0 ? nextTabs : (nextActiveId ? [nextActiveId] : []);

          const nextFolder = currentFolderId && mergedFolders.some((f) => f.id === currentFolderId)
            ? currentFolderId
            : null;

          set({
            folders: mergedFolders,
            notes: mergedNotes,
            activeFolderId: nextFolder,
            activeNoteId: nextActiveId,
            openTabIds: finalTabs,
            syncStatus: 'synced',
          });
          return { notesCount: validCloudNotes.length, foldersCount: cloudFolders.length };
        } catch (err) {
          console.warn('pullVaultFromCloud error:', err);
          set({ syncStatus: 'error' });
          return { notesCount: 0, foldersCount: 0 };
        }
      },

      resetToDefaultVault: () => {
        set({
          userId: null,
          folders: DEFAULT_FOLDERS,
          notes: DEFAULT_NOTES,
          activeFolderId: null,
          activeNoteId: 'demo-1',
          openTabIds: ['demo-1', 'demo-2'],
          syncStatus: 'synced',
        });
      },

      resetVaultToDefault: () => {
        get().resetToDefaultVault();
      },

      setActiveFolder: (folderId) => set({ activeFolderId: folderId }),

      setActiveNote: (id) => {
        const { openTabIds } = get();
        const nextTabs = openTabIds.includes(id) ? openTabIds : [...openTabIds, id];
        set({ activeNoteId: id, openTabIds: nextTabs });
      },

      openTab: (noteId) => {
        const { openTabIds } = get();
        const nextTabs = openTabIds.includes(noteId) ? openTabIds : [...openTabIds, noteId];
        set({ activeNoteId: noteId, openTabIds: nextTabs });
      },

      closeTab: (noteId) => {
        const { openTabIds, activeNoteId } = get();
        const nextTabs = openTabIds.filter((id) => id !== noteId);
        let nextActive = activeNoteId;

        if (activeNoteId === noteId) {
          const closedIndex = openTabIds.indexOf(noteId);
          if (nextTabs.length > 0) {
            const newIndex = Math.min(closedIndex, nextTabs.length - 1);
            nextActive = nextTabs[newIndex];
          } else {
            nextActive = null;
          }
        }

        set({ openTabIds: nextTabs, activeNoteId: nextActive });
      },

      nextTab: () => {
        const { openTabIds, activeNoteId } = get();
        if (openTabIds.length <= 1 || !activeNoteId) return;
        const currentIndex = openTabIds.indexOf(activeNoteId);
        const nextIndex = (currentIndex + 1) % openTabIds.length;
        set({ activeNoteId: openTabIds[nextIndex] });
      },

      prevTab: () => {
        const { openTabIds, activeNoteId } = get();
        if (openTabIds.length <= 1 || !activeNoteId) return;
        const currentIndex = openTabIds.indexOf(activeNoteId);
        const prevIndex = (currentIndex - 1 + openTabIds.length) % openTabIds.length;
        set({ activeNoteId: openTabIds[prevIndex] });
      },

      updateActiveNoteTitle: (targetNoteIdOrTitle: string, maybeTitle?: string) => {
        const { activeNoteId, notes, userId } = get();
        const targetId = maybeTitle !== undefined ? targetNoteIdOrTitle : activeNoteId;
        const newTitle = maybeTitle !== undefined ? maybeTitle : targetNoteIdOrTitle;
        if (!targetId) return;

        const currentNote = notes.find((n) => n.id === targetId);
        if (!currentNote) return;

        const safeContent = currentNote.content || '';
        const lines = safeContent.split('\n');
        const hasFirstH1 = lines[0]?.trim().startsWith('# ');
        const bodyPart = hasFirstH1 ? lines.slice(1).join('\n').replace(/^\n+/, '') : safeContent;
        const updatedContent = `# ${newTitle || 'Без названия'}\n\n${bodyPart}`;

        set({
          syncStatus: 'saving',
          notes: notes.map((n) =>
            n.id === targetId
              ? {
                  ...n,
                  title: newTitle,
                  content: updatedContent,
                  updated_at: new Date().toISOString(),
                }
              : n
          ),
        });

        if (saveTimeout) clearTimeout(saveTimeout);
        saveTimeout = setTimeout(async () => {
          try {
            if (isSupabaseConfigured && userId && isValidUuid(targetId)) {
              await notesService.updateNote(targetId, {
                title: newTitle || 'Без названия',
                content: updatedContent,
              });
            }
            set({ syncStatus: 'synced' });
          } catch {
            set({ syncStatus: 'error' });
          }
        }, 500);
      },

      updateActiveNoteContent: (targetNoteIdOrContent: string, maybeContent?: string) => {
        const { activeNoteId, notes, userId } = get();
        const targetId = maybeContent !== undefined ? targetNoteIdOrContent : activeNoteId;
        const content = maybeContent !== undefined ? maybeContent : targetNoteIdOrContent;
        if (!targetId) return;

        const firstLine =
          content
            .split('\n')[0]
            ?.replace(/^#+\s*/, '')
            .trim() || 'Без названия';

        const autoTags = extractHashtags(content);

        set({
          syncStatus: 'saving',
          notes: notes.map((n) =>
            n.id === targetId
              ? {
                  ...n,
                  title: firstLine,
                  content,
                  tags: autoTags.length > 0 ? autoTags : n.tags,
                  updated_at: new Date().toISOString(),
                }
              : n
          ),
        });

        if (saveTimeout) clearTimeout(saveTimeout);
        saveTimeout = setTimeout(async () => {
          try {
            if (isSupabaseConfigured && userId) {
              if (isValidUuid(targetId)) {
                await notesService.updateNote(targetId, {
                  title: firstLine,
                  content,
                  tags: autoTags,
                });
              } else {
                // Если заметка была локальной (например demo-1), создаем её в Supabase с валидным UUID
                const currentNote = get().notes.find((n) => n.id === targetId);
                const newId = generateUuid();
                const created = await notesService.createNote(userId, {
                  id: newId,
                  title: firstLine,
                  content,
                  tags: autoTags,
                  folder_id: isValidUuid(currentNote?.folder_id) ? currentNote.folder_id : null,
                  group_id: isValidUuid(currentNote?.group_id) ? currentNote.group_id : null,
                });
                const preservedNote: Note = {
                  ...created,
                  group_id: currentNote?.group_id ?? created.group_id ?? null,
                };
                set((state) => ({
                  notes: state.notes.map((n) => (n.id === targetId ? preservedNote : n)),
                  activeNoteId: state.activeNoteId === targetId ? preservedNote.id : state.activeNoteId,
                  openTabIds: state.openTabIds.map((tid) => (tid === targetId ? preservedNote.id : tid)),
                }));
              }
            }
            set({ syncStatus: 'synced' });
          } catch (err) {
            console.warn('Ошибка сохранения заметки в Supabase:', err);
            set({ syncStatus: 'error' });
          }
        }, 500);
      },

      setNoteProperty: (key, value) => {
        const cleanKey = key.trim();
        if (!cleanKey) return;
        const { activeNoteId, notes, userId } = get();
        if (!activeNoteId) return;

        const currentNote = notes.find((n) => n.id === activeNoteId);
        const updatedProps = { ...(currentNote?.properties ?? {}), [cleanKey]: value.trim() };

        set({
          notes: notes.map((n) =>
            n.id === activeNoteId ? { ...n, properties: updatedProps } : n
          ),
        });

        if (isSupabaseConfigured && userId && isValidUuid(activeNoteId)) {
          notesService.updateNote(activeNoteId, { properties: updatedProps }).catch((err) => {
            console.warn('Не удалось обновить свойства в Supabase:', err);
          });
        }
      },

      removeNoteProperty: (key) => {
        const { activeNoteId, notes, userId } = get();
        if (!activeNoteId) return;

        const currentNote = notes.find((n) => n.id === activeNoteId);
        const updatedProps = { ...(currentNote?.properties ?? {}) };
        delete updatedProps[key];

        set({
          notes: notes.map((n) =>
            n.id === activeNoteId ? { ...n, properties: updatedProps } : n
          ),
        });

        if (isSupabaseConfigured && userId && isValidUuid(activeNoteId)) {
          notesService.updateNote(activeNoteId, { properties: updatedProps }).catch((err) => {
            console.warn('Не удалось удалить свойство в Supabase:', err);
          });
        }
      },

      createNote: async (partial) => {
        const { userId, activeFolderId } = get();
        const targetFolder = partial?.folderId !== undefined ? partial.folderId : activeFolderId;
        const effectiveGroupId =
          partial?.groupId !== undefined
            ? partial.groupId
            : useGroupStore.getState().activeGroupId;
        const title = partial?.title ?? 'Новая заметка';
        const content = partial?.content ?? `# ${title}\n\n`;
        const newId = generateUuid();

        const optimisticNote: Note = {
          id: newId,
          user_id: userId ?? 'local',
          group_id: effectiveGroupId ?? null,
          folder_id: targetFolder,
          title,
          content,
          tags: [],
          properties: {},
          is_pinned: false,
          is_deleted: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        set((state) => ({
          notes: [optimisticNote, ...state.notes],
          activeNoteId: optimisticNote.id,
          openTabIds: [optimisticNote.id, ...state.openTabIds],
        }));

        if (isSupabaseConfigured && userId) {
          set({ syncStatus: 'saving' });
          try {
            await notesService.createNote(userId, {
              id: newId,
              title,
              content,
              folder_id: isValidUuid(targetFolder) ? targetFolder : null,
              group_id: isValidUuid(effectiveGroupId) ? effectiveGroupId : null,
            });
            set({ syncStatus: 'synced' });
          } catch (err) {
            console.warn('Заметка создана локально, но не отправлена в Supabase:', err);
            set({ syncStatus: 'error' });
          }
        }

        return optimisticNote;
      },

      moveNoteToFolder: async (noteId, folderId) => {
        const { userId } = get();
        set((state) => ({
          notes: state.notes.map((n) =>
            n.id === noteId ? { ...n, folder_id: folderId } : n
          ),
        }));

        if (isSupabaseConfigured && userId && isValidUuid(noteId)) {
          try {
            await notesService.updateNote(noteId, {
              folder_id: isValidUuid(folderId) ? folderId : null,
            });
          } catch (err) {
            console.warn('Ошибка перемещения заметки в Supabase:', err);
          }
        }
      },

      transferNoteToGroup: async (noteId, targetGroupId, targetFolderId = null) => {
        const { userId } = get();
        const normalizedGroupId = targetGroupId || null;
        const normalizedFolderId = targetFolderId || null;

        set((state) => ({
          notes: state.notes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  group_id: normalizedGroupId,
                  folder_id: normalizedFolderId,
                  updated_at: new Date().toISOString(),
                }
              : n
          ),
        }));

        if (isSupabaseConfigured && userId && isValidUuid(noteId)) {
          try {
            await notesService.transferNoteToGroup(noteId, normalizedGroupId, normalizedFolderId);
          } catch (err) {
            console.warn('[useNotesStore] Ошибка перемещения заметки между группами в Supabase:', err);
          }
        }
      },

      deleteNote: async (id) => {
        const { userId, notes, activeNoteId, openTabIds } = get();
        const remaining = notes.filter((n) => n.id !== id);
        const remainingTabs = openTabIds.filter((tabId) => tabId !== id);
        set({
          notes: remaining,
          openTabIds: remainingTabs,
          activeNoteId: activeNoteId === id ? (remainingTabs[0] ?? remaining[0]?.id ?? null) : activeNoteId,
        });

        if (isSupabaseConfigured && userId && isValidUuid(id)) {
          try {
            await notesService.softDeleteNote(id);
          } catch (err) {
            console.warn('Ошибка удаления заметки в Supabase:', err);
          }
        }
      },

      createFolder: async (name, parentId = null, groupId = null) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const { userId, folders } = get();
        const activeGroup = useGroupStore.getState().activeGroupId;
        const effectiveGroupId = groupId !== null ? groupId : activeGroup;
        const newFolderId = generateUuid();

        const optimisticFolder: Folder = {
          id: newFolderId,
          user_id: userId ?? 'local',
          group_id: effectiveGroupId,
          parent_id: parentId,
          name: trimmed,
          sort_order: folders.length,
        };

        set((state) => ({
          folders: [...state.folders, optimisticFolder],
          activeFolderId: optimisticFolder.id,
        }));

        if (isSupabaseConfigured && userId) {
          try {
            await notesService.createFolder(
              userId,
              trimmed,
              parentId,
              newFolderId,
              isValidUuid(effectiveGroupId) ? effectiveGroupId : null
            );
          } catch (err) {
            console.warn('Папка создана локально, но не отправлена в Supabase:', err);
          }
        }
      },

      togglePinFolder: async (folderId) => {
        const { folders, userId } = get();
        const target = folders.find((f) => f.id === folderId);
        if (!target) return;
        const nextPinned = !target.is_pinned;

        set({
          folders: folders.map((f) =>
            f.id === folderId ? { ...f, is_pinned: nextPinned } : f
          ),
        });

        if (isSupabaseConfigured && userId && isValidUuid(folderId)) {
          try {
            // сохраняем в БД при наличии колонки
            await supabase.from('folders').update({ is_pinned: nextPinned }).eq('id', folderId);
          } catch {
            // локальный персист уже работает
          }
        }
      },

      deleteFolder: async (id) => {
        const { userId, activeFolderId, folders } = get();

        // Собираем саму папку и все вложенные в неё подпапки
        const toDelete = new Set<string>([id]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const f of folders) {
            if (f.parent_id && toDelete.has(f.parent_id) && !toDelete.has(f.id)) {
              toDelete.add(f.id);
              changed = true;
            }
          }
        }

        set((state) => ({
          folders: state.folders.filter((f) => !toDelete.has(f.id)),
          notes: state.notes.map((n) =>
            n.folder_id && toDelete.has(n.folder_id) ? { ...n, folder_id: null } : n
          ),
          activeFolderId: activeFolderId && toDelete.has(activeFolderId) ? null : activeFolderId,
        }));

        if (isSupabaseConfigured && userId && isValidUuid(id)) {
          try {
            await notesService.deleteFolder(id);
          } catch (err) {
            console.warn('Ошибка удаления папки в Supabase:', err);
          }
        }
      },

      openOrCreateNoteByTitle: async (title, quotedText) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) return;

        const existing = get().notes.find(
          (n) => n.title.trim().toLowerCase() === cleanTitle.toLowerCase()
        );

        if (existing) {
          set({ activeNoteId: existing.id });
          return;
        }

        const initialContent = quotedText
          ? `# ${cleanTitle}\n\n> ${quotedText}\n\n`
          : `# ${cleanTitle}\n\n`;

        await get().createNote({ title: cleanTitle, content: initialContent });
      },

      importNotes: async (items) => {
        if (items.length === 0) return 0;
        const { userId, activeFolderId, folders } = get();
        const owner = userId ?? 'local';
        const now = new Date().toISOString();

        const allFolders = [...folders];
        const newFolders: Folder[] = [];

        // Строит всю вложенную цепочку папок: ['Root', 'Sub1', 'Sub2']
        const resolveFolderPath = (pathSegments: string[]): string | null => {
          if (pathSegments.length === 0) return activeFolderId;

          let currentParentId: string | null = null;
          for (const segment of pathSegments) {
            const cleanName = segment.trim();
            if (!cleanName) continue;

            const existing = allFolders.find(
              (f) =>
                f.parent_id === currentParentId &&
                f.name.toLowerCase() === cleanName.toLowerCase()
            );

            if (existing) {
              currentParentId = existing.id;
            } else {
              const created: Folder = {
                id: generateUuid(),
                user_id: owner,
                parent_id: currentParentId,
                name: cleanName,
                sort_order: allFolders.length,
              };
              allFolders.push(created);
              newFolders.push(created);
              currentParentId = created.id;
            }
          }
          return currentParentId;
        };

        const newNotes: Note[] = items.map((item) => ({
          id: generateUuid(),
          user_id: owner,
          folder_id: resolveFolderPath(item.folderPath),
          title: item.title,
          content: item.content,
          tags: item.tags,
          properties: item.properties,
          is_pinned: false,
          is_deleted: false,
          created_at: now,
          updated_at: now,
        }));

        set((state) => ({
          folders: [...state.folders, ...newFolders],
          notes: [...newNotes, ...state.notes],
          activeNoteId: newNotes[0].id,
        }));

        if (isSupabaseConfigured && userId) {
          set({ syncStatus: 'saving' });
          try {
            for (const f of newFolders) {
              await notesService.createFolder(userId, f.name, f.parent_id, f.id);
            }
            await notesService.createNotesBatch(userId, newNotes);
            set({ syncStatus: 'synced' });
          } catch (err) {
            console.warn('Импорт сохранён локально, но не отправлен в Supabase:', err);
            set({ syncStatus: 'error' });
          }
        }

        return newNotes.length;
      },

      pushVaultToCloud: async () => {
        const { userId, notes, folders } = get();
        if (!userId || !isSupabaseConfigured) {
          throw new Error('Войдите в аккаунт, чтобы выгрузить заметки в облако');
        }
        set({ syncStatus: 'saving' });
        try {
          // Исключаем заметки и папки групп из выгрузки личного хранилища в облако, чтобы предотвратить утечку
          const personalNotes = notes.filter((n) => !n.group_id);
          const personalFolders = folders.filter((f) => !f.group_id);
          const result = await notesService.uploadVaultToCloud(userId, personalNotes, personalFolders);

          // Обновляем локальные заметки и папки актуальными UUID из облака
          const groupNotes = notes.filter((n) => n.group_id);
          const groupFolders = folders.filter((f) => f.group_id);

          set({
            notes: [...result.updatedNotes, ...groupNotes],
            folders: [...result.updatedFolders, ...groupFolders],
            syncStatus: 'synced',
          });

          return { notesCount: result.notesCount, foldersCount: result.foldersCount };
        } catch (err) {
          set({ syncStatus: 'error' });
          throw err;
        }
      },

      applyRemoteUpdate: (updatedNote) => {
        if (isDeprecatedPatchnote(updatedNote)) return;
        const sanitized: Note = {
          ...updatedNote,
          content: updatedNote.content ?? '',
          title: updatedNote.title ?? 'Без названия',
        };
        set((state) => ({
          notes: state.notes.some((n) => n.id === sanitized.id)
            ? state.notes.map((n) => (n.id === sanitized.id ? sanitized : n))
            : [sanitized, ...state.notes],
        }));
      },

      applyRemoteFolderUpdate: (folder) => {
        set((state) => ({
          folders: state.folders.some((f) => f.id === folder.id)
            ? state.folders.map((f) => (f.id === folder.id ? folder : f))
            : [...state.folders, folder],
        }));
      },
    }),
    {
      name: 'mizu-vault-storage-v2',
      partialize: (state) => ({
        folders: state.folders,
        notes: state.notes,
        activeFolderId: state.activeFolderId,
        activeNoteId: state.activeNoteId,
        openTabIds: state.openTabIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const filteredNotes = (state.notes || []).filter((n) => !isDeprecatedPatchnote(n));
        const filteredTabs = (state.openTabIds || []).filter(
          (id) => id !== 'demo-3' && filteredNotes.some((n) => n.id === id)
        );
        let nextActiveId = state.activeNoteId;
        if (nextActiveId === 'demo-3' || !filteredNotes.some((n) => n.id === nextActiveId)) {
          nextActiveId = filteredTabs[0] ?? filteredNotes[0]?.id ?? null;
        }

        state.notes = filteredNotes;
        state.openTabIds = filteredTabs.length > 0 ? filteredTabs : (nextActiveId ? [nextActiveId] : []);
        state.activeNoteId = nextActiveId;

        useNotesStore.setState({
          notes: state.notes,
          openTabIds: state.openTabIds,
          activeNoteId: state.activeNoteId,
        });
      },
    }
  )
);
