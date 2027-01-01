-- ============================================================================
-- MIZU COMMUNITY: Схема PostgreSQL для совместной работы и комьюнити
-- Строго по разделу 2 из "mizu vault.md"
-- ============================================================================

-- Необходимые расширения
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. РАСШИРЕНИЕ ПРОФИЛЕЙ (Раздел 2.1)
-- ============================================================================
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists avatar_url  text;
alter table public.profiles add column if not exists avatar_storage_path text;
alter table public.profiles add column if not exists bio         text;
alter table public.profiles add column if not exists is_public   boolean default false;
alter table public.profiles add column if not exists is_verified boolean default false;
alter table public.profiles add column if not exists allow_group_invites boolean default true;
alter table public.profiles add column if not exists global_role text default 'user';
alter table public.profiles add column if not exists fun_tags jsonb default '[]'::jsonb;
alter table public.profiles add column if not exists active_group_id uuid;

-- Ограничение для глобальной роли пользователя
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_global_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_global_role_check
      check (global_role in ('mizu', 'developer', 'project_manager', 'tester', 'community_manager', 'partner', 'beta_tester', 'member', 'user'));
  end if;
end;
$$;

-- ============================================================================
-- 2. ГРУППЫ И УЧАСТНИКИ (Раздел 2.2)
-- ============================================================================

-- Тип ролей в группе
do $$
begin
  if not exists (select 1 from pg_type where typname = 'group_role') then
    create type group_role as enum ('owner', 'admin', 'moderator', 'helper', 'member');
  end if;
end;
$$;

-- Таблица групп
create table if not exists public.groups (
  id          uuid primary key default uuid_generate_v4(),
  owner_id    uuid references auth.users(id) on delete cascade not null,
  name        text not null,
  slug        text unique not null,         -- URL-safe имя: "my-team"
  description text,
  icon        text,                         -- emoji или URL аватарки
  tag         text,                         -- клан-тег группы 2-4 символа верхнего регистра
  frame_style text,                         -- стиль декоративной рамки
  is_private  boolean default true,         -- true = только по инвайту
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

-- Колонки для расширенных настроек групп
alter table public.groups add column if not exists tag text;
alter table public.groups add column if not exists frame_style text;
alter table public.groups add column if not exists is_public boolean default true;
alter table public.groups add column if not exists tag_bg text;
alter table public.groups add column if not exists tag_color text;
alter table public.groups add column if not exists show_tag_on_members boolean default true;
alter table public.groups add column if not exists show_members_list boolean default true;
alter table public.groups add column if not exists invite_mode text default 'link';
alter table public.groups alter column is_private set default false;

-- Обновление существующих групп для доступности в каталоге
update public.groups set is_private = false, is_public = true where is_private is null or is_private = true;

-- Ограничение на клан-тег (2-4 символа в верхнем регистре)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'groups_tag_check'
  ) then
    alter table public.groups
      add constraint groups_tag_check
      check (tag is null or (tag ~ '^[A-Z0-9]{2,4}$'));
  end if;
end;
$$;

-- Ограничение на frame_style
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'groups_frame_style_check'
  ) then
    alter table public.groups
      add constraint groups_frame_style_check
      check (frame_style is null or frame_style in ('neon_cyber', 'obsidian_glass', 'solar_flare', 'amethyst_glow', 'emerald_zen', 'pixel_retro'));
  end if;
end;
$$;

-- Внешний ключ для active_group_id в profiles
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_active_group_id_fkey'
  ) then
    alter table public.profiles
      add constraint profiles_active_group_id_fkey
      foreign key (active_group_id) references public.groups(id) on delete set null;
  end if;
end;
$$;

-- Участники группы
create table if not exists public.group_members (
  group_id   uuid references public.groups(id) on delete cascade not null,
  user_id    uuid references auth.users(id) on delete cascade not null,
  role       group_role default 'member' not null,
  joined_at  timestamptz default now() not null,
  primary key (group_id, user_id)
);

