-- 0011: saved Bible verses. The verses a signed-in person bookmarked, so they
-- follow them to a new phone. One row per person per verse. Run after 0010.
create table public.saved_verses (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Book code, chapter and verse: "JHN.3.16".
  verse_id text not null check (verse_id ~ '^[A-Z0-9]{3}\.[1-9][0-9]{0,2}\.[1-9][0-9]{0,2}$'),
  verse_reference text not null check (char_length(verse_reference) between 1 and 200),
  verse_text text not null check (char_length(verse_text) between 1 and 5000),
  saved_at timestamptz not null default now(),
  primary key (user_id, verse_id)
);

alter table public.saved_verses enable row level security;

create policy "Read own saved verses" on public.saved_verses
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Add own saved verses" on public.saved_verses
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Remove own saved verses" on public.saved_verses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- This project gives new tables no access automatically (see 0008 and 0009).
-- No update: a save is only added or removed.
revoke all on public.saved_verses from anon, authenticated;
grant select, insert, delete on public.saved_verses to authenticated;

-- Delete account: remove saved verses too. The cascade would do it, but this
-- keeps the list explicit. The rest is as in 0010.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.saved_verses where user_id = uid;
  delete from public.saved_devotionals where user_id = uid;
  delete from public.story_reactions where user_id = uid;
  delete from public.streak_days where user_id = uid;
  delete from public.profiles where id = uid;
  -- Also removes their sessions and refresh tokens (cascades inside auth).
  delete from auth.users where id = uid;
end;
$$;
