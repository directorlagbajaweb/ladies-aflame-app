# Release checklist

Everything that must be done or removed before a store build. Tick each item
off when it is done, and delete this file's finished sections only after the
first store release.

## Branding

- [x] **Logo, app icon, splash and in-app logo** (Step 17b). Generated from
      `assets/brand/logo-source.png` by `scripts/build-brand-assets.py`; the
      settings are in `app.json` (`icon`, `android.adaptiveIcon`, the
      `expo-splash-screen` plugin).
- [ ] **Icon and splash only show in a real build, not in Expo Go. Check both on
      a real build before submission.** On iOS check the icon on the home screen
      and in Settings; on Android check the icon in round and squircle launcher
      shapes, the themed (monochrome) icon on Android 13+, and the splash on
      Android 12+ and on an older Android.
- [ ] **Larger original logo.** The source is 1280x573 and the mark in it is
      523px tall, so the 1024px icon enlarges the mark 1.37x and it is slightly
      soft. The source is also cut off at the edges: the olive leaf at the left,
      the last "E" and "..." at the right, and the tagline's descenders at the
      bottom. Ask the ministry for the original artwork (vector, or a PNG at
      least 1760x790 with nothing cut off), put it at
      `assets/brand/logo-source.png`, and run
      `python3 scripts/build-brand-assets.py`.

## Remove development-only code (TEMP DEV)

These only run when `__DEV__` is true, so a release build never shows them, but
they should still go before release.

- [ ] **About screen dev row** "reset onboarding":
      `src/app/about.tsx` (`{__DEV__ && <DevResetOnboarding />}` and the
      `DevResetOnboarding` component below it).
- [ ] **`resetOnboarding`** that the row calls:
      `src/app/_layout.tsx` (the `resetOnboarding` callback, marked TEMP DEV) and
      `src/context/OnboardingContext.tsx` (the `resetOnboarding` field).
- [ ] **About screen dev row** "Start over as a new user (development
      only)": `src/app/about.tsx` (`{__DEV__ && <DevStartOver />}` and the
      `DevStartOver` component), and the `startOverForDev` field and callback
      it calls in `src/context/AuthContext.tsx` (marked TEMP DEV).
- [ ] **`resetMaybeLater`** that the resets call to forget "Maybe later":
      `src/context/AuthContext.tsx` (the `resetMaybeLater` field and callback,
      and the `guestReset` ref, all marked TEMP DEV).
- [ ] **`?reset=onboarding` launch option**: `src/app/_layout.tsx`,
      `readOnboarded()` (the `if (__DEV__)` block that reads the launch URL,
      and its `resetMaybeLater` parameter).
- [ ] **About screen dev row** "Preview a day (development only)" and its
      sheet: `src/app/about.tsx` (`{__DEV__ && <DevPreviewDay />}`, the
      `DevPreviewDay` and `DevPreviewSheet` components and their styles under
      "TEMP DEV preview sheet"). Also `src/dev/dayPreview.ts`, its use in
      `src/hooks/useToday.ts` (`previewDay`, `isPreview`), the " · Preview"
      note in the Home badge (`src/app/(tabs)/index.tsx`), and in
      `src/services/streakSync.ts` (step 23f) the `getPreviewDay` import and
      the `previewDay` dependency that holds uploads back (keep the rest of
      the sync), plus `getPreviewDay()` in `src/hooks/useCountToday.ts`.
- [ ] **Component gallery (step 22c)**: `src/dev/Gallery.tsx`, its route
      `src/app/dev-gallery.tsx`, the `dev-gallery` screen in
      `src/app/_layout.tsx`, and the About row "Component gallery (development
      only)" (`{__DEV__ && <DevGallery />}` and the `DevGallery` component in
      `src/app/about.tsx`). Also the gallery-only `showPressed` prop on the
      building blocks in `src/components/`.
- [x] **Streak and preview (step 20e)**: the shared streak helper planned for
      step 20e must not write while a preview day is active
      (`getPreviewDay() !== null`). The preview only changes which devotional
      is shown; streak days must always come from the real date. Step 23f:
      the streak sync also uploads nothing while a preview day is active.

## Remove or replace temporary content (TEMP)

- [x] **Home card photo**: `assets/images/home-card.jpg` (source and licence
      unverified) was removed in step 22d with the old Home card, along with
      `CARD_PHOTO` and the note in `README.md`. Home's images now come from
      `src/content/imageSlots.ts`.

## Permissions and legal

