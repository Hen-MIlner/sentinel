-- SENTINEL training module
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.

create table if not exists public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  session_date date not null,
  session_type text not null default 'other'
    check (session_type in ('running', 'soccer', 'cricket', 'futsal', 'recovery', 'other')),
  notes text,
  status text not null default 'planned'
    check (status in ('planned', 'completed', 'skipped')),
  created_at timestamptz not null default now()
);

alter table public.training_sessions enable row level security;

drop policy if exists "Users can view their own training sessions" on public.training_sessions;
create policy "Users can view their own training sessions"
  on public.training_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own training sessions" on public.training_sessions;
create policy "Users can create their own training sessions"
  on public.training_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own training sessions" on public.training_sessions;
create policy "Users can update their own training sessions"
  on public.training_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own training sessions" on public.training_sessions;
create policy "Users can delete their own training sessions"
  on public.training_sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists training_sessions_user_date_idx
  on public.training_sessions (user_id, session_date desc);


-- Only signed-in users may access rows, and RLS limits each account to its own sessions.
grant select, insert, update, delete on public.training_sessions to authenticated;

-- The app uses Postgres Changes to refresh training lists across devices.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'training_sessions'
  ) then
    alter publication supabase_realtime add table public.training_sessions;
  end if;
end
$$;
