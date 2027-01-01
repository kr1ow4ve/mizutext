import { publicUrl } from '../../lib/publicUrl';
import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  User,
  LogOut,
  Cloud,
  Edit2,
  Check,
  Loader2,
  Upload,
  Key,
  Copy,
  Eye,
  EyeOff,
  Sparkles,
  Shield,
  Tag,
  Plus,
  CheckCircle2,
  Crown,
  Lock,
  Scale,
  HeartHandshake,
  Users,
  AlertTriangle,
  CheckSquare,
  Flame,
  Footprints,
  ExternalLink,
} from 'lucide-react';
import { useAuthStore, cleanSessionKey } from '../../store/useAuthStore';
import { useGroupStore } from '../../store/useGroupStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useTrackerStore } from '../../store/useTrackerStore';
import { groupsService } from '../../services/groupsService';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  cropAndResizeImage,
  uploadUserAvatar,
  getAvatarFromIndexedDB,
} from '../../lib/avatarUpload';
import { AvatarWithFrame } from '../common/AvatarWithFrame';
import { extractBorderColor, TAG_GRADIENT_PRESETS } from '../community/GroupSettingsModal';
import type {
  FunTag,
  GlobalRole,
  UserProfile,
  Group,
} from '../../types/community';
import { FUN_TAG_PRESETS } from '../../types/community';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAuth?: () => void;
  onOpenTracker?: () => void;
}

const PRESET_AVATARS = ['🌸', '🌊', '⚡', '🍃', '🌌', '🦊', '🐱', '🌙', '🎨', '🎋', '✨', '🍀'];

const CUSTOM_TAG_COLORS = [
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#3b82f6', // blue
  '#64748b', // slate
];

const QUICK_EMOJIS = ['✨', '🔥', '💻', '🚀', '☕', '⚡', '🎮', '💡', '🌱', '🦾'];

