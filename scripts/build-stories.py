#!/usr/bin/env python3
"""Builds the Bible stories for Supabase from content/stories/.

    python3 scripts/build-stories.py            # check every story, then write
    python3 scripts/build-stories.py --check    # check only, write nothing

Each story is a folder content/stories/<slug>/ holding story.toml and its
source images (the format is in content/stories/README.md). For every story
the script writes:

- supabase/stories/<release date>_<slug>.sql (test stories: <slug>.sql): paste
  it into the Supabase SQL editor. Running it again updates the story and
  raises its version, so phones download it again.
- build/story-art/<slug>/cover.jpg (and p<N>.jpg for the one illustrated
  passage): 1200x900 JPGs of at most 150 KB, to upload to the private
  story-art bucket. build/ is git-ignored. A story with cover_image = "shared"
  gets the shared storybook cover (SHARED_COVER_SOURCE), framed on white.

Folders in SKIP_FOLDERS (drafts/) aren't stories and are left alone.

It refuses drafts, stories without an approver, references that aren't in the
app's Bible, KJV quotes that aren't word for word, dates off the schedule, and
anything outside the length and image rules below. If any story is refused,
nothing is written. Needs Python 3.11+ (tomllib) and Pillow. No network, no
keys: the SQL editor runs the SQL as the project owner.
"""

from __future__ import annotations

import argparse
import functools
import io
import json
import math
import re
import shutil
import sys
import tomllib
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORIES_DIR = ROOT / "content" / "stories"
SQL_DIR = ROOT / "supabase" / "stories"
ART_DIR = ROOT / "build" / "story-art"
BIBLE_DIR = ROOT / "src" / "content" / "bible"
STORY_FILE = "story.toml"
# Folders in content/stories/ that aren't stories: the drafts being proofread.
SKIP_FOLDERS = {"drafts"}

# --- Schedule -----------------------------------------------------------------
# Stories unlock at 05:00 in Lagos, which is 04:00 UTC all year (no daylight
# saving). New stories come on Mondays, Thursdays and Saturdays.
LAGOS = timezone(timedelta(hours=1), "Africa/Lagos")
RELEASE_TIME_LAGOS = time(5, 0)
# Launch day, Friday 1 January 2027, is the one exception to the weekday rule:
# up to LAUNCH_MAX stories go live together, each with a launch_order. The list
# shows the newest first, so launch_order 1 (shown at the top) releases last:
# story N releases at 05:00 + (LAUNCH_MAX - N) x LAUNCH_GAP, so with six
# stories, 6 at 05:00 and 1 at 05:05 Lagos.
LAUNCH_DATE = date(2027, 1, 1)
LAUNCH_MAX = 6
LAUNCH_GAP = timedelta(minutes=1)
RELEASE_WEEKDAYS = {0: "Monday", 3: "Thursday", 5: "Saturday"}
# Test stories are dated relative to the day the SQL runs, so "released" and
# "in 2 days" stay true whenever they are loaded.
TEST_PREFIX = "test-"
TEST_DAYS = (-30, 30)

# --- Text ---------------------------------------------------------------------
# A card must fit a 375x667 screen at normal text size (larger text scrolls
# inside the card).
PASSAGES = (6, 12)
WORDS_TOTAL = (350, 900)
WORDS_WITH_IMAGE = 60
WORDS_WITHOUT_IMAGE = 90
TITLE_MAX = 60
LABEL_MAX = 60
ALT_MAX = 200
REFS = (1, 4)
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
SLUG_MAX = 60
PLACEHOLDER_APPROVER = "name of the approver"

# --- Illustrations --------------------------------------------------------------
# One cover, and at most one illustrated passage.
MAX_ILLUSTRATED = 1
ART_SIZE = (1200, 900)
ART_MAX_BYTES = 150 * 1024
QUALITY_START = 82
QUALITY_MIN = 60
QUALITY_STEP = 4
IMAGE_TYPES = (".jpg", ".jpeg", ".png", ".webp")
# cover_image = "shared": the watercolour storybook from the Stories tab, the
# same for every story that uses it. Its paper is made pure white and the book
# is centred on a white 4:3 canvas with COVER_MARGIN clear at every edge (never
# enlarged: if the book is small, the canvas gets more white instead).
SHARED_COVER = "shared"
# A story with the shared cover must describe that picture, not its own scene.
SHARED_COVER_ALT = "An open storybook in soft watercolour."
SHARED_COVER_SOURCE = ROOT / "assets" / "images" / "redesign" / "source" / "stories-hero.jpg"
COVER_MARGIN = 0.08
PAPER_BORDER = 8      # px of the source's edge sampled for the paper's colour
PAPER_SLACK = 3       # paper this close to its median colour becomes pure white
ART_THRESHOLD = 240   # grey level below which a pixel is art, not paper

