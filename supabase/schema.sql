-- LifeOS server schema. Run once in the Supabase SQL editor.
-- One generic table: every module (tasks, habits, notes...) syncs as rows of `kind`, so new modules need no migration.
create table if not exists public.records (
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  id         uuid   not null,
  kind       text   not null,
  data       jsonb  not null,
  updated_at bigint not null,           -- client edit time in ms; the sync engine uses it for last-write-wins
  deleted_at bigint,                    -- soft delete tombstone
  primary key (user_id, id)
);
create index if not exists records_user_updated on public.records (user_id, updated_at);

alter table public.records enable row level security;

-- Each user can only see and change their own rows.
create policy "own rows: select" on public.records for select using (auth.uid() = user_id);
create policy "own rows: insert" on public.records for insert with check (auth.uid() = user_id);
create policy "own rows: update" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- No delete policy on purpose: deletes are soft (deleted_at), so other devices learn about them.
