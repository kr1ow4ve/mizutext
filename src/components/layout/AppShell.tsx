import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  FileText,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  FolderInput,
  Upload,
  Download,
  Trash2,
  Sun,
  Moon,
  PanelLeft,
  PanelRight,
  PanelRightClose,
  LogIn,
  LogOut,
  ListTree,
  Link2,
  Hash,
  X,
  ChevronRight,
  ChevronDown,
  Settings,
  SlidersHorizontal,
  Search,
  Pin,
  PinOff,
  AlertTriangle,
  Columns2,
  CheckSquare,
  Table as TableIcon,
  Image as ImageIcon,
  BookOpen,
  Zap,
  Code2,
  Bell,
  Users,
  Kanban,
  Globe,
  Eye,
  MessageSquare,
  User as UserIcon,
  MoreHorizontal,
} from 'lucide-react';
import { useNotesStore } from '../../store/useNotesStore';
import { useBroadcastStore } from '../../store/useBroadcastStore';
import { BroadcastModal } from '../broadcast/BroadcastModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useGroupStore } from '../../store/useGroupStore';
import { AuthModal } from '../auth/AuthModal';
import { AccountModal } from '../account/AccountModal';
import { TasksModal, type TrackerTab } from '../tasks/TasksModal';
import { GlobalSearchModal } from '../search/GlobalSearchModal';
import {
  GroupSettingsModal,
  GroupKanban,
  UserProfileModal,
  PublicGroupModal,
  ReadOnlyBanner,
} from '../community';
import { AvatarWithFrame } from '../common/AvatarWithFrame';
import { getGroupPermissions } from '../../lib/permissions';
import type { FrameStyle, UserProfile, GroupMember } from '../../types/community';
import {
  applyAppearance,
  eventToCombo,
  THEME_PRESETS,
  THEME_GALLERY,
  useSettingsStore,
} from '../../store/useSettingsStore';
import { MizuEditor, type MizuEditorRef } from '../editor/MizuEditor';
import { SettingsModal } from '../settings/SettingsModal';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { notesService } from '../../services/notesService';
import { parseMarkdownFiles } from '../../lib/importMarkdown';
import { exportNoteAsMarkdownFile } from '../../lib/exportMarkdown';
import type { Note } from '../../types/note';

interface HeadingItem {
  level: number;
  text: string;
  index: number;
}

function parseHeadings(markdown?: string | null): HeadingItem[] {
  const lines = (markdown || '').split('\n');
  const items: HeadingItem[] = [];
  let headingCounter = 0;

  for (const line of lines) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      items.push({
        level: match[1].length,
        text: match[2].trim(),
        index: headingCounter++,
      });
    }
  }
  return items;
}

function formatNavigationText(text?: string | null): string {
  return (text || '')
    .replace(/^#{1,6}\s*/, '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/==(?:\/[a-z]+\/)?([^=]+)==/gi, '$1')
    .replace(/(\*\*|__|~~|\+\+|`|\*|_)/g, '')
    .replace(/^\s*[-+*]\s+/, '')
    .trim();
}

function parseOutgoingLinks(markdown?: string | null): string[] {
  const regex = /\[\[([^\]\n`]+)\]\]/g;
  const links = new Set<string>();
  const text = markdown || '';
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[1].trim();
    if (!raw || raw.startsWith('/q/')) continue;
    const qIdx = raw.indexOf('/q/');
    let target = qIdx !== -1 ? raw.slice(0, qIdx).trim() : raw;
    const pipeIdx = target.indexOf('|');
    if (pipeIdx !== -1) {
      target = target.slice(0, pipeIdx).trim();
    }
    if (target) links.add(target);
  }
  return Array.from(links);
}

/**
 * Парсит краткое состояние флагов и чеклистов заметки для левого проводника
 */
function getNoteFlagSummary(note: Note): {
  hasComment: boolean;
  statusText?: string;
  taskStats?: { done: number; total: number };
} {
  const content = note?.content || '';
  const hasComment = content.includes('%%');
  const statusText =
    note.properties?.статус ||
    note.properties?.status ||
    note.properties?.состояние ||
    undefined;

  const totalTasks = (content.match(/- \[[ xX]\]/g) || []).length;
  let taskStats: { done: number; total: number } | undefined;
  if (totalTasks > 0) {
    const doneTasks = (content.match(/- \[[xX]\]/g) || []).length;
    taskStats = { done: doneTasks, total: totalTasks };
  }

  return { hasComment, statusText, taskStats };
}

interface ParsedComment {
  id: string;
  author?: string;
  clanTag?: string;
  frameStyle?: FrameStyle;
  avatarUrl?: string;
  text: string;
}

function parseNoteComments(
  markdown?: string | null,
  activeGroupTag?: string | null,
  activeGroupFrame?: FrameStyle | null,
  membersList?: GroupMember[]
): ParsedComment[] {
  if (!markdown || !markdown.includes('%%')) return [];
  const regex = /%%([\s\S]*?)%%/g;
  const comments: ParsedComment[] = [];
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(markdown)) !== null) {
    const raw = match[1].trim();
    if (!raw) continue;
    let author = '';
    let tag = activeGroupTag || '';
    let text = raw;

    const authorMatch = raw.match(
      /^(?:\[([A-Z0-9]{2,4})\]\s*)?@([a-zA-Z0-9_-]+)(?:\s*\[([A-Z0-9]{2,4})\])?:\s*([\s\S]*)$/
    );
    if (authorMatch) {
      tag = authorMatch[1] || authorMatch[3] || activeGroupTag || '';
      author = authorMatch[2];
      text = authorMatch[4].trim();
    }

    const matchedMember = membersList?.find(
      (m) =>
        m.profile?.username?.toLowerCase() === author.toLowerCase() ||
        m.user_id === author
    );

    comments.push({
      id: `comment-${idx++}`,
      author: author || undefined,
      clanTag: tag || activeGroupTag || undefined,
      frameStyle: (activeGroupFrame || (matchedMember?.profile as any)?.frame_style) as
        | FrameStyle
        | undefined,
      avatarUrl: matchedMember?.profile?.avatar_url || undefined,
      text,
    });
  }
  return comments;
}

