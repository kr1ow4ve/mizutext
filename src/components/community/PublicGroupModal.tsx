import { publicUrl } from '../../lib/publicUrl';
import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Users,
  FileText,
  Palette,
  ShieldCheck,
  Shield,
  Edit3,
  Eye,
  Lock,
  Check,
  ArrowLeft,
  Loader2,
  Share2,
  BookOpen,
  Calendar,
  UserPlus,
  Kanban,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { groupsService } from '../../services/groupsService';
import { notesService } from '../../services/notesService';
import { useAuthStore } from '../../store/useAuthStore';
import { useGroupStore } from '../../store/useGroupStore';
import { useNotesStore } from '../../store/useNotesStore';
import { MarkdownViewer } from '../common/MarkdownViewer';
import { UserProfileModal } from './UserProfileModal';
import { GroupKanban } from './GroupKanban';
import { extractBorderColor, TAG_GRADIENT_PRESETS } from './GroupSettingsModal';
import type { Group, GroupMember, SharedTheme } from '../../types/community';
import type { Note } from '../../types/note';

export interface PublicGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId?: string | null;
  groupSlug?: string | null;
  initialGroup?: Group | null;
  onJoinSuccess?: (group: Group) => void;
  onOpenGroupWorkspace?: (groupId: string) => void;
}

const FRAME_PRESETS: Record<
  string,
  {
    borderClass: string;
    badgeClass: string;
    glowClass: string;
    name: string;
  }
> = {
  neon_cyber: {
    borderClass: 'border-cyan-500/80 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.45)] ring-2 ring-cyan-400/50',
    badgeClass: 'border border-cyan-500/60 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.35)]',
    glowClass: 'from-cyan-600/30 via-blue-600/20 to-transparent',
    name: 'Neon Cyber',
  },
  obsidian_glass: {
    borderClass: 'border-white/20 bg-white/5 backdrop-blur-md text-zinc-100 shadow-md ring-1 ring-white/10',
    badgeClass: 'border border-white/20 bg-white/10 backdrop-blur-md text-zinc-200 shadow-sm',
    glowClass: 'from-zinc-700/40 via-zinc-800/20 to-transparent',
    name: 'Obsidian Glass',
  },
  solar_flare: {
    borderClass:
      'border-amber-500/80 bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-yellow-500/20 shadow-[0_0_15px_rgba(245,158,11,0.45)] ring-2 ring-amber-400/50',
    badgeClass: 'border border-amber-500/60 bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300',
    glowClass: 'from-amber-600/30 via-orange-600/20 to-transparent',
    name: 'Solar Flare',
  },
  amethyst_glow: {
    borderClass:
      'border-purple-500/80 bg-purple-500/10 shadow-[0_0_15px_rgba(168,85,247,0.45)] ring-2 ring-purple-400/50',
    badgeClass: 'border border-purple-500/60 bg-purple-500/15 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.35)]',
    glowClass: 'from-purple-600/30 via-indigo-600/20 to-transparent',
    name: 'Amethyst Glow',
  },
  emerald_zen: {
    borderClass: 'border-emerald-500/70 bg-emerald-500/10 shadow-[0_0_12px_rgba(16,185,129,0.35)] ring-2 ring-emerald-400/40',
    badgeClass: 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    glowClass: 'from-emerald-600/30 via-teal-600/20 to-transparent',
    name: 'Emerald Zen',
  },
  pixel_retro: {
    borderClass: 'border-2 border-dashed border-pink-500 bg-pink-500/10 font-mono shadow-[0_0_12px_rgba(236,72,153,0.35)]',
    badgeClass: 'border-2 border-dashed border-pink-500 bg-pink-500/15 text-pink-400 font-mono',
    glowClass: 'from-pink-600/30 via-rose-600/20 to-transparent',
    name: 'Pixel Retro',
  },
};

const MEMBER_ROLES: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  owner: {
    label: 'Mizu',
    icon: (props) => <img src={publicUrl("/mizu-role-icon.png")} alt="Mizu" className={`${props.className || 'w-3.5 h-3.5'} object-contain inline-block`} />,
    className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  admin: {
    label: 'Админ',
    icon: ShieldCheck,
    className: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  },
  moderator: {
    label: 'Модератор',
    icon: Shield,
    className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  },
  helper: {
    label: 'Помощник',
    icon: Edit3,
    className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  },
  member: {
    label: 'Участник',
    icon: Eye,
    className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  },
  editor: {
    label: 'Редактор',
    icon: Edit3,
    className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  },
  viewer: {
    label: 'Читатель',
    icon: Eye,
    className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  },
};

