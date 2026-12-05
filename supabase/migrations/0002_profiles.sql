-- 0002: profiles. One row per account: the first name, set once, never changed.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null
    check (char_length(first_name) between 1 and 40 and first_name = btrim(first_name)),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

-- No insert, update or delete policies, and no table rights: the name is set
-- once by set_first_name() and can never be changed. Rows go with the account.
revoke insert, update, delete on public.profiles from anon, authenticated;

-- Sets the signed-in person's first name, once. A second call changes nothing.
create or replace function public.set_first_name(p_first_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean text := regexp_replace(btrim(coalesce(p_first_name, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if char_length(clean) not between 1 and 40 then
    raise exception 'invalid first name' using errcode = '22023';
  end if;
  insert into public.profiles (id, first_name)
  values (auth.uid(), clean)
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.set_first_name(text) from public, anon;
grant execute on function public.set_first_name(text) to authenticated;