TOP_KEYS = {
    "slug", "title", "reference_label", "release_date", "launch_order", "test",
    "release_in_days", "cover_image", "cover_alt", "refs", "approval", "passages",
}
REQUIRED_KEYS = ("slug", "title", "reference_label", "cover_image", "cover_alt", "refs", "passages")
REF_KEYS = {"book", "chapter", "verse", "end_verse", "label"}
APPROVAL_KEYS = {"status", "drafted_by", "approved_by", "approved_on", "notes"}
PASSAGE_KEYS = {"text", "image", "alt"}


# --- The app's Bible ------------------------------------------------------------


class Bible:
    """Verse counts from the app's index.json; verse text loaded per book."""

    def __init__(self, books: dict[str, tuple[str, list[int]]], load_book=None):
        self.books = books  # code -> (name, verses per chapter)
        self._load_book = load_book
        self._text: dict[str, list[list[str]]] = {}

    @classmethod
    def from_dir(cls, folder: Path) -> "Bible":
        index = json.loads((folder / "index.json").read_text(encoding="utf-8"))
        books = {b["id"]: (b["name"], b["verses"]) for b in index["books"]}

        def load(code: str) -> list[list[str]]:
            data = json.loads((folder / "books" / f"{code}.json").read_text(encoding="utf-8"))
            return data["chapters"]

        return cls(books, load)

    def verse_count(self, book: str, chapter: int) -> int | None:
        if book not in self.books:
            return None
        chapters = self.books[book][1]
        return chapters[chapter - 1] if 1 <= chapter <= len(chapters) else None

    def passage(self, book: str, chapter: int, verse: int, end_verse: int) -> str:
        if self._load_book is None:
            return ""
        if book not in self._text:
            self._text[book] = self._load_book(book)
        return " ".join(self._text[book][chapter - 1][verse - 1 : end_verse])


# --- Pure helpers -----------------------------------------------------------------


def clean_text(text: str) -> str:
    """One line, single spaces (TOML line continuations and indents removed)."""
    return " ".join(text.split())


def word_count(text: str) -> int:
    return len(text.replace("*", " ").split())


def markup_error(text: str) -> str | None:
    """Only *italics* (for KJV quotes) are allowed, in pairs, never empty."""
    if "**" in text:
        return "uses ** (bold isn't allowed; *single asterisks* mark a KJV quote)"
    if "_" in text:
        return "uses _ (only *single asterisks*, for KJV quotes, are allowed)"
    if "<" in text or ">" in text:
        return "uses < or > (no HTML)"
    if "#" in text or "`" in text:
        return "uses # or ` (no Markdown apart from *italics*)"
    if text.count("*") % 2:
        return "has an unmatched * (each KJV quote needs one at the start and one at the end)"
    if any(not q.strip() for q in italic_quotes(text)):
        return "has an empty *…*"
    return None


def italic_quotes(text: str) -> list[str]:
    return re.findall(r"\*([^*]*)\*", text)


def normalise_words(text: str) -> list[str]:
    """For comparing quotes with the KJV: case, punctuation, ’/' and æ ignored."""
    t = text.lower().replace("æ", "ae").replace("’", "").replace("'", "")
    t = re.sub(r"[^a-z0-9]+", " ", t)
    return t.split()


def contains_words(haystack: list[str], needle: list[str]) -> bool:
    n = len(needle)
    return n > 0 and any(haystack[i : i + n] == needle for i in range(len(haystack) - n + 1))


def quote_error(quote: str, scripture: str) -> str | None:
    """A quote (parts may be left out with … or ...) must be the KJV word for word."""
    words = normalise_words(scripture)
    for part in re.split(r"…|\.\.\.", quote):
        need = normalise_words(part)
        if need and not contains_words(words, need):
            return f"*{quote.strip()}* isn't word for word in the story's references"
    return None


