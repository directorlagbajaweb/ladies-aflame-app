-- 0006: Bible stories. Everyone (guests too) can read released stories.
-- Unreleased stories can't be read at all, except the next one's title and
-- cover through next_story(). Stories are written only from the SQL editor
-- (the files scripts/build-stories.py writes to supabase/stories/).
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  title text not null check (char_length(title) between 1 and 60),
  reference_label text not null check (char_length(reference_label) between 1 and 60),
  -- [{ "book": "RUT", "chapter": 1, "verse": 1, "endVerse": 22, "label": "Ruth 1" }]
  refs jsonb not null
    check (jsonb_typeof(refs) = 'array' and jsonb_array_length(refs) between 1 and 4),
  -- [{ "key": "p1", "text": "…", "image": "p1.jpg" | null, "alt": "…" | null }]
  passages jsonb not null
    check (jsonb_typeof(passages) = 'array' and jsonb_array_length(passages) between 3 and 16),
  cover_alt text not null check (char_length(cover_alt) between 1 and 200),
  release_date date not null,          -- the Lagos date shown on the card
  release_at timestamptz not null,     -- when it unlocks (05:00 Lagos = 04:00 UTC)
  status text not null default 'published' check (status in ('published', 'withdrawn')),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index stories_released_idx on public.stories (release_at desc)
  where status = 'published';

alter table public.stories enable row level security;

create policy "Read released stories" on public.stories
  for select to anon, authenticated
  using (status = 'published' and release_at <= now());

revoke insert, update, delete on public.stories from anon, authenticated;

-- The locked card: only the next story's title, cover text and time. Never its passages.
create or replace function public.next_story()
returns table (slug text, title text, cover_alt text, release_date date, release_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.slug, s.title, s.cover_alt, s.release_date, s.release_at
  from public.stories s
  where s.status = 'published' and s.release_at > now()
  order by s.release_at
  limit 1;
$$;

revoke all on function public.next_story() from public;
grant execute on function public.next_story() to anon, authenticated;

-- Illustrations: a private bucket, read through the policy below.
-- Paths: <slug>/cover.jpg and <slug>/p1.jpg, p2.jpg, …
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-art', 'story-art', false, 409600, array['image/jpeg'])
on conflict (id) do nothing;

-- A released story's art, or only the cover of the next story.
-- Security definer, because the anon role can't see unreleased rows.
create or replace function public.story_art_readable(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.stories s
    where s.status = 'published'
      and s.slug = split_part(object_name, '/', 1)
      and (
        s.release_at <= now()
        or (split_part(object_name, '/', 2) = 'cover.jpg'
            and s.slug = (select n.slug from public.next_story() n))
      )
  );
$$;

revoke all on function public.story_art_readable(text) from public;
grant execute on function public.story_art_readable(text) to anon, authenticated;

create policy "Read released story art" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'story-art' and public.story_art_readable(name));