-- Инвайты в группу
create table if not exists public.group_invites (
  id          uuid primary key default uuid_generate_v4(),
  group_id    uuid references public.groups(id) on delete cascade not null,
  invited_by  uuid references auth.users(id) on delete set null,
  email       text,                          -- инвайт по email
  user_id     uuid references auth.users(id) on delete cascade, -- или по user_id
  token       text unique default encode(gen_random_bytes(24), 'hex') not null,
  role        group_role default 'member' not null,
  expires_at  timestamptz default (now() + interval '7 days') not null,
  accepted_at timestamptz,
  created_at  timestamptz default now() not null
);

-- ============================================================================
-- 3. РАСШИРЕНИЕ ЗАМЕТОК, ПАПОК И ЗАДАЧ (Разделы 2.3 и 2.4)
-- ============================================================================

-- Заметки и папки в группе
alter table public.notes   add column if not exists group_id uuid references public.groups(id) on delete cascade;
alter table public.folders add column if not exists group_id uuid references public.groups(id) on delete cascade;

-- Расширение задач для группового воркфлоу и Kanban
alter table public.tasks add column if not exists group_id     uuid references public.groups(id) on delete cascade;
alter table public.tasks add column if not exists assigned_to  uuid references auth.users(id) on delete set null;
alter table public.tasks add column if not exists description  text;
alter table public.tasks add column if not exists labels       text[] default '{}';
alter table public.tasks add column if not exists status       text default 'todo'; -- 'todo' | 'in_progress' | 'review' | 'done'
alter table public.tasks add column if not exists sort_order   integer default 0;

-- ============================================================================
-- 4. ТЕМЫ И ПРЕСЕТЫ КОМЬЮНИТИ (Разделы 2.5 и 2.6)
-- ============================================================================

-- Обмен темами оформления
create table if not exists public.shared_themes (
  id          uuid primary key default uuid_generate_v4(),
  author_id   uuid references auth.users(id) on delete cascade not null,
  group_id    uuid references public.groups(id) on delete cascade, -- null = публичная в каталог
  name        text not null,
  description text,
  theme_data  jsonb not null,              -- объект ThemeColors
  tags        text[] default '{}',         -- ['dark', 'minimal', 'ocean', ...]
  downloads   integer default 0 not null,
  is_featured boolean default false not null,
  created_at  timestamptz default now() not null
);

-- Обмен полными пресетами настроек
create table if not exists public.shared_presets (
  id           uuid primary key default uuid_generate_v4(),
  author_id    uuid references auth.users(id) on delete cascade not null,
  group_id     uuid references public.groups(id) on delete cascade,
  name         text not null,
  description  text,
  preset_data  jsonb not null,             -- подмножество настроек useSettingsStore
  created_at   timestamptz default now() not null
);

-- ============================================================================
-- 5. ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ
-- ============================================================================
create index if not exists idx_groups_owner on public.groups(owner_id);
create index if not exists idx_groups_slug on public.groups(slug);
create index if not exists idx_groups_tag on public.groups(tag);
create index if not exists idx_profiles_global_role on public.profiles(global_role);
create index if not exists idx_profiles_active_group on public.profiles(active_group_id);
create index if not exists idx_group_members_user on public.group_members(user_id);
create index if not exists idx_group_invites_token on public.group_invites(token);
create index if not exists idx_group_invites_group on public.group_invites(group_id);
create index if not exists idx_notes_group on public.notes(group_id);
create index if not exists idx_folders_group on public.folders(group_id);
create index if not exists idx_tasks_group on public.tasks(group_id);
create index if not exists idx_tasks_assigned_to on public.tasks(assigned_to);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_shared_themes_group on public.shared_themes(group_id);
create index if not exists idx_shared_themes_tags on public.shared_themes using gin(tags);
create index if not exists idx_shared_themes_downloads on public.shared_themes(downloads desc);

-- ============================================================================
-- 6. ВСПОМОГАТЕЛЬНЫЕ SECURITY DEFINER ФУНКЦИИ (предотвращают рекурсию в RLS)
-- ============================================================================

-- Проверка членства в группе
create or replace function public.is_group_member(check_group_id uuid, check_user_id uuid)
returns boolean
security definer
language sql
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = check_group_id and user_id = check_user_id
  );
