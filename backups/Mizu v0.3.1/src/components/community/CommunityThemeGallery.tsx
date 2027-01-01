import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Palette,
  Check,
  Search,
  BookmarkPlus,
  ArrowLeft,
  Download,
  Share2,
  Sparkles,
  Trash2,
  AlertCircle,
  Loader2,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { useCommunityStore, COMMUNITY_THEME_TAGS } from '../../store/useCommunityStore';
import { useSettingsStore, MAX_CUSTOM_THEMES } from '../../store/useSettingsStore';
import { useAuthStore } from '../../store/useAuthStore';
import type { SharedTheme } from '../../types/community';

export interface CommunityThemeGalleryProps {
  isOpen?: boolean;
  onClose?: () => void;
  embedded?: boolean;
  onBackToSettings?: () => void;
  onThemeApplied?: (theme: SharedTheme) => void;
}

interface ThemeColorPalette {
  bgPrimary: string;
  bgSecondary: string;
  textNormal: string;
  textMuted: string;
  accent: string;
  accentGradient?: string;
  borderSubtle: string;
}

function extractColors(theme: SharedTheme): ThemeColorPalette {
  const data = theme.theme_data as Record<string, unknown> | undefined;
  const rawColors =
    data && typeof data.colors === 'object' && data.colors !== null
      ? (data.colors as Record<string, string>)
      : (data as Record<string, string> | undefined) ?? {};

  return {
    bgPrimary: rawColors.bgPrimary || '#18181b',
    bgSecondary: rawColors.bgSecondary || '#27272a',
    textNormal: rawColors.textNormal || '#f4f4f5',
    textMuted: rawColors.textMuted || '#a1a1aa',
    accent: rawColors.accent || '#7f6df2',
    accentGradient: rawColors.accentGradient,
    borderSubtle: rawColors.borderSubtle || 'rgba(255,255,255,0.1)',
  };
}

