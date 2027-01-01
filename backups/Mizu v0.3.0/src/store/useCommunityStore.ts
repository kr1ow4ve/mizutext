import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SharedTheme } from '../types/community';
import {
  themesCommunityService,
  COMMUNITY_THEME_TAGS,
  type PublishThemeParams,
  type FetchPublicThemesOptions,
} from '../services/themesCommunityService';
import {
  useSettingsStore,
  THEME_PRESETS,
  THEME_GALLERY,
  type ThemeColors,
  type ThemePreset,
  type GradientConfig,
} from './useSettingsStore';
import { useAuthStore } from './useAuthStore';

export { COMMUNITY_THEME_TAGS };

export interface CommunityState {
  // Данные тем
  themes: SharedTheme[];
  userThemes: SharedTheme[];
  groupThemes: Record<string, SharedTheme[]>;
  loading: boolean;
  publishing: boolean;
  installingThemeId: string | null;
  error: string | null;

  // Фильтры каталога
  selectedTag: string;
  searchQuery: string;
  sortBy: 'popular' | 'recent' | 'featured';
  lastFetchedAt: number | null;

  // Управление фильтрами
  setSelectedTag: (tag: string) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sortBy: 'popular' | 'recent' | 'featured') => void;
  clearError: () => void;

  // Загрузка тем
  loadThemes: (options?: {
    force?: boolean;
    tag?: string;
    search?: string;
    sortBy?: 'popular' | 'recent' | 'featured';
  }) => Promise<void>;
  loadUserThemes: (userId?: string) => Promise<void>;
  loadGroupThemes: (groupId: string) => Promise<void>;

  // Публикация и управление темами
  publishTheme: (params: PublishThemeParams) => Promise<SharedTheme>;
  publishCurrentTheme: (params: {
    name: string;
    description?: string;
    tags?: string[];
    groupId?: string | null;
  }) => Promise<SharedTheme>;
  downloadTheme: (themeId: string) => Promise<SharedTheme>;
  installThemeToSlot: (theme: SharedTheme) => string;
  deleteTheme: (themeId: string) => Promise<void>;

  // Селектор отфильтрованных тем
  getFilteredThemes: () => SharedTheme[];
}

/**
 * Преобразовать объект SharedTheme в валидный ThemePreset для помещения в слот customThemes.
 */
export function extractThemePresetFromShared(theme: SharedTheme): ThemePreset {
  const data = theme.theme_data as Record<string, unknown>;

  let colors: ThemeColors;
  if (data && typeof data.colors === 'object' && data.colors !== null) {
    colors = data.colors as unknown as ThemeColors;
  } else {
    colors = data as unknown as ThemeColors;
  }

  let isDark = true;
  if (typeof data?.isDark === 'boolean') {
    isDark = data.isDark;
  } else if (theme.tags.includes('light')) {
    isDark = false;
  } else if (theme.tags.includes('dark')) {
    isDark = true;
  }

  const gradientConfig = (data?.gradientConfig as GradientConfig | undefined) ?? undefined;
  const useGradientAccent =
    typeof data?.useGradientAccent === 'boolean' ? data.useGradientAccent : true;
  const useGradientHighlight =
    typeof data?.useGradientHighlight === 'boolean' ? data.useGradientHighlight : false;

  return {
    id: theme.id,
    name: theme.name,
    description: theme.description ?? undefined,
    isDark,
    useGradientAccent,
    useGradientHighlight,
    gradientConfig,
    colors,
  };
}

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 минуты кэш перед фоновой ревалидацией