def release_moment(d: date, launch_order: int | None = None) -> datetime:
    """When a story dated d (a Lagos date) unlocks, in UTC."""
    local = datetime.combine(d, RELEASE_TIME_LAGOS, LAGOS)
    if launch_order is not None:
        local += (LAUNCH_MAX - launch_order) * LAUNCH_GAP
    return local.astimezone(timezone.utc)


def schedule_error(d: date, launch_order) -> str | None:
    if d == LAUNCH_DATE:
        if launch_order is None:
            return f"release_date {d} is launch day: add launch_order (1 to {LAUNCH_MAX})"
        return None
    if launch_order is not None:
        return f"launch_order is only for launch day ({LAUNCH_DATE}); remove it"
    if d < LAUNCH_DATE:
        return f"release_date {d} is before launch ({LAUNCH_DATE}); use a test story to try things out"
    if d.weekday() not in RELEASE_WEEKDAYS:
        return (f"release_date {d} is a {d.strftime('%A')}; stories come on Mondays, "
                "Thursdays and Saturdays")
    return None


def art_crop_box(width: int, height: int, aspect: float = ART_SIZE[0] / ART_SIZE[1]) -> tuple[int, int, int, int]:
    """The largest centred box of the given aspect."""
    if width / height > aspect:
        w = round(height * aspect)
        left = (width - w) // 2
        return left, 0, left + w, height
    h = round(width / aspect)
    top = (height - h) // 2
    return 0, top, width, top + h


def art_size_error(width: int, height: int) -> str | None:
    l, t, r, b = art_crop_box(width, height)
    if r - l < ART_SIZE[0] or b - t < ART_SIZE[1]:
        return (f"is {width}x{height}; cropped to 4:3 that's {r - l}x{b - t}, smaller than "
                f"{ART_SIZE[0]}x{ART_SIZE[1]} (images are never enlarged: ask for a larger one)")
    return None


