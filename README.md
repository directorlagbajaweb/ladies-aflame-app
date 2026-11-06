# Ladies Aflame

A daily devotional app for iOS and Android, launching on 1 January 2027.

Each day of the year has a scripture, a short devotional, a prayer and a
declaration. Readers can keep a private journal alongside it.

---

## What it does

- **Home**: today's devotional (Day N of 365) with the verse and reading
- **Bible**: browse the King James Version
- **Prayer**: today's prayer
- **Journal**: private reflections, saved encrypted on the phone only
- **Profile**: streak and settings

## What it does not do

- No accounts, no sign-up, no email
- No AI, and no server calls with what you write
- Journal entries never leave the phone and are kept until you delete them

---

## Stack

- React Native + Expo (SDK 57)
- expo-router for navigation
- AsyncStorage + expo-secure-store for local encrypted storage (AES-256-GCM via expo-crypto)

## Getting started

```bash
npm install
npx expo start
```

Run the tests with `npx jest`. Type-check with `npx tsc --noEmit`.

## Project structure

```
src/
├── app/                      # expo-router screens
│   ├── _layout.tsx           # root layout, onboarding guard
│   ├── index.tsx             # Home (placeholder until the tab shell lands)
│   └── onboarding.tsx        # first-launch onboarding
├── constants/theme.ts        # colours
├── context/OnboardingContext.tsx
├── services/storage.ts       # encrypted journal entry storage
├── testing/expoCryptoMock.ts # real AES-GCM for Jest via Node crypto
└── utils/encrypt.ts          # AES-256-GCM encryption
```

`design-reference/` (gitignored) holds a Figma Make web prototype of the design.
It is reference only: it is excluded from TypeScript, Jest and the Metro bundle,
and none of its code or images are used in the app.
