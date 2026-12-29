# Google Play: Data safety answers

For Play Console → **Policy and programmes → App content → Data safety**.
These answers match the app as of 29 December 2026 (with saved devotionals and Bible verses): accounts are
optional; audio and comments don't exist yet. Google words and orders the
questions slightly differently from time to time; match by meaning. Where an
answer is a judgement call, it says so.

The privacy policy URL to give Play: https://sites.google.com/view/ladiesaflameapp/privacy

---

## 1. Data collection and security

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (all requests to Supabase use HTTPS) |
| Which of the following methods of account creation does your app support? | **Username and password** (email address and password). No other method. |
| Do you provide a way for users to request that their data is deleted? | **Yes**. Delete account URL: https://sites.google.com/view/ladiesaflameapp/delete-account |

"Collected" means sent off the phone to us or our service provider (Supabase).
Data that stays on the phone (the journal, reminders, reading place) is **not**
collected and is not declared.

## 2. Data types

Declare only these. For each: **Collected: yes. Shared: no.** (Supabase is our
service provider, which Google doesn't count as sharing.) **Processed
ephemerally: no.** **Required or optional: optional** (the whole app works
without an account; these are only collected for people who create one).

| Category → type | What it is in the app | Purposes |
| --- | --- | --- |
| Personal info → **Name** | First name given at sign-up | App functionality; Account management |
| Personal info → **Email address** | Login email | App functionality; Account management |
| Personal info → **User IDs** | Supabase account ID | App functionality; Account management |
| App activity → **App interactions** | The dates someone read or prayed (streak), the devotionals and Bible verses they saved, and their Bible-story reactions | App functionality |

For every type, leave unticked: Analytics, Developer communications,
Advertising or marketing, Fraud prevention/security/compliance,
Personalisation.

**Do not declare:** location, financial info, health, messages, photos and
videos, audio, files, calendar, contacts, web browsing, in-app search history,
installed apps, other user-generated content, crash logs, diagnostics, other
app performance data, device or other IDs. The app collects none of these:

- the journal is encrypted and stays on the phone;
- search, reading history and reminders stay on the phone;
- there is no crash reporting, analytics or advertising tool in the app;
- reminders are local notifications (no push token is sent anywhere).

**Judgement call: server logs.** Supabase's servers log each request (time,
IP address, basic client details) for operating and securing the service,
for guests too, and delete them after a short time. Play's form has no "IP
address" type; Google's guidance generally treats an IP address as
"Approximate location" only when it is used to work out where someone is,
which the app never does. The recommendation is not to declare a type for
these logs, and to keep them described in the privacy policy (they are, under
"Server records"). If a reviewer asks, that is the explanation.

## 3. Other App content forms (same page)

| Form | Answer |
| --- | --- |
| Privacy policy | https://sites.google.com/view/ladiesaflameapp/privacy |
| Ads | **No**, the app contains no ads |
| App access | **Some functionality is restricted**: give a demo account (email and password) for Log in. Everything else works without an account. |
| Target audience and content | **18 and over** only (no younger age groups, so the Families policy doesn't apply). The privacy policy and terms say accounts are for people aged 18 and over, and Sign up asks people to confirm it. |
| Content rating | Fill in the IARC questionnaire: reference app, no violence, no sexual content, no profanity, no gambling, no user-to-user communication (reactions are anonymous counts), no sharing of location, no purchases |
| News app | No |
| Health apps | No |
| Financial features | None |
| Government app | No |
| Data deletion | The URL above; deleting in the app is immediate, by email within 30 days |

## 4. When features are added

Update the Data safety form, the privacy policy and the delete-account page
**before** releasing the version that adds them.

**Prayer audio** (`AUDIO_ENABLED` in `src/content/features.ts`). Streaming
audio from Supabase adds no new data type by itself. Only if the app starts
recording listening (for example counting a prayer as listened to for the
streak, or play statistics) does that become App activity → App interactions
(already declared; add it to the description in the policy). If audio is
downloaded for offline use, nothing changes.

**Comments on stories** (planned: `comment_count` in `story_stats`). This is a
bigger change:

- declare App activity → **Other user-generated content** (the comment text),
  collected, optional, for App functionality; if a comment shows the writer's
  first name to others, say so in the policy;
- Play's User Generated Content policy then requires terms that forbid
  objectionable content, a way for people to **report** comments and **block**
  other users, and moderation (removing reported comments promptly);
- the content rating questionnaire changes: **users can interact**
  (user-to-user communication);
- account deletion must also delete (or anonymise) the person's comments, and
  the delete-account page must say which.

**Continue with Google or Apple.** Add the method under "account creation",
and name Google or Apple as a source of the name and email in the policy.

**Crash reporting or analytics** (none today). Adding any such tool means
declaring Crash logs / Diagnostics / App interactions for Analytics, naming
the provider in the policy, and checking whether it counts as sharing.
