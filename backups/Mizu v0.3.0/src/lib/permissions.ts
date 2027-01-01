import type { GlobalRole, GroupRole } from '../types/community';

/**
 * Матрица разрешений для ролей внутри группы
 */
export interface GroupPermissions {
  /** Возможность полностью удалить группу (только owner) */
  canDeleteGroup: boolean;
  /** Возможность передать владение группой (только owner) */
  canTransferOwnership: boolean;
  /** Возможность изменять настройки группы (имя, slug, описание, иконка, приватность) (owner, admin) */
  canManageSettings: boolean;
  /** Возможность создавать приглашения в группу (owner, admin) */
  canCreateInvites: boolean;
  /** Возможность отзывать приглашения в группу (owner, admin, moderator) */
  canRevokeInvites: boolean;
  /** Возможность исключать участников: owner, admin (below own role), moderator (below own role) */
  canKickMember: boolean;
  /** Возможность изменять роли участников: owner, admin (below own role), moderator (below own role) */
  canChangeMemberRoles: boolean;
  /** Возможность просматривать заметки группы (все роли) */
  canViewNotes: boolean;
  /** Возможность создавать заметки группы (owner, admin, moderator, helper) */
  canCreateNotes: boolean;
  /** Возможность редактировать заметки группы (owner, admin, moderator, helper) */
  canEditNotes: boolean;
  /** Возможность удалять любые чужие заметки группы (owner, admin, moderator) */
  canDeleteAnyNote: boolean;
  /** Возможность удалять свои собственные заметки (owner, admin, moderator, helper) */
  canDeleteOwnNotes: boolean;
  /** Возможность просматривать Kanban доску (все роли) */
  canViewKanban: boolean;
  /** Возможность управлять задачами (создавать / перемещать) (owner, admin, moderator, helper) */
  canManageTasks: boolean;
  /** Возможность назначать задачи (owner, admin, moderator, helper) */
  canAssignTasks: boolean;
  /** Возможность редактировать дедлайны задач (owner, admin, moderator, helper) */
  canEditTaskDeadlines: boolean;
  /** Возможность публиковать тему группы (owner, admin, moderator, helper) */
  canPublishTheme: boolean;
  /** Возможность устанавливать тему группы по умолчанию (owner, admin) */
  canSetDefaultTheme: boolean;

  // Псевдонимы и флаги обратной совместимости:
  /** Режим только для чтения (для member: просмотр заметок и канбана без права изменения) */
  isReadOnly: boolean;
  /** Возможность управлять участниками (owner, admin, moderator) */
  canManageMembers: boolean;
  /** Возможность редактировать контент группы (owner, admin, moderator, helper) */
  canEditContent: boolean;
}

/**
 * Иерархия уровней ролей внутри группы (для проверок below own role)
 */
export const GROUP_ROLE_HIERARCHY: Record<GroupRole, number> = {
  owner: 100,
  admin: 80,
  moderator: 60,
  helper: 40,
  member: 20,
};

/**
 * Проверка возможности действия над целевым участником (below own role)
 */
export function canManageTargetMember(
  actorRole: GroupRole | string | null | undefined,
  targetRole: GroupRole | string | null | undefined
): boolean {
  if (!actorRole || !targetRole) return false;
  if (actorRole === 'owner') return true;
  const actorWeight = GROUP_ROLE_HIERARCHY[actorRole as GroupRole] || 0;
  const targetWeight = GROUP_ROLE_HIERARCHY[targetRole as GroupRole] || 0;
  return actorWeight > targetWeight;
}

/**
 * Матрица разрешений для глобальных ролей платформы
 */
export interface GlobalPermissions {
  /** Право модерировать контент сообщества */
  canModerate: boolean;
  /** Доступ к глобальным настройкам платформы */
  canManageGlobalSettings: boolean;
  /** Право помечать темы как рекомендованные (featured) */
  canFeatureThemes: boolean;
  /** Право выдавать верификацию пользователям */
  canVerifyUsers: boolean;
  /** Доступ к функциям ядра команды / dev tools */
  canAccessCoreFeatures: boolean;
  /** Является ли персонал/командой сервиса */
  isStaff: boolean;
  /** Автоматическая верификация */
  isVerified: boolean;
  /** Доступ к созданию/публикации патчноутов (broadcast) */
  canManageBroadcasts: boolean;
  /** Доступ к темам с обоями (wallpaper themes) */
  canUseWallpaperThemes: boolean;
}

