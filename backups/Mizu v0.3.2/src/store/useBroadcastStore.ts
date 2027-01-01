import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BroadcastRelease } from '../types/broadcast';
import { SYSTEM_BROADCASTS, DELETED_SYSTEM_BROADCAST_IDS } from '../data/broadcasts';
import { useNotesStore } from './useNotesStore';

interface BroadcastState {
  broadcasts: BroadcastRelease[];
  readBroadcastIds: string[];
  deletedBroadcastIds: string[];
  activeBroadcastModal: BroadcastRelease | null;

  // Actions
  markAsRead: (id: string) => void;
  openBroadcastModal: (broadcast: BroadcastRelease) => void;
  closeBroadcastModal: () => void;
  deleteBroadcast: (id: string) => void;
  clearAllBroadcasts: () => void;
  
  // Добавление / рассылка нового патчноута (разработчиком)
  publishBroadcast: (newRelease: BroadcastRelease, deliverToVaultAsNote?: boolean) => Promise<{ success: boolean; noteCreated?: boolean }>;
  
  // Получить непрочитанные
  getUnreadCount: () => number;
  
  // Доставить патчноут прямо в активное хранилище заметок как markdown-файл
  deliverBroadcastToVault: (broadcast: BroadcastRelease) => Promise<boolean>;
}

export const useBroadcastStore = create<BroadcastState>()(
  persist(
    (set, get) => ({
      broadcasts: [...SYSTEM_BROADCASTS],
      readBroadcastIds: [],
      deletedBroadcastIds: [...DELETED_SYSTEM_BROADCAST_IDS],
      activeBroadcastModal: null,

      markAsRead: (id: string) => {
        set((state) => ({
          readBroadcastIds: state.readBroadcastIds.includes(id)
            ? state.readBroadcastIds
            : [...state.readBroadcastIds, id],
        }));
      },

      openBroadcastModal: (broadcast: BroadcastRelease) => {
        set({ activeBroadcastModal: broadcast });
        get().markAsRead(broadcast.id);
      },

      closeBroadcastModal: () => {
        set({ activeBroadcastModal: null });
      },

      deleteBroadcast: (id: string) => {
        set((state) => ({
          broadcasts: state.broadcasts.filter((b) => b.id !== id),
          readBroadcastIds: state.readBroadcastIds.filter((readId) => readId !== id),
          deletedBroadcastIds: state.deletedBroadcastIds.includes(id)
            ? state.deletedBroadcastIds
            : [...state.deletedBroadcastIds, id],
          activeBroadcastModal:
            state.activeBroadcastModal?.id === id ? null : state.activeBroadcastModal,
        }));
      },

      clearAllBroadcasts: () => {
        set((state) => {
          const allCurrentIds = state.broadcasts.map((b) => b.id);
          const mergedDeleted = Array.from(
            new Set([...state.deletedBroadcastIds, ...allCurrentIds, ...DELETED_SYSTEM_BROADCAST_IDS])
          );
          return {
            broadcasts: [],
            readBroadcastIds: [],
            deletedBroadcastIds: mergedDeleted,
            activeBroadcastModal: null,
          };
        });
      },

      getUnreadCount: () => {
        const { broadcasts, readBroadcastIds } = get();
        return broadcasts.filter((b) => !readBroadcastIds.includes(b.id)).length;
      },

      deliverBroadcastToVault: async (broadcast: BroadcastRelease) => {
        const notesStore = useNotesStore.getState();
        const existingNote = notesStore.notes.find(
          (n) => n.title.toLowerCase() === broadcast.title.toLowerCase() ||
                 (n.properties && n.properties['broadcast_id'] === broadcast.id)
        );

        if (existingNote) {
          notesStore.openTab(existingNote.id);
          return true;
        }

        try {
          const created = await notesStore.createNote({
            title: broadcast.title,
            content: broadcast.content,
            folderId: null,
          });

          // Добавляем frontmatter/свойства
          notesStore.setNoteProperty('версия', broadcast.version);
          notesStore.setNoteProperty('тип', broadcast.type);
          notesStore.setNoteProperty('дата', broadcast.date);
          notesStore.setNoteProperty('broadcast_id', broadcast.id);

          notesStore.openTab(created.id);
          return true;
        } catch (err) {
          console.error('Не удалось доставить патчноут в хранилище:', err);
          return false;
        }
      },

      publishBroadcast: async (newRelease: BroadcastRelease, deliverToVaultAsNote = true) => {
        set((state) => {
          const existingIdx = state.broadcasts.findIndex((b) => b.id === newRelease.id);
          let updatedList: BroadcastRelease[];
          if (existingIdx !== -1) {
            updatedList = [...state.broadcasts];
            updatedList[existingIdx] = newRelease;
          } else {
            updatedList = [newRelease, ...state.broadcasts];
          }
          return {
            broadcasts: updatedList,
            // Если патчноут ранее был в удаленных, возвращаем при новой публикации
            deletedBroadcastIds: state.deletedBroadcastIds.filter((id) => id !== newRelease.id),
          };
        });

        let noteCreated = false;
        if (deliverToVaultAsNote) {
          noteCreated = await get().deliverBroadcastToVault(newRelease);
        }

        return { success: true, noteCreated };
      },
    }),
    {
      name: 'mizu-broadcasts-store',
      partialize: (state) => ({
        readBroadcastIds: state.readBroadcastIds,
        deletedBroadcastIds: state.deletedBroadcastIds,
        broadcasts: state.broadcasts,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;

        if (!Array.isArray(state.deletedBroadcastIds)) {
          state.deletedBroadcastIds = [];
        }

        // Автоматически добавляем все системные удаленные ID
        for (const delId of DELETED_SYSTEM_BROADCAST_IDS) {
          if (!state.deletedBroadcastIds.includes(delId)) {
            state.deletedBroadcastIds.push(delId);
          }
        }

        const deletedSet = new Set(state.deletedBroadcastIds);

        // Очищаем текущие и прочитанные патчноуты у всех участников от удаленных ID
        state.broadcasts = (state.broadcasts || []).filter((b) => !deletedSet.has(b.id));
        state.readBroadcastIds = (state.readBroadcastIds || []).filter((id) => !deletedSet.has(id));

        // Добавляем новые SYSTEM_BROADCASTS, если они еще не добавлены и не удалены
        const existingIds = new Set(state.broadcasts.map((b) => b.id));
        const missing = SYSTEM_BROADCASTS.filter(
          (b) => !existingIds.has(b.id) && !deletedSet.has(b.id)
        );
        if (missing.length > 0) {
          state.broadcasts = [...missing, ...state.broadcasts];
        }
      },
    }
  )
);
