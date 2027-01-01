import { useEffect, useRef, useState } from 'react';
import {
  X,
  Palette,
  Keyboard,
  RotateCcw,
  Highlighter,
  Sparkles,
  Plus,
  Trash2,
  Cloud,
  LogIn,
  LogOut,
  Check,
  Download,
  Upload,
  AlertCircle,
  Image as ImageIcon,
  Key,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  User,
  HardDrive,
  Edit2,
  AlertTriangle,
} from 'lucide-react';
import { useAuthStore, cleanSessionKey } from '../../store/useAuthStore';
import { AvatarWithFrame } from '../common/AvatarWithFrame';
import {
  COLOR_LABELS,
  HIGHLIGHT_LABELS,
  SHORTCUT_LABELS,
  THEME_PRESETS,
  MAX_CUSTOM_THEMES,
  exportThemeToFile,
  exportAllCustomThemesToFile,
  eventToCombo,
  useSettingsStore,
  compileGradient,
  type HighlightColors,
  type ShortcutAction,
  type ThemeColors,
  type GradientStop,
} from '../../store/useSettingsStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useNotesStore } from '../../store/useNotesStore';
import { ThemeGalleryModal } from './ThemeGalleryModal';

interface SettingsModalProps {
  onClose: () => void;
  onOpenAuth?: () => void;
}

type Tab = 'appearance' | 'shortcuts' | 'account' | 'cloud';

function parseColorToHexAndAlpha(colorStr: string): { hex: string; alpha: number } {
  if (!colorStr) return { hex: '#7f6df2', alpha: 100 };
  const str = colorStr.trim().toLowerCase();

  // rgba(r, g, b, a)
  const rgbaMatch = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1]).toString(16).padStart(2, '0');
    const g = parseInt(rgbaMatch[2]).toString(16).padStart(2, '0');
    const b = parseInt(rgbaMatch[3]).toString(16).padStart(2, '0');
    const a = rgbaMatch[4] !== undefined ? Math.round(parseFloat(rgbaMatch[4]) * 100) : 100;
    return { hex: `#${r}${g}${b}`, alpha: a };
  }

  // #rrggbbaa
  if (str.startsWith('#') && str.length === 9) {
    const hex = str.slice(0, 7);
    const a = Math.round((parseInt(str.slice(7, 9), 16) / 255) * 100);
    return { hex, alpha: a };
  }

  // #rrggbb
  if (str.startsWith('#') && str.length === 7) {
    return { hex: str, alpha: 100 };
  }

  return { hex: '#7f6df2', alpha: 100 };
}