export function AppShell() {
  const {
    folders,
    notes,
    activeFolderId,
    activeNoteId,
    openTabIds,
    setUserId,
    loadCloudVault,
    setActiveFolder,
    setActiveNote,
    openTab,
    closeTab,
    nextTab,
    prevTab,
    updateActiveNoteTitle,
    updateActiveNoteContent,
    setNoteProperty,
    removeNoteProperty,
    createNote,
    moveNoteToFolder,
    deleteNote,
    createFolder,
    togglePinFolder,
    deleteFolder,
    openOrCreateNoteByTitle,
    importNotes,
    applyRemoteUpdate,
    applyRemoteFolderUpdate,
  } = useNotesStore();

  const {
    presetId,
    colors,
    editorFontSize,
    editorLineHeight,
    editorWidth,
    useGradientAccent,
    useGradientHighlight,
    editorMode,
    setEditorMode,
    backgroundConfig,
    shortcuts,
    isRecordingShortcut,
    customThemes,
    toggleLightDark,
    vaultName,
  } = useSettingsStore();

  const editorRef = useRef<MizuEditorRef>(null);
  const splitEditorRef = useRef<MizuEditorRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importToast, setImportToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  const { getUnreadCount } = useBroadcastStore();
  const unreadBroadcasts = getUnreadCount();

  // Сплит экрана на 2 вкладки (Split View)
  const [splitNoteId, setSplitNoteId] = useState<string | null>(null);

  // Мобильное меню инструментов редактора
  const [mobileToolbarOpen, setMobileToolbarOpen] = useState(false);

  // Безопасное сохранение содержимого и заголовка строго по targetNoteId
  const handleUpdateNoteTitle = (targetNoteId: string, newTitle: string) => {
    updateActiveNoteTitle(targetNoteId, newTitle);
  };

  const handleUpdateNoteContent = (targetNoteId: string, content: string) => {
    updateActiveNoteContent(targetNoteId, content);
  };

  // Модальное окно подтверждения удаления
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'note' | 'folder';
    id: string;
    title: string;
  } | null>(null);

  // Свойства заметки (в правом меню)
  const [rightPropsOpen, setRightPropsOpen] = useState(false);
  const [newPropKey, setNewPropKey] = useState('');
  const [newPropVal, setNewPropVal] = useState('');

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [rightOutlineOpen, setRightOutlineOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const loadedVaultUidRef = useRef<string | null>(null);

  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [creatingInParentId, setCreatingInParentId] = useState<string | null | undefined>(
    undefined
  );
  const [newFolderName, setNewFolderName] = useState('');
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null | undefined>(undefined);

  // Модальные окна
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [tasksModalOpen, setTasksModalOpen] = useState(false);
  const [tasksTab, setTasksTab] = useState<TrackerTab>('tasks');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [groupSettingsModalOpen, setGroupSettingsModalOpen] = useState(false);
  const [groupSettingsMode, setGroupSettingsMode] = useState<'create' | 'settings' | 'members'>('create');
  const [groupKanbanOpen, setGroupKanbanOpen] = useState(false);

  // Модальные окна профиля и публичных групп
  const [userProfileModalState, setUserProfileModalState] = useState<{
    isOpen: boolean;
    userId?: string | null;
    username?: string | null;
    initialProfile?: Partial<UserProfile> | null;
  }>({ isOpen: false });

  const [publicGroupModalState, setPublicGroupModalState] = useState<{
    isOpen: boolean;
    groupId?: string | null;
  }>({ isOpen: false });

  const openUserProfile = (
    userId?: string | null,
    username?: string | null,
    initialProfile?: Partial<UserProfile> | null
  ) => {
    setUserProfileModalState({
      isOpen: true,
      userId: userId || null,
      username: username || null,
      initialProfile: initialProfile || null,
    });
  };

  const openPublicGroup = (groupId?: string | null) => {
    setPublicGroupModalState({
      isOpen: true,
      groupId: groupId || null,
    });
  };

  const { user: authUser, init: initAuth } = useAuthStore();
  const { tasks, loadTasks, createTaskFromNote } = useTaskStore();
  const {
    groups,
    activeGroupId,
    setActiveGroupId,
    members,
    loadGroups,
    subscribeToRealtime: subscribeToGroupsRealtime,
    getActiveGroupRole,
    acceptInvite,
    pendingUserInvites,
    loadPendingUserInvites,
  } = useGroupStore();

  const [currentUserProfile, setCurrentUserProfile] = useState<Partial<UserProfile> | null>(() => {
    if (typeof window !== 'undefined' && authUser?.id) {
      try {
        const cached = localStorage.getItem(`mizu_profile_${authUser.id}`);
        return cached ? JSON.parse(cached) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    if (!authUser?.id) {
      setCurrentUserProfile(null);
      return;
    }
    try {
      const cached = localStorage.getItem(`mizu_profile_${authUser.id}`);
      if (cached) setCurrentUserProfile(JSON.parse(cached));
    } catch {
      // ignore
    }
  }, [authUser?.id, accountModalOpen]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? null,
    [groups, activeGroupId]
  );
  const activeGroupRole = getActiveGroupRole();
  const isCurrentGroupViewer = Boolean(
    activeGroupId &&
      ((activeGroupRole as string) === 'viewer' ||
        (activeGroupRole && getGroupPermissions(activeGroupRole).isReadOnly))
  );

  const userClanTag = activeGroup?.tag || currentUserProfile?.fun_tags?.[0]?.text || null;
  const userFrameStyle = (activeGroup?.frame_style || (currentUserProfile as any)?.frame_style) as
    | FrameStyle
    | undefined;

  useEffect(() => {
    const unsub = initAuth();
    return () => unsub();
  }, [initAuth]);

  useEffect(() => {
    if (authUser?.id) {
      loadTasks(authUser?.id);
      loadGroups(authUser?.id);
      const unsubGroups = subscribeToGroupsRealtime(authUser?.id);
      return () => unsubGroups();
    }
  }, [authUser?.id, loadTasks, loadGroups, subscribeToGroupsRealtime]);

  // Загрузка входящих персональных приглашений в группы для колокольчика
  useEffect(() => {
    if (authUser?.id || authUser?.email) {
      loadPendingUserInvites(authUser?.id, authUser?.email);
    }
  }, [authUser?.id, authUser?.email, loadPendingUserInvites]);

  // Обработка инвайт-ссылок (#invite=<token> или ?invite=<token>) при загрузке страницы
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let token: string | null = null;
    const searchParams = new URLSearchParams(window.location.search);
    const qInvite = searchParams.get('invite');
    if (qInvite) {
      token = qInvite.trim();
    }
    if (!token && window.location.hash) {
      const hashStr = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(hashStr);
      const hInvite = hashParams.get('invite');
      if (hInvite) {
        token = hInvite.trim();
      } else {
        const match = hashStr.match(/invite=([a-zA-Z0-9_-]+)/);
        if (match) token = match[1].trim();
      }
    }

    if (token) {
      // Очищаем URL от токена без перезагрузки страницы
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('invite');
      let cleanHash = window.location.hash;
      if (cleanHash.includes('invite=')) {
        cleanHash = cleanHash
          .replace(/[?&]?invite=[^&]+/, '')
          .replace(/^#&/, '#')
          .replace(/^#$/, '');
      }
      window.history.replaceState(
        {},
        document.title,
        cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : '') + (cleanHash ? cleanHash : '')
      );

      acceptInvite(token)
        .then(({ group }) => {
          setActiveGroupId(group.id);
          setImportToast(`🎉 Вы успешно присоединились к группе «${group.name}»!`);
          setTimeout(() => setImportToast(null), 4000);
        })
        .catch((err) => {
          setImportToast(`Ошибка приглашения: ${err.message || 'Не удалось присоединиться'}`);
          setTimeout(() => setImportToast(null), 4000);
        });
    }
  }, [acceptInvite, setActiveGroupId]);

  const activeNote = useMemo(() => {
    const target = notes.find((n) => n.id === activeNoteId);
    if (!target) return null;
    if (activeGroupId === null) {
      return !target.group_id ? target : null;
    }
    return target.group_id === activeGroupId ? target : null;
  }, [notes, activeNoteId, activeGroupId]);
  const splitNote = splitNoteId ? notes.find((n) => n.id === splitNoteId) : null;

  // При переключении между личным хранилищем и группой (activeGroupId) синхронизируем активную заметку
  useEffect(() => {
    const scopeNotes = activeGroupId === null
      ? notes.filter((n) => !n.group_id)
      : notes.filter((n) => n.group_id === activeGroupId);

    if (scopeNotes.length > 0) {
      const isCurrentInScope = scopeNotes.some((n) => n.id === activeNoteId);
      if (!isCurrentInScope) {
        setActiveNote(scopeNotes[0].id);
      }
    } else {
      setActiveNote('');
    }
  }, [activeGroupId, notes, activeNoteId, setActiveNote]);

  useEffect(() => {
    applyAppearance(
      colors,
      editorFontSize,
      editorLineHeight,
      editorWidth,
      useGradientAccent,
      useGradientHighlight,
      backgroundConfig
    );
  }, [
    colors,
    editorFontSize,
    editorLineHeight,
    editorWidth,
    useGradientAccent,
    useGradientHighlight,
    backgroundConfig,
  ]);

  const handleImportFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const parsed = await parseMarkdownFiles(files);
    if (parsed.length === 0) {
      setImportToast('Не найдено .md файлов');
    } else {
      const count = await importNotes(parsed);
      setImportToast(`Импортировано заметок: ${count}`);
      if (window.innerWidth < 768) setSidebarOpen(false);
    }
    setTimeout(() => setImportToast(null), 3000);
  };

  const toggleSplitView = () => {
    if (splitNoteId) {
      setSplitNoteId(null);
      return;
    }
    // Выбираем вторую открытую вкладку или следующую заметку для сплита
    const otherTabId = openTabIds.find((id) => id !== activeNoteId);
    if (otherTabId) {
      setSplitNoteId(otherTabId);
    } else {
      const otherNote = notes.find((n) => n.id !== activeNoteId);
      if (otherNote) {
        setSplitNoteId(otherNote.id);
      } else {
        setImportToast('Откройте хотя бы 2 заметки для разделения экрана');
        setTimeout(() => setImportToast(null), 2500);
      }
    }
  };

  // Глобальные горячие клавиши
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isRecordingShortcut) return;

      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || (e.shiftKey && (e.key === 'f' || e.key === 'F')))) {
        e.preventDefault();
        setSearchModalOpen(true);
        return;
      }

      const combo = eventToCombo(e);
      if (!combo) return;

      if (shortcuts.splitView && combo === shortcuts.splitView) {
        e.preventDefault();
        toggleSplitView();
      } else if (shortcuts.nextTab && combo === shortcuts.nextTab) {
        e.preventDefault();
        nextTab();
      } else if (shortcuts.prevTab && combo === shortcuts.prevTab) {
        e.preventDefault();
        prevTab();
      } else if (shortcuts.closeTab && combo === shortcuts.closeTab) {
        e.preventDefault();
        if (activeNoteId) closeTab(activeNoteId);
      } else if (shortcuts.modeReading && combo === shortcuts.modeReading) {
        e.preventDefault();
        setEditorMode('reading');
      } else if (shortcuts.modeLive && combo === shortcuts.modeLive) {
        e.preventDefault();
        setEditorMode('live');
      } else if (shortcuts.modeEditing && combo === shortcuts.modeEditing) {
        e.preventDefault();
        setEditorMode('editing');
      } else if (shortcuts.findInNote && combo === shortcuts.findInNote) {
        e.preventDefault();
        editorRef.current?.toggleFind();
      } else if (shortcuts.insertTable && combo === shortcuts.insertTable) {
        e.preventDefault();
        editorRef.current?.insertTable();
      } else if (shortcuts.highlightText && combo === shortcuts.highlightText) {
        e.preventDefault();
        editorRef.current?.insertHighlight();
      } else if (shortcuts.strikeText && combo === shortcuts.strikeText) {
        e.preventDefault();
        editorRef.current?.insertStrike();
      } else if (shortcuts.underlineText && combo === shortcuts.underlineText) {
        e.preventDefault();
        editorRef.current?.insertUnderline();
      } else if (shortcuts.insertWikiLink && combo === shortcuts.insertWikiLink) {
        e.preventDefault();
        editorRef.current?.insertWikiLink();
      } else if (shortcuts.insertBlockquote && combo === shortcuts.insertBlockquote) {
        e.preventDefault();
        editorRef.current?.insertBlockquote();
      } else if (shortcuts.insertQuoteLink && combo === shortcuts.insertQuoteLink) {
        e.preventDefault();
        editorRef.current?.insertQuoteLink();
      } else if (e.key === 'Escape') {
        // Закрытие открытых всплывающих окон по Esc
        if (confirmDelete) {
          e.preventDefault();
          setConfirmDelete(null);
        } else if (broadcastOpen) {
          e.preventDefault();
          setBroadcastOpen(false);
        } else if (authModalOpen) {
          e.preventDefault();
          setAuthModalOpen(false);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        } else if (rightPropsOpen) {
          e.preventDefault();
          setRightPropsOpen(false);
        }
      } else if (shortcuts.newNote && combo === shortcuts.newNote) {
        e.preventDefault();
        createNote({ folderId: activeFolderId, groupId: activeGroupId });
      } else if (shortcuts.toggleSidebar && combo === shortcuts.toggleSidebar) {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if (shortcuts.toggleOutline && combo === shortcuts.toggleOutline) {
        e.preventDefault();
        setRightOutlineOpen((prev) => !prev);
      } else if (shortcuts.toggleTheme && combo === shortcuts.toggleTheme) {
        e.preventDefault();
        toggleLightDark();
      } else if (shortcuts.exportNote && combo === shortcuts.exportNote) {
        e.preventDefault();
        if (activeNote) exportNoteAsMarkdownFile(activeNote);
      } else if (shortcuts.importFiles && combo === shortcuts.importFiles) {
        e.preventDefault();
        fileInputRef.current?.click();
      } else if (shortcuts.openSettings && combo === shortcuts.openSettings) {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcuts,
    isRecordingShortcut,
    nextTab,
    prevTab,
    closeTab,
    activeNoteId,
    splitNoteId,
    createNote,
    setEditorMode,
    toggleLightDark,
    activeNote,
  ]);

  // Поддержка автооткрытия .md файлов из системы
  useEffect(() => {
    const win = window as Window & {
      launchQueue?: {
        setConsumer: (
          cb: (launchParams: { files?: Array<{ getFile: () => Promise<File> }> }) => void
        ) => void;
      };
    };

    if (win.launchQueue) {
      win.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams.files || launchParams.files.length === 0) return;
        const files: File[] = [];
        for (const handle of launchParams.files) {
          files.push(await handle.getFile());
        }
        await handleImportFiles(files);
      });
    }
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
        setRightOutlineOpen(false);
        setSplitNoteId(null);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Автоматическая загрузка облачного хранилища при наличии или смене authUser (вход по UID, ключу или паролю)
  useEffect(() => {
    const activeUid = authUser?.id || (typeof localStorage !== 'undefined' ? localStorage.getItem('mizu_active_uid') : null);
    if (activeUid && loadedVaultUidRef.current !== activeUid) {
      loadedVaultUidRef.current = activeUid;
      setUserId(activeUid);
      loadCloudVault(activeUid);
    }
  }, [authUser?.id, setUserId, loadCloudVault]);

  // При переключении или активации группы сразу подгружаем ее базу заметок
  useEffect(() => {
    if (activeGroupId) {
      void useNotesStore.getState().loadGroupNotes(activeGroupId);
    }
  }, [activeGroupId]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id ?? authUser?.id ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('mizu_active_uid') : null);
      if (uid && loadedVaultUidRef.current !== uid) {
        loadedVaultUidRef.current = uid;
        setUserId(uid);
        loadCloudVault(uid);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const uid = session?.user?.id;
        if (uid && loadedVaultUidRef.current !== uid) {
          loadedVaultUidRef.current = uid;
          setUserId(uid);
          loadCloudVault(uid);
        }
      } else if (event === 'SIGNED_OUT') {
        loadedVaultUidRef.current = null;
      }
    });

    const unsubscribeRealtime = notesService.subscribeToChanges(
      (updatedNote) => {
        applyRemoteUpdate(updatedNote);
      },
      (updatedFolder) => {
        applyRemoteFolderUpdate(updatedFolder);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
      unsubscribeRealtime();
    };
  }, [setUserId, loadCloudVault, applyRemoteUpdate, applyRemoteFolderUpdate]);

  const headings = useMemo(
    () => (activeNote ? parseHeadings(activeNote.content) : []),
    [activeNote]
  );

  const noteComments = useMemo(
    () => parseNoteComments(activeNote?.content, activeGroup?.tag, activeGroup?.frame_style, members),
    [activeNote?.content, activeGroup?.tag, activeGroup?.frame_style, members]
  );

  const allNoteLinks = useMemo(() => {
    if (!activeNote) return [];
    const outgoing = parseOutgoingLinks(activeNote.content);
    const incoming = notes
      .filter((n) => {
        if (n.id === activeNote.id) return false;
        const lower = (n.content || '').toLowerCase();
        const titleLower = (activeNote.title || '').toLowerCase();
        return (
          lower.includes(`[[${titleLower}]]`) ||
          lower.includes(`[[${titleLower}|`) ||
          lower.includes(`[[${titleLower}/q/`)
        );
      })
      .map((n) => n.title);

    return Array.from(new Set([...outgoing, ...incoming]));
  }, [activeNote, notes]);

  const scrollToHeading = (headingIndex: number) => {
    const proseMirror = document.querySelector('.ProseMirror');
    if (!proseMirror) return;
    const domHeadings = proseMirror.querySelectorAll('h1, h2, h3');
    const target = domHeadings[headingIndex];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (isMobile) setRightOutlineOpen(false);
  };

  const toggleLeftSidebar = () => {
    if (isMobile && !sidebarOpen) setRightOutlineOpen(false);
    setSidebarOpen((prev) => !prev);
  };

  const toggleRightOutline = () => {
    if (isMobile && !rightOutlineOpen) setSidebarOpen(false);
    setRightOutlineOpen((prev) => !prev);
  };

  const handleSelectNote = (id: string) => {
    openTab(id);
    if (isMobile) setSidebarOpen(false);
  };

  const handleCreateNote = async (folderId?: string | null) => {
    const targetFolder = folderId !== undefined ? folderId : activeFolderId;
    await createNote({ folderId: targetFolder, groupId: activeGroupId });
    if (targetFolder) {
      setCollapsedFolders((prev) => ({ ...prev, [targetFolder]: false }));
    }
    if (isMobile) setSidebarOpen(false);
  };

  const toggleFolderCollapse = (folderId: string) => {
    setCollapsedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const startCreatingFolder = (parentId: string | null) => {
    setCreatingInParentId(parentId);
    setNewFolderName('');
    if (parentId) {
      setCollapsedFolders((prev) => ({ ...prev, [parentId]: false }));
    }
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || creatingInParentId === undefined) return;
    await createFolder(newFolderName.trim(), creatingInParentId, activeGroupId);
    setNewFolderName('');
    setCreatingInParentId(undefined);
  };

  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropKey.trim()) return;
    setNoteProperty(newPropKey, newPropVal);
    setNewPropKey('');
    setNewPropVal('');
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'note') {
      if (splitNoteId === confirmDelete.id) setSplitNoteId(null);
      await deleteNote(confirmDelete.id);
    } else {
      await deleteFolder(confirmDelete.id);
    }
    setConfirmDelete(null);
  };

  const currentNotes = useMemo(() => {
    if (activeGroupId === null) {
      return notes.filter((n) => !n.group_id);
    }
    return notes.filter((n) => n.group_id === activeGroupId);
  }, [notes, activeGroupId]);

  const currentFolders = useMemo(() => {
    if (activeGroupId === null) {
      return folders.filter((f) => !f.group_id);
    }
    return folders.filter((f) => f.group_id === activeGroupId);
  }, [folders, activeGroupId]);

  const renderFolderBranch = (parentId: string | null, depth: number) => {
    const rawFolders = currentFolders.filter((f) => (f.parent_id ?? null) === parentId);
    const childFolders = [...rawFolders].sort((a, b) => {
      if (Boolean(a.is_pinned) === Boolean(b.is_pinned)) return 0;
      return a.is_pinned ? -1 : 1;
    });

    const folderNotes =
      parentId === null
        ? currentNotes.filter(
            (n) => !n.folder_id || !currentFolders.some((f) => f.id === n.folder_id)
          )
        : currentNotes.filter((n) => n.folder_id === parentId);

    return (
      <div className="space-y-0.5">
        {creatingInParentId === parentId && (
          <form
            onSubmit={handleCreateFolderSubmit}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            className="py-1 pr-2"
          >
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onBlur={() => setCreatingInParentId(undefined)}
              placeholder={parentId ? 'Имя подпапки + Enter...' : 'Имя папки + Enter...'}
              className="w-full px-2 py-1 text-xs rounded bg-bg-primary border border-accent text-text-normal outline-none"
            />
          </form>
        )}

        {childFolders.map((folder) => {
          const isCollapsed = Boolean(collapsedFolders[folder.id]);
          const isSelected = activeFolderId === folder.id;
          const isDragOver = dragOverFolderId === folder.id;
          const isPinned = Boolean(folder.is_pinned);

          return (
            <div key={folder.id}>
              <div
                style={{ paddingLeft: `${depth * 12 + 6}px` }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOverFolderId(folder.id);
                }}
                onDragLeave={() => setDragOverFolderId(undefined)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOverFolderId(undefined);
                  const draggedNoteId = e.dataTransfer.getData('text/mizu-note-id');
                  if (draggedNoteId) {
                    moveNoteToFolder(draggedNoteId, folder.id);
                    setCollapsedFolders((prev) => ({ ...prev, [folder.id]: false }));
                  }
                }}
                className={`group flex items-center justify-between pr-1.5 py-1.5 rounded-lg text-xs transition-colors duration-150 ${
                  isDragOver
                    ? 'bg-accent/25 border border-accent'
                    : isSelected
                      ? 'bg-bg-hover text-text-normal font-medium'
                      : 'text-text-normal hover:bg-bg-hover/50'
                }`}
              >
                <div className="flex-1 flex items-center gap-1 min-w-0">
                  <button
                    onClick={() => toggleFolderCollapse(folder.id)}
                    className="p-0.5 text-text-muted hover:text-text-normal folder-chevron"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setActiveFolder(folder.id);
                      toggleFolderCollapse(folder.id);
                    }}
                    className="flex-1 flex items-center gap-1.5 text-left truncate text-text-normal"
                  >
                    {isCollapsed ? (
                      <FolderIcon className="w-3.5 h-3.5 shrink-0 text-text-muted group-hover:text-text-normal transition" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 shrink-0 text-text-muted group-hover:text-text-normal transition" />
                    )}
                    <span className="truncate">{folder.name}</span>
                    {isPinned && (
                      <span title="Закрепленная папка">
                        <Pin className="w-3 h-3 shrink-0 text-text-muted rotate-45" />
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-0.5 opacity-80 md:opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => togglePinFolder(folder.id)}
                    className={`p-1 rounded hover:bg-bg-primary ${
                      isPinned ? 'text-accent' : 'text-text-muted hover:text-text-normal'
                    }`}
                    title={isPinned ? 'Открепить папку' : 'Закрепить папку'}
                  >
                    {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => handleCreateNote(folder.id)}
                    className="p-1 rounded hover:bg-bg-primary text-text-muted hover:text-accent"
                    title="Создать заметку в этой папке"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => startCreatingFolder(folder.id)}
                    className="p-1 rounded hover:bg-bg-primary text-text-muted hover:text-accent"
                    title="Создать вложенную подпапку"
                  >
                    <FolderPlus className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() =>
                      setConfirmDelete({
                        type: 'folder',
                        id: folder.id,
                        title: folder.name,
                      })
                    }
                    className="p-1 rounded hover:bg-bg-primary text-text-muted hover:text-red-400"
                    title="Удалить папку"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className={`folder-collapse ${isCollapsed ? 'is-collapsed' : ''}`}>
                <div>{renderFolderBranch(folder.id, depth + 1)}</div>
              </div>
            </div>
          );
        })}

        {folderNotes.map((note) => {
          const flagInfo = getNoteFlagSummary(note);

          return (
            <div
              key={note.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/mizu-note-id', note.id);
              }}
              style={{ paddingLeft: `${depth * 12 + 22}px` }}
              className={`group flex items-center justify-between pr-2 py-1.5 rounded-lg text-xs transition-colors duration-150 cursor-grab active:cursor-grabbing ${
                note.id === activeNoteId
                  ? 'bg-bg-hover text-text-normal font-medium'
                  : 'text-text-normal hover:bg-bg-hover/50'
              }`}
            >
              <button
                onClick={() => handleSelectNote(note.id)}
                className="flex-1 flex items-center gap-1.5 text-left truncate min-w-0 text-text-normal"
              >
                <FileText className="w-3.5 h-3.5 shrink-0 text-text-muted group-hover:text-text-normal transition" />
                <span className="truncate">{formatNavigationText(note.title)}</span>

                {/* Краткое состояние флагов с левой стороны */}
                <span className="flex items-center gap-1 shrink-0 ml-1">
                  {flagInfo.hasComment && (
                    <span
                      className="px-1 py-0.2 text-[9px] font-mono rounded bg-bg-elevated text-text-faint"
                      title="Есть комментарии %%"
                    >
                      %%
                    </span>
                  )}
                  {flagInfo.statusText && (
                    <span
                      className="px-1.5 py-0.2 text-[9px] rounded-full bg-accent/15 text-accent font-medium truncate max-w-[70px]"
                      title={`Статус: ${flagInfo.statusText}`}
                    >
                      {flagInfo.statusText}
                    </span>
                  )}
                  {flagInfo.taskStats && (
                    <span
                      className={`px-1 py-0.2 text-[9px] rounded flex items-center gap-0.5 ${
                        flagInfo.taskStats.done === flagInfo.taskStats.total
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-bg-elevated text-text-faint'
                      }`}
                      title={`Задачи: ${flagInfo.taskStats.done}/${flagInfo.taskStats.total}`}
                    >
                      <CheckSquare className="w-2.5 h-2.5" />
                      <span>
                        {flagInfo.taskStats.done}/{flagInfo.taskStats.total}
                      </span>
                    </span>
                  )}
                </span>
              </button>

              <button
                onClick={() =>
                  setConfirmDelete({
                    type: 'note',
                    id: note.id,
                    title: note.title,
                  })
                }
                className="opacity-70 md:opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400 transition"
                title="Удалить заметку"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const propEntries = Object.entries(activeNote?.properties ?? {});
  const activeCustomTheme = customThemes.find((t) => t.id === presetId);
  const activePresetTheme =
    THEME_PRESETS.find((p) => p.id === presetId) ||
    THEME_GALLERY.find((g) => g.id === presetId);
  const isCurrentThemeDark = activeCustomTheme
    ? (activeCustomTheme.isDark ?? true)
    : (activePresetTheme?.isDark ?? true);

  const hasCustomBg = Boolean(backgroundConfig?.imageUrl && (backgroundConfig.isEnabled ?? true));

  return (
    <div
      className={`relative flex h-[100dvh] w-screen ${
        hasCustomBg ? 'bg-transparent' : 'bg-bg-primary'
      } text-text-normal font-sans overflow-hidden mizu-app-container`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setIsDragging(false);
        handleImportFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="hidden"
        onChange={(e) => {
          handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        onChange={(e) => {
          handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Пользовательский фоновый слой без затемнения */}
      {hasCustomBg && (
        <div
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center transition-all duration-300 mizu-custom-bg"
          style={{
            backgroundImage: `url(${backgroundConfig.imageUrl})`,
            opacity: (backgroundConfig.opacity ?? 80) / 100,
            filter: `blur(${Math.max(backgroundConfig.blur ?? 0, 1)}px)`,
            transform: 'scale(1.03)',
          }}
        />
      )}

      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm dropdown-anim">
          <div className="rounded-2xl border-2 border-dashed border-accent bg-bg-secondary px-8 py-6 text-center shadow-2xl">
            <Upload className="mx-auto mb-2 h-8 w-8 text-accent animate-bounce" />
            <div className="text-sm font-medium text-text-normal">
              Отпустите, чтобы импортировать .md файлы
            </div>
          </div>
        </div>
      )}

      {importToast && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[60] rounded-xl bg-bg-elevated border border-border-subtle px-4 py-2.5 text-xs text-text-normal shadow-2xl dropdown-anim">
          {importToast}
        </div>
      )}

      {isMobile && (sidebarOpen || rightOutlineOpen) && (
        <div
          onClick={() => {
            setSidebarOpen(false);
            setRightOutlineOpen(false);
          }}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300"
        />
      )}

      {/* Левая боковая панель с плавной анимацией */}
      <aside
        className={`${
          isMobile
            ? `fixed inset-y-0 left-0 z-40 w-72 shadow-2xl ${
                sidebarOpen ? 'translate-x-0' : '-translate-x-full'
              }`
            : `${
                sidebarOpen ? 'w-64 opacity-100' : 'w-0 opacity-0 -translate-x-8 pointer-events-none'
              } shrink-0`
        } bg-bg-secondary border-r border-border-subtle flex flex-col select-none panel-transition overflow-hidden`}
      >
        <div className="p-3 border-b border-border-subtle flex items-center justify-between min-w-[240px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition shrink-0"
              title={`Свернуть проводник (${shortcuts.toggleSidebar || 'Alt+1'})`}
            >
              <PanelLeft className="w-4 h-4 text-text-muted" />
            </button>
            <span className="font-semibold tracking-tight text-sm truncate">mizu</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => startCreatingFolder(null)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title="Новая корневая папка"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleCreateNote(activeFolderId)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title="Новая заметка"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-2 border-b border-border-subtle grid grid-cols-2 gap-1.5 text-xs min-w-[240px]">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-normal transition"
            title="Импортировать .md файлы с устройства"
          >
            <Upload className="w-3.5 h-3.5 text-text-muted" />
            <span>Импорт .md</span>
          </button>
          <button
            onClick={() => folderInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-normal transition"
            title="Импортировать папку со всеми вложенными подпапками"
          >
            <FolderInput className="w-3.5 h-3.5 text-text-muted" />
            <span>Папку .md</span>
          </button>
        </div>

        {/* Быстрый глобальный поиск по Vault */}
        <div className="px-2 pt-2 pb-1 min-w-[240px]">
          <button
            onClick={() => setSearchModalOpen(true)}
            className="w-full flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-bg-elevated/70 hover:bg-bg-hover border border-border-subtle text-text-muted hover:text-text-normal text-xs transition"
            title="Поиск по заметкам (Ctrl+K)"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-text-muted" />
              <span>Поиск по vault</span>
            </span>
            <kbd className="text-[10px] bg-bg-secondary px-1.5 py-0.5 rounded border border-border-subtle text-text-faint font-mono">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Секция: 👥 МОИ ГРУППЫ */}
        <div className="px-2 py-2 border-b border-border-subtle min-w-[240px]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-text-faint px-1 mb-1">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-text-muted" />
              <span>Мои группы</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => openPublicGroup(null)}
                className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-accent transition text-[10px] flex items-center gap-0.5 font-medium"
                title="Каталог публичных групп"
              >
                <Globe className="w-3 h-3" />
                <span>Обзор</span>
              </button>
              <button
                onClick={() => {
                  setGroupSettingsMode('create');
                  setGroupSettingsModalOpen(true);
                }}
                className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-accent transition text-[10px] flex items-center gap-0.5 font-medium"
                title="Создать группу"
              >
                <Plus className="w-3 h-3" />
                <span>Создать</span>
              </button>
            </div>
          </div>

          <div className="space-y-0.5 max-h-48 overflow-y-auto pr-0.5">
            {/* Личный Vault */}
            <div
              onClick={() => setActiveGroupId(null)}
              className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition group ${
                activeGroupId === null
                  ? 'bg-accent/15 text-accent font-medium'
                  : 'text-text-muted hover:bg-bg-hover hover:text-text-normal'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <span>🏠</span>
                <span className="truncate">{vaultName || 'Личное хранилище'}</span>
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTasksTab('kanban');
                    setTasksModalOpen(true);
                  }}
                  className="p-1 rounded hover:bg-bg-secondary text-text-muted hover:text-accent transition"
                  title="Канбан-доска личного хранилища"
                >
                  <Kanban className="w-3.5 h-3.5 text-accent" />
                </button>
              </div>
            </div>

            {/* Список групп */}
            {groups.map((grp) => {
              const isGrpActive = activeGroupId === grp.id;
              return (
                <div
                  key={grp.id}
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                    isGrpActive
                      ? 'bg-accent/15 text-accent font-medium'
                      : 'text-text-muted hover:bg-bg-hover hover:text-text-normal'
                  }`}
                  onClick={() => setActiveGroupId(grp.id)}
                >
                  <div className="flex items-center gap-1.5 truncate min-w-0">
                    <span className="shrink-0">{grp.icon || '👥'}</span>
                    <span className="truncate">{grp.name}</span>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openPublicGroup(grp.id);
                      }}
                      className="p-1 rounded hover:bg-bg-secondary text-text-muted hover:text-text-normal transition"
                      title="Подробнее о группе"
                    >
                      <Globe className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGroupId(grp.id);
                        setGroupKanbanOpen(true);
                      }}
                      className="p-1 rounded hover:bg-bg-secondary text-text-muted hover:text-accent transition"
                      title="Канбан-доска группы"
                    >
                      <Kanban className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGroupId(grp.id);
                        setGroupSettingsMode('settings');
                        setGroupSettingsModalOpen(true);
                      }}
                      className="p-1 rounded hover:bg-bg-secondary text-text-muted hover:text-text-normal transition"
                      title="Настройки группы"
                    >
                      <Settings className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Панель участников активной группы */}
          {activeGroupId && members.length > 0 && (
            <div className="pt-2 mt-1.5 border-t border-border-subtle/70">
              <div className="flex items-center justify-between text-[10px] font-semibold text-text-faint uppercase tracking-wider mb-1.5 px-1">
                <span>Участники ({members.length})</span>
                <button
                  onClick={() => {
                    setGroupSettingsMode('members');
                    setGroupSettingsModalOpen(true);
                  }}
                  className="text-accent hover:underline lowercase text-[10px]"
                >
                  все
                </button>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1 no-scrollbar">
                {members.slice(0, 8).map((m) => (
                  <div
                    key={m.user_id}
                    onClick={() => openUserProfile(m.user_id, m.profile?.username, m.profile)}
                    className="cursor-pointer hover:scale-110 transition transform shrink-0"
                    title={`${m.profile?.display_name || m.profile?.username || 'Участник'} (${m.role})`}
                  >
                    <AvatarWithFrame
                      src={m.profile?.avatar_url}
                      username={m.profile?.username || m.profile?.display_name || undefined}
                      frameStyle={activeGroup?.frame_style}
                      clanTag={activeGroup?.tag}
                      size="sm"
                      showTagBadge={false}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div
          className="flex-1 overflow-y-auto p-2 min-w-[240px]"
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('text/mizu-note-id')) {
              e.preventDefault();
            }
          }}
          onDrop={(e) => {
            const draggedNoteId = e.dataTransfer.getData('text/mizu-note-id');
            if (draggedNoteId) {
              moveNoteToFolder(draggedNoteId, null);
            }
          }}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-text-faint px-2 py-1">
            <span className="truncate max-w-[170px]" title={activeGroupId ? `Группа: ${groups.find((g) => g.id === activeGroupId)?.name || 'Группа'}` : (vaultName || 'Личное хранилище')}>
              {activeGroupId ? `👥 ${groups.find((g) => g.id === activeGroupId)?.name || 'Группа'}` : (vaultName || 'Личное хранилище')} ({currentNotes.length})
            </span>
            {activeFolderId && (
              <button
                onClick={() => setActiveFolder(null)}
                className="text-[10px] text-accent hover:underline normal-case"
              >
                В корень
              </button>
            )}
          </div>

          {currentNotes.length === 0 && currentFolders.length === 0 ? (
            <div className="py-6 px-3 text-center text-xs text-text-muted">
              {activeGroupId ? (
                <div>
                  <p className="mb-2.5 text-text-faint leading-relaxed">В этом воркспейсе группы пока нет заметок.</p>
                  <button
                    onClick={() => handleCreateNote(null)}
                    className="px-3 py-1.5 rounded-lg bg-accent/15 text-accent text-xs font-medium hover:bg-accent/25 transition"
                  >
                    + Заметка группы
                  </button>
                </div>
              ) : (
                <p className="text-text-faint">Заметок пока нет</p>
              )}
            </div>
          ) : (
            renderFolderBranch(null, 0)
          )}
        </div>

        {/* Нижняя панель проводника: Облако (Supabase), Аккаунт, Таски и настройки */}
        <div className="p-2 border-t border-border-subtle bg-bg-secondary/95 flex items-center gap-1.5 min-w-[240px] text-xs shrink-0">
          {authUser ? (
            <div className="flex-1 flex items-center justify-between px-2 py-1.5 rounded-lg bg-bg-elevated border border-border-subtle min-w-0">
              <button
                onClick={() => {
                  openUserProfile(authUser.id, authUser.username, currentUserProfile);
                  if (isMobile) setSidebarOpen(false);
                }}
                className="flex items-center gap-2 min-w-0 text-left hover:opacity-85 transition flex-1"
                title="Открыть публичный профиль"
              >
                <AvatarWithFrame
                  src={authUser.avatarUrl}
                  username={authUser.username}
                  frameStyle={userFrameStyle}
                  clanTag={userClanTag}
                  size="sm"
                  showTagBadge={false}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-text-normal truncate flex items-center gap-1">
                    <span className="truncate">{authUser.username || 'Пользователь'}</span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-0.5 shrink-0 ml-1">
                <button
                  onClick={() => {
                    setAccountModalOpen(true);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
                  title="Настройки аккаунта и кастомизация"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={async () => {
                    const { signOut } = useAuthStore.getState();
                    await signOut();
                  }}
                  className="p-1 rounded hover:bg-bg-hover text-text-muted hover:text-red-400 transition"
                  title="Выйти из аккаунта"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthModalOpen(true);
                if (isMobile) setSidebarOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-normal transition font-medium text-[11px]"
              title="Войти или зарегистрировать аккаунт"
            >
              <LogIn className="w-3.5 h-3.5 text-accent" />
              <span>Войти в аккаунт</span>
            </button>
          )}

          <button
            onClick={() => {
              setTasksModalOpen(true);
              if (isMobile) setSidebarOpen(false);
            }}
            className="p-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-muted hover:text-text-normal transition shrink-0 relative"
            title="Таск-менеджер"
          >
            <CheckSquare className="w-4 h-4 text-accent" />
            {tasks.filter((t) => !t.is_completed).length > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 rounded-full bg-accent text-[8px] font-bold text-white flex items-center justify-center">
                {tasks.filter((t) => !t.is_completed).length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setBroadcastOpen(true);
              if (isMobile) setSidebarOpen(false);
            }}
            className="p-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-muted hover:text-text-normal transition shrink-0 relative"
            title="Уведомления и обновления"
          >
            <Bell className="w-4 h-4" />
            {(unreadBroadcasts + (pendingUserInvites?.length || 0)) > 0 && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-[8px] font-bold text-white shadow-sm ring-2 ring-bg-secondary">
                {unreadBroadcasts + (pendingUserInvites?.length || 0)}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setSettingsOpen(true);
              if (isMobile) setSidebarOpen(false);
            }}
            className="p-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover border border-border-subtle text-text-muted hover:text-text-normal transition shrink-0"
            title={`Настройки (${shortcuts.openSettings || 'Ctrl+,'})`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Центральная рабочая область */}
      <main className="flex-1 flex flex-col min-w-0 h-full">
        {/* Верхний тулбар */}
        <header className="h-11 border-b border-border-subtle px-3 md:px-4 flex items-center justify-between text-xs text-text-muted shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={toggleLeftSidebar}
              className={`p-1.5 rounded-lg hover:bg-bg-hover transition ${
                sidebarOpen ? 'text-accent bg-bg-hover/50' : 'text-text-muted hover:text-text-normal'
              }`}
              title={`Проводник (${shortcuts.toggleSidebar})`}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <span className="truncate font-semibold text-sm text-text-normal hidden sm:inline">
              {activeNote?.title || 'Без названия'}
            </span>

            {/* Активная группа и клан-тег в заголовке */}
            {activeGroup && (
              <div
                onClick={() => openPublicGroup(activeGroup.id)}
                className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-bg-secondary border border-border-subtle cursor-pointer hover:border-accent/40 transition shrink-0"
                title={`Активная группа: ${activeGroup.name}. Нажмите для подробностей.`}
              >
                <span>{activeGroup.icon || '👥'}</span>
                <span className="truncate max-w-[120px] font-medium text-text-normal">{activeGroup.name}</span>
              </div>
            )}

            {/* Индикатор роли читателя */}
            {isCurrentGroupViewer && (
              <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60 font-mono text-[10px]">
                <Eye className="w-3 h-3 text-zinc-400" />
                <span>Читатель</span>
              </span>
            )}
          </div>

          {/* Десктопная панель инструментов (md+) */}
          <div className="hidden md:flex items-center gap-1.5 md:gap-2 shrink-0">
            {/* Переключатель режимов: Чтение / Динамический / Редактирование */}
            <div className="flex items-center bg-bg-secondary p-0.5 rounded-lg border border-border-subtle">
              <button
                onClick={() => setEditorMode('reading')}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] transition ${
                  editorMode === 'reading'
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
                title={`Режим: Чтение — все флаги скрыты и вынесены сбоку (${shortcuts.modeReading || 'Alt+R'})`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Чтение</span>
              </button>
              <button
                onClick={() => setEditorMode('live')}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] transition ${
                  editorMode === 'live'
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
                title={`Режим: Динамический — флаги раскрываются у курсора (${shortcuts.modeLive || 'Alt+D'})`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Динамика</span>
              </button>
              <button
                onClick={() => setEditorMode('editing')}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] transition ${
                  editorMode === 'editing'
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
                title={`Режим: Редактирование — все флаги видны в тексте (${shortcuts.modeEditing || 'Alt+M'})`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Код</span>
              </button>
            </div>

            {/* Кнопка сплита экрана (Split View) */}
            <button
              onClick={toggleSplitView}
              className={`p-1.5 rounded-lg hover:bg-bg-hover transition ${
                splitNoteId ? 'text-accent bg-bg-hover/50' : 'text-text-muted hover:text-text-normal'
              }`}
              title={`Разделить экран на 2 вкладки (${shortcuts.splitView})`}
            >
              <Columns2 className="w-4 h-4" />
            </button>

            {activeNote && (
              <button
                onClick={() => editorRef.current?.insertTable()}
                className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
                title={`Вставить таблицу (${shortcuts.insertTable || 'Alt+Shift+T'})`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
            )}

            {activeNote && (
              <button
                onClick={() => editorRef.current?.openMediaModal()}
                className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
                title="Вставить мультимедиа (фото, аудио, видео)"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            )}

            {/* Глобальный поиск по всем заметкам хранилища */}
            <button
              onClick={() => setSearchModalOpen(true)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title="Поиск по хранилищу (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            {activeNote && (
              <button
                onClick={() => editorRef.current?.toggleFind()}
                className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
                title={`Поиск в заметке (${shortcuts.findInNote})`}
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {activeNote && (
              <button
                onClick={async () => {
                  await createTaskFromNote(activeNote.id, activeNote.title || 'Без названия');
                  setTasksModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent/10 hover:bg-accent/20 border border-accent/25 text-accent font-medium text-xs transition"
                title="Создать задачу из этой заметки и открыть трекер"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Создать задачу</span>
              </button>
            )}

            {activeNote && (
              <button
                onClick={() => exportNoteAsMarkdownFile(activeNote)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bg-secondary hover:bg-bg-hover border border-border-subtle text-text-muted hover:text-text-normal transition"
                title={`Скачать .md (${shortcuts.exportNote})`}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Скачать .md</span>
              </button>
            )}

            <button
              onClick={toggleLightDark}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title={`Переключить тему (${shortcuts.toggleTheme})`}
            >
              {isCurrentThemeDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title={`Настройки (${shortcuts.openSettings})`}
            >
              <Settings className="w-4 h-4" />
            </button>

            {authUser && (
              <button
                onClick={() => openUserProfile(authUser.id, authUser.username, currentUserProfile)}
                className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-bg-hover transition text-xs"
                title={`Профиль: ${authUser.username}`}
              >
                <AvatarWithFrame
                  src={authUser.avatarUrl}
                  username={authUser.username}
                  frameStyle={userFrameStyle}
                  clanTag={userClanTag}
                  size="sm"
                  showTagBadge={false}
                />
                <span className="font-semibold text-text-normal truncate max-w-[80px]">{authUser.username}</span>
              </button>
            )}

            <button
              onClick={toggleRightOutline}
              className={`p-1.5 rounded-lg hover:bg-bg-hover transition ${
                rightOutlineOpen ? 'text-accent bg-bg-hover/50' : 'text-text-muted hover:text-text-normal'
              }`}
              title={`Структура файла (${shortcuts.toggleOutline})`}
            >
              <PanelRight className="w-4 h-4" />
            </button>
          </div>

          {/* Мобильная компактная панель (sm/md) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              onClick={() => setSearchModalOpen(true)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              title="Поиск по хранилищу (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              onClick={() => setMobileToolbarOpen((prev) => !prev)}
              className={`p-1.5 rounded-lg transition ${
                mobileToolbarOpen ? 'text-accent bg-bg-hover' : 'text-text-muted hover:bg-bg-hover hover:text-text-normal'
              }`}
              title="Панель инструментов редактора"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            <button
              onClick={toggleRightOutline}
              className={`p-1.5 rounded-lg hover:bg-bg-hover transition ${
                rightOutlineOpen ? 'text-accent bg-bg-hover/50' : 'text-text-muted hover:text-text-normal'
              }`}
              title={`Структура файла (${shortcuts.toggleOutline})`}
            >
              <PanelRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Раскрывающееся адаптивное меню инструментов на мобильных экранах */}
        {mobileToolbarOpen && (
          <div className="md:hidden border-b border-border-subtle bg-bg-secondary/95 backdrop-blur-md px-3 py-2 flex flex-col gap-2 dropdown-anim z-20 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center bg-bg-primary p-0.5 rounded-lg border border-border-subtle">
                <button
                  onClick={() => setEditorMode('reading')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition ${
                    editorMode === 'reading'
                      ? 'bg-accent text-white font-medium shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Чтение</span>
                </button>
                <button
                  onClick={() => setEditorMode('live')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition ${
                    editorMode === 'live'
                      ? 'bg-accent text-white font-medium shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Динамика</span>
                </button>
                <button
                  onClick={() => setEditorMode('editing')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition ${
                    editorMode === 'editing'
                      ? 'bg-accent text-white font-medium shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Код</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={toggleLightDark}
                  className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition border border-border-subtle"
                  title={`Переключить тему (${shortcuts.toggleTheme})`}
                >
                  {isCurrentThemeDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => {
                    setSettingsOpen(true);
                    setMobileToolbarOpen(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition border border-border-subtle"
                  title="Настройки"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {activeNote && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-border-subtle/50">
                <button
                  onClick={() => {
                    editorRef.current?.insertTable();
                    setMobileToolbarOpen(false);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs border border-border-subtle transition"
                  title="Вставить таблицу"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>Таблица</span>
                </button>

                <button
                  onClick={() => {
                    editorRef.current?.openMediaModal();
                    setMobileToolbarOpen(false);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs border border-border-subtle transition"
                  title="Вставить медиа"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Медиа</span>
                </button>

                <button
                  onClick={() => {
                    editorRef.current?.toggleFind();
                    setMobileToolbarOpen(false);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs border border-border-subtle transition"
                  title="Поиск в тексте"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Поиск</span>
                </button>

                <button
                  onClick={() => {
                    toggleSplitView();
                    setMobileToolbarOpen(false);
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs border border-border-subtle transition ${
                    splitNoteId ? 'text-accent bg-accent/15 border-accent/30' : 'bg-bg-primary hover:bg-bg-hover text-text-muted'
                  }`}
                  title="Сплит"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Сплит</span>
                </button>

                <button
                  onClick={async () => {
                    await createTaskFromNote(activeNote.id, activeNote.title || 'Без названия');
                    setTasksModalOpen(true);
                    setMobileToolbarOpen(false);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-accent/10 hover:bg-accent/20 border border-accent/25 text-accent text-xs font-medium transition"
                  title="Создать задачу"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Задача</span>
                </button>

                <button
                  onClick={() => {
                    exportNoteAsMarkdownFile(activeNote);
                    setMobileToolbarOpen(false);
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-primary hover:bg-bg-hover text-text-muted hover:text-text-normal text-xs border border-border-subtle transition"
                  title="Скачать .md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.md</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Панель вкладок (Tabs в стиле Obsidian) */}
        {openTabIds.length > 0 && (
          <div className="h-9 border-b border-border-subtle bg-bg-secondary/60 flex items-center px-2 gap-1 overflow-x-auto no-scrollbar shrink-0 select-none">
            {openTabIds.map((tabId) => {
              const tabNote = notes.find((n) => n.id === tabId);
              if (!tabNote) return null;
              if (activeGroupId === null) {
                if (tabNote.group_id) return null;
              } else {
                if (tabNote.group_id !== activeGroupId) return null;
              }
              const isActive = tabId === activeNoteId;

              return (
                <div
                  key={tabId}
                  onClick={() => {
                    setActiveNote(tabId);
                    if (isMobile) {
                      setSidebarOpen(false);
                      setRightOutlineOpen(false);
                    }
                  }}
                  className={`group flex items-center gap-1.5 px-3 py-1 rounded-md text-xs cursor-pointer transition max-w-[180px] shrink-0 border ${
                    isActive
                      ? 'bg-bg-primary text-text-normal font-medium border-border-subtle shadow-sm'
                      : 'text-text-muted hover:bg-bg-hover/60 hover:text-text-normal border-transparent'
                  }`}
                  title={formatNavigationText(tabNote.title)}
                >
                  <FileText
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-accent' : 'text-text-faint'
                    }`}
                  />
                  <span className="truncate">{formatNavigationText(tabNote.title) || 'Без названия'}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tabId);
                    }}
                    className="p-0.5 rounded hover:bg-bg-hover text-text-faint hover:text-text-normal opacity-0 group-hover:opacity-100 transition"
                    title={`Закрыть вкладку (${shortcuts.closeTab})`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            <button
              onClick={() => handleCreateNote(activeFolderId)}
              className="p-1 rounded-md hover:bg-bg-hover text-text-faint hover:text-text-normal transition shrink-0 ml-1"
              title="Новая заметка в новой вкладке"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Область редактора (С поддержкой Split View на 2 вкладки) */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          {/* Баннер режима только для чтения для роли viewer */}
          {activeNote && isCurrentGroupViewer && (
            <ReadOnlyBanner
              message="Только чтение. В этой группе у вас роль наблюдателя — редактирование заметок отключено."
              role="viewer"
            />
          )}

          <div className="flex-1 overflow-y-auto">
            {splitNote && activeNote ? (
              <div className="split-view-enter grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border-subtle h-full">
                {/* Левая панель сплита */}
                <div className="h-full overflow-y-auto border-b md:border-b-0 border-border-subtle">
                  <MizuEditor
                    key={activeNote.id}
                    ref={editorRef}
                    noteId={activeNote.id}
                    title={activeNote.title}
                    initialMarkdown={activeNote.content}
                    onChange={handleUpdateNoteContent}
                    onTitleChange={handleUpdateNoteTitle}
                    readOnly={isCurrentGroupViewer}
                  />
                </div>

                {/* Правая панель сплита */}
                <div className="h-full overflow-y-auto flex flex-col bg-bg-primary/30">
                  <div className="h-9 border-b border-border-subtle px-4 flex items-center justify-between text-xs text-text-muted bg-bg-secondary/40 shrink-0">
                    <span className="font-medium text-text-normal truncate">
                      {formatNavigationText(splitNote.title) || 'Без названия'}
                    </span>
                    <button
                      onClick={() => setSplitNoteId(null)}
                      className="p-1 rounded hover:bg-bg-hover text-text-faint hover:text-text-normal transition"
                      title="Закрыть сплит"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <MizuEditor
                      key={splitNote.id}
                      ref={splitEditorRef}
                      noteId={splitNote.id}
                      title={splitNote.title}
                      initialMarkdown={splitNote.content}
                      readOnly={isCurrentGroupViewer}
                      onChange={(targetNoteId, newContent) => {
                        handleUpdateNoteContent(targetNoteId, newContent);
                      }}
                      onTitleChange={(targetNoteId, newTitle) => {
                        handleUpdateNoteTitle(targetNoteId, newTitle);
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : activeNote ? (
              <MizuEditor
                key={activeNote.id}
                ref={editorRef}
                noteId={activeNote.id}
                title={activeNote.title}
                initialMarkdown={activeNote.content}
                onChange={handleUpdateNoteContent}
                onTitleChange={handleUpdateNoteTitle}
                readOnly={isCurrentGroupViewer}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-text-faint gap-3">
                <FileText className="w-10 h-10 opacity-30" />
                <span>Нет открытых заметок</span>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    onClick={() => handleCreateNote(activeFolderId)}
                    className="px-3.5 py-1.5 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow"
                  >
                    + Создать заметку
                  </button>
                  <button
                    onClick={() => {
                      if (sidebarOpen) {
                        const first = notes.find((n) => !n.is_deleted);
                        if (first) handleSelectNote(first.id);
                      } else {
                        setSidebarOpen(true);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-bg-secondary hover:bg-bg-hover border border-border-subtle text-text-normal text-xs font-medium transition shadow-xs flex items-center gap-1.5"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-accent" />
                    <span>Открыть заметку</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Нижняя мобильная панель быстрого доступа */}
        {isMobile && (
          <nav className="h-12 border-t border-border-subtle bg-bg-secondary px-4 flex items-center justify-around text-xs shrink-0 select-none">
            <button
              onClick={toggleLeftSidebar}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg ${
                sidebarOpen ? 'text-accent font-medium' : 'text-text-muted'
              }`}
            >
              <FolderIcon className="w-4 h-4" />
              <span className="text-[10px]">Проводник</span>
            </button>

            <button
              onClick={() => handleCreateNote(activeFolderId)}
              className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-accent text-white font-medium text-xs shadow-lg transform active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Заметка</span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg text-text-muted"
            >
              <Settings className="w-4 h-4" />
              <span className="text-[10px]">Темы</span>
            </button>

            <button
              onClick={toggleRightOutline}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg ${
                rightOutlineOpen ? 'text-accent font-medium' : 'text-text-muted'
              }`}
            >
              <ListTree className="w-4 h-4" />
              <span className="text-[10px]">Структура</span>
            </button>
          </nav>
        )}
      </main>

      {/* Правая панель: Структура файла с плавной анимацией */}
      <aside
        className={`${
          isMobile
            ? `fixed inset-y-0 right-0 z-40 w-72 shadow-2xl ${
                rightOutlineOpen ? 'translate-x-0' : 'translate-x-full'
              }`
            : `${
                rightOutlineOpen ? 'w-60 opacity-100' : 'w-0 opacity-0 translate-x-8 pointer-events-none'
              } shrink-0`
        } bg-bg-secondary border-l border-border-subtle flex flex-col select-none panel-transition overflow-hidden`}
      >
        <div className="p-3 border-b border-border-subtle flex items-center justify-between text-xs font-semibold text-text-muted min-w-[220px]">
          <span className="flex items-center gap-2">
            <ListTree className="w-3.5 h-3.5 text-accent" />
            Структура файла
          </span>
          <button
            onClick={() => setRightOutlineOpen(false)}
            className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
            title={`Свернуть структуру (${shortcuts.toggleOutline || 'Alt+2'})`}
          >
            <PanelRightClose className="w-4 h-4 text-accent" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-0.5 min-w-[220px]">
          {headings.length > 0 ? (
            headings.map((h) => (
              <button
                key={h.index}
                onClick={() => scrollToHeading(h.index)}
                style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                className={`w-full text-left py-1.5 md:py-1 pr-2 rounded-lg text-xs truncate hover:bg-bg-hover hover:text-text-normal transition ${
                  h.level === 1
                    ? 'font-semibold text-text-normal'
                    : h.level === 2
                      ? 'text-text-muted'
                      : 'text-text-faint'
                }`}
                title={h.text}
              >
                {h.text}
              </button>
            ))
          ) : (
            <div className="px-2 py-4 text-xs text-text-faint">
              Нет заголовков (## H2, ### H3)
            </div>
          )}
        </div>

        {/* Секция комментариев в заметке %% */}
        {noteComments.length > 0 && (
          <div className="border-t border-border-subtle p-2 space-y-1.5 min-w-[220px] max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between text-[11px] font-semibold text-text-muted px-1">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-accent" />
                <span>Комментарии %% ({noteComments.length})</span>
              </span>
            </div>
            <div className="space-y-1.5">
              {noteComments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-2 rounded-lg bg-bg-primary/80 border border-border-subtle text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div
                      className="flex items-center gap-1.5 cursor-pointer hover:opacity-85 transition truncate min-w-0"
                      onClick={() => openUserProfile(null, comment.author)}
                    >
                      <AvatarWithFrame
                        src={comment.avatarUrl}
                        username={comment.author}
                        frameStyle={comment.frameStyle}
                        clanTag={comment.clanTag}
                        size="sm"
                        showTagBadge={false}
                      />
                      <span className="font-semibold text-[11px] text-text-normal truncate">
                        {comment.author ? `@${comment.author}` : 'Заметка'}
                      </span>
                    </div>
                    {comment.clanTag && (
                      <span className="text-[9px] font-mono font-bold px-1 rounded bg-accent/15 text-accent border border-accent/20 shrink-0">
                        [{comment.clanTag}]
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed whitespace-pre-wrap break-words pl-0.5">
                    {comment.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Выдвижной редактор Свойств прямо в правом меню */}
        {rightPropsOpen && (
          <div className="border-t border-border-subtle p-2.5 bg-bg-primary/60 space-y-2 text-xs dropdown-anim min-w-[220px]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-text-muted">
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3 h-3 text-accent" />
                Свойства ({propEntries.length})
              </span>
              <button
                onClick={() => setRightPropsOpen(false)}
                className="text-text-faint hover:text-text-normal"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {propEntries.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {propEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-bg-secondary"
                  >
                    <span className="truncate font-mono text-[11px]">
                      <span className="text-text-muted">{k}:</span>{' '}
                      <span className="text-text-normal">{v}</span>
                    </span>
                    <button
                      onClick={() => removeNoteProperty(k)}
                      className="text-text-faint hover:text-red-400 shrink-0"
                      title="Удалить свойство"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddProperty} className="space-y-1.5">
              <div className="flex gap-1">
                <input
                  type="text"
                  placeholder="Ключ"
                  value={newPropKey}
                  onChange={(e) => setNewPropKey(e.target.value)}
                  className="w-1/2 px-2 py-1 rounded-md bg-bg-secondary border border-border-subtle text-text-normal text-[11px] outline-none focus:border-accent"
                />
                <input
                  type="text"
                  placeholder="Значение"
                  value={newPropVal}
                  onChange={(e) => setNewPropVal(e.target.value)}
                  className="w-1/2 px-2 py-1 rounded-md bg-bg-secondary border border-border-subtle text-text-normal text-[11px] outline-none focus:border-accent"
                />
              </div>
              <button
                type="submit"
                className="w-full py-1 rounded-md bg-bg-elevated hover:bg-accent hover:text-white text-text-normal text-[11px] transition"
              >
                + Добавить свойство
              </button>
            </form>
          </div>
        )}

        {/* 2 компактные строки внизу правой панели */}
        <div className="border-t border-border-subtle px-2.5 py-2 space-y-1.5 text-[11px] bg-bg-primary/40 min-w-[220px]">
          <div
            className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar"
            title="Ссылки заметки"
          >
            <Link2 className="w-3 h-3 shrink-0 text-accent" />
            {allNoteLinks.length > 0 ? (
              allNoteLinks.map((linkTitle) => (
                <button
                  key={linkTitle}
                  onClick={() => {
                    openOrCreateNoteByTitle(linkTitle);
                    if (isMobile) setRightOutlineOpen(false);
                  }}
                  className="shrink-0 px-1.5 py-0.5 rounded-md bg-bg-elevated hover:bg-bg-hover text-accent truncate max-w-[140px] transition"
                  title={`Перейти к «${linkTitle}»`}
                >
                  [[{linkTitle}]]
                </button>
              ))
            ) : (
              <span className="text-text-faint">Нет ссылок</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <div
              onClick={() => setRightPropsOpen((prev) => !prev)}
              className="flex-1 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar cursor-pointer"
              title="Нажмите, чтобы редактировать свойства заметки"
            >
              <Hash className="w-3 h-3 shrink-0 text-text-muted" />
              {activeNote && activeNote.tags.length === 0 && propEntries.length === 0 ? (
                <span className="text-text-faint hover:text-text-muted">
                  + Свойства и теги
                </span>
              ) : (
                <>
                  {activeNote?.tags.map((tag) => (
                    <span
                      key={tag}
                      className="shrink-0 px-1.5 py-0.5 rounded-md mizu-hashtag"
                    >
                      #{tag}
                    </span>
                  ))}
                  {propEntries.map(([k, v]) => (
                    <span
                      key={k}
                      className="shrink-0 px-1.5 py-0.5 rounded-md bg-bg-elevated text-text-faint font-mono hover:text-text-normal"
                      title={`${k}: ${v}`}
                    >
                      {k}:{v}
                    </span>
                  ))}
                </>
              )}
            </div>

            <button
              onClick={() => setRightPropsOpen((prev) => !prev)}
              className={`p-1 rounded-md hover:bg-bg-hover shrink-0 transition ${
                rightPropsOpen ? 'text-accent' : 'text-text-faint hover:text-text-normal'
              }`}
              title="Редактировать свойства"
            >
              <SlidersHorizontal className="w-3 h-3" />
            </button>
          </div>
        </div>
      </aside>

      {/* Модальное окно подтверждения удаления */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-bg-secondary border border-border-subtle p-5 shadow-2xl dropdown-anim">
            <div className="flex items-center gap-2.5 text-amber-400 mb-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-semibold text-sm text-text-normal">
                Подтверждение удаления
              </h3>
            </div>
            <p className="text-xs text-text-muted mb-4 leading-relaxed">
              Вы уверены, что хотите удалить {confirmDelete.type === 'note' ? 'заметку' : 'папку'}{' '}
              <b className="text-text-normal">«{confirmDelete.title}»</b>?
              {confirmDelete.type === 'folder' && ' Все вложенные заметки и подпапки будут также удалены.'}
            </p>
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-3 py-1.5 rounded-lg bg-bg-elevated hover:bg-bg-hover text-xs text-text-normal transition"
              >
                Отмена
              </button>
              <button
                onClick={executeDelete}
                className="px-3.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-xs text-white font-medium transition shadow"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно настроек кастомизации */}
      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}

      {/* Модальное окно авторизации и регистрации */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Модальное окно аккаунта */}
      <AccountModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenTracker={() => {
          setAccountModalOpen(false);
          setTasksModalOpen(true);
        }}
      />

      {/* Отдельное модальное окно встроенного таск-менеджера */}
      <TasksModal
        isOpen={tasksModalOpen}
        initialTab={tasksTab}
        onClose={() => {
          setTasksModalOpen(false);
          setTasksTab('tasks');
        }}
        onOpenNote={(noteId) => {
          const selectedNote = notes.find((n) => n.id === noteId);
          if (selectedNote) {
            setActiveGroupId(selectedNote.group_id ?? null);
          }
          openTab(noteId);
          setActiveNote(noteId);
          setTasksModalOpen(false);
        }}
      />

      {/* Глобальный поиск по всем заметкам хранилища (Ctrl+K) */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelectNote={(noteId, query) => {
          const selectedNote = notes.find((n) => n.id === noteId);
          if (selectedNote) {
            setActiveGroupId(selectedNote.group_id ?? null);
          }
          openTab(noteId);
          setActiveNote(noteId);
          if (query) {
            setTimeout(() => {
              editorRef.current?.openFind(query);
            }, 60);
          }
        }}
      />

      {/* Управление группами комьюнити: создание, участники, роли, инвайты */}
      <GroupSettingsModal
        isOpen={groupSettingsModalOpen}
        onClose={() => setGroupSettingsModalOpen(false)}
        initialGroupId={activeGroupId}
        initialTab={groupSettingsMode === 'create' ? 'create' : groupSettingsMode === 'members' ? 'members' : 'settings'}
        onGroupSelected={(gid) => setActiveGroupId(gid)}
        onOpenUserProfile={(uid, uname) => openUserProfile(uid, uname)}
      />

      {/* Канбан-доска группы */}
      {groupKanbanOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[85vh] rounded-2xl bg-bg-secondary border border-border-subtle shadow-2xl flex flex-col overflow-hidden dropdown-anim">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border-subtle bg-bg-primary/50">
              <div className="flex items-center gap-2">
                <Kanban className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-semibold text-text-normal">
                  Канбан-доска группы {groups.find((g) => g.id === activeGroupId)?.name ? `«${groups.find((g) => g.id === activeGroupId)?.name}»` : ''}
                </h2>
                {isCurrentGroupViewer && (
                  <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                    <Eye className="w-3 h-3 text-zinc-400" />
                    <span>Только чтение</span>
                  </span>
                )}
              </div>
              <button
                onClick={() => setGroupKanbanOpen(false)}
                className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <GroupKanban
                groupId={activeGroupId || (groups[0] ? groups[0].id : null)}
                readOnly={isCurrentGroupViewer}
                onOpenUserProfile={(uid, uname) => openUserProfile(uid, uname)}
                onOpenGroupSettings={() => {
                  setGroupKanbanOpen(false);
                  setGroupSettingsMode('settings');
                  setGroupSettingsModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно публичного профиля пользователя */}
      <UserProfileModal
        isOpen={userProfileModalState.isOpen}
        onClose={() => setUserProfileModalState({ isOpen: false })}
        userId={userProfileModalState.userId}
        username={userProfileModalState.username}
        initialProfile={userProfileModalState.initialProfile}
        onOpenGroup={(gid) => {
          setUserProfileModalState({ isOpen: false });
          openPublicGroup(gid);
        }}
      />

      {/* Модальное окно витрины публичной группы и каталога сообщества */}
      <PublicGroupModal
        isOpen={publicGroupModalState.isOpen}
        onClose={() => setPublicGroupModalState({ isOpen: false })}
        groupId={publicGroupModalState.groupId}
        onJoinSuccess={(grp) => {
          setActiveGroupId(grp.id);
        }}
        onOpenGroupWorkspace={(gid) => {
          setActiveGroupId(gid);
          setPublicGroupModalState({ isOpen: false });
        }}
      />

      {/* Окно патчноутов и рассылок разработчика */}
      {broadcastOpen && <BroadcastModal onClose={() => setBroadcastOpen(false)} />}
    </div>
  );
}
