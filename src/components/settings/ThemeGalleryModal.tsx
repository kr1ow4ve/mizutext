import { publicUrl } from '../../lib/publicUrl';
import { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Palette,
  Check,
  Search,
  Sun,
  Moon,
  BookmarkPlus,
  ArrowLeft,
  Upload,
  Users,
} from 'lucide-react';
import {
  THEME_PRESETS,
  THEME_GALLERY,
  MAX_CUSTOM_THEMES,
  parseGradientToConfig,
  useSettingsStore,
} from '../../store/useSettingsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { hasGlobalPermission } from '../../lib/permissions';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { GlobalRole } from '../../types/community';
import { ALL_GALLERY_THEMES, type GalleryThemeItem } from '../../store/generatedThemes';
import { CommunityThemeGallery } from '../community/CommunityThemeGallery';

export type { GalleryThemeItem };

const isWallpaperTheme = (theme: GalleryThemeItem) => {
  return Boolean(
    theme.wallpaperUrl ||
      theme.id === 'cloud-harmony' ||
      theme.id === 'sakura-furin' ||
      theme.id === 'water-lilies'
  );
};

interface ThemeGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBackToSettings?: () => void;
}

export function ThemeGalleryModal({ isOpen, onClose, onBackToSettings }: ThemeGalleryModalProps) {
  const [galleryTab, setGalleryTab] = useState<'presets' | 'community'>('presets');
  const [filterMode, setFilterMode] = useState<'all' | 'dark' | 'light'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuthStore();
  const [userRole, setUserRole] = useState<GlobalRole>('user');

  useEffect(() => {
    if (!user?.id) {
      setUserRole('user');
      return;
    }
    const cachedProfileRaw = localStorage.getItem(`mizu_profile_${user.id}`);
    if (cachedProfileRaw) {
      try {
        const cached = JSON.parse(cachedProfileRaw);
        if (cached.global_role) {
          setUserRole(cached.global_role);
        }
      } catch {}
    }
    if (isSupabaseConfigured) {
      supabase
        .from('profiles')
        .select('global_role')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.global_role) {
            setUserRole(data.global_role);
          }
        });
    }
  }, [user?.id]);

  const canUseWallpaperThemes = hasGlobalPermission(userRole, 'canUseWallpaperThemes');

  const {
    presetId,
    customThemes,
    galleryUserThemes = [],
    applyPreset,
    saveCurrentAsCustomTheme,
    importThemesToGallery,
  } = useSettingsStore();

  // Закрытие модального окна по клавише Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const res = importThemesToGallery(content);
        setFeedback(res.message);
        setTimeout(() => setFeedback(null), 3500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Системные темы (из THEME_PRESETS)
  const systemThemes: GalleryThemeItem[] = useMemo(() => {
    return THEME_PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      isDark: p.isDark,
      useGradientAccent: p.useGradientAccent,
      useGradientHighlight: p.useGradientHighlight,
      gradientConfig: p.gradientConfig,
      colors: p.colors,
    }));
  }, []);

  // Все темы: системные пресеты + пользовательские загруженные + темы из THEME_GALLERY (Mizu Ocean, Nord, Rosé Pine и т.д.) + авторские из ALL_GALLERY_THEMES
  const allThemes: GalleryThemeItem[] = useMemo(() => {
    const existingIds = new Set(systemThemes.map((t) => t.id));

    // Пользовательские темы, загруженные прямо в галерею (.json)
    const userItems: GalleryThemeItem[] = (galleryUserThemes || []).map((u) => ({
      id: u.id,
      name: u.name,
      isDark: u.isDark,
      useGradientAccent: u.useGradientAccent ?? true,
      useGradientHighlight: u.useGradientHighlight ?? false,
      gradientConfig: u.gradientConfig ?? parseGradientToConfig(u.colors.accentGradient, u.colors.accent),
      colors: u.colors,
    }));
    for (const item of userItems) {
      existingIds.add(item.id);
    }

    // Добавляем темы из THEME_GALLERY, парся градиенты
    const galleryItems: GalleryThemeItem[] = THEME_GALLERY.filter((t) => !existingIds.has(t.id)).map((t) => ({
      id: t.id,
      name: t.name,
      isDark: t.isDark,
      useGradientAccent: t.useGradientAccent ?? true,
      useGradientHighlight: t.useGradientHighlight ?? false,
      gradientConfig: t.gradientConfig ?? parseGradientToConfig(t.colors.accentGradient, t.colors.accent),
      colors: t.colors,
      wallpaperUrl: t.wallpaperUrl,
      isExperimental: t.isExperimental,
    }));
    for (const item of galleryItems) {
      existingIds.add(item.id);
    }

    const uniqueGenerated = ALL_GALLERY_THEMES.filter((t) => !existingIds.has(t.id));
    return [...systemThemes, ...userItems, ...galleryItems, ...uniqueGenerated];
  }, [systemThemes, galleryUserThemes]);

  // Фильтрация: только "Все", "Тёмные" и "Светлые" + поиск
  const filteredThemes = useMemo(() => {
    let result = allThemes;

    // Для обычных пользователей без права canUseWallpaperThemes скрываем темы с обоями
    if (!canUseWallpaperThemes) {
      result = result.filter((t) => !isWallpaperTheme(t));
    }

    if (filterMode === 'dark') {
      result = result.filter((t) => t.isDark);
    } else if (filterMode === 'light') {
      result = result.filter((t) => !t.isDark);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
      );
    }

    return result;
  }, [allThemes, filterMode, searchQuery, canUseWallpaperThemes]);

  if (!isOpen) return null;

  const handleApplyTheme = (theme: GalleryThemeItem) => {
    const isWallpaper = isWallpaperTheme(theme);
    if (isWallpaper && !canUseWallpaperThemes) {
      setFeedback('Темы с фоновыми обоями недоступны для обычных пользователей');
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    const wallpaper = canUseWallpaperThemes
      ? theme.wallpaperUrl ||
        (theme.id === 'cloud-harmony'
          ? publicUrl('/wallpapers/cloud-harmony.jpg')
          : theme.id === 'sakura-furin'
          ? publicUrl('/wallpapers/sakura-furin.jpg')
          : theme.id === 'water-lilies'
          ? publicUrl('/wallpapers/water-lilies.jpg')
          : null)
      : null;

    if (wallpaper) {
      useSettingsStore.getState().setBackgroundConfig({
        imageUrl: wallpaper,
        isEnabled: true,
        useGlassmorphism: true,
      });
    }

    // Если тема известна как системный пресет, применяем через applyPreset
    const isPreset = THEME_PRESETS.some((s) => s.id === theme.id) || THEME_GALLERY.some((g) => g.id === theme.id);
    if (isPreset) {
      applyPreset(theme.id);
    } else {
      const config =
        theme.gradientConfig ??
        parseGradientToConfig(theme.colors.accentGradient, theme.colors.accent);
      const isDark = theme.isDark ?? true;
      useSettingsStore.setState({
        presetId: theme.id,
        colors: { ...theme.colors },
        useGradientAccent: theme.useGradientAccent ?? true,
        useGradientHighlight: theme.useGradientHighlight ?? false,
        gradientConfig: config,
        ...(isDark ? { lastDarkPresetId: theme.id } : { lastLightPresetId: theme.id }),
      });
    }
    setFeedback(`Тема «${theme.name}» применена!`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleSaveToSlot = (theme: GalleryThemeItem) => {
    if (customThemes.length >= MAX_CUSTOM_THEMES) {
      setFeedback(`Все ${MAX_CUSTOM_THEMES} слотов уже заполнены!`);
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    try {
      handleApplyTheme(theme);
      saveCurrentAsCustomTheme(theme.name);
      setFeedback(`«${theme.name}» добавлена в ваши кастомные слоты!`);
      setTimeout(() => setFeedback(null), 3000);
    } catch (e: any) {
      setFeedback(e?.message || 'Ошибка сохранения в слот');
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-4xl max-h-[90vh] rounded-2xl bg-bg-elevated text-text-normal border border-border-subtle shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модального окна */}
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
                <span>Галерея тем</span>
                <span className="text-xs font-normal text-text-muted px-2 py-0.5 rounded-full bg-bg-primary border border-border-subtle">
                  {allThemes.length} тем
                </span>
              </h3>
              <p className="text-xs text-text-muted">
                Выберите новое готовое оформление. Mizu with love &lt;3
              </p>
            </div>

            {/* Вкладки Пресеты / Комьюнити */}
            <div className="hidden sm:flex items-center gap-1 bg-bg-primary p-0.5 rounded-lg border border-border-subtle ml-3 text-xs">
              <button
                onClick={() => setGalleryTab('presets')}
                className={`px-3 py-1 rounded-md font-medium transition ${
                  galleryTab === 'presets'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Пресеты ({allThemes.length})
              </button>
              <button
                onClick={() => setGalleryTab('community')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition ${
                  galleryTab === 'community'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Комьюнити</span>
              </button>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
            title="Закрыть галерею"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {galleryTab === 'community' ? (
          <div className="flex-1 overflow-hidden flex flex-col">
            <CommunityThemeGallery embedded={true} onClose={onClose} />
          </div>
        ) : (
          <>
            {/* Панель фильтров: только "Все", "Тёмные", "Светлые" и поиск */}
            <div className="px-6 py-3 border-b border-border-subtle bg-bg-primary/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* 3 вкладки в меню: Все, Тёмные, Светлые */}
          <div className="flex items-center gap-1.5 bg-bg-secondary border border-border-subtle rounded-lg p-0.5">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                filterMode === 'all'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              Все ({allThemes.length})
            </button>
            <button
              onClick={() => setFilterMode('dark')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition ${
                filterMode === 'dark'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Тёмные ({allThemes.filter((t) => t.isDark).length})</span>
            </button>
            <button
              onClick={() => setFilterMode('light')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition ${
                filterMode === 'light'
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Светлые ({allThemes.filter((t) => !t.isDark).length})</span>
            </button>
          </div>

          {/* Поиск темы + кнопка загрузки нового .json */}
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileImport}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Загрузить новый .json файл темы в галерею"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-text-normal text-xs font-medium transition shadow-xs shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-accent" />
              <span>Загрузить .json</span>
            </button>

            <div className="relative min-w-[180px] flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по имени темы..."
                className="w-full pl-8 pr-3 py-1.5 bg-bg-secondary border border-border-subtle rounded-lg text-xs text-text-normal placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-normal"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Уведомление об успешном применении */}
        {feedback && (
          <div className="px-6 py-2 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          </div>
        )}

        {/* Сетка тем */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredThemes.length === 0 ? (
            <div className="text-center py-16 text-text-muted space-y-2">
              <Palette className="w-10 h-10 mx-auto opacity-40 text-accent" />
              <div className="text-sm font-medium">Темы не найдены</div>
              <div className="text-xs text-text-faint">Попробуйте изменить поисковый запрос или фильтры</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {filteredThemes.map((t) => {
                const isActive = presetId === t.id;
                const wallpaper =
                  t.wallpaperUrl ||
                  (t.id === 'cloud-harmony'
                    ? publicUrl('/wallpapers/cloud-harmony.jpg')
                    : t.id === 'sakura-furin'
                    ? publicUrl('/wallpapers/sakura-furin.jpg')
                    : t.id === 'water-lilies'
                    ? publicUrl('/wallpapers/water-lilies.jpg')
                    : null);
                const isExperimental = Boolean(t.isExperimental || wallpaper);

                return (
                  <div
                    key={t.id}
                    className={`group relative rounded-xl border p-3.5 transition flex flex-col justify-between cursor-pointer transform hover:-translate-y-0.5 hover:shadow-xl overflow-hidden ${
                      isActive
                        ? 'border-accent ring-2 ring-accent/40 shadow-md'
                        : 'border-border-subtle hover:border-text-muted/60'
                    }`}
                    style={{ background: wallpaper ? undefined : t.colors.bgPrimary }}
                    onClick={() => handleApplyTheme(t)}
                  >
                    {/* Размытые обои для тем с фоном */}
                    {wallpaper && (
                      <>
                        <div
                          className="absolute inset-0 pointer-events-none transition-transform duration-700 group-hover:scale-110"
                          style={{
                            backgroundImage: `url('${wallpaper}')`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            filter: 'blur(10px) brightness(0.65)',
                            transform: 'scale(1.2)',
                          }}
                        />
                        <div className="absolute inset-0 bg-black/20 pointer-events-none" />
                      </>
                    )}

                    <div className="relative z-10 flex flex-col justify-between h-full">
                      <div>
                        {/* Верх карточки: цвета + бейдж */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            {[t.colors.bgSecondary, t.colors.textNormal, t.colors.accent].map((c, i) => (
                              <span
                                key={i}
                                className="w-4 h-4 rounded-full border border-black/20 shadow-xs"
                                style={{ background: c }}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-1">
                            {isExperimental && (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-xs"
                                title="Экспериментальная функция: темы с обоями и эффектом стекла"
                              >
                                🧪 Экспериментально
                              </span>
                            )}
                            <span
                              className="text-[10px] px-1.5 py-0.5 rounded font-medium border"
                              style={{
                                background: t.isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.7)',
                                borderColor: t.colors.borderSubtle,
                                color: t.colors.textMuted,
                              }}
                            >
                              {t.isDark ? 'Тёмная' : 'Светлая'}
                            </span>
                          </div>
                        </div>

                        {/* Название темы */}
                        <div
                          style={{ color: t.colors.textNormal }}
                          className="font-bold text-sm mb-1 truncate drop-shadow-xs"
                          title={t.name}
                        >
                          {t.name}
                        </div>

                        {/* Мини-превью контента */}
                        <div
                          className="p-2 rounded-lg text-[11px] mb-2 border flex flex-col gap-1 select-none backdrop-blur-xs"
                          style={{
                            background: wallpaper ? 'rgba(0, 0, 0, 0.35)' : t.colors.bgSecondary,
                            borderColor: t.colors.borderSubtle,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span style={{ color: t.colors.textMuted }} className="text-[10px]">
                              {t.isDark ? 'Тёмный интерфейс' : 'Светлый интерфейс'}
                            </span>
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ background: t.colors.accent }}
                            />
                          </div>
                          <div
                            className="h-1.5 rounded-full w-full opacity-80"
                            style={{
                              background: t.colors.accentGradient || t.colors.accent,
                            }}
                          />
                        </div>
                      </div>

                      {/* Нижняя панель действий */}
                      <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10 text-xs">
                        {isActive ? (
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-accent">
                            <Check className="w-3.5 h-3.5" />
                            <span>Активна</span>
                          </span>
                        ) : (
                          <span
                            style={{ color: t.colors.textMuted }}
                            className="text-[11px] group-hover:text-accent transition font-medium"
                          >
                            Применить
                          </span>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveToSlot(t);
                          }}
                          title="Сохранить в кастомные слоты"
                          className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-text-normal border border-white/10 transition text-[11px]"
                        >
                          <BookmarkPlus className="w-3 h-3 text-accent" />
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
        <div className="px-6 py-3 border-t border-border-subtle bg-bg-secondary/70 flex items-center justify-between text-xs text-text-muted">
          <div>
            Нажмите на любую тему, чтобы мгновенно применить её к интерфейсу
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-accent text-white font-medium hover:opacity-90 transition text-xs"
          >
            Готово
          </button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
