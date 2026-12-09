# Bible stories

Each story is a folder here, named after its slug, holding `story.toml` and its
source images:

```
content/stories/
└── ruth-and-naomi/
    ├── story.toml
    ├── cover.png        # any name; story.toml says which file is which
    └── road.png
```

`drafts/` holds the drafts being proofread (not stories; the script skips it).

`python3 scripts/build-stories.py` checks every story and, only if all of them
pass, writes the SQL for Supabase (`supabase/stories/`) and the finished
pictures (`build/story-art/`). How to load them into Supabase is in
`supabase/SETUP.md`, section 7. `--check` checks without writing anything.

## Workflow

1. **Draft** (an AI draft is fine): create the folder and `story.toml` with
   `status = "draft"` in `[approval]`, and add the images.
2. **Approve**: one person from the ministry reads the story and looks at the
   pictures, then sets `status = "approved"`, `approved_by` (their name) and
   `approved_on` (the date). That record stays here in the repo.
3. **Build**: `python3 scripts/build-stories.py`.
4. **Load**: upload `build/story-art/<slug>/` to the `story-art` bucket, then
   run `supabase/stories/<date>_<slug>.sql` in the SQL editor.

To correct a story that is already loaded, edit `story.toml`, build again and
run its SQL file again: the story is updated and its version raised, so phones
download it again.

## The format

```toml
slug = "ruth-and-naomi"            # the folder's name: lower-case words and hyphens
title = "Ruth and Naomi"           # at most 60 characters
reference_label = "Ruth 1"         # shown on the card, at most 60 characters
release_date = 2027-01-04          # a Monday, Thursday or Saturday (no quotes)
cover_image = "cover.png"          # a JPG, PNG or WebP in this folder, or "shared"
cover_alt = "Two women walking together on a dusty road at sunrise, wheat fields beside them."

[[refs]]                           # 1 to 4; each becomes a "Read <label>" button
book = "RUT"                       # the book code from the app's Bible (GEN, RUT, LUK, …)
chapter = 1
verse = 1                          # optional: leave out verse and end_verse for the
end_verse = 22                     # whole chapter, or end_verse for a single verse
label = "Ruth 1"

[approval]
status = "approved"                # draft | approved: only approved stories are built
drafted_by = "AI draft, edited by the ministry"
approved_by = "Jane Doe"
approved_on = 2026-12-01
notes = "Optional: anything the approver wants recorded."

[[passages]]                       # 6 to 12 passages, one card each
text = """Naomi had lost everything: her husband, both her sons, and the home \
she knew in Moab. …"""
image = "road.png"                 # optional, on at most ONE passage
alt = "An older woman looking down a long road, a small bundle in her arms."

[[passages]]
text = """But Ruth would not let her go. *Whither thou goest, I will go; and \
where thou lodgest, I will lodge.*"""
```

End a line inside `"""…"""` with `\` to continue the same paragraph; line
breaks and extra spaces are removed, so each passage is one paragraph.

### Launch day

Friday 1 January 2027 (`LAUNCH_DATE` in the script) is the one exception to
the Monday/Thursday/Saturday rule. Stories on that date also need
`launch_order`, 1 to 6: the order they are shown in, 1 at the top. The list
shows the newest first, so they release a minute apart (`LAUNCH_GAP`) in
reverse: 6 at 05:00 Lagos, 5 at 05:01, … 1 at 05:05.

### The shared cover

`cover_image = "shared"` uses the Stories tab's watercolour storybook
(`assets/images/redesign/source/stories-hero.jpg`) as the cover. The script
makes its paper pure white, centres the whole book on a white 4:3 card with
8% clear at every edge, and saves it as that story's `cover.jpg`. To give a
story its own picture later, put the file in its folder and change
`cover_image` to its name and `cover_alt` to a description of that picture.
With the shared cover, `cover_alt` must be exactly "An open storybook in soft
watercolour." (the script refuses anything else); each story keeps its own
scene's description in a comment above it, ready for its own picture.

### Test stories

`test-lost-sheep` and `test-sower` are for trying the app before launch. A test
story has `test = true`, a slug starting with `test-`, and `release_in_days`
instead of `release_date` (−1 means it was released at 05:00 Lagos yesterday,
2 that it releases in two days, counted from when its SQL runs). Test stories
need no approval; the text rules still apply. Remove them from Supabase before
launch (`supabase/SETUP.md`, 7.7).

## What the script refuses

Every problem in every story is listed; nothing is written until all pass.

- **Not approved**: no `[approval]`, a status other than `approved`, no
  `approved_by` (or the placeholder "Name of the approver"), or an
  `approved_on` that's missing or in the future.
- **Fields**: anything missing or empty, an unknown field (usually a typo,
  like `allt`), a slug that doesn't match its folder, text over its length
  limit, or `*` / `<` in a title, label or description.
- **References**: a book code not in the app's Bible, a chapter or verses the
  book doesn't have, or more than 4 references.
- **KJV quotes**: text in `*asterisks*` must be the KJV word for word, found in
  the story's own references. Capitals, punctuation and ’ vs ' don't matter;
  `…` can leave out words in the middle.
- **Markup**: only `*italics*` for KJV quotes. No `**bold**`, `_`, `#`, `` ` ``,
  HTML, an unmatched `*` or an empty `**`.
- **Length**: 6 to 12 passages; 350 to 900 words in all (about 3 to 6
  minutes); at most 60 words in the illustrated passage and 90 in any other,
  so a card fits a small phone at normal text size.
- **Pictures**: no cover (`"shared"` counts as one); the shared cover
  without the shared description; more than one illustrated passage; a missing or
  unreadable file; `alt` missing on the illustrated passage, or `alt` without
  an image; an image smaller than 1200x900 once cropped to 4:3 (pictures are
  never enlarged); or one that can't get under 150 KB.
- **Schedule**: a date that isn't a Monday, Thursday or Saturday; a date
  before launch; two stories on one date; on launch day, a missing or repeated
  `launch_order` or more than six stories.

## Pictures

- **Size**: anything at least 1200x900 once cropped to 4:3 (for example
  1600x1200, or 1536x1024, which loses a little at the sides). The script
  crops the centre to 4:3, shrinks it to 1200x900 and saves a JPG of at most
  150 KB (quality 82, lower only if needed), without metadata. Keep the subject
  inside the middle, with about 8% clear at every edge: the card rounds the
  corners.
- **How many**: one cover, and at most one illustrated passage.
- **Style**: the same as the Stories tab's illustration: a watercolour
  storybook painting on white paper, soft washes and fine pencil lines, in
  peach, soft gold, soft blue, sage and blush. No text in the picture. Gentle
  and reverent: no blood or violence, which keeps the app's 4+ age rating. Use
  the same prompt wording for every picture so they look like one set.
- **Jesus**: reverent, never a close-up of his face (seen from behind, at a
  distance, or with his face turned away), until the ministry decides
  otherwise. This is an open question for the ministry in
  `RELEASE-CHECKLIST.md`.
- **Descriptions**: `cover_alt` and the passage's `alt` are read aloud by
  screen readers: say what the picture shows in one plain sentence.
