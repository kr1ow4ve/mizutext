import { publicUrl } from '../../lib/publicUrl';
import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Sparkles,
  CheckCircle2,
  Heart,
  User,
  Palette,
  Users,
  Info,
  Download,
  Lock,
  Globe,
  Loader2,
  ExternalLink,
  Check,
  Crown,
  Shield,
  Scale,
  HeartHandshake,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { groupsService } from '../../services/groupsService';
import { themesCommunityService } from '../../services/themesCommunityService';
import { getGroupRoleBadge } from '../../lib/permissions';
import { extractBorderColor, TAG_GRADIENT_PRESETS } from './GroupSettingsModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import type {
  GlobalRole,
  GroupRole,
  UserProfile,
  FunTag,
  SharedTheme,
  Group,
} from '../../types/community';

export interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string | null;
  username?: string | null;
  initialProfile?: Partial<UserProfile> | null;
  onSelectTheme?: (theme: SharedTheme) => void;
  onOpenGroup?: (groupId: string) => void;
}

// Предустановленные градиенты для кастомизации фона профиля
export const BANNER_GRADIENTS = [
  { id: 'cyber', name: 'Cyber Neon', css: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #8b5cf6 100%)' },
  { id: 'sunset', name: 'Sunset Glow', css: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 50%, #8b5cf6 100%)' },
  { id: 'emerald', name: 'Emerald Zen', css: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)' },
  { id: 'aurora', name: 'Aurora', css: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #3b82f6 100%)' },
  { id: 'midnight', name: 'Midnight', css: 'linear-gradient(135deg, #1e1e24 0%, #2b2d42 50%, #1a1a2e 100%)' },
  { id: 'solar', name: 'Solar Flare', css: 'linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)' },
];

// Отображение глобальных ролей
const ROLE_CONFIG: Record<
  GlobalRole,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
    description: string;
  }
> = {
  mizu: {
    label: 'Mizu',
    icon: () => <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className="w-3.5 h-3.5 object-contain inline-block" />,
    className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    description: 'Создатель и системный архитектор платформы Mizu',
  },
  developer: {
    label: 'Разработчик',
    icon: Sparkles,
    className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    description: 'Разработчик ядра экосистемы Mizu',
  },
  project_manager: {
    label: 'Project Manager',
    icon: Users,
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    description: 'Управление проектами и сообществом Mizu',
  },
  tester: {
    label: 'Тестировщик / Дизайнер',
    icon: Palette,
    className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    description: 'Тестирование функционала и дизайн интерфейсов',
  },
  community_manager: {
    label: 'Community Manager',
    icon: Users,
    className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    description: 'Управление комьюнити и каталогом сообщества',
  },
  partner: {
    label: 'Партнёр',
    icon: Heart,
    className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    description: 'Официальный партнер экосистемы Mizu',
  },
  beta_tester: {
    label: 'Бета-тестер',
    icon: CheckCircle2,
    className: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    description: 'Ранний доступ к тестированию экспериментальных функций',
  },
  member: {
    label: 'Участник',
    icon: User,
    className: 'bg-zinc-800 text-zinc-400 border-zinc-700/60',
    description: 'Участник сообщества Mizu',
  },
  user: {
    label: 'Пользователь',
    icon: User,
    className: 'bg-zinc-800 text-zinc-400 border-zinc-700/60',
    description: 'Пользователь платформы Mizu',
  },
};

// Цвета статус-тегов
function getFlairColorClass(color?: string): string {
  if (!color) return 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60';
  const c = color.toLowerCase();
  if (c.includes('amber') || c.includes('#f59e0b')) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
  if (c.includes('purple') || c.includes('#8b5cf6') || c.includes('#a855f7')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
  }
  if (c.includes('rose') || c.includes('red') || c.includes('#ef4444') || c.includes('#ec4899')) {
    return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
  if (c.includes('emerald') || c.includes('green') || c.includes('#10b981')) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  if (c.includes('sky') || c.includes('blue') || c.includes('#3b82f6') || c.includes('#06b6d4')) {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
  if (c.includes('orange') || c.includes('#f97316')) {
    return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
  }
  return 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60';
}

function formatJoinDate(isoDate?: string): string {
  if (!isoDate) return 'Недавно';
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return 'Недавно';
    return d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  } catch {
    return 'Недавно';
  }
}

const renderTagIcon = (tag: FunTag, iconClass = 'w-3 h-3 shrink-0') => {
  if (tag.text?.startsWith('Mizu') || tag.id?.includes('owner') || tag.icon === 'Mizu') {
    return <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className={`${iconClass} object-contain`} />;
  }
  if (tag.icon === 'Crown' || tag.emoji === '👑' || tag.emoji?.includes('👑')) {
    return <Crown className={iconClass} />;
  }
  if (tag.icon === 'Shield' || tag.emoji === '🛡️') {
    return <Shield className={iconClass} />;
  }
  if (tag.icon === 'Scale' || tag.emoji === '⚖️') {
    return <Scale className={iconClass} />;
  }
  if (tag.icon === 'HeartHandshake' || tag.emoji === '🤝') {
    return <HeartHandshake className={iconClass} />;
  }
  if (tag.icon === 'Users' || tag.emoji === '👥') {
    return <Users className={iconClass} />;
  }
  if (tag.emoji) {
    return <span>{tag.emoji}</span>;
  }
  return null;
};

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userId,
  username,
  initialProfile,
  onSelectTheme,
  onOpenGroup,
}) => {
  const currentAuthUser = useAuthStore((s) => s.user);
  const importCustomTheme = useSettingsStore((s) => s.importCustomTheme);
  const applyPreset = useSettingsStore((s) => s.applyPreset);

  const [activeTab, setActiveTab] = useState<'groups' | 'themes' | 'about'>('groups');
  const [profile, setProfile] = useState<Partial<UserProfile> | null>(initialProfile || null);
  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [targetGroupRole, setTargetGroupRole] = useState<GroupRole | null>(null);
  const [userThemes, setUserThemes] = useState<SharedTheme[]>([]);
  const [userGroups, setUserGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [appliedThemeId, setAppliedThemeId] = useState<string | null>(null);

  // Кастомизация фона профиля (3 опции: градиенты, цвета темы Mizu, изображение по URL)
  const [bannerMode, setBannerMode] = useState<'gradient' | 'theme' | 'image'>('theme');
  const [selectedGradient, setSelectedGradient] = useState<string>(BANNER_GRADIENTS[0].css);
  const [bannerImageUrl, setBannerImageUrl] = useState<string>('');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [showBannerConfig, setShowBannerConfig] = useState<boolean>(false);

  // Клавиша Escape для закрытия
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (showBannerConfig) {
          setShowBannerConfig(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  // Сброс и загрузка данных
  const loadProfileData = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);

    try {
      let resolvedProfile: Partial<UserProfile> | null = initialProfile || null;

      // 1. Поиск профиля в Supabase
      if (!resolvedProfile && (userId || username)) {
        try {
          let query = supabase.from('profiles').select(
            'id, username, display_name, avatar_url, avatar_storage_path, bio, global_role, is_verified, fun_tags, active_group_id, is_public, created_at'
          );

          if (userId) {
            query = query.eq('id', userId);
          } else if (username) {
            query = query.ilike('username', username.replace(/^@+/, ''));
          }

          const { data, error } = await query.maybeSingle();
          if (!error && data) {
            resolvedProfile = data as UserProfile;
          }
        } catch (e) {
          console.warn('[UserProfileModal] Supabase profiles fetch error:', e);
        }
      }

      // 2. Если профиль все еще не найден, проверяем текущего пользователя или синтезируем базовый
      if (!resolvedProfile) {
        if (userId && currentAuthUser?.id === userId) {
          resolvedProfile = {
            id: currentAuthUser.id,
            username: currentAuthUser.username || 'User',
            display_name: currentAuthUser.displayName || currentAuthUser.username,
            avatar_url: currentAuthUser.avatarUrl || null,
            global_role: 'member',
            is_verified: false,
            is_public: true,
          };
        } else if (username) {
          resolvedProfile = {
            id: userId || 'unknown',
            username: username.replace(/^@+/, ''),
            display_name: username.replace(/^@+/, ''),
            avatar_url: null,
            global_role: 'member',
            is_verified: false,
            is_public: true,
          };
        }
      }

      setProfile(resolvedProfile);

      if (resolvedProfile?.id) {
        const targetId = resolvedProfile.id;

        // 3. Загружаем опубликованные темы
        try {
          const themes = await themesCommunityService.fetchUserSharedThemes(targetId);
          setUserThemes(themes);
        } catch {
          setUserThemes([]);
        }

        // 4. Загружаем открытые группы пользователя
        let loadedGroups: Group[] = [];
        try {
          const { data: memberRows } = await supabase
            .from('group_members')
            .select('group_id')
            .eq('user_id', targetId);

          if (memberRows && memberRows.length > 0) {
            const groupIds = memberRows.map((r) => r.group_id);
            const { data: groupsData } = await supabase
              .from('groups')
              .select('*')
              .in('id', groupIds)
              .eq('is_private', false);

            if (groupsData) {
              loadedGroups = groupsData as Group[];
              setUserGroups(loadedGroups);
            }
          } else {
            const allLocal = await groupsService.fetchUserGroups(targetId);
            loadedGroups = allLocal.filter((g) => !g.is_private);
            setUserGroups(loadedGroups);
          }
        } catch {
          setUserGroups([]);
        }

        // 5. Загружаем активную группу (или открытую группу) и определяем роль пользователя
        let targetGrp: Group | null = null;
        let roleFound: GroupRole | null = null;

        if (resolvedProfile.active_group_id) {
          try {
            targetGrp = await groupsService.fetchGroupById(resolvedProfile.active_group_id);
          } catch {
            targetGrp = null;
          }
        }

        if (!targetGrp && loadedGroups.length > 0) {
          targetGrp = loadedGroups[0];
        }

        if (targetGrp) {
          setActiveGroup(targetGrp);
          if (targetGrp.owner_id === targetId) {
            roleFound = 'owner';
          } else {
            try {
              const { data: memberRow } = await supabase
                .from('group_members')
                .select('role')
                .eq('group_id', targetGrp.id)
                .eq('user_id', targetId)
                .maybeSingle();

              if (memberRow?.role) {
                roleFound = memberRow.role as GroupRole;
              } else {
                roleFound = 'member';
              }
            } catch {
              roleFound = 'member';
            }
          }
          setTargetGroupRole(roleFound);
        } else {
          setActiveGroup(null);
          setTargetGroupRole(null);
        }

        // 6. Загружаем сохраненный кастомный фон профиля
        const savedBannerRaw = localStorage.getItem(`mizu_profile_banner_${targetId}`);
        if (savedBannerRaw) {
          try {
            const b = JSON.parse(savedBannerRaw);
            if (b.mode) setBannerMode(b.mode);
            if (b.gradient) setSelectedGradient(b.gradient);
            if (b.imageUrl) {
              setBannerImageUrl(b.imageUrl);
              setImageUrlInput(b.imageUrl);
            }
          } catch {}
        }
      }
    } catch (err) {
      console.warn('[UserProfileModal] Error loading profile:', err);
    } finally {
      setLoading(false);
    }
  }, [isOpen, userId, username, initialProfile, currentAuthUser]);

  useEffect(() => {
    if (isOpen) {
      loadProfileData();
    }
  }, [isOpen, loadProfileData]);

  if (!isOpen) return null;

  // Проверка приватности: если пользователь скрыл профиль (is_public === false)
  // и это не текущий авторизованный пользователь, показываем приватный экран.
  const isSelf = Boolean(currentAuthUser?.id && profile?.id && currentAuthUser.id === profile.id);
  const isPrivateAccount = profile?.is_public === false && !isSelf;

  // Глобальная роль
  const globalRoleKey: GlobalRole = profile?.global_role || 'user';
  const roleConfig = ROLE_CONFIG[globalRoleKey] || ROLE_CONFIG.user;
  const RoleIcon = roleConfig.icon;
  const groupRoleBadge = targetGroupRole ? getGroupRoleBadge(targetGroupRole) : null;

  const handleSaveBanner = (
    mode: 'gradient' | 'theme' | 'image',
    grad = selectedGradient,
    url = imageUrlInput
  ) => {
    setBannerMode(mode);
    if (grad) setSelectedGradient(grad);
    if (url !== undefined) {
      setBannerImageUrl(url);
      setImageUrlInput(url);
    }

    if (profile?.id) {
      localStorage.setItem(
        `mizu_profile_banner_${profile.id}`,
        JSON.stringify({ mode, gradient: grad, imageUrl: url })
      );
      if (currentAuthUser?.id === profile.id) {
        supabase
          .from('profiles')
          .update({
            banner_mode: mode,
            banner_gradient: grad,
            banner_image_url: url,
          } as any)
          .eq('id', profile.id)
          .then(() => {});
      }
    }
    setShowBannerConfig(false);
  };

  const getBannerStyle = (): React.CSSProperties => {
    if (bannerMode === 'image' && bannerImageUrl.trim()) {
      return {
        backgroundImage: `url(${bannerImageUrl.trim()})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    if (bannerMode === 'gradient') {
      return {
        background: selectedGradient,
      };
    }
    return {
      background: 'var(--accent-gradient, linear-gradient(135deg, #7f6df2 0%, #a855f7 100%))',
    };
  };

  // Фан-теги
  const funTags: FunTag[] = Array.isArray(profile?.fun_tags)
    ? (profile!.fun_tags as any[]).map((t, idx) =>
        typeof t === 'string'
          ? { id: `tag-${idx}`, emoji: '✨', text: t, color: 'slate' }
          : {
              id: t.id || `tag-${idx}`,
              emoji: t.emoji || '✨',
              text: t.text || t.label || '',
              color: t.color || 'slate',
            }
      )
    : [];

  const handleApplyTheme = async (theme: SharedTheme) => {
    try {
      if (onSelectTheme) {
        onSelectTheme(theme);
      } else if (theme.theme_data && typeof theme.theme_data === 'object') {
        const themePayload = {
          mizu_theme_version: '1.0',
          name: theme.name,
          colors: theme.theme_data,
        };
        const result = importCustomTheme(JSON.stringify(themePayload));
        if (result.themeId) {
          applyPreset(result.themeId);
        }
      }
      setAppliedThemeId(theme.id);
      setTimeout(() => setAppliedThemeId(null), 2500);
    } catch (e) {
      console.error('[UserProfileModal] Error applying theme:', e);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-bg-elevated border border-border-subtle rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-text-normal relative isolate"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Кнопка закрытия модалки */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-30 p-1.5 rounded-full bg-black/50 hover:bg-black/75 text-white/90 hover:text-white transition backdrop-blur-sm shadow-md"
          title="Закрыть"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Скроллируемое тело: баннер и содержимое вместе, аватар поверх баннера без отсечения */}
        <div className="overflow-y-auto flex-1 custom-scrollbar">
          {/* 1. Верхний декоративный баннер с возможностью кастомизации */}
          <div
            className="h-32 w-full relative flex items-start justify-end p-3 transition-all duration-300"
            style={getBannerStyle()}
          >
            <div className="absolute inset-0 bg-black/15 pointer-events-none" />

            {/* Кнопка настройки фона для владельца профиля */}
            {isSelf && (
              <button
                type="button"
                onClick={() => setShowBannerConfig(!showBannerConfig)}
                className="relative z-10 px-2.5 py-1 rounded-lg bg-black/50 hover:bg-black/75 text-white text-xs font-medium backdrop-blur-sm transition flex items-center gap-1.5 shadow-sm mr-8 cursor-pointer"
                title="Настроить фон профиля"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Настроить фон</span>
              </button>
            )}
          </div>

          {/* 2. Основное тело модалки */}
          <div className="px-6 pb-6 pt-0 space-y-5">
            {loading ? (
              <div className="py-16 text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" />
                <p className="text-xs text-text-muted">Загрузка профиля...</p>
              </div>
            ) : isPrivateAccount ? (
              /* Экран приватного профиля */
              <div className="py-12 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-zinc-800/80 mx-auto flex items-center justify-center text-zinc-500 border border-zinc-700/50">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-base font-semibold text-text-normal">
                  Пользователь скрыл данные своего профиля
                </h3>
                <p className="text-xs text-text-muted max-w-sm mx-auto leading-relaxed">
                  Этот профиль настроен как приватный. Опубликованные темы, открытые группы и детальная
                  информация скрыты настройками конфиденциальности.
                </p>
              </div>
            ) : (
              <>
                {/* Шапка профиля */}
                <div className="flex items-start gap-4">
                  {/* Аватар: выступает поверх баннера на -mt-14 sm:-mt-16 с кольцом ring-4 ring-bg-elevated */}
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center font-bold text-3xl sm:text-4xl bg-bg-secondary shadow-2xl ring-4 ring-bg-elevated relative shrink-0 select-none -mt-14 sm:-mt-16 z-10">
                    {profile?.avatar_url && !profile.avatar_url.startsWith('🌸') && (profile.avatar_url.startsWith('http') || profile.avatar_url.startsWith('/') || profile.avatar_url.startsWith('data:') || profile.avatar_url.includes('.')) ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.username || 'User avatar'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : profile?.avatar_url ? (
                      <span className="text-4xl sm:text-5xl select-none leading-none flex items-center justify-center">
                        {profile.avatar_url}
                      </span>
                    ) : (
                      <span className="text-3xl sm:text-4xl text-accent select-none uppercase font-bold">
                        {profile?.username?.charAt(0)?.toUpperCase() || '👤'}
                      </span>
                    )}
                  </div>

                  {/* Информация о пользователе: строго под баннером на чистом фоне карточки */}
                  <div className="flex-1 min-w-0 pt-2 space-y-1">
                    {/* Строка 1: Никнейм и плашка ТЕГА СПРАВА от никнейма */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-lg sm:text-xl font-bold text-text-normal leading-tight">
                        {profile?.display_name || profile?.username || 'Без имени'}
                      </span>

                      {/* Тег группы автоматически справа от ника (без квадратных скобок) */}
                      {activeGroup?.tag && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono font-normal text-xs backdrop-blur-xs select-none shrink-0"
                          style={{
                            background: activeGroup.tag_bg || 'rgba(127, 109, 242, 0.15)',
                            border: `2.5px solid ${extractBorderColor(activeGroup.tag_bg)}`,
                            color: '#ffffff',
                          }}
                          title={`Тег группы: ${activeGroup.name}`}
                        >
                          {activeGroup.icon ? (
                            <span className="text-xs">{activeGroup.icon}</span>
                          ) : (
                            <Users className="w-3 h-3" />
                          )}
                          <span>{activeGroup.tag.replace(/^\[+|\]+$/g, '')}</span>
                        </span>
                      )}

                      {profile?.is_verified && (
                        <span title="Верифицированный профиль" className="inline-flex items-center">
                          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                        </span>
                      )}
                    </div>

                    {/* Строка 2: @nickname В Mizu с <ВРЕМЯ> */}
                    <div className="text-xs text-text-muted flex items-center gap-1.5 flex-wrap">
                      <span>@{profile?.username?.replace(/^@+/, '')}</span>
                      <span>•</span>
                      <span>В Mizu с {formatJoinDate(profile?.created_at).replace(/\s*г\.?$/, '')}</span>
                    </div>

                    {/* Строка 3: Ряд бейджей: Роль проекта Mizu (если есть), Роль публичной группы (если состоит), Вайб-теги */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {/* 1. Mizu Project Role */}
                      {globalRoleKey !== 'user' && globalRoleKey !== 'member' && (
                        <div
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-xs select-none ${roleConfig.className}`}
                        >
                          <RoleIcon className="w-3 h-3" />
                          <span>{roleConfig.label}</span>
                        </div>
                      )}

                      {/* 2. Public Group Role (скрываем дубликат, если он идентичен глобальной роли проекта) */}
                      {groupRoleBadge && (
                        globalRoleKey === 'user' ||
                        globalRoleKey === 'member' ||
                        groupRoleBadge.label.toLowerCase() !== roleConfig.label.toLowerCase()
                      ) && (
                        <div
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-xs select-none"
                          style={{
                            color: groupRoleBadge.color,
                            backgroundColor: groupRoleBadge.bg,
                            borderColor: `${groupRoleBadge.color}40`,
                          }}
                          title={`Роль в группе: ${activeGroup?.name || ''}`}
                        >
                          {targetGroupRole === 'owner' || groupRoleBadge.label === 'Mizu' ? (
                            <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className="w-3.5 h-3.5 object-contain" />
                          ) : (
                            <Crown className="w-3 h-3" />
                          )}
                          <span>{groupRoleBadge.label}</span>
                        </div>
                      )}

                      {/* 3. Vibe Tags (все назначенные статус-теги отображаются в единой строке) */}
                      {funTags.map((tag) => (
                        <div
                          key={tag.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border shadow-xs select-none ${getFlairColorClass(
                            tag.color
                          )}`}
                          title={`Вайб-тег: ${tag.text}`}
                        >
                          {renderTagIcon(tag, 'w-3 h-3')}
                          <span>{tag.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bio (О себе) */}
                {profile?.bio ? (
                  <div className="p-3.5 rounded-xl bg-bg-primary/80 border border-border-subtle text-xs text-text-normal leading-relaxed italic">
                    "{profile.bio}"
                  </div>
                ) : null}

                {/* Навигационные вкладки: порядок изменен: 1) Группы, 2) Темы, 3) Инфо */}
                <div className="flex items-center gap-1 p-1 bg-bg-primary rounded-xl border border-border-subtle text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('groups')}
                    className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                      activeTab === 'groups'
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-text-muted hover:text-text-normal'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Группы ({userGroups.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('themes')}
                    className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                      activeTab === 'themes'
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-text-muted hover:text-text-normal'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Темы автора ({userThemes.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('about')}
                    className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                      activeTab === 'about'
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-text-muted hover:text-text-normal'
                    }`}
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Инфо</span>
                  </button>
                </div>

                {/* Содержимое вкладок: Группы первыми, затем Темы, затем Инфо */}
                <div className="min-h-[160px]">
                  {/* 1. Вкладка: Публичные группы */}
                  {activeTab === 'groups' && (
                    <div className="space-y-3">
                      {userGroups.length === 0 ? (
                        <div className="py-8 text-center space-y-2">
                          <Users className="w-8 h-8 mx-auto text-text-muted/60" />
                          <p className="text-xs text-text-muted">
                            Пользователь не состоит в открытых публичных группах
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {userGroups.map((grp) => (
                            <div
                              key={grp.id}
                              className="p-3 rounded-xl bg-bg-primary border border-border-subtle hover:border-border-normal transition flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-base shrink-0">
                                  {grp.icon || '👥'}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-text-normal truncate">
                                      {grp.name}
                                    </span>
                                    {grp.tag && (
                                      <span
                                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium shadow-xs"
                                        style={{
                                          background: grp.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                                          border: `2.5px solid ${extractBorderColor(grp.tag_bg)}`,
                                          color: 'var(--text-normal)',
                                        }}
                                      >
                                        {grp.tag.replace(/[\[\]]/g, '')}
                                      </span>
                                    )}
                                  </div>
                                  {grp.description && (
                                    <p className="text-[11px] text-text-muted truncate">
                                      {grp.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {onOpenGroup && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenGroup(grp.id);
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-bg-elevated hover:bg-bg-hover text-text-normal border border-border-subtle transition flex items-center gap-1 shrink-0"
                                >
                                  <span>Подробнее</span>
                                  <ExternalLink className="w-3 h-3 text-text-muted" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. Вкладка: Темы автора */}
                  {activeTab === 'themes' && (
                    <div className="space-y-3">
                      {userThemes.length === 0 ? (
                        <div className="py-8 text-center space-y-2">
                          <Palette className="w-8 h-8 mx-auto text-text-muted/60" />
                          <p className="text-xs text-text-muted">
                            У пользователя пока нет опубликованных тем оформления
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {userThemes.map((thm) => {
                            const isApplied = appliedThemeId === thm.id;
                            const bgPrev = (thm.theme_data as any)?.bgPrimary || '#18181b';
                            const accPrev = (thm.theme_data as any)?.accent || '#7f6df2';

                            return (
                              <div
                                key={thm.id}
                                className="p-3 rounded-xl bg-bg-primary border border-border-subtle hover:border-accent/40 transition flex flex-col justify-between gap-3 shadow-xs"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="font-semibold text-xs text-text-normal truncate">
                                      {thm.name}
                                    </span>
                                    {/* Мини превью цветов */}
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span
                                        className="w-3 h-3 rounded-full border border-white/20 shadow-xs"
                                        style={{ backgroundColor: bgPrev }}
                                      />
                                      <span
                                        className="w-3 h-3 rounded-full border border-white/20 shadow-xs"
                                        style={{ backgroundColor: accPrev }}
                                      />
                                    </div>
                                  </div>
                                  {thm.description && (
                                    <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                                      {thm.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-border-subtle/50 text-[11px] text-text-muted">
                                  <span className="flex items-center gap-1">
                                    <Download className="w-3 h-3" />
                                    <span>{thm.downloads || 0}</span>
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => handleApplyTheme(thm)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                                      isApplied
                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                        : 'bg-accent/15 hover:bg-accent/25 text-accent border border-accent/25'
                                    }`}
                                  >
                                    {isApplied ? (
                                      <>
                                        <Check className="w-3 h-3" />
                                        <span>Применено</span>
                                      </>
                                    ) : (
                                      <span>Установить</span>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. Вкладка: Инфо (О себе) */}
                  {activeTab === 'about' && (
                    <div className="space-y-3 text-xs text-text-normal">
                      <div className="p-3 rounded-xl bg-bg-primary border border-border-subtle space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted">Статус в экосистеме</span>
                          <div className="flex items-center gap-1.5 font-semibold">
                            <RoleIcon className="w-3.5 h-3.5 text-accent" />
                            <span>{roleConfig.label}</span>
                          </div>
                        </div>
                        <p className="text-[11px] text-text-muted leading-relaxed">
                          {roleConfig.description}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-bg-primary border border-border-subtle space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted">Верификация аккаунта</span>
                          <span
                            className={`font-medium ${
                              profile?.is_verified ? 'text-sky-400' : 'text-zinc-500'
                            }`}
                          >
                            {profile?.is_verified ? 'Подтвержден' : 'Стандартный аккаунт'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted">Открытых групп</span>
                          <span className="font-semibold">{userGroups.length}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted">Публичных тем</span>
                          <span className="font-semibold">{userThemes.length}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-text-muted">Регистрация в экосистеме</span>
                          <span className="font-semibold">{formatJoinDate(profile?.created_at)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-zinc-900/40 border border-border-subtle text-[11px] text-text-muted">
                        <Globe className="w-3.5 h-3.5 shrink-0 text-accent" />
                        <span>
                          Публичный профиль участника сообщества Mizu. Контактные и личные данные защищены.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Модальное окно кастомизации фона (вынесено отдельно, не ломает верстку) */}
      {showBannerConfig && isSelf && (
        <div
          className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowBannerConfig(false)}
        >
          <div
            className="w-full max-w-md bg-bg-elevated border border-border-subtle rounded-2xl shadow-2xl p-5 space-y-4 text-text-normal relative z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <span className="font-semibold text-sm text-text-normal flex items-center gap-2">
                <Palette className="w-4 h-4 text-accent" />
                Кастомизация фона профиля
              </span>
              <button
                type="button"
                onClick={() => setShowBannerConfig(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 варианта переключателя: a) Градиент, b) Цвета темы Mizu, c) Картинка URL */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-bg-secondary text-xs">
              <button
                type="button"
                onClick={() => setBannerMode('gradient')}
                className={`py-1.5 rounded-lg font-medium transition ${
                  bannerMode === 'gradient'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Градиент
              </button>
              <button
                type="button"
                onClick={() => setBannerMode('theme')}
                className={`py-1.5 rounded-lg font-medium transition ${
                  bannerMode === 'theme'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Тема Mizu
              </button>
              <button
                type="button"
                onClick={() => setBannerMode('image')}
                className={`py-1.5 rounded-lg font-medium transition ${
                  bannerMode === 'image'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Картинка URL
              </button>
            </div>

            {/* Опция a: Выбор градиента */}
            {bannerMode === 'gradient' && (
              <div className="space-y-2">
                <div className="text-[11px] text-text-muted">Выберите градиент:</div>
                <div className="grid grid-cols-3 gap-2">
                  {BANNER_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSaveBanner('gradient', g.css)}
                      className={`h-12 rounded-xl relative overflow-hidden border transition flex items-end p-1.5 text-left ${
                        selectedGradient === g.css ? 'ring-2 ring-accent border-white' : 'border-border-subtle'
                      }`}
                      style={{ background: g.css }}
                    >
                      <span className="text-[10px] font-bold text-white drop-shadow-md truncate">
                        {g.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Опция b: Использовать цвета текущей темы в Mizu */}
            {bannerMode === 'theme' && (
              <div className="p-3.5 rounded-xl bg-bg-secondary border border-border-subtle space-y-2.5">
                <div className="text-xs font-medium text-text-normal">
                  Использовать цвета текущей темы в Mizu
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Фон автоматически подстраивается под акцентные цвета и градиенты текущей темы приложения Mizu.
                </p>
                <div
                  className="h-10 rounded-lg border border-border-subtle shadow-inner"
                  style={{ background: 'var(--accent-gradient, linear-gradient(135deg, #7f6df2 0%, #a855f7 100%))' }}
                />
                <button
                  type="button"
                  onClick={() => handleSaveBanner('theme')}
                  className="w-full py-2 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow-sm"
                >
                  Применить цвета темы
                </button>
              </div>
            )}

            {/* Опция c: Изображение по URL с указанием рекомендуемых размеров */}
            {bannerMode === 'image' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-normal flex items-center justify-between">
                    <span>Ссылка на изображение:</span>
                    <span className="text-[10px] text-accent font-medium">
                      Мин. 1200×320 px
                    </span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/banner.jpg"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-bg-secondary/60 border border-border-subtle text-[11px] text-text-muted">
                  Рекомендуемые пропорции баннера — 1200×320 пикселей (JPG, PNG, WebP).
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowBannerConfig(false)}
                    className="px-3 py-1.5 rounded-lg border border-border-subtle text-text-muted hover:text-text-normal text-xs transition"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    disabled={!imageUrlInput.trim()}
                    onClick={() => handleSaveBanner('image', selectedGradient, imageUrlInput.trim())}
                    className="px-4 py-1.5 rounded-lg bg-accent text-white font-medium text-xs hover:bg-accent-hover transition disabled:opacity-50"
                  >
                    Сохранить
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
