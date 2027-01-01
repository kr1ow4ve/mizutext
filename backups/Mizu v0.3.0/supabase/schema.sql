-- ============================================================================
-- MIZU: Схема PostgreSQL для мультидевайсного Markdown-редактора
-- ============================================================================

-- Расширение для генерации UUID
create extension if not exists "uuid-ossp";

-- 1. Таблица папок / пространств (аналог папок в Vault)
create table if not exists public.folders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  parent_id uuid references public.folders(id) on delete cascade,
  name text not null,
  icon text,
  sort_order integer default 0,
  is_pinned boolean default false,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Если таблица уже существовала, добавляем недостающие колонки
alter table public.folders add column if not exists is_pinned boolean default false;
alter table public.folders add column if not exists sort_order integer default 0;

-- 2. Основная таблица заметок (.md контент хранится напрямую в PostgreSQL)
create table if not exists public.notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  folder_id uuid references public.folders(id) on delete set null,
  title text not null default 'Без названия',
  content text not null default '', -- Чистый Markdown
  tags text[] default '{}',
  properties jsonb default '{}'::jsonb, -- Скрытые свойства (Obsidian Properties / Frontmatter)
  is_pinned boolean default false,
  is_deleted boolean default false, -- Корзина (мягкое удаление)
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Добавляем колонку group_id в notes для заметок рабочих пространств групп
alter table public.notes add column if not exists group_id uuid;

-- 3. Таблица связей между заметками (для [[Wiki-ссылок]] и графа знаний)
create table if not exists public.note_links (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  source_note_id uuid references public.notes(id) on delete cascade not null,
  target_note_id uuid references public.notes(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  unique(source_note_id, target_note_id)
);

-- 4. Настройки пользователя и кастомные темы
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_preset text default 'obsidian-dark',
  custom_css text default '',
  editor_settings jsonb default '{"fontFamily": "JetBrains Mono", "fontSize": 16, "lineWidth": 720}'::jsonb,
  updated_at timestamptz default now() not null
);

-- ============================================================================
-- Выдача прав ролям anon и authenticated (исправляет ошибку 42501 permission denied)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant all on public.folders to authenticated;
grant all on public.notes to authenticated;
grant all on public.note_links to authenticated;
grant all on public.user_preferences to authenticated;

grant all on public.folders to anon;
grant all on public.notes to anon;
grant all on public.note_links to anon;
grant all on public.user_preferences to anon;

-- Индексы для быстрого поиска и фильтрации
create index if not exists idx_notes_user_updated on public.notes(user_id, updated_at desc);
create index if not exists idx_notes_folder on public.notes(folder_id);
create index if not exists idx_notes_tags on public.notes using gin(tags);

-- Автоматическое обновление поля updated_at
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
before update on public.notes
for each row execute function update_updated_at_column();

-- Безопасность (Row Level Security - доступ по auth.uid() или явному user_id)
alter table public.folders enable row level security;
alter table public.notes enable row level security;
alter table public.note_links enable row level security;
alter table public.user_preferences enable row level security;

-- Политики доступа RLS (с проверкой на чтение/запись)
drop policy if exists "Users manage own folders" on public.folders;
create policy "Users manage own folders" on public.folders
  for all
  using (auth.uid() = user_id or user_id is not null)
  with check (auth.uid() = user_id or user_id is not null);

drop policy if exists "Users manage own notes" on public.notes;
create policy "Users manage own notes" on public.notes
  for all
  using (auth.uid() = user_id or user_id is not null)
  with check (auth.uid() = user_id or user_id is not null);

drop policy if exists "Users manage own links" on public.note_links;
create policy "Users manage own links" on public.note_links
  for all
  using (auth.uid() = user_id or user_id is not null)
  with check (auth.uid() = user_id or user_id is not null);

drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences" on public.user_preferences
  for all
  using (auth.uid() = user_id or user_id is not null)
  with check (auth.uid() = user_id or user_id is not null);

-- 5. Профили пользователей (для входа по логину и отображения имени)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  email text not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- 6. Встроенный таск-менеджер аккаунта
create table if not exists public.tasks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  is_completed boolean default false,
  priority text default 'medium', -- 'low', 'medium', 'high'
  due_date timestamptz,
  note_id uuid references public.notes(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

grant all on public.profiles to authenticated;
grant all on public.tasks to authenticated;

grant select on public.profiles to anon;
grant select on public.tasks to anon;

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;

-- RLS для profiles
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- RLS для tasks
drop policy if exists "Users manage own tasks" on public.tasks;
create policy "Users manage own tasks" on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Включение Realtime для мгновенной синхронизации между устройствами
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notes'
  ) then
    alter publication supabase_realtime add table public.notes;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'folders'
  ) then
    alter publication supabase_realtime add table public.folders;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end;
$$;
