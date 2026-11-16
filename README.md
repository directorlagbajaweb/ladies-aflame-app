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

- React Native + Expo (SDK 58)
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
and none of its code is used in the app. One image was copied from it with
approval: `assets/images/home-card.jpg` (the Home card photo). Its source and
licence are unverified; see `RELEASE-CHECKLIST.md`.

## Logo, icons and splash

Every logo, icon and splash image is generated from one file,
`assets/brand/logo-source.png` (the ministry's logo on black). To regenerate
them all, for example after swapping in a larger original:

```bash
python3 scripts/build-brand-assets.py
```

It needs Python 3 with Pillow and numpy (`python3 -m pip install pillow numpy`;
nothing is added to `package.json`). It never changes `logo-source.png`. It
writes these files in `assets/images/`: `logo-mark.png`, `logo-full.png`,
`icon.png` (RGB, no alpha, for iOS), `android-icon-foreground.png`,
`android-icon-monochrome.png` and `favicon.png`. It also writes
`src/constants/brand-assets.ts` (the size of `logo-mark.png`, used for the
in-app logo). It prints the largest Android splash `imageWidth` that Android 12+
won't cut off, and warns if `app.json` is above it. Test the script's logic with
`python3 -B -m unittest discover -s scripts -p 'test_*.py'`.

The splash and app icon only appear in a real build, not in Expo Go.

## Bible text

The app ships the whole King James Version (66 books, 1,189 chapters, 31,102
verses) so it works offline. The text comes from eBible.org (`eng-kjv`, USFX
format, 1769 text, courtesy of the CrossWire Bible Society and eBible.org) and
is public domain outside the UK. See `src/content/bible/NOTICE` for the licence
notes, including the UK note. The ministry is asking Cambridge University Press
about UK permission.

**Files**

```
data/bible-source.json          # settings: source file, SHA-256, names, corrections, notice
data/source/eng-kjv_usfx.zip    # the pinned source (never bundled)
scripts/build-bible.py          # converter, Python 3 standard library only
src/content/bible/
├── index.json                  # generated: book names, verses per chapter, notice
├── books/<CODE>.json           # generated: one file per book
├── loaders.ts                  # generated: one lazy import() per book
├── NOTICE                      # generated: licence notes for the About screen
└── bible.ts                    # BIBLE_INDEX and loadBook()
```

`data/` is blocked from the Metro bundle and excluded from TypeScript and Jest.
Only `index.json` is imported directly; a book's text is loaded by `loadBook()`
the first time it is opened. Never import `books/*.json` anywhere else (a test
enforces this).

**Rebuilding**

```bash
python3 scripts/build-bible.py            # uses data/bible-source.json
```

The build stops if the source checksum does not match the settings. To use
another public-domain translation in the same USFX format (for example the World
English Bible), add its zip under `data/source/`, write a settings file with its
checksum, names and notice, and pass it to the script. The tests in
`src/content/bible/bible.test.ts` hold KJV-specific counts and spot checks, and
need updating for another translation.

**What the converter does to the text**

- Copies verse text from the source; drops Strong's tags, footnotes and markup.
- Words the translators added (printed in italics) are kept as plain text.
- `¶` marks are removed from the text and kept as a list of paragraph starts.
- Psalm titles are kept apart from verse 1. Psalm 119's Hebrew-letter headings
  and the closing notes after Romans–Hebrews are kept as separate fields.
- The Apocrypha is left out.
- One change to the source: in 1 John 2:23 the square brackets around "but" are
  removed and the word kept. It is listed in the settings, the index and NOTICE.

**Search must normalise characters.** The text keeps the source's curly
apostrophe (’), so Bible search must treat ’ and ' as the same character. It
also keeps the source's æ and Æ spellings (Cæsar, Judæa, Æneas), so search
should match them to "ae" and "Ae" too.
