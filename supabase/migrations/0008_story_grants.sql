-- 0008: let the app's roles read the story tables. Row Level Security still
-- decides which rows: these grants only open the door the policies guard.
--
-- Why it's needed: this project doesn't give the anon and authenticated roles
-- access to new tables automatically (newer Supabase projects can be set up
-- that way), so 0006 and 0007 created the tables and their read policies but
-- the roles had no SELECT on them, and every read failed with
-- "permission denied for table stories" (42501). The functions worked because
-- 0006 and 0007 granted EXECUTE on them explicitly.
--
-- Read only: no insert, update or delete for anyone (0006 and 0007 revoked
-- them, and stories are still written only from the SQL editor, reactions
-- only through set_reaction()).

-- Released stories: guests and signed-in people ("Read released stories").
grant select on public.stories to anon, authenticated;

-- Reaction counts of released stories ("Read counts of released stories").
grant select on public.story_stats to anon, authenticated;

-- Your own reactions only ("Read own reactions"); guests can't react.
grant select on public.story_reactions to authenticated;
