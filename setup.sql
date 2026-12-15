-- Plak dit in Supabase: SQL Editor -> New query -> Run.
-- Maakt de tabel voor je voortgang en zorgt dat elke gebruiker enkel zijn eigen voortgang ziet.
create table if not exists public.progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, subject)
);
alter table public.progress enable row level security;
drop policy if exists "eigen voortgang lezen" on public.progress;
drop policy if exists "eigen voortgang toevoegen" on public.progress;
drop policy if exists "eigen voortgang aanpassen" on public.progress;
create policy "eigen voortgang lezen" on public.progress for select using (auth.uid() = user_id);
create policy "eigen voortgang toevoegen" on public.progress for insert with check (auth.uid() = user_id);
create policy "eigen voortgang aanpassen" on public.progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