- [ ] **Cambridge University Press, KJV in the UK.** The KJV is public domain
      except in the UK, where the Crown's letters patent apply. The ministry is
      asking Cambridge University Press for permission. Record the answer, and
      update `src/content/bible/NOTICE` (generated from
      `data/bible-source.json` by `scripts/build-bible.py`) and the About screen
      text if they set wording. Without permission, consider leaving the UK out
      of the store availability.
- [ ] **Privacy policy link.** Both stores need a public privacy policy URL (App
      Store Connect → App Privacy; Play Console → App content → Privacy policy).
      There is none yet. Write it (the journal is encrypted and stays on the
      phone; with accounts, the first name, email and streak dates are now
      collected: see Accounts below), host it, and add a link on the About
      screen (`src/app/about.tsx`, next to the "Your journal is saved only on
      this phone." line).
- [ ] **App Store privacy labels and Play Data safety form.** Fill them in to
      match the policy. With accounts it is no longer "no data collected": see
      the Step 23a plan (name, email, user ID, streak dates; linked to the
      person; app functionality; no tracking).

## Accounts (Step 23)

Setup steps are in `supabase/SETUP.md`.

- [ ] **Custom SMTP with the ministry domain (Resend).** Until then Supabase's
      built-in email only reaches the project team, so nobody else can sign
      up. Follow `supabase/SETUP.md` section 6 (domain, DNS, API key, SMTP,
      email rate limit, 30-second resend gap), then test with an address
      outside the team. Move to a paid Resend plan if more than about 100
      code emails a day are expected.
- [ ] **Turn Confirm email back on once custom SMTP works.** It is off for
      now (Authentication → Sign In / Providers → **Confirm email**), because
      Supabase's built-in email can't be customised, so signing up opens the
      app with no code. Once custom SMTP sends the code email, turn it on and
      test that sign-up shows the 6-digit code screen. If Supabase lets the
      minimum gap between emails go down to 30 seconds, also set
      `RESEND_GAP_SECONDS` in `src/content/account/resendTimer.ts` to 30
      (it is 60 for now).
- [ ] **Test forgot password with codes once custom SMTP works.** Supabase's
      default emails send links, not codes, so until the "Reset password"
      template from `supabase/email-templates/reset-password.html` is pasted
      (it sends `{{ .Token }}`), the reset code can't be tried. Then test: Log
      in → Forgot password → the code → a new password → Home says "Password
      changed", and a second phone that was signed in is signed out and its
      Log in says "You've been signed out. Please log in again."
- [ ] **Move Supabase to Pro.** Free projects pause after a week without use.
      After moving, turn on "Prevent use of leaked passwords" (Authentication →
      Sign In / Providers → Email).
- [ ] **Privacy policy and account-deletion web page on the ministry domain.**
      Both stores need the privacy policy URL; Google Play also needs a web
      page where people can ask for their account to be deleted without the
      app. Replace the placeholder Terms and Privacy Policy links in the app
      with the real ones.
- [ ] **Future: Continue with Apple and Continue with Google.** The account
      card keeps space under its main button for an "or" divider and the two
      buttons (`socialSlot` in `src/app/sign-up.tsx` and `src/app/log-in.tsx`,
      `ACCOUNT.socialSlot` in the theme). Apple requires Sign in with Apple
      once any other social sign-in is offered.
- [ ] **App Review demo account.** Create a confirmed account for Apple's and
      Google's reviewers and put its email and password in the review notes
      (App Store Connect → App Review Information; Play Console → App access).
- [ ] **Supabase values for store builds.** `.env` is git-ignored, so EAS
      doesn't upload it: add `EXPO_PUBLIC_SUPABASE_URL` and
      `EXPO_PUBLIC_SUPABASE_ANON_KEY` as EAS environment variables. Never the
      service_role or secret key.

## Bible stories (Step 25)

Setup steps are in `supabase/SETUP.md`, section 7; the story format in
`content/stories/README.md`.

- [ ] **Question for the ministry: how is Jesus shown in the illustrations?**
      Until they decide, pictures show him reverently and never as a close-up
      of his face (from behind, at a distance, or with his face turned away).
      Record the answer in `content/stories/README.md` (Pictures) and check
      every approved story's pictures against it.
- [ ] **Delete the two test stories (test-lost-sheep, test-sower) from
      Supabase and their pictures from story-art before launch.** In the SQL
      editor: `delete from public.stories where slug like 'test-%';`, then
      delete the `test-lost-sheep` and `test-sower` folders in Storage →
      `story-art` (`supabase/SETUP.md`, 7.7). Optionally also delete their
      folders in `content/stories/` and their files in `supabase/stories/`.
- [ ] **Approve the 21 launch stories, then build and load them.** Drafts are
      in `content/stories/<slug>/story.toml` (from
      `content/stories/drafts/Bible stories January 2027.md`). In each, set
      `status = "approved"`, `approved_by` and `approved_on` in `[approval]`;
      then `python3 scripts/build-stories.py`, upload each
      `build/story-art/<slug>/` folder to `story-art`, and run each
      `supabase/stories/<date>_<slug>.sql` in the SQL editor.

## Privacy and layout checks on a real device (Step 18)

- [ ] **Error details in release builds.** The error screen never shows the
      message in a release build, and `src/utils/releaseConsole.ts` turns every
      `console` method into a no-op there (checked in a release web build).
      React Native also passes a caught screen error to its native error
      handler, which may write the message to the device log. Before release,
      decide whether to also stop that (React Native's internal
      `RN$registerExceptionListener` hook), and check the device log
      (Console.app / `adb logcat`) on a release build after forcing an error.
- [ ] **Tab bar on Android with three-button navigation.** Tab screens now pad
      their content by the bar's own position (`src/components/tabBarLayout.ts`),
      so the last item should clear the bar. Not yet checked on a device: scroll
      to the end of Bible, Journal, Stories and Profile (and check that the
      round + button on Journal never covers the last entry), and check Home's
      cards, on an Android phone with three-button navigation.

- [ ] **Largest text size on a real phone (Step 19).** Checked only in a web
      build with simulated text scaling (3.12x and 2x). On an iPhone (Settings →
      Accessibility → Display & Text Size → Larger Text, largest) and an Android
      phone (font size and display size at maximum): open every screen, scroll
      Home to the end, and check that nothing is cut off or overlapping.
- [ ] **Journal restore on a real phone.** Back up a phone that has journal
      entries, restore it (or restore to another phone), open the Journal, and
      check that the card for entries that couldn't be opened appears and the
      app does not crash. Then save a new entry and check it is listed.
- [ ] **Read screen with VoiceOver and TalkBack.**
- [ ] **Prayer screen with VoiceOver and TalkBack.**
- [ ] **Bible passage highlight on a real phone.**
- [ ] **Redesigned screens on a real phone (Step 22g).** Bible, a chapter,
      Search, Journal (empty, with entries, and the write screen), Profile,
      About, Reminders and its time picker were checked only in a web build
      with simulated text scaling. Check them on an iPhone and an Android
      phone, at the default and the largest text size, and with VoiceOver and
      TalkBack.

## Packages

- [x] **`@expo-google-fonts/inter`** was removed in step 22g (the app uses
      Poppins only).
- [ ] **`expo-glass-effect`** stays in `package.json` although the app no longer
      uses it: `expo-router` 58.0.34 lists it as a dependency. Check again after
      each Expo SDK upgrade, and remove it once expo-router no longer needs it.

## Store settings (`app.json`)

- [ ] **Build numbers.** Add `ios.buildNumber` (for example `"1"`) and
      `android.versionCode` (for example `1`). Increase them for every upload,
      and `version` (now `1.0.0`) for every public release. If EAS Build is used
      with `autoIncrement`, set `cli.appVersionSource` in `eas.json` instead.
- [ ] **Build configuration.** There is no `eas.json` yet; add one with a
      `production` profile (or document how release builds are made).
- [ ] **iOS encryption export question.** The journal uses AES-256-GCM
      (`src/utils/encrypt.ts`, via expo-crypto) to protect data on the phone.
      Confirm this falls under the exemption, then set
      `ios.infoPlist.ITSAppUsesNonExemptEncryption` to `false` so App Store
      Connect stops asking on every upload.
- [ ] **iPad.** `ios.supportsTablet` is not set (so iPhone only). Decide, and
      set it explicitly.
- [ ] **Identifiers.** `ios.bundleIdentifier` and `android.package` are
      `org.ladiesaflame.app`. Confirm the ministry owns `ladiesaflame.org` (or
      change these before the first upload; they cannot change after).
- [x] **Icons and splash colours**: see Branding above.

## Design to do

- [ ] **Onboarding and sign-up as one flow.** Redesign the onboarding screens
      as a single flow with sign-up: the slides, then sign up or log in, then
      Home. Specs to be agreed.
- [ ] **Sign-up pages.** Design sign up, log in, forgot password, check your
      email, and delete account. Specs to be agreed.

## Before every store build

- [ ] All tests pass, `npx tsc --noEmit` is clean, `npx expo-doctor` passes.
- [ ] Search the code for `TEMP` and check that nothing above is left.
