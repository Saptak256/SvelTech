/*
  migrations/001_supabase_setup.sql

  Idempotent SQL migration for Supabase

  - Creates gen_random_uuid extension
  - Creates public.users and public.wardrobe tables if missing
  - Adds has_completed_onboarding column if it's missing
  - Removes duplicate users rows (keeps the first row by ctid)
  - Enables RLS and (re)creates policies using DROP POLICY IF EXISTS so
    this script can be run multiple times safely
  - Includes upsert examples
*/

-- Make sure the uuid generator is available
create extension if not exists "pgcrypto";

-- users table
create table if not exists public.users (
  id uuid primary key,
  name text,
  email text,
  preferences jsonb default '[]'::jsonb,
  measurements jsonb default '{}'::jsonb,
  has_completed_onboarding boolean default false,
  created_at timestamptz default now()
);

-- wardrobe table
create table if not exists public.wardrobe (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  image_url text,
  category text,
  color text,
  tags jsonb default '[]'::jsonb,
  season text,
  created_at timestamptz default now()
);

-- Ensure the onboarding column exists (snake_case)
alter table public.users add column if not exists has_completed_onboarding boolean default false;

-- Remove duplicate user rows (keep the first / lowest ctid)
with duplicates as (
  select id, min(ctid) as keep_ctid
  from public.users
  group by id
  having count(*) > 1
)
delete from public.users u
using duplicates d
where u.id = d.id and u.ctid <> d.keep_ctid;

-- Enable RLS (recommended for production)
alter table if exists public.users enable row level security;
alter table if exists public.wardrobe enable row level security;

-- USERS table policies (drop-if-exists then recreate => idempotent)
drop policy if exists "select_own_user" on public.users;
create policy "select_own_user" on public.users
  for select using (auth.uid() = id);

drop policy if exists "insert_own_user" on public.users;
create policy "insert_own_user" on public.users
  for insert with check (auth.uid() = id);

drop policy if exists "update_own_user" on public.users;
create policy "update_own_user" on public.users
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- WARDROBE table policies (idempotent)
drop policy if exists "select_own_wardrobe" on public.wardrobe;
create policy "select_own_wardrobe" on public.wardrobe
  for select using (auth.uid() = user_id);

drop policy if exists "insert_own_wardrobe" on public.wardrobe;
create policy "insert_own_wardrobe" on public.wardrobe
  for insert with check (auth.uid() = user_id);

drop policy if exists "update_own_wardrobe" on public.wardrobe;
create policy "update_own_wardrobe" on public.wardrobe
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "delete_own_wardrobe" on public.wardrobe;
create policy "delete_own_wardrobe" on public.wardrobe
  for delete using (auth.uid() = user_id);

-- Upsert example (client-side recommended, shown here for reference)
-- INSERT INTO public.users (id, name, email, has_completed_onboarding)
-- VALUES ('the-user-id', 'Alice', 'alice@example.com', false)
-- ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email;

/* End migration */