/**
 * Точная матрица разрешений для ролей группы:
 * - canDeleteGroup: owner only
 * - canTransferOwnership: owner only
 * - canManageSettings: owner, admin
 * - canCreateInvites: owner, admin
 * - canRevokeInvites: owner, admin, moderator
 * - canKickMember: owner, admin (below own role), moderator (below own role)
 * - canChangeMemberRoles: owner, admin (below own role), moderator (below own role)
 * - canViewNotes: all roles
 * - canCreateNotes: owner, admin, moderator, helper
 * - canEditNotes: owner, admin, moderator, helper
 * - canDeleteAnyNote: owner, admin, moderator; helper can delete only own notes
 * - canViewKanban: all roles
 * - canManageTasks (create/move): owner, admin, moderator, helper
 * - canAssignTasks: owner, admin, moderator, helper
 * - canEditTaskDeadlines: owner, admin, moderator, helper
 * - canPublishTheme: owner, admin, moderator, helper
 * - canSetDefaultTheme: owner, admin
 */
export const GROUP_PERMISSIONS_MATRIX: Record<GroupRole, GroupPermissions> = {
  owner: {
    canDeleteGroup: true,
    canTransferOwnership: true,
    canManageSettings: true,
    canCreateInvites: true,
    canRevokeInvites: true,
    canKickMember: true,
    canChangeMemberRoles: true,
    canViewNotes: true,
    canCreateNotes: true,
    canEditNotes: true,
    canDeleteAnyNote: true,
    canDeleteOwnNotes: true,
    canViewKanban: true,
    canManageTasks: true,
    canAssignTasks: true,
    canEditTaskDeadlines: true,
    canPublishTheme: true,
    canSetDefaultTheme: true,
    isReadOnly: false,
    canManageMembers: true,
    canEditContent: true,
  },
  admin: {
    canDeleteGroup: false,
    canTransferOwnership: false,
    canManageSettings: true,
    canCreateInvites: true,
    canRevokeInvites: true,
    canKickMember: true,
    canChangeMemberRoles: true,
    canViewNotes: true,
    canCreateNotes: true,
    canEditNotes: true,
    canDeleteAnyNote: true,
    canDeleteOwnNotes: true,
    canViewKanban: true,
    canManageTasks: true,
    canAssignTasks: true,
    canEditTaskDeadlines: true,
    canPublishTheme: true,
    canSetDefaultTheme: true,
    isReadOnly: false,
    canManageMembers: true,
    canEditContent: true,
  },
  moderator: {
    canDeleteGroup: false,
    canTransferOwnership: false,
    canManageSettings: false,
    canCreateInvites: false,
    canRevokeInvites: true,
    canKickMember: true,
    canChangeMemberRoles: true,
    canViewNotes: true,
    canCreateNotes: true,
    canEditNotes: true,
    canDeleteAnyNote: true,
    canDeleteOwnNotes: true,
    canViewKanban: true,
    canManageTasks: true,
    canAssignTasks: true,
    canEditTaskDeadlines: true,
    canPublishTheme: true,
    canSetDefaultTheme: false,
    isReadOnly: false,
    canManageMembers: true,
    canEditContent: true,
  },
  helper: {
    canDeleteGroup: false,
    canTransferOwnership: false,
    canManageSettings: false,
    canCreateInvites: false,
    canRevokeInvites: false,
    canKickMember: false,
    canChangeMemberRoles: false,
    canViewNotes: true,
    canCreateNotes: true,
    canEditNotes: true,
    canDeleteAnyNote: false,
    canDeleteOwnNotes: true,
    canViewKanban: true,
    canManageTasks: true,
    canAssignTasks: true,
    canEditTaskDeadlines: true,
    canPublishTheme: true,
    canSetDefaultTheme: false,
    isReadOnly: false,
    canManageMembers: false,
    canEditContent: true,
  },
  member: {
    canDeleteGroup: false,
    canTransferOwnership: false,
    canManageSettings: false,
    canCreateInvites: false,
    canRevokeInvites: false,
    canKickMember: false,
    canChangeMemberRoles: false,
    canViewNotes: true,
    canCreateNotes: false,
    canEditNotes: false,
    canDeleteAnyNote: false,
    canDeleteOwnNotes: false,
    canViewKanban: true,
    canManageTasks: false,
    canAssignTasks: false,
    canEditTaskDeadlines: false,
    canPublishTheme: false,
    canSetDefaultTheme: false,
    isReadOnly: true,
    canManageMembers: false,
    canEditContent: false,
  },
};

/**
 * Базовые разрешения для обновленного списка глобальных ролей:
 * - 'mizu' (System Architect / owner / root)
 * - 'developer'
 * - 'project_manager'
 * - 'tester' (Tester / Designer)
 * - 'community_manager'
 * - 'partner'
 * - 'beta_tester'
 * - 'member'
 * - 'user' (default для всех новых/текущих пользователей)
 */