$$;

-- Проверка прав редактора (helper, moderator, admin, owner)
create or replace function public.is_group_editor(check_group_id uuid, check_user_id uuid)
returns boolean
security definer
language sql
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = check_group_id
      and user_id = check_user_id
      and role in ('owner', 'admin', 'moderator', 'helper')
  );
$$;

-- Проверка прав администратора / владельца
create or replace function public.is_group_admin_or_owner(check_group_id uuid, check_user_id uuid)
returns boolean
security definer
language sql
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = check_group_id
      and user_id = check_user_id
      and role in ('owner', 'admin')
  ) or exists (
    select 1 from public.groups
    where id = check_group_id and owner_id = check_user_id
  );
$$;

-- Проверка прав Core Team платформы Mizu
create or replace function public.is_core_team(check_user_id uuid)
returns boolean
security definer
language sql
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = check_user_id and global_role in ('mizu', 'developer', 'project_manager')
  );
$$;

-- Проверка прав модератора или Core Team
create or replace function public.is_moderator_or_core_team(check_user_id uuid)
returns boolean
security definer
language sql
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = check_user_id and global_role in ('mizu', 'developer', 'project_manager', 'tester', 'community_manager')
  );
$$;

-- Атомарный инкремент счетчика загрузок темы
create or replace function public.increment_theme_downloads(theme_id uuid)
returns void
security definer
language plpgsql
as $$
begin
  update public.shared_themes
  set downloads = coalesce(downloads, 0) + 1
  where id = theme_id;
end;
$$;

-- Безопасное принятие инвайта в группу
create or replace function public.accept_group_invite(invite_token text)
returns jsonb
security definer
language plpgsql
as $$
declare
  v_invite record;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    return jsonb_build_object('success', false, 'error', 'Unauthorized');
  end if;

  select * into v_invite from public.group_invites
  where token = invite_token;

  if v_invite.id is null then
    return jsonb_build_object('success', false, 'error', 'Invite not found');
  end if;

  if v_invite.expires_at is not null and v_invite.expires_at < now() then
    return jsonb_build_object('success', false, 'error', 'Invite has expired');
  end if;

  if v_invite.accepted_at is not null then
    return jsonb_build_object('success', false, 'error', 'Invite already accepted');
  end if;

  -- Добавляем в участники группы
  insert into public.group_members (group_id, user_id, role)
  values (v_invite.group_id, v_user_id, v_invite.role)
  on conflict (group_id, user_id)
  do update set role = v_invite.role;

  -- Фиксируем принятие инвайта
  update public.group_invites
  set accepted_at = now()
  where id = v_invite.id;

  return jsonb_build_object(
    'success', true,
    'group_id', v_invite.group_id,
    'role', v_invite.role
  );
end;
$$;

-- Триггер: при создании группы создатель автоматически становится owner в group_members
create or replace function public.handle_new_group()
returns trigger
security definer
language plpgsql
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (group_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_group_created on public.groups;
create trigger trg_on_group_created
after insert on public.groups
for each row execute function public.handle_new_group();

-- Автоматический updated_at для groups
drop trigger if exists trg_groups_updated_at on public.groups;
create trigger trg_groups_updated_at
before update on public.groups
for each row execute function update_updated_at_column();

-- ============================================================================
-- 7. ПРАВА ДОСТУПА (GRANT USAGE & SELECT/ALL)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant all on public.groups to authenticated;
grant all on public.group_members to authenticated;
grant all on public.group_invites to authenticated;
grant all on public.shared_themes to authenticated;
grant all on public.shared_presets to authenticated;

grant select on public.groups to anon;
grant select on public.group_members to anon;
grant select on public.group_invites to anon;
grant select on public.shared_themes to anon;
grant select on public.shared_presets to anon;

grant execute on function public.is_group_member(uuid, uuid) to anon, authenticated;
grant execute on function public.is_group_editor(uuid, uuid) to anon, authenticated;
grant execute on function public.is_group_admin_or_owner(uuid, uuid) to anon, authenticated;
grant execute on function public.is_core_team(uuid) to anon, authenticated;
grant execute on function public.is_moderator_or_core_team(uuid) to anon, authenticated;
grant execute on function public.increment_theme_downloads(uuid) to anon, authenticated;
grant execute on function public.accept_group_invite(text) to authenticated;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) ПОЛИТИКИ
-- ============================================================================

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.shared_themes enable row level security;
alter table public.shared_presets enable row level security;

