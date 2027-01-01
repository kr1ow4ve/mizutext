import { publicUrl } from '../../lib/publicUrl';
import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Plus,
  Link as LinkIcon,
  Copy,
  Check,
  Trash2,
  ShieldCheck,
  Settings,
  LogOut,
  ChevronDown,
  Sparkles,
  AlertCircle,
  Eye,
  Edit3,
  Shield,
  Loader2,
  Lock,
  Globe,
  UserPlus,
  ExternalLink,
} from 'lucide-react';
import { useGroupStore } from '../../store/useGroupStore';
import { useAuthStore } from '../../store/useAuthStore';
import type {
  Group,
  GroupMember,
  GroupRole,
  GroupInviteMode,
} from '../../types/community';
import { AvatarWithFrame } from '../common/AvatarWithFrame';

export interface TagGradientPreset {
  name: string;
  gradient: string;
  border: string;
}

export const TAG_GRADIENT_PRESETS: TagGradientPreset[] = [
  {
    name: 'Индиго',
    gradient: 'linear-gradient(135deg, rgba(79, 70, 229, 0.45) 0%, rgba(124, 58, 237, 0.45) 100%)',
    border: '#6366f1',
  },
  {
    name: 'Кибер Циан',
    gradient: 'linear-gradient(135deg, rgba(6, 182, 212, 0.4) 0%, rgba(59, 130, 246, 0.4) 100%)',
    border: '#06b6d4',
  },
  {
    name: 'Изумруд',
    gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.4) 0%, rgba(5, 150, 105, 0.4) 100%)',
    border: '#10b981',
  },
  {
    name: 'Пурпур',
    gradient: 'linear-gradient(135deg, rgba(168, 85, 247, 0.4) 0%, rgba(217, 70, 239, 0.4) 100%)',
    border: '#a855f7',
  },
  {
    name: 'Пламя',
    gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.4) 0%, rgba(245, 158, 11, 0.4) 100%)',
    border: '#ef4444',
  },
  {
    name: 'Роза',
    gradient: 'linear-gradient(135deg, rgba(236, 72, 153, 0.4) 0%, rgba(244, 63, 94, 0.4) 100%)',
    border: '#ec4899',
  },
  {
    name: 'Mizu Акцент',
    gradient: 'linear-gradient(135deg, rgba(127, 109, 242, 0.45) 0%, rgba(99, 102, 241, 0.45) 100%)',
    border: '#7f6df2',
  },
  {
    name: 'Тёмный Кристалл',
    gradient: 'linear-gradient(135deg, rgba(39, 39, 42, 0.65) 0%, rgba(24, 24, 27, 0.85) 100%)',
    border: '#71717a',
  },
];

export const TAG_REGEX = /^[A-Za-z0-9/^*-]{2,6}$/;

export function sanitizeTagInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Za-z0-9/^*-]/g, '').slice(0, 6);
}

export function extractBorderColor(bg?: string | null): string {
  if (!bg) return '#7f6df2';
  const found = TAG_GRADIENT_PRESETS.find((p) => p.gradient === bg);
  if (found) return found.border;
  if (bg.startsWith('#') && (bg.length === 7 || bg.length === 4)) return bg;
  const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return `rgb(${match[1]}, ${match[2]}, ${match[3]})`;
  }
  return '#7f6df2';
}

export interface GroupSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGroupId?: string | null;
  initialTab?: TabType;
  onGroupSelected?: (groupId: string) => void;
  onOpenUserProfile?: (userId: string, username?: string) => void;
}

export type GroupTabType = 'members' | 'invites' | 'settings' | 'create';
type TabType = GroupTabType;

const ROLE_INFO: Record<
  string,
  { label: string; description: string; badgeClass: string; icon: React.FC<{ className?: string }> }
> = {
  owner: {
    label: 'Mizu',
    description: 'Полный доступ и управление группой',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    icon: (props) => <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className={`${props.className || 'w-3.5 h-3.5'} object-contain inline-block`} />,
  },
  admin: {
    label: 'Админ',
    description: 'Управление участниками и контентом',
    badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    icon: ShieldCheck,
  },
  moderator: {
    label: 'Модератор',
    description: 'Модерация заметок, задач и участников',
    badgeClass: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    icon: Shield,
  },
  helper: {
    label: 'Помощник',
    description: 'Создание заметок и управление задачами',
    badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    icon: Edit3,
  },
  member: {
    label: 'Участник',
    description: 'Просмотр заметок и канбан-доски',
    badgeClass: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
    icon: Eye,
  },
  editor: {
    label: 'Редактор',
    description: 'Создание и редактирование заметок и задач',
    badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    icon: Edit3,
  },
  viewer: {
    label: 'Читатель',
    description: 'Только чтение материалов группы',
    badgeClass: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
    icon: Eye,
  },
};

const GROUP_ICONS = ['👥', '⚡', '🚀', '💻', '🎨', '📚', '🔮', '🌿', '🎯', '✨', '🔥', '🌊'];

