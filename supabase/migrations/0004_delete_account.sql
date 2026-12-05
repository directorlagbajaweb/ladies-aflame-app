-- 0004: delete account, from inside the app (both stores require it).
-- Deletes the signed-in person's account and everything stored with it.
-- Runs with the function owner's rights, so the app needs no secret key.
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
  delete from public.streak_days where user_id = uid;
  delete from public.profiles where id = uid;
  -- Also removes their sessions and refresh tokens (cascades inside auth).
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