def sql_text(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def sql_json(value) -> str:
    return sql_text(json.dumps(value, ensure_ascii=False, indent=2)) + "::jsonb"


def long_date(d: date) -> str:
    return f"{d.strftime('%A')} {d.day} {d.strftime('%B %Y')}"


# --- Stories --------------------------------------------------------------------


@dataclass
class Story:
    slug: str
    title: str
    reference_label: str
    refs: list[dict]
    passages: list[dict]
    cover_alt: str
    # Output file name -> source file name in the story's folder.
    art: dict[str, str]
    release_date: date | None = None
    launch_order: int | None = None
    test_days: int | None = None
    approval: dict = field(default_factory=dict)

    @property
    def test(self) -> bool:
        return self.test_days is not None

    @property
    def release_at(self) -> datetime | None:
        return None if self.test else release_moment(self.release_date, self.launch_order)

    @property
    def sql_name(self) -> str:
        return f"{self.slug}.sql" if self.test else f"{self.release_date.isoformat()}_{self.slug}.sql"


def _text_field(data: dict, key: str, limit: int, errors: list[str], where: str = "") -> str:
    value = data.get(key)
    if not isinstance(value, str) or not clean_text(value):
        errors.append(f"{where}{key} is missing or empty")
        return ""
    value = clean_text(value)
    if len(value) > limit:
        errors.append(f"{where}{key} is {len(value)} characters; at most {limit}")
    if "*" in value or "<" in value:
        errors.append(f"{where}{key} can't contain * or <")
    return value


def _unknown(keys, allowed: set[str], where: str, errors: list[str]) -> None:
    for k in sorted(set(keys) - allowed):
        errors.append(f"{where}unknown field {k!r} (a typo?)")


def _int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def validate_story(data: dict, folder: str, files: set[str], bible: Bible, today: date) -> tuple[Story | None, list[str]]:
    """Checks one parsed story.toml. Returns the story, or None and the reasons."""
    errors: list[str] = []
    _unknown(data.keys(), TOP_KEYS, "", errors)
    for k in REQUIRED_KEYS:
        if k not in data:
            errors.append(f"{k} is missing")

    # Slug: the folder's name.
    slug = data.get("slug", "")
    if not isinstance(slug, str) or not SLUG_RE.match(slug) or len(slug) > SLUG_MAX:
        errors.append(f"slug {slug!r} must be lower-case words joined by hyphens, at most {SLUG_MAX} characters")
    elif slug != folder:
        errors.append(f"slug {slug!r} must match the folder name {folder!r}")

    title = _text_field(data, "title", TITLE_MAX, errors)
    reference_label = _text_field(data, "reference_label", LABEL_MAX, errors)
    cover_alt = _text_field(data, "cover_alt", ALT_MAX, errors)

    # Test story, or a real one: dated and approved.
    test = data.get("test", False)
    release_date = data.get("release_date")
    launch_order = data.get("launch_order")
    test_days = None
    approval = data.get("approval")
    if test is not True and test is not False:
        errors.append("test must be true or false")
    elif test:
        if isinstance(slug, str) and not slug.startswith(TEST_PREFIX):
            errors.append(f"a test story's slug must start with {TEST_PREFIX!r}")
        days = data.get("release_in_days")
        if not _int(days) or not TEST_DAYS[0] <= days <= TEST_DAYS[1]:
            errors.append(f"a test story needs release_in_days, a whole number from {TEST_DAYS[0]} to {TEST_DAYS[1]}")
        else:
            test_days = days
        if release_date is not None or launch_order is not None:
            errors.append("a test story has release_in_days, not release_date or launch_order")
    else:
        if isinstance(slug, str) and slug.startswith(TEST_PREFIX):
            errors.append(f"slugs starting with {TEST_PREFIX!r} are for test stories (test = true)")
        if "release_in_days" in data:
            errors.append("release_in_days is only for test stories")
        if not isinstance(release_date, date) or isinstance(release_date, datetime):
            errors.append("release_date is missing or isn't a date like 2027-01-04 (no quotes)")
        else:
            if launch_order is not None and (not _int(launch_order) or not 1 <= launch_order <= LAUNCH_MAX):
                errors.append(f"launch_order must be a whole number from 1 to {LAUNCH_MAX}")
            else:
                err = schedule_error(release_date, launch_order)
                if err:
                    errors.append(err)
        errors.extend(approval_errors(approval, today))

    # References.
    refs: list[dict] = []
    scripture: list[str] = []
    raw_refs = data.get("refs")
    if not isinstance(raw_refs, list) or not REFS[0] <= len(raw_refs) <= REFS[1]:
        errors.append(f"refs needs {REFS[0]} to {REFS[1]} [[refs]] entries")
        raw_refs = raw_refs if isinstance(raw_refs, list) else []
    for i, ref in enumerate(raw_refs, 1):
        ref_out, ref_errors = check_ref(ref, bible, f"refs {i}: ")
        errors.extend(ref_errors)
        if ref_out:
            refs.append(ref_out)
            scripture.append(bible.passage(ref_out["book"], ref_out["chapter"], ref_out["verse"], ref_out["endVerse"]))
    scripture_text = " ".join(scripture)
    can_check_quotes = bool(refs) and len(refs) == len(raw_refs) and bool(scripture_text)

    # Cover.
    art: dict[str, str] = {}
    cover = data.get("cover_image")
    if cover == SHARED_COVER:
        art["cover.jpg"] = SHARED_COVER
        if cover_alt and cover_alt != SHARED_COVER_ALT:
            errors.append(f'cover_alt must be "{SHARED_COVER_ALT}" with the shared cover (it describes '
                          "that picture); keep the scene's description as a comment for its own picture")
    elif cover is not None:
        err = image_file_error(cover, files)
        if err:
            errors.append(f"cover_image {err}")
        else:
            art["cover.jpg"] = cover

    # Passages.
    passages: list[dict] = []
    raw = data.get("passages")
    if not isinstance(raw, list) or not PASSAGES[0] <= len(raw) <= PASSAGES[1]:
        n = len(raw) if isinstance(raw, list) else 0
        errors.append(f"a story has {PASSAGES[0]} to {PASSAGES[1]} [[passages]]; this one has {n}")
        raw = raw if isinstance(raw, list) else []
    illustrated = []
    total_words = 0
    for i, p in enumerate(raw, 1):
        where = f"passage {i}: "
        if not isinstance(p, dict):
            errors.append(f"{where}must be a [[passages]] table")
            continue
        _unknown(p.keys(), PASSAGE_KEYS, where, errors)
        text = p.get("text")
        if not isinstance(text, str) or not clean_text(text):
            errors.append(f"{where}text is missing or empty")
            continue
        text = clean_text(text)
        err = markup_error(text)
        if err:
            errors.append(f"{where}text {err}")
        elif can_check_quotes:
            for q in italic_quotes(text):
                qe = quote_error(q, scripture_text)
                if qe:
                    errors.append(f"{where}{qe}")
        words = word_count(text)
        total_words += words
        image, alt = p.get("image"), p.get("alt")
        out = {"key": f"p{i}", "text": text, "image": None, "alt": None}
        if image is not None:
            illustrated.append(i)
            err = image_file_error(image, files)
            if err:
                errors.append(f"{where}image {err}")
            else:
                out["image"] = f"p{i}.jpg"
                art[f"p{i}.jpg"] = image
            if not isinstance(alt, str) or not clean_text(alt):
                errors.append(f"{where}an illustrated passage needs alt (a description of the image for screen readers)")
            elif len(clean_text(alt)) > ALT_MAX:
                errors.append(f"{where}alt is {len(clean_text(alt))} characters; at most {ALT_MAX}")
            else:
                out["alt"] = clean_text(alt)
        elif alt is not None:
            errors.append(f"{where}has alt but no image")
        limit = WORDS_WITH_IMAGE if image is not None else WORDS_WITHOUT_IMAGE
        if words > limit:
            kind = "with" if image is not None else "without"
            errors.append(f"{where}has {words} words; a passage {kind} an illustration has at most {limit}")
        passages.append(out)
    if len(illustrated) > MAX_ILLUSTRATED:
        errors.append(
            f"passages {', '.join(map(str, illustrated))} have images; a story has one cover and at most "
            f"{MAX_ILLUSTRATED} illustrated passage"
        )
    if raw and not WORDS_TOTAL[0] <= total_words <= WORDS_TOTAL[1]:
        errors.append(f"the story has {total_words} words; it needs {WORDS_TOTAL[0]} to {WORDS_TOTAL[1]}")

    if errors:
        return None, errors
    return Story(
        slug=slug, title=title, reference_label=reference_label, refs=refs, passages=passages,
        cover_alt=cover_alt, art=art, release_date=None if test else release_date,
        launch_order=None if test else launch_order, test_days=test_days,
        approval=dict(approval) if isinstance(approval, dict) else {},
    ), []


def approval_errors(approval, today: date) -> list[str]:
    if not isinstance(approval, dict):
        return ["[approval] is missing: one person from the ministry must approve the story"]
    errors: list[str] = []
    _unknown(approval.keys(), APPROVAL_KEYS, "approval: ", errors)
    status = approval.get("status")
    if status != "approved":
        errors.append(f"approval: status is {status!r}; only \"approved\" stories are built")
    by = approval.get("approved_by")
    if not isinstance(by, str) or not by.strip() or by.strip().lower() == PLACEHOLDER_APPROVER:
        errors.append("approval: approved_by needs the approver's name")
    on = approval.get("approved_on")
    if not isinstance(on, date) or isinstance(on, datetime):
        errors.append("approval: approved_on is missing or isn't a date like 2026-12-01 (no quotes)")
    elif on > today:
        errors.append(f"approval: approved_on {on} is in the future")
    return errors


def check_ref(ref, bible: Bible, where: str) -> tuple[dict | None, list[str]]:
    if not isinstance(ref, dict):
        return None, [f"{where}must be a [[refs]] table"]
    errors: list[str] = []
    _unknown(ref.keys(), REF_KEYS, where, errors)
    book, chapter = ref.get("book"), ref.get("chapter")
    label = ref.get("label")
    if not isinstance(label, str) or not label.strip():
        errors.append(f"{where}label is missing (the button reads \"Read <label>\")")
    elif len(label.strip()) > LABEL_MAX:
        errors.append(f"{where}label is longer than {LABEL_MAX} characters")
    if not isinstance(book, str) or book not in bible.books:
        errors.append(f"{where}book {book!r} isn't a book code in the app's Bible (for example GEN, RUT, LUK)")
        return None, errors
    count = bible.verse_count(book, chapter) if _int(chapter) else None
    if count is None:
        errors.append(f"{where}{bible.books[book][0]} has no chapter {chapter!r} (it has {len(bible.books[book][1])})")
        return None, errors
    verse = ref.get("verse", 1)
    end = ref.get("end_verse", count if "verse" not in ref else verse)
    if not _int(verse) or not _int(end) or not 1 <= verse <= end <= count:
        errors.append(
            f"{where}verses {verse!r} to {end!r} aren't in {bible.books[book][0]} {chapter} (verses 1 to {count})"
        )
        return None, errors
    if errors:
        return None, errors
    return {"book": book, "chapter": chapter, "verse": verse, "endVerse": end, "label": label.strip()}, []


def image_file_error(name, files: set[str]) -> str | None:
    if not isinstance(name, str) or not name:
        return "must be a file name"
    if "/" in name or "\\" in name:
        return f"{name!r} must be a file in the story's folder, without a path"
    if not name.lower().endswith(IMAGE_TYPES):
        return f"{name!r} must be a JPG, PNG or WebP"
    if name not in files:
        return f"{name!r} isn't in the story's folder"
    return None


def schedule_errors(stories: list[Story]) -> list[str]:
    """Across stories: one story per date, launch places used once, at most six."""
    errors: list[str] = []
    by_date: dict[date, list[Story]] = {}
    for s in stories:
        if not s.test:
            by_date.setdefault(s.release_date, []).append(s)
    for d, group in sorted(by_date.items()):
        names = ", ".join(sorted(s.slug for s in group))
        if d == LAUNCH_DATE:
            if len(group) > LAUNCH_MAX:
                errors.append(f"{len(group)} stories on launch day ({names}); at most {LAUNCH_MAX}")
            orders: dict[int, list[str]] = {}
            for s in group:
                orders.setdefault(s.launch_order, []).append(s.slug)
            for o, slugs in sorted(orders.items()):
                if len(slugs) > 1:
                    errors.append(f"launch_order {o} is used by {', '.join(sorted(slugs))}")
        elif len(group) > 1:
            errors.append(f"{len(group)} stories on {d} ({names}); one story per date")
    return errors


def story_sql(story: Story, source: str) -> str:
    """Insert, or update and raise the version if the slug exists."""
    if story.test:
        n = story.test_days
        sign = "-" if n < 0 else "+"
        day = f"((now() at time zone 'Africa/Lagos')::date {sign} {abs(n)})"
        release_date = day
        release_at = f"(({day} + time '05:00') at time zone 'Africa/Lagos')"
        days = f"{abs(n)} day{'' if abs(n) == 1 else 's'}"
        relative = (f"{days} before" if n < 0 else f"{days} after" if n > 0 else "on") + " the day this runs"
        when = (f"TEST STORY, not approved content. Releases at 05:00 Lagos {relative}. "
                "Delete before launch (supabase/SETUP.md, section 7).")
    else:
        release_date = f"date '{story.release_date.isoformat()}'"
        release_at = f"timestamptz '{story.release_at.strftime('%Y-%m-%d %H:%M:%S')}+00'"
        local = story.release_at.astimezone(LAGOS)
        when = f"Releases {long_date(story.release_date)}, {local:%H:%M} Lagos ({story.release_at:%H:%M:%S} UTC)."
        if story.launch_order is not None:
            when += f" Launch story {story.launch_order} of up to {LAUNCH_MAX} (1 is shown at the top)."
    lines = [
        f"-- Story: {story.title} ({story.slug})",
        f"-- Generated by scripts/build-stories.py from {source}.",
        "-- Don't edit this file: change story.toml and run the script again.",
        f"-- {when}",
    ]
    if not story.test:
        lines.append(f"-- Approved by {story.approval['approved_by'].strip()} on {story.approval['approved_on']}.")
    lines += [
        f"-- First upload build/story-art/{story.slug}/ to Storage > story-art (a folder named {story.slug}).",
        "-- Running this again updates the story and raises its version.",
        "insert into public.stories",
        "  (slug, title, reference_label, refs, passages, cover_alt, release_date, release_at)",
        "values (",
        f"  {sql_text(story.slug)},",
        f"  {sql_text(story.title)},",
        f"  {sql_text(story.reference_label)},",
        f"  {sql_json(story.refs)},",
        f"  {sql_json(story.passages)},",
        f"  {sql_text(story.cover_alt)},",
        f"  {release_date},",
        f"  {release_at}",
        ")",
        "on conflict (slug) do update set",
        "  title = excluded.title,",
        "  reference_label = excluded.reference_label,",
        "  refs = excluded.refs,",
        "  passages = excluded.passages,",
        "  cover_alt = excluded.cover_alt,",
        "  release_date = excluded.release_date,",
        "  release_at = excluded.release_at,",
        "  version = public.stories.version + 1,",
        "  updated_at = now();",
        "",
    ]
    return "\n".join(lines)


# --- Images ---------------------------------------------------------------------


def open_art(path: Path):
    from PIL import Image, ImageOps

    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        flat = Image.new("RGB", img.size, (255, 255, 255))
        flat.paste(img, mask=img.getchannel("A"))
        return flat
    return img.convert("RGB")


def paper_colour(img) -> tuple[int, int, int]:
    """The median colour of the image's outer PAPER_BORDER pixels."""
    w, h, n = img.width, img.height, PAPER_BORDER
    strips = [img.crop(b) for b in ((0, 0, w, n), (0, h - n, w, h), (0, n, n, h - n), (w - n, n, w, h - n))]
    hist = [sum(counts) for counts in zip(*(s.histogram() for s in strips))]
    half = sum(hist[:256]) // 2

    def median(channel: list[int]) -> int:
        seen = 0
        for value, count in enumerate(channel):
            seen += count
            if seen > half:
                return value
        return 255

    return tuple(median(hist[256 * c : 256 * (c + 1)]) for c in range(3))


def frame_on_white(img):
    """Paper made pure white; the art centred on a white 4:3 canvas, at least
    ART_SIZE, with COVER_MARGIN clear at every edge. Never enlarged."""
    from PIL import Image

    paper = paper_colour(img)
    lut: list[int] = []
    for c in range(3):
        scale = 255 / max(paper[c] - PAPER_SLACK, 1)
        lut += [min(255, round(v * scale)) for v in range(256)]
    img = img.point(lut)
    box = img.convert("L").point(lambda v: 255 if v < ART_THRESHOLD else 0).getbbox()
    if box is None:
        return None
    aspect = ART_SIZE[0] / ART_SIZE[1]
    inner = 1 - 2 * COVER_MARGIN
    width = max((box[2] - box[0]) / inner, (box[3] - box[1]) / inner * aspect, ART_SIZE[0])
    width = math.ceil(width / 4) * 4  # exactly 4:3
    height = width * 3 // 4
    canvas = Image.new("RGB", (width, height), (255, 255, 255))
    canvas.paste(img, (round(width / 2 - (box[0] + box[2]) / 2), round(height / 2 - (box[1] + box[3]) / 2)))
    return canvas


@functools.cache
def shared_cover():
    """The shared cover, framed once per run."""
    return frame_on_white(open_art(SHARED_COVER_SOURCE))


def encode_art(img) -> tuple[bytes | None, int]:
    """Crops to 4:3, shrinks to 1200x900 and saves as a JPG of at most 150 KB,
    lowering the quality from 82 if needed (never below 60). No metadata."""
    from PIL import Image

    out = img.crop(art_crop_box(*img.size)).resize(ART_SIZE, Image.Resampling.LANCZOS)
    quality = QUALITY_START
    while quality >= QUALITY_MIN:
        buf = io.BytesIO()
        out.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
        if buf.tell() <= ART_MAX_BYTES:
            return buf.getvalue(), quality
        quality -= QUALITY_STEP
    return None, QUALITY_MIN


# --- Main -----------------------------------------------------------------------


def load_story(folder: Path, bible: Bible, today: date) -> tuple[Story | None, list[str], dict]:
    path = folder / STORY_FILE
    if not path.is_file():
        return None, [f"no {STORY_FILE} in the folder"], {}
    try:
        data = tomllib.loads(path.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError as e:
        return None, [f"isn't valid TOML: {e}"], {}
    files = {p.name for p in folder.iterdir() if p.is_file()}
    story, errors = validate_story(data, folder.name, files, bible, today)
    images: dict = {}
    if story:
        images, errors = build_images(story, folder)
    return (None if errors else story), errors, images


def build_images(story: Story, folder: Path) -> tuple[dict, list[str]]:
    """The story's finished JPGs (output name -> (bytes, quality)), or the reasons."""
    images: dict = {}
    errors: list[str] = []
    for out_name, src in story.art.items():
        try:
            if src == SHARED_COVER:
                img = shared_cover()
                src = _rel(SHARED_COVER_SOURCE)
                if img is None:
                    errors.append(f"{src} is blank: no art found on the paper")
                    continue
            else:
                img = open_art(folder / src)
        except Exception as e:  # noqa: BLE001 - any unreadable image is refused
            errors.append(f"{src} can't be opened as an image ({e.__class__.__name__})")
            continue
        err = art_size_error(*img.size)
        if err:
            errors.append(f"{src} {err}")
            continue
        data_bytes, quality = encode_art(img)
        if data_bytes is None:
            errors.append(f"{src} is still over {ART_MAX_BYTES // 1024} KB at quality {QUALITY_MIN}; simplify the image")
            continue
        images[out_name] = (data_bytes, quality)
    return images, errors


def story_folders(folder: Path) -> list[Path]:
    """The story folders in content/stories/, without drafts/."""
    if not folder.is_dir():
        return []
    return sorted(p for p in folder.iterdir() if p.is_dir() and p.name not in SKIP_FOLDERS)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build the Bible stories for Supabase.")
    parser.add_argument("--check", action="store_true", help="check only; write nothing")
    parser.add_argument("--stories", type=Path, default=STORIES_DIR, help="folder of story folders")
    parser.add_argument("--today", type=date.fromisoformat, default=None, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    today = args.today or datetime.now(LAGOS).date()

    bible = Bible.from_dir(BIBLE_DIR)
    folders = story_folders(args.stories)
    if not folders:
        print(f"No story folders in {args.stories}.")
        return 1

    built: list[tuple[Story, Path, dict]] = []
    failed = 0
    for folder in folders:
        story, errors, images = load_story(folder, bible, today)
        rel = _rel(folder / STORY_FILE)
        if errors:
            failed += 1
            print(f"\nREFUSED {rel}")
            for e in errors:
                print(f"  - {e}")
        else:
            built.append((story, folder, images))
    cross = schedule_errors([s for s, _, _ in built])
    if cross:
        print("\nREFUSED: the schedule")
        for e in cross:
            print(f"  - {e}")
    if failed or cross:
        print(f"\nNothing written. {failed} of {len(folders)} stories refused" + (", and the schedule" if cross else "") + ".")
        return 1

    built.sort(key=lambda b: (b[0].test, b[0].release_at or datetime.min.replace(tzinfo=timezone.utc), b[0].slug))
    for story, folder, images in built:
        when = (f"test, {story.test_days:+d} days" if story.test
                else f"{story.release_date} {story.release_at.astimezone(LAGOS):%H:%M} Lagos"
                + (f", launch {story.launch_order}" if story.launch_order else ""))
        art = ", ".join(f"{n} {len(b) // 1024} KB q{q}" for n, (b, q) in sorted(images.items()))
        print(f"OK  {story.slug}  ({when}; {sum(word_count(p['text']) for p in story.passages)} words, "
              f"{len(story.passages)} passages; {art})")
    if args.check:
        print(f"\n{len(built)} {'story passes' if len(built) == 1 else 'stories pass'}. --check: nothing written.")
        return 0

    SQL_DIR.mkdir(parents=True, exist_ok=True)
    for story, folder, images in built:
        # A story whose date changed leaves its old file behind: remove it.
        for old in list(SQL_DIR.glob(f"*_{story.slug}.sql")) + [SQL_DIR / f"{story.slug}.sql"]:
            if old.exists() and old.name != story.sql_name:
                old.unlink()
        (SQL_DIR / story.sql_name).write_text(story_sql(story, _rel(folder / STORY_FILE)), encoding="utf-8")
        art_dir = ART_DIR / story.slug
        if art_dir.exists():
            shutil.rmtree(art_dir)
        art_dir.mkdir(parents=True)
        for name, (data_bytes, _) in images.items():
            (art_dir / name).write_bytes(data_bytes)
    print(f"\nWrote {len(built)} SQL files to {_rel(SQL_DIR)}/ and their art to {_rel(ART_DIR)}/.")
    return 0


def _rel(p: Path) -> str:
    try:
        return str(p.resolve().relative_to(ROOT))
    except ValueError:
        return str(p)


if __name__ == "__main__":
    sys.exit(main())
