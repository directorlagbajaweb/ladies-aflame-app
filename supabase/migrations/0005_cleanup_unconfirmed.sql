-- 0005: sign-ups never confirmed within 7 days are removed nightly (at 03:17 UTC).
create extension if not exists pg_cron;
select cron.schedule(
  'delete-unconfirmed-accounts', '17 3 * * *',
  $$ delete from auth.users where email_confirmed_at is null and created_at < now() - interval '7 days' $$
);
