-- 0007: reactions. One heart, one praying hands and one flame per person per
-- story. Only counts are public; nobody can see who reacted.
create table public.story_reactions (
  story_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('heart', 'pray', 'flame')),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id, kind)
);

create index story_reactions_user_idx on public.story_reactions (user_id);

alter table public.story_reactions enable row level security;

create policy "Read own reactions" on public.story_reactions
  for select to authenticated using ((select auth.uid()) = user_id);

-- Changed only through set_reaction().
revoke insert, update, delete on public.story_reactions from anon, authenticated;

-- Counts, kept up to date by the trigger below; cheap to read.
-- February adds comment_count here.
create table public.story_stats (
  story_id uuid primary key references public.stories (id) on delete cascade,
  hearts integer not null default 0 check (hearts >= 0),
  prayers integer not null default 0 check (prayers >= 0),
  flames integer not null default 0 check (flames >= 0),
  updated_at timestamptz not null default now()
);

alter table public.story_stats enable row level security;

create policy "Read counts of released stories" on public.story_stats
  for select to anon, authenticated
  using (exists (
    select 1 from public.stories s
    where s.id = story_id and s.status = 'published' and s.release_at <= now()
  ));

revoke insert, update, delete on public.story_stats from anon, authenticated;

create or replace function public.story_reactions_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.story_reactions := case when tg_op = 'INSERT' then new else old end;
  d integer := case when tg_op = 'INSERT' then 1 else -1 end;
begin
  insert into public.story_stats (story_id) values (r.story_id) on conflict do nothing;
  update public.story_stats set
    hearts  = greatest(0, hearts  + d * (r.kind = 'heart')::int),
    prayers = greatest(0, prayers + d * (r.kind = 'pray')::int),
    flames  = greatest(0, flames  + d * (r.kind = 'flame')::int),
    updated_at = now()
  where story_id = r.story_id;
  return r;
end;
$$;

create trigger story_reactions_count
  after insert or delete on public.story_reactions
  for each row execute function public.story_reactions_count();

-- Sets one reaction on or off (safe to repeat) and returns the story's counts.
create or replace function public.set_reaction(p_story uuid, p_kind text, p_on boolean)
returns table (hearts integer, prayers integer, flames integer)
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
  if p_kind not in ('heart', 'pray', 'flame') then
    raise exception 'invalid reaction' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.stories s
    where s.id = p_story and s.status = 'published' and s.release_at <= now()
  ) then
    raise exception 'story not found' using errcode = 'P0002';
  end if;
  if p_on then
    insert into public.story_reactions (story_id, user_id, kind)
    values (p_story, uid, p_kind) on conflict do nothing;
  else
    delete from public.story_reactions
    where story_id = p_story and user_id = uid and kind = p_kind;
  end if;
  return query
    select coalesce(st.hearts, 0), coalesce(st.prayers, 0), coalesce(st.flames, 0)
    from (select 1) one
    left join public.story_stats st on st.story_id = p_story;
end;
$$;

revoke all on function public.set_reaction(uuid, text, boolean) from public, anon;
grant execute on function public.set_reaction(uuid, text, boolean) to authenticated;

-- Delete account: remove reactions too. The cascade would do it, but this
-- keeps the list explicit; the trigger lowers the counts either way.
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
  delete from public.story_reactions where user_id = uid;
  delete from public.streak_days where user_id = uid;
  delete from public.profiles where id = uid;
  -- Also removes their sessions and refresh tokens (cascades inside auth).
  delete from auth.users where id = uid;
end;
$$;
