-- 0003: streak days. The calendar days a person counted, so the streak
-- follows them to a new phone. Dates only: never journal content.
create table public.streak_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null check (day >= date '2026-01-01'),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.streak_days enable row level security;

create policy "Read own days" on public.streak_days
  for select to authenticated using ((select auth.uid()) = user_id);

-- Own rows only, and never later than tomorrow (a phone's local date can be
-- up to a day ahead of the server's).
create policy "Add own days" on public.streak_days
  for insert to authenticated
  with check ((select auth.uid()) = user_id and day <= current_date + 1);

revoke update, delete on public.streak_days from anon, authenticated;