export const CommunityThemeGallery: React.FC<CommunityThemeGalleryProps> = ({
  isOpen = true,
  onClose,
  embedded = false,
  onBackToSettings,
  onThemeApplied,
}) => {
  const { user } = useAuthStore();
  const {
    loading,
    publishing,
    installingThemeId,
    selectedTag,
    searchQuery,
    sortBy,
    setSelectedTag,
    setSearchQuery,
    setSortBy,
    loadThemes,
    installThemeToSlot,
    publishCurrentTheme,
    deleteTheme,
    getFilteredThemes,
  } = useCommunityStore();

  const { presetId, customThemes } = useSettingsStore();

  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [showPublishPanel, setShowPublishPanel] = useState(false);
  const [publishName, setPublishName] = useState('');
  const [publishDesc, setPublishDesc] = useState('');
  const [publishTags, setPublishTags] = useState<string[]>(['dark', 'minimal']);

  // Инициализация тем
  useEffect(() => {
    if (isOpen) {
      void loadThemes();
    }
  }, [isOpen, loadThemes]);

  // Закрытие по Escape если модальное окно
  useEffect(() => {
    if (embedded || !isOpen || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, embedded, onClose]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const filteredThemes = useMemo(() => {
    return getFilteredThemes();
  }, [getFilteredThemes]);

  const handleApplyTheme = (theme: SharedTheme) => {
    const palette = extractColors(theme);
    const data = theme.theme_data as Record<string, unknown> | undefined;
    const isDark =
      typeof data?.isDark === 'boolean'
        ? (data.isDark as boolean)
        : !theme.tags.includes('light');

    useSettingsStore.setState({
      presetId: theme.id,
      colors: {
        ...useSettingsStore.getState().colors,
        ...palette,
      },
      useGradientAccent:
        typeof data?.useGradientAccent === 'boolean' ? data.useGradientAccent : true,
      useGradientHighlight:
        typeof data?.useGradientHighlight === 'boolean' ? data.useGradientHighlight : false,
      ...(isDark ? { lastDarkPresetId: theme.id } : { lastLightPresetId: theme.id }),
    });

    if (onThemeApplied) {
      onThemeApplied(theme);
    }
    showFeedback(`Тема «${theme.name}» применена!`);
  };

  const handleInstallToSlot = (theme: SharedTheme) => {
    if (customThemes.length >= MAX_CUSTOM_THEMES) {
      showFeedback(
        `Все ${MAX_CUSTOM_THEMES} слотов уже заполнены! Освободите место в настройках оформления.`,
        'error'
      );
      return;
    }

    try {
      handleApplyTheme(theme);
      installThemeToSlot(theme);
      showFeedback(`«${theme.name}» установлена в кастомный слот!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ошибка установки темы в слот';
      showFeedback(msg, 'error');
    }
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishName.trim()) {
      showFeedback('Введите название темы для публикации', 'error');
      return;
    }

    try {
      const published = await publishCurrentTheme({
        name: publishName.trim(),
        description: publishDesc.trim() || undefined,
        tags: publishTags,
      });

      showFeedback(`Тема «${published.name}» опубликована в каталоге Mizu!`);
      setShowPublishPanel(false);
      setPublishName('');
      setPublishDesc('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не удалось опубликовать тему';
      showFeedback(msg, 'error');
    }
  };

  const toggleTagSelection = (tag: string) => {
    if (publishTags.includes(tag)) {
      setPublishTags(publishTags.filter((t) => t !== tag));
    } else {
      setPublishTags([...publishTags, tag]);
    }
  };

  const handleDeleteTheme = async (theme: SharedTheme) => {
    if (!window.confirm(`Вы уверены, что хотите удалить тему «${theme.name}» из каталога?`)) {
      return;
    }

    try {
      await deleteTheme(theme.id);
      showFeedback('Тема удалена из каталога');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ошибка удаления темы';
      showFeedback(msg, 'error');
    }
  };

  if (!isOpen && !embedded) return null;

  const content = (
    <div className="flex flex-col h-full w-full bg-bg-elevated text-text-normal overflow-hidden">
      {/* Шапка каталога */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-bg-secondary/70">
        <div className="flex items-center gap-3">
          {onBackToSettings && (
            <button
              onClick={onBackToSettings}
              title="Назад в настройки"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition mr-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="p-2 rounded-xl bg-accent/15 text-accent border border-accent/25">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text-normal flex items-center gap-2">
              <span>Каталог тем Mizu Community</span>
              <span className="text-xs font-normal text-text-muted px-2 py-0.5 rounded-full bg-bg-primary border border-border-subtle">
                {filteredThemes.length} тем
              </span>
            </h3>
            <p className="text-xs text-text-muted">
              Уникальные авторские темы оформления от сообщества. Делитесь и устанавливайте в один клик.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <button
              onClick={() => setShowPublishPanel(!showPublishPanel)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                showPublishPanel
                  ? 'bg-accent text-white border-accent'
                  : 'bg-bg-primary text-text-normal border-border-subtle hover:bg-bg-hover hover:border-accent/40'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Опубликовать свою</span>
            </button>
          )}

          {!embedded && onClose && (
            <button
              onClick={onClose}
              title="Закрыть"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Панель публикации текущей темы */}
      {showPublishPanel && (
        <form
          onSubmit={handlePublishSubmit}
          className="mx-6 mt-4 p-4 rounded-2xl bg-bg-primary border border-accent/30 space-y-3 animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <h4 className="text-xs font-semibold text-text-normal">
                Поделиться текущим оформлением с сообществом
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setShowPublishPanel(false)}
              className="text-text-muted hover:text-text-normal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-text-muted mb-1">
                Название темы <span className="text-accent">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="например: Cyber Sakura, Nordic Dusk..."
                value={publishName}
                onChange={(e) => setPublishName(e.target.value)}
                className="w-full text-xs px-3 py-1.5 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-text-muted mb-1">
                Краткое описание (опционально)
              </label>
              <input
                type="text"
                placeholder="Мягкие неоновые тона и контрастный текст..."
                value={publishDesc}
                onChange={(e) => setPublishDesc(e.target.value)}
                className="w-full text-xs px-3 py-1.5 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-text-muted mb-1">Теги темы</label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {COMMUNITY_THEME_TAGS.filter((t) => t !== 'all').map((tag) => {
                const selected = publishTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTagSelection(tag)}
                    className={`text-[10px] px-2 py-0.5 rounded-md border font-medium transition ${
                      selected
                        ? 'bg-accent/20 text-accent border-accent'
                        : 'bg-bg-secondary text-text-muted border-border-subtle hover:text-text-normal'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPublishPanel(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={publishing || !publishName.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
            >
              {publishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Опубликовать в каталог</span>
            </button>
          </div>
        </form>
      )}

      {/* Уведомление / фидбек */}
      {feedback && (
        <div
          className={`mx-6 mt-3 px-3 py-2 rounded-lg text-xs flex items-center justify-between border animate-in fade-in ${
            feedback.type === 'error'
              ? 'bg-red-500/10 text-red-400 border-red-500/20'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        </div>
      )}

      {/* Панель поиска, сортировки и тегов */}
      <div className="px-6 py-3 border-b border-border-subtle bg-bg-secondary/40 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Поле поиска */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск тем по названию или описанию..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-8 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-text-muted hover:text-text-normal"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Сортировка */}
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-text-muted" />
            <span className="text-xs text-text-muted">Сортировка:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'recent' | 'featured')}
              className="text-xs bg-bg-primary text-text-normal border border-border-subtle rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-accent"
            >
              <option value="popular">Популярные</option>
              <option value="recent">Новые</option>
              <option value="featured">Рекомендуемые</option>
            </select>
          </div>
        </div>

        {/* Теги-фильтры */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {COMMUNITY_THEME_TAGS.map((tag) => {
            const isSelected = selectedTag === tag;
            const label =
              tag === 'all'
                ? 'Все'
                : tag === 'dark'
                ? 'Тёмные'
                : tag === 'light'
                ? 'Светлые'
                : `#${tag}`;

            return (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition ${
                  isSelected
                    ? 'bg-accent text-white border-accent shadow-xs'
                    : 'bg-bg-primary text-text-muted hover:text-text-normal border-border-subtle hover:bg-bg-hover'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Каталог карточек */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-text-muted text-xs gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
            <span>Загрузка комьюнити-тем...</span>
          </div>
        ) : filteredThemes.length === 0 ? (
          <div className="text-center py-16 text-text-muted text-xs bg-bg-primary rounded-2xl border border-border-subtle p-8 space-y-2">
            <Palette className="w-8 h-8 text-text-muted mx-auto opacity-50" />
            <div className="text-sm font-semibold text-text-normal">Темы не найдены</div>
            <div>Попробуйте изменить поисковый запрос или выбрать другой тег.</div>
            {user && (
              <button
                onClick={() => setShowPublishPanel(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:opacity-90 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Опубликовать свою первую тему</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {filteredThemes.map((theme) => {
              const palette = extractColors(theme);
              const isActive = presetId === theme.id;
              const isInstalling = installingThemeId === theme.id;
              const isAuthor = user?.id && theme.author_id === user.id;
              const isDark = !theme.tags.includes('light');

              return (
                <div
                  key={theme.id}
                  className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border transition-all text-left overflow-hidden cursor-pointer shadow-sm hover:shadow-md ${
                    isActive
                      ? 'ring-2 ring-accent border-accent/80'
                      : 'border-border-subtle hover:border-accent/40'
                  }`}
                  style={{ background: palette.bgPrimary }}
                  onClick={() => handleApplyTheme(theme)}
                >
                  <div>
                    {/* Верх карточки: цвета + бейдж */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        {[palette.bgSecondary, palette.textNormal, palette.accent].map((c, i) => (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-full border border-black/20 shadow-xs"
                            style={{ background: c }}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded font-medium border"
                          style={{
                            background: isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.7)',
                            borderColor: palette.borderSubtle,
                            color: palette.textMuted,
                          }}
                        >
                          {isDark ? 'Тёмная' : 'Светлая'}
                        </span>
                        {theme.is_featured && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            ★
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Название и описание */}
                    <div
                      style={{ color: palette.textNormal }}
                      className="font-bold text-sm mb-0.5 truncate"
                      title={theme.name}
                    >
                      {theme.name}
                    </div>

                    {theme.description && (
                      <p
                        style={{ color: palette.textMuted }}
                        className="text-[11px] line-clamp-2 mb-2"
                      >
                        {theme.description}
                      </p>
                    )}

                    {/* Превью градиента и стиля */}
                    <div
                      className="p-2 rounded-xl text-[11px] mb-2 border flex flex-col gap-1.5 select-none"
                      style={{
                        background: palette.bgSecondary,
                        borderColor: palette.borderSubtle,
                      }}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span style={{ color: palette.textMuted }}>
                          {theme.author?.display_name || theme.author?.username || 'Комьюнити'}
                        </span>
                        <span className="flex items-center gap-1" style={{ color: palette.textMuted }}>
                          <Download className="w-2.5 h-2.5" />
                          <span>{theme.downloads}</span>
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full w-full opacity-90"
                        style={{
                          background: palette.accentGradient || palette.accent,
                        }}
                      />
                    </div>

                    {/* Теги темы */}
                    {theme.tags.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap mb-2">
                        {theme.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[9px] px-1.5 py-0.2 rounded bg-black/15 dark:bg-white/10"
                            style={{ color: palette.textMuted }}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Нижняя панель действий */}
                  <div
                    className="flex items-center justify-between pt-2 border-t text-xs mt-1"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    {isActive ? (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-accent">
                        <Check className="w-3.5 h-3.5" />
                        <span>Активна</span>
                      </span>
                    ) : (
                      <span
                        style={{ color: palette.textMuted }}
                        className="text-[11px] group-hover:text-accent transition font-medium flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Применить</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      {isAuthor && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteTheme(theme);
                          }}
                          title="Удалить из каталога"
                          className="p-1 rounded text-text-muted hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInstallToSlot(theme);
                        }}
                        disabled={isInstalling}
                        title="Установить тему в слот кастомных тем"
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-black/20 hover:bg-black/35 dark:bg-white/20 dark:hover:bg-white/30 transition shadow-xs"
                        style={{ color: palette.textNormal }}
                      >
                        {isInstalling ? (
                          <Loader2 className="w-3 h-3 animate-spin text-accent" />
                        ) : (
                          <BookmarkPlus className="w-3 h-3 text-accent" />
                        )}
                        <span>В слот</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Нижний колонтитул */}
      {!embedded && (
        <div className="px-6 py-3 border-t border-border-subtle bg-bg-secondary/70 flex items-center justify-between text-xs text-text-muted">
          <span>Нажмите на тему для мгновенного предпросмотра</span>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-accent text-white font-medium hover:opacity-90 transition text-xs"
            >
              Готово
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (embedded) {
    return <div className="w-full h-full rounded-2xl overflow-hidden border border-border-subtle">{content}</div>;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-4xl max-h-[90vh] rounded-2xl bg-bg-elevated border border-border-subtle shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </div>
  );
};
export default CommunityThemeGallery;
