# Release checklist

Everything that must be done or removed before a store build. Tick each item
off when it is done, and delete this file's finished sections only after the
first store release.

## Branding

- [x] **Logo, app icon, splash and in-app logo** (Step 17b). Generated from
      `assets/brand/logo-source.png` by `scripts/build-brand-assets.py`; the
      settings are in `app.json` (`icon`, `android.adaptiveIcon`, the
      `expo-splash-screen` plugin).
- [x] **Berry background (step 26c).** The splash (light and dark), the
      Android adaptive icon background and `icon.png` use `#1C0A16`, the
      app's own background (`BACKGROUND` in `scripts/build-brand-assets.py`).
- [x] **Google Play graphics (step 26c).** The same script writes
      `assets/store/play-icon-512.png` (512x512, no transparency) and
      `assets/store/play-feature-graphic.png` (1024x500: the full logo and
      "Daily devotionals, the KJV Bible and Bible stories" on the berry). Upload
      both in Play Console → Store listing. Phone screenshots (at least 2) are
      still to be taken from the preview build.
- [ ] **Icon and splash only show in a real build, not in Expo Go. Check both on
      a real build before submission.** On iOS check the icon on the home screen
      and in Settings; on Android check the icon in round and squircle launcher
      shapes, the themed (monochrome) icon on Android 13+, and the splash on
      Android 12+ and on an older Android.
- [ ] **Larger original logo.** The source is 1280x573 and the mark in it is
      523px tall, so the 1024px icon enlarges the mark 1.37x and it is slightly
      soft. The source is also cut off at the edges: the olive leaf at the left,
      the last "E" and "..." at the right, and the tagline's descenders at the
      bottom. On the berry background the cut at the olive leaf's left edge
      shows as a straight line in the icon and the feature graphic. Ask the
      ministry for the original artwork (vector, or a PNG at
      least 1760x790 with nothing cut off), put it at
      `assets/brand/logo-source.png`, and run
      `python3 scripts/build-brand-assets.py`.

## Remove development-only code (TEMP DEV)

- [x] **All development-only code was removed in step 26b**: the four About
      rows ("Show onboarding again", "Start over as a new user", "Preview a
      day" and "Component gallery") with `resetOnboarding`, `resetMaybeLater`
      and `startOverForDev`; the `?reset=onboarding` launch option; the day
      preview (`src/dev/dayPreview.ts`, the `previewDay` and `isPreview`
      plumbing in Home, Read, Earlier days, new journal entries and the
      streak, and the " · Preview" badge); and the component gallery
      (`src/dev/Gallery.tsx`, its route `src/app/dev-gallery.tsx` and the
      gallery-only `showPressed` prop). The `__DEV__` uses left in `src/` are
      the error screen's message, `releaseConsole.ts`, and two development
      warnings (Stories and Supabase): none shows in a release build.
- [x] **Streak and preview (step 20e)**: no longer applies; the preview day
      is gone, so streak days always come from the real date.

## Features switched off for the first release (step 26c)

Both settings are in `src/content/features.ts`; setting one to `true` brings
the feature back with nothing else to change.

- [ ] **Prayer audio (`AUDIO_ENABLED = false`)**, shelved until funds allow.
      While off, Home never shows the Listen button, and the Prayer screen
      (with its player) opens Read for the same day instead. When audio
      exists: add each day's `audio` to the devotionals, build the player,
      set `AUDIO_ENABLED` to `true`, and check Prayer with VoiceOver and
      TalkBack (the Prayer item under the device checks below).
- [ ] **Password reset (`PASSWORD_RESET_ENABLED = false`)**: see Accounts,
      "Turn password reset back on".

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
- [x] **Privacy policy, terms and account-deletion page drafted (step 26d).**
      `docs/legal/privacy-policy.md`, `terms.md` and `delete-account.md`,
      written to match the app (first name, email, user ID, streak dates and
      story reactions on Supabase; the journal, reading history and reminders
      stay on the phone).
- [x] **Legal pages filled in (step 26d-fix).** Ladies Aflame Ministry, age
      18, Supabase region West US (North California), effective date
      9 December 2026.
- [ ] **Legal review.** Have someone with legal knowledge review the privacy
      policy and terms (ideally familiar with the Nigeria Data Protection Act
      2023). Update the effective date if the text changes.
- [x] **Legal site published** on Google Sites with
      ladiesaflame.app@gmail.com (`docs/legal/google-sites-steps.md`). Live:
      - Home: https://sites.google.com/view/ladiesaflameapp/home
      - Privacy: https://sites.google.com/view/ladiesaflameapp/privacy
      - Terms: https://sites.google.com/view/ladiesaflameapp/Terms (capital T)
      - Delete account: https://sites.google.com/view/ladiesaflameapp/delete-account
      The app's Sign up links use the Privacy and Terms pages (`LEGAL_LINKS`
      in `src/content/legal.ts`). Use the Privacy and Delete account URLs in
      Play Console (Privacy policy; Data deletion).