export const GLOBAL_PERMISSIONS_MATRIX: Record<GlobalRole, GlobalPermissions> = {
  mizu: {
    canModerate: true,
    canManageGlobalSettings: true,
    canFeatureThemes: true,
    canVerifyUsers: true,
    canAccessCoreFeatures: true,
    isStaff: true,
    isVerified: true,
    canManageBroadcasts: true,
    canUseWallpaperThemes: true,
  },
  developer: {
    canModerate: true,
    canManageGlobalSettings: true,
    canFeatureThemes: true,
    canVerifyUsers: true,
    canAccessCoreFeatures: true,
    isStaff: true,
    isVerified: true,
    canManageBroadcasts: true,
    canUseWallpaperThemes: true,
  },
  project_manager: {
    canModerate: true,
    canManageGlobalSettings: true,
    canFeatureThemes: true,
    canVerifyUsers: true,
    canAccessCoreFeatures: true,
    isStaff: true,
    isVerified: true,
    canManageBroadcasts: true,
    canUseWallpaperThemes: true,
  },
  tester: {
    canModerate: true,
    canManageGlobalSettings: false,
    canFeatureThemes: true,
    canVerifyUsers: false,
    canAccessCoreFeatures: true,
    isStaff: true,
    isVerified: true,
    canManageBroadcasts: false,
    canUseWallpaperThemes: true,
  },
  community_manager: {
    canModerate: true,
    canManageGlobalSettings: false,
    canFeatureThemes: true,
    canVerifyUsers: true,
    canAccessCoreFeatures: true,
    isStaff: true,
    isVerified: true,
    canManageBroadcasts: true,
    canUseWallpaperThemes: true,
  },
  partner: {
    canModerate: false,
    canManageGlobalSettings: false,
    canFeatureThemes: true,
    canVerifyUsers: false,
    canAccessCoreFeatures: false,
    isStaff: false,
    isVerified: true,
    canManageBroadcasts: false,
    canUseWallpaperThemes: true,
  },
  beta_tester: {
    canModerate: false,
    canManageGlobalSettings: false,
    canFeatureThemes: false,
    canVerifyUsers: false,
    canAccessCoreFeatures: true,
    isStaff: false,
    isVerified: true,
    canManageBroadcasts: false,
    canUseWallpaperThemes: true,
  },
  member: {
    canModerate: false,
    canManageGlobalSettings: false,
    canFeatureThemes: false,
    canVerifyUsers: false,
    canAccessCoreFeatures: false,
    isStaff: false,
    isVerified: false,
    canManageBroadcasts: false,
    canUseWallpaperThemes: true,
  },
  user: {
    canModerate: false,
    canManageGlobalSettings: false,
    canFeatureThemes: false,
    canVerifyUsers: false,
    canAccessCoreFeatures: false,
    isStaff: false,
    isVerified: false,
    canManageBroadcasts: false,
    canUseWallpaperThemes: false,
  },
};

const DEFAULT_READONLY_PERMISSIONS: GroupPermissions = {
  canDeleteGroup: false,
  canTransferOwnership: false,
  canManageSettings: false,
  canCreateInvites: false,
  canRevokeInvites: false,
  canKickMember: false,
  canChangeMemberRoles: false,
  canViewNotes: true,
  canCreateNotes: false,
  canEditNotes: false,
  canDeleteAnyNote: false,
  canDeleteOwnNotes: false,
  canViewKanban: true,
  canManageTasks: false,
  canAssignTasks: false,
  canEditTaskDeadlines: false,
  canPublishTheme: false,
  canSetDefaultTheme: false,
  isReadOnly: true,
  canManageMembers: false,
  canEditContent: false,
};

const DEFAULT_GLOBAL_PERMISSIONS: GlobalPermissions = {
  canModerate: false,
  canManageGlobalSettings: false,
  canFeatureThemes: false,
  canVerifyUsers: false,
  canAccessCoreFeatures: false,
  isStaff: false,
  isVerified: false,
  canManageBroadcasts: false,
  canUseWallpaperThemes: false,
};

/**
 * Получить матрицу прав для роли в группе с поддержкой устаревших алиасов
 */
export function getGroupPermissions(role?: GroupRole | string | null): GroupPermissions {
  if (!role) {
    return DEFAULT_READONLY_PERMISSIONS;
  }
  // Поддержка устаревших значений editor / viewer
  if (role === 'editor') return GROUP_PERMISSIONS_MATRIX.helper;
  if (role === 'viewer') return GROUP_PERMISSIONS_MATRIX.member;

  return GROUP_PERMISSIONS_MATRIX[role as GroupRole] || DEFAULT_READONLY_PERMISSIONS;
}

/**
 * Проверить конкретное разрешение внутри группы
 */
export function hasGroupPermission(
  role: GroupRole | string | null | undefined,
  permission: keyof GroupPermissions
): boolean {
  const perms = getGroupPermissions(role);
  return Boolean(perms[permission]);
}

/**
 * Алиас для удобства
 */
export const canPerform = hasGroupPermission;

/**
 * Получить матрицу глобальных прав с поддержкой устаревших ролей
 */
