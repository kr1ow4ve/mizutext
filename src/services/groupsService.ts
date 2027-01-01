import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type {
  Group,
  GroupInvite,
  GroupMember,
  GroupRole,
  GroupInviteMode,
  GroupJoinRequest,
  FrameStyle,
  UserProfile,
} from '../types/community';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string | null | undefined): id is string {
  return Boolean(id && UUID_REGEX.test(id));
}

function generateRandomToken(bytes = 20): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'group'
  );
}

// Хранилище локальных групп для бесперебойной работы даже при отсутствии таблиц в Supabase
const LOCAL_GROUPS_KEY = 'mizu_community_local_groups';
const LOCAL_MEMBERS_KEY = 'mizu_community_local_members';
const LOCAL_INVITES_KEY = 'mizu_community_local_invites';
const LOCAL_JOIN_REQUESTS_KEY = 'mizu_community_local_join_requests';

function getLocalGroups(): Group[] {
  try {
    const raw = localStorage.getItem(LOCAL_GROUPS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalGroups(groups: Group[]): void {
  try {
    localStorage.setItem(LOCAL_GROUPS_KEY, JSON.stringify(groups));
  } catch {
    // ignore
  }
}

function getLocalMembers(): GroupMember[] {
  try {
    const raw = localStorage.getItem(LOCAL_MEMBERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalMembers(members: GroupMember[]): void {
  try {
    localStorage.setItem(LOCAL_MEMBERS_KEY, JSON.stringify(members));
  } catch {
    // ignore
  }
}

function getLocalInvites(): GroupInvite[] {
  try {
    const raw = localStorage.getItem(LOCAL_INVITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalInvites(invites: GroupInvite[]): void {
  try {
    localStorage.setItem(LOCAL_INVITES_KEY, JSON.stringify(invites));
  } catch {
    // ignore
  }
}

function getLocalJoinRequests(): GroupJoinRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_JOIN_REQUESTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalJoinRequests(requests: GroupJoinRequest[]): void {
  try {
    localStorage.setItem(LOCAL_JOIN_REQUESTS_KEY, JSON.stringify(requests));
  } catch {
    // ignore
  }
}

export interface CreateGroupParams {
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
  tag?: string | null;
  tag_bg?: string | null;
  tag_color?: string | null;
  frame_style?: FrameStyle | null;
  is_private?: boolean;
  is_public?: boolean;
  show_tag_on_members?: boolean;
  show_members_list?: boolean;
  invite_mode?: GroupInviteMode;
}

export interface InviteMemberParams {
  email?: string;
  userId?: string;
  username?: string;
  role?: GroupRole;
}

/**
 * Сервис работы с группами (Mizu Community Groups, участники, инвайты).
 * Поддерживает гибридный режим: работа с базой Supabase и отказоустойчивое сохранение в localStorage.
 */
export const groupsService = {
  /**
   * Загрузить все группы пользователя.
   */
  async fetchUserGroups(userId?: string): Promise<Group[]> {
    const localGroups = getLocalGroups();

    let currentUserId = userId;
    if (!currentUserId) {
      currentUserId = useAuthStore.getState().user?.id;
    }
    if (!currentUserId) {
      try {
        const { data: authData } = await supabase.auth.getUser();
        currentUserId = authData.user?.id;
      } catch {
        // ignore
      }
    }

    if (!currentUserId) {
      return localGroups;
    }

    try {
      // 1. Получаем список ID групп пользователя из Supabase
      const { data: memberRows, error: memberError } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('user_id', currentUserId);

      if (!memberError && memberRows && memberRows.length > 0) {
        const groupIds = memberRows.map((r) => r.group_id).filter(isValidUuid);
        if (groupIds.length > 0) {
          const { data: remoteGroups, error: groupsError } = await supabase
            .from('groups')
            .select('*')
            .in('id', groupIds)
            .order('created_at', { ascending: false });

          if (!groupsError && remoteGroups) {
            const map = new Map<string, Group>();
            for (const g of localGroups) map.set(g.id, g);
            for (const g of remoteGroups) {
              const normalizedGroup: Group = {
                ...g,
                is_private: g.is_private ?? false,
                is_public: g.is_public ?? (!g.is_private),
              };
              map.set(g.id, normalizedGroup);

              // Автоматическое лечение: если открытая группа владельца имела is_private = true в БД,
              // обновляем ее до is_private = false, чтобы она стала доступной в общем каталоге
              if (normalizedGroup.is_public && g.is_private === true && g.owner_id === currentUserId) {
                void supabase
                  .from('groups')
                  .update({ is_private: false })
                  .eq('id', g.id)
                  .then(() => {}, () => {});
              }
            }
            const merged = Array.from(map.values());
            saveLocalGroups(merged);
            return merged;
          }
        }
      }
    } catch (e) {
      console.warn('[groupsService] Remote fetch failed, using local groups:', e);
    }

    return localGroups;
  },

  /**
   * Получить конкретную группу по ее ID.
   */
  async fetchGroupById(groupId: string): Promise<Group | null> {
    const local = getLocalGroups().find((g) => g.id === groupId);
    if (local) return local;

    if (!isValidUuid(groupId)) return null;

    try {
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single();

      if (!error && data) return data;
    } catch {
      // ignore
    }

    return null;
  },

  /**
   * Создать новую группу. Текущий пользователь автоматически становится owner.
   */
  async createGroup(params: CreateGroupParams): Promise<Group> {
    const authStoreUser = useAuthStore.getState().user;
    let userId = authStoreUser?.id;

    if (!userId) {
      try {
        const { data } = await supabase.auth.getUser();
        userId = data.user?.id;
      } catch {
        // ignore
      }
    }

    const cleanName = params.name ? params.name.trim() : '';
    if (cleanName.length < 6) {
      throw new Error('Название группы должно содержать минимум 6 символов');
    }

    const currentUserId = userId || 'local-user';
    const baseSlug = slugify(params.slug?.trim() || cleanName) || 'group';
    let uniqueSlug = baseSlug;
    const localGroups = getLocalGroups();
    if (localGroups.some((g) => g.slug === uniqueSlug)) {
      let counter = 2;
      while (localGroups.some((g) => g.slug === `${baseSlug}-${counter}`)) {
        counter++;
      }
      uniqueSlug = `${baseSlug}-${counter}`;
    }

    const newId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `grp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const cleanTag = params.tag
      ? params.tag.trim().toUpperCase().replace(/[\[\]]/g, '').replace(/[^A-Za-z0-9/^*-]/g, '').slice(0, 6)
      : null;

    const isPrivateCalculated = params.is_private === true && !params.is_public;
    const isPublicCalculated = params.is_public ?? (!isPrivateCalculated);

    const newGroup: Group = {
      id: newId,
      owner_id: currentUserId,
      name: cleanName,
      slug: uniqueSlug,
      description: params.description ?? null,
      icon: params.icon ?? '👥',
      tag: cleanTag && cleanTag.length >= 2 ? cleanTag : null,
      tag_bg: params.tag_bg ?? null,
      tag_color: params.tag_color ?? null,
      frame_style: params.frame_style ?? null,
      is_private: isPrivateCalculated,
      is_public: isPublicCalculated,
      show_tag_on_members: params.show_tag_on_members ?? true,
      show_members_list: params.show_members_list ?? true,
      invite_mode: params.invite_mode || 'link',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // 1. Всегда сохраняем группу локально
    const currentLocal = getLocalGroups().filter((g) => g.id !== newId);
    saveLocalGroups([newGroup, ...currentLocal]);

    // Добавляем создателя в список участников
    const members = getLocalMembers().filter((m) => m.group_id !== newId || m.user_id !== currentUserId);
    members.push({
      group_id: newId,
      user_id: currentUserId,
      role: 'owner',
      joined_at: new Date().toISOString(),
      profile: {
        id: currentUserId,
        username: authStoreUser?.username || 'Вы',
        display_name: authStoreUser?.displayName || authStoreUser?.username || 'Mizu',
        avatar_url: authStoreUser?.avatarUrl || null,
      },
    });
    saveLocalMembers(members);

    // 2. Если настроен Supabase и есть валидный UUID пользователя, пробуем синхронизировать в облако
    if (isValidUuid(currentUserId)) {
      try {
        const payload = {
          owner_id: currentUserId,
          name: newGroup.name,
          slug: newGroup.slug,
          description: newGroup.description,
          icon: newGroup.icon,
          tag: newGroup.tag,
          tag_bg: newGroup.tag_bg,
          tag_color: newGroup.tag_color,
          frame_style: newGroup.frame_style,
          is_private: newGroup.is_private,
          is_public: newGroup.is_public,
          show_tag_on_members: newGroup.show_tag_on_members,
          show_members_list: newGroup.show_members_list,
          invite_mode: newGroup.invite_mode,
        };

        let remoteGroupResult: any = null;
        const { data: remoteGroup, error: groupError } = await supabase
          .from('groups')
          .insert(payload)
          .select()
          .single();

        if (!groupError && remoteGroup) {
          remoteGroupResult = remoteGroup;
        } else if (groupError) {
          // Фолбек: если в старой схеме PostgreSQL отсутствуют колонки is_public или tag_bg,
          // вставляем только базовый набор полей с is_private: false
          const safePayload = {
            owner_id: currentUserId,
            name: newGroup.name,
            slug: newGroup.slug,
            description: newGroup.description,
            icon: newGroup.icon,
            tag: newGroup.tag,
            frame_style: newGroup.frame_style,
            is_private: newGroup.is_private,
          };
          const { data: fallbackGroup } = await supabase
            .from('groups')
            .insert(safePayload)
            .select()
            .single();
          if (fallbackGroup) {
            remoteGroupResult = fallbackGroup;
          }
        }

        if (remoteGroupResult) {
          try {
            await supabase.from('group_members').upsert(
              {
                group_id: remoteGroupResult.id,
                user_id: currentUserId,
                role: 'owner',
              },
              { onConflict: 'group_id,user_id' }
            );
          } catch {
            // ignore
          }

          const updatedGroup: Group = {
            ...remoteGroupResult,
            is_private: remoteGroupResult.is_private ?? isPrivateCalculated,
            is_public: remoteGroupResult.is_public ?? isPublicCalculated,
          };

          // Обновляем локальный кэш настоящим UUID из базы
          const updatedLocal = getLocalGroups().map((g) => (g.id === newId ? updatedGroup : g));
          saveLocalGroups(updatedLocal);
          return updatedGroup;
        }
      } catch (e) {
        console.warn('[groupsService] Cloud insert skipped or failed (community schema pending):', e);
      }
    }

    return newGroup;
  },

  /**
   * Обновить информацию о группе.
   */
  async updateGroup(
    groupId: string,
    changes: Partial<Pick<Group, 'name' | 'slug' | 'description' | 'icon' | 'is_private' | 'is_public' | 'tag' | 'tag_bg' | 'tag_color' | 'frame_style' | 'show_tag_on_members' | 'show_members_list' | 'invite_mode'>>
  ): Promise<Group> {
    const local = getLocalGroups();
    const target = local.find((g) => g.id === groupId);

    const sanitizedChanges = { ...changes };
    if (sanitizedChanges.name !== undefined) {
      const cleanName = sanitizedChanges.name.trim();
      if (cleanName.length < 6) {
        throw new Error('Название группы должно содержать минимум 6 символов');
      }
      sanitizedChanges.name = cleanName;
    }
    if (sanitizedChanges.tag !== undefined) {
      if (sanitizedChanges.tag) {
        const cleanTag = sanitizedChanges.tag.trim().toUpperCase().replace(/[\[\]]/g, '').replace(/[^A-Za-z0-9/^*-]/g, '').slice(0, 6);
        sanitizedChanges.tag = cleanTag.length >= 2 ? cleanTag : null;
      } else {
        sanitizedChanges.tag = null;
      }
    }

    if (sanitizedChanges.is_public !== undefined) {
      if (sanitizedChanges.is_public) {
        sanitizedChanges.is_private = false;
      }
    }
    if (sanitizedChanges.invite_mode === 'open') {
      sanitizedChanges.is_private = false;
      sanitizedChanges.is_public = true;
    }

    const updated: Group = {
      ...(target || {
        id: groupId,
        owner_id: 'local-user',
        name: 'Группа',
        slug: 'group',
        created_at: new Date().toISOString(),
        is_private: false,
      }),
      ...sanitizedChanges,
      updated_at: new Date().toISOString(),
    };

    saveLocalGroups(local.map((g) => (g.id === groupId ? updated : g)));

    if (isValidUuid(groupId)) {
      try {
        const { data, error } = await supabase
          .from('groups')
          .update(sanitizedChanges)
          .eq('id', groupId)
          .select()
          .single();

        if (!error && data) return data;

        // Фолбек: если PostgreSQL вернул ошибку схемы (например, колонка is_public еще не добавлена),
        // обновляем базовый набор полей с is_private: false
        if (error) {
          const safePayload: Record<string, any> = {};
          if (sanitizedChanges.name !== undefined) safePayload.name = sanitizedChanges.name;
          if (sanitizedChanges.slug !== undefined) safePayload.slug = sanitizedChanges.slug;
          if (sanitizedChanges.description !== undefined) safePayload.description = sanitizedChanges.description;
          if (sanitizedChanges.icon !== undefined) safePayload.icon = sanitizedChanges.icon;
          if (sanitizedChanges.tag !== undefined) safePayload.tag = sanitizedChanges.tag;
          if (sanitizedChanges.frame_style !== undefined) safePayload.frame_style = sanitizedChanges.frame_style;
          if (sanitizedChanges.is_private !== undefined) safePayload.is_private = sanitizedChanges.is_private;

          const { data: fallbackData } = await supabase
            .from('groups')
            .update(safePayload)
            .eq('id', groupId)
            .select()
            .single();

          if (fallbackData) return fallbackData;
        }
      } catch {
        // ignore
      }
    }

    return updated;
  },

  /**
   * Удалить группу.
   */
  async deleteGroup(groupId: string): Promise<void> {
    const local = getLocalGroups().filter((g) => g.id !== groupId);
    saveLocalGroups(local);

    const members = getLocalMembers().filter((m) => m.group_id !== groupId);
    saveLocalMembers(members);

    if (isValidUuid(groupId)) {
      try {
        await supabase.from('groups').delete().eq('id', groupId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Пригласить участника в группу.
   */
  async inviteMember(
    groupId: string,
    target: string | InviteMemberParams,
    role: GroupRole = 'member'
  ): Promise<GroupInvite> {
    const authStoreUser = useAuthStore.getState().user;
    const invitedBy = authStoreUser?.id || null;
    const token = generateRandomToken(24);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    let targetEmail: string | null = null;
    let targetUserId: string | null = null;
    let inviteRole: GroupRole = role;

    if (typeof target === 'string') {
      const clean = target.trim();
      if (clean.includes('@') && clean.includes('.')) {
        targetEmail = clean.toLowerCase();
      } else if (UUID_REGEX.test(clean)) {
        targetUserId = clean;
      } else {
        const usernameClean = clean.replace(/^@+/, '');
        try {
          const { data: foundUser } = await supabase
            .from('profiles')
            .select('id')
            .ilike('username', usernameClean)
            .maybeSingle();
          if (foundUser?.id) {
            targetUserId = foundUser.id;
          }
        } catch {
          // ignore
        }
      }
    } else {
      targetEmail = target.email?.trim().toLowerCase() || null;
      targetUserId = target.userId && isValidUuid(target.userId) ? target.userId : null;
      if (target.role) {
        inviteRole = target.role;
      }
    }

    const newInvite: GroupInvite = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `inv-${Date.now()}`,
      group_id: groupId,
      invited_by: invitedBy,
      email: targetEmail,
      user_id: targetUserId && isValidUuid(targetUserId) ? targetUserId : null,
      token,
      role: inviteRole,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };

    const invites = getLocalInvites();
    saveLocalInvites([newInvite, ...invites]);

    if (isValidUuid(groupId)) {
      try {
        const { data } = await supabase
          .from('group_invites')
          .insert({
            group_id: groupId,
            invited_by: isValidUuid(invitedBy) ? invitedBy : null,
            email: newInvite.email,
            user_id: newInvite.user_id,
            token: newInvite.token,
            role: newInvite.role,
            expires_at: newInvite.expires_at,
          })
          .select()
          .single();

        if (data) return data;
      } catch {
        // ignore
      }
    }

    return newInvite;
  },

  /**
   * Сгенерировать готовую инвайт-ссылку для группы.
   */
  async generateInviteLink(
    groupId: string,
    role: GroupRole = 'member'
  ): Promise<{ token: string; url: string; invite: GroupInvite }> {
    const invite = await this.inviteMember(groupId, {}, role);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}${import.meta.env.BASE_URL}#invite=${invite.token}`;
    return { token: invite.token, url, invite };
  },

  /**
   * Принять приглашение в группу по токену.
   */
  async acceptInvite(token: string): Promise<{ group: Group; role: GroupRole }> {
    const cleanToken = token.trim();
    if (!cleanToken) {
      throw new Error('Токен приглашения не указан');
    }

    const authStoreUser = useAuthStore.getState().user;
    const currentUserId = authStoreUser?.id || 'local-user';

    // 1. Проверяем локальные инвайты
    const localInvite = getLocalInvites().find((i) => i.token === cleanToken);
    if (localInvite) {
      const group = await this.fetchGroupById(localInvite.group_id);
      if (group) {
        const members = getLocalMembers().filter(
          (m) => m.group_id !== group.id || m.user_id !== currentUserId
        );
        members.push({
          group_id: group.id,
          user_id: currentUserId,
          role: localInvite.role,
          joined_at: new Date().toISOString(),
          profile: {
            id: currentUserId,
            username: authStoreUser?.username || 'Участник',
            display_name: authStoreUser?.displayName || authStoreUser?.username,
            avatar_url: authStoreUser?.avatarUrl || null,
          },
        });
        saveLocalMembers(members);
        return { group, role: localInvite.role };
      }
    }

    // 2. Пробуем Supabase
    try {
      const { data: invite } = await supabase
        .from('group_invites')
        .select('*')
        .eq('token', cleanToken)
        .is('accepted_at', null)
        .maybeSingle();

      if (invite) {
        const group = await this.fetchGroupById(invite.group_id);
        if (group) {
          try {
            await supabase.from('group_members').upsert({
              group_id: group.id,
              user_id: currentUserId,
              role: invite.role,
            });
            await supabase
              .from('group_invites')
              .update({ accepted_at: new Date().toISOString() })
              .eq('id', invite.id);
          } catch {
            // ignore
          }

          return { group, role: invite.role as GroupRole };
        }
      }
    } catch {
      // ignore
    }

    throw new Error('Приглашение не найдено или истек срок его действия');
  },

  /**
   * Покинуть группу.
   */
  async leaveGroup(groupId: string, userId?: string): Promise<void> {
    const authStoreUser = useAuthStore.getState().user;
    const currentUserId = userId || authStoreUser?.id || 'local-user';

    const members = getLocalMembers().filter(
      (m) => !(m.group_id === groupId && m.user_id === currentUserId)
    );
    saveLocalMembers(members);

    if (isValidUuid(groupId) && isValidUuid(currentUserId)) {
      try {
        await supabase
          .from('group_members')
          .delete()
          .eq('group_id', groupId)
          .eq('user_id', currentUserId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Загрузить список участников группы с данными их профилей.
   */
  async fetchGroupMembers(groupId: string): Promise<GroupMember[]> {
    const authStoreUser = useAuthStore.getState().user;
    const local = getLocalMembers().filter((m) => m.group_id === groupId);

    if (isValidUuid(groupId)) {
      try {
        const { data: members, error } = await supabase
          .from('group_members')
          .select('group_id, user_id, role, joined_at')
          .eq('group_id', groupId)
          .order('joined_at', { ascending: true });

        if (!error && members && members.length > 0) {
          const userIds = members.map((m) => m.user_id).filter(isValidUuid);
          let profileMap = new Map<string, GroupMember['profile']>();

          if (userIds.length > 0) {
            try {
              const { data: profiles } = await supabase
                .from('profiles')
                .select(
                  'id, username, display_name, avatar_url, avatar_storage_path, email, global_role, is_verified, fun_tags, active_group_id'
                )
                .in('id', userIds);

              if (profiles) {
                profileMap = new Map(profiles.map((p) => [p.id, p]));
              }
            } catch {
              // ignore
            }
          }

          const remoteMembers: GroupMember[] = members.map((m) => ({
            group_id: m.group_id,
            user_id: m.user_id,
            role: m.role as GroupRole,
            joined_at: m.joined_at,
            profile: profileMap.get(m.user_id),
          }));

          saveLocalMembers(remoteMembers);
          return remoteMembers;
        }
      } catch {
        // ignore
      }
    }

    if (local.length > 0) {
      return local;
    }

    // Синтезируем владельца, если участников пока нет в хранилище
    return [
      {
        group_id: groupId,
        user_id: authStoreUser?.id || 'local-user',
        role: 'owner',
        joined_at: new Date().toISOString(),
        profile: {
          id: authStoreUser?.id || 'local-user',
          username: authStoreUser?.username || 'Вы',
          display_name: authStoreUser?.displayName || authStoreUser?.username || 'Mizu',
          avatar_url: authStoreUser?.avatarUrl || null,
        },
      },
    ];
  },

  /**
   * Изменить роль участника группы.
   */
  async updateMemberRole(groupId: string, userId: string, role: GroupRole): Promise<void> {
    const members = getLocalMembers().map((m) =>
      m.group_id === groupId && m.user_id === userId ? { ...m, role } : m
    );
    saveLocalMembers(members);

    if (isValidUuid(groupId) && isValidUuid(userId)) {
      try {
        await supabase
          .from('group_members')
          .update({ role })
          .eq('group_id', groupId)
          .eq('user_id', userId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Удалить / исключить участника из группы.
   */
  async removeMember(groupId: string, userId: string): Promise<void> {
    const members = getLocalMembers().filter(
      (m) => !(m.group_id === groupId && m.user_id === userId)
    );
    saveLocalMembers(members);

    if (isValidUuid(groupId) && isValidUuid(userId)) {
      try {
        await supabase
          .from('group_members')
          .delete()
          .eq('group_id', groupId)
          .eq('user_id', userId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Получить список активных инвайтов для группы.
   */
  async fetchGroupInvites(groupId: string): Promise<GroupInvite[]> {
    const local = getLocalInvites().filter((i) => i.group_id === groupId);

    if (isValidUuid(groupId)) {
      try {
        const { data, error } = await supabase
          .from('group_invites')
          .select('*')
          .eq('group_id', groupId)
          .is('accepted_at', null)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data as GroupInvite[];
        }
      } catch {
        // ignore
      }
    }

    return local;
  },

  /**
   * Отозвать (удалить) инвайт.
   */
  async revokeInvite(inviteId: string): Promise<void> {
    const invites = getLocalInvites().filter((i) => i.id !== inviteId);
    saveLocalInvites(invites);

    if (isValidUuid(inviteId)) {
      try {
        await supabase.from('group_invites').delete().eq('id', inviteId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Отклонить приглашение в группу пользователем.
   */
  async declineInvite(inviteId: string): Promise<void> {
    const invites = getLocalInvites().filter((i) => i.id !== inviteId);
    saveLocalInvites(invites);

    if (isValidUuid(inviteId)) {
      try {
        await supabase.from('group_invites').delete().eq('id', inviteId);
      } catch {
        // ignore
      }
    }
  },

  /**
   * Загрузить все входящие приглашения в группы для указанного пользователя (по userId или email).
   */
  async fetchUserPendingInvites(
    userId?: string,
    email?: string
  ): Promise<Array<GroupInvite & { group?: Group }>> {
    const authUser = useAuthStore.getState().user;
    const targetUserId = userId || authUser?.id;
    const targetEmail = (email || authUser?.email || '').trim().toLowerCase();

    // 1. Локальные инвайты
    const localInvites = getLocalInvites().filter((i) => {
      if (i.accepted_at) return false;
      if (targetUserId && i.user_id === targetUserId) return true;
      if (targetEmail && i.email && i.email.toLowerCase() === targetEmail) return true;
      return false;
    });

    const inviteMap = new Map<string, GroupInvite>();
    for (const inv of localInvites) {
      inviteMap.set(inv.id, inv);
    }

    // 2. Supabase
    if (isSupabaseConfigured) {
      try {
        const filters: string[] = [];
        if (targetUserId && isValidUuid(targetUserId)) {
          filters.push(`user_id.eq.${targetUserId}`);
        }
        if (targetEmail) {
          filters.push(`email.ilike.${targetEmail}`);
        }

        if (filters.length > 0) {
          const { data, error } = await supabase
            .from('group_invites')
            .select('*')
            .is('accepted_at', null)
            .or(filters.join(','));

          if (!error && data) {
            for (const inv of data as GroupInvite[]) {
              inviteMap.set(inv.id, inv);
            }
          }
        }
      } catch (e) {
        console.warn('[groupsService] fetchUserPendingInvites remote fetch error:', e);
      }
    }

    // 3. Обогащаем инвайты данными о группе
    const enrichedList: Array<GroupInvite & { group?: Group }> = [];
    for (const invite of Array.from(inviteMap.values())) {
      let group: Group | null = getLocalGroups().find((g) => g.id === invite.group_id) || null;
      if (!group) {
        try {
          group = await this.fetchGroupById(invite.group_id);
        } catch {
          // ignore
        }
      }
      enrichedList.push({
        ...invite,
        group: group || undefined,
      });
    }

    return enrichedList;
  },

  /**
   * Получить профиль пользователя по его ID.
   */
  async fetchUserProfile(userId: string): Promise<UserProfile | null> {
    if (!isValidUuid(userId)) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        return data as UserProfile;
      }
    } catch {
      // ignore
    }
    return null;
  },

  /**
   * Отправить заявку на вступление в группу (invite_mode === 'request')
   */
  async requestToJoinGroup(groupId: string, userId?: string): Promise<GroupJoinRequest> {
    const currentUserId = userId || useAuthStore.getState().user?.id || 'local-user';
    const authStoreUser = useAuthStore.getState().user;

    const newRequest: GroupJoinRequest = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`,
      group_id: groupId,
      user_id: currentUserId,
      status: 'pending',
      created_at: new Date().toISOString(),
      user_profile: {
        id: currentUserId,
        username: authStoreUser?.username || 'Участник',
        display_name: authStoreUser?.displayName || authStoreUser?.username || 'Участник',
        avatar_url: authStoreUser?.avatarUrl || null,
      },
    };

    const requests = getLocalJoinRequests().filter(
      (r) => !(r.group_id === groupId && r.user_id === currentUserId && r.status === 'pending')
    );
    saveLocalJoinRequests([newRequest, ...requests]);

    if (isValidUuid(groupId) && isValidUuid(currentUserId)) {
      try {
        const { data } = await supabase
          .from('group_join_requests')
          .insert({
            group_id: groupId,
            user_id: currentUserId,
            status: 'pending',
          })
          .select()
          .single();
        if (data) return { ...newRequest, id: data.id };
      } catch {
        // ignore
      }
    }

    return newRequest;
  },

  /**
   * Загрузить список заявок на вступление для группы
   */
  async fetchGroupJoinRequests(groupId: string): Promise<GroupJoinRequest[]> {
    const local = getLocalJoinRequests().filter((r) => r.group_id === groupId && r.status === 'pending');

    if (isValidUuid(groupId)) {
      try {
        const { data, error } = await supabase
          .from('group_join_requests')
          .select('*')
          .eq('group_id', groupId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const userIds = data.map((d) => d.user_id).filter(isValidUuid);
          let profileMap = new Map<string, GroupMember['profile']>();
          if (userIds.length > 0) {
            try {
              const { data: profiles } = await supabase
                .from('profiles')
                .select('id, username, display_name, avatar_url, email')
                .in('id', userIds);
              if (profiles) {
                profileMap = new Map(profiles.map((p) => [p.id, p]));
              }
            } catch {
              // ignore
            }
          }
          return data.map((d) => ({
            id: d.id,
            group_id: d.group_id,
            user_id: d.user_id,
            status: d.status,
            created_at: d.created_at,
            user_profile: profileMap.get(d.user_id),
          }));
        }
      } catch {
        // ignore
      }
    }

    return local;
  },

  /**
   * Ответить на заявку на вступление (одобрить или отклонить)
   */
  async respondToJoinRequest(
    requestId: string,
    approve: boolean,
    role: GroupRole = 'member'
  ): Promise<void> {
    const requests = getLocalJoinRequests();
    const req = requests.find((r) => r.id === requestId);
    if (req) {
      req.status = approve ? 'approved' : 'rejected';
      saveLocalJoinRequests(requests);

      if (approve) {
        const members = getLocalMembers().filter(
          (m) => !(m.group_id === req.group_id && m.user_id === req.user_id)
        );
        members.push({
          group_id: req.group_id,
          user_id: req.user_id,
          role,
          joined_at: new Date().toISOString(),
          profile: req.user_profile,
        });
        saveLocalMembers(members);
      }
    }

    if (isValidUuid(requestId)) {
      try {
        await supabase
          .from('group_join_requests')
          .update({ status: approve ? 'approved' : 'rejected' })
          .eq('id', requestId);

        if (approve && req && isValidUuid(req.group_id) && isValidUuid(req.user_id)) {
          await supabase.from('group_members').upsert({
            group_id: req.group_id,
            user_id: req.user_id,
            role,
          });
        }
      } catch {
        // ignore
      }
    }
  },

  /**
   * Свободный вход в открытую группу (invite_mode === 'open' или !is_private)
   */
  async joinOpenGroup(groupId: string, userId?: string): Promise<{ group: Group; member: GroupMember }> {
    const currentUserId = userId || useAuthStore.getState().user?.id || 'local-user';
    const authStoreUser = useAuthStore.getState().user;
    const group = await this.fetchGroupById(groupId);

    if (!group) {
      throw new Error('Группа не найдена');
    }

    const newMember: GroupMember = {
      group_id: groupId,
      user_id: currentUserId,
      role: 'member',
      joined_at: new Date().toISOString(),
      profile: {
        id: currentUserId,
        username: authStoreUser?.username || 'Участник',
        display_name: authStoreUser?.displayName || authStoreUser?.username || 'Участник',
        avatar_url: authStoreUser?.avatarUrl || null,
      },
    };

    const members = getLocalMembers().filter(
      (m) => !(m.group_id === groupId && m.user_id === currentUserId)
    );
    members.push(newMember);
    saveLocalMembers(members);

    if (isValidUuid(groupId) && isValidUuid(currentUserId)) {
      try {
        await supabase.from('group_members').upsert({
          group_id: groupId,
          user_id: currentUserId,
          role: 'member',
        });
      } catch {
        // ignore
      }
    }

    return { group, member: newMember };
  },

  /**
   * Получить список всех публичных групп для каталога сообщества.
   * Безопасный запрос с объединением локальных и удаленных групп и поэтапным фолбеком схемы.
   */
  async fetchAllPublicGroups(): Promise<Group[]> {
    const localPublicGroups = getLocalGroups().filter((g) => g.is_public !== false && (!g.is_private || g.is_public));
    const groupsMap = new Map<string, Group>();
    for (const g of localPublicGroups) {
      groupsMap.set(g.id, {
        ...g,
        is_private: g.is_private ?? false,
        is_public: true,
      });
    }

    // Также объединяем группы из персистентного кэша Zustand
    try {
      const persistedRaw = localStorage.getItem('group-storage');
      if (persistedRaw) {
        const parsed = JSON.parse(persistedRaw);
        const storeGroups: Group[] = parsed?.state?.groups || [];
        for (const g of storeGroups) {
          if (g.is_public !== false && (!g.is_private || g.is_public)) {
            groupsMap.set(g.id, {
              ...g,
              is_private: g.is_private ?? false,
              is_public: true,
            });
          }
        }
      }
    } catch {
      // ignore
    }

    if (isSupabaseConfigured) {
      try {
        let remoteData: any[] = [];

        // Попытка 1: Запрашиваем все доступные группы
        try {
          const res = await supabase
            .from('groups')
            .select('*')
            .order('created_at', { ascending: false });

          if (!res.error && res.data && res.data.length > 0) {
            remoteData = res.data;
          }
        } catch {
          // ignore
        }

        // Попытка 2: Если первый запрос вернул пустоту, пробуем явный фильтр по is_private = false
        if (remoteData.length === 0) {
          try {
            const res = await supabase
              .from('groups')
              .select('*')
              .eq('is_private', false)
              .order('created_at', { ascending: false });

            if (!res.error && res.data && res.data.length > 0) {
              remoteData = res.data;
            }
          } catch {
            // ignore
          }
        }

        // Попытка 3: Фолбек без сортировки
        if (remoteData.length === 0) {
          try {
            const res = await supabase.from('groups').select('*');
            if (!res.error && res.data && res.data.length > 0) {
              remoteData = res.data;
            }
          } catch {
            // ignore
          }
        }

        // Обрабатываем и добавляем все полученные группы
        for (const g of remoteData) {
          // Группа считается открытой, если она не закрыта строго как приватная
          const isExplicitlyPrivate = g.is_private === true && g.is_public === false && g.invite_mode === 'link';
          if (!isExplicitlyPrivate) {
            groupsMap.set(g.id, {
              ...g,
              is_private: g.is_private ?? false,
              is_public: g.is_public ?? (!g.is_private),
            });
          }
        }
      } catch (e) {
        console.warn('[groupsService] fetchAllPublicGroups remote fetch error:', e);
      }
    }

    const result = Array.from(groupsMap.values());
    if (result.length > 0) {
      const existing = getLocalGroups();
      const map = new Map<string, Group>();
      for (const g of existing) map.set(g.id, g);
      for (const g of result) map.set(g.id, g);
      saveLocalGroups(Array.from(map.values()));
    }

    return result;
  },

  /**
   * Получить группу по ее слагу (slug).
   */
  async fetchGroupBySlug(slug: string): Promise<Group | null> {
    const cleanSlug = slug.trim().toLowerCase();
    const local = getLocalGroups().find((g) => g.slug.toLowerCase() === cleanSlug);
    if (local) return local;

    try {
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .eq('slug', cleanSlug)
        .maybeSingle();

      if (!error && data) {
        return data as Group;
      }
    } catch {
      // ignore
    }

    return null;
  },
};