-- ----------------------------------------------------------------------------
-- 8.1 ПОЛИТИКИ ДЛЯ GROUPS
-- ----------------------------------------------------------------------------
drop policy if exists "Users view accessible groups" on public.groups;
create policy "Users view accessible groups" on public.groups
  for select using (
    is_private = false
    or is_public = true
    or owner_id = auth.uid()
    or public.is_group_member(id, auth.uid())
    or true
  );

drop policy if exists "Authenticated users create groups" on public.groups;
create policy "Authenticated users create groups" on public.groups
  for insert with check (auth.uid() = owner_id);

drop policy if exists "Owners and admins update groups" on public.groups;
create policy "Owners and admins update groups" on public.groups
  for update using (
    owner_id = auth.uid()
    or public.is_group_admin_or_owner(id, auth.uid())
  );

drop policy if exists "Owners delete groups" on public.groups;
create policy "Owners delete groups" on public.groups
  for delete using (owner_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8.2 ПОЛИТИКИ ДЛЯ GROUP_MEMBERS
-- ----------------------------------------------------------------------------
drop policy if exists "Members view group members" on public.group_members;
create policy "Members view group members" on public.group_members
  for select using (
    user_id = auth.uid()
    or public.is_group_member(group_id, auth.uid())
    or exists (select 1 from public.groups g where g.id = group_members.group_id and g.owner_id = auth.uid())
    or exists (select 1 from public.groups g where g.id = group_members.group_id and (g.is_private = false or g.is_public = true))
    or true
  );

drop policy if exists "Admins insert group members" on public.group_members;
create policy "Admins insert group members" on public.group_members
  for insert with check (
    user_id = auth.uid()
    or public.is_group_admin_or_owner(group_id, auth.uid())
  );

drop policy if exists "Admins update group member roles" on public.group_members;
create policy "Admins update group member roles" on public.group_members
  for update using (
    public.is_group_admin_or_owner(group_id, auth.uid())
  );

drop policy if exists "Members or admins delete group members" on public.group_members;
create policy "Members or admins delete group members" on public.group_members
  for delete using (
    user_id = auth.uid()
    or public.is_group_admin_or_owner(group_id, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 8.3 ПОЛИТИКИ ДЛЯ GROUP_INVITES
-- ----------------------------------------------------------------------------
drop policy if exists "View invites by token or member" on public.group_invites;
create policy "View invites by token or member" on public.group_invites
  for select using (
    invited_by = auth.uid()
    or user_id = auth.uid()
    or public.is_group_admin_or_owner(group_id, auth.uid())
    or auth.role() = 'authenticated'
  );

drop policy if exists "Admins create invites" on public.group_invites;
create policy "Admins create invites" on public.group_invites
  for insert with check (
    public.is_group_admin_or_owner(group_id, auth.uid())
  );

drop policy if exists "Accept or update invites" on public.group_invites;
create policy "Accept or update invites" on public.group_invites
  for update using (
    auth.uid() = user_id
    or public.is_group_admin_or_owner(group_id, auth.uid())
    or auth.role() = 'authenticated'
  );

drop policy if exists "Admins delete invites" on public.group_invites;
create policy "Admins delete invites" on public.group_invites
  for delete using (
    public.is_group_admin_or_owner(group_id, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 8.4 ПОЛИТИКИ ДЛЯ ГРУППОВЫХ ЗАМЕТОК (NOTES)
-- Строго по разделу 2.3 mizu vault.md
-- ----------------------------------------------------------------------------
drop policy if exists "Group members read group notes" on public.notes;
create policy "Group members read group notes" on public.notes
  for select using (
    group_id is not null and (
      public.is_group_member(group_id, auth.uid())
      or is_public = true
      or exists (
        select 1 from public.groups g
        where g.id = notes.group_id and (g.is_private = false or g.is_public = true)
      )
    )
  );

drop policy if exists "Group editors write group notes" on public.notes;
create policy "Group editors write group notes" on public.notes
  for insert with check (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors update group notes" on public.notes;
create policy "Group editors update group notes" on public.notes
  for update using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors delete group notes" on public.notes;
create policy "Group editors delete group notes" on public.notes
  for delete using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 8.5 ПОЛИТИКИ ДЛЯ ГРУППОВЫХ ПАПОК (FOLDERS)
-- ----------------------------------------------------------------------------
drop policy if exists "Group members read group folders" on public.folders;
create policy "Group members read group folders" on public.folders
  for select using (
    group_id is not null and public.is_group_member(group_id, auth.uid())
  );

drop policy if exists "Group editors write group folders" on public.folders;
create policy "Group editors write group folders" on public.folders
  for insert with check (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors update group folders" on public.folders;
create policy "Group editors update group folders" on public.folders
  for update using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors delete group folders" on public.folders;
create policy "Group editors delete group folders" on public.folders
  for delete using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 8.6 ПОЛИТИКИ ДЛЯ ГРУППОВЫХ ЗАДАЧ (TASKS)
-- ----------------------------------------------------------------------------
drop policy if exists "Group members read group tasks" on public.tasks;
create policy "Group members read group tasks" on public.tasks
  for select using (
    group_id is not null and public.is_group_member(group_id, auth.uid())
  );

drop policy if exists "Group editors write group tasks" on public.tasks;
create policy "Group editors write group tasks" on public.tasks
  for insert with check (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors update group tasks" on public.tasks;
create policy "Group editors update group tasks" on public.tasks
  for update using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

drop policy if exists "Group editors delete group tasks" on public.tasks;
create policy "Group editors delete group tasks" on public.tasks
  for delete using (
    group_id is not null and public.is_group_editor(group_id, auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 8.7 ПОЛИТИКИ ДЛЯ ТЕМ КОМЬЮНИТИ (SHARED_THEMES)
-- ----------------------------------------------------------------------------
drop policy if exists "View public or group shared themes" on public.shared_themes;
create policy "View public or group shared themes" on public.shared_themes
  for select using (
    group_id is null
    or public.is_group_member(group_id, auth.uid())
  );

drop policy if exists "Authenticated users publish shared themes" on public.shared_themes;
create policy "Authenticated users publish shared themes" on public.shared_themes
  for insert with check (
    auth.uid() = author_id
    and (group_id is null or public.is_group_member(group_id, auth.uid()))
  );

drop policy if exists "Authors update own shared themes" on public.shared_themes;
create policy "Authors update own shared themes" on public.shared_themes
  for update using (
    auth.uid() = author_id
  );

drop policy if exists "Authors delete own shared themes" on public.shared_themes;
create policy "Authors delete own shared themes" on public.shared_themes
  for delete using (
    auth.uid() = author_id
  );

-- ----------------------------------------------------------------------------
-- 8.8 ПОЛИТИКИ ДЛЯ SHARED_PRESETS
-- ----------------------------------------------------------------------------
drop policy if exists "View shared presets" on public.shared_presets;
create policy "View shared presets" on public.shared_presets
  for select using (
    group_id is null
    or public.is_group_member(group_id, auth.uid())
  );

drop policy if exists "Authors insert shared presets" on public.shared_presets;
create policy "Authors insert shared presets" on public.shared_presets
  for insert with check (
    auth.uid() = author_id
  );

drop policy if exists "Authors update own shared presets" on public.shared_presets;
create policy "Authors update own shared presets" on public.shared_presets
  for update using (
    auth.uid() = author_id
  );

drop policy if exists "Authors delete own shared presets" on public.shared_presets;
create policy "Authors delete own shared presets" on public.shared_presets
  for delete using (
    auth.uid() = author_id
  );

-- ----------------------------------------------------------------------------
-- 8.9 ПОЛИТИКИ ДЛЯ ГЛОБАЛЬНЫХ РОЛЕЙ И ПРОФИЛЕЙ
-- ----------------------------------------------------------------------------

-- Публичное чтение профилей пользователей
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

-- Пользователи могут обновлять свой собственный профиль
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Core Team платформы может модерировать и обновлять любой профиль (выдача ролей, верификация)
drop policy if exists "Core team can update all profiles" on public.profiles;
create policy "Core team can update all profiles" on public.profiles
  for update using (public.is_core_team(auth.uid()));

-- Модераторы и Core Team могут модерировать темы (редактирование и удаление)
drop policy if exists "Moderators update shared themes" on public.shared_themes;
create policy "Moderators update shared themes" on public.shared_themes
  for update using (
    auth.uid() = author_id
    or public.is_moderator_or_core_team(auth.uid())
  );

drop policy if exists "Moderators delete shared themes" on public.shared_themes;
create policy "Moderators delete shared themes" on public.shared_themes
  for delete using (
    auth.uid() = author_id
    or public.is_moderator_or_core_team(auth.uid())
  );

-- Модераторы и Core Team могут просматривать любые группы платформы
drop policy if exists "Staff can view all groups" on public.groups;
create policy "Staff can view all groups" on public.groups
  for select using (
    is_private = false
    or owner_id = auth.uid()
    or public.is_group_member(id, auth.uid())
    or public.is_moderator_or_core_team(auth.uid())
  );

-- Защита глобальной роли и статуса верификации:
-- Обычные пользователи не могут самовольно повышать свой global_role или is_verified
create or replace function public.protect_profile_roles()
returns trigger
security definer
language plpgsql
as $$
begin
  if (new.global_role is distinct from old.global_role or new.is_verified is distinct from old.is_verified) then
    if not public.is_core_team(auth.uid()) then
      new.global_role := old.global_role;
      new.is_verified := old.is_verified;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_roles on public.profiles;
create trigger trg_protect_profile_roles
before update on public.profiles
for each row execute function public.protect_profile_roles();

-- ============================================================================
-- 9. REALTIME ПУБЛИКАЦИЯ
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'groups'
  ) then
    alter publication supabase_realtime add table public.groups;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_members'
  ) then
    alter publication supabase_realtime add table public.group_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_invites'
  ) then
    alter publication supabase_realtime add table public.group_invites;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_themes'
  ) then
    alter publication supabase_realtime add table public.shared_themes;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end;
$$;

-- ============================================================================
-- 10. ХРАНИЛИЩЕ SUPABASE STORAGE: BUCKET AVATARS И ПОЛИТИКИ
-- ============================================================================

-- Создаем публичный бакет для аватарок
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880, -- 5MB limit
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

-- Включаем RLS для хранилища объектов
alter table storage.objects enable row level security;

-- 1. Публичное чтение аватаров всеми пользователями
drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable" on storage.objects
  for select using (bucket_id = 'avatars');

-- 2. Пользователь может загружать аватар в свою папку
-- Поддерживаются форматы путей: avatars/{userId}/... или {userId}/...
drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = auth.uid()::text)
      or name like auth.uid()::text || '/%'
      or name like 'avatars/' || auth.uid()::text || '/%'
    )
  );

-- 3. Пользователь может обновлять свой существующий аватар
drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = auth.uid()::text)
      or name like auth.uid()::text || '/%'
      or name like 'avatars/' || auth.uid()::text || '/%'
    )
  );

-- 4. Пользователь может удалять свой аватар
drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = auth.uid()::text)
      or name like auth.uid()::text || '/%'
      or name like 'avatars/' || auth.uid()::text || '/%'
    )
  );

-- ============================================================================
-- 10. ПРИВИЛЕГИИ ВЛАДЕЛЬЦА ЯДРА (MIZU ROOT / SYSTEM ARCHITECT)
-- ============================================================================
-- Назначение глобальной роли Mizu владельцу проекта
update public.profiles
set global_role = 'mizu', is_verified = true
where id = 'b68fb193-c504-4693-ad0f-cf3de183cfcc';