function combineHexAndAlpha(hex: string, alphaPercent: number): string {
  if (alphaPercent >= 100) return hex;
  const a = Math.round((alphaPercent / 100) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

export function SettingsModal({ onClose, onOpenAuth }: SettingsModalProps) {
  const [tab, setTab] = useState<Tab>('appearance');
  const [recordingAction, setRecordingAction] = useState<ShortcutAction | null>(null);
  const [isSavingSlot, setIsSavingSlot] = useState(false);
  const [themeNameInput, setThemeNameInput] = useState('');
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [themeFeedback, setThemeFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { userId, syncStatus, pushVaultToCloud, pullVaultFromCloud } = useNotesStore();
  const { user: authUser, getSessionKey, updateUsername, updateAvatar, signOut } = useAuthStore();
  const [sessionKeyStr, setSessionKeyStr] = useState<string>('');
  const [revealedKey, setRevealedKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [revealedUid, setRevealedUid] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudSyncResult, setCloudSyncResult] = useState<string | null>(null);
  const [cloudPulling, setCloudPulling] = useState(false);
  const [cloudPullResult, setCloudPullResult] = useState<string | null>(null);

  // Настройки аккаунта и личного хранилища
  const { vaultName, setVaultName } = useSettingsStore();
  const [vaultNameInput, setVaultNameInput] = useState(vaultName || 'Личное хранилище');
  const [vaultNameSaved, setVaultNameSaved] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [usernameInput, setUsernameInput] = useState(authUser?.username?.replace(/^@+/, '') || '');
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState('');

  useEffect(() => {
    if ((tab === 'account' || tab === 'cloud') && isSupabaseConfigured) {
      getSessionKey().then((key) => setSessionKeyStr(cleanSessionKey(key)));
    }
  }, [tab, getSessionKey]);

  const {
    presetId,
    colors,
    customThemes,
    editorFontSize,
    editorLineHeight,
    editorWidth,
    useGradientAccent,
    useGradientHighlight,
    gradientConfig,
    editorMode,
    backgroundConfig,
    shortcuts,
    applyPreset,
    saveCurrentAsCustomTheme,
    deleteCustomTheme,
    importCustomTheme,
    setColor,
    setToggleGradientAccent,
    setUseGradientHighlight,
    setGradientConfig,
    setHighlightColor,
    setEditorFontSize,
    setEditorLineHeight,
    setEditorWidth,
    setEditorMode,
    setBackgroundConfig,
    setShortcut,
    resetShortcuts,
    setRecordingShortcut,
    resetAppearance,
  } = useSettingsStore();

  const handleSaveTheme = () => {
    if (!themeNameInput.trim()) return;
    try {
      saveCurrentAsCustomTheme(themeNameInput.trim(), editingSlotId || undefined);
      setThemeNameInput('');
      setIsSavingSlot(false);
      setEditingSlotId(null);
      setThemeFeedback({ type: 'success', text: 'Тема успешно сохранена в слот!' });
      setTimeout(() => setThemeFeedback(null), 3500);
    } catch (e: any) {
      setThemeFeedback({ type: 'error', text: e?.message || 'Ошибка сохранения темы' });
      setTimeout(() => setThemeFeedback(null), 4000);
    }
  };

  const handleStartSave = (slotId?: string, currentName?: string) => {
    setEditingSlotId(slotId || null);
    setThemeNameInput(currentName || (slotId ? '' : `Моя тема ${customThemes.length + 1}`));
    setIsSavingSlot(true);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const res = importCustomTheme(content);
        if (res.success) {
          setThemeFeedback({ type: 'success', text: res.message });
        } else {
          setThemeFeedback({ type: 'error', text: res.message });
        }
        setTimeout(() => setThemeFeedback(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (!recordingAction) return;
    setRecordingShortcut(true);

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingAction(null);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        setShortcut(recordingAction, '');
        setRecordingAction(null);
        return;
      }
      if (!e.ctrlKey || !e.altKey || e.shiftKey) return;
      const combo = eventToCombo(e);
      if (!combo) return;
      setShortcut(recordingAction, combo);
      setRecordingAction(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      setRecordingShortcut(false);
    };
  }, [recordingAction, setShortcut, setRecordingShortcut]);

  // Закрытие настроек по клавише Escape (когда не идет запись горячих клавиш)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !recordingAction && !isSavingSlot) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [recordingAction, isSavingSlot, onClose]);

  const handleColorChange = (
    key: keyof Omit<ThemeColors, 'highlights' | 'accentGradient'>,
    newHex: string,
    alphaVal: number
  ) => {
    const finalColor = combineHexAndAlpha(newHex, alphaVal);
    setColor(key, finalColor);
  };

  const handleHighlightChange = (code: keyof HighlightColors, newHex: string, alphaVal: number) => {
    const finalColor = combineHexAndAlpha(newHex, alphaVal);
    setHighlightColor(code, finalColor);
  };

  // Если открыта галерея тем — скрываем модалку настроек (чтобы она не висела подложкой третьим слоем)
  if (isGalleryOpen) {
    return (
      <ThemeGalleryModal
        isOpen={isGalleryOpen}
        onClose={onClose}
        onBackToSettings={() => setIsGalleryOpen(false)}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 transition-all"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl bg-bg-secondary border border-border-subtle shadow-2xl overflow-hidden dropdown-anim"
      >
        {/* Шапка с вкладками */}
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3 bg-bg-primary/40">
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto">
            <button
              onClick={() => setTab('appearance')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition shrink-0 ${
                tab === 'appearance'
                  ? 'bg-bg-hover text-text-normal font-medium shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-accent" />
              Внешний вид
            </button>
            <button
              onClick={() => setTab('shortcuts')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition shrink-0 ${
                tab === 'shortcuts'
                  ? 'bg-bg-hover text-text-normal font-medium shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5 text-accent" />
              Горячие клавиши
            </button>
            <button
              onClick={() => setTab('account')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition shrink-0 ${
                tab === 'account' || tab === 'cloud'
                  ? 'bg-bg-hover text-text-normal font-medium shadow-sm'
                  : 'text-text-muted hover:text-text-normal'
              }`}
            >
              <User className="w-3.5 h-3.5 text-accent" />
              Аккаунт
            </button>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition ml-2 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 text-xs space-y-6">
          {tab === 'appearance' && (
            <>
              {/* Основные темы (4 темы по 4 в ряд) */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-text-normal">Основные темы</h4>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {THEME_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyPreset(p.id)}
                      className={`rounded-xl border p-2.5 text-left transition transform hover:scale-[1.02] flex flex-col justify-between min-h-[76px] ${
                        presetId === p.id
                          ? 'border-accent ring-2 ring-accent/30 shadow-sm'
                          : 'border-border-subtle hover:border-text-faint'
                      }`}
                      style={{ background: p.colors.bgPrimary }}
                    >
                      <div className="flex items-center gap-1 mb-1.5">
                        {[p.colors.bgSecondary, p.colors.textNormal, p.colors.accent].map((c) => (
                          <span
                            key={c}
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ background: c }}
                          />
                        ))}
                      </div>
                      <div>
                        <div style={{ color: p.colors.textNormal }} className="font-medium text-xs truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-text-muted mt-0.5">
                          {p.isDark ? 'Тёмная' : 'Светлая'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Кастомные темы и слоты (до 12 слотов) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-text-normal">Кастомные темы</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-bg-secondary border border-border-subtle text-text-muted">
                      {customThemes.length} / {MAX_CUSTOM_THEMES} слотов
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => setIsGalleryOpen(true)}
                      title="Открыть галерею тем в отдельном окне"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-elevated text-text-normal border border-border-subtle transition text-[11px] font-medium shadow-xs"
                    >
                      <Palette className="w-3.5 h-3.5 text-accent" />
                      <span>Галерея тем</span>
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={handleFileImport}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      title="Импортировать тему из .json файла"
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-elevated text-text-normal border border-border-subtle transition text-[11px]"
                    >
                      <Upload className="w-3.5 h-3.5 text-accent" />
                      <span>Импорт .json</span>
                    </button>

                    {customThemes.length < MAX_CUSTOM_THEMES && !isSavingSlot && (
                      <button
                        onClick={() => handleStartSave()}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent text-white hover:opacity-90 transition font-medium text-[11px]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Сохранить в слот</span>
                      </button>
                    )}

                    {customThemes.length > 0 && (
                      <button
                        onClick={() => exportAllCustomThemesToFile(customThemes)}
                        title="Экспортировать все кастомные темы сборником (.json)"
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-elevated text-text-normal border border-border-subtle transition text-[11px]"
                      >
                        <Download className="w-3.5 h-3.5 text-text-muted" />
                        <span>Экспорт всех</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Баннер статуса импорта / сохранения */}
                {themeFeedback && (
                  <div
                    className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                      themeFeedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/30 text-red-300'
                    }`}
                  >
                    {themeFeedback.type === 'success' ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{themeFeedback.text}</span>
                  </div>
                )}

                {/* Форма сохранения в слот */}
                {isSavingSlot && (
                  <div className="p-3 rounded-xl bg-bg-secondary border border-accent/40 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-text-normal">
                      <span>{editingSlotId ? 'Перезаписать слот темы' : 'Сохранить текущее оформление в слот'}</span>
                      <button
                        onClick={() => {
                          setIsSavingSlot(false);
                          setEditingSlotId(null);
                        }}
                        className="text-text-muted hover:text-text-normal"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={themeNameInput}
                        onChange={(e) => setThemeNameInput(e.target.value)}
                        placeholder="Название темы (например, Неоновый киберпанк)"
                        maxLength={40}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveTheme();
                          if (e.key === 'Escape') {
                            setIsSavingSlot(false);
                            setEditingSlotId(null);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal text-xs focus:outline-none focus:border-accent"
                      />
                      <button
                        onClick={handleSaveTheme}
                        disabled={!themeNameInput.trim()}
                        className="px-3 py-1.5 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-90 disabled:opacity-50 transition"
                      >
                        Сохранить
                      </button>
                    </div>
                  </div>
                )}

                {/* Сетка слотов (по 4 в ряд) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {customThemes.map((t, idx) => {
                    const isActive = presetId === t.id;
                    return (
                      <div
                        key={t.id}
                        className={`group relative rounded-xl border p-2.5 transition flex flex-col justify-between ${
                          isActive
                            ? 'border-accent ring-2 ring-accent/30'
                            : 'border-border-subtle hover:border-text-faint'
                        }`}
                        style={{ background: t.colors.bgPrimary }}
                      >
                        <div
                          onClick={() => applyPreset(t.id)}
                          className="cursor-pointer"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1">
                              {[t.colors.bgSecondary, t.colors.textNormal, t.colors.accent].map((c, i) => (
                                <span
                                  key={i}
                                  className="w-3.5 h-3.5 rounded-full border border-black/20"
                                  style={{ background: c }}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] text-text-faint font-mono">#{idx + 1}</span>
                          </div>

                          <div
                            style={{ color: t.colors.textNormal }}
                            className="font-medium text-xs truncate"
                            title={t.name}
                          >
                            {t.name}
                          </div>

                          {isActive && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] text-accent font-medium">
                              <Check className="w-3 h-3" />
                              <span>Активна</span>
                            </div>
                          )}
                        </div>

                        {/* Панель действий слота */}
                        <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-end gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              exportThemeToFile(t, t.useGradientAccent);
                            }}
                            title="Экспортировать тему в .json"
                            className="p-1 rounded text-text-muted hover:text-accent hover:bg-black/10 dark:hover:bg-white/10 transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartSave(t.id, t.name);
                            }}
                            title="Перезаписать текущими цветами"
                            className="p-1 rounded text-text-muted hover:text-amber-400 hover:bg-black/10 dark:hover:bg-white/10 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteCustomTheme(t.id);
                            }}
                            title="Удалить этот слот"
                            className="p-1 rounded text-text-muted hover:text-red-400 hover:bg-black/10 dark:hover:bg-white/10 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Кнопка добавления в следующий слот */}
                  {customThemes.length < MAX_CUSTOM_THEMES && !isSavingSlot && (
                    <button
                      onClick={() => handleStartSave()}
                      className="rounded-xl border border-dashed border-border-subtle hover:border-accent/60 p-3 flex flex-col items-center justify-center gap-1.5 text-text-muted hover:text-accent transition bg-bg-secondary/40 hover:bg-bg-secondary min-h-[90px]"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[11px] font-medium">Слот {customThemes.length + 1} / {MAX_CUSTOM_THEMES}</span>
                      <span className="text-[10px] text-text-faint">Сохранить текущую</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Конструктор градиента и выделений */}
              <section className="p-4 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-accent" />
                    <span className="font-semibold text-text-normal">Конструктор градиента</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-text-muted text-[11px]">Акцент интерфейса:</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={useGradientAccent}
                      onClick={() => setToggleGradientAccent(!useGradientAccent)}
                      className={`w-9 h-5 rounded-full transition-colors relative shrink-0 flex items-center p-0.5 focus:outline-none ${
                        useGradientAccent ? 'bg-accent' : 'bg-bg-elevated border border-border-subtle'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
                          useGradientAccent ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Живой предпросмотр */}
                <div
                  className="p-4 rounded-xl shadow-md border border-border-subtle text-white flex flex-col justify-between gap-3 min-h-[90px]"
                  style={{ background: colors.accentGradient }}
                >
                  <div className="text-xs font-medium opacity-90">Предпросмотр градиента</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-md bg-white/20 backdrop-blur-md text-xs font-semibold shadow-sm">
                      ==Пример выделения текстом==
                    </span>
                  </div>
                </div>

                {/* Тумблер: Градиентные выделения по умолчанию (==текст==) */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-bg-secondary border border-border-subtle">
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-text-normal flex items-center gap-1.5">
                      <span>Градиент для выделений по умолчанию</span>
                      {(presetId === 'celia' || presetId === 'kael') && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 font-normal">
                          {presetId === 'celia' ? 'Селия по умолчанию' : 'Каэль по умолчанию'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-text-muted">
                      Маркер <code className="text-accent font-mono text-[10px]">==текст==</code> отображается этим градиентом вместо сплошного цвета
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={useGradientHighlight}
                    onClick={() => setUseGradientHighlight(!useGradientHighlight)}
                    className={`w-9 h-5 rounded-full transition-colors relative shrink-0 flex items-center p-0.5 ml-3 focus:outline-none ${
                      useGradientHighlight ? 'bg-accent' : 'bg-bg-elevated border border-border-subtle'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
                        useGradientHighlight ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Тип градиента: Линейный или Радиальный */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-text-normal">Тип градиента:</span>
                    <div className="flex items-center gap-1 bg-bg-secondary p-0.5 rounded-lg border border-border-subtle text-xs">
                      <button
                        onClick={() =>
                          setGradientConfig((prev) => ({
                            ...prev,
                            type: 'linear',
                          }))
                        }
                        className={`px-3 py-1 rounded-md transition ${
                          gradientConfig.type === 'linear'
                            ? 'bg-accent text-white font-medium shadow-sm'
                            : 'text-text-muted hover:text-text-normal'
                        }`}
                      >
                        Линейный (Linear)
                      </button>
                      <button
                        onClick={() =>
                          setGradientConfig((prev) => ({
                            ...prev,
                            type: 'radial',
                          }))
                        }
                        className={`px-3 py-1 rounded-md transition ${
                          gradientConfig.type === 'radial'
                            ? 'bg-accent text-white font-medium shadow-sm'
                            : 'text-text-muted hover:text-text-normal'
                        }`}
                      >
                        Радиальный (Radial)
                      </button>
                    </div>
                  </div>

                  {/* Опции линейного градиента */}
                  {gradientConfig.type === 'linear' ? (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Угол поворота:</span>
                        <span className="font-mono text-accent">{gradientConfig.angle}°</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="360"
                        step="5"
                        value={gradientConfig.angle}
                        onChange={(e) =>
                          setGradientConfig((prev) => ({
                            ...prev,
                            angle: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-accent"
                      />
                      <div className="flex gap-1.5 flex-wrap pt-0.5">
                        {[
                          { label: '↗ 45°', val: 45 },
                          { label: '→ 90°', val: 90 },
                          { label: '↘ 135°', val: 135 },
                          { label: '↓ 180°', val: 180 },
                          { label: '← 270°', val: 270 },
                        ].map((btn) => (
                          <button
                            key={btn.val}
                            onClick={() =>
                              setGradientConfig((prev) => ({ ...prev, angle: btn.val }))
                            }
                            className={`px-2 py-0.5 rounded text-[11px] border transition ${
                              gradientConfig.angle === btn.val
                                ? 'bg-bg-hover text-accent border-accent'
                                : 'bg-bg-secondary text-text-muted border-border-subtle hover:text-text-normal'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* Опции радиального градиента */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      <div>
                        <span className="text-text-muted text-[11px] block mb-1">Форма круга:</span>
                        <select
                          value={gradientConfig.radialShape}
                          onChange={(e) =>
                            setGradientConfig((prev) => ({
                              ...prev,
                              radialShape: e.target.value as 'circle' | 'ellipse',
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent text-xs"
                        >
                          <option value="circle">Круглый (circle)</option>
                          <option value="ellipse">Эллипс (ellipse)</option>
                        </select>
                      </div>
                      <div>
                        <span className="text-text-muted text-[11px] block mb-1">Центр свечения:</span>
                        <select
                          value={gradientConfig.radialPosition}
                          onChange={(e) =>
                            setGradientConfig((prev) => ({
                              ...prev,
                              radialPosition: e.target.value as any,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent text-xs"
                        >
                          <option value="center">По центру (center)</option>
                          <option value="top left">Сверху слева (top left)</option>
                          <option value="top right">Сверху справа (top right)</option>
                          <option value="bottom left">Снизу слева (bottom left)</option>
                          <option value="bottom right">Снизу справа (bottom right)</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Цветовые точки (Color Stops) - поддержка добавления множества цветов! */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text-normal">Цветовые точки градиента:</span>
                    <button
                      onClick={() =>
                        setGradientConfig((prev) => {
                          const nextPos =
                            prev.stops.length === 2
                              ? 50
                              : Math.min(95, (prev.stops[prev.stops.length - 1]?.position || 90) + 10);
                          const newStop: GradientStop = {
                            id: String(Date.now()),
                            color: '#06b6d4',
                            position: nextPos,
                          };
                          return {
                            ...prev,
                            stops: [...prev.stops, newStop].sort((a, b) => a.position - b.position),
                          };
                        })
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-bg-secondary hover:bg-bg-hover text-accent text-xs font-medium border border-border-subtle transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Добавить цвет</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {gradientConfig.stops.map((stop) => (
                      <div
                        key={stop.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-bg-secondary/70 border border-border-subtle text-xs"
                      >
                        <div className="relative w-6 h-6 rounded-md overflow-hidden border border-black/20 shrink-0">
                          <input
                            type="color"
                            value={stop.color.startsWith('#') ? stop.color : '#2563eb'}
                            onChange={(e) =>
                              setGradientConfig((prev) => ({
                                ...prev,
                                stops: prev.stops.map((s) =>
                                  s.id === stop.id ? { ...s, color: e.target.value } : s
                                ),
                              }))
                            }
                            className="absolute -inset-2 w-10 h-10 cursor-pointer"
                          />
                        </div>

                        <input
                          type="text"
                          value={stop.color}
                          onChange={(e) =>
                            setGradientConfig((prev) => ({
                              ...prev,
                              stops: prev.stops.map((s) =>
                                s.id === stop.id ? { ...s, color: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-20 px-2 py-1 rounded bg-bg-primary border border-border-subtle font-mono text-[11px] text-text-normal outline-none"
                        />

                        <div className="flex-1 flex items-center gap-2">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={stop.position}
                            onChange={(e) =>
                              setGradientConfig((prev) => ({
                                ...prev,
                                stops: prev.stops.map((s) =>
                                  s.id === stop.id ? { ...s, position: Number(e.target.value) } : s
                                ),
                              }))
                            }
                            className="w-full accent-accent"
                          />
                          <span className="w-9 text-right font-mono text-[11px] text-text-muted">
                            {stop.position}%
                          </span>
                        </div>

                        <button
                          onClick={() =>
                            setGradientConfig((prev) => ({
                              ...prev,
                              stops: prev.stops.filter((s) => s.id !== stop.id),
                            }))
                          }
                          disabled={gradientConfig.stops.length <= 2}
                          className="p-1 rounded hover:bg-red-500/10 text-text-faint hover:text-red-400 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-text-faint"
                          title={
                            gradientConfig.stops.length <= 2
                              ? 'Минимум 2 цвета'
                              : 'Удалить цветовую точку'
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Готовые пресеты градиентов */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] text-text-muted">Готовые градиентные палитры:</span>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {[
                      {
                        name: 'Селия',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#2563eb', position: 0 },
                            { id: '2', color: '#06b6d4', position: 50 },
                            { id: '3', color: '#3b82f6', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Фиолетовый Неон',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#8b5cf6', position: 0 },
                            { id: '2', color: '#d946ef', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Океан',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#0284c7', position: 0 },
                            { id: '2', color: '#38bdf8', position: 50 },
                            { id: '3', color: '#60a5fa', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Закат',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#f59e0b', position: 0 },
                            { id: '2', color: '#f97316', position: 50 },
                            { id: '3', color: '#ef4444', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Северное сияние',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#06b6d4', position: 0 },
                            { id: '2', color: '#10b981', position: 35 },
                            { id: '3', color: '#84cc16', position: 70 },
                            { id: '4', color: '#3b82f6', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Киберпанк',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#f43f5e', position: 0 },
                            { id: '2', color: '#ec4899', position: 50 },
                            { id: '3', color: '#06b6d4', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Изумруд',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#059669', position: 0 },
                            { id: '2', color: '#10b981', position: 50 },
                            { id: '3', color: '#34d399', position: 100 },
                          ],
                        },
                      },
                      {
                        name: 'Космос',
                        config: {
                          type: 'linear' as const,
                          angle: 135,
                          radialShape: 'ellipse' as const,
                          radialPosition: 'center' as const,
                          stops: [
                            { id: '1', color: '#4f46e5', position: 0 },
                            { id: '2', color: '#7c3aed', position: 50 },
                            { id: '3', color: '#c084fc', position: 100 },
                          ],
                        },
                      },
                    ].map((item, i) => (
                      <button
                        key={i}
                        onClick={() => setGradientConfig(item.config)}
                        className="px-2.5 py-1 rounded-lg border border-border-subtle shrink-0 hover:scale-105 transition text-[11px] font-medium text-white shadow-sm"
                        style={{ background: compileGradient(item.config) }}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Настройка маркеров с бегунком прозрачности */}
              <section>
                <div className="flex items-center gap-2 mb-2">
                  <Highlighter className="w-3.5 h-3.5 text-accent" />
                  <h4 className="font-semibold text-text-normal">
                    Цвета маркера подсветки + прозрачность
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(HIGHLIGHT_LABELS) as (keyof HighlightColors)[]).map((code) => {
                    const { hex, alpha } = parseColorToHexAndAlpha(colors.highlights?.[code] || '');
                    return (
                      <div
                        key={code}
                        className="p-2.5 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted text-[11px] font-medium">
                            {HIGHLIGHT_LABELS[code]}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-4 h-4 rounded-md border border-border-subtle shadow-sm"
                              style={{ background: colors.highlights?.[code] }}
                            />
                            <input
                              type="color"
                              value={hex}
                              onChange={(e) => handleHighlightChange(code, e.target.value, alpha)}
                              className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-text-faint">
                          <span>Прозрачность:</span>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={alpha}
                            onChange={(e) => handleHighlightChange(code, hex, Number(e.target.value))}
                            className="flex-1 accent-[var(--accent-color)] h-1"
                          />
                          <span className="w-7 font-mono text-right">{alpha}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Кастомный фон и Прозрачность интерфейса (Жидкое стекло) — отображается только если выбрана тема с обоями */}
              {Boolean(backgroundConfig?.imageUrl) && (
                <section className="space-y-3.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-accent" />
                      <h4 className="font-semibold text-text-normal">Кастомный фон и Прозрачность</h4>
                    </div>
                    {backgroundConfig?.imageUrl && (
                      <button
                        onClick={() => setBackgroundConfig({ imageUrl: '' })}
                        className="text-[11px] text-red-400 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Удалить фон</span>
                      </button>
                    )}
                  </div>

                  {/* Плашка экспериментальной функции */}
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                    <span className="text-base leading-none">🧪</span>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-amber-300">Экспериментальная функция</div>
                      <div className="text-[11px] text-amber-200/80 leading-relaxed">
                        Темы с атмосферными фонами и режимом жидкого стекла находятся в стадии активного тестирования.
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-3">
                    {/* Превью текущих обоев с эффектом размытия */}
                    <div className="relative h-16 rounded-xl overflow-hidden border border-border-subtle flex items-center px-4 justify-between">
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundImage: `url('${backgroundConfig.imageUrl}')`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          filter: 'blur(8px) brightness(0.65)',
                          transform: 'scale(1.15)',
                        }}
                      />
                      <div className="absolute inset-0 bg-black/20 pointer-events-none" />
                      <div className="relative z-10 flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-accent" />
                        <span className="text-xs font-semibold text-white drop-shadow-xs">Активные атмосферные обои</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsGalleryOpen(true)}
                        className="relative z-10 text-[11px] px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center gap-1 transition"
                      >
                        <Palette className="w-3 h-3" />
                        <span>Выбрать в Галерее</span>
                      </button>
                    </div>

                    {/* Переключатель "Показывать фоновые обои" (режим Выкл обои) */}
                    <div className="flex items-center justify-between pb-2 border-b border-border-subtle/50">
                      <div>
                        <div className="text-xs font-medium text-text-normal">Показывать фоновые обои</div>
                        <p className="text-[10px] text-text-faint">
                          {backgroundConfig?.isEnabled ?? true
                            ? 'Обои активны. Вы можете выключить их, чтобы остался монохромный фон темы.'
                            : 'Обои выключены (чистый фон темы без картинки).'}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                        <input
                          type="checkbox"
                          checked={backgroundConfig?.isEnabled ?? true}
                          onChange={(e) => setBackgroundConfig({ isEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-bg-elevated peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent"></div>
                      </label>
                    </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-medium text-text-muted">Свои обои:</span>
                      <label className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-xs text-text-normal transition font-medium">
                        <Upload className="w-3.5 h-3.5 text-accent" />
                        <span>Загрузить с устройства</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              setBackgroundConfig({ imageUrl: reader.result as string, isEnabled: true });
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="Или вставьте URL картинки: https://..."
                      value={backgroundConfig?.imageUrl || ''}
                      onChange={(e) => setBackgroundConfig({ imageUrl: e.target.value, isEnabled: true })}
                      className="w-full px-3 py-1.5 rounded-lg bg-bg-secondary border border-border-subtle text-xs text-text-normal outline-none focus:border-accent"
                    />
                  </div>

                  {backgroundConfig?.imageUrl && (
                    <div className="space-y-3 pt-2 border-t border-border-subtle/60">
                      {/* Ползунок прозрачности фоновой картинки */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-text-muted text-[11px]">Прозрачность обоев:</span>
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={backgroundConfig.opacity ?? 80}
                            onChange={(e) => setBackgroundConfig({ opacity: Number(e.target.value) })}
                            className="flex-1 accent-[var(--accent-color)] h-1"
                          />
                          <span className="w-8 font-mono text-right text-[11px] text-text-faint">
                            {backgroundConfig.opacity ?? 80}%
                          </span>
                        </div>
                      </div>

                      {/* Размытие фона (Blur) */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-text-muted text-[11px]">Размытие фона (Blur):</span>
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <input
                            type="range"
                            min={0}
                            max={30}
                            value={backgroundConfig.blur ?? 0}
                            onChange={(e) => setBackgroundConfig({ blur: Number(e.target.value) })}
                            className="flex-1 accent-[var(--accent-color)] h-1"
                          />
                          <span className="w-8 font-mono text-right text-[11px] text-text-faint">
                            {backgroundConfig.blur ?? 0}px
                          </span>
                        </div>
                      </div>

                      {/* Прозрачность боковых панелей (проводник, шапка, структура) */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-text-muted text-[11px]">Непрозрачность панелей (меню, шапка):</span>
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <input
                            type="range"
                            min={20}
                            max={100}
                            value={backgroundConfig.panelsOpacity ?? 90}
                            onChange={(e) => setBackgroundConfig({ panelsOpacity: Number(e.target.value) })}
                            className="flex-1 accent-[var(--accent-color)] h-1"
                          />
                          <span className="w-8 font-mono text-right text-[11px] text-text-faint">
                            {backgroundConfig.panelsOpacity ?? 90}%
                          </span>
                        </div>
                      </div>

                      {/* Прозрачность экрана с текстом */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-text-muted text-[11px]">Непрозрачность рабочей зоны редактора:</span>
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <input
                            type="range"
                            min={20}
                            max={100}
                            value={backgroundConfig.editorOpacity ?? 100}
                            onChange={(e) => setBackgroundConfig({ editorOpacity: Number(e.target.value) })}
                            className="flex-1 accent-[var(--accent-color)] h-1"
                          />
                          <span className="w-8 font-mono text-right text-[11px] text-text-faint">
                            {backgroundConfig.editorOpacity ?? 100}%
                          </span>
                        </div>
                      </div>

                      {/* Галочка Жидкое / Матовое стекло */}
                      <div className="flex items-center justify-between pt-2 border-t border-border-subtle/50">
                        <div>
                          <div className="text-xs font-medium text-text-normal">Эффект жидкого стекла (Glassmorphism)</div>
                          <p className="text-[10px] text-text-faint">
                            Применяет эффект размытия (backdrop-blur) к панелям. Можно отключить для экономии ресурсов устройства.
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                          <input
                            type="checkbox"
                            checked={backgroundConfig.useGlassmorphism ?? false}
                            onChange={(e) => setBackgroundConfig({ useGlassmorphism: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-bg-elevated peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent"></div>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </section>
              )}

              {/* Базовые цвета с регулировкой прозрачности */}
              <section>
                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                  <h4 className="font-semibold text-text-normal">
                    Базовые цвета интерфейса {presetId === 'custom' && <span className="text-accent">(кастом)</span>}
                  </h4>
                  <button
                    onClick={() => {
                      const activeCustom = customThemes.find((t) => t.id === presetId);
                      const activePreset = THEME_PRESETS.find((p) => p.id === presetId);
                      const name = activeCustom?.name || (activePreset ? `${activePreset.name} (копия)` : 'Моя тема');
                      exportThemeToFile(
                        {
                          id: presetId,
                          name,
                          isDark: true,
                          colors,
                          gradientConfig,
                          useGradientHighlight,
                        },
                        useGradientAccent
                      );
                    }}
                    title="Скачать текущие настройки оформления как .json файл"
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-normal transition text-[11px]"
                  >
                    <Download className="w-3.5 h-3.5 text-accent" />
                    <span>Экспорт текущих цветов (.json)</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(COLOR_LABELS) as (keyof Omit<ThemeColors, 'highlights' | 'accentGradient'>)[]).map(
                    (key) => {
                      const { hex, alpha } = parseColorToHexAndAlpha(colors[key] || '');
                      return (
                        <div
                          key={key}
                          className="p-2.5 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-text-muted text-[11px] font-medium">
                              {COLOR_LABELS[key]}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-4 h-4 rounded-md border border-border-subtle shadow-sm"
                                style={{ background: colors[key] }}
                              />
                              <input
                                type="color"
                                value={hex}
                                onChange={(e) => handleColorChange(key, e.target.value, alpha)}
                                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-text-faint">
                            <span>Непрозрачность:</span>
                            <input
                              type="range"
                              min={10}
                              max={100}
                              value={alpha}
                              onChange={(e) => handleColorChange(key, hex, Number(e.target.value))}
                              className="flex-1 accent-[var(--accent-color)] h-1"
                            />
                            <span className="w-7 font-mono text-right">{alpha}%</span>
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </section>

              {/* Режимы отображения и спейсинг */}
              <section className="space-y-3.5">
                <h4 className="font-semibold text-text-normal">Режим работы редактора</h4>

                {/* Выбор режима редактирования */}
                <div className="p-3.5 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-text-normal">Режим просмотра и правки:</span>
                    <div className="flex items-center gap-1 bg-bg-secondary p-0.5 rounded-lg border border-border-subtle text-xs">
                      <button
                        onClick={() => setEditorMode('reading')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          editorMode === 'reading'
                            ? 'bg-accent text-white font-medium shadow-sm'
                            : 'text-text-muted hover:text-text-normal'
                        }`}
                      >
                        Чтение
                      </button>
                      <button
                        onClick={() => setEditorMode('live')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          editorMode === 'live'
                            ? 'bg-accent text-white font-medium shadow-sm'
                            : 'text-text-muted hover:text-text-normal'
                        }`}
                      >
                        Динамический
                      </button>
                      <button
                        onClick={() => setEditorMode('editing')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          editorMode === 'editing'
                            ? 'bg-accent text-white font-medium shadow-sm'
                            : 'text-text-muted hover:text-text-normal'
                        }`}
                      >
                        Редактирование
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed">
                    {editorMode === 'reading' &&
                      'Чтение: чистый отформатированный текст без служебных символов и меток.'}
                    {editorMode === 'live' &&
                      'Динамический (как в Obsidian): метки хедеров (#), курсива (*), цитат (>) и ссылок ([[ ]]) аккуратно прячутся, но становятся доступны для правки при постановке курсора.'}
                    {editorMode === 'editing' &&
                      'Редактирование: полный исходный синтаксис (хедеры, ссылки, цитаты) всегда виден прямо в тексте.'}
                  </p>
                </div>

                <h4 className="font-semibold text-text-normal pt-1">Типографика и спейсинг</h4>

                <label className="block">
                  <div className="flex justify-between text-text-muted mb-1">
                    <span>Межстрочный интервал (Line height / спейсинг)</span>
                    <span className="font-mono text-accent">{editorLineHeight}</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={2.4}
                    step={0.05}
                    value={editorLineHeight}
                    onChange={(e) => setEditorLineHeight(Number(e.target.value))}
                    className="w-full accent-[var(--accent-color)]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-text-muted mb-1">
                    <span>Размер шрифта</span>
                    <span className="font-mono">{editorFontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={13}
                    max={24}
                    value={editorFontSize}
                    onChange={(e) => setEditorFontSize(Number(e.target.value))}
                    className="w-full accent-[var(--accent-color)]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-text-muted mb-1">
                    <span>Ширина текста</span>
                    <span className="font-mono">{editorWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={560}
                    max={1200}
                    step={20}
                    value={editorWidth}
                    onChange={(e) => setEditorWidth(Number(e.target.value))}
                    className="w-full accent-[var(--accent-color)]"
                  />
                </label>
              </section>

              <button
                onClick={resetAppearance}
                className="flex items-center gap-1.5 text-text-muted hover:text-text-normal transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сбросить внешний вид к стандартному
              </button>
            </>
          )}

          {tab === 'shortcuts' && (
            <>
              <p className="text-text-faint leading-relaxed">
                Пресет: <b>Ctrl+Alt+клавиша</b>. Нажмите на комбинацию и введите новую.
                <b>Esc</b> — отмена, <b>Backspace</b> — убрать шорткат.
              </p>
              <button
                type="button"
                onClick={resetShortcuts}
                className="px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/30 text-accent hover:bg-accent/20 transition"
              >
                Применить пресет Ctrl+Alt
              </button>
              <div className="space-y-1.5">
                {(Object.keys(SHORTCUT_LABELS) as ShortcutAction[]).map((action) => (
                  <div
                    key={action}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-bg-primary/60 border border-border-subtle"
                  >
                    <span className="text-text-normal">{SHORTCUT_LABELS[action]}</span>
                    <button
                      onClick={() => setRecordingAction(action)}
                      className={`min-w-[110px] px-2.5 py-1 rounded-lg border font-mono text-[11px] transition ${
                        recordingAction === action
                          ? 'border-accent text-accent animate-pulse bg-accent/10'
                          : 'border-border-subtle bg-bg-elevated text-text-muted hover:text-text-normal'
                      }`}
                    >
                      {recordingAction === action
                        ? 'Нажмите клавиши…'
                        : shortcuts[action] || '— не задано —'}
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={resetShortcuts}
                className="flex items-center gap-1.5 text-text-muted hover:text-text-normal transition pt-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сбросить шорткаты к стандартным
              </button>
            </>
          )}

          {(tab === 'account' || tab === 'cloud') && (
            <div className="space-y-4">
              {/* 1. НАСТРОЙКА НАЗВАНИЯ ЛИЧНОГО ХРАНИЛИЩА (VAULT) */}
              <div className="p-4 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-accent" />
                    <span className="font-semibold text-text-normal text-sm">
                      Личное хранилище (Vault)
                    </span>
                  </div>
                </div>

                <p className="text-xs text-text-muted leading-relaxed">
                  Настройте персональное название локального хранилища заметок для отображения в сайдбаре и проводнике.
                </p>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={vaultNameInput}
                    onChange={(e) => setVaultNameInput(e.target.value)}
                    placeholder="Личное хранилище"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                  <button
                    onClick={() => {
                      const trimmed = vaultNameInput.trim() || 'Личное хранилище';
                      setVaultName(trimmed);
                      setVaultNameInput(trimmed);
                      setVaultNameSaved(true);
                      setTimeout(() => setVaultNameSaved(false), 2500);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-medium transition shadow-xs shrink-0"
                  >
                    {vaultNameSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-white" />
                        <span>Сохранено!</span>
                      </>
                    ) : (
                      <span>Сохранить имя</span>
                    )}
                  </button>
                </div>
              </div>

              {/* 2. МЕНЮ АККАУНТА И ПРОФИЛЯ */}
              <div className="p-4 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-accent" />
                    <span className="font-semibold text-text-normal text-sm">
                      Данные профиля & Аккаунт
                    </span>
                  </div>
                  {authUser ? (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent/15 text-accent text-[11px] font-medium border border-accent/30">
                      Авторизован
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-medium border border-amber-500/30">
                      Гостевой режим
                    </span>
                  )}
                </div>

                {authUser ? (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 p-3 rounded-xl bg-bg-secondary/70 border border-border-subtle">
                      <div className="flex items-center gap-3">
                        <AvatarWithFrame
                          src={authUser.avatarUrl}
                          username={authUser.username}
                          size="lg"
                        />
                        <div className="space-y-1">
                          {!isEditingUsername ? (
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-text-normal">
                                @{authUser.username?.replace(/^@+/, '')}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setUsernameInput(authUser.username?.replace(/^@+/, '') || '');
                                  setIsEditingUsername(true);
                                }}
                                className="p-1 rounded text-text-muted hover:text-accent transition"
                                title="Изменить имя"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={usernameInput}
                                autoFocus
                                onChange={(e) => setUsernameInput(e.target.value.replace(/^@+/, ''))}
                                className="px-2 py-1 text-xs rounded bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                              />
                              <button
                                onClick={async () => {
                                  const clean = usernameInput.trim();
                                  if (clean.length < 3) {
                                    setUsernameError('Минимум 3 символа');
                                    return;
                                  }
                                  setUsernameLoading(true);
                                  setUsernameError(null);
                                  try {
                                    await updateUsername(clean);
                                    setIsEditingUsername(false);
                                  } catch (e: any) {
                                    setUsernameError(e?.message || 'Ошибка сохранения');
                                  } finally {
                                    setUsernameLoading(false);
                                  }
                                }}
                                disabled={usernameLoading}
                                className="p-1 rounded bg-accent text-white hover:bg-accent-hover transition"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setIsEditingUsername(false)}
                                className="p-1 rounded bg-bg-elevated text-text-muted hover:text-text-normal transition"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                          {usernameError && (
                            <div className="text-[10px] text-red-400">{usernameError}</div>
                          )}
                          <div className="text-[11px] text-text-muted font-mono truncate">
                            {authUser.email}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                          className="px-2.5 py-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover text-text-normal border border-border-subtle text-xs font-medium transition"
                        >
                          Сменить аватар
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await signOut();
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs font-medium transition"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Выйти</span>
                        </button>
                      </div>
                    </div>

                    {showAvatarPicker && (
                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-2.5 dropdown-anim">
                        <div className="flex items-center justify-between text-xs font-semibold text-text-normal">
                          <span>Выберите эмодзи или укажите ссылку на аватар:</span>
                          <button
                            type="button"
                            onClick={() => setShowAvatarPicker(false)}
                            className="text-text-muted hover:text-text-normal"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {['🌸', '🌊', '⚡', '🍃', '🌌', '🦊', '🐱', '🎨', '✨', '🍀'].map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={async () => {
                                await updateAvatar(emoji);
                                setShowAvatarPicker(false);
                              }}
                              className="w-8 h-8 rounded-lg bg-bg-primary hover:bg-bg-elevated border border-border-subtle text-lg flex items-center justify-center hover:scale-110 transition"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="url"
                            placeholder="URL ссылка на изображение"
                            value={avatarUrlInput}
                            onChange={(e) => setAvatarUrlInput(e.target.value)}
                            className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                          />
                          <button
                            type="button"
                            disabled={!avatarUrlInput.trim() || avatarLoading}
                            onClick={async () => {
                              if (!avatarUrlInput.trim()) return;
                              setAvatarLoading(true);
                              try {
                                await updateAvatar(avatarUrlInput.trim());
                                setAvatarUrlInput('');
                                setShowAvatarPicker(false);
                              } catch {
                                // ignore
                              } finally {
                                setAvatarLoading(false);
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition disabled:opacity-50"
                          >
                            Применить
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-bg-secondary/60 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-text-muted">
                      Войдите или зарегистрируйтесь, чтобы получить персональный профиль, группы и синхронизацию.
                    </div>
                    {onOpenAuth && (
                      <button
                        onClick={() => {
                          onClose();
                          onOpenAuth();
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow shrink-0"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Войти / Регистрация</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 3. НАСТРОЙКИ СИНХРОНИЗАЦИИ И ОБЛАКА */}
              <div className="p-4 rounded-xl bg-bg-primary/60 border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-accent" />
                    <span className="font-semibold text-text-normal text-sm">
                      Статус облачной синхронизации
                    </span>
                  </div>
                  {isSupabaseConfigured && (userId || authUser) ? (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-medium border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Подключено
                    </span>
                  ) : isSupabaseConfigured ? (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-medium border border-amber-500/30">
                      Не авторизован
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[11px] font-medium border border-red-500/30">
                      Не настроено
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-muted leading-relaxed">
                  Mizu поддерживает облачную синхронизацию заметок и папок через Supabase (PostgreSQL + Realtime). Ваши заметки автоматически сохраняются в защищенную базу данных и моментально обновляются на всех устройствах.
                </p>

                {isSupabaseConfigured && (userId || authUser) && (
                  <div className="space-y-3 pt-2 border-t border-border-subtle">
                    <div className="text-[10px] text-emerald-400 font-medium">
                      {syncStatus === 'saving'
                        ? 'Сохранение данных в облако...'
                        : syncStatus === 'error'
                        ? 'Ошибка соединения с облаком'
                        : 'Синхронизация в реальном времени активна'}
                    </div>

                    {/* Скрытый ключ от аккаунта с кнопкой копирования */}
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-text-muted font-medium flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-accent" />
                          Ключ сессии:
                        </span>
                        <button
                          onClick={async () => {
                            let key = sessionKeyStr;
                            if (!key) {
                              key = await getSessionKey();
                            }
                            const cleanKey = cleanSessionKey(key);
                            setSessionKeyStr(cleanKey);
                            if (cleanKey) {
                              navigator.clipboard.writeText(cleanKey);
                              setCopiedKey(true);
                              setTimeout(() => setCopiedKey(false), 2500);
                            }
                          }}
                          className="flex items-center gap-1 text-[11px] text-accent hover:underline font-medium"
                        >
                          {copiedKey ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Скопировано!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Скопировать ключ</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="font-mono text-[11px] text-text-faint bg-bg-primary px-3 py-1.5 rounded-lg border border-border-subtle truncate select-none">
                        {revealedKey && sessionKeyStr
                          ? cleanSessionKey(sessionKeyStr)
                          : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-text-muted">
                        <span>Используйте этот токен для быстрого входа на других устройствах</span>
                        <button
                          type="button"
                          onClick={() => setRevealedKey(!revealedKey)}
                          className="hover:text-text-normal underline flex items-center gap-1"
                        >
                          {revealedKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          <span>{revealedKey ? 'Скрыть' : 'Показать'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Секретный UID аккаунта */}
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-text-muted font-medium flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-accent" />
                          Секретный идентификатор аккаунта (UID):
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRevealedUid(!revealedUid)}
                            className="flex items-center gap-1 text-[11px] text-text-muted hover:text-text-normal font-medium transition"
                            title={revealedUid ? 'Скрыть UID' : 'Показать UID'}
                          >
                            {revealedUid ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{revealedUid ? 'Скрыть' : 'Показать'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const uid = userId || authUser?.id;
                              if (uid) {
                                navigator.clipboard.writeText(uid);
                                setCopiedUid(true);
                                setTimeout(() => setCopiedUid(false), 2500);
                              }
                            }}
                            className="flex items-center gap-1 text-[11px] text-accent hover:underline font-medium"
                          >
                            {copiedUid ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400">Скопировано!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Скопировать UID</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="font-mono text-[11px] text-text-faint bg-bg-primary px-3 py-1.5 rounded-lg border border-border-subtle truncate select-all tracking-wider">
                        {revealedUid
                          ? (userId || authUser?.id || '—')
                          : (userId || authUser?.id ? '••••••••-••••-••••-••••-••••••••••••' : '—')}
                      </div>

                      {/* Предупреждение о секретности UID */}
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-300">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-[11px] leading-relaxed">
                          <strong className="text-amber-200">Это пипец как важно:</strong> никому не показывайте свой UID! Зная этот ключ, любой человек может войти в ваш аккаунт и прочитать все ваши личные заметки без пароля.
                        </div>
                      </div>

                      <div className="text-[10px] text-text-muted">
                        Уникальный ключ идентификации аккаунта. Используется для быстрого входа на доверенных устройствах.
                      </div>
                    </div>

                    {/* Выгрузка всего хранилища в облако */}
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <div className="text-xs font-semibold text-text-normal">
                            Полная выгрузка локального Vault
                          </div>
                          <div className="text-[11px] text-text-muted">
                            Принудительно загрузить все локальные заметки и папки в облачную БД PostgreSQL
                          </div>
                        </div>
                        <button
                          disabled={cloudSyncing}
                          onClick={async () => {
                            setCloudSyncing(true);
                            setCloudSyncResult(null);
                            try {
                              const res = await pushVaultToCloud();
                              setCloudSyncResult(`Успешно выгружено: ${res.notesCount} заметок, ${res.foldersCount} папок`);
                            } catch (err: unknown) {
                              setCloudSyncResult(err instanceof Error ? err.message : 'Ошибка выгрузки');
                            } finally {
                              setCloudSyncing(false);
                              setTimeout(() => setCloudSyncResult(null), 4000);
                            }
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover transition text-xs font-medium disabled:opacity-50 shadow-sm shrink-0"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
                          <span>{cloudSyncing ? 'Выгрузка...' : 'Выгрузить весь vault'}</span>
                        </button>
                      </div>
                      {cloudSyncResult && (
                        <div className="text-[11px] text-emerald-400 font-medium pt-1">
                          {cloudSyncResult}
                        </div>
                      )}
                    </div>

                    {/* Выгрузка хранилища из облака в Mizu */}
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <div className="text-xs font-semibold text-text-normal">
                            Выгрузить из облака хранилище в Mizu
                          </div>
                          <div className="text-[11px] text-text-muted">
                            Заменить все текущие заметки и папки актуальной версией из облачной базы данных Supabase
                          </div>
                        </div>
                        <button
                          disabled={cloudPulling}
                          onClick={async () => {
                            setCloudPulling(true);
                            setCloudPullResult(null);
                            try {
                              const res = await pullVaultFromCloud(userId || authUser?.id);
                              setCloudPullResult(
                                `Успешно загружено из облака: ${res.notesCount} заметок, ${res.foldersCount} папок`
                              );
                            } catch (err: unknown) {
                              setCloudPullResult(err instanceof Error ? err.message : 'Ошибка загрузки из облака');
                            } finally {
                              setCloudPulling(false);
                              setTimeout(() => setCloudPullResult(null), 4000);
                            }
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-normal border border-border-subtle transition text-xs font-medium disabled:opacity-50 shadow-sm shrink-0"
                        >
                          <Download className={`w-3.5 h-3.5 ${cloudPulling ? 'animate-bounce text-accent' : ''}`} />
                          <span>{cloudPulling ? 'Загрузка...' : 'Выгрузить из облака в Mizu'}</span>
                        </button>
                      </div>
                      {cloudPullResult && (
                        <div className="text-[11px] text-emerald-400 font-medium pt-1">
                          {cloudPullResult}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-bg-primary/40 border border-border-subtle space-y-2 text-xs">
                <div className="font-medium text-text-normal flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-accent" />
                  <span>Преимущества облака Mizu:</span>
                </div>
                <ul className="space-y-1 text-text-muted text-[11px] list-disc list-inside">
                  <li>Сквозная синхронизация между ПК, смартфонами и планшетами</li>
                  <li>Автоматическое сохранение при каждом изменении (Debounce 500ms)</li>
                  <li>Поддержка PostgreSQL Row Level Security (RLS) — доступ только у вас</li>
                  <li>Работа офлайн с последующей досинхронизацией</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