export function getGlobalPermissions(role?: GlobalRole | string | null): GlobalPermissions {
  if (!role) {
    return DEFAULT_GLOBAL_PERMISSIONS;
  }
  // Обратная совместимость для старых ролей
  if (role === 'core_team') return GLOBAL_PERMISSIONS_MATRIX.mizu;
  if (role === 'moderator') return GLOBAL_PERMISSIONS_MATRIX.community_manager;
  if (role === 'verified_creator') return GLOBAL_PERMISSIONS_MATRIX.partner;
  if (role === 'supporter') return GLOBAL_PERMISSIONS_MATRIX.beta_tester;

  return GLOBAL_PERMISSIONS_MATRIX[role as GlobalRole] || DEFAULT_GLOBAL_PERMISSIONS;
}

/**
 * Проверить конкретное глобальное разрешение
 */
export function hasGlobalPermission(
  role: GlobalRole | string | null | undefined,
  permission: keyof GlobalPermissions
): boolean {
  const perms = getGlobalPermissions(role);
  return Boolean(perms[permission]);
}

/**
 * Алиас для глобальных проверок
 */
export const canPerformGlobal = hasGlobalPermission;

/**
 * Метаданные бейджа глобальной роли
 */
export interface RoleBadgeMeta {
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
  border: string;
  icon: string;
}

export function getGlobalRoleBadge(role?: GlobalRole | string | null): RoleBadgeMeta | null {
  switch (role) {
    case 'mizu':
    case 'core_team':
      return {
        label: 'Mizu Root',
        shortLabel: 'ROOT',
        color: '#ec4899',
        bg: 'rgba(236, 72, 153, 0.12)',
        border: 'rgba(236, 72, 153, 0.35)',
        icon: '👑',
      };
    case 'developer':
      return {
        label: 'Developer',
        shortLabel: 'DEV',
        color: '#6366f1',
        bg: 'rgba(99, 102, 241, 0.12)',
        border: 'rgba(99, 102, 241, 0.35)',
        icon: '💻',
      };
    case 'project_manager':
      return {
        label: 'Project Manager',
        shortLabel: 'PM',
        color: '#3b82f6',
        bg: 'rgba(59, 130, 246, 0.12)',
        border: 'rgba(59, 130, 246, 0.35)',
        icon: '📋',
      };
    case 'tester':
      return {
        label: 'Tester / Designer',
        shortLabel: 'TEST',
        color: '#14b8a6',
        bg: 'rgba(20, 184, 166, 0.12)',
        border: 'rgba(20, 184, 166, 0.35)',
        icon: '🎨',
      };
    case 'community_manager':
    case 'moderator':
      return {
        label: 'Community Manager',
        shortLabel: 'CM',
        color: '#8b5cf6',
        bg: 'rgba(139, 92, 246, 0.12)',
        border: 'rgba(139, 92, 246, 0.35)',
        icon: '⚖️',
      };
    case 'partner':
    case 'verified_creator':
      return {
        label: 'Partner',
        shortLabel: 'PARTNER',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.35)',
        icon: '🤝',
      };
    case 'beta_tester':
    case 'supporter':
      return {
        label: 'Beta Tester',
        shortLabel: 'BETA',
        color: '#06b6d4',
        bg: 'rgba(6, 182, 212, 0.12)',
        border: 'rgba(6, 182, 212, 0.35)',
        icon: '🧪',
      };
    case 'member':
      return {
        label: 'Member',
        shortLabel: 'MEMBER',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.35)',
        icon: '🌱',
      };
    case 'user':
    default:
      return null;
  }
}

/**
 * Идентификаторы пользователей с правами владельца ядра (Root / System Architect)
 */
export const MIZU_ROOT_USER_IDS: string[] = ['b68fb193-c504-4693-ad0f-cf3de183cfcc'];

/**
 * Определяет глобальную роль пользователя с учетом привилегированных root-аккаунтов
 */
export function resolveUserGlobalRole(userId?: string | null, assignedRole?: GlobalRole | string | null): GlobalRole {
  if (userId && MIZU_ROOT_USER_IDS.includes(userId)) {
    return 'mizu';
  }
  if (!assignedRole) return 'user';
  return (assignedRole as GlobalRole);
}

/**
 * Метаданные бейджа роли в группе
 */
export function getGroupRoleBadge(role?: GroupRole | string | null): { label: string; color: string; bg: string } {
  switch (role) {
    case 'owner':
      return { label: 'Mizu', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' };
    case 'admin':
      return { label: 'Администратор', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
    case 'moderator':
      return { label: 'Модератор', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' };
    case 'helper':
    case 'editor':
      return { label: 'Хелпер', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
    case 'member':
    case 'viewer':
    default:
      return { label: 'Участник', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.12)' };
  }
}