- [ ] **Privacy policy link on the About screen.** Add a link to the privacy
      policy on About (`src/app/about.tsx`, next to the "Your journal is saved
      only on this phone." line).
- [x] **Minimum age: 18 (step 26d-fix).** The policy and terms say accounts
      are for people aged 18 and over, Sign up's consent line says "By
      creating an account you confirm you're 18 or older and agree to our
      Terms and Privacy Policy.", and the Play target audience is 18 and over
      (`docs/legal/store-privacy-answers.md`).
- [ ] **Play Data safety form.** Fill it in from
      `docs/legal/store-privacy-answers.md`, with the privacy policy and
      delete-account URLs. Update it, the policy and the delete-account page
      before releasing audio, comments, social sign-in or any analytics.
- [ ] **App Store privacy labels** (needs Apple): the same facts as the Data
      safety form (name, email, user ID, app interactions; linked to the
      person; app functionality; no tracking).
- [ ] **Answer deletion emails within 30 days.** The delete-account page
      promises it. Until the ministry has a tool, delete the account in
      Supabase → Authentication → Users (its profile, streak days and
      reactions go with it), after checking the email came from the
      account's own address.

## Accounts (Step 23)

Setup steps are in `supabase/SETUP.md`.

- [ ] `supabase/migrations/0010_saved_devotionals.sql`, then
      `0011_saved_verses.sql`, have been run, and the permission check (SETUP.md, section 8) says ok on every row. Until then
      saved devotionals and verses stay on the phone and don't sync.
- [ ] The Google Sites privacy and delete-account pages, and Play's Data
      safety form, match `docs/legal/` (saved devotionals and Bible
      verses added 29 December 2026).

### Needs the domain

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
- [ ] **Turn password reset back on once custom SMTP works.** Until then
      (step 26c) Log in shows "Forgot your password? Email
      ladiesaflame.app@gmail.com and we'll help you." (it opens the mail app),
      and the Forgot password and reset code screens go back to Log in. Set
      `PASSWORD_RESET_ENABLED` in `src/content/features.ts` to `true`, then
      run the forgot-password test above. Until then Supabase can't email a
      reset to anyone outside the project team either, so the ministry needs
      a way to answer those emails by hand.
- [ ] **Move the privacy policy, terms and account-deletion page to the
      ministry domain.** They are on Google Sites for now (step 26d). Once
      the domain exists, publish them there, change `LEGAL_LINKS` in
      `src/content/legal.ts`, the links inside the pages themselves, and the
      URLs in Play Console (Privacy policy, Data deletion).

### Other account items

- [ ] **Move Supabase to Pro.** Free projects pause after a week without use.
      After moving, turn on "Prevent use of leaked passwords" (Authentication →
      Sign In / Providers → Email).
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
      `EXPO_PUBLIC_SUPABASE_ANON_KEY` as EAS environment variables in both the
      `preview` and `production` environments (the ones `eas.json` uses),
      with visibility "plaintext" or "sensitive" (not "secret": EXPO_PUBLIC_
      values are built into the app). They are the only two the app reads
      (`src/services/supabase.ts`). Never the service_role or secret key.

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
- [ ] **Prayer screen with VoiceOver and TalkBack** (once audio is on: the
      screen opens Read while `AUDIO_ENABLED` is false).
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

- [x] **EAS project linked**: `@ladiesaflame/ladies-aflame` (`eas init`
      added `owner` and `extra.eas.projectId` to `app.json`). EAS is run with
      `npx eas-cli@latest`, not a global `eas`.
- [x] **Build configuration: `eas.json` added.** `preview`: an Android APK
      to install directly (`distribution: internal`, EAS environment
      `preview`). `production`: an Android app bundle (.aab) for Google Play
      (EAS environment `production`, `autoIncrement`).
- [x] **Build numbers.** `cli.appVersionSource` is `remote`: EAS keeps the
      Android `versionCode` (and later the iOS build number) and raises it
      on every production build, so `app.json` has none. Raise `version`
      (now `1.0.0`) by hand for every public release.
- [ ] **iOS encryption export question.** The journal uses AES-256-GCM
      (`src/utils/encrypt.ts`, via expo-crypto) to protect data on the phone.
      Confirm this falls under the exemption, then set
      `ios.infoPlist.ITSAppUsesNonExemptEncryption` to `false` so App Store
      Connect stops asking on every upload.
- [x] **iPad.** `ios.supportsTablet` is set to `false` (iPhone only), in step 26c.
- [x] **Unused permissions removed (step 26c).** iOS: no Face ID prompt
      (`expo-secure-store` with `faceIDPermission: false`; the app never uses
      biometrics). Android: `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`
      and `SYSTEM_ALERT_WINDOW` are blocked, as is the push permission
      `com.google.android.c2dm.permission.RECEIVE`. Kept: internet, network
      state, notifications, start after reboot (reminders) and vibration
      (haptics). Check the installed app's permission list on the preview
      build.
- [ ] **Identifiers.** `ios.bundleIdentifier` and `android.package` are
      `org.ladiesaflame.app`. Confirm the ministry owns `ladiesaflame.org` (or
      change these before the first upload; they cannot change after).
- [x] **Icons and splash colours**: see Branding above (berry `#1C0A16`).

## Design to do

- [ ] **Onboarding and sign-up as one flow.** Redesign the onboarding screens
      as a single flow with sign-up: the slides, then sign up or log in, then
      Home. Specs to be agreed.
- [ ] **Sign-up pages.** Design sign up, log in, forgot password, check your
      email, and delete account. Specs to be agreed.

## Before every store build

- [ ] All tests pass, `npx tsc --noEmit` is clean, `npx expo-doctor` passes.
- [ ] Search the code for `TEMP` and check that nothing above is left.
- [ ] **Android build memory fix is still in place.** The EAS production
      `.aab` build (`gradlew :app:bundleRelease`) kept failing with "Gradle
      build daemon disappeared unexpectedly" (the OS killing it for memory on
      the free EAS machine), right after the app module's Kotlin compile. The
      preview APK with Expo's default settings succeeded once. The local plugin
      `plugins/withGradleMemory.js` (listed in `app.json` `plugins`) sets these
      in `gradle.properties` at prebuild:
      `org.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError`,
      `org.gradle.parallel=false`, `org.gradle.workers.max=2`,
      `reactNativeArchitectures=armeabi-v7a,arm64-v8a`,
      `kotlin.daemon.jvmargs=-Xmx1024m`. It also removes
      `kotlin.compiler.execution.strategy`, so Kotlin runs in its own daemon
      again, capped at 1 GB. By default the Kotlin daemon gets the same 2 GB
      heap as Gradle, so this uses less memory than the preview build that
      succeeded. It also turns off release lint (lintVital, memory-heavy, runs
      during `bundleRelease`) by adding
      `lint { checkReleaseBuilds false; abortOnError false }` inside
      `android { }` in `app/build.gradle`. That block is tagged, so it is
      added only once. As a result, lint errors no longer fail a release
      build. R8 minify (`android.enableMinifyInReleaseBuilds=true`, Expo's
      default) stays on. There is no `android/` folder in git, so never edit
      `android/` by hand; change the plugin.
      **45-minute limit:** the free EAS plan cancels any build that runs over
      45 minutes. An earlier attempt was canceled while compiling native C++
      (Skia, Reanimated, Worklets) for 4 ABIs. So the plugin builds only
      `armeabi-v7a` and `arm64-v8a`. `x86`/`x86_64` are only for emulators.
      Real phones and Google Play need just the two ARM ABIs, and dropping the
      other two cuts that C++ compile time roughly in half. As a result, a
      release build won't install on an x86 emulator; test it on a real phone
      or an ARM emulator.
      **The actual cause (found 2026-12-12 from the EAS logs of builds 3-8):**
      every kill came while react-native-skia's C++ was compiling
      (`:shopify_react-native-skia:buildCMakeRelWithDebInfo`), with R8 running
      in the Gradle daemon at the same time. Ninja ran 6 Skia compiles at once
      (4 vCPUs + 2), at roughly 1-1.5 GB each. On EAS, `GRADLE_OPTS` sets
      `-Dorg.gradle.jvmargs` (4 GB heap, 1 GB metaspace) and
      `-Dorg.gradle.parallel=true`, and these win over `gradle.properties`,
      so the 2 GB heap and `parallel=false` above apply only to local builds.
      The plugin now also adds a tagged block at the end of
      `android/build.gradle` that gives the Skia module a CMake/Ninja job
      pool of 1 (`-DCMAKE_JOB_POOLS=rnskia=1`,
      `-DCMAKE_JOB_POOL_COMPILE=rnskia`, `-DCMAKE_JOB_POOL_LINK=rnskia`), so
      Skia compiles one file at a time per ABI. Reanimated and Worklets
      keep full speed.
      If this fails, upgrade to Expo Starter and set resourceClass large in
      eas.json.
