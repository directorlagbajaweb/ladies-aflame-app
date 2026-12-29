# Supabase setup for accounts

Do these steps once, in order, in the Supabase dashboard
(https://supabase.com/dashboard) for the project "Ladies Aflame". None of them
changes the app; the app code comes in the next steps.

Supabase renames and moves dashboard menus from time to time. Each step gives
the path as it was when this was written, and what to look for if it has moved.

**Two rules for the whole setup**

- Never paste the project URL, the anon or publishable key, or any other key
  into a chat. They go only in the `.env` file on your computer (step 5).
- Never use the **service_role** key or a **secret** key (`sb_secret_…`)
  anywhere in the app or in `.env`. It bypasses all security. The app never
  needs it.

---

## 1. Open the project and check it isn't paused

1. Sign in to the dashboard and open **Ladies Aflame**.
2. Free projects pause after about a week without use. If you see **Project
   paused** with a **Restore project** button, press it and wait until the
   project shows as healthy (a few minutes).
3. You're ready when the project's home page loads and the left menu shows
   **Table Editor**, **SQL Editor** and **Authentication**.

---

## 2. Run the account migrations

The files are in `supabase/migrations/` in this project. Run each one by
itself, in order (`0006` to `0008`, the stories, are in section 7; `0010` and `0011`
need them run first). When all
are run, check the permissions with section 8.

1. Left menu: **SQL Editor** → **New query** (or the **+** button).
2. Open the migration file on your computer, copy **all** of it, and paste it
   into the editor.
3. Press **Run** (or Cmd+Enter / Ctrl+Enter). If Supabase warns that the query
   contains a destructive operation or asks you to confirm, check that you
   pasted the right file, then confirm.
4. Check the result below, then start a new query for the next file.

| File | What it does | Success looks like |
| --- | --- | --- |
| `0001_lock_devotionals.sql` | Turns on Row Level Security for the old, unused `devotionals` table, so the app's public key can't read or change it. | **Success. No rows returned.** (Also fine if the table doesn't exist.) |
| `0002_profiles.sql` | Creates `profiles` (each person's first name, set once, never changeable) and the `set_first_name` function. | **Success. No rows returned.** `profiles` appears in **Table Editor**. |
| `0003_streak_days.sql` | Creates `streak_days` (the dates a person counted, so the streak follows them to a new phone). | **Success. No rows returned.** `streak_days` appears in **Table Editor**. |
| `0004_delete_account.sql` | Creates `delete_my_account`, which the app calls for **Delete account**. It removes the person's account, profile and streak days. | **Success. No rows returned.** |
| `0005_cleanup_unconfirmed.sql` | Turns on the `pg_cron` extension and schedules a nightly job that removes sign-ups never confirmed within 7 days. | One row with a number in it (the job's id). |
| `0009_account_grants.sql` | Lets signed-in people read their own profile and read and add their own streak days (`profiles`: read; `streak_days`: read and add). Without it the first name and the streak sync fail with "permission denied". Run it after `0005` (it was added later, after the story migrations). | **Success. No rows returned.** |
| `0010_saved_devotionals.sql` | Creates `saved_devotionals` (the devotionals a signed-in person saved; each person sees only their own) with its permissions, and updates `delete_my_account` to remove them too. Run it after the story migrations (section 7). Without it, saves stay on the phone and don't sync. | **Success. No rows returned.** `saved_devotionals` appears in **Table Editor**. |
| `0011_saved_verses.sql` | The same for `saved_verses`, the Bible verses a signed-in person saved. Run it last, after `0010`: both replace `delete_my_account`, and this one removes everything. | **Success. No rows returned.** `saved_verses` appears in **Table Editor**. |

If a file fails:

- **"already exists"**: that file has already been run. Don't run it again;
  move on to the next one.
- **"permission denied"** on `0004` or `0005`, or any other error: stop and
  send me the error message (not any keys). There is a fallback for both.
- On `0005`, if `pg_cron` can't be created from SQL, turn it on under
  **Database** → **Extensions** (search for `pg_cron`), then run `0005` again.

### Check afterwards

Run this in a new query:

```sql
-- Row Level Security: all three should show rls_on = true.
select c.relname as table_name, c.relrowsecurity as rls_on
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('devotionals', 'profiles', 'streak_days')
order by 1;
```

You should see three rows, each with `rls_on` = `true`. (Only two if the old
`devotionals` table didn't exist, which is fine.)

Then this one:

```sql
-- The two functions: both should exist, run as definer, and be callable only
-- by signed-in people (signed_in = true, public_key = false).
select p.proname as function_name,
       p.prosecdef as security_definer,
       has_function_privilege('authenticated', p.oid, 'execute') as signed_in,
       has_function_privilege('anon', p.oid, 'execute') as public_key
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('set_first_name', 'delete_my_account')
order by 1;
```

You should see two rows, `delete_my_account` and `set_first_name`, each with
`security_definer` = `true`, `signed_in` = `true` and `public_key` = `false`.

And the nightly clean-up job:

```sql
select jobname, schedule from cron.job;
```

One row: `delete-unconfirmed-accounts`, `17 3 * * *`.

---

## 3. Authentication settings

### Email sign-in

Path: **Authentication** → **Sign In / Providers**. (Older dashboards:
**Authentication** → **Providers** → **Email**. Some of these switches may sit
in a **User Signups** section at the top of the same page.)

- **Allow new users to sign up**: on.
- **Confirm email**: on. (This is what sends the 6-digit code.)
- **Allow anonymous sign-ins**: off.
- Open the **Email** provider and set:
  - **Enable Email provider**: on.
  - **Email OTP Length**: `6`.
  - **Email OTP Expiration**: `600` seconds (10 minutes).
  - **Minimum password length**: `8`.
  - **Password requirements**: leave at no extra requirements (the app asks
    for at least 8 characters).
  - **Prevent use of leaked passwords**: Pro plan only. Turn it on after
    moving to Pro.
  - Press **Save**.

### Other providers off

On the same **Sign In / Providers** page, make sure every other provider is
off: **Phone**, and every social provider (Apple, Google and the rest). The
app uses email and password only.

### Rate limits

Path: **Authentication** → **Rate Limits**. (If it's not there, look under
**Project Settings** → **Authentication**.)

- **Rate limit for token verifications** (codes checked, per 5 minutes per IP
  address): `30`. Too many wrong codes then shows "too many attempts" in the
  app.
- **Rate limit for sign ups and sign ins** (per 5 minutes per IP address): `30`.
- **Rate limit for sending emails**: leave as it is for now. With Supabase's
  built-in email it can't be changed, and it is very low (only a few emails an
  hour), so while testing a "Resend code" can fail with a rate-limit message.
  That's expected until step 6.
- Press **Save**.

---

## 4. Paste the two email templates

Path: **Authentication** → **Emails** → **Templates**. (Older dashboards:
**Authentication** → **Email Templates**.)

The files are in `supabase/email-templates/`. Each starts with a short note in
`<!-- … -->`; it's invisible in the email, so you can paste the whole file.

1. **Confirm sign up** slot:
   - **Subject**: `Your Ladies Aflame code: {{ .Token }}`
   - **Message body**: all of `confirm-signup.html`.
   - Press **Save**.
2. **Reset password** slot (sometimes called **Reset Password** or **Recovery**):
   - **Subject**: `Reset your Ladies Aflame password`
   - **Message body**: all of `reset-password.html`.
   - Press **Save**.

Leave the other templates (magic link, change email, invite) as they are; the
app doesn't use them.

Both templates contain `{{ .Token }}` (the 6-digit code) and no link, so they
work in Expo Go without deep links. Until step 6, Supabase's built-in email
only reaches members of the project's team, which includes you as the owner,
so test sign-ups with your own email address.

---

## 5. The project URL and key, and the `.env` file

1. Find the two values:
   - The quickest way: the **Connect** button at the top of the project page.
   - Or **Project Settings** → **API** (newer dashboards split this into
     **Data API**, which shows the **Project URL**, and **API Keys**).
   - You need the **Project URL** (looks like `https://abcdefgh.supabase.co`)
     and the **anon** key (labelled **anon public**, a long `eyJ…` text) or,
     on newer projects, the **publishable** key (`sb_publishable_…`). Either
     key works.
   - Don't copy the **service_role** key or a **secret** key.
2. In the project folder, copy `.env.example` to a new file named `.env`
   (exactly that name, in the same folder as `package.json`).
3. Fill it in, with no quotes and no spaces around `=`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```
4. Save it. `.env` is ignored by git, so it is never committed. Don't paste
   its contents into chat; just tell me it's done.

The anon or publishable key is meant to be public: it ships inside the app and
anyone can read it there. What keeps the data safe is Row Level Security, which
the migrations turned on for every table.

For store builds later, the same two values go into EAS environment variables,
because `.env` isn't uploaded to EAS (see `RELEASE-CHECKLIST.md`).

---

## 6. Do this once the domain exists

Supabase's built-in email only reaches the project team, so real users need
the app's own email sender. This section uses **Resend** (free plan, about
3,000 emails a month and 100 a day when this was written) and the placeholder
domain **example.org**: replace it everywhere with the ministry's real domain.

The codes are sent from a subdomain, **mail.example.org**, so the main domain's
email (if any) is never affected.

### 6.1 Resend account and domain

1. Create an account at https://resend.com (use a ministry email address you
   can keep long term).
2. **Domains** → **Add Domain** → enter `mail.example.org`. Choose the region
   closest to your Supabase project's region if asked.
3. Resend shows a list of DNS records to add. Keep that page open.

### 6.2 DNS records

Sign in where the domain was bought (or wherever its DNS is managed) and open
its DNS settings. Add **exactly** the records Resend shows, copying each name
and value. They are usually:

| Type | Name (host) | Value | Purpose |
| --- | --- | --- | --- |
| TXT | `resend._domainkey.mail` | a long `p=…` key from Resend | DKIM: proves the emails are really from you |
| MX | `send.mail` | `feedback-smtp.….amazonses.com`, priority `10` (from Resend) | Bounces come back to Resend |
| TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` (from Resend) | SPF: allows Resend to send for the domain |

Then add one more record yourself, on the main domain:

| Type | Name (host) | Value | Purpose |
| --- | --- | --- | --- |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@example.org` | DMARC: helps the emails reach inboxes, not spam |

Some DNS providers want the full name (`resend._domainkey.mail.example.org`),
others only the part before the domain: follow what the provider's form shows.
Back in Resend, press **Verify DNS Records**. It can take from a few minutes up
to a day. Continue when the domain shows **Verified**.

### 6.3 API key

1. Resend → **API Keys** → **Create API Key**.
2. Name: `Supabase auth emails`. Permission: **Sending access**. Domain:
   `mail.example.org`.
3. Copy the key once (it's shown only once) straight into the Supabase SMTP
   form in the next step. Don't paste it into chat or save it in the project.

### 6.4 Supabase SMTP settings

Path: **Authentication** → **Emails** → **SMTP Settings**. (Older dashboards:
**Project Settings** → **Authentication** → **SMTP Settings**.)

- **Enable Custom SMTP**: on.
- **Sender email**: `no-reply@mail.example.org`
- **Sender name**: `Ladies Aflame`
- **Host**: `smtp.resend.com`
- **Port**: `465`
- **Username**: `resend`
- **Password**: the Resend API key from 6.3.
- Press **Save**.

### 6.5 Raise the email limit and lower the resend gap

- **Authentication** → **Rate Limits** → **Rate limit for sending emails**:
  `100` per hour (only adjustable once custom SMTP is on). Press **Save**.
- **Minimum gap between two emails to the same address**: Supabase's default
  is 60 seconds; set it to `30` seconds to match the app's 30-second "Resend
  code" countdown. Look for **Minimum interval between emails** (or **per
  user**) on the **SMTP Settings** page; if it isn't there, it may be on the
  **Rate Limits** page. If you can't find it, tell me and the app will use a
  60-second countdown instead.

### 6.6 Test

Sign up in the app with an email address that is **not** on the project team
(a friend's, or a second address of yours). The code email should arrive
within a minute, from "Ladies Aflame", and not in spam. In Resend → **Emails**
you can see each email and whether it was delivered.

Resend's free plan allows about 100 emails a day. Before a launch with more
sign-ups or password resets than that in a day, move to a paid Resend plan.

---

## 7. Bible stories (Step 25)

Stories live in Supabase so new ones appear without an app update. Released
stories can be read by everyone, guests too; an unreleased story can't be read
at all, except the next one's title, cover and unlock time (for the locked
card). The text is in the `stories` table and the pictures in a private
Storage bucket, `story-art`, whose read rule checks the same release time.

Nothing here needs a secret key: the SQL editor runs as the project owner, and
pictures are uploaded in the dashboard. Do the steps in order.

### 7.1 Run the three story migrations

As in section 2: **SQL Editor** → **New query**, paste the **whole** file,
**Run**, one file at a time.

| File | What it does | Success looks like |
| --- | --- | --- |
| `0006_stories.sql` | Creates `stories` (readable only once released), `next_story()` for the locked card, the private `story-art` bucket and its read rule. | **Success. No rows returned.** `stories` appears in **Table Editor**, `story-art` in **Storage**. |
| `0007_story_reactions.sql` | Creates `story_reactions` (each person sees only their own), `story_stats` (the public counts, kept up to date by a trigger), `set_reaction()`, and updates `delete_my_account` to remove reactions too. | **Success. No rows returned.** |
| `0008_story_grants.sql` | Lets the app's roles read the story tables (`stories` and `story_stats` for everyone, `story_reactions` for signed-in people). Read only; the rules from 0006 and 0007 still decide which rows. Without it every story read fails with "permission denied for table stories". | **Success. No rows returned.** |

If `0006` stops with **"permission denied"** at `insert into storage.buckets`,
create the bucket by hand instead (**Storage** → **New bucket**: name
`story-art`, **Public bucket** off, file size limit `400 KB`, allowed MIME
type `image/jpeg`), then run only the lines after the bucket insert (from
`-- A released story's art` to the end).

### 7.2 Check the bucket

**Storage** → `story-art`. It should say **Private** (no "Public" badge). If it
shows as public, open its settings and turn **Public bucket** off: a public
bucket would let anyone fetch future stories' pictures by guessing their names.

### 7.3 Build the stories on your computer

In the project folder:

```bash
python3 scripts/build-stories.py
```

It checks every story in `content/stories/` and, only if all pass, writes:

- `supabase/stories/<file>.sql`, one per story (test stories are named
  `test-….sql`);
- `build/story-art/<slug>/`, the pictures for each story (`cover.jpg`, and
  `p<N>.jpg` for the one illustrated passage, if there is one).

For the two test stories you get `supabase/stories/test-lost-sheep.sql`,
`supabase/stories/test-sower.sql`, `build/story-art/test-lost-sheep/`
(`cover.jpg`, `p5.jpg`) and `build/story-art/test-sower/` (`cover.jpg`).

### 7.4 Upload the pictures

**Storage** → `story-art`:

1. Drag the folder `build/story-art/test-lost-sheep` onto the bucket's file
   list. If the dashboard won't take a folder, press **Create folder**, name
   it exactly `test-lost-sheep`, open it and upload the files inside it.
2. Do the same for `build/story-art/test-sower`.
3. Check the paths: `test-lost-sheep/cover.jpg`, `test-lost-sheep/p5.jpg` and
   `test-sower/cover.jpg`. The folder must be the story's slug and the file
   names must stay exactly as built, or the app won't find them.

To replace a picture later, upload the new file with the same name (choose to
overwrite), then run that story's SQL again so phones fetch it again.

### 7.5 Load the stories

**SQL Editor** → **New query**, paste all of
`supabase/stories/test-lost-sheep.sql`, **Run**: **Success. No rows
returned.** Then the same in a new query for `supabase/stories/test-sower.sql`.

Each file adds the story, or, if a story with that slug exists, updates it and
raises its version (so phones download it again). Test stories are dated from
the moment you run them: `test-lost-sheep` was released at 05:00 Lagos
yesterday, `test-sower` releases at 05:00 Lagos two days from today.

### 7.6 Check what guests can see

The SQL editor can run a query as the app's public key. Above the editor,
change the role from **postgres** to **anon** (the selector may be labelled
**Role** or show **postgres**; older dashboards don't have it, in which case
skip to the last query). Then run these one at a time:

```sql
-- Only the released story: one row, test-lost-sheep.
select slug, title, release_date, version from public.stories;
```

```sql
-- The locked card: one row, test-sower, with its title and unlock time (no text).
select * from public.next_story();
```

```sql
-- The unreleased story's text: no rows.
select passages from public.stories where slug = 'test-sower';
```

```sql
-- Pictures guests can fetch: test-lost-sheep/cover.jpg, test-lost-sheep/p5.jpg
-- and test-sower/cover.jpg (the next story's cover only).
select name from storage.objects where bucket_id = 'story-art' order by name;
```

```sql
-- Counts are readable; reacting needs an account: "permission denied".
select public.set_reaction(
  (select id from public.stories where slug = 'test-lost-sheep'), 'heart', true);
```

Switch the role back to **postgres** afterwards. Without the role selector,
run this as postgres instead; it shows what the read rule allows:

```sql
select name, public.story_art_readable(name) as guests_can_read
from storage.objects where bucket_id = 'story-art' order by name;
```

All three rows should show `true`. (A passage picture of `test-sower` would
show `false` until its release.)

### 7.7 Withdraw a story, or remove the test stories

To take a story down (the app drops it at its next refresh):

```sql
update public.stories set status = 'withdrawn', updated_at = now() where slug = 'the-slug';
```

To publish it again, set `status = 'published'` the same way.

**Before launch, remove the two test stories**:

```sql
delete from public.stories where slug like 'test-%';
```

Then in **Storage** → `story-art`, delete the `test-lost-sheep` and
`test-sower` folders. Their reactions and counts are deleted with them.

### 7.8 Adding real stories

The story format, the rules the script enforces and the approval step are in
`content/stories/README.md`. For each new story: approve it in its
`story.toml`, run `python3 scripts/build-stories.py`, upload its
`build/story-art/<slug>/` folder (7.4), then run its SQL file (7.5).

---

## 8. Check the permissions on every table

This project doesn't give the app's roles access to new tables
automatically, so each table needs its own grants (migrations `0008`,
`0009`, `0010` and `0011`). Without them reads fail with "permission denied" (42501), and the
app quietly falls back to what's saved on the phone. Run this after any new
migration that adds a table.

**SQL Editor** → **New query**, paste, **Run** (as **postgres**):

```sql
-- Every table the app reads or writes, with what each role must and must not
-- be allowed. Row Level Security still decides which rows; these are the
-- doors it guards. Every row should say ok.
with expected (table_name, role_name, privilege, allowed) as (values
  -- Profile: read your own; the name is set through set_first_name().
  ('profiles',        'authenticated', 'SELECT', true),
  ('profiles',        'authenticated', 'INSERT', false),
  ('profiles',        'authenticated', 'UPDATE', false),
  ('profiles',        'authenticated', 'DELETE', false),
  -- Streak days: read and add your own, never change or remove.
  ('streak_days',     'authenticated', 'SELECT', true),
  ('streak_days',     'authenticated', 'INSERT', true),
  ('streak_days',     'authenticated', 'UPDATE', false),
  ('streak_days',     'authenticated', 'DELETE', false),
  -- Saved devotionals: read, add and remove your own, never change.
  ('saved_devotionals', 'authenticated', 'SELECT', true),
  ('saved_devotionals', 'authenticated', 'INSERT', true),
  ('saved_devotionals', 'authenticated', 'DELETE', true),
  ('saved_devotionals', 'authenticated', 'UPDATE', false),
  ('saved_devotionals', 'anon',          'SELECT', false),
  ('saved_devotionals', 'anon',          'INSERT', false),
  -- Saved verses: read, add and remove your own, never change.
  ('saved_verses',      'authenticated', 'SELECT', true),
  ('saved_verses',      'authenticated', 'INSERT', true),
  ('saved_verses',      'authenticated', 'DELETE', true),
  ('saved_verses',      'authenticated', 'UPDATE', false),
  ('saved_verses',      'anon',          'SELECT', false),
  ('saved_verses',      'anon',          'INSERT', false),
  -- Stories: everyone reads (released only, by the rule); nobody writes.
  ('stories',         'anon',          'SELECT', true),
  ('stories',         'authenticated', 'SELECT', true),
  ('stories',         'anon',          'INSERT', false),
  ('stories',         'authenticated', 'INSERT', false),
  ('stories',         'anon',          'UPDATE', false),
  ('stories',         'authenticated', 'UPDATE', false),
  ('stories',         'anon',          'DELETE', false),
  ('stories',         'authenticated', 'DELETE', false),
  -- Reaction counts: everyone reads; only the trigger writes.
  ('story_stats',     'anon',          'SELECT', true),
  ('story_stats',     'authenticated', 'SELECT', true),
  ('story_stats',     'anon',          'INSERT', false),
  ('story_stats',     'authenticated', 'INSERT', false),
  ('story_stats',     'authenticated', 'UPDATE', false),
  ('story_stats',     'authenticated', 'DELETE', false),
  -- Reactions: read your own; changed only through set_reaction().
  ('story_reactions', 'authenticated', 'SELECT', true),
  ('story_reactions', 'anon',          'INSERT', false),
  ('story_reactions', 'authenticated', 'INSERT', false),
  ('story_reactions', 'authenticated', 'UPDATE', false),
  ('story_reactions', 'authenticated', 'DELETE', false)
)
select e.table_name, e.role_name, e.privilege, e.allowed,
       has_table_privilege(e.role_name, 'public.' || e.table_name, e.privilege) as actual,
       case when has_table_privilege(e.role_name, 'public.' || e.table_name, e.privilege) = e.allowed
            then 'ok' else 'WRONG' end as result
from expected e
order by (has_table_privilege(e.role_name, 'public.' || e.table_name, e.privilege) = e.allowed), 1, 2, 3;
```

Any **WRONG** row is listed first. A `true` that should be `false` means
someone could write where only the app's functions should; a `false` that
should be `true` means that part of the app fails. Send me the WRONG rows.

Then the same for Row Level Security and the functions:

```sql
-- Row Level Security on every app table: all rls_on = true.
select c.relname as table_name, c.relrowsecurity as rls_on
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('profiles', 'streak_days', 'saved_devotionals', 'saved_verses', 'stories', 'story_stats', 'story_reactions')
order by 1;
```

```sql
-- Functions: who may call them. Every row should say ok.
with expected (function_sig, role_name, allowed) as (values
  ('public.set_first_name(text)',              'authenticated', true),
  ('public.set_first_name(text)',              'anon',          false),
  ('public.delete_my_account()',               'authenticated', true),
  ('public.delete_my_account()',               'anon',          false),
  ('public.next_story()',                      'anon',          true),
  ('public.next_story()',                      'authenticated', true),
  ('public.story_art_readable(text)',          'anon',          true),
  ('public.story_art_readable(text)',          'authenticated', true),
  ('public.set_reaction(uuid,text,boolean)',   'authenticated', true),
  ('public.set_reaction(uuid,text,boolean)',   'anon',          false)
)
select function_sig, role_name, allowed,
       has_function_privilege(role_name, function_sig, 'execute') as actual,
       case when has_function_privilege(role_name, function_sig, 'execute') = allowed
            then 'ok' else 'WRONG' end as result
from expected
order by (has_function_privilege(role_name, function_sig, 'execute') = allowed), 1, 2;
```

Five rows with `rls_on` = `true`, and every function row **ok**.

