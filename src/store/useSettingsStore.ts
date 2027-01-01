import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { THEME_GALLERY, type GalleryTheme } from './themeGallery';
import { publicUrl } from '../lib/publicUrl';

export { THEME_GALLERY, type GalleryTheme };

/* ============================================================================
   НАСТРОЙКИ КАСТОМИЗАЦИИ: темы, градиенты, прозрачность, спейсинг и шорткаты
   ============================================================================ */

export interface HighlightColors {
  yellow: string;
  cyan: string;
  green: string;
  purple: string;
  red: string;
  blue: string;
}

export interface GradientStop {
  id: string;
  color: string;
  position: number; // 0 to 100 (%)
}

export interface GradientConfig {
  type: 'linear' | 'radial';
  angle: number; // 0-360 deg
  radialShape: 'circle' | 'ellipse';
  radialPosition: 'center' | 'top left' | 'top right' | 'bottom left' | 'bottom right';
  stops: GradientStop[];
}

export function compileGradient(config: GradientConfig): string {
  const sorted = [...config.stops].sort((a, b) => a.position - b.position);
  const stopsStr = sorted.map((s) => `${s.color} ${s.position}%`).join(', ');
  if (config.type === 'radial') {
    return `radial-gradient(${config.radialShape} at ${config.radialPosition}, ${stopsStr})`;
  }
  return `linear-gradient(${config.angle}deg, ${stopsStr})`;
}

/**
 * Парсит CSS-строку градиента в объект GradientConfig, чтобы цветовые точки
 * и ползунки в UI точно соответствовали градиенту темы.
 */
