import type { ThemeColors } from '../store/useSettingsStore';

/**
 * Глобальные роли пользователей платформы Mizu
 */
export type GlobalRole =
  | 'mizu'
  | 'developer'
  | 'project_manager'
  | 'tester'
  | 'community_manager'
  | 'partner'
  | 'beta_tester'
  | 'member'
  | 'user';

/**
 * Роли участников внутри группы
 */
export type GroupRole = 'owner' | 'admin' | 'moderator' | 'helper' | 'member';

/**
 * Стили декоративных рамок аватаров групп и пользователей
 */
export type FrameStyle =
  | 'neon_cyber'
  | 'obsidian_glass'
  | 'solar_flare'
  | 'amethyst_glow'
  | 'emerald_zen'
  | 'pixel_retro';

/**
 * Статус-тег (Fun flair tag)
 */
export interface FunTag {
  id: string;
  emoji: string;
  icon?: string;
  text: string;
  label?: string; // Псевдоним для совместимости
  color?: string;
}

/**
 * Профиль пользователя Mizu (расширенный профиль сообщества)
 */
export interface UserProfile {
  id: string;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
  avatar_storage_path?: string | null;
  bio?: string | null;
  global_role: GlobalRole;
  is_verified: boolean;
  fun_tags?: FunTag[] | null;
  active_group_id?: string | null;
  is_public?: boolean;
  allow_group_invites?: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Пресеты статус-тегов
 */
export const FUN_TAG_PRESETS: FunTag[] = [
  { id: 'caffeinated', emoji: '☕', text: 'Caffeinated', label: 'Caffeinated', color: '#f59e0b' },
  { id: 'bug_generator', emoji: '🐛', text: 'Bug Generator', label: 'Bug Generator', color: '#ef4444' },
  { id: 'night_owl', emoji: '🦉', text: 'Night Owl', label: 'Night Owl', color: '#8b5cf6' },
  { id: '10x_copy_paster', emoji: '📋', text: '10x Copy-Paster', label: '10x Copy-Paster', color: '#3b82f6' },
  { id: 'touch_grass_survivor', emoji: '🌱', text: 'Touch Grass Survivor', label: 'Touch Grass Survivor', color: '#10b981' },
  { id: 'second_brain_melted', emoji: '🧠', text: 'Second Brain Melted', label: 'Second Brain Melted', color: '#ec4899' },
  { id: 'vim_rage_quitter', emoji: '🚪', text: 'Vim Rage Quitter', label: 'Vim Rage Quitter', color: '#f97316' },
  { id: 'lo_fi_enjoyer', emoji: '🎧', text: 'Lo-Fi Enjoyer', label: 'Lo-Fi Enjoyer', color: '#06b6d4' },
];

/**
 * Описание и стили для визуальных рамок аватаров
 */
export interface FrameStyleDefinition {
  id: FrameStyle;
  name: string;
  cssClass: string;
  glowColor: string;
  borderColor: string;
  description: string;
}

export const FRAME_STYLE_DEFINITIONS: Record<FrameStyle, FrameStyleDefinition> = {
  neon_cyber: {
    id: 'neon_cyber',
    name: 'Neon Cyber',
    cssClass: 'frame-neon-cyber',
    glowColor: '#00f0ff',
    borderColor: '#00f0ff',
    description: 'Electric cyan glow with cyberpunk edge',
  },
  obsidian_glass: {
    id: 'obsidian_glass',
    name: 'Obsidian Glass',
    cssClass: 'frame-obsidian-glass',
    glowColor: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.4)',
    description: 'Frosted obsidian glass with subtle sheen',
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    cssClass: 'frame-solar-flare',
    glowColor: '#f59e0b',
    borderColor: '#f97316',
    description: 'Warm solar gradient with bright ember pulses',
  },
  amethyst_glow: {
    id: 'amethyst_glow',
    name: 'Amethyst Glow',
    cssClass: 'frame-amethyst-glow',
    glowColor: '#a855f7',
    borderColor: '#8b5cf6',
    description: 'Mystic purple luminescence',
  },
  emerald_zen: {
    id: 'emerald_zen',
    name: 'Emerald Zen',
    cssClass: 'frame-emerald-zen',
    glowColor: '#10b981',
    borderColor: '#059669',
    description: 'Calm emerald radiance',
  },
  pixel_retro: {
    id: 'pixel_retro',
    name: 'Pixel Retro',
    cssClass: 'frame-pixel-retro',
    glowColor: '#ec4899',
    borderColor: '#e11d48',
    description: 'Chunky 8-bit retro gaming aesthetic',
  },
};

export type GroupInviteMode = 'link' | 'request' | 'open';

export interface GroupJoinRequest {
  id: string;
  group_id: string;
  user_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  user_profile?: GroupMemberProfile;
}

export interface Group {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  tag?: string | null;
  tag_bg?: string | null;
  tag_color?: string | null;
  frame_style?: FrameStyle | null;
  is_private: boolean;
  is_public?: boolean;
  show_tag_on_members?: boolean;
  show_members_list?: boolean;
  invite_mode?: GroupInviteMode;
  created_at: string;
  updated_at: string;
}

export interface GroupMemberProfile {
  id?: string;
  username?: string;
  display_name?: string | null;
  avatar_url?: string | null;
  avatar_storage_path?: string | null;
  email?: string;
  global_role?: GlobalRole;
  is_verified?: boolean;
  fun_tags?: FunTag[] | null;
  active_group_id?: string | null;
}

export interface GroupMember {
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
  profile?: GroupMemberProfile;
}

export interface GroupInvite {
  id: string;
  group_id: string;
  invited_by: string | null;
  email?: string | null;
  user_id?: string | null;
  token: string;
  role: GroupRole;
  expires_at: string;
  accepted_at?: string | null;
  created_at: string;
}

export interface SharedThemeAuthor {
  id?: string;
  username?: string;
  display_name?: string | null;
  avatar_url?: string | null;
}

export interface SharedTheme {
  id: string;
  author_id: string;
  group_id?: string | null;
  name: string;
  description?: string | null;
  theme_data: ThemeColors | Record<string, unknown>;
  tags: string[];
  downloads: number;
  is_featured: boolean;
  created_at: string;
  author?: SharedThemeAuthor;
}

export interface SharedPreset {
  id: string;
  author_id: string;
  group_id?: string | null;
  name: string;
  description?: string | null;
  preset_data: Record<string, unknown>;
  created_at: string;
}

export type GroupTaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface GroupTask {
  id: string;
  user_id: string;
  group_id?: string | null;
  title: string;
  description?: string | null;
  status: GroupTaskStatus;
  priority: 'low' | 'medium' | 'high';
  assigned_to?: string | null;
  labels?: string[];
  sort_order: number;
  due_date?: string | null;
  note_id?: string | null;
  created_at: string;
  updated_at: string;
}