export const useCommunityStore = create<CommunityState>()(
  persist(
    (set, get) => ({
      themes: [],
      userThemes: [],
      groupThemes: {},
      loading: false,
      publishing: false,
      installingThemeId: null,
      error: null,

      selectedTag: 'all',
      searchQuery: '',
      sortBy: 'popular',
      lastFetchedAt: null,

      setSelectedTag: (tag) => {
        set({ selectedTag: tag });
      },

      setSearchQuery: (query) => {
        set({ searchQuery: query });
      },

      setSortBy: (sortBy) => {
        set({ sortBy });
      },

      clearError: () => set({ error: null }),

      loadThemes: async (options) => {
        const { force = false, tag, search, sortBy } = options ?? {};
        const state = get();

        if (tag !== undefined) set({ selectedTag: tag });
        if (search !== undefined) set({ searchQuery: search });
        if (sortBy !== undefined) set({ sortBy });

        const activeTag = tag ?? get().selectedTag;
        const activeSearch = search ?? get().searchQuery;
        const activeSort = sortBy ?? get().sortBy;

        const isFresh =
          !force &&
          state.themes.length > 0 &&
          state.lastFetchedAt !== null &&
          Date.now() - state.lastFetchedAt < CACHE_TTL_MS &&
          activeTag === 'all' &&
          !activeSearch;

        if (isFresh) {
          return;
        }

        set({ loading: true, error: null });

        try {
          const fetchOptions: FetchPublicThemesOptions = {
            tag: activeTag !== 'all' ? activeTag : undefined,
            search: activeSearch.trim() || undefined,
            sortBy: activeSort,
          };

          const fetchedThemes = await themesCommunityService.fetchPublicThemes(fetchOptions);

          set({
            themes: fetchedThemes,
            loading: false,
            lastFetchedAt: Date.now(),
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось загрузить темы комьюнити';
          console.error('[useCommunityStore] loadThemes error:', err);
          set({ error: message, loading: false });
        }
      },

      loadUserThemes: async (userId) => {
        try {
          const currentUserId = userId || useAuthStore.getState().user?.id;
          if (!currentUserId) {
            set({ userThemes: [] });
            return;
          }
          const myThemes = await themesCommunityService.fetchUserSharedThemes(currentUserId);
          set({ userThemes: myThemes });
        } catch (err) {
          console.error('[useCommunityStore] loadUserThemes error:', err);
        }
      },

      loadGroupThemes: async (groupId) => {
        try {
          const groupThemesList = await themesCommunityService.fetchGroupThemes(groupId);
          set((state) => ({
            groupThemes: {
              ...state.groupThemes,
              [groupId]: groupThemesList,
            },
          }));
        } catch (err) {
          console.error('[useCommunityStore] loadGroupThemes error:', err);
        }
      },

      publishTheme: async (params) => {
        set({ publishing: true, error: null });
        try {
          const published = await themesCommunityService.publishTheme(params);
          set((state) => ({
            themes: [published, ...state.themes.filter((t) => t.id !== published.id)],
            userThemes: [published, ...state.userThemes.filter((t) => t.id !== published.id)],
            publishing: false,
          }));
          return published;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось опубликовать тему';
          set({ error: message, publishing: false });
          throw err;
        }
      },

      publishCurrentTheme: async (params) => {
        const settings = useSettingsStore.getState();
        const custom = settings.customThemes.find((c) => c.id === settings.presetId);
        const preset =
          THEME_PRESETS.find((p) => p.id === settings.presetId) ||
          THEME_GALLERY.find((g) => g.id === settings.presetId);
        const isDark = custom ? custom.isDark ?? true : preset ? preset.isDark : true;

        const themeData = {
          colors: settings.colors,
          gradientConfig: settings.gradientConfig,
          useGradientAccent: settings.useGradientAccent,
          useGradientHighlight: settings.useGradientHighlight,
          isDark,
        };

        const resolvedTags = Array.isArray(params.tags) && params.tags.length > 0
          ? params.tags
          : [isDark ? 'dark' : 'light'];

        return await get().publishTheme({
          name: params.name,
          description: params.description,
          tags: resolvedTags,
          groupId: params.groupId,
          themeData,
        });
      },

      downloadTheme: async (themeId) => {
        try {
          const updated = await themesCommunityService.downloadTheme(themeId);
          set((state) => ({
            themes: state.themes.map((t) => (t.id === themeId ? updated : t)),
            userThemes: state.userThemes.map((t) => (t.id === themeId ? updated : t)),
          }));
          return updated;
        } catch (err) {
          console.warn('[useCommunityStore] downloadTheme warning:', err);
          const existing = get().themes.find((t) => t.id === themeId);
          if (existing) return existing;
          throw err;
        }
      },

      installThemeToSlot: (theme) => {
        set({ installingThemeId: theme.id });
        try {
          const preset = extractThemePresetFromShared(theme);
          const settingsStore = useSettingsStore.getState();
          const slotId = settingsStore.addCustomThemeFromGallery(preset);

          void get()
            .downloadTheme(theme.id)
            .catch(() => {});

          set({ installingThemeId: null });
          return slotId;
        } catch (err) {
          set({ installingThemeId: null });
          const message =
            err instanceof Error ? err.message : 'Не удалось установить тему в слот';
          set({ error: message });
          throw err;
        }
      },

      deleteTheme: async (themeId) => {
        set({ error: null });
        try {
          await themesCommunityService.deleteSharedTheme(themeId);
          set((state) => ({
            themes: state.themes.filter((t) => t.id !== themeId),
            userThemes: state.userThemes.filter((t) => t.id !== themeId),
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось удалить тему';
          set({ error: message });
          throw err;
        }
      },

      getFilteredThemes: () => {
        const { themes, selectedTag, searchQuery, sortBy } = get();

        let result = [...themes];

        // Фильтрация по тегам
        if (selectedTag && selectedTag !== 'all') {
          const tagLower = selectedTag.toLowerCase().trim();
          result = result.filter((t) => {
            if (t.tags && t.tags.some((tag) => tag.toLowerCase() === tagLower)) {
              return true;
            }
            if (tagLower === 'dark') {
              return extractThemePresetFromShared(t).isDark;
            }
            if (tagLower === 'light') {
              return !extractThemePresetFromShared(t).isDark;
            }
            return false;
          });
        }

        // Фильтрация по текстовому поиску
        if (searchQuery && searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          result = result.filter((t) => {
            const matchName = t.name.toLowerCase().includes(query);
            const matchDesc = Boolean(t.description?.toLowerCase().includes(query));
            const matchAuthor = Boolean(
              t.author?.username?.toLowerCase().includes(query) ||
                t.author?.display_name?.toLowerCase().includes(query)
            );
            const matchTags = t.tags && t.tags.some((tag) => tag.toLowerCase().includes(query));
            return matchName || matchDesc || matchAuthor || matchTags;
          });
        }

        // Сортировка
        result.sort((a, b) => {
          if (sortBy === 'popular') {
            return (b.downloads ?? 0) - (a.downloads ?? 0);
          }
          if (sortBy === 'featured') {
            if (b.is_featured !== a.is_featured) {
              return b.is_featured ? 1 : -1;
            }
            return (b.downloads ?? 0) - (a.downloads ?? 0);
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

        return result;
      },
    }),
    {
      name: 'mizu_community_themes_cache',
      partialize: (state) => ({
        themes: state.themes,
        userThemes: state.userThemes,
        lastFetchedAt: state.lastFetchedAt,
        selectedTag: state.selectedTag,
        sortBy: state.sortBy,
      }),
    }
  )
);
