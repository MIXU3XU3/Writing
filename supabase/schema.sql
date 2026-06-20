-- ═══════════════════════════════════════════════════════════════════════════
-- LuminaDoc — Supabase Database Schema
-- Cara pakai: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Aman dijalankan ulang (idempotent).
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Helper: auto-update kolom updated_at ────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── DOCUMENTS ────────────────────────────────────────────────────────────────
-- Satu baris per dokumen. content = Tiptap JSON, metadata = font/margin/dll.
create table if not exists public.documents (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null default 'Dokumen Baru',
  content     jsonb,
  metadata    jsonb not null default '{}'::jsonb,
  word_count  integer not null default 0,
  excerpt     text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.documents enable row level security;

drop policy if exists "documents_select_own" on public.documents;
drop policy if exists "documents_insert_own" on public.documents;
drop policy if exists "documents_update_own" on public.documents;
drop policy if exists "documents_delete_own" on public.documents;

create policy "documents_select_own" on public.documents
  for select using (auth.uid() = user_id);
create policy "documents_insert_own" on public.documents
  for insert with check (auth.uid() = user_id);
create policy "documents_update_own" on public.documents
  for update using (auth.uid() = user_id);
create policy "documents_delete_own" on public.documents
  for delete using (auth.uid() = user_id);

create index if not exists documents_user_updated_idx
  on public.documents (user_id, updated_at desc);

drop trigger if exists documents_updated_at on public.documents;
create trigger documents_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- ── LIBRARY SOURCES ──────────────────────────────────────────────────────────
-- Paper tersimpan milik user (sinkronisasi Library — dipakai bertahap).
create table if not exists public.library_sources (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paper       jsonb not null,
  created_at  timestamptz not null default now()
);

alter table public.library_sources enable row level security;

drop policy if exists "library_select_own" on public.library_sources;
drop policy if exists "library_insert_own" on public.library_sources;
drop policy if exists "library_delete_own" on public.library_sources;

create policy "library_select_own" on public.library_sources
  for select using (auth.uid() = user_id);
create policy "library_insert_own" on public.library_sources
  for insert with check (auth.uid() = user_id);
create policy "library_delete_own" on public.library_sources
  for delete using (auth.uid() = user_id);

create index if not exists library_user_idx on public.library_sources (user_id);

-- ── USAGE EVENTS ─────────────────────────────────────────────────────────────
-- Metering pemakaian fitur AI per user — fondasi kuota/billing SaaS.
create table if not exists public.usage_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  feature     text not null,          -- 'deep-research' | 'chat' | 'ai-tools' | ...
  created_at  timestamptz not null default now()
);

alter table public.usage_events enable row level security;

drop policy if exists "usage_insert_own" on public.usage_events;
drop policy if exists "usage_select_own" on public.usage_events;

create policy "usage_insert_own" on public.usage_events
  for insert with check (auth.uid() = user_id);
create policy "usage_select_own" on public.usage_events
  for select using (auth.uid() = user_id);

create index if not exists usage_user_feature_idx
  on public.usage_events (user_id, feature, created_at desc);