export const PublicGroupModal: React.FC<PublicGroupModalProps> = ({
  isOpen,
  onClose,
  groupId,
  groupSlug,
  initialGroup,
  onJoinSuccess,
  onOpenGroupWorkspace,
}) => {
  const currentAuthUser = useAuthStore((s) => s.user);
  const setActiveGroupId = useGroupStore((s) => s.setActiveGroupId);

  const [group, setGroup] = useState<Group | null>(initialGroup || null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [publicNotes, setPublicNotes] = useState<Note[]>([]);
  const [groupThemes, setGroupThemes] = useState<SharedTheme[]>([]);
  const [privateNotesCount, setPrivateNotesCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [catalogGroups, setCatalogGroups] = useState<Group[]>([]);
  const [catalogSearch, setCatalogSearch] = useState<string>('');

  // Состояние чтения публичной заметки
  const [activeReadingNote, setActiveReadingNote] = useState<Note | null>(null);

  // Инвайт-код для закрытых пространств
  const [inviteInput, setInviteInput] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Кнопки действий
  const [joining, setJoining] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Просмотр профиля участника
  const [profileModalUserId, setProfileModalUserId] = useState<string | null>(null);

  // Канбан-доска группы и список участников
  const [isKanbanView, setIsKanbanView] = useState(false);
  const [showMembersList, setShowMembersList] = useState(false);

  // Escape для закрытия
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeReadingNote) {
          setActiveReadingNote(null);
        } else if (isKanbanView) {
          setIsKanbanView(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose, activeReadingNote, isKanbanView]);

  // Загрузка данных витрины группы
  const loadGroupShowcase = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    setActiveReadingNote(null);
    setIsKanbanView(false);
    setInviteError(null);

    try {
      let resolvedGroup: Group | null = initialGroup || null;

      // Всегда загружаем каталог публичных групп, чтобы он был доступен при переключении
      try {
        const allPublic = await groupsService.fetchAllPublicGroups();
        setCatalogGroups(allPublic);
      } catch {
        // ignore
      }

      // 1. Находим группу по ID или slug
      if (!resolvedGroup && (groupId || groupSlug)) {
        try {
          let query = supabase.from('groups').select('*');
          if (groupId) {
            query = query.eq('id', groupId);
          } else if (groupSlug) {
            query = query.eq('slug', groupSlug);
          }
          const { data, error } = await query.maybeSingle();
          if (!error && data) {
            resolvedGroup = data as Group;
          }
        } catch {
          // ignore
        }

        if (!resolvedGroup && groupId) {
          resolvedGroup = await groupsService.fetchGroupById(groupId);
        }
      }

      setGroup(resolvedGroup);

      if (resolvedGroup) {
        const gid = resolvedGroup.id;

        // 2. Загружаем участников группы
        try {
          const membersList = await groupsService.fetchGroupMembers(gid);
          setMembers(membersList);
        } catch {
          setMembers([]);
        }

        // 3. Загружаем заметки группы (база знаний публичной группы)
        try {
          let fetched = await notesService.fetchNotesByGroupId(gid);
          if (fetched.length === 0) {
            // Фолбек на локальные заметки группы из хранилища
            const localNotes = useNotesStore.getState().notes.filter(
              (n: Note) => n.group_id === gid && !n.is_deleted
            );
            if (localNotes.length > 0) {
              fetched = localNotes;
            }
          }
          setPublicNotes(fetched);

          // 4. Оцениваем скрытые приватные заметки для информативности
          try {
            const { count } = await supabase
              .from('notes')
              .select('id', { count: 'exact', head: true })
              .eq('group_id', gid)
              .eq('is_deleted', false)
              .eq('is_public', false);

            setPrivateNotesCount(count || 0);
          } catch {
            setPrivateNotesCount(0);
          }
        } catch {
          const localNotes = useNotesStore.getState().notes.filter(
            (n: Note) => n.group_id === gid && !n.is_deleted
          );
          setPublicNotes(localNotes);
        }

        // 5. Загружаем темы, закрепленные за группой
        try {
          const { data: thmData } = await supabase
            .from('shared_themes')
            .select('*')
            .eq('group_id', gid);

          if (thmData) {
            setGroupThemes(thmData as SharedTheme[]);
          }
        } catch {
          setGroupThemes([]);
        }
      }
    } catch (e) {
      console.warn('[PublicGroupModal] Error loading group showcase:', e);
    } finally {
      setLoading(false);
    }
  }, [isOpen, groupId, groupSlug, initialGroup]);

  const selectGroupFromCatalog = async (targetGroup: Group) => {
    setGroup(targetGroup);
    setLoading(true);
    const gid = targetGroup.id;
    try {
      const membersList = await groupsService.fetchGroupMembers(gid);
      setMembers(membersList);
    } catch {
      setMembers([]);
    }
    try {
      let fetched = await notesService.fetchNotesByGroupId(gid);
      if (fetched.length === 0) {
        const localNotes = useNotesStore.getState().notes.filter(
          (n: Note) => n.group_id === gid && !n.is_deleted
        );
        if (localNotes.length > 0) fetched = localNotes;
      }
      setPublicNotes(fetched);
    } catch {
      const localNotes = useNotesStore.getState().notes.filter(
        (n: Note) => n.group_id === gid && !n.is_deleted
      );
      setPublicNotes(localNotes);
    }
    try {
      const { count } = await supabase
        .from('notes')
        .select('id', { count: 'exact', head: true })
        .eq('group_id', gid)
        .eq('is_deleted', false)
        .neq('is_public', true);
      setPrivateNotesCount(count || 0);
    } catch {
      setPrivateNotesCount(0);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      if (!groupId && !groupSlug && !initialGroup) {
        setGroup(null);
      }
      loadGroupShowcase();
    }
  }, [isOpen, groupId, groupSlug, initialGroup, loadGroupShowcase]);

  if (!isOpen) return null;

  // Стиль рамки группы
  const framePresetKey = group?.frame_style || 'neon_cyber';
  const frameDef = FRAME_PRESETS[framePresetKey] || FRAME_PRESETS.neon_cyber;

  // Проверка членства текущего пользователя
  const isMember = Boolean(
    currentAuthUser?.id && members.some((m) => m.user_id === currentAuthUser.id)
  );

  // Копирование ссылки на публичную витрину
  const handleCopyLink = () => {
    if (!group) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}${import.meta.env.BASE_URL}#group=${group.slug || group.id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  // Вступление в открытую группу
  const handleJoinGroup = async () => {
    if (!group) return;
    if (!currentAuthUser) {
      alert('Пожалуйста, авторизуйтесь в Mizu, чтобы вступить в группу.');
      return;
    }

    setJoining(true);
    try {
      await groupsService.joinOpenGroup(group.id, currentAuthUser.id);
      await loadGroupShowcase();

      if (onJoinSuccess) {
        onJoinSuccess(group);
      }
    } catch (err) {
      console.error('[PublicGroupModal] Error joining group:', err);
    } finally {
      setJoining(false);
    }
  };

  // Подача заявки на вступление (режим заявок)
  const handleRequestToJoin = async () => {
    if (!group) return;
    if (!currentAuthUser) {
      alert('Пожалуйста, авторизуйтесь в Mizu, чтобы подать заявку на вступление.');
      return;
    }

    setJoining(true);
    try {
      await groupsService.requestToJoinGroup(group.id, currentAuthUser.id);
      setRequestSent(true);
    } catch (err) {
      console.error('[PublicGroupModal] Error requesting to join:', err);
    } finally {
      setJoining(false);
    }
  };

  // Вступление по токену инвайта
  const handleJoinByInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setInviteError(null);
    setJoining(true);

    try {
      const res = await groupsService.acceptInvite(inviteInput.trim());
      if (res?.group) {
        setGroup(res.group);
        await loadGroupShowcase();
        if (onJoinSuccess) onJoinSuccess(res.group);
      }
    } catch (err: any) {
      setInviteError(err?.message || 'Не удалось принять приглашение');
    } finally {
      setJoining(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
        onClick={onClose}
      >
        <div
          className="w-full max-w-3xl bg-bg-elevated border border-border-subtle rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-text-normal relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Верхний декоративный баннер группы */}
          <div
            className={`h-36 w-full ${
              group
                ? `bg-gradient-to-r ${frameDef.glowClass} bg-bg-elevated/50`
                : 'bg-gradient-to-r from-accent/25 via-accent/10 to-bg-secondary/40'
            } relative flex items-start justify-between p-4 border-b border-border-subtle`}
          >
            <div className="flex items-center gap-2">
              {group && (
                <button
                  type="button"
                  onClick={async () => {
                    setGroup(null);
                    if (catalogGroups.length === 0) {
                      try {
                        const all = await groupsService.fetchAllPublicGroups();
                        setCatalogGroups(all);
                      } catch {
                        // ignore
                      }
                    }
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-medium bg-bg-elevated/80 hover:bg-bg-elevated text-text-normal border border-border-subtle transition backdrop-blur-md shadow-xs"
                  title="Вернуться к каталогу групп"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Все группы</span>
                </button>
              )}
              <span
                className={`px-3 py-1 rounded-xl text-xs font-semibold backdrop-blur-md shadow-xs ${
                  group
                    ? group.is_private
                      ? 'bg-bg-elevated/90 text-text-muted border border-border-subtle'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-bg-elevated/90 text-text-normal border border-border-subtle'
                }`}
              >
                {group ? (group.is_private ? '🔒 Приватная группа' : '🌐 Публичная витрина') : '🌐 Каталог публичных групп'}
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-bg-elevated/80 hover:bg-bg-elevated text-text-muted hover:text-text-normal border border-border-subtle transition backdrop-blur-md shadow-xs"
              title="Закрыть"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Тело модалки */}
          <div className="px-6 pb-6 pt-0 overflow-y-auto flex-1 space-y-6">
            {loading ? (
              <div className="py-20 text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" />
                <p className="text-xs text-text-muted">Загрузка витрины сообщества...</p>
              </div>
            ) : !group ? (
              catalogGroups.length > 0 ? (
                <div className="pt-4 space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
                    <div>
                      <h3 className="text-sm font-bold text-text-normal flex items-center gap-2">
                        <Users className="w-4 h-4 text-accent" />
                        <span>Открытые группы сообщества</span>
                      </h3>
                      <p className="text-xs text-text-muted">
                        Выберите группу для просмотра публичных заметок или вступления
                      </p>
                    </div>
                    <div className="w-full sm:w-64">
                      <input
                        type="text"
                        placeholder="Поиск по названию или тегу..."
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        className="w-full text-xs px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-text-normal focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {catalogGroups
                      .filter((g) => {
                        if (!catalogSearch.trim()) return true;
                        const q = catalogSearch.toLowerCase();
                        return (
                          g.name.toLowerCase().includes(q) ||
                          (g.tag && g.tag.toLowerCase().includes(q)) ||
                          (g.description && g.description.toLowerCase().includes(q))
                        );
                      })
                      .map((grp) => {
                        const grpFrame =
                          FRAME_PRESETS[grp.frame_style || 'neon_cyber'] || FRAME_PRESETS.neon_cyber;
                        return (
                          <div
                            key={grp.id}
                            className="flex flex-col justify-between p-4 rounded-xl bg-bg-primary border border-border-subtle hover:border-accent/40 transition group hover:shadow-md"
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${grpFrame.borderClass}`}
                                >
                                  {grp.icon || '👥'}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <span className="font-semibold text-xs text-text-normal truncate">
                                      {grp.name}
                                    </span>
                                    {grp.tag && (
                                      <span
                                        className="text-[9px] font-mono font-normal px-1.5 py-0.5 rounded-md shrink-0 shadow-xs backdrop-blur-xs select-none"
                                        style={{
                                          background: grp.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                                          border: `2.5px solid ${extractBorderColor(grp.tag_bg)}`,
                                          color: '#ffffff',
                                        }}
                                      >
                                        {grp.tag.replace(/[\[\]]/g, '')}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-text-muted block truncate">
                                    @{grp.slug}
                                  </span>
                                </div>
                              </div>
                              {grp.description && (
                                <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                                  {grp.description}
                                </p>
                              )}
                            </div>

                            <div className="pt-3 mt-3 border-t border-border-subtle/60 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => selectGroupFromCatalog(grp)}
                                className="w-full py-1.5 px-3 rounded-lg bg-accent text-white hover:opacity-90 text-xs font-medium transition shadow-xs text-center"
                              >
                                Подробнее
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-800 mx-auto flex items-center justify-center text-accent">
                    <Users className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-text-normal">Каталог открытых групп</h3>
                  <p className="text-xs text-text-muted max-w-sm mx-auto">
                    В сообществе пока нет общедоступных групп либо они синхронизируются с базой данных.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => loadGroupShowcase()}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-bg-secondary hover:bg-bg-hover text-text-normal border border-border-subtle transition shadow-xs"
                    >
                      Обновить список
                    </button>
                  </div>
                </div>
              )
            ) : activeReadingNote ? (
              /* Режим чтения отдельной публичной заметки */
              <div className="pt-4 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setActiveReadingNote(null)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs font-medium border border-border-subtle transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад к списку материалов</span>
                  </button>

                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60 font-mono text-[11px]">
                      Только чтение
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-text-normal">{activeReadingNote.title}</h2>
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      Обновлено {new Date(activeReadingNote.updated_at).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                </div>

                {/* Рендеринг контента заметки */}
                <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle max-h-[50vh] overflow-y-auto">
                  <MarkdownViewer content={activeReadingNote.content || ''} showModeToggle={true} />
                </div>
              </div>
            ) : isKanbanView ? (
              /* Режим просмотра Канбан-доски группы */
              <div className="pt-4 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setIsKanbanView(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs font-medium border border-border-subtle transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад к информации о группе</span>
                  </button>

                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <span className="px-2.5 py-1 rounded-lg bg-accent/15 text-accent border border-accent/25 font-mono text-[11px] flex items-center gap-1.5 font-medium">
                      <Kanban className="w-3.5 h-3.5" />
                      <span>Канбан-доска группы</span>
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-bg-primary border border-border-subtle max-h-[60vh] overflow-y-auto">
                  <GroupKanban
                    groupId={group.id}
                    readOnly={!isMember}
                    onOpenUserProfile={(userId) => setProfileModalUserId(userId)}
                  />
                </div>
              </div>
            ) : (
              <>
                {/* Шапка группы: Аватар + Тег + Название + Кнопки */}
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 -mt-10 relative z-10">
                  <div className="flex items-end gap-3.5">
                    {/* Аватар группы с рамкой */}
                    <div
                      className={`w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold select-none transition-all duration-200 ${frameDef.borderClass}`}
                    >
                      {group.icon || '👥'}
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-xl font-extrabold text-text-normal">{group.name}</h1>
                        {/* Тег группы строго справа */}
                        {group.tag && (
                          <span
                            className="px-2.5 py-0.5 rounded-lg font-mono font-normal text-xs uppercase tracking-wider shadow-xs backdrop-blur-xs select-none"
                            style={{
                              background: group.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                              border: `2.5px solid ${extractBorderColor(group.tag_bg)}`,
                              color: '#ffffff',
                            }}
                          >
                            {group.tag.replace(/[\[\]]/g, '')}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-text-muted line-clamp-2 max-w-md leading-relaxed">
                        {group.description || 'Общее рабочее пространство и база знаний в Mizu'}
                      </p>
                    </div>
                  </div>

                  {/* Кнопки действий: Вступить / Скопировать ссылку */}
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3 py-2 rounded-xl bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal border border-border-subtle text-xs font-medium transition flex items-center justify-center gap-1.5 shadow-sm"
                      title="Скопировать ссылку на группу"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Ссылка</span>
                        </>
                      )}
                    </button>

                    {isMember ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenGroupWorkspace) {
                            onClose();
                            onOpenGroupWorkspace(group.id);
                          } else {
                            setActiveGroupId(group.id);
                            onClose();
                          }
                        }}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-semibold hover:bg-emerald-500/30 transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Вы участник • Открыть</span>
                      </button>
                    ) : (group.invite_mode === 'open' || !group.is_private) ? (
                      <button
                        type="button"
                        onClick={handleJoinGroup}
                        disabled={joining}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
                      >
                        {joining ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Вступление...</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Вступить в группу</span>
                          </>
                        )}
                      </button>
                    ) : group.invite_mode === 'request' ? (
                      <button
                        type="button"
                        onClick={handleRequestToJoin}
                        disabled={joining || requestSent}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
                      >
                        {requestSent ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Заявка отправлена</span>
                          </>
                        ) : joining ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Отправка...</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Подать заявку</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-medium border border-zinc-700/60 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>По инвайту</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Полоса счетчиков активности */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-bg-primary border border-border-subtle text-center text-xs">
                  <div className="flex items-center justify-center gap-2">
                    <Users className="w-4 h-4 text-accent" />
                    <div>
                      <span className="font-bold text-text-normal">{members.length}</span>{' '}
                      <span className="text-text-muted">участников</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2 border-x border-border-subtle">
                    <FileText className="w-4 h-4 text-sky-400" />
                    <div>
                      <span className="font-bold text-text-normal">{publicNotes.length}</span>{' '}
                      <span className="text-text-muted">публ. заметок</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <Palette className="w-4 h-4 text-emerald-400" />
                    <div>
                      <span className="font-bold text-text-normal">{groupThemes.length}</span>{' '}
                      <span className="text-text-muted">тем</span>
                    </div>
                  </div>
                </div>

                {/* Если группа приватная — плашка и поле инвайт-кода */}
                {group.is_private && !isMember && (
                  <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-700/60 space-y-3">
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                      <Lock className="w-4 h-4" />
                      <span>Это приватное пространство группы</span>
                    </div>
                    <p className="text-xs text-text-muted leading-relaxed">
                      Материалы, Kanban-задачи и заметки доступны только после вступления по
                      приглашению. Если вам отправили инвайт-ссылку или токен, введите его ниже:
                    </p>
                    <form onSubmit={handleJoinByInvite} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Вставьте токен приглашения..."
                        value={inviteInput}
                        onChange={(e) => setInviteInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-bg-primary border border-border-subtle text-xs text-text-normal outline-none focus:border-accent font-mono"
                      />
                      <button
                        type="submit"
                        disabled={joining || !inviteInput.trim()}
                        className="px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition disabled:opacity-50 shrink-0"
                      >
                        Присоединиться
                      </button>
                    </form>
                    {inviteError && <p className="text-xs text-red-400">{inviteError}</p>}
                  </div>
                )}

                {/* Основное разделение: Публичные заметки (слева) и Команда группы (справа) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Колонка 1 & 2: Публичные заметки */}
                  <div className="md:col-span-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-text-normal uppercase tracking-wider">
                        <BookOpen className="w-4 h-4 text-accent" />
                        <span>Публичные материалы & База Знаний</span>
                      </div>
                      <span className="text-[11px] text-text-muted">
                        Доступно для чтения всем
                      </span>
                    </div>

                    {publicNotes.length === 0 ? (
                      <div className="py-8 px-4 rounded-xl bg-bg-primary border border-border-subtle text-center space-y-2">
                        <FileText className="w-7 h-7 mx-auto text-text-muted/60" />
                        <p className="text-xs text-text-muted">
                          В этой группе пока нет открытых публичных заметок
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {publicNotes.map((note) => (
                          <div
                            key={note.id}
                            onClick={() => setActiveReadingNote(note)}
                            className="p-3.5 rounded-xl bg-bg-primary border border-border-subtle hover:border-accent/40 cursor-pointer transition space-y-1.5 shadow-xs group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-text-normal group-hover:text-accent transition truncate">
                                {note.title}
                              </span>
                              <span className="text-[11px] text-text-muted shrink-0 flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                <span>Читать</span>
                              </span>
                            </div>

                            {/* Сниппет контента */}
                            <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                              {note.content
                                ? note.content
                                    .replace(/^[#\s]+[^\n]+/m, '')
                                    .replace(/[#*`_~]/g, '')
                                    .trim()
                                : 'Нет текстового содержимого...'}
                            </p>

                            {/* Теги заметки */}
                            {Array.isArray(note.tags) && note.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {note.tags.map((tg, idx) => (
                                  <span
                                    key={idx}
                                    className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-800/80 text-zinc-400 border border-zinc-700/50"
                                  >
                                    #{tg}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Защита приватности: уведомление о скрытых приватных заметках */}
                    <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-400">
                      <Lock className="w-4 h-4 text-zinc-500 shrink-0" />
                      <span>
                        {privateNotesCount > 0
                          ? `🔒 ${privateNotesCount} приватных заметок и внутренних канбан-задач скрыты RLS защитой.`
                          : '🔒 Приватные черновики, задачи и внутренние канбан-данные строго скрыты.'}
                      </span>
                    </div>
                  </div>

                  {/* Колонка 3: Канбан-доска группы (вместо отображения списка участников по умолчанию) */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-text-normal uppercase tracking-wider">
                      <Kanban className="w-4 h-4 text-accent" />
                      <span>Канбан-доска группы</span>
                    </div>

                    <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3 flex flex-col items-center text-center">
                      <div className="w-11 h-11 rounded-2xl bg-accent/15 text-accent border border-accent/25 flex items-center justify-center shadow-xs">
                        <Kanban className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-text-normal">
                          Задачи и канбан-доска
                        </div>
                        <p className="text-[11px] text-text-muted leading-relaxed">
                          Управление спринтами, рабочими задачами и отслеживание прогресса команды
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsKanbanView(true)}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-accent hover:bg-accent/90 text-white font-medium text-xs transition shadow-sm cursor-pointer"
                      >
                        <Kanban className="w-3.5 h-3.5" />
                        <span>Открыть Канбан</span>
                      </button>
                    </div>

                    {/* Дополнительный аккордеон списка участников */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowMembersList((prev) => !prev)}
                        className="w-full flex items-center justify-between p-2 rounded-lg bg-bg-primary/60 hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs transition border border-border-subtle"
                      >
                        <span className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-accent" />
                          <span>Участники группы ({members.length})</span>
                        </span>
                        {showMembersList ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {showMembersList && (
                        <div className="mt-2 p-2 rounded-xl bg-bg-primary border border-border-subtle space-y-2 max-h-48 overflow-y-auto">
                          {group.show_members_list === false && !isMember ? (
                            <p className="text-xs text-text-muted text-center py-3">
                              🔒 Список участников скрыт настройками приватности группы
                            </p>
                          ) : members.length === 0 ? (
                            <p className="text-xs text-text-muted text-center py-2">
                              Участники загружаются...
                            </p>
                          ) : (
                            members.map((m) => {
                              const rDef = MEMBER_ROLES[m.role] || MEMBER_ROLES.member || MEMBER_ROLES.viewer;
                              const RIcon = rDef.icon;
                              const profileData = m.profile;

                              return (
                                <div
                                  key={m.user_id}
                                  className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-bg-hover transition cursor-pointer group"
                                  onClick={() => setProfileModalUserId(m.user_id)}
                                  title="Посмотреть публичный профиль"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-6 h-6 rounded-md bg-accent/15 border border-accent/25 flex items-center justify-center font-bold text-[10px] text-text-normal shrink-0 overflow-hidden">
                                      {profileData?.avatar_url ? (
                                        <img
                                          src={profileData.avatar_url}
                                          alt={profileData.username || 'Avatar'}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <span>
                                          {profileData?.username?.charAt(0)?.toUpperCase() || '👤'}
                                        </span>
                                      )}
                                    </div>

                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-text-normal group-hover:text-accent transition truncate flex items-center gap-1.5">
                                        <span>
                                          {profileData?.display_name ||
                                            profileData?.username ||
                                            'Участник'}
                                        </span>
                                        {group.show_tag_on_members !== false && group.tag && (
                                          <span
                                            className="text-[9px] font-mono font-normal px-1.5 py-0.5 rounded-md shrink-0 shadow-xs backdrop-blur-xs select-none"
                                            style={{
                                              background: group.tag_bg || TAG_GRADIENT_PRESETS[0].gradient,
                                              border: `2.5px solid ${extractBorderColor(group.tag_bg)}`,
                                              color: '#ffffff',
                                            }}
                                          >
                                            {group.tag.replace(/[\[\]]/g, '')}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 border shrink-0 ${rDef.className}`}
                                  >
                                    <RIcon className="w-2.5 h-2.5" />
                                    <span>{rDef.label}</span>
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Темы оформления группы */}
                    {groupThemes.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-text-normal uppercase tracking-wider">
                          <Palette className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Темы группы</span>
                        </div>
                        <div className="space-y-1.5">
                          {groupThemes.map((thm) => (
                            <div
                              key={thm.id}
                              className="p-2 rounded-lg bg-bg-primary border border-border-subtle text-xs flex items-center justify-between gap-2"
                            >
                              <span className="font-medium text-text-normal truncate">
                                {thm.name}
                              </span>
                              <span className="text-[10px] text-text-muted font-mono">
                                ⬇ {thm.downloads || 0}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Модалка профиля участника при клике на команду */}
      {profileModalUserId && (
        <UserProfileModal
          isOpen={Boolean(profileModalUserId)}
          onClose={() => setProfileModalUserId(null)}
          userId={profileModalUserId}
          onOpenGroup={(_gid) => {
            setProfileModalUserId(null);
            // Если выбрана другая группа, можно переключить
          }}
        />
      )}
    </>
  );
};