export function parseGradientToConfig(gradientStr?: string, fallbackAccent = '#7f6df2'): GradientConfig {
  const defaultConf: GradientConfig = {
    type: 'linear',
    angle: 135,
    radialShape: 'ellipse',
    radialPosition: 'center',
    stops: [
      { id: '1', color: fallbackAccent, position: 0 },
      { id: '2', color: fallbackAccent, position: 100 },
    ],
  };

  if (!gradientStr) return defaultConf;

  // linear-gradient(...)
  const linearMatch = gradientStr.match(/linear-gradient\(\s*(\d+)deg\s*,\s*(.+)\)$/i);
  if (linearMatch) {
    const angle = parseInt(linearMatch[1], 10);
    const rawStops = linearMatch[2].split(/,\s*(?=[#a-z0-9])/i);
    const stops: GradientStop[] = rawStops.map((s, idx) => {
      const parts = s.trim().split(/\s+/);
      const color = parts[0];
      const pos = parts[1]
        ? parseInt(parts[1], 10)
        : Math.round((idx / Math.max(1, rawStops.length - 1)) * 100);
      return { id: String(idx + 1), color, position: pos };
    });
    if (stops.length > 0) {
      return {
        type: 'linear',
        angle,
        radialShape: 'ellipse',
        radialPosition: 'center',
        stops,
      };
    }
  }

  // radial-gradient(...)
  const radialMatch = gradientStr.match(/radial-gradient\((circle|ellipse)\s+at\s+([a-z\s]+),\s*(.+)\)$/i);
  if (radialMatch) {
    const shape = radialMatch[1] as 'circle' | 'ellipse';
    const pos = radialMatch[2].trim() as any;
    const rawStops = radialMatch[3].split(/,\s*(?=[#a-z0-9])/i);
    const stops: GradientStop[] = rawStops.map((s, idx) => {
      const parts = s.trim().split(/\s+/);
      const color = parts[0];
      const p = parts[1]
        ? parseInt(parts[1], 10)
        : Math.round((idx / Math.max(1, rawStops.length - 1)) * 100);
      return { id: String(idx + 1), color, position: p };
    });
    if (stops.length > 0) {
      return {
        type: 'radial',
        angle: 135,
        radialShape: shape,
        radialPosition: pos,
        stops,
      };
    }
  }

  return defaultConf;
}

export interface ThemeColors {
  bgPrimary: string;
  bgSecondary: string;
  bgElevated: string;
  bgHover: string;
  textNormal: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentGradient: string;
  tagColor: string;
  borderSubtle: string;
  highlights: HighlightColors;
}

export const DEFAULT_HIGHLIGHTS: HighlightColors = {
  yellow: 'rgba(250, 204, 21, 0.35)',
  cyan: 'rgba(34, 211, 238, 0.35)',
  green: 'rgba(74, 222, 128, 0.35)',
  purple: 'rgba(192, 132, 252, 0.35)',
  red: 'rgba(248, 113, 113, 0.35)',
  blue: 'rgba(96, 165, 250, 0.35)',
};

export const COLOR_LABELS: Record<string, string> = {
  bgPrimary: 'Фон редактора',
  bgSecondary: 'Фон панелей',
  bgElevated: 'Фон всплывающих блоков',
  bgHover: 'Подсветка при наведении',
  textNormal: 'Основной текст',
  textMuted: 'Второстепенный текст',
  textFaint: 'Блёклый текст',
  accent: 'Акцентный цвет',
  tagColor: 'Цвет #тегов',
  borderSubtle: 'Рамки и разделители',
};

export const HIGHLIGHT_LABELS: Record<keyof HighlightColors, string> = {
  yellow: 'Жёлтый маркер (==текст==)',
  cyan: 'Бирюзовый Cyan (==/c/текст==)',
  green: 'Зелёный Green (==/g/текст==)',
  purple: 'Фиолетовый Purple (==/p/текст==)',
  red: 'Красный Red (==/r/текст==)',
  blue: 'Синий Blue (==/b/текст==)',
};

export interface ThemePreset {
  id: string;
  name: string;
  description?: string;
  isDark: boolean;
  useGradientAccent?: boolean;
  useGradientHighlight?: boolean;
  gradientConfig?: GradientConfig;
  colors: ThemeColors;
  wallpaperUrl?: string;
  isExperimental?: boolean;
}

export const MAX_CUSTOM_THEMES = 12;

export interface CustomTheme {
  id: string;
  name: string;
  isDark: boolean;
  useGradientAccent?: boolean;
  useGradientHighlight?: boolean;
  gradientConfig?: GradientConfig;
  colors: ThemeColors;
  wallpaperUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BackgroundConfig {
  imageUrl: string;
  isEnabled: boolean; // Режим "выкл обои" - сохраняет ссылку и параметры, но скрывает обои и оставляет монохром
  opacity: number; // 0 to 100 (%)
  blur: number; // 0 to 40 (px)
  useGlassmorphism: boolean; // эффект жидкого/матового стекла (backdrop-blur)
  panelsOpacity: number; // 0 to 100 (%) прозрачность боковых панелей и шапки
  editorOpacity: number; // 0 to 100 (%) прозрачность центральной области редактора
}

export const DEFAULT_BACKGROUND_CONFIG: BackgroundConfig = {
  imageUrl: '',
  isEnabled: true,
  opacity: 80,
  blur: 0,
  useGlassmorphism: true,
  panelsOpacity: 90,
  editorOpacity: 100,
};

export function exportThemeToFile(theme: CustomTheme | ThemePreset, useGradientAccent = true): void {
  const data = {
    mizu_theme_version: '1.0',
    id: theme.id,
    name: theme.name,
    isDark: theme.isDark ?? true,
    useGradientAccent,
    useGradientHighlight: theme.useGradientHighlight ?? false,
    gradientConfig: theme.gradientConfig,
    colors: theme.colors,
    exportedAt: new Date().toISOString(),
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (theme.name || 'custom').toLowerCase().replace(/[^a-z0-9а-яё_-]/gi, '-');
  a.href = url;
  a.download = `mizu-theme-${safeName || 'custom'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAllCustomThemesToFile(themes: CustomTheme[]): void {
  const data = {
    mizu_theme_pack_version: '1.0',
    count: themes.length,
    themes,
    exportedAt: new Date().toISOString(),
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mizu-themes-pack-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseAndValidateTheme(raw: unknown): CustomTheme | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, any>;
  const colors = obj.colors;
  if (!colors || typeof colors !== 'object') return null;

  if (!colors.bgPrimary || !colors.textNormal) return null;

  const validColors: ThemeColors = {
    bgPrimary: String(colors.bgPrimary),
    bgSecondary: String(colors.bgSecondary || colors.bgPrimary),
    bgElevated: String(colors.bgElevated || colors.bgPrimary),
    bgHover: String(colors.bgHover || colors.bgSecondary || '#2d2d32'),
    textNormal: String(colors.textNormal),
    textMuted: String(colors.textMuted || '#8e9297'),
    textFaint: String(colors.textFaint || '#5c5f66'),
    accent: String(colors.accent || '#7f6df2'),
    accentGradient: String(colors.accentGradient || 'linear-gradient(135deg, #7f6df2 0%, #a855f7 100%)'),
    tagColor: String(colors.tagColor || '#f59e0b'),
    borderSubtle: String(colors.borderSubtle || '#2e2e32'),
    highlights: {
      yellow: colors.highlights?.yellow || DEFAULT_HIGHLIGHTS.yellow,
      cyan: colors.highlights?.cyan || DEFAULT_HIGHLIGHTS.cyan,
      green: colors.highlights?.green || DEFAULT_HIGHLIGHTS.green,
      purple: colors.highlights?.purple || DEFAULT_HIGHLIGHTS.purple,
      red: colors.highlights?.red || DEFAULT_HIGHLIGHTS.red,
      blue: colors.highlights?.blue || DEFAULT_HIGHLIGHTS.blue,
    },
  };

  const id = `custom-theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 40) : 'Импортированная тема',
    isDark: Boolean(obj.isDark ?? true),
    useGradientAccent: Boolean(obj.useGradientAccent ?? true),
    useGradientHighlight: Boolean(obj.useGradientHighlight ?? false),
    gradientConfig: obj.gradientConfig && typeof obj.gradientConfig === 'object' ? obj.gradientConfig : undefined,
    colors: validColors,
    createdAt: new Date().toISOString(),
  };
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'obsidian-dark',
    name: 'Темная Obsidian',
    isDark: true,
    useGradientHighlight: false,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#7f6df2', position: 0 },
        { id: '2', color: '#a855f7', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#161618',
      bgSecondary: '#1e1e20',
      bgElevated: '#26262a',
      bgHover: '#2d2d32',
      textNormal: '#dcddde',
      textMuted: '#8e9297',
      textFaint: '#5c5f66',
      accent: '#7f6df2',
      accentGradient: 'linear-gradient(135deg, #7f6df2 0%, #a855f7 100%)',
      tagColor: '#f59e0b',
      borderSubtle: '#2e2e32',
      highlights: { ...DEFAULT_HIGHLIGHTS },
    },
  },
  {
    id: 'light',
    name: 'Светлая Obsidian',
    isDark: false,
    useGradientHighlight: false,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#635bff', position: 0 },
        { id: '2', color: '#ec4899', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#ffffff',
      bgSecondary: '#f6f7f9',
      bgElevated: '#ffffff',
      bgHover: '#eaecef',
      textNormal: '#1f2328',
      textMuted: '#656d76',
      textFaint: '#8c959f',
      accent: '#635bff',
      accentGradient: 'linear-gradient(135deg, #635bff 0%, #ec4899 100%)',
      tagColor: '#d97706',
      borderSubtle: '#e1e4e8',
      highlights: {
        yellow: 'rgba(250, 204, 21, 0.4)',
        cyan: 'rgba(6, 182, 212, 0.35)',
        green: 'rgba(34, 197, 94, 0.35)',
        purple: 'rgba(168, 85, 247, 0.35)',
        red: 'rgba(239, 68, 68, 0.35)',
        blue: 'rgba(59, 130, 246, 0.35)',
      },
    },
  },
  {
    id: 'celia',
    name: 'Селия',
    isDark: false,
    useGradientHighlight: true,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#2563eb', position: 0 },
        { id: '2', color: '#06b6d4', position: 50 },
        { id: '3', color: '#3b82f6', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#f8fafc',
      bgSecondary: '#f1f5f9',
      bgElevated: '#e8edf5', // Слегка затемненный оттенок для четкого контраста с белыми кнопками/элементами
      bgHover: '#e2e8f0',
      textNormal: '#1e293b',
      textMuted: '#64748b',
      textFaint: '#94a3b8',
      accent: '#2563eb',
      accentGradient: 'linear-gradient(135deg, #2563eb 0%, #06b6d4 50%, #3b82f6 100%)',
      tagColor: '#0284c7',
      borderSubtle: '#e2e8f0',
      highlights: {
        yellow: 'rgba(250, 204, 21, 0.4)',
        cyan: 'rgba(6, 182, 212, 0.35)',
        green: 'rgba(34, 197, 94, 0.35)',
        purple: 'rgba(168, 85, 247, 0.35)',
        red: 'rgba(239, 68, 68, 0.35)',
        blue: 'rgba(59, 130, 246, 0.35)',
      },
    },
  },
  {
    id: 'kael',
    name: 'Каэль',
    isDark: true,
    useGradientHighlight: true, // Тёмная альтернатива для Селии на главной
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#38bdf8', position: 0 },
        { id: '2', color: '#3b82f6', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#0f1720',
      bgSecondary: '#14202b',
      bgElevated: '#1b2a38',
      bgHover: '#213345',
      textNormal: '#d6e4f0',
      textMuted: '#8aa2b8',
      textFaint: '#56697c',
      accent: '#38bdf8',
      accentGradient: 'linear-gradient(135deg, #38bdf8 0%, #3b82f6 100%)',
      tagColor: '#fbbf24',
      borderSubtle: '#1f3040',
      highlights: { ...DEFAULT_HIGHLIGHTS },
    },
  },
];

/* ----------------------------- Режимы и хоткеи ---------------------------- */

export type EditorMode = 'reading' | 'live' | 'editing';

export type ShortcutAction =
  | 'newNote'
  | 'splitView'
  | 'nextTab'
  | 'prevTab'
  | 'closeTab'
  | 'modeReading'
  | 'modeLive'
  | 'modeEditing'
  | 'findInNote'
  | 'insertTable'
  | 'highlightText'
  | 'strikeText'
  | 'underlineText'
  | 'insertWikiLink'
  | 'insertBlockquote'
  | 'insertQuoteLink'
  | 'toggleSidebar'
  | 'toggleOutline'
  | 'toggleTheme'
  | 'exportNote'
  | 'importFiles'
  | 'openSettings';

export const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  newNote: 'Новая заметка',
  splitView: 'Разделить экран (Split View)',
  nextTab: 'Следующая вкладка',
  prevTab: 'Предыдущая вкладка',
  closeTab: 'Закрыть текущую вкладку',
  modeReading: 'Режим: Чтение (скрыть все флаги)',
  modeLive: 'Режим: Динамический (флаги у курсора)',
  modeEditing: 'Режим: Редактирование (все флаги в тексте)',
  findInNote: 'Поиск внутри заметки',
  insertTable: 'Вставить таблицу',
  highlightText: 'Выделить маркером (==текст==)',
  strikeText: 'Зачеркнуть текст (~~текст~~)',
  underlineText: 'Подчеркнуть текст',
  insertWikiLink: 'Создать ссылку ([[)',
  insertBlockquote: 'Создать цитату (>)',
  insertQuoteLink: 'Создать цитату из ссылки ([[/q/]])',
  toggleSidebar: 'Показать/скрыть проводник',
  toggleOutline: 'Показать/скрыть структуру',
  toggleTheme: 'Переключить светлую/тёмную тему',
  exportNote: 'Скачать заметку .md',
  importFiles: 'Импорт .md файлов',
  openSettings: 'Открыть настройки',
};

export const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  newNote: 'Ctrl+Alt+N',
  splitView: 'Ctrl+Alt+V',
  nextTab: 'Ctrl+Alt+]',
  prevTab: 'Ctrl+Alt+[',
  closeTab: 'Ctrl+Alt+W',
  modeReading: 'Ctrl+Alt+R',
  modeLive: 'Ctrl+Alt+D',
  modeEditing: 'Ctrl+Alt+M',
  findInNote: 'Ctrl+Alt+F',
  insertTable: 'Ctrl+Alt+T',
  highlightText: 'Ctrl+Alt+H',
  strikeText: 'Ctrl+Alt+S',
  underlineText: 'Ctrl+Alt+U',
  insertWikiLink: 'Ctrl+Alt+K',
  insertBlockquote: 'Ctrl+Alt+Q',
  insertQuoteLink: 'Ctrl+Alt+J',
  toggleSidebar: 'Ctrl+Alt+1',
  toggleOutline: 'Ctrl+Alt+2',
  toggleTheme: 'Ctrl+Alt+Y',
  exportNote: 'Ctrl+Alt+E',
  importFiles: 'Ctrl+Alt+O',
  openSettings: 'Ctrl+Alt+,',
};

export function eventToCombo(e: KeyboardEvent): string | null {
  const ignored = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'];
  if (ignored.includes(e.key)) return null;

  let key: string;
  if (e.code.startsWith('Key')) key = e.code.slice(3);
  else if (e.code.startsWith('Digit')) key = e.code.slice(5);
  else if (e.code === 'Comma') key = ',';
  else if (e.code === 'Period') key = '.';
  else if (e.code === 'Slash') key = '/';
  else if (e.code === 'Backslash') key = '\\';
  else if (e.code === 'BracketLeft') key = '[';
  else if (e.code === 'BracketRight') key = ']';
  else if (e.code === 'Semicolon') key = ';';
  else if (e.code === 'Space') key = 'Space';
  else key = e.key.length === 1 ? e.key.toUpperCase() : e.key;

  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  parts.push(key);
  return parts.join('+');
}

/* --------------------------------- Стор ---------------------------------- */

interface SettingsState {
  presetId: string;
  colors: ThemeColors;
  customThemes: CustomTheme[];
  galleryUserThemes: CustomTheme[];
  editorFontSize: number;
  editorLineHeight: number;
  editorWidth: number;
  useGradientAccent: boolean;
  useGradientHighlight: boolean;
  gradientConfig: GradientConfig;
  editorMode: EditorMode;
  backgroundConfig: BackgroundConfig;
  shortcuts: Record<ShortcutAction, string>;
  isRecordingShortcut: boolean;
  lastDarkPresetId?: string;
  lastLightPresetId?: string;
  vaultName: string;

  setVaultName: (name: string) => void;

  applyPreset: (id: string) => void;
  addCustomThemeFromGallery: (galleryTheme: ThemePreset | GalleryTheme) => string;
  saveCurrentAsCustomTheme: (name: string, targetId?: string) => string;
  deleteCustomTheme: (id: string) => void;
  importCustomTheme: (jsonStr: string) => { success: boolean; message: string; themeId?: string };
  importCustomThemesBatch: (themes: CustomTheme[]) => { count: number; message: string };
  importThemesToGallery: (jsonStr: string) => { count: number; message: string };
  deleteGalleryUserTheme: (id: string) => void;
  setColor: (key: keyof Omit<ThemeColors, 'highlights' | 'accentGradient'>, value: string) => void;
  setAccentGradient: (value: string) => void;
  setToggleGradientAccent: (value: boolean) => void;
  setUseGradientHighlight: (value: boolean) => void;
  setGradientConfig: (updater: GradientConfig | ((prev: GradientConfig) => GradientConfig)) => void;
  setHighlightColor: (key: keyof HighlightColors, value: string) => void;
  setEditorFontSize: (px: number) => void;
  setEditorLineHeight: (val: number) => void;
  setEditorWidth: (px: number) => void;
  setEditorMode: (mode: EditorMode) => void;
  setBackgroundConfig: (updater: Partial<BackgroundConfig> | ((prev: BackgroundConfig) => BackgroundConfig)) => void;
  setShortcut: (action: ShortcutAction, combo: string) => void;
  resetShortcuts: () => void;
  setRecordingShortcut: (value: boolean) => void;
  toggleLightDark: () => void;
  resetAppearance: () => void;
}

const defaultPreset = THEME_PRESETS[0];

const defaultGradientConfig: GradientConfig = defaultPreset.gradientConfig ?? {
  type: 'linear',
  angle: 135,
  radialShape: 'ellipse',
  radialPosition: 'center',
  stops: [
    { id: '1', color: '#7f6df2', position: 0 },
    { id: '2', color: '#a855f7', position: 100 },
  ],
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      presetId: defaultPreset.id,
      colors: { ...defaultPreset.colors },
      customThemes: [],
      galleryUserThemes: [],
      editorFontSize: 16,
      editorLineHeight: 1.68,
      editorWidth: 740,
      useGradientAccent: true,
      useGradientHighlight: defaultPreset.useGradientHighlight ?? false,
      gradientConfig: defaultGradientConfig,
      editorMode: 'live',
      backgroundConfig: DEFAULT_BACKGROUND_CONFIG,
      shortcuts: { ...DEFAULT_SHORTCUTS },
      isRecordingShortcut: false,
      vaultName: 'Личное хранилище',

      setVaultName: (name) => set({ vaultName: name }),

      applyPreset: (id) => {
        if (typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-theme-preset', id);
        }
        // Если выбрана одна из тем с обоями — автоматически предлагаем фоновые обои и включаем жидкое стекло
        if (id === 'cloud-harmony') {
          get().setBackgroundConfig({ imageUrl: publicUrl('/wallpapers/cloud-harmony.jpg'), isEnabled: true, useGlassmorphism: true });
        } else if (id === 'sakura-furin') {
          get().setBackgroundConfig({ imageUrl: publicUrl('/wallpapers/sakura-furin.jpg'), isEnabled: true, useGlassmorphism: true });
        } else if (id === 'water-lilies') {
          get().setBackgroundConfig({ imageUrl: publicUrl('/wallpapers/water-lilies.jpg'), isEnabled: true, useGlassmorphism: true });
        }

        // Проверяем сначала среди сохраненных кастомных тем
        const custom = get().customThemes.find((t) => t.id === id);
        if (custom) {
          const conf =
            custom.gradientConfig ??
            parseGradientToConfig(custom.colors.accentGradient, custom.colors.accent);
          const isDark = custom.isDark ?? true;
          set({
            presetId: id,
            colors: { ...custom.colors },
            useGradientAccent: custom.useGradientAccent ?? true,
            useGradientHighlight: custom.useGradientHighlight ?? false,
            gradientConfig: conf,
            ...(isDark ? { lastDarkPresetId: id } : { lastLightPresetId: id }),
          });
          return;
        }

        const preset =
          THEME_PRESETS.find((p) => p.id === id) ||
          THEME_GALLERY.find((g) => g.id === id) ||
          get().galleryUserThemes.find((u) => u.id === id);
        if (preset) {
          if (preset.wallpaperUrl) {
            get().setBackgroundConfig({ imageUrl: preset.wallpaperUrl, isEnabled: true, useGlassmorphism: true });
          }
          const conf =
            preset.gradientConfig ??
            parseGradientToConfig(preset.colors.accentGradient, preset.colors.accent);
          const isDark = preset.isDark ?? true;
          set({
            presetId: id,
            colors: { ...preset.colors },
            useGradientAccent: preset.useGradientAccent ?? true,
            useGradientHighlight: preset.useGradientHighlight ?? false,
            gradientConfig: conf,
            ...(isDark ? { lastDarkPresetId: id } : { lastLightPresetId: id }),
          });
        }
      },

      addCustomThemeFromGallery: (galleryTheme) => {
        const { customThemes } = get();
        if (customThemes.length >= MAX_CUSTOM_THEMES) {
          throw new Error(`Достигнут лимит кастомных тем (${MAX_CUSTOM_THEMES}/${MAX_CUSTOM_THEMES}). Освободите слот.`);
        }
        const newId = `custom-theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newTheme: CustomTheme = {
          id: newId,
          name: galleryTheme.name,
          isDark: galleryTheme.isDark,
          useGradientAccent: true,
          useGradientHighlight: galleryTheme.useGradientHighlight ?? false,
          gradientConfig: galleryTheme.gradientConfig,
          colors: { ...galleryTheme.colors },
          createdAt: new Date().toISOString(),
        };
        const updated = [...customThemes, newTheme];
        set({
          customThemes: updated,
          presetId: newId,
          colors: { ...newTheme.colors },
          useGradientAccent: true,
          useGradientHighlight: newTheme.useGradientHighlight,
          gradientConfig: newTheme.gradientConfig ?? defaultGradientConfig,
        });
        return newId;
      },

      saveCurrentAsCustomTheme: (name, targetId) => {
        const { customThemes, colors, gradientConfig, useGradientAccent, useGradientHighlight } = get();
        const cleanName = (name || '').trim() || `Слот ${customThemes.length + 1}`;

        if (targetId) {
          const updated = customThemes.map((t) =>
            t.id === targetId
              ? {
                  ...t,
                  name: cleanName,
                  colors: { ...colors },
                  gradientConfig,
                  useGradientAccent,
                  useGradientHighlight,
                  updatedAt: new Date().toISOString(),
                }
              : t
          );
          set({ customThemes: updated, presetId: targetId });
          return targetId;
        }

        if (customThemes.length >= MAX_CUSTOM_THEMES) {
          throw new Error(`Достигнут лимит слотов (${MAX_CUSTOM_THEMES}/12).`);
        }

        const newId = `custom-theme-${Date.now()}`;
        const newTheme: CustomTheme = {
          id: newId,
          name: cleanName,
          isDark: true,
          useGradientAccent,
          useGradientHighlight,
          gradientConfig,
          colors: { ...colors },
          createdAt: new Date().toISOString(),
        };

        set({
          customThemes: [...customThemes, newTheme],
          presetId: newId,
        });

        return newId;
      },

      deleteCustomTheme: (id) => {
        const { customThemes, presetId } = get();
        const filtered = customThemes.filter((t) => t.id !== id);
        set({ customThemes: filtered });
        if (presetId === id) {
          get().applyPreset('obsidian-dark');
        }
      },

      importCustomTheme: (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);

          // Проверяем, не набор ли тем импортируется (пакет)
          if (parsed && Array.isArray(parsed.themes)) {
            const current = get().customThemes;
            const newThemes = [...current];
            let addedCount = 0;

            for (const item of parsed.themes) {
              if (newThemes.length >= MAX_CUSTOM_THEMES) break;
              const validated = parseAndValidateTheme(item);
              if (validated) {
                newThemes.push(validated);
                addedCount++;
              }
            }

            if (addedCount > 0) {
              const lastAdded = newThemes[newThemes.length - 1];
              set({
                customThemes: newThemes,
                presetId: lastAdded.id,
                colors: { ...lastAdded.colors },
                useGradientAccent: lastAdded.useGradientAccent ?? true,
                useGradientHighlight: lastAdded.useGradientHighlight ?? false,
                gradientConfig: lastAdded.gradientConfig ?? defaultGradientConfig,
              });
              return { success: true, message: `Успешно импортировано тем: ${addedCount}`, themeId: lastAdded.id };
            }
            return {
              success: false,
              message: `Не удалось импортировать темы (слоты заполнены до ${MAX_CUSTOM_THEMES} или некорректный формат).`,
            };
          }

          // Одиночная тема
          const validated = parseAndValidateTheme(parsed);
          if (!validated) {
            return { success: false, message: 'Неверный формат файла темы Mizu' };
          }

          const current = get().customThemes;
          if (current.length >= MAX_CUSTOM_THEMES) {
            return {
              success: false,
              message: `Достигнут максимум слотов (${MAX_CUSTOM_THEMES}/12). Освободите слот перед импортом.`,
            };
          }

          const updatedList = [...current, validated];
          set({
            customThemes: updatedList,
            presetId: validated.id,
            colors: { ...validated.colors },
            useGradientAccent: validated.useGradientAccent ?? true,
            useGradientHighlight: validated.useGradientHighlight ?? false,
            gradientConfig: validated.gradientConfig ?? defaultGradientConfig,
          });

          return { success: true, message: `Тема «${validated.name}» успешно импортирована!`, themeId: validated.id };
        } catch (e: any) {
          return { success: false, message: `Ошибка чтения JSON: ${e?.message || 'Синтаксическая ошибка'}` };
        }
      },

      importCustomThemesBatch: (themes) => {
        const current = get().customThemes;
        const newThemes = [...current];
        let count = 0;
        for (const t of themes) {
          if (newThemes.length >= MAX_CUSTOM_THEMES) break;
          const validated = parseAndValidateTheme(t);
          if (validated) {
            newThemes.push(validated);
            count++;
          }
        }
        if (count > 0) {
          set({ customThemes: newThemes });
        }
        return { count, message: `Добавлено тем: ${count}` };
      },

      importThemesToGallery: (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);
          const current = get().galleryUserThemes || [];
          const existingIds = new Set(current.map((t) => t.id));
          const newItems: CustomTheme[] = [];

          if (parsed && Array.isArray(parsed.themes)) {
            for (const item of parsed.themes) {
              const validated = parseAndValidateTheme(item);
              if (validated && !existingIds.has(validated.id)) {
                newItems.push(validated);
                existingIds.add(validated.id);
              }
            }
          } else {
            const validated = parseAndValidateTheme(parsed);
            if (validated && !existingIds.has(validated.id)) {
              newItems.push(validated);
            }
          }

          if (newItems.length > 0) {
            set({ galleryUserThemes: [...current, ...newItems] });
            return { count: newItems.length, message: `Добавлено тем в галерею: ${newItems.length}` };
          }
          return { count: 0, message: 'Не найдено новых валидных тем для галереи' };
        } catch (e: any) {
          return { count: 0, message: `Ошибка чтения .json: ${e?.message || 'Синтаксическая ошибка'}` };
        }
      },

      deleteGalleryUserTheme: (id) => {
        const current = get().galleryUserThemes || [];
        set({ galleryUserThemes: current.filter((t) => t.id !== id) });
      },

      setColor: (key, value) =>
        set((state) => ({ presetId: 'custom', colors: { ...state.colors, [key]: value } })),

      setAccentGradient: (value) =>
        set((state) => ({
          presetId: 'custom',
          colors: { ...state.colors, accentGradient: value },
        })),

      setToggleGradientAccent: (val) => set({ useGradientAccent: val }),

      setUseGradientHighlight: (val) => set({ useGradientHighlight: val }),

      setGradientConfig: (updater) =>
        set((state) => {
          const next = typeof updater === 'function' ? updater(state.gradientConfig) : updater;
          const compiled = compileGradient(next);
          return {
            presetId: 'custom',
            gradientConfig: next,
            colors: {
              ...state.colors,
              accentGradient: compiled,
            },
          };
        }),

      setHighlightColor: (key, value) =>
        set((state) => ({
          presetId: 'custom',
          colors: {
            ...state.colors,
            highlights: { ...state.colors.highlights, [key]: value },
          },
        })),

      setEditorFontSize: (px) => set({ editorFontSize: px }),
      setEditorLineHeight: (val) => set({ editorLineHeight: val }),
      setEditorWidth: (px) => set({ editorWidth: px }),
      setEditorMode: (mode) => set({ editorMode: mode }),

      setBackgroundConfig: (updater) =>
        set((state) => ({
          backgroundConfig:
            typeof updater === 'function'
              ? updater(state.backgroundConfig)
              : { ...state.backgroundConfig, ...updater },
        })),

      setShortcut: (action, combo) =>
        set((state) => {
          const next = { ...state.shortcuts };
          for (const key of Object.keys(next) as ShortcutAction[]) {
            if (next[key] === combo) next[key] = '';
          }
          next[action] = combo;
          return { shortcuts: next };
        }),

      resetShortcuts: () => set({ shortcuts: { ...DEFAULT_SHORTCUTS } }),
      setRecordingShortcut: (value) => set({ isRecordingShortcut: value }),

      toggleLightDark: () => {
        const { presetId, lastDarkPresetId, lastLightPresetId } = get();

        // Проверяем текущую тему
        const custom = get().customThemes.find((t) => t.id === presetId);
        const preset = THEME_PRESETS.find((p) => p.id === presetId) || THEME_GALLERY.find((g) => g.id === presetId);
        const isCurrentDark = custom ? (custom.isDark ?? true) : preset ? preset.isDark : true;

        if (isCurrentDark) {
          // Переключаемся на светлую: если была ранее выбранная светлая тема (и она не текущая), возвращаемся к ней, иначе к 'celia'
          const targetLight = (lastLightPresetId && lastLightPresetId !== presetId) ? lastLightPresetId : 'celia';
          get().applyPreset(targetLight);
        } else {
          // Переключаемся на тёмную: если была ранее выбранная тёмная тема (и она не текущая), возвращаемся к ней, иначе к 'kael'
          const targetDark = (lastDarkPresetId && lastDarkPresetId !== presetId) ? lastDarkPresetId : 'kael';
          get().applyPreset(targetDark);
        }
      },

      resetAppearance: () =>
        set({
          presetId: defaultPreset.id,
          colors: { ...defaultPreset.colors },
          editorFontSize: 16,
          editorLineHeight: 1.68,
          editorWidth: 740,
          useGradientAccent: true,
          useGradientHighlight: defaultPreset.useGradientHighlight ?? false,
          gradientConfig: defaultGradientConfig,
          editorMode: 'live',
        }),
    }),
    {
      name: 'mizu-settings-v5',
      partialize: (state) => ({
        presetId: state.presetId,
        colors: state.colors,
        customThemes: state.customThemes,
        galleryUserThemes: state.galleryUserThemes,
        editorFontSize: state.editorFontSize,
        editorLineHeight: state.editorLineHeight,
        editorWidth: state.editorWidth,
        useGradientAccent: state.useGradientAccent,
        useGradientHighlight: state.useGradientHighlight,
        gradientConfig: state.gradientConfig,
        editorMode: state.editorMode,
        backgroundConfig: state.backgroundConfig,
        shortcuts: state.shortcuts,
        lastDarkPresetId: state.lastDarkPresetId,
        lastLightPresetId: state.lastLightPresetId,
        vaultName: state.vaultName,
      }),
    }
  )
);

export function applyAppearance(
  colors: ThemeColors,
  editorFontSize: number,
  editorLineHeight: number,
  editorWidth: number,
  useGradientAccent: boolean,
  useGradientHighlight: boolean,
  backgroundConfig?: BackgroundConfig
): void {
  const root = document.documentElement.style;
  root.setProperty('--bg-primary', colors.bgPrimary);
  root.setProperty('--bg-secondary', colors.bgSecondary);
  root.setProperty('--bg-elevated', colors.bgElevated);
  root.setProperty('--bg-hover', colors.bgHover);
  root.setProperty('--text-normal', colors.textNormal);
  root.setProperty('--text-muted', colors.textMuted);
  root.setProperty('--text-faint', colors.textFaint);
  root.setProperty('--accent-color', colors.accent);
  root.setProperty('--accent-gradient', colors.accentGradient || 'linear-gradient(135deg, #7f6df2 0%, #a855f7 100%)');
  root.setProperty('--tag-color', colors.tagColor || '#f59e0b');
  root.setProperty('--accent-hover', `color-mix(in srgb, ${colors.accent} 82%, white)`);
  root.setProperty('--accent-soft', `color-mix(in srgb, ${colors.accent} 14%, transparent)`);
  root.setProperty('--quote-bg', `color-mix(in srgb, ${colors.accent} 8%, transparent)`);
  root.setProperty('--border-subtle', colors.borderSubtle);
  root.setProperty('--editor-font-size', `${editorFontSize}px`);
  root.setProperty('--editor-line-height', `${editorLineHeight}`);
  root.setProperty('--editor-max-width', `${editorWidth}px`);

  // Кастомные прозрачности и стеклянный фон
  const bgConf = backgroundConfig || DEFAULT_BACKGROUND_CONFIG;
  const panelsAlpha = Math.min(100, Math.max(0, bgConf.panelsOpacity ?? 90)) / 100;
  const editorAlpha = Math.min(100, Math.max(0, bgConf.editorOpacity ?? 100)) / 100;

  root.setProperty('--mizu-panels-alpha', String(panelsAlpha));
  root.setProperty('--mizu-editor-alpha', String(editorAlpha));
  root.setProperty('--bg-secondary-translucent', `color-mix(in srgb, ${colors.bgSecondary} ${Math.round(panelsAlpha * 100)}%, transparent)`);
  root.setProperty('--bg-primary-translucent', `color-mix(in srgb, ${colors.bgPrimary} ${Math.round(editorAlpha * 100)}%, transparent)`);

  const isGlassActive = Boolean(
    bgConf.useGlassmorphism ||
    (bgConf.imageUrl && (bgConf.isEnabled ?? true) && bgConf.useGlassmorphism !== false)
  );

  if (isGlassActive) {
    document.documentElement.setAttribute('data-glassmorphism', 'true');
  } else {
    document.documentElement.removeAttribute('data-glassmorphism');
  }

  if (useGradientAccent) {
    document.documentElement.setAttribute('data-gradient', 'true');
  } else {
    document.documentElement.removeAttribute('data-gradient');
  }

  if (useGradientHighlight) {
    document.documentElement.setAttribute('data-gradient-highlight', 'true');
  } else {
    document.documentElement.removeAttribute('data-gradient-highlight');
  }

  const isLight = (() => {
    const bg = (colors.bgPrimary || '').trim();
    if (bg.startsWith('#')) {
      const hex = bg.slice(1);
      const r = parseInt(hex.length === 3 ? hex[0] + hex[0] : hex.slice(0, 2), 16) || 0;
      const g = parseInt(hex.length === 3 ? hex[1] + hex[1] : hex.slice(2, 4), 16) || 0;
      const b = parseInt(hex.length === 3 ? hex[2] + hex[2] : hex.slice(4, 6), 16) || 0;
      return (r * 299 + g * 587 + b * 114) / 1000 > 140;
    }
    return false;
  })();
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', colors.bgPrimary);
}
