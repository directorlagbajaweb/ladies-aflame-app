# Release checklist

Everything that must be done or removed before a store build. Tick each item
off when it is done, and delete this file's finished sections only after the
first store release.

## Branding (Step 17b, not done yet)

- [ ] **Logo, app icon, splash and in-app logo are not done yet.** Waiting for
      the logo at `assets/brand/logo-source.png`.
  - `app.json` still points at the Expo default icons:
    `assets/images/icon.png`, `assets/images/android-icon-*.png`,
    `assets/images/favicon.png`, `assets/images/splash-icon.png`, and
    `ios.icon` → `assets/expo.icon`.
  - `app.json` → `android.adaptiveIcon.backgroundColor` is `#E6F4FE` (light blue).
  - `app.json` → `expo-splash-screen` plugin: `backgroundColor` is `#208AEF`
    (bright blue), so the splash flashes blue before the dark app.
  - Home header (`src/app/(tabs)/index.tsx`, `Header`) and the onboarding
    screens (`src/app/onboarding.tsx`) still draw the pink square with the flame.

## Remove development-only code (TEMP DEV)

These only run when `__DEV__` is true, so a release build never shows them, but
they should still go before release.

- [ ] **About screen dev row** "reset onboarding":
      `src/app/about.tsx` (`{__DEV__ && <DevResetOnboarding />}` and the
      `DevResetOnboarding` component below it).
- [ ] **`resetOnboarding`** that the row calls:
      `src/app/_layout.tsx` (the `resetOnboarding` callback, marked TEMP DEV) and
      `src/context/OnboardingContext.tsx` (the `resetOnboarding` field).
- [ ] **`?reset=onboarding` launch option**: `src/app/_layout.tsx`,
      `readOnboarded()` (the `if (__DEV__)` block that reads the launch URL).

## Remove or replace temporary content (TEMP)

- [ ] **Reminders note** "Reminders will start working in a later update.":
      `src/app/reminders.tsx`. Remove it once reminders are really scheduled. If
      reminders still don't fire at release, keep the note or hide the Reminders
      screen.
- [ ] **Home card photo**: `assets/images/home-card.jpg`, used by `CARD_PHOTO`
      in `src/app/(tabs)/index.tsx`. Its source and licence are **unverified**:
      it came from the Figma Make prototype
      (`design-reference/src/assets/devotional-prayer.jpg`). Find the original
      and confirm its licence allows use in a published app, or replace it with
      a photo the ministry owns or has licensed. Then remove the TEMP comment
      above `CARD_PHOTO` and the note in `README.md`.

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
      phone; nothing is collected or sent), host it, and add a link on the About
      screen (`src/app/about.tsx`, next to the "Your journal is saved only on
      this phone." line).
- [ ] **App Store privacy labels and Play Data safety form.** Fill them in to
      match the policy ("no data collected", if that is still true at release).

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
- [ ] **Icons and splash colours**: see Branding above.

## Before every store build

- [ ] All tests pass, `npx tsc --noEmit` is clean, `npx expo-doctor` passes.
- [ ] Search the code for `TEMP` and check that nothing above is left.