export const GroupSettingsModal: React.FC<GroupSettingsModalProps> = ({
  isOpen,
  onClose,
  initialGroupId,
  initialTab,
  onGroupSelected,
  onOpenUserProfile,
}) => {
  const { user } = useAuthStore();
  const {
    groups,
    activeGroupId,
    members,
    invites,
    joinRequests,
    loadingMembers,
    error,
    clearError,
    loadGroups,
    loadGroupMembers,
    loadGroupInvites,
    loadJoinRequests,
    respondToJoinRequest,
    setActiveGroupId,
    createGroup,
    updateGroup,
    deleteGroup,
    leaveGroup,
    updateMemberRole,
    removeMember,
    inviteMember,
    generateInviteLink,
    revokeInvite,
    getActiveGroup,
    getActiveGroupRole,
  } = useGroupStore();

  const [activeTab, setActiveTab] = useState<TabType>(initialTab || 'members');

  useEffect(() => {
    if (initialTab && isOpen) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Выбранная текущая группа в модальном окне (декуплирована от activeGroupId!)
  const [modalGroupId, setModalGroupId] = useState<string | null>(initialGroupId || null);

  // Состояние создания новой группы
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSlug, setNewGroupSlug] = useState('');
  const [newGroupTag, setNewGroupTag] = useState('');
  const [newGroupTagBg, setNewGroupTagBg] = useState(TAG_GRADIENT_PRESETS[0].gradient);
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [newGroupIcon, setNewGroupIcon] = useState('👥');
  const [newGroupInviteMode, setNewGroupInviteMode] = useState<GroupInviteMode>('link');
  const [newGroupIsPublic, setNewGroupIsPublic] = useState(true);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // Состояние редактирования существующей группы
  const [editName, setEditName] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editTagBg, setEditTagBg] = useState(TAG_GRADIENT_PRESETS[0].gradient);
  const [editDescription, setEditDescription] = useState('');
  const [editIcon, setEditIcon] = useState('👥');
  const [editIsPrivate, setEditIsPrivate] = useState(true);
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [editShowTagOnMembers, setEditShowTagOnMembers] = useState(true);
  const [editShowMembersList, setEditShowMembersList] = useState(true);
  const [editInviteMode, setEditInviteMode] = useState<GroupInviteMode>('link');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Состояние генерации инвайта и приглашений
  const [inviteRole, setInviteRole] = useState<GroupRole>('member');
  const [inviteAccountInput, setInviteAccountInput] = useState('');
  const [isInvitingAccount, setIsInvitingAccount] = useState(false);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [isGeneratingInvite, setIsGeneratingInvite] = useState(false);

  // Инициализация выбранной группы в модальном окне
  useEffect(() => {
    if (isOpen) {
      if (initialGroupId) {
        setModalGroupId(initialGroupId);
      } else if (!modalGroupId || !groups.some((g) => g.id === modalGroupId)) {
        setModalGroupId(activeGroupId || groups[0]?.id || null);
      }
    }
  }, [isOpen, initialGroupId, activeGroupId, groups]);

  // Выбранная текущая группа (декуплирована от activeGroupId)
  const currentGroup: Group | null = useMemo(() => {
    if (modalGroupId) {
      const found = groups.find((g) => g.id === modalGroupId);
      if (found) return found;
    }
    if (initialGroupId) {
      const found = groups.find((g) => g.id === initialGroupId);
      if (found) return found;
    }
    return getActiveGroup() || groups[0] || null;
  }, [modalGroupId, initialGroupId, groups, getActiveGroup]);

  const currentRole: GroupRole | null = useMemo(() => {
    if (!currentGroup || !user?.id) return null;
    const member = members.find((m) => m.user_id === user.id);
    if (member) return member.role;
    if (currentGroup.owner_id === user.id) return 'owner';
    return getActiveGroupRole();
  }, [currentGroup, user?.id, members, getActiveGroupRole]);

  const isOwner = currentRole === 'owner';
  const isAdmin = currentRole === 'admin';
  const canManageGroup = isOwner || isAdmin;

  // Инициализация данных при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      clearError();
      void loadGroups(user?.id);
    }
  }, [isOpen, user?.id, loadGroups, clearError]);

  // Загрузка участников и инвайтов при смене группы
  useEffect(() => {
    if (isOpen && currentGroup?.id) {
      void loadGroupMembers(currentGroup.id);
      void loadGroupInvites(currentGroup.id);
      void loadJoinRequests(currentGroup.id);
      setEditName(currentGroup.name);
      setEditTag(currentGroup.tag ? currentGroup.tag.replace(/[\[\]]/g, '') : '');
      setEditTagBg(currentGroup.tag_bg || TAG_GRADIENT_PRESETS[0].gradient);
      setEditDescription(currentGroup.description || '');
      setEditIcon(currentGroup.icon || '👥');
      setEditIsPrivate(currentGroup.is_private ?? true);
      setEditIsPublic(currentGroup.is_public ?? (!currentGroup.is_private));
      setEditShowTagOnMembers(currentGroup.show_tag_on_members ?? true);
      setEditShowMembersList(currentGroup.show_members_list ?? true);
      setEditInviteMode(currentGroup.invite_mode || (currentGroup.is_private ? 'link' : 'open'));
      setGeneratedInviteUrl(null);
    } else if (isOpen && groups.length === 0) {
      setActiveTab('create');
    }
  }, [isOpen, currentGroup?.id, loadGroupMembers, loadGroupInvites, loadJoinRequests, groups.length]);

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

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => {
      setFeedback(null);
    }, 3500);
  };

  const handleSelectGroup = (groupId: string) => {
    // Внимание: смена группы внутри модалки настроек НЕ меняет выбранную группу в меню!
    setModalGroupId(groupId);
  };

  const handleMakeActiveWorkspace = () => {
    if (currentGroup) {
      setActiveGroupId(currentGroup.id);
      showNotification(`Группа «${currentGroup.name}» выбрана как активная в меню`);
      if (onGroupSelected) {
        onGroupSelected(currentGroup.id);
      }
    }
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      showNotification('Введите название группы', 'error');
      return;
    }
    if (newGroupName.trim().length < 6) {
      showNotification('Название группы должно содержать минимум 6 символов', 'error');
      return;
    }

    setIsSubmittingCreate(true);
    try {
      const cleanTag = newGroupTag.trim()
        ? sanitizeTagInput(newGroupTag)
        : null;

      const created = await createGroup({
        name: newGroupName.trim(),
        slug: newGroupSlug.trim() || undefined,
        description: newGroupDescription.trim() || undefined,
        icon: newGroupIcon,
        tag: cleanTag && cleanTag.length >= 2 ? cleanTag : null,
        tag_bg: newGroupTagBg,
        tag_color: null,
        is_private: newGroupInviteMode === 'open' ? false : !newGroupIsPublic,
        is_public: newGroupIsPublic,
        show_tag_on_members: true,
        show_members_list: true,
        invite_mode: newGroupInviteMode,
      });

      showNotification(`Группа «${created.name}» успешно создана!`);
      setNewGroupName('');
      setNewGroupSlug('');
      setNewGroupTag('');
      setNewGroupDescription('');
      setNewGroupIcon('👥');
      setModalGroupId(created.id);
      setActiveTab('members');
      if (onGroupSelected) {
        onGroupSelected(created.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка при создании группы';
      showNotification(message, 'error');
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopySql = async () => {
    try {
      let sql = '';
      const res = await fetch(publicUrl('/community_schema.sql'));
      if (res.ok) {
        sql = await res.text();
      } else {
        sql = `-- SQL-файл: supabase/community_schema.sql`;
      }
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      showNotification('SQL-схема скопирована в буфер обмена!');
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      showNotification('Схема находится в supabase/community_schema.sql', 'error');
    }
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentGroup) return;

    if (!editName.trim()) {
      showNotification('Название группы не может быть пустым', 'error');
      return;
    }
    if (editName.trim().length < 6) {
      showNotification('Название группы должно содержать минимум 6 символов', 'error');
      return;
    }

    setIsSavingSettings(true);
    try {
      const cleanTag = editTag.trim()
        ? sanitizeTagInput(editTag)
        : null;

      await updateGroup(currentGroup.id, {
        name: editName.trim(),
        tag: cleanTag && cleanTag.length >= 2 ? cleanTag : null,
        tag_bg: editTagBg || null,
        tag_color: null,
        description: editDescription.trim() || null,
        icon: editIcon,
        is_private: editIsPublic ? false : editIsPrivate,
        is_public: editIsPublic,
        show_tag_on_members: editShowTagOnMembers,
        show_members_list: editShowMembersList,
        invite_mode: editInviteMode,
      });
      showNotification('Настройки группы успешно сохранены');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка при сохранении';
      showNotification(message, 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleInviteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentGroup || !inviteAccountInput.trim()) return;
    setIsInvitingAccount(true);
    try {
      await inviteMember(currentGroup.id, inviteAccountInput.trim(), inviteRole);
      showNotification(`Приглашение отправлено: ${inviteAccountInput.trim()}`);
      setInviteAccountInput('');
      void loadGroupInvites(currentGroup.id);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка отправки приглашения';
      showNotification(message, 'error');
    } finally {
      setIsInvitingAccount(false);
    }
  };

  const handleApproveJoinRequest = async (requestId: string) => {
    try {
      await respondToJoinRequest(requestId, true, 'member');
      showNotification('Заявка одобрена, пользователь добавлен в группу!');
      if (currentGroup) {
        void loadGroupMembers(currentGroup.id);
        void loadJoinRequests(currentGroup.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка обработки заявки';
      showNotification(message, 'error');
    }
  };

  const handleRejectJoinRequest = async (requestId: string) => {
    try {
      await respondToJoinRequest(requestId, false);
      showNotification('Заявка отклонена');
      if (currentGroup) {
        void loadJoinRequests(currentGroup.id);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка отклонения заявки';
      showNotification(message, 'error');
    }
  };

  const handleGenerateInvite = async () => {
    if (!currentGroup) return;
    setIsGeneratingInvite(true);
    try {
      const result = await generateInviteLink(currentGroup.id, inviteRole);
      setGeneratedInviteUrl(result.url);
      showNotification('Инвайт-ссылка сгенерирована!');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка генерации ссылки';
      showNotification(message, 'error');
    } finally {
      setIsGeneratingInvite(false);
    }
  };

  const handleCopyLink = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToken(id);
      showNotification('Ссылка скопирована в буфер обмена!');
      setTimeout(() => setCopiedToken(null), 2500);
    } catch {
      showNotification('Не удалось скопировать ссылку', 'error');
    }
  };

  const handleRoleChange = async (targetUserId: string, newRole: GroupRole) => {
    if (!currentGroup) return;
    try {
      await updateMemberRole(currentGroup.id, targetUserId, newRole);
      showNotification('Роль участника обновлена');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка обновления роли';
      showNotification(message, 'error');
    }
  };

  const handleRemoveMember = async (targetMember: GroupMember) => {
    if (!currentGroup) return;
    const name = targetMember.profile?.display_name || targetMember.profile?.username || 'участника';
    if (!window.confirm(`Вы уверены, что хотите исключить ${name} из группы?`)) {
      return;
    }

    try {
      await removeMember(currentGroup.id, targetMember.user_id);
      showNotification(`Участник исключен из группы`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка при удалении';
      showNotification(message, 'error');
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      await revokeInvite(inviteId);
      showNotification('Приглашение отозвано');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка отзыва инвайта';
      showNotification(message, 'error');
    }
  };

  const handleLeaveGroup = async () => {
    if (!currentGroup) return;
    const confirmMessage = isOwner
      ? 'Вы являетесь владельцем. Если вы покинете группу и в ней нет других участников, она будет удалена. Продолжить?'
      : 'Вы уверены, что хотите покинуть эту группу?';

    if (!window.confirm(confirmMessage)) return;

    try {
      await leaveGroup(currentGroup.id);
      showNotification('Вы покинули группу');
      if (groups.length <= 1) {
        setActiveTab('create');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка выхода из группы';
      showNotification(message, 'error');
    }
  };

  const handleDeleteGroup = async () => {
    if (!currentGroup || !isOwner) return;
    if (!window.confirm(`Внимание! Группа «${currentGroup.name}» будет безвозвратно удалена вместе со всеми материалами. Удалить?`)) {
      return;
    }

    try {
      await deleteGroup(currentGroup.id);
      showNotification('Группа удалена');
      if (groups.length <= 1) {
        setActiveTab('create');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка удаления группы';
      showNotification(message, 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-2xl max-h-[90vh] rounded-2xl bg-bg-elevated text-text-normal border border-border-subtle shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-bg-secondary/70">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent/15 text-accent border border-accent/25 text-xl font-bold">
              {currentGroup ? currentGroup.icon || '👥' : '👥'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-text-normal">
                  {currentGroup ? currentGroup.name : 'Группы Mizu'}
                </h3>
                {currentGroup?.tag && (
                  <span
                    className="text-[10px] font-mono font-normal px-2.5 py-0.5 rounded-lg shadow-xs backdrop-blur-xs select-none"
                    style={{
                      background: currentGroup.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                      border: `2.5px solid ${extractBorderColor(currentGroup.tag_bg)}`,
                      color: '#ffffff',
                    }}
                  >
                    {currentGroup.tag.replace(/[\[\]]/g, '')}
                  </span>
                )}
                {currentGroup && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium border flex items-center gap-1 ${
                      currentGroup.is_private && currentGroup.invite_mode !== 'open'
                        ? 'bg-zinc-500/10 text-text-muted border-border-subtle'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                    }`}
                  >
                    {currentGroup.is_private && currentGroup.invite_mode !== 'open' ? (
                      <>
                        <Lock className="w-2.5 h-2.5" /> Приватная
                      </>
                    ) : (
                      <>
                        <Globe className="w-2.5 h-2.5" /> Публичная
                      </>
                    )}
                  </span>
                )}
              </div>
              <p className="text-xs text-text-muted">
                {currentGroup
                  ? `${members.length} участников • Ваша роль: ${
                      currentRole ? ROLE_INFO[currentRole].label : 'Участник'
                    }`
                  : 'Совместные воркспейсы и синхронизация тем'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Кнопка сделать активным воркспейсом в меню (если отличается) */}
            {currentGroup && currentGroup.id !== activeGroupId && (
              <button
                type="button"
                onClick={handleMakeActiveWorkspace}
                title="Сделать активной рабочей областью в главном меню"
                className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal border border-border-subtle transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Выбрать в меню</span>
              </button>
            )}

            {/* Селектор выбора групп для настройки */}
            {groups.length > 0 && (
              <div className="relative">
                <select
                  value={currentGroup?.id || ''}
                  onChange={(e) => handleSelectGroup(e.target.value)}
                  className="text-xs bg-bg-primary text-text-normal border border-border-subtle rounded-lg px-2.5 py-1.5 pr-7 appearance-none cursor-pointer focus:outline-none focus:border-accent"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.icon || '👥'} {g.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-text-muted absolute right-2 top-2.5 pointer-events-none" />
              </div>
            )}

            <button
              onClick={() => setActiveTab('create')}
              title="Создать новую группу"
              className={`p-1.5 rounded-lg border transition ${
                activeTab === 'create'
                  ? 'bg-accent text-white border-accent'
                  : 'text-text-muted hover:text-text-normal bg-bg-primary hover:bg-bg-hover border-border-subtle'
              }`}
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              title="Закрыть"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Вкладки навигации */}
        {currentGroup && (
          <div className="flex items-center gap-1 px-6 pt-3 border-b border-border-subtle bg-bg-secondary/40 text-xs">
            <button
              onClick={() => setActiveTab('members')}
              className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition ${
                activeTab === 'members'
                  ? 'border-accent text-accent'
                  : 'border-transparent text-text-muted hover:text-text-normal'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Участники ({members.length})</span>
            </button>

            {canManageGroup && (
              <button
                onClick={() => setActiveTab('invites')}
                className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition ${
                  activeTab === 'invites'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-muted hover:text-text-normal'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Инвайты ({invites.length})</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition ${
                activeTab === 'settings'
                  ? 'border-accent text-accent'
                  : 'border-transparent text-text-muted hover:text-text-normal'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Настройки</span>
            </button>
          </div>
        )}

        {/* Уведомление об успехе или ошибке */}
        {(feedback || error) && (
          <div
            className={`mx-6 mt-3 px-3 py-2 rounded-lg text-xs flex items-center justify-between border animate-in fade-in ${
              (feedback?.type === 'error' || error)
                ? 'bg-red-500/10 text-red-400 border-red-500/20'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{feedback?.text || error}</span>
            </div>
            {error && (
              <button onClick={clearError} className="text-text-muted hover:text-text-normal">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Тело модального окна */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: СПИСОК УЧАСТНИКОВ */}
          {activeTab === 'members' && currentGroup && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-text-normal">Участники группы</h4>
                  <p className="text-xs text-text-muted">
                    Люди, имеющие доступ к материалам и темам этой группы
                  </p>
                </div>
                {canManageGroup && (
                  <button
                    onClick={() => setActiveTab('invites')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:opacity-90 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Пригласить</span>
                  </button>
                )}
              </div>

              {loadingMembers ? (
                <div className="flex items-center justify-center py-12 text-text-muted text-xs gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span>Загрузка участников...</span>
                </div>
              ) : members.length === 0 ? (
                <div className="text-center py-8 text-text-muted text-xs bg-bg-primary rounded-xl border border-border-subtle p-6">
                  Участники пока не добавлены
                </div>
              ) : (
                <div className="space-y-2">
                  {members.map((member) => {
                    const isSelf = member.user_id === user?.id;
                    const isMemberOwner = member.role === 'owner';
                    const roleConfig = ROLE_INFO[member.role] || ROLE_INFO.viewer;
                    const RoleIcon = roleConfig.icon;

                    return (
                      <div
                        key={member.user_id}
                        className="flex items-center justify-between p-3 rounded-xl bg-bg-primary border border-border-subtle hover:border-accent/40 transition group"
                      >
                        <div className="flex items-center gap-3">
                          {/* Аватарка с декоративной рамкой группы */}
                          <div
                            className={onOpenUserProfile ? 'cursor-pointer hover:opacity-85 transition' : ''}
                            onClick={() => onOpenUserProfile?.(member.user_id, member.profile?.username)}
                          >
                            <AvatarWithFrame
                              src={member.profile?.avatar_url}
                              username={member.profile?.username || member.profile?.display_name || undefined}
                              frameStyle={currentGroup.frame_style}
                              clanTag={currentGroup.tag}
                              size="md"
                              showTagBadge={false}
                            />
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                onClick={() => onOpenUserProfile?.(member.user_id, member.profile?.username)}
                                className={`text-xs font-semibold text-text-normal flex items-center gap-1.5 ${
                                  onOpenUserProfile ? 'cursor-pointer hover:text-accent transition' : ''
                                }`}
                              >
                                <span>
                                  {member.profile?.display_name ||
                                    member.profile?.username ||
                                    `Пользователь (${member.user_id.slice(0, 6)})`}
                                </span>
                                {currentGroup.show_tag_on_members !== false && currentGroup.tag && (
                                  <span
                                    className="text-[9px] font-mono font-normal px-2 py-0.5 rounded-md shadow-xs backdrop-blur-xs select-none"
                                    style={{
                                      background: currentGroup.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                                      border: `2.5px solid ${extractBorderColor(currentGroup.tag_bg)}`,
                                      color: '#ffffff',
                                    }}
                                  >
                                    {currentGroup.tag.replace(/[\[\]]/g, '')}
                                  </span>
                                )}
                              </span>
                              {isSelf && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-accent/15 text-accent font-medium">
                                  Вы
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-text-muted">
                              {member.profile?.email || 'Без публичного email'}
                            </span>
                          </div>
                        </div>

                        {/* Роль и управление */}
                        <div className="flex items-center gap-2">
                          {canManageGroup && !isMemberOwner && !isSelf ? (
                            <div className="relative">
                              <select
                                value={member.role}
                                onChange={(e) =>
                                  handleRoleChange(member.user_id, e.target.value as GroupRole)
                                }
                                className="text-[11px] bg-bg-secondary text-text-normal border border-border-subtle rounded-lg px-2 py-1 pr-6 cursor-pointer focus:outline-none focus:border-accent"
                              >
                                <option value="admin">Админ</option>
                                <option value="moderator">Модератор</option>
                                <option value="helper">Хелпер</option>
                                <option value="member">Участник</option>
                              </select>
                              <ChevronDown className="w-3 h-3 text-text-muted absolute right-1.5 top-2 pointer-events-none" />
                            </div>
                          ) : (
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-md font-medium border flex items-center gap-1 ${roleConfig.badgeClass}`}
                            >
                              <RoleIcon className="w-3 h-3" />
                              <span>{roleConfig.label}</span>
                            </span>
                          )}

                          {canManageGroup && !isMemberOwner && !isSelf && (
                            <button
                              onClick={() => handleRemoveMember(member)}
                              title="Исключить из группы"
                              className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ИНВАЙТЫ И ПРИГЛАШЕНИЯ */}
          {activeTab === 'invites' && currentGroup && (
            <div className="space-y-6">
              {/* Пригласить по тегу аккаунта или юзернейму */}
              <form onSubmit={handleInviteAccount} className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-accent" />
                  <h4 className="text-sm font-semibold text-text-normal">
                    Пригласить по тегу аккаунта или username
                  </h4>
                </div>
                <p className="text-xs text-text-muted">
                  Укажите тег аккаунта (@username), UID пользователя или email для прямой отправки приглашения.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    placeholder="@username, UID или email..."
                    value={inviteAccountInput}
                    onChange={(e) => setInviteAccountInput(e.target.value)}
                    className="flex-1 text-xs px-3 py-2 rounded-xl bg-bg-secondary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as GroupRole)}
                    className="text-xs bg-bg-secondary text-text-normal border border-border-subtle rounded-xl px-3 py-2 cursor-pointer focus:outline-none focus:border-accent"
                  >
                    <option value="member">Участник</option>
                    <option value="helper">Хелпер</option>
                    <option value="moderator">Модератор</option>
                    <option value="admin">Администратор</option>
                  </select>
                  <button
                    type="submit"
                    disabled={isInvitingAccount || !inviteAccountInput.trim()}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                  >
                    {isInvitingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Пригласить</span>
                  </button>
                </div>
              </form>

              {/* Заявки на вступление (для режима запросов) */}
              <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-accent" />
                    <span>Заявки на вступление ({joinRequests.length})</span>
                  </h4>
                  {currentGroup.invite_mode === 'request' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/25">
                      Режим заявок активен
                    </span>
                  )}
                </div>

                {joinRequests.length === 0 ? (
                  <div className="text-center py-4 text-text-muted text-xs bg-bg-secondary/40 rounded-xl border border-border-subtle">
                    Нет ожидающих заявок на вступление.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {joinRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-bg-secondary/60 border border-border-subtle text-xs gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent font-bold flex items-center justify-center text-xs shrink-0 overflow-hidden">
                            {req.user_profile?.avatar_url ? (
                              <img
                                src={req.user_profile.avatar_url}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{req.user_profile?.username?.charAt(0)?.toUpperCase() || '👤'}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-text-normal block truncate">
                              {req.user_profile?.display_name || req.user_profile?.username || req.user_id}
                            </span>
                            <span className="text-[10px] text-text-muted">
                              Заявка от {new Date(req.created_at).toLocaleDateString('ru-RU')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleApproveJoinRequest(req.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Принять</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectJoinRequest(req.id)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition"
                            title="Отклонить"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Генерация ссылки */}
              <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  <h4 className="text-sm font-semibold text-text-normal">
                    Создать приглашение в группу по ссылке
                  </h4>
                </div>
                <p className="text-xs text-text-muted">
                  Сгенерируйте ссылку-токен. Любой пользователь, открывший ссылку, сможет вступительно
                  присоединиться к этой группе с указанной ролью.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted whitespace-nowrap">Роль новичка:</span>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as GroupRole)}
                      className="text-xs bg-bg-secondary text-text-normal border border-border-subtle rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-accent"
                    >
                      <option value="member">Участник</option>
                      <option value="helper">Хелпер</option>
                      <option value="moderator">Модератор</option>
                      <option value="admin">Администратор</option>
                    </select>
                  </div>

                  <button
                    onClick={handleGenerateInvite}
                    disabled={isGeneratingInvite}
                    className="flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                  >
                    {isGeneratingInvite ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LinkIcon className="w-3.5 h-3.5" />
                    )}
                    <span>Сгенерировать ссылку</span>
                  </button>
                </div>

                {/* Свежесгенерированная ссылка */}
                {generatedInviteUrl && (
                  <div className="mt-3 p-3 rounded-lg bg-bg-secondary border border-accent/30 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-text-normal truncate">
                      {generatedInviteUrl}
                    </span>
                    <button
                      onClick={() => handleCopyLink(generatedInviteUrl, 'fresh')}
                      className="shrink-0 flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium bg-accent text-white hover:opacity-90 transition"
                    >
                      {copiedToken === 'fresh' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Копировать</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Список активных инвайтов */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Активные ссылки-приглашения ({invites.length})
                </h4>

                {invites.length === 0 ? (
                  <div className="text-center py-6 text-text-muted text-xs bg-bg-primary rounded-xl border border-border-subtle">
                    Нет активных приглашений. Сгенерируйте новое выше.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {invites.map((invite) => {
                      const fullUrl = `${window.location.origin}${import.meta.env.BASE_URL}#invite=${invite.token}`;
                      const isCopied = copiedToken === invite.id;
                      const roleConfig = ROLE_INFO[invite.role] || ROLE_INFO.editor;

                      return (
                        <div
                          key={invite.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-bg-primary border border-border-subtle text-xs gap-3"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-medium border ${roleConfig.badgeClass}`}
                              >
                                {roleConfig.label}
                              </span>
                              <span className="text-[11px] text-text-muted truncate">
                                Токен: {invite.token.slice(0, 10)}...
                              </span>
                            </div>
                            <span className="text-[11px] text-text-muted">
                              Действует до:{' '}
                              {new Date(invite.expires_at).toLocaleDateString('ru-RU')}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleCopyLink(fullUrl, invite.id)}
                              title="Скопировать ссылку"
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-bg-secondary hover:bg-bg-hover text-text-normal border border-border-subtle transition"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-accent" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{isCopied ? 'Скопировано' : 'Копия'}</span>
                            </button>

                            <button
                              onClick={() => handleRevokeInvite(invite.id)}
                              title="Отозвать ссылку"
                              className="p-1 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: НАСТРОЙКИ ГРУППЫ */}
          {activeTab === 'settings' && currentGroup && (
            <div className="space-y-6">
              <form onSubmit={handleSaveSettingsSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1.5">
                    Иконка группы
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {GROUP_ICONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setEditIcon(emoji)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg border transition ${
                          editIcon === emoji
                            ? 'bg-accent/20 border-accent scale-105'
                            : 'bg-bg-primary border-border-subtle hover:bg-bg-hover'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1.5">
                    Название группы
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={!canManageGroup}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent disabled:opacity-60"
                  />
                </div>

                {/* Настройка тега группы */}
                <div className="p-3.5 rounded-xl bg-bg-secondary/60 border border-border-subtle space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-xs font-semibold text-text-normal">
                        Тег группы
                      </label>
                      <p className="text-[11px] text-text-muted">
                        Короткий тег (2–6 символов: A-Z, 0-9, /, ^, *, -), отображаемый у названия группы и участников без квадратных скобок
                      </p>
                    </div>
                    {/* Live Preview тега */}
                    {editTag.trim() && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-text-muted">Превью:</span>
                        <span
                          className="text-[10px] font-mono font-normal px-2.5 py-0.5 rounded-lg shadow-xs backdrop-blur-xs select-none"
                          style={{
                            background: editTagBg || TAG_GRADIENT_PRESETS[0].gradient,
                            border: `2.5px solid ${extractBorderColor(editTagBg)}`,
                            color: '#ffffff',
                          }}
                        >
                          {editTag.trim().toUpperCase().replace(/[^A-Za-z0-9/^*-]/g, '')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-text-muted block mb-1">
                        Символы тега (2-6 символов: A-Z, 0-9, /, ^, *, -)
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="MIZU/1"
                        value={editTag}
                        onChange={(e) => setEditTag(sanitizeTagInput(e.target.value))}
                        disabled={!canManageGroup}
                        className="w-full text-xs font-mono font-normal px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] text-text-muted block mb-1">
                        Градиент / полупрозрачный фон (tag_bg)
                      </span>
                      <input
                        type="text"
                        placeholder="linear-gradient(...) или #hex"
                        value={editTagBg}
                        onChange={(e) => setEditTagBg(e.target.value)}
                        disabled={!canManageGroup}
                        className="w-full text-xs font-mono px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent disabled:opacity-60"
                      />
                    </div>
                  </div>

                  {/* Быстрые пресеты градиентов с непрозрачной рамкой */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] text-text-muted block">Пресеты градиентов:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {TAG_GRADIENT_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setEditTagBg(preset.gradient)}
                          className={`text-[10px] px-2.5 py-1 rounded-md font-normal text-white transition hover:scale-105 ${
                            editTagBg === preset.gradient ? 'ring-2 ring-accent' : ''
                          }`}
                          style={{
                            background: preset.gradient,
                            border: `2.5px solid ${preset.border}`,
                          }}
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1.5">
                    Описание
                  </label>
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    disabled={!canManageGroup}
                    rows={2}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent disabled:opacity-60 resize-none"
                    placeholder="Пара слов о целях и материалах группы..."
                  />
                </div>

                {/* Режим доступа и приглашений (3 режима) */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-text-normal">
                    Режим доступа и приглашений
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={!canManageGroup}
                      onClick={() => setEditInviteMode('link')}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        editInviteMode === 'link'
                          ? 'bg-accent/15 border-accent text-accent'
                          : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                        <LinkIcon className="w-3.5 h-3.5 text-accent" />
                        <span>По ссылке / инвайту</span>
                      </div>
                      <span className="text-[10px] text-text-muted">
                        Вход только по персональным ссылкам-приглашениям или токену
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canManageGroup}
                      onClick={() => setEditInviteMode('request')}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        editInviteMode === 'request'
                          ? 'bg-accent/15 border-accent text-accent'
                          : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                        <Users className="w-3.5 h-3.5 text-accent" />
                        <span>Запрос на вступление</span>
                      </div>
                      <span className="text-[10px] text-text-muted">
                        Любой пользователь может подать заявку, администраторы подтверждают
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canManageGroup}
                      onClick={() => setEditInviteMode('open')}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        editInviteMode === 'open'
                          ? 'bg-accent/15 border-accent text-accent'
                          : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                        <Globe className="w-3.5 h-3.5 text-accent" />
                        <span>Свободный доступ</span>
                      </div>
                      <span className="text-[10px] text-text-muted">
                        Любой пользователь может вступить в один клик без подтверждения
                      </span>
                    </button>
                  </div>
                </div>

                {/* Детальные настройки приватности */}
                <div className="p-3.5 rounded-xl bg-bg-primary border border-border-subtle space-y-3">
                  <h5 className="text-xs font-semibold text-text-normal">Настройки приватности и видимости</h5>

                  {/* is_public: отображать группу в каталоге публичных групп */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-text-normal">Отображать в публичном каталоге (is_public)</div>
                      <div className="text-[11px] text-text-muted">
                        Группа появится в каталоге публичных групп и витрине сообщества Mizu
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={editIsPublic}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setEditIsPublic(val);
                        setEditIsPrivate(!val);
                      }}
                      disabled={!canManageGroup}
                      className="w-4 h-4 rounded text-accent accent-accent cursor-pointer disabled:opacity-50"
                    />
                  </div>

                  {/* show_tag_on_members: отображать тег группы рядом с никами участников */}
                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                    <div>
                      <div className="text-xs font-medium text-text-normal">Тег группы у участников (show_tag_on_members)</div>
                      <div className="text-[11px] text-text-muted">
                        Отображать бейдж тега группы рядом с никнеймами участников
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={editShowTagOnMembers}
                      onChange={(e) => setEditShowTagOnMembers(e.target.checked)}
                      disabled={!canManageGroup}
                      className="w-4 h-4 rounded text-accent accent-accent cursor-pointer disabled:opacity-50"
                    />
                  </div>

                  {/* show_members_list: показывать список участников на странице группы */}
                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                    <div>
                      <div className="text-xs font-medium text-text-normal">Список участников на странице (show_members_list)</div>
                      <div className="text-[11px] text-text-muted">
                        Разрешить гостям и читателям просматривать список участников на странице группы
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={editShowMembersList}
                      onChange={(e) => setEditShowMembersList(e.target.checked)}
                      disabled={!canManageGroup}
                      className="w-4 h-4 rounded text-accent accent-accent cursor-pointer disabled:opacity-50"
                    />
                  </div>
                </div>

                {canManageGroup && (
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSavingSettings}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                    >
                      {isSavingSettings && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Сохранить изменения</span>
                    </button>
                  </div>
                )}
              </form>

              {/* Опасная зона */}
              <div className="pt-4 border-t border-border-subtle space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-red-400">
                  Опасная зона
                </h4>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={handleLeaveGroup}
                    className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-border-subtle text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Покинуть группу</span>
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={handleDeleteGroup}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Удалить группу навсегда</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: СОЗДАНИЕ НОВОЙ ГРУППЫ */}
          {activeTab === 'create' && (
            <form onSubmit={handleCreateGroupSubmit} className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-text-normal mb-1">
                  Создать новую команду или воркспейс
                </h4>
                <p className="text-xs text-text-muted">
                  Группа позволяет делиться заметками, темами оформления и канбан-задачами.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1.5">
                  Иконка группы
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {GROUP_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewGroupIcon(emoji)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg border transition ${
                        newGroupIcon === emoji
                          ? 'bg-accent/20 border-accent scale-105'
                          : 'bg-bg-primary border-border-subtle hover:bg-bg-hover'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1.5">
                  Название группы <span className="text-accent">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  placeholder="например, Frontend Core, Дизайн-клуб (от 6 символов)..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                />
              </div>

              {/* Тег группы */}
              <div className="p-3.5 rounded-xl bg-bg-secondary/60 border border-border-subtle space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-semibold text-text-normal">
                      Тег группы (опционально)
                    </label>
                    <p className="text-[11px] text-text-muted">
                      Короткий тег (2–6 символов: A-Z, 0-9, /, ^, *, -), отображаемый у названия группы и участников без квадратных скобок
                    </p>
                  </div>
                  {newGroupTag.trim() && (
                    <span
                      className="text-[10px] font-mono font-normal px-2.5 py-0.5 rounded-lg shadow-xs backdrop-blur-xs select-none"
                      style={{
                        background: newGroupTagBg || TAG_GRADIENT_PRESETS[0].gradient,
                        border: `2.5px solid ${extractBorderColor(newGroupTagBg)}`,
                        color: '#ffffff',
                      }}
                    >
                      {newGroupTag.trim().toUpperCase().replace(/[^A-Za-z0-9/^*-]/g, '')}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-text-muted block mb-1">
                      Символы тега (2-6 символов: A-Z, 0-9, /, ^, *, -)
                    </span>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="CORE^1"
                      value={newGroupTag}
                      onChange={(e) => setNewGroupTag(sanitizeTagInput(e.target.value))}
                      className="w-full text-xs font-mono font-normal px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <span className="text-[11px] text-text-muted block mb-1">
                      Градиент / полупрозрачный фон (tag_bg)
                    </span>
                    <input
                      type="text"
                      placeholder="linear-gradient(...) или #hex"
                      value={newGroupTagBg}
                      onChange={(e) => setNewGroupTagBg(e.target.value)}
                      className="w-full text-xs font-mono px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                {/* Быстрые пресеты градиентов с непрозрачной рамкой */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] text-text-muted block">Пресеты градиентов:</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {TAG_GRADIENT_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setNewGroupTagBg(preset.gradient)}
                        className={`text-[10px] px-2.5 py-1 rounded-md font-normal text-white transition hover:scale-105 ${
                          newGroupTagBg === preset.gradient ? 'ring-2 ring-accent' : ''
                        }`}
                        style={{
                          background: preset.gradient,
                          border: `2.5px solid ${preset.border}`,
                        }}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1.5">
                  URL-идентификатор (slug, опционально)
                </label>
                <input
                  type="text"
                  placeholder="my-team"
                  value={newGroupSlug}
                  onChange={(e) => setNewGroupSlug(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1.5">
                  Краткое описание (опционально)
                </label>
                <textarea
                  rows={2}
                  placeholder="О чем этот воркспейс..."
                  value={newGroupDescription}
                  onChange={(e) => setNewGroupDescription(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent resize-none"
                />
              </div>

              {/* Режим доступа при создании */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-text-normal">
                  Режим доступа
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewGroupInviteMode('link')}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      newGroupInviteMode === 'link'
                        ? 'bg-accent/15 border-accent text-accent'
                        : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                      <LinkIcon className="w-3.5 h-3.5 text-accent" />
                      <span>По ссылке</span>
                    </div>
                    <span className="text-[10px] text-text-muted">
                      Вход по инвайт-ссылкам
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewGroupInviteMode('request')}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      newGroupInviteMode === 'request'
                        ? 'bg-accent/15 border-accent text-accent'
                        : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                      <Users className="w-3.5 h-3.5 text-accent" />
                      <span>По заявкам</span>
                    </div>
                    <span className="text-[10px] text-text-muted">
                      Подтверждение заявок
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewGroupInviteMode('open')}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      newGroupInviteMode === 'open'
                        ? 'bg-accent/15 border-accent text-accent'
                        : 'bg-bg-primary border-border-subtle hover:bg-bg-hover text-text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 text-xs font-semibold text-text-normal">
                      <Globe className="w-3.5 h-3.5 text-accent" />
                      <span>Открытый вход</span>
                    </div>
                    <span className="text-[10px] text-text-muted">
                      Вход в один клик
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-bg-primary border border-border-subtle">
                <div>
                  <div className="text-xs font-medium text-text-normal">Отображать в публичном каталоге</div>
                  <div className="text-[11px] text-text-muted">
                    Группа появится в каталоге публичных групп сообщества
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={newGroupIsPublic}
                  onChange={(e) => setNewGroupIsPublic(e.target.checked)}
                  className="w-4 h-4 rounded text-accent accent-accent cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                {currentGroup && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('members')}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
                  >
                    Отмена
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmittingCreate || !newGroupName.trim()}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                >
                  {isSubmittingCreate && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Создать группу</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Нижний колонтитул */}
        <div className="px-6 py-3 border-t border-border-subtle bg-bg-secondary/70 flex items-center justify-between text-xs text-text-muted">
          <span className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-accent" />
            <span className="text-[11px]">Mizu Community Workspaces</span>
            <button
              type="button"
              onClick={handleCopySql}
              className="text-[10px] text-accent hover:underline flex items-center gap-1 font-medium ml-1"
              title="Скопировать SQL для применения в Supabase Dashboard"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedSql ? 'SQL скопирован!' : 'SQL для Supabase'}</span>
            </button>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-bg-hover hover:bg-bg-secondary text-text-normal border border-border-subtle font-medium transition text-xs"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
export default GroupSettingsModal;
