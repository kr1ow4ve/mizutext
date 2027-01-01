import { supabase } from '../lib/supabase';
import type { SharedTheme, SharedThemeAuthor } from '../types/community';
import type { ThemeColors } from '../store/useSettingsStore';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string | null | undefined): id is string {
  return Boolean(id && UUID_REGEX.test(id));
}

export interface PublishThemeParams {
  name: string;
  themeData: ThemeColors | Record<string, unknown>;
  description?: string | null;
  tags?: string[];
  groupId?: string | null;
}

export interface FetchPublicThemesOptions {
  tag?: string;
  search?: string;
  sortBy?: 'popular' | 'recent' | 'featured';
  limit?: number;
  offset?: number;
}

export const COMMUNITY_THEME_TAGS = [
  'all',
  'dark',
  'light',
  'minimal',
  'ocean',
  'vibrant',
  'glass',
  'forest',
  'retro',
] as const;

/**
 * Сервис работы с комьюнити-темами оформления (публикация, просмотр каталога, счетчик загрузок).
 */
export const themesCommunityService = {
  /**
   * Опубликовать тему в каталог комьюнити или для участников определенной группы.
   */
  async publishTheme(params: PublishThemeParams): Promise<SharedTheme> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Необходимо войти в аккаунт для публикации темы');
    }

    const payload = {
      author_id: user.id,
      group_id: isValidUuid(params.groupId) ? params.groupId : null,
      name: params.name.trim(),
      description: params.description?.trim() || null,
      theme_data: params.themeData,
      tags: Array.isArray(params.tags) ? params.tags.map((t) => t.trim().toLowerCase()) : [],
      downloads: 0,
      is_featured: false,
    };

    const { data, error } = await supabase
      .from('shared_themes')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('[themesCommunityService] Error publishing theme:', error);
      throw error;
    }

    return data as SharedTheme;
  },

  /**
   * Загрузить список публичных тем из каталога комьюнити с фильтрацией и сортировкой.
   */
  async fetchPublicThemes(options: FetchPublicThemesOptions = {}): Promise<SharedTheme[]> {
    const {
      tag,
      search,
      sortBy = 'popular',
      limit = 50,
      offset = 0,
    } = options;

    let query = supabase
      .from('shared_themes')
      .select('*')
      .is('group_id', null);

    // Фильтрация по тегу
    if (tag && tag !== 'all') {
      query = query.contains('tags', [tag.toLowerCase().trim()]);
    }

    // Текстовый поиск по названию или описанию
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query = query.or(`name.ilike.${term},description.ilike.${term}`);
    }

    // Сортировка
    if (sortBy === 'popular') {
      query = query.order('downloads', { ascending: false }).order('created_at', { ascending: false });
    } else if (sortBy === 'featured') {
      query = query
        .order('is_featured', { ascending: false })
        .order('downloads', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    // Пагинация
    query = query.range(offset, offset + limit - 1);

    const { data: themes, error } = await query;

    if (error) {
      console.error('[themesCommunityService] Error fetching public themes:', error);
      throw error;
    }

    if (!themes || themes.length === 0) return [];

    // Обогащаем темы данными об авторах
    return await this.enrichThemesWithAuthors(themes as SharedTheme[]);
  },

  /**
   * Загрузить темы, опубликованные внутри конкретной группы.
   */
  async fetchGroupThemes(groupId: string): Promise<SharedTheme[]> {
    if (!isValidUuid(groupId)) return [];

    const { data: themes, error } = await supabase
      .from('shared_themes')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[themesCommunityService] Error fetching group themes:', error);
      throw error;
    }

    if (!themes || themes.length === 0) return [];

    return await this.enrichThemesWithAuthors(themes as SharedTheme[]);
  },

  /**
   * Загрузить тему по ID и инкрементировать счетчик скачиваний.
   */
  async downloadTheme(themeId: string): Promise<SharedTheme> {
    if (!isValidUuid(themeId)) {
      throw new Error('Некорректный ID темы');
    }

    // 1. Получаем данные темы
    const { data: theme, error } = await supabase
      .from('shared_themes')
      .select('*')
      .eq('id', themeId)
      .single();

    if (error || !theme) {
      console.error('[themesCommunityService] Error fetching theme for download:', error);
      throw error || new Error('Тема не найдена');
    }

    // 2. Инкрементируем счетчик загрузок
    try {
      const { error: rpcErr } = await supabase.rpc('increment_theme_downloads', {
        theme_id: themeId,
      });

      if (rpcErr) {
        // Fallback: прямой update
        await supabase
          .from('shared_themes')
          .update({ downloads: (theme.downloads ?? 0) + 1 })
          .eq('id', themeId);
      }
    } catch {
      // Игнорируем ошибку счетчика скачиваний, чтобы не блокировать установку темы
    }

    return {
      ...theme,
      downloads: (theme.downloads ?? 0) + 1,
    } as SharedTheme;
  },

  /**
   * Загрузить темы, созданные текущим пользователем.
   */
  async fetchUserSharedThemes(userId?: string): Promise<SharedTheme[]> {
    let currentUserId = userId;
    if (!currentUserId) {
      const { data: authData } = await supabase.auth.getUser();
      currentUserId = authData.user?.id;
    }
    if (!currentUserId) return [];

    const { data: themes, error } = await supabase
      .from('shared_themes')
      .select('*')
      .eq('author_id', currentUserId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[themesCommunityService] Error fetching user shared themes:', error);
      throw error;
    }

    return (themes ?? []) as SharedTheme[];
  },

  /**
   * Удалить опубликованную тему (только автор).
   */
  async deleteSharedTheme(themeId: string): Promise<void> {
    if (!isValidUuid(themeId)) return;

    const { error } = await supabase
      .from('shared_themes')
      .delete()
      .eq('id', themeId);

    if (error) {
      console.error('[themesCommunityService] Error deleting shared theme:', error);
      throw error;
    }
  },

  /**
   * Приватный хелпер для обогащения списка тем именами и аватарами авторов из profiles.
   */
  async enrichThemesWithAuthors(themes: SharedTheme[]): Promise<SharedTheme[]> {
    const authorIds = Array.from(new Set(themes.map((t) => t.author_id).filter(isValidUuid)));
    if (authorIds.length === 0) return themes;

    let authorMap = new Map<string, SharedThemeAuthor>();

    try {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .in('id', authorIds);

      if (profiles) {
        authorMap = new Map(
          profiles.map((p) => [
            p.id,
            {
              id: p.id,
              username: p.username,
              display_name: p.display_name,
              avatar_url: p.avatar_url,
            },
          ])
        );
      }
    } catch (e) {
      console.warn('[themesCommunityService] Unable to enrich themes with profiles:', e);
    }

    return themes.map((t) => ({
      ...t,
      author: authorMap.get(t.author_id),
    }));
  },
};
