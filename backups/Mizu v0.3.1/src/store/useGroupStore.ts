import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Group, GroupInvite, GroupMember, GroupRole, GroupJoinRequest } from '../types/community';
import {
  groupsService,
  type CreateGroupParams,
  type InviteMemberParams,
} from '../services/groupsService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';
import { useNotesStore } from './useNotesStore';

export interface GroupState {
  // Стейт
  groups: Group[];
  activeGroupId: string | null;
  currentGroup: Group | null;
  userTagGroupId: string | null;
  members: GroupMember[];
  invites: GroupInvite[];
  pendingUserInvites: Array<GroupInvite & { group?: Group }>;
  joinRequests: GroupJoinRequest[];
  loading: boolean;
  loadingMembers: boolean;
  loadingRequests: boolean;
  loadingPendingInvites: boolean;
  error: string | null;

  // Вычисляемые свойства / хелперы
  getActiveGroup: () => Group | null;
  getActiveGroupRole: () => GroupRole | null;
  getUserTagGroup: () => Group | null;

  // Управление активной группой и ошибками
  setActiveGroupId: (id: string | null) => void;
  setUserTagGroupId: (id: string | null) => void;
  setCurrentGroup: (group: Group | null) => void;
  clearError: () => void;

  // Загрузка и управление группами
  loadGroups: (userId?: string) => Promise<Group[]>;
  createGroup: (params: CreateGroupParams) => Promise<Group>;
  updateGroup: (
    groupId: string,
    changes: Partial<Pick<Group, 'name' | 'slug' | 'description' | 'icon' | 'is_private' | 'is_public' | 'tag' | 'tag_bg' | 'tag_color' | 'frame_style' | 'show_tag_on_members' | 'show_members_list' | 'invite_mode'>>
  ) => Promise<Group>;
  deleteGroup: (groupId: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;

  // Участники группы
  loadGroupMembers: (groupId: string) => Promise<GroupMember[]>;
  updateMemberRole: (groupId: string, userId: string, role: GroupRole) => Promise<void>;
  removeMember: (groupId: string, userId: string) => Promise<void>;

  // Приглашения в группу
  loadGroupInvites: (groupId: string) => Promise<GroupInvite[]>;
  inviteMember: (
    groupId: string,
    target: string | InviteMemberParams,
    role?: GroupRole
  ) => Promise<GroupInvite>;
  generateInviteLink: (
    groupId: string,
    role?: GroupRole
  ) => Promise<{ token: string; url: string; invite: GroupInvite }>;
  acceptInvite: (token: string) => Promise<{ group: Group; role: GroupRole }>;
  revokeInvite: (inviteId: string) => Promise<void>;
  loadPendingUserInvites: (userId?: string, email?: string) => Promise<Array<GroupInvite & { group?: Group }>>;
  acceptPendingInvite: (invite: GroupInvite & { group?: Group }) => Promise<{ group: Group; role: GroupRole }>;
  declinePendingInvite: (inviteId: string) => Promise<void>;

  // Заявки на вступление и открытый вход
  loadJoinRequests: (groupId: string) => Promise<GroupJoinRequest[]>;
  requestToJoin: (groupId: string) => Promise<GroupJoinRequest>;
  respondToJoinRequest: (requestId: string, approve: boolean, role?: GroupRole) => Promise<void>;
  joinOpenGroup: (groupId: string) => Promise<{ group: Group; member: GroupMember }>;

  // Realtime события
  handleGroupUpdated: (group: Group) => void;
  handleGroupDeleted: (groupId: string) => void;
  subscribeToRealtime: (userId?: string) => () => void;
}

let realtimeChannel: RealtimeChannel | null = null;

export const useGroupStore = create<GroupState>()(
  persist(
    (set, get) => ({
      groups: [],
      activeGroupId: null,
      currentGroup: null,
      userTagGroupId: null,
      members: [],
      invites: [],
      pendingUserInvites: [],
      joinRequests: [],
      loading: false,
      loadingMembers: false,
      loadingRequests: false,
      loadingPendingInvites: false,
      error: null,

      clearError: () => set({ error: null }),

      getUserTagGroup: () => {
        const { groups, userTagGroupId } = get();
        if (!userTagGroupId) return null;
        return groups.find((g) => g.id === userTagGroupId) ?? null;
      },

      setUserTagGroupId: (id) => {
        set({ userTagGroupId: id });
        try {
          if (id) {
            localStorage.setItem('mizu_user_tag_group_id', id);
          } else {
            localStorage.removeItem('mizu_user_tag_group_id');
          }
        } catch {
          // ignore
        }
      },

      getActiveGroup: () => {
        const { groups, activeGroupId } = get();
        if (!activeGroupId) return null;
        return groups.find((g) => g.id === activeGroupId) ?? null;
      },

      getActiveGroupRole: () => {
        const { members } = get();
        const currentUserId = useAuthStore.getState().user?.id;
        if (!currentUserId) return null;
        const member = members.find((m) => m.user_id === currentUserId);
        return member ? member.role : null;
      },

      setActiveGroupId: (id) => {
        const found = id ? get().groups.find((g) => g.id === id) ?? null : null;
        set({
          activeGroupId: id,
          currentGroup: found,
          members: [],
          invites: [],
          error: null,
        });

        if (id) {
          // Если группа не найдена среди пользовательских групп, подгружаем ее напрямую (публичная база)
          if (!found) {
            groupsService
              .fetchGroupById(id)
              .then((fetchedGroup) => {
                if (fetchedGroup) {
                  set((state) => ({
                    groups: state.groups.some((g) => g.id === fetchedGroup.id)
                      ? state.groups
                      : [...state.groups, fetchedGroup],
                    currentGroup: fetchedGroup,
                  }));
                }
              })
              .catch(() => {});
          }

          void get().loadGroupMembers(id);
          void get().loadGroupInvites(id);
          void useNotesStore.getState().loadGroupNotes(id);
        }
      },

      setCurrentGroup: (group) => {
        get().setActiveGroupId(group ? group.id : null);
      },

      loadGroups: async (userId) => {
        set({ loading: true, error: null });
        try {
          const currentUserId = userId || useAuthStore.getState().user?.id;
          const userGroups = await groupsService.fetchUserGroups(currentUserId);

          const { activeGroupId, currentGroup: existingCurrent } = get();
          let currentGroup = activeGroupId
            ? userGroups.find((g) => g.id === activeGroupId) ?? existingCurrent ?? null
            : null;

          let finalGroups = [...userGroups];
          if (activeGroupId && currentGroup && !finalGroups.some((g) => g.id === activeGroupId)) {
            finalGroups.push(currentGroup);
          }

          set({
            groups: finalGroups,
            currentGroup,
            loading: false,
          });

          if (activeGroupId) {
            void get().loadGroupMembers(activeGroupId);
            void useNotesStore.getState().loadGroupNotes(activeGroupId);
          }

          return finalGroups;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось загрузить группы';
          console.error('[useGroupStore] loadGroups error:', err);
          set({ error: message, loading: false });
          return get().groups;
        }
      },

      createGroup: async (params) => {
        set({ loading: true, error: null });
        try {
          const newGroup = await groupsService.createGroup(params);
          set((state) => ({
            groups: [newGroup, ...state.groups.filter((g) => g.id !== newGroup.id)],
            activeGroupId: newGroup.id,
            currentGroup: newGroup,
            loading: false,
          }));

          void get().loadGroupMembers(newGroup.id);
          return newGroup;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось создать группу';
          set({ error: message, loading: false });
          throw err;
        }
      },

      updateGroup: async (groupId, changes) => {
        set({ loading: true, error: null });
        try {
          const updated = await groupsService.updateGroup(groupId, changes);
          get().handleGroupUpdated(updated);
          set({ loading: false });
          return updated;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось обновить группу';
          set({ error: message, loading: false });
          throw err;
        }
      },

      deleteGroup: async (groupId) => {
        set({ loading: true, error: null });
        try {
          await groupsService.deleteGroup(groupId);
          get().handleGroupDeleted(groupId);
          set({ loading: false });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось удалить группу';
          set({ error: message, loading: false });
          throw err;
        }
      },

      leaveGroup: async (groupId) => {
        set({ loading: true, error: null });
        try {
          await groupsService.leaveGroup(groupId);
          get().handleGroupDeleted(groupId);
          set({ loading: false });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось покинуть группу';
          set({ error: message, loading: false });
          throw err;
        }
      },

      loadGroupMembers: async (groupId) => {
        set({ loadingMembers: true });
        try {
          const membersList = await groupsService.fetchGroupMembers(groupId);
          if (get().activeGroupId === groupId) {
            set({ members: membersList, loadingMembers: false });
          } else {
            set({ loadingMembers: false });
          }
          return membersList;
        } catch (err) {
          console.error('[useGroupStore] loadGroupMembers error:', err);
          set({ loadingMembers: false });
          return [];
        }
      },

      updateMemberRole: async (groupId, targetUserId, role) => {
        try {
          await groupsService.updateMemberRole(groupId, targetUserId, role);
          set((state) => ({
            members: state.members.map((m) =>
              m.group_id === groupId && m.user_id === targetUserId ? { ...m, role } : m
            ),
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось изменить роль';
          set({ error: message });
          throw err;
        }
      },

      removeMember: async (groupId, targetUserId) => {
        try {
          await groupsService.removeMember(groupId, targetUserId);
          set((state) => ({
            members: state.members.filter(
              (m) => !(m.group_id === groupId && m.user_id === targetUserId)
            ),
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось исключить участника';
          set({ error: message });
          throw err;
        }
      },

      loadGroupInvites: async (groupId) => {
        try {
          const invitesList = await groupsService.fetchGroupInvites(groupId);
          if (get().activeGroupId === groupId) {
            set({ invites: invitesList });
          }
          return invitesList;
        } catch (err) {
          console.error('[useGroupStore] loadGroupInvites error:', err);
          return [];
        }
      },

      inviteMember: async (groupId, target, role) => {
        try {
          const invite = await groupsService.inviteMember(groupId, target, role);
          set((state) => ({
            invites: [invite, ...state.invites.filter((inv) => inv.id !== invite.id)],
          }));
          return invite;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось отправить инвайт';
          set({ error: message });
          throw err;
        }
      },

      generateInviteLink: async (groupId, role) => {
        try {
          const res = await groupsService.generateInviteLink(groupId, role);
          set((state) => ({
            invites: [res.invite, ...state.invites.filter((inv) => inv.id !== res.invite.id)],
          }));
          return res;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Не удалось сгенерировать ссылку-приглашение';
          set({ error: message });
          throw err;
        }
      },

      acceptInvite: async (token) => {
        set({ loading: true, error: null });
        try {
          const result = await groupsService.acceptInvite(token);
          const { group } = result;

          set((state) => ({
            groups: [group, ...state.groups.filter((g) => g.id !== group.id)],
            activeGroupId: group.id,
            currentGroup: group,
            loading: false,
          }));

          void get().loadGroupMembers(group.id);
          return result;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось принять приглашение';
          set({ error: message, loading: false });
          throw err;
        }
      },

      revokeInvite: async (inviteId) => {
        try {
          await groupsService.revokeInvite(inviteId);
          set((state) => ({
            invites: state.invites.filter((inv) => inv.id !== inviteId),
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось отозвать инвайт';
          set({ error: message });
          throw err;
        }
      },

      loadPendingUserInvites: async (userId, email) => {
        set({ loadingPendingInvites: true });
        try {
          const invites = await groupsService.fetchUserPendingInvites(userId, email);
          set({ pendingUserInvites: invites, loadingPendingInvites: false });
          return invites;
        } catch (err) {
          console.warn('[useGroupStore] loadPendingUserInvites error:', err);
          set({ loadingPendingInvites: false });
          return [];
        }
      },

      acceptPendingInvite: async (invite) => {
        try {
          const result = await get().acceptInvite(invite.token);
          set((state) => ({
            pendingUserInvites: state.pendingUserInvites.filter((i) => i.id !== invite.id),
          }));
          return result;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось принять приглашение';
          set({ error: message });
          throw err;
        }
      },

      declinePendingInvite: async (inviteId) => {
        try {
          await groupsService.declineInvite(inviteId);
          set((state) => ({
            pendingUserInvites: state.pendingUserInvites.filter((i) => i.id !== inviteId),
          }));
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось отклонить приглашение';
          set({ error: message });
          throw err;
        }
      },

      loadJoinRequests: async (groupId) => {
        set({ loadingRequests: true });
        try {
          const reqs = await groupsService.fetchGroupJoinRequests(groupId);
          set({ joinRequests: reqs, loadingRequests: false });
          return reqs;
        } catch (err) {
          console.error('[useGroupStore] loadJoinRequests error:', err);
          set({ loadingRequests: false });
          return [];
        }
      },

      requestToJoin: async (groupId) => {
        try {
          const req = await groupsService.requestToJoinGroup(groupId);
          set((state) => ({
            joinRequests: [req, ...state.joinRequests.filter((r) => r.id !== req.id)],
          }));
          return req;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось отправить заявку';
          set({ error: message });
          throw err;
        }
      },

      respondToJoinRequest: async (requestId, approve, role = 'member') => {
        try {
          await groupsService.respondToJoinRequest(requestId, approve, role);
          set((state) => ({
            joinRequests: state.joinRequests.filter((r) => r.id !== requestId),
          }));
          const { activeGroupId } = get();
          if (activeGroupId && approve) {
            void get().loadGroupMembers(activeGroupId);
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Ошибка обработки заявки';
          set({ error: message });
          throw err;
        }
      },

      joinOpenGroup: async (groupId) => {
        set({ loading: true, error: null });
        try {
          const res = await groupsService.joinOpenGroup(groupId);
          const { group, member } = res;
          set((state) => ({
            groups: [group, ...state.groups.filter((g) => g.id !== group.id)],
            members: state.activeGroupId === groupId ? [...state.members, member] : state.members,
            loading: false,
          }));
          return res;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Не удалось вступить в группу';
          set({ error: message, loading: false });
          throw err;
        }
      },

      handleGroupUpdated: (updatedGroup) => {
        set((state) => ({
          groups: state.groups.map((g) => (g.id === updatedGroup.id ? { ...g, ...updatedGroup } : g)),
          currentGroup: state.activeGroupId === updatedGroup.id ? { ...state.currentGroup, ...updatedGroup } as Group : state.currentGroup,
        }));
      },

      handleGroupDeleted: (deletedGroupId) => {
        set((state) => {
          const isDeletedActive = state.activeGroupId === deletedGroupId;
          return {
            groups: state.groups.filter((g) => g.id !== deletedGroupId),
            activeGroupId: isDeletedActive ? null : state.activeGroupId,
            currentGroup: isDeletedActive ? null : state.currentGroup,
            members: isDeletedActive ? [] : state.members,
            invites: isDeletedActive ? [] : state.invites,
          };
        });
      },

      subscribeToRealtime: (userId) => {
        if (!isSupabaseConfigured) {
          return () => {};
        }

        if (realtimeChannel) {
          supabase.removeChannel(realtimeChannel);
          realtimeChannel = null;
        }

        const currentUserId = userId || useAuthStore.getState().user?.id;

        const channel = supabase
          .channel('mizu-groups-sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'groups' },
            (payload) => {
              if (payload.eventType === 'DELETE') {
                const oldRecord = payload.old as { id?: string } | null;
                if (oldRecord?.id) {
                  get().handleGroupDeleted(oldRecord.id);
                }
              } else if (payload.eventType === 'UPDATE') {
                const newRecord = payload.new as Group | null;
                if (newRecord?.id) {
                  get().handleGroupUpdated(newRecord);
                }
              } else if (payload.eventType === 'INSERT') {
                const authUser = useAuthStore.getState().user?.id || currentUserId;
                if (authUser) {
                  void get().loadGroups(authUser);
                }
              }
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'group_members' },
            (payload) => {
              const activeId = get().activeGroupId;
              const newRecord = payload.new as Partial<GroupMember> | null;
              const oldRecord = payload.old as Partial<GroupMember> | null;

              const affectedGroupId = newRecord?.group_id || oldRecord?.group_id;
              const affectedUserId = newRecord?.user_id || oldRecord?.user_id;
              const authUser = useAuthStore.getState().user?.id || currentUserId;

              if (affectedGroupId && affectedGroupId === activeId) {
                void get().loadGroupMembers(affectedGroupId);
              }

              if (authUser && affectedUserId === authUser) {
                void get().loadGroups(authUser);
              }
            }
          )
          .subscribe();

        realtimeChannel = channel;

        return () => {
          if (realtimeChannel === channel) {
            supabase.removeChannel(channel);
            realtimeChannel = null;
          }
        };
      },
    }),
    {
      name: 'mizu_groups_store',
      partialize: (state) => ({
        activeGroupId: state.activeGroupId,
        groups: state.groups,
      }),
    }
  )
);