export const renderTagIcon = (tag: FunTag, iconClass = 'w-3 h-3 shrink-0') => {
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

export const getRoleIconComponent = (role: string, iconClass = 'w-3.5 h-3.5 shrink-0') => {
  switch (role) {
    case 'owner':
      return <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className={`${iconClass} object-contain`} />;
    case 'admin':
      return <Shield className={iconClass} />;
    case 'moderator':
      return <Scale className={iconClass} />;
    case 'helper':
      return <HeartHandshake className={iconClass} />;
    default:
      return <Users className={iconClass} />;
  }
};

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onOpenAuth,
  onOpenTracker,
}) => {
  const { user, signOut, updateUsername, updateAvatar, getSessionKey } = useAuthStore();
  const { setActiveGroupId, activeGroupId: storeActiveGroupId } = useGroupStore();
  const { tasks } = useTaskStore();
  const { habits, getHabitStreak, stepLogs } = useTrackerStore();

  const activeTaskCount = tasks.filter((t) => !t.is_completed).length;
  const maxHabitStreak = habits.reduce((max, h) => Math.max(max, getHabitStreak(h.id)), 0);
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const todayStepsLog = stepLogs.find((l) => l.date === todayDateStr);
  const todaySteps = todayStepsLog?.steps || 0;

  // 1. Никнейм
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  // 2. Аватар & Загрузка
  const [avatarTab, setAvatarTab] = useState<'upload' | 'preset' | 'url'>('upload');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 3. Профиль пользователя (расширенные данные)
  const [userProfile, setUserProfile] = useState<Partial<UserProfile> | null>(null);
  const [globalRole, setGlobalRole] = useState<GlobalRole>('user');
  const [isVerified, setIsVerified] = useState(false);

  // 4. Теги группы & группы & роли пользователя в группах
  const [userGroups, setUserGroups] = useState<Group[]>([]);
  const [groupRolesMap, setGroupRolesMap] = useState<Record<string, string>>({});
  const [activeGroupId, setActiveGroupIdState] = useState<string | null>(null);
  const [clanTagLoading, setClanTagLoading] = useState(false);

  // 5. Статус-теги (Fun Flair Tags)
  const [funTags, setFunTags] = useState<FunTag[]>([]);
  const [funTagsLoading, setFunTagsLoading] = useState(false);
  const [showCustomTagForm, setShowCustomTagForm] = useState(false);
  const [customTagEmoji, setCustomTagEmoji] = useState('✨');
  const [customTagText, setCustomTagText] = useState('');
  const [customTagColor, setCustomTagColor] = useState('#06b6d4');
  const [customTagError, setCustomTagError] = useState<string | null>(null);

  // 6. Ключ сессии и UID
  const [sessionKeyStr, setSessionKeyStr] = useState<string>('');
  const [revealedKey, setRevealedKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [revealedUid, setRevealedUid] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // 7. Навигация по табам модалки (рамки удалены вовсе)
  const [activeTab, setActiveTab] = useState<'overview' | 'clan' | 'tags' | 'session'>('overview');

  // Хелпер: извлечение чистого токена
  const extractCleanToken = (raw: string): string => {
    return cleanSessionKey(raw);
  };

  // Инициализация при открытии
  useEffect(() => {
    if (!isOpen || !user?.id) return;

    setUsernameInput(user.username.replace(/^@+/, ''));

    // 1. Проверяем локальный оффлайн аватар из IndexedDB если у пользователя нет avatarUrl
    if (!user.avatarUrl) {
      getAvatarFromIndexedDB(user.id).then((cached) => {
        if (cached) {
          updateAvatar(cached).catch(() => {});
        }
      });
    }

    // 2. Загружаем профиль из Supabase и локального кэша
    const cachedProfileRaw = localStorage.getItem(`mizu_profile_${user.id}`);
    if (cachedProfileRaw) {
      try {
        const cached = JSON.parse(cachedProfileRaw);
        setUserProfile(cached);
        if (cached.fun_tags) setFunTags(cached.fun_tags);
        if (cached.active_group_id !== undefined) setActiveGroupIdState(cached.active_group_id);
        if (cached.global_role) setGlobalRole(cached.global_role);
        if (cached.is_verified !== undefined) setIsVerified(cached.is_verified);
      } catch {
        // ignore
      }
    }

    // Загрузка групп пользователя и определение ролей
    groupsService.fetchUserGroups(user.id).then((groups) => {
      setUserGroups(groups);
      const roles: Record<string, string> = {};
      groups.forEach((g) => {
        if (g.owner_id === user.id) {
          roles[g.id] = 'owner';
        }
      });
      try {
        const localMembersRaw = localStorage.getItem('mizu_group_members');
        if (localMembersRaw) {
          const members = JSON.parse(localMembersRaw);
          members.forEach((m: any) => {
            if (m.user_id === user.id) {
              roles[m.group_id] = m.role;
            }
          });
        }
      } catch {}

      if (isSupabaseConfigured) {
        supabase
          .from('group_members')
          .select('group_id, role')
          .eq('user_id', user.id)
          .then(({ data }) => {
            if (data) {
              data.forEach((r) => {
                roles[r.group_id] = r.role;
              });
              setGroupRolesMap({ ...roles });
            }
          });
      }
      setGroupRolesMap(roles);
    });

    // Загрузка удаленного профиля
    if (isSupabaseConfigured) {
      supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!error && data) {
            setUserProfile(data);
            if (data.fun_tags) setFunTags(data.fun_tags);
            if (data.active_group_id !== undefined) {
              setActiveGroupIdState(data.active_group_id);
              if (data.active_group_id) {
                setActiveGroupId(data.active_group_id);
              }
            }
            if (data.global_role) setGlobalRole(data.global_role);
            if (data.is_verified !== undefined) setIsVerified(Boolean(data.is_verified));
            localStorage.setItem(`mizu_profile_${user.id}`, JSON.stringify(data));
          }
        });
    }

    // Загрузка ключа сессии
    getSessionKey().then((rawKey) => {
      setSessionKeyStr(extractCleanToken(rawKey));
    });
  }, [isOpen, user?.id, user?.username, user?.avatarUrl, getSessionKey, setActiveGroupId, updateAvatar]);

  // Закрытие по Escape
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

  if (!isOpen) return null;

  // Активная группа и тег
  const currentActiveGroupId = activeGroupId ?? storeActiveGroupId ?? null;
  const activeGroup = userGroups.find((g) => g.id === currentActiveGroupId) || null;
  const currentClanTag = activeGroup?.tag || null;

  // --- ХЕНДЛЕРЫ ---

  // Сохранение никнейма
  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError(null);
    const clean = usernameInput.trim().replace(/^@+/, '');
    if (!clean || clean.length < 3) {
      setUsernameError('Никнейм должен содержать минимум 3 символа');
      return;
    }

    setUsernameLoading(true);
    try {
      await updateUsername(clean);
      setIsEditingUsername(false);
    } catch (err: unknown) {
      setUsernameError(err instanceof Error ? err.message : 'Не удалось сохранить никнейм');
    } finally {
      setUsernameLoading(false);
    }
  };

  // Обработка загруженного файла (Drag&Drop или File Picker)
  const handleProcessFile = async (file: File) => {
    if (!user?.id) return;
    setAvatarError(null);
    setAvatarSuccess(null);
    setAvatarLoading(true);

    try {
      // 1. Клиентский кроп и сжатие в 256x256 WebP (< 40 КБ)
      const { blob, dataUrl } = await cropAndResizeImage(file, 256, 40 * 1024);

      // 2. Загрузка в Supabase Storage bucket 'avatars' (с fallback в IndexedDB)
      const uploadResult = await uploadUserAvatar(user.id, blob, dataUrl);

      // 3. Обновляем локальный стейт и профиль
      await updateAvatar(uploadResult.avatarUrl);

      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({
            avatar_url: uploadResult.avatarUrl,
            avatar_storage_path: uploadResult.storagePath,
          })
          .eq('id', user.id);
      }

      setAvatarSuccess(
        uploadResult.isOffline
          ? 'Аватар сохранен локально (оффлайн режим)'
          : 'Аватар успешно оптимизирован (256x256 WebP) и загружен в облако!'
      );
      setTimeout(() => setAvatarSuccess(null), 4000);
      setShowAvatarPicker(false);
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Ошибка при обработке изображения');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  // Пресет эмодзи
  const handleSelectPresetAvatar = async (emoji: string) => {
    setAvatarError(null);
    setAvatarLoading(true);
    try {
      await updateAvatar(emoji);
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('profiles').update({ avatar_url: emoji }).eq('id', user.id);
      }
      setShowAvatarPicker(false);
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Не удалось обновить аватар');
    } finally {
      setAvatarLoading(false);
    }
  };

  // URL аватара
  const handleSaveCustomAvatarUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAvatarUrl.trim()) return;
    setAvatarError(null);
    setAvatarLoading(true);
    try {
      const cleanUrl = customAvatarUrl.trim();
      await updateAvatar(cleanUrl);
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('profiles').update({ avatar_url: cleanUrl }).eq('id', user.id);
      }
      setCustomAvatarUrl('');
      setShowAvatarPicker(false);
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Не удалось обновить аватар');
    } finally {
      setAvatarLoading(false);
    }
  };

  // Выбор кланового тега
  const handleSelectClanTag = async (groupId: string | null) => {
    if (!user?.id) return;
    setClanTagLoading(true);
    try {
      setActiveGroupIdState(groupId);
      setActiveGroupId(groupId);

      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({ active_group_id: groupId })
          .eq('id', user.id);
      }

      // Обновляем локальный профиль
      const updatedProfile = { ...(userProfile || {}), active_group_id: groupId };
      setUserProfile(updatedProfile);
      localStorage.setItem(`mizu_profile_${user.id}`, JSON.stringify(updatedProfile));
      localStorage.setItem('mizu_active_group_id', groupId || '');
    } catch (err) {
      console.warn('[AccountModal] Failed to update active_group_id:', err);
    } finally {
      setClanTagLoading(false);
    }
  };

  // Управление статус-тегогами (Fun flair tags)
  const saveFunTags = async (newTags: FunTag[]) => {
    if (!user?.id) return;
    setFunTags(newTags);
    setFunTagsLoading(true);
    try {
      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({ fun_tags: newTags })
          .eq('id', user.id);
      }

      const updatedProfile = { ...(userProfile || {}), fun_tags: newTags };
      setUserProfile(updatedProfile);
      localStorage.setItem(`mizu_profile_${user.id}`, JSON.stringify(updatedProfile));
    } catch (err) {
      console.warn('[AccountModal] Failed to save fun_tags:', err);
    } finally {
      setFunTagsLoading(false);
    }
  };

  const isPrivileged =
    globalRole === 'mizu' ||
    globalRole === 'developer' ||
    globalRole === 'project_manager' ||
    globalRole === 'tester' ||
    globalRole === 'community_manager' ||
    globalRole === 'partner' ||
    globalRole === 'beta_tester' ||
    (globalRole as string) === 'core_team' ||
    (globalRole as string) === 'admin' ||
    (globalRole as string) === 'moderator' ||
    Boolean(user?.email && user.email.toLowerCase().includes('admin'));

  const maxTags = isPrivileged ? 5 : 1;

  // Если у пользователя есть роль в публичной группе выше чем 'member' (admin, owner, moderator, helper)
  const elevatedPublicGroups = userGroups.filter((g) => {
    if (g.is_private) return false;
    const r = groupRolesMap[g.id] || (g.owner_id === user?.id ? 'owner' : 'member');
    return r === 'owner' || r === 'admin' || r === 'moderator' || r === 'helper';
  });

  const getRoleTitle = (r: string) => {
    switch (r) {
      case 'owner': return 'Mizu';
      case 'admin': return 'Администратор';
      case 'moderator': return 'Модератор';
      case 'helper': return 'Хелпер';
      default: return 'Участник';
    }
  };

  const getRoleEmoji = (r: string) => {
    switch (r) {
      case 'owner': return '🌊';
      case 'admin': return '🛡️';
      case 'moderator': return '⚖️';
      case 'helper': return '🤝';
      default: return '👥';
    }
  };

  const getRoleColor = (r: string) => {
    switch (r) {
      case 'owner': return '#06b6d4';
      case 'admin': return '#3b82f6';
      case 'moderator': return '#8b5cf6';
      case 'helper': return '#10b981';
      default: return '#10b981';
    }
  };

  const handleToggleGroupRoleTag = (group: Group, role: string) => {
    const roleTagId = `role_group_${group.id}`;
    const exists = funTags.some((t) => t.id === roleTagId);
    if (exists) {
      saveFunTags(funTags.filter((t) => t.id !== roleTagId));
    } else {
      const roleTag: FunTag = {
        id: roleTagId,
        emoji: getRoleEmoji(role),
        icon: role === 'owner' ? 'Mizu' : role === 'admin' ? 'Shield' : role === 'moderator' ? 'Scale' : role === 'helper' ? 'HeartHandshake' : 'Users',
        text: `${getRoleTitle(role)} · ${group.name}`,
        color: getRoleColor(role),
      };
      if (!isPrivileged && funTags.length >= 1) {
        saveFunTags([roleTag]);
        return;
      }
      if (funTags.length >= maxTags) {
        setCustomTagError(`Максимум ${maxTags} статус-тегов`);
        setTimeout(() => setCustomTagError(null), 3000);
        return;
      }
      saveFunTags([...funTags, roleTag]);
    }
  };

  const handleTogglePresetTag = (preset: FunTag) => {
    const exists = funTags.some((t) => t.id === preset.id || t.text.toLowerCase() === preset.text.toLowerCase());
    if (exists) {
      // Удаляем
      const filtered = funTags.filter(
        (t) => t.id !== preset.id && t.text.toLowerCase() !== preset.text.toLowerCase()
      );
      saveFunTags(filtered);
    } else {
      if (!isPrivileged && funTags.length >= 1) {
        // Обычным пользователям доступен 1 готовый вайб-тег: заменяем на выбранный
        saveFunTags([preset]);
        return;
      }
      if (funTags.length >= maxTags) {
        setCustomTagError(`Максимум ${maxTags} статус-тегов`);
        setTimeout(() => setCustomTagError(null), 3000);
        return;
      }
      saveFunTags([...funTags, preset]);
    }
  };

  const handleRemoveTag = (tagId: string) => {
    const filtered = funTags.filter((t) => t.id !== tagId);
    saveFunTags(filtered);
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomTagError(null);
    if (!isPrivileged) {
      setCustomTagError('Создание собственных статус-тегов доступно только администрации (root/admin)');
      return;
    }
    const cleanText = customTagText.trim();
    if (!cleanText) {
      setCustomTagError('Введите текст тега');
      return;
    }
    if (cleanText.length > 24) {
      setCustomTagError('Длина тега не более 24 символов');
      return;
    }
    if (funTags.length >= maxTags) {
      setCustomTagError(`Максимум ${maxTags} статус-тегов`);
      return;
    }

    const newTag: FunTag = {
      id: `custom_${Date.now()}`,
      emoji: customTagEmoji.trim() || '✨',
      text: cleanText,
      color: customTagColor,
    };

    saveFunTags([...funTags, newTag]);
    setCustomTagText('');
    setShowCustomTagForm(false);
  };

  // Копирование сессионного ключа
  const handleCopySessionKey = async () => {
    let key = sessionKeyStr;
    if (!key) {
      const raw = await getSessionKey();
      key = extractCleanToken(raw);
      setSessionKeyStr(key);
    }
    if (key) {
      navigator.clipboard.writeText(key);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2500);
    }
  };

  // Ролевой бейдж
  const renderRoleBadge = () => {
    switch (globalRole) {
      case 'mizu':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.25)]">
            <Crown className="w-3 h-3 text-amber-400" />
            System Architect
          </span>
        );
      case 'developer':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            Разработчик
          </span>
        );
      case 'project_manager':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
            <Shield className="w-3 h-3 text-blue-400" />
            Project Manager
          </span>
        );
      case 'tester':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Тестировщик
          </span>
        );
      case 'community_manager':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            Community Manager
          </span>
        );
      case 'partner':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            Партнёр
          </span>
        );
      case 'beta_tester':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30">
            Бета-тестер
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-bg-secondary border border-border-subtle shadow-2xl flex flex-col dropdown-anim overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модалки */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle shrink-0 bg-bg-primary/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-normal flex items-center gap-2">
                <span>Профиль & Аккаунт</span>
                {renderRoleBadge()}
              </h3>
              <p className="text-[11px] text-text-muted">
                {user ? 'Персонализация аватара, клан-тег, рамки и статус-теги' : 'Гостевой режим'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Тело модалки */}
        {user ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs custom-scrollbar">
            {/* HERO КАРТОЧКА ПРОФИЛЯ */}
            <div
              className={`relative p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-bg-primary via-bg-primary to-bg-elevated border border-border-subtle transition-all duration-300 ${
                isDraggingOver ? 'ring-2 ring-accent border-accent/50 bg-accent/5' : ''
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {isDraggingOver && (
                <div className="absolute inset-0 z-20 rounded-2xl bg-accent/20 backdrop-blur-sm flex items-center justify-center border-2 border-dashed border-accent pointer-events-none">
                  <div className="flex items-center gap-2 text-accent font-semibold text-sm">
                    <Upload className="w-5 h-5 animate-bounce" />
                    <span>Отпустите изображение для быстрой загрузки</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                {/* Аватар без рамок и с чистым тегом группы */}
                <div className="relative group shrink-0">
                  <AvatarWithFrame
                    src={user.avatarUrl}
                    username={user.username}
                    clanTag={currentClanTag}
                    size="2xl"
                    showTagBadge={false}
                    className="shadow-lg transition-transform group-hover:scale-105"
                  />

                  {/* Оверлей быстрой смены аватара */}
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                    className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-bg-elevated hover:bg-accent hover:text-white border border-border-subtle text-accent transition-all shadow-md group-hover:scale-110"
                    title="Сменить аватар или загрузить фото"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Информация о пользователе */}
                <div className="min-w-0 flex-1 text-center sm:text-left space-y-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {!isEditingUsername ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-bold text-text-normal tracking-tight">
                          {user.username.replace(/^@+/, '')}
                        </span>
                        {currentClanTag && (
                          <span
                            className="font-mono font-normal text-xs px-2 py-0.5 rounded-md uppercase tracking-wider backdrop-blur-xs select-none"
                            style={{
                              background: activeGroup?.tag_bg || 'rgba(127, 109, 242, 0.15)',
                              border: `2.5px solid ${extractBorderColor(activeGroup?.tag_bg)}`,
                              color: '#ffffff',
                            }}
                          >
                            {currentClanTag.replace(/[\[\]]/g, '')}
                          </span>
                        )}
                        {isVerified && (
                          <span title="Верифицированный профиль" className="inline-flex items-center">
                            <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsEditingUsername(true)}
                          className="p-1 rounded-md text-text-muted hover:text-accent hover:bg-bg-hover transition"
                          title="Изменить никнейм"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleSaveUsername} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value.replace(/^@+/, ''))}
                          className="px-2.5 py-1 text-xs rounded-lg bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                          placeholder="Новый никнейм"
                        />
                        <button
                          type="submit"
                          disabled={usernameLoading || !usernameInput.trim()}
                          className="p-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover transition disabled:opacity-50"
                        >
                          {usernameLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingUsername(false);
                            setUsernameInput(user.username.replace(/^@+/, ''));
                          }}
                          className="p-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover text-text-muted transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    )}
                  </div>

                  {usernameError && (
                    <div className="text-[11px] text-red-400">{usernameError}</div>
                  )}

                  <div className="text-xs text-text-muted font-mono truncate">
                    {user.email}
                  </div>

                  {/* Активные статус-теги под никнеймом */}
                  {funTags.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                      {funTags.map((tag) => (
                        <span
                          key={tag.id}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium border shadow-xs"
                          style={{
                            borderColor: tag.color ? `${tag.color}66` : 'var(--border-subtle)',
                            backgroundColor: tag.color ? `${tag.color}15` : 'var(--bg-elevated)',
                            color: tag.color || 'var(--text-normal)',
                          }}
                        >
                          {renderTagIcon(tag, 'w-3 h-3')}
                          <span>{tag.text}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {avatarSuccess && (
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{avatarSuccess}</span>
                </div>
              )}

              {avatarError && (
                <div className="mt-3 p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-[11px] flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  <span>{avatarError}</span>
                </div>
              )}
            </div>

            {/* ВСПЛЫВАЮЩАЯ ПАНЕЛЬ СМЕНЫ АВАТАРА */}
            {showAvatarPicker && (
              <div className="p-4 rounded-2xl bg-bg-primary border border-border-subtle space-y-3.5 dropdown-anim">
                <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAvatarTab('upload')}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                        avatarTab === 'upload'
                          ? 'bg-accent text-white shadow-xs'
                          : 'text-text-muted hover:text-text-normal bg-bg-secondary'
                      }`}
                    >
                      Файл (WebP 256x256)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarTab('preset')}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                        avatarTab === 'preset'
                          ? 'bg-accent text-white shadow-xs'
                          : 'text-text-muted hover:text-text-normal bg-bg-secondary'
                      }`}
                    >
                      Эмодзи
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarTab('url')}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                        avatarTab === 'url'
                          ? 'bg-accent text-white shadow-xs'
                          : 'text-text-muted hover:text-text-normal bg-bg-secondary'
                      }`}
                    >
                      URL ссылка
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(false)}
                    className="p-1 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Вкладка 1: Локальная загрузка */}
                {avatarTab === 'upload' && (
                  <div className="space-y-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={handleFileInputChange}
                    />

                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="p-5 border-2 border-dashed border-border-subtle hover:border-accent rounded-xl bg-bg-secondary/60 hover:bg-accent/5 transition flex flex-col items-center justify-center gap-2 cursor-pointer text-center group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-accent/15 group-hover:bg-accent text-accent group-hover:text-white transition flex items-center justify-center">
                        {avatarLoading ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Upload className="w-5 h-5" />
                        )}
                      </div>
                      <div className="text-xs font-medium text-text-normal">
                        {avatarLoading
                          ? 'Оптимизация и загрузка...'
                          : 'Нажмите для выбора файла или перетащите сюда'}
                      </div>
                      <div className="text-[10px] text-text-muted">
                        PNG, JPG, WebP, GIF • Кроп 256x256 WebP • Сжатие до 40 КБ
                      </div>
                    </div>
                  </div>
                )}

                {/* Вкладка 2: Пресеты эмодзи */}
                {avatarTab === 'preset' && (
                  <div className="grid grid-cols-6 gap-2">
                    {PRESET_AVATARS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleSelectPresetAvatar(emoji)}
                        disabled={avatarLoading}
                        className="p-2 text-2xl rounded-xl bg-bg-secondary hover:bg-bg-elevated border border-border-subtle transition flex items-center justify-center hover:scale-110 active:scale-95"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Вкладка 3: URL ссылка */}
                {avatarTab === 'url' && (
                  <form onSubmit={handleSaveCustomAvatarUrl} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        placeholder="https://example.com/avatar.png"
                        value={customAvatarUrl}
                        onChange={(e) => setCustomAvatarUrl(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-bg-secondary border border-border-subtle text-text-normal outline-none focus:border-accent"
                      />
                      <button
                        type="submit"
                        disabled={avatarLoading || !customAvatarUrl.trim()}
                        className="px-3.5 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition disabled:opacity-50"
                      >
                        Применить
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* НАВИГАЦИОННЫЕ ВКЛАДКИ КАСТОМИЗАЦИИ */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-bg-primary border border-border-subtle overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'overview'
                    ? 'bg-bg-elevated text-text-normal shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <User className="w-3.5 h-3.5 text-accent" />
                <span>Обзор</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('clan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'clan'
                    ? 'bg-bg-elevated text-text-normal shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-accent" />
                <span>Тег группы</span>
                {currentClanTag && (
                  <span className="font-mono text-[10px] text-accent font-bold">
                    {currentClanTag}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tags')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'tags'
                    ? 'bg-bg-elevated text-text-normal shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Tag className="w-3.5 h-3.5 text-accent" />
                <span>Теги ({funTags.length}/{maxTags})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('session')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'session'
                    ? 'bg-bg-elevated text-text-normal shadow-xs'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <Key className="w-3.5 h-3.5 text-accent" />
                <span>Сессия</span>
              </button>
            </div>

            {/* ВКЛАДКА 1: ОБЗОР И ДЕТАЛИ */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {/* Карточка статуса синхронизации */}
                <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Логин пользователя:</span>
                    <span className="font-semibold text-text-normal">
                      @{user.username.replace(/^@+/, '')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Email аккаунта:</span>
                    <span className="font-mono text-text-normal">{user.email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Глобальная роль:</span>
                    <div className="flex items-center gap-1.5">
                      {renderRoleBadge() || (
                        <span className="text-text-normal font-medium capitalize">
                          {globalRole}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Статус синхронизации:</span>
                    <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5" />
                      Активно (PostgreSQL & Storage)
                    </span>
                  </div>
                </div>

                {/* Быстрые переходы */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div
                    onClick={() => setActiveTab('clan')}
                    className="p-3 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle transition cursor-pointer space-y-1"
                  >
                    <div className="text-[11px] font-semibold text-text-normal flex items-center justify-between">
                      <span>Тег группы</span>
                      <Shield className="w-3.5 h-3.5 text-accent" />
                    </div>
                    <div className="text-[10px] text-text-muted truncate">
                      {currentClanTag ? `Тег: ${currentClanTag}` : 'Без тега группы'}
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveTab('tags')}
                    className="p-3 rounded-xl bg-bg-primary hover:bg-bg-elevated border border-border-subtle transition cursor-pointer space-y-1"
                  >
                    <div className="text-[11px] font-semibold text-text-normal flex items-center justify-between">
                      <span>Статус-теги профиля</span>
                      <Tag className="w-3.5 h-3.5 text-accent" />
                    </div>
                    <div className="text-[10px] text-text-muted">
                      {funTags.length} / {maxTags} выбрано
                    </div>
                  </div>
                </div>

                {/* КАРТОЧКА ТРЕКЕРА ЖИЗНИ И ЗДОРОВЬЯ */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-bg-primary to-bg-elevated border border-border-subtle space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-accent/15 text-accent flex items-center justify-center font-bold shrink-0">
                        <CheckSquare className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-text-normal flex items-center gap-1.5 truncate">
                          <span>Трекер жизни & Здоровья</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-accent/10 text-accent font-medium hidden sm:inline">2.0</span>
                        </h4>
                        <p className="text-[10px] text-text-muted truncate">
                          Календарь, задачи, привычки, сон, шаги и вода
                        </p>
                      </div>
                    </div>

                    {onOpenTracker && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenTracker();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm shrink-0"
                      >
                        <span>Открыть трекер</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Сводка показателей трекера */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2 rounded-lg bg-bg-secondary/70 border border-border-subtle/50">
                      <div className="text-[10px] text-text-muted flex items-center justify-center gap-1">
                        <CheckSquare className="w-2.5 h-2.5 text-accent" />
                        <span>Задачи</span>
                      </div>
                      <div className="text-xs font-bold text-text-normal mt-0.5">
                        {activeTaskCount} в работе
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-bg-secondary/70 border border-border-subtle/50">
                      <div className="text-[10px] text-text-muted flex items-center justify-center gap-1">
                        <Flame className="w-2.5 h-2.5 text-orange-400" />
                        <span>Привычки</span>
                      </div>
                      <div className="text-xs font-bold text-text-normal mt-0.5">
                        {maxHabitStreak > 0 ? `🔥 ${maxHabitStreak} дн.` : `${habits.length} активных`}
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-bg-secondary/70 border border-border-subtle/50">
                      <div className="text-[10px] text-text-muted flex items-center justify-center gap-1">
                        <Footprints className="w-2.5 h-2.5 text-emerald-400" />
                        <span>Шаги</span>
                      </div>
                      <div className="text-xs font-bold text-text-normal mt-0.5">
                        {todaySteps.toLocaleString('ru-RU')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ВКЛАДКА 2: ТЕГ ГРУППЫ */}
            {activeTab === 'clan' && (
              <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-text-normal flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-accent" />
                      <span>Выбор тега группы</span>
                    </h4>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      Выберите тег одной из ваших групп для отображения в профиле, чатах и карточках
                    </p>
                  </div>
                  {clanTagLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />}
                </div>

                <div className="space-y-2">
                  {/* Вариант: Без тега */}
                  <div
                    onClick={() => handleSelectClanTag(null)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      currentActiveGroupId === null
                        ? 'bg-accent/10 border-accent text-text-normal'
                        : 'bg-bg-secondary hover:bg-bg-elevated border-border-subtle text-text-muted hover:text-text-normal'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-bg-primary border border-border-subtle text-text-faint">
                        —
                      </span>
                      <span className="font-medium text-xs">Без тега группы</span>
                    </div>
                    {currentActiveGroupId === null && (
                      <Check className="w-4 h-4 text-accent" />
                    )}
                  </div>

                  {/* Список групп пользователя */}
                  {userGroups.map((group) => {
                    const isSelected = currentActiveGroupId === group.id;
                    const tagDisplay = group.tag ? group.tag.toUpperCase() : null;

                    return (
                      <div
                        key={group.id}
                        onClick={() => handleSelectClanTag(group.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-accent/10 border-accent text-text-normal'
                            : 'bg-bg-secondary hover:bg-bg-elevated border-border-subtle text-text-muted hover:text-text-normal'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {tagDisplay ? (
                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-accent/20 border border-accent/40 text-accent uppercase tracking-wider shrink-0">
                              {tagDisplay}
                            </span>
                          ) : (
                            <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-bg-primary border border-border-subtle text-text-muted shrink-0">
                              TAG
                            </span>
                          )}

                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-text-normal truncate">
                              {group.name}
                            </div>
                          </div>
                        </div>

                        {isSelected && <Check className="w-4 h-4 text-accent shrink-0" />}
                      </div>
                    );
                  })}

                  {userGroups.length === 0 && (
                    <div className="p-4 rounded-xl bg-bg-secondary border border-border-subtle text-center space-y-1">
                      <p className="text-xs text-text-muted">
                        Вы пока не состоите ни в одной группе.
                      </p>
                      <p className="text-[10px] text-text-faint">
                        Создайте группу или примите приглашение, чтобы получить уникальный тег группы!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ВКЛАДКА 3: СТАТУС-ТЕГИ (FUN FLAIR TAGS) */}
            {activeTab === 'tags' && (
              <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-text-normal flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-accent" />
                      <span>Статус-теги профиля ({funTags.length}/{maxTags})</span>
                    </h4>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {isPrivileged
                        ? 'Выберите до 5 забавных или профессиональных бейджей для вашего профиля'
                        : 'Обычным пользователям доступен 1 готовый вайб-тег'}
                    </p>
                  </div>
                  {funTagsLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />}
                </div>

                {/* Выбранные сейчас теги */}
                <div className="p-3 rounded-xl bg-bg-secondary border border-border-subtle min-h-[50px] flex flex-wrap items-center gap-2">
                  {funTags.length === 0 ? (
                    <span className="text-[11px] text-text-faint">
                      Теги пока не выбраны. Нажмите на любой пресет ниже{isPrivileged ? ' или создайте свой' : ''}!
                    </span>
                  ) : (
                    funTags.map((tag) => (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shadow-xs transition"
                        style={{
                          borderColor: tag.color ? `${tag.color}88` : 'var(--border-subtle)',
                          backgroundColor: tag.color ? `${tag.color}20` : 'var(--bg-elevated)',
                          color: tag.color || 'var(--text-normal)',
                        }}
                      >
                        {renderTagIcon(tag, 'w-3 h-3')}
                        <span>{tag.text}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag.id)}
                          className="hover:opacity-75 transition"
                          title="Удалить тег"
                        >
                          <X className="w-3 h-3 ml-0.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {customTagError && (
                  <div className="text-[11px] text-red-400">{customTagError}</div>
                )}

                {/* Если пользователь имеет роль в публичной группе выше чем 'member' — опция отобразить эту роль */}
                {elevatedPublicGroups.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border-subtle">
                    <div className="text-[11px] font-medium text-text-muted flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-accent" />
                      <span>Отображать роль в публичной группе как статус-тег:</span>
                    </div>
                    <div className="space-y-1.5">
                      {elevatedPublicGroups.map((grp) => {
                        const role = groupRolesMap[grp.id] || (grp.owner_id === user.id ? 'owner' : 'member');
                        const roleTagId = `role_group_${grp.id}`;
                        const isSelected = funTags.some((t) => t.id === roleTagId);
                        return (
                          <div
                            key={grp.id}
                            onClick={() => handleToggleGroupRoleTag(grp, role)}
                            className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-accent/15 border-accent text-text-normal'
                                : 'bg-bg-secondary hover:bg-bg-elevated border-border-subtle text-text-muted hover:text-text-normal'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
                                style={{
                                  backgroundColor: `${getRoleColor(role)}15`,
                                  borderColor: `${getRoleColor(role)}35`,
                                  color: getRoleColor(role),
                                }}
                              >
                                {getRoleIconComponent(role, 'w-3.5 h-3.5')}
                              </span>
                              <div>
                                <span className="font-semibold text-xs text-text-normal">
                                  {getRoleTitle(role)}
                                </span>
                                <span className="text-text-muted text-[11px]"> · {grp.name}</span>
                                {grp.tag && (
                                  <span
                                    className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium shadow-xs"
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
                            </div>
                            {isSelected ? (
                              <span className="text-[10px] font-medium text-accent flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Включено</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-text-muted hover:text-text-normal">
                                Добавить в профиль
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Быстрые пресеты */}
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-medium text-text-muted">
                    Вайб-пресеты:
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FUN_TAG_PRESETS.map((preset) => {
                      const isSelected = funTags.some(
                        (t) => t.id === preset.id || t.text.toLowerCase() === preset.text.toLowerCase()
                      );

                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleTogglePresetTag(preset)}
                          className={`p-2 rounded-xl text-left border text-[11px] font-medium transition flex items-center justify-between gap-1.5 ${
                            isSelected
                              ? 'bg-accent/15 border-accent text-text-normal shadow-xs'
                              : 'bg-bg-secondary hover:bg-bg-elevated border-border-subtle text-text-muted hover:text-text-normal'
                          }`}
                        >
                          <span className="truncate flex items-center gap-1.5">
                            <span className="shrink-0">{preset.emoji}</span>
                            <span className="truncate">{preset.text}</span>
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Конструктор своего тега (доступен только со специальным статусом) */}
                <div className="pt-2 border-t border-border-subtle space-y-2.5">
                  {!isPrivileged ? (
                    <div className="p-3 rounded-xl bg-bg-secondary/60 border border-border-subtle text-center text-text-muted space-y-1">
                      <div className="text-xs font-medium text-text-normal flex items-center justify-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-accent" />
                        <span>Создание собственных тегов ограничено</span>
                      </div>
                      <p className="text-[11px] text-text-faint">
                        Обычным пользователям доступен 1 готовый вайб-тег. Создание уникальных статус-тегов доступно только пользователям со специальным статусом (root/admin).
                      </p>
                    </div>
                  ) : !showCustomTagForm ? (
                    <button
                      type="button"
                      disabled={funTags.length >= maxTags}
                      onClick={() => setShowCustomTagForm(true)}
                      className="w-full py-2 rounded-xl border border-dashed border-border-subtle hover:border-accent hover:bg-accent/5 text-text-muted hover:text-accent font-medium transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Создать свой статус-тег</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleAddCustomTag}
                      className="p-3 rounded-xl bg-bg-secondary border border-border-subtle space-y-3 dropdown-anim"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-text-normal">
                        <span>Новый статус-тег:</span>
                        <button
                          type="button"
                          onClick={() => setShowCustomTagForm(false)}
                          className="text-text-muted hover:text-text-normal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Быстрый выбор эмодзи */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {QUICK_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setCustomTagEmoji(em)}
                            className={`p-1.5 text-base rounded-lg border transition ${
                              customTagEmoji === em
                                ? 'bg-accent/20 border-accent scale-110'
                                : 'bg-bg-primary border-border-subtle hover:bg-bg-elevated'
                            }`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={customTagEmoji}
                          onChange={(e) => setCustomTagEmoji(e.target.value.slice(0, 4))}
                          className="w-12 px-2 py-1.5 text-center text-sm rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                          title="Эмодзи"
                        />
                        <input
                          type="text"
                          maxLength={24}
                          placeholder="Текст тега (до 24 симв.)"
                          value={customTagText}
                          onChange={(e) => setCustomTagText(e.target.value)}
                          className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
                        />
                      </div>

                      {/* Палитра цветов */}
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-text-muted">Цвет бейджа:</span>
                        <div className="flex items-center gap-1.5">
                          {CUSTOM_TAG_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setCustomTagColor(color)}
                              className={`w-5 h-5 rounded-full border transition ${
                                customTagColor === color
                                  ? 'ring-2 ring-accent scale-110 border-white'
                                  : 'border-transparent hover:scale-105'
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={!customTagText.trim() || funTags.length >= maxTags}
                        className="w-full py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition disabled:opacity-50"
                      >
                        Добавить статус-тег
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ВКЛАДКА 5: СЕССИОННЫЙ КЛЮЧ И UID */}
            {activeTab === 'session' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-accent" />
                      <div>
                        <h4 className="text-xs font-semibold text-text-normal">
                          Ключ сессии (Session Token)
                        </h4>
                        <p className="text-[11px] text-text-muted">
                          Быстрый вход на других устройствах без повторного ввода пароля
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopySessionKey}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white hover:bg-accent-hover transition font-medium text-xs shadow-sm"
                    >
                      {copiedKey ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-white" />
                          <span>Скопировано!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Скопировать ключ</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Отображение ключа (скрытого или открытого) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-text-muted">Чистый токен авторизации:</span>
                      <button
                        type="button"
                        onClick={() => setRevealedKey(!revealedKey)}
                        className="text-[10px] text-accent hover:underline flex items-center gap-1"
                      >
                        {revealedKey ? (
                          <>
                            <EyeOff className="w-3 h-3" />
                            <span>Скрыть</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" />
                            <span>Показать</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="font-mono text-[11px] text-text-faint bg-bg-secondary px-3 py-2 rounded-xl border border-border-subtle truncate select-all">
                      {revealedKey && sessionKeyStr
                        ? sessionKeyStr
                        : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
                    </div>
                  </div>

                  <div className="text-[10px] text-text-muted leading-relaxed">
                    Совет: откройте Mizu на смартфоне или планшете, нажмите «Войти по токену» и вставьте этот ключ для моментальной синхронизации.
                  </div>
                </div>

                {/* Секретный UID аккаунта */}
                <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-accent" />
                      <div>
                        <h4 className="text-xs font-semibold text-text-normal">
                          Секретный идентификатор аккаунта (UID)
                        </h4>
                        <p className="text-[11px] text-text-muted">
                          Персональный ключ идентификации для прямого входа
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRevealedUid(!revealedUid)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-bg-secondary hover:bg-bg-hover text-text-muted hover:text-text-normal border border-border-subtle transition font-medium text-xs shadow-xs"
                        title={revealedUid ? 'Скрыть UID' : 'Показать UID'}
                      >
                        {revealedUid ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealedUid ? 'Скрыть' : 'Показать'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (user?.id) {
                            navigator.clipboard.writeText(user.id);
                            setCopiedUid(true);
                            setTimeout(() => setCopiedUid(false), 2500);
                          }
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white hover:bg-accent-hover transition font-medium text-xs shadow-sm"
                      >
                        {copiedUid ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-white" />
                            <span>Скопировано!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Скопировать UID</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="font-mono text-[11px] text-text-faint bg-bg-secondary px-3 py-2 rounded-xl border border-border-subtle select-all break-all tracking-wider">
                    {revealedUid
                      ? (user?.id || '—')
                      : (user?.id ? '••••••••-••••-••••-••••-••••••••••••' : '—')}
                  </div>

                  {/* Предупреждение о критической важности UID */}
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 leading-relaxed">
                      <div className="font-semibold text-amber-200">
                        ⚠️ Это пипец как важно: никому не показывайте свой UID!
                      </div>
                      <div className="text-[11px] text-amber-300/90">
                        Зная этот UID, любой человек может войти в ваш аккаунт и прочитать все ваши личные заметки и данные без пароля. Держите его в строжайшем секрете и не светите на скриншотах или стримах.
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-text-muted leading-relaxed">
                    Вы можете использовать этот UID в поле логина на доверенных устройствах для быстрого восстановления сессии и синхронизации хранилища.
                  </div>
                </div>
              </div>
            )}

            {/* КНОПКА ВЫХОДА */}
            <div className="pt-2">
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-medium transition flex items-center justify-center gap-2 border border-red-500/20"
              >
                <LogOut className="w-4 h-4" />
                <span>Выйти из аккаунта</span>
              </button>
            </div>
          </div>
        ) : (
          /* ГОСТЕВОЙ РЕЖИМ */
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-bg-elevated mx-auto flex items-center justify-center text-text-muted shadow-sm">
              <User className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-semibold text-text-normal">
                Вы находитесь в гостевом режиме
              </h4>
              <p className="text-xs text-text-muted max-w-sm mx-auto leading-relaxed">
                Войдите или зарегистрируйтесь, чтобы получить персональный профиль, клановые теги, рамки и сквозную синхронизацию заметок.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
              {onOpenAuth && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-medium text-xs transition shadow-md"
                >
                  Войти или создать аккаунт
                </button>
              )}
              {onOpenTracker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTracker();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-bg-secondary hover:bg-bg-elevated border border-border-subtle text-text-normal font-medium text-xs transition flex items-center gap-1.5"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-accent" />
                  <span>Открыть трекер</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
