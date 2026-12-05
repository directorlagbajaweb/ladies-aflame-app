-- 0009: let signed-in people read their profile and read and add their streak
-- days. Already run in the SQL editor on 2026-12-05; kept here so a new
-- project gets it too.
--
-- Why it's needed: this project doesn't give the anon and authenticated roles
-- access to new tables automatically (the same cause as 0008 for the
-- stories). 0002 and 0003 created the tables and their Row Level Security
-- rules but granted nothing, so reading the first name and syncing the streak
-- failed with "permission denied" (42501), quietly, because both fall back to
-- what's saved on the phone.
--
-- The rules still decide which rows: each person sees only their own profile
-- ("Read own profile") and only reads and adds their own days ("Read own
-- days", "Add own days"). No update or delete: the first name is set once
-- through set_first_name() (security definer), days are only ever added (the
-- app's upsert ignores days already there, which needs only insert), and
-- delete_my_account() removes everything with the owner's rights.

grant select on public.profiles to authenticated;
grant select, insert on public.streak_days to authenticated;
