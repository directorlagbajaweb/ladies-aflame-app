-- 0001: lock the unused devotionals table.
-- The app's devotionals are bundled; this table is unused. With RLS on and no
-- policies, the public key can neither read nor change it.
alter table if exists public.devotionals enable row level security;
-- To remove it instead (once you're sure): drop table if exists public.devotionals;
