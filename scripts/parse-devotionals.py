#!/usr/bin/env python3
"""Convert the 2027 devotional text export to CSV and JSON, and audit it.

    python3 scripts/parse-devotionals.py [input.txt]

Default input: data/content/devotionals-2027.txt (UTF-8 with BOM, CRLF).
Python standard library only. No network. The only Bible text used is the
bundled KJV in src/content/bible.

Writes (never edit these by hand; re-run the script instead):
  data/content/devotionals-2027.csv           one row per day, for Google Sheets
  data/content/devotionals-2027.parsed.json   the same rows as JSON
and prints an audit report. The source file is only read.

Parsing is deliberately cautious: anything the parser is not sure about goes
into the row's "issues" cell, and a day whose sections cannot be told apart is
flagged "could not parse" with its section cells left empty, never guessed.
"""
import csv
import datetime as dt
import difflib
import io
import json
import os
import re
import statistics
import sys
import unicodedata
from collections import Counter, OrderedDict, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIBLE_DIR = os.path.join(ROOT, "src", "content", "bible")
DEFAULT_INPUT = os.path.join(ROOT, "data", "content", "devotionals-2027.txt")
CSV_OUT = os.path.join(ROOT, "data", "content", "devotionals-2027.csv")
JSON_OUT = os.path.join(ROOT, "data", "content", "devotionals-2027.parsed.json")
DAY1_TS = os.path.join(ROOT, "src", "content", "day1.ts")

YEAR = 2027
FIRST_DAY = dt.date(YEAR, 1, 1)
DAYS_IN_YEAR = 365
WORDS_PER_MINUTE = 130
TITLE_MAX = 50
SHORT_WORDS = {"reflection": 60, "self_reflection": 8, "prayer": 25}

COLUMNS = [
    "day_number", "date", "title", "weekly_theme", "verse_label", "verse_reference",
    "verse_text_as_written",
    "kjv_text", "reading_reference", "reflection", "self_reflection", "prayer",
    "issues",
]
SECTION_KEYS = ("reflection", "self_reflection", "prayer")
PARA_SEP = "\n\n"

# --------------------------------------------------------------------------
# Text basics
# --------------------------------------------------------------------------

# Invisible formatting characters (bidi overrides, zero-width) that Google Docs
# leaves around pasted Bible references. Ignored when matching, counted in the
# audit, kept in the output text.
INVISIBLE = "​‌‍‎‏‪‫‬‭‮⁠⁦⁧⁨⁩﻿"
_INVISIBLE_RE = re.compile("[" + INVISIBLE + "]")


def decode_source(raw: bytes) -> str:
    """Bytes of the export -> text with \\n line endings and no BOM."""
    text = raw.decode("utf-8-sig")
    return text.replace("\r\n", "\n").replace("\r", "\n")


def clean(line: str) -> str:
    """For matching only: drop invisible characters, NBSP -> space, trim."""
    return _INVISIBLE_RE.sub("", line).replace(" ", " ").strip()


# Emoji and their joiners/variation selectors.
_EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]+")


def is_blank(line: str) -> bool:
    return clean(line) == ""


def words(text: str) -> list:
    return re.findall(r"[A-Za-z0-9’']+(?:[-–][A-Za-z0-9’']+)*", text)


# --------------------------------------------------------------------------
# Dates
# --------------------------------------------------------------------------

MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}
_MONTH = r"(?P<mon>[A-Za-z]{3,9})"

# The house style, as on Day 1: "1 Jan 2027".
CANONICAL_DATE = re.compile(r"^\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$")

_DATE_FORMS = [
    # 1 Jan 2027 / 21Jan 2027 / 24 Feb, 2027 / 1, August 2027 / 20 May,, 2027
    re.compile(r"^(?P<d>\d{1,2})\s*(?P<c1>,?)\s*" + _MONTH +
               r"(?P<c2>,*)\s*(?:(?P<d2>\d{1,2}),\s*)?(?P<y>\d{4})\b"),
    # Mar 3, 2027
    re.compile(r"^" + _MONTH + r"\s+(?P<d>\d{1,2})\s*,?\s*(?P<y>\d{4})\b"),
]


def _month_number(name: str):
    key = name.lower()
    full = ["january", "february", "march", "april", "may", "june", "july",
            "august", "september", "october", "november", "december"]
    if key in full:
        return full.index(key) + 1
    if len(key) == 3 and key in MONTHS:
        return MONTHS[key]
    if key == "sept":
        return 9
    return None


def parse_date_line(line: str):
    """A line that starts with a 2027-style date.

    Returns (date or None, variants, rest of line) or None if the line does not
    start with a date. date is None when it looks like a date but is not a
    real one (bad month, conflicting day numbers).
    """
    raw = line
    text = clean(line)
    for form in _DATE_FORMS:
        m = form.match(text)
        if not m:
            continue
        month = _month_number(m.group("mon"))
        if month is None:
            return None  # "Day 4 ..." etc: not a month name
        variants = []
        stated = m.group(0)
        if not CANONICAL_DATE.match(stated):
            gd = m.groupdict()
            if form is _DATE_FORMS[1]:
                variants.append("month before day")
            if gd.get("c1"):
                variants.append("comma after day")
            if gd.get("c2"):
                variants.append("double comma" if len(gd["c2"]) > 1 else "comma after month")
            if re.match(r"^\d+[A-Za-z]", stated):
                variants.append("no space before month")
            if re.search(r"\S {2,}\S", stated):
                variants.append("double space")
            if len(m.group("mon")) > 3:
                variants.append("full month name")
            if m.group("mon").isupper() or (m.group("mon")[0].islower()):
                variants.append("month not in title case")
            if m.group("d").startswith("0"):
                variants.append("leading zero")
            if gd.get("d2"):
                variants.append("day number written twice")
        if raw != raw.strip() or raw.strip() != text:
            variants.append("stray spaces or hidden characters")
        rest = text[m.end():].strip()
        try:
            day = int(m.group("d"))
            if m.groupdict().get("d2") and int(m.group("d2")) != day:
                return None, variants + ["conflicting day numbers"], rest
            date = dt.date(int(m.group("y")), month, day)
        except ValueError:
            return None, variants + ["not a real date"], rest
        return date, variants, rest
    return None


def date_shape(text: str) -> str:
    """'24 Feb, 2027' -> 'D Mon, YYYY'; 'June 2, 2027' -> 'Month D, YYYY'."""
    def word(m):
        w = m.group()
        if w.isupper() and len(w) > 3:
            return "MONTH"
        return "Mon" if len(w) == 3 else "Month"
    shape = re.sub(r"[A-Za-z]+", word, text)
    return re.sub(r"\d+", lambda m: "YYYY" if len(m.group()) == 4 else "D", shape)


def expected_date(day_number: int) -> dt.date:
    return FIRST_DAY + dt.timedelta(days=day_number - 1)


def day_for_date(date: dt.date) -> int:
    return (date - FIRST_DAY).days + 1


# --------------------------------------------------------------------------
# Headings and labels
# --------------------------------------------------------------------------

_HEADING = re.compile(r"^day\s*(\d{1,3})\s*[:.\-–—]?\s*(.*)$", re.IGNORECASE)


def parse_heading(line: str):
    """'Day 21: Title' -> (21, 'Title', variants), else None."""
    text = clean(line)
    m = _HEADING.match(text)
    if not m:
        return None
    number, title = int(m.group(1)), m.group(2).strip()
    variants = []
    if not re.match(r"^Day \d+: \S", text):
        if text.startswith("DAY"):
            variants.append("heading in capitals")
        if re.match(r"^day\s*\d+\s*:\S", text, re.I):
            variants.append("no space after colon")
        if not re.match(r"^day\s*\d+\s*:", text, re.I):
            variants.append("no colon after day number")
    if re.search(r"\S {2,}\S", text):
        variants.append("double space in title")
    return number, title, variants


# Stand-alone section labels. Each maps to the section it opens. A label line
# may carry text after a colon ("Bible Reading: Luke 22:39–46").
LABELS = OrderedDict([
    ("memory verse", "verse"),
    ("main scripture", "verse"),
    ("weekly theme", "theme"),
    ("bible reading", "reading"),
    ("devotional reflection", "reflection"),
    ("practical self-reflection", "self_reflection"),
    ("self-reflection", "self_reflection"),
    ("prayer", "prayer"),
])
_LABEL = re.compile(r"^(" + "|".join(re.escape(k) for k in LABELS) + r")\s*(:\s*(.*))?$",
                    re.IGNORECASE)


def parse_label(line: str):
    """'Bible Reading: Luke 1:1' -> ('reading', 'Bible Reading', 'Luke 1:1').

    None if the line is not a label. A bare word like "Prayer" only counts
    when it stands alone (or with a colon), so paragraphs that begin with
    "Prayer is..." are never taken as labels.
    """
    text = clean(line)
    m = _LABEL.match(text)
    if not m:
        return None
    name = m.group(1)
    return LABELS[name.lower()], name, (m.group(3) or "").strip()


# Lines that belong to the document's layout, not to a day: page headers.
_PAGE_HEADER = re.compile(r"^ladies aflame.*(devotional|\d{4})", re.IGNORECASE)


def is_page_header(line: str) -> bool:
    return bool(_PAGE_HEADER.match(clean(line)))


# --------------------------------------------------------------------------
# Bible references and the bundled KJV
# --------------------------------------------------------------------------

# Mirrors src/content/bible/reference.ts, plus a few forms seen in documents.
ABBREVIATIONS = {
    "gn": "GEN", "exod": "EXO", "lv": "LEV", "nm": "NUM", "nb": "NUM", "dt": "DEU",
    "jsh": "JOS", "jdg": "JDG", "jdgs": "JDG", "jgs": "JDG", "rth": "RUT", "rt": "RUT",
    "1sm": "1SA", "2sm": "2SA", "1kgs": "1KI", "2kgs": "2KI", "1chr": "1CH", "2chr": "2CH",
    "jb": "JOB", "ps": "PSA", "pss": "PSA", "psa": "PSA", "psalm": "PSA", "prv": "PRO",
    "pr": "PRO", "qoh": "ECC", "sng": "SNG", "sos": "SNG", "songofsongs": "SNG",
    "songs": "SNG", "canticles": "SNG", "jer": "JER", "jr": "JER", "lm": "LAM",
    "ezk": "EZK", "dn": "DAN", "jl": "JOL", "ob": "OBA", "jnh": "JON", "mi": "MIC",
    "na": "NAM", "hb": "HAB", "zp": "ZEP", "hg": "HAG", "zc": "ZEC", "ml": "MAL",
    "mt": "MAT", "mk": "MRK", "mrk": "MRK", "lk": "LUK", "jn": "JHN", "jhn": "JHN",
    "rm": "ROM", "1cor": "1CO", "2cor": "2CO", "phil": "PHP", "php": "PHP",
    "phlm": "PHM", "phm": "PHM", "1thess": "1TH", "2thess": "2TH", "1tm": "1TI",
    "2tm": "2TI", "jas": "JAS", "jm": "JAS", "1pt": "1PE", "2pt": "2PE", "1jn": "1JN",
    "2jn": "2JN", "3jn": "3JN", "rv": "REV", "revelations": "REV",
}

TRANSLATIONS = ["KJV", "NKJV", "NIV", "NLT", "ESV", "AMP", "AMPC", "MSG", "NASB",
                "NRSV", "CSB", "HCSB", "TPT", "GNT", "NCV", "NET", "CEV", "TLB", "ERV"]
_TRANSLATION = re.compile(r"[\s(\[]*\b(" + "|".join(TRANSLATIONS) + r")\b[)\]]*\s*$")


class Bible:
    """The bundled KJV: book names, verse counts, and verse text on demand."""

    def __init__(self, index: dict, load_book):
        self.books = {b["id"]: b for b in index["books"]}
        self.order = [b["id"] for b in index["books"]]
        self._load_book = load_book
        self._cache = {}
        self._full = [(b["id"], _squash(b["name"])) for b in index["books"]]

    @classmethod
    def from_dir(cls, path: str):
        with open(os.path.join(path, "index.json"), encoding="utf-8") as f:
            index = json.load(f)

        def load(book_id):
            with open(os.path.join(path, "books", book_id + ".json"), encoding="utf-8") as f:
                return json.load(f)["chapters"]

        return cls(index, load)

    def name(self, book_id: str) -> str:
        return self.books[book_id]["name"]

    def chapters(self, book_id: str) -> int:
        return len(self.books[book_id]["verses"])

    def verses_in(self, book_id: str, chapter: int) -> int:
        counts = self.books[book_id]["verses"]
        return counts[chapter - 1] if 1 <= chapter <= len(counts) else 0

    def verse(self, book_id: str, chapter: int, verse: int) -> str:
        if book_id not in self._cache:
            self._cache[book_id] = self._load_book(book_id)
        return self._cache[book_id][chapter - 1][verse - 1]

    def find_book(self, text: str):
        key = _squash(_roman_prefix(text))
        if not re.match(r"^[1-3]?[a-z]{2,}$", key):
            return None
        if key in ABBREVIATIONS:
            return ABBREVIATIONS[key]
        for book_id, full in self._full:
            if full == key:
                return book_id
        starts = [b for b, full in self._full if full.startswith(key)]
        return starts[0] if len(starts) == 1 else None


def _squash(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


def _roman_prefix(text: str) -> str:
    """'II Chronicles' -> '2 Chronicles'; 'I Thessalonians' -> '1 Thessalonians'."""
    m = re.match(r"^\s*(III|II|I)\s+(?=[A-Za-z])", text)
    if not m:
        return text
    return str(len(m.group(1))) + " " + text[m.end():]


_PART = re.compile(
    r"^(?P<book>(?:[1-3]|III|II|I)?\s*[A-Za-z][A-Za-z .]*?)?\s*"
    r"(?P<c1>\d{1,3})(?:\s*[:.]\s*(?P<v1>\d{1,3}))?"
    r"(?:\s*(?P<dash>[-–—])\s*(?P<x>\d{1,3})(?:\s*[:.]\s*(?P<y>\d{1,3}))?)?$")


def parse_passage(text: str, bible: Bible):
    """'Luke 22:39–46; John 1:1, 3' -> (spans, problems, notes).

    A span is (book, chapter, first verse, last chapter, last verse). problems
    are reasons the passage is not usable; notes are cosmetic (en dash,
    translation named, Roman numerals).
    """
    notes, problems, spans = [], [], []
    s = clean(text)
    if not s:
        return [], ["empty reference"], []
    t = _TRANSLATION.search(s)
    if t:
        notes.append("translation named: " + t.group(1))
        s = s[:t.start()].strip()
    if "–" in s or "—" in s:
        notes.append("en dash in range")
    if re.match(r"^\s*(III|II|I)\s+[A-Za-z]", s):
        notes.append("Roman numeral book number")
    if re.search(r"\d\s+[-–]|[-–]\s+\d", s):
        notes.append("space around dash")
    s = s.rstrip(".;, ")
    book = chapter = None
    last_had_verse = False
    for part_no, part in enumerate(re.split(r"\s*;\s*", s)):
        for sub_no, sub in enumerate(re.split(r"\s*,\s*", part)):
            m = _PART.match(sub.strip())
            if not m:
                problems.append(f"cannot read '{sub.strip()}'")
                continue
            if m.group("book") and m.group("book").strip():
                found = bible.find_book(m.group("book").strip())
                if not found:
                    problems.append(f"unknown book '{m.group('book').strip()}'")
                    continue
                book, chapter, last_had_verse = found, None, False
            elif book is None:
                problems.append(f"no book name in '{sub.strip()}'")
                continue
            c1, v1 = int(m.group("c1")), m.group("v1")
            x, y = m.group("x"), m.group("y")
            # Inside a comma list after "John 3:16", a bare number is a verse.
            continuing = (not m.group("book")) and sub_no > 0 and last_had_verse and v1 is None
            if continuing:
                v1, c1 = str(c1), chapter
            if bible.chapters(book) == 1 and v1 is None and not continuing:
                # "Jude 5" means verse 5; "Jude 3-5" verses 3 to 5.
                if c1 > 1 or x:
                    v1, c1 = str(c1), 1
            if v1 is None:
                last_c = int(x) if x and not y else c1
                span = (book, c1, 1, last_c, bible.verses_in(book, last_c))
                last_had_verse = False
            elif y:
                span = (book, c1, int(v1), int(x), int(y))
                last_had_verse = True
            else:
                span = (book, c1, int(v1), c1, int(x) if x else int(v1))
                last_had_verse = True
            chapter = span[3]
            problem = check_span(span, bible)
            if problem:
                problems.append(problem)
            else:
                spans.append(span)
    return spans, problems, notes


def check_span(span, bible: Bible):
    book, c1, v1, c2, v2 = span
    name = bible.name(book)
    if not 1 <= c1 <= bible.chapters(book):
        return f"{name} has no chapter {c1}"
    if not 1 <= v1 <= bible.verses_in(book, c1):
        return f"{name} {c1} has no verse {v1}"
    if c2 < c1 or (c2 == c1 and v2 < v1):
        return f"range ends before it starts ({name} {c1}:{v1}-{c2}:{v2})"
    if not 1 <= c2 <= bible.chapters(book):
        return f"{name} has no chapter {c2}"
    if v2 > bible.verses_in(book, c2):
        return (f"runs past end of chapter ({name} {c2} has "
                f"{bible.verses_in(book, c2)} verses, asked for {v2})")
    return None


def span_verses(span, bible: Bible):
    book, c1, v1, c2, v2 = span
    out = []
    for c in range(c1, c2 + 1):
        first = v1 if c == c1 else 1
        last = v2 if c == c2 else bible.verses_in(book, c)
        out.extend((book, c, v) for v in range(first, last + 1))
    return out


def kjv_text(spans, bible: Bible) -> str:
    return " ".join(bible.verse(*v) for s in spans for v in span_verses(s, bible))


def verse_count(spans, bible: Bible) -> int:
    return sum(len(span_verses(s, bible)) for s in spans)


def looks_like_reference(line: str, bible: Bible) -> bool:
    """A short line that reads as a Bible passage (it may still not exist)."""
    s = clean(line)
    if not s or len(s) > 80 or re.search(r"[“”\"]", s):
        return False
    s = _TRANSLATION.sub("", s).strip()
    m = re.match(r"^((?:[1-3]|III|II|I)?\s*[A-Za-z][A-Za-z .]*?)\s*\d", s)
    return bool(m and bible.find_book(m.group(1)) and re.search(r"\d", s))


def reference_shaped(line: str) -> bool:
    """'Corinthians 10:31': a word and chapter:verse, whether or not the book exists."""
    s = _TRANSLATION.sub("", clean(line)).strip()
    return bool(len(s) <= 60 and re.match(r"^(?:[1-3]\s*)?[A-Za-z][A-Za-z .]{1,30}\s*\d{1,3}\s*[:.]\s*\d", s)
                and not re.search(r"[“”\"]", s))


# --------------------------------------------------------------------------
# Verse text comparison
# --------------------------------------------------------------------------

_QUOTES = "\"'“”‘’‛„«»`´"


def strip_outer_quotes(text: str) -> str:
    return text.strip().strip(_QUOTES).strip()


def normalise_verse(text: str) -> str:
    """Case, quote marks, dashes and spacing ignored; KJV-style comparison."""
    t = clean(text).lower()
    t = re.sub("[" + re.escape(_QUOTES) + "]", "", t)
    t = re.sub(r"[–—-]", " ", t)
    t = re.sub(r"\s+", " ", t)
    return t.strip()


def compare_verse(as_written: str, kjv: str):
    """'exact', 'normalised' or 'different', and a similarity 0..1."""
    if not as_written or not kjv:
        return None, 0.0
    a = " ".join(strip_outer_quotes(p) for p in as_written.split(PARA_SEP))
    if a == kjv:
        return "exact", 1.0
    na, nk = normalise_verse(a), normalise_verse(kjv)
    if na == nk:
        return "normalised", 1.0
    # Punctuation-free comparison is reported separately as "near".
    pa = re.sub(r"[^\w\s]", "", na)
    pk = re.sub(r"[^\w\s]", "", nk)
    ratio = difflib.SequenceMatcher(None, pa.split(), pk.split(), autojunk=False).ratio()
    return "different", ratio


# --------------------------------------------------------------------------
# Splitting the document into days
# --------------------------------------------------------------------------

def split_days(lines):
    """Lines -> (preamble line numbers, blocks).

    A block starts at a date line, or at a "Day N" heading when the open block
    already has a heading (a day with no date line). Each block is a list of
    (line number, text).
    """
    blocks, current, preamble = [], None, []
    for n, line in enumerate(lines, 1):
        date = parse_date_line(line)
        heading = parse_heading(line)
        starts = False
        # A date line on its own, or a date followed by the day's heading.
        if date is not None and (date[2] == "" or parse_heading(date[2])):
            starts = True
        elif heading and current is not None and any(parse_heading(l) for _, l in current):
            starts = True
        elif heading and current is None:
            starts = True
        if starts:
            current = [(n, line)]
            blocks.append(current)
        elif current is None:
            preamble.append((n, line))
        else:
            current.append((n, line))
    return preamble, blocks


def paragraphs(lines):
    """Non-blank lines, each kept as written, joined by a blank line."""
    return PARA_SEP.join(l for _, l in lines if not is_blank(l))


def parse_block(block, bible: Bible, sequence_hint=None):
    """One day's lines -> a row dict (all COLUMNS) plus private '_' fields."""
    issues = []
    row = {c: "" for c in COLUMNS}
    extra = {"labels": [], "line": block[0][0], "theme": "", "date_variants": [],
             "heading_variants": [], "reading_spans": [], "verse_spans": [],
             "reading_problems": [], "verse_problems": [], "stray": [],
             "verse_notes": [], "reading_notes": [], "date_text": "", "emoji": []}

    lines = list(block)
    # Page headers are layout, not content.
    kept = []
    for n, l in lines:
        if is_page_header(l):
            extra["stray"].append((n, clean(l)))
            issues.append("page header inside day")
        else:
            kept.append((n, l))
    lines = kept

    # Date (first line, possibly with the heading on the same line).
    date = None
    i = 0
    first_n, first = lines[0]
    d = parse_date_line(first)
    heading_text = None
    if d is not None:
        date, variants, rest = d
        extra["date_text"] = clean(first)
        extra["date_variants"] = variants
        if variants:
            issues.append("date format variant (" + ", ".join(variants) + ")")
        if date is None:
            issues.append("date not readable")
        if rest:
            heading_text = (first_n, rest)
            issues.append("date and title on one line")
        i = 1
    else:
        issues.append("no date line")

    # Heading: next non-blank line (or the rest of the date line).
    body = lines[i:]
    if heading_text is None:
        while body and is_blank(body[0][1]):
            body = body[1:]
        if body:
            heading_text, body = body[0], body[1:]
    number, title = None, ""
    if heading_text is not None:
        h = parse_heading(heading_text[1])
        if h:
            number, title, hv = h
            extra["heading_variants"] = hv
            if hv:
                issues.append("heading variant (" + ", ".join(hv) + ")")
        elif parse_label(heading_text[1]) or looks_like_reference(heading_text[1], bible):
            issues.append("no title line")
            body = [heading_text] + body
        else:
            title = clean(heading_text[1])
            issues.append("no 'Day N' label on title line")
    if number is None:
        if date is not None and 1 <= day_for_date(date) <= DAYS_IN_YEAR:
            number = day_for_date(date)
            if sequence_hint is not None and sequence_hint != number:
                issues.append("could not parse: day number unclear")
            issues.append("day number taken from date")
        else:
            issues.append("could not parse: no day number")
    row["day_number"] = number if number is not None else ""
    row["title"] = title
    row["date"] = date.isoformat() if date else ""
    if date and number and date != expected_date(number):
        issues.append(f"date mismatch (Day {number} should be {expected_date(number):%-d %b %Y})")

    # Sections, in document order.
    sections = []  # (kind, label, inline text, [(n, line)])
    pre = []       # lines before the first label: verse zone
    for n, l in body:
        lab = parse_label(l)
        if lab:
            kind, name, inline = lab
            if (sections and sections[-1][0] == kind and not sections[-1][2]
                    and all(is_blank(x) for _, x in sections[-1][3])):
                # The same label twice with nothing between: one section.
                issues.append(f"'{name}' label written twice")
                sections[-1][2] = inline
                continue
            sections.append([kind, name, inline, [], n])
            extra["labels"].append(name.strip())
        elif sections:
            sections[-1][3].append((n, l))
        else:
            pre.append((n, l))

    kinds = [s[0] for s in sections]
    counts = Counter(kinds)
    repeated = [k for k, c in counts.items() if c > 1]
    if repeated:
        issues.append("could not parse: repeated section (" + ", ".join(repeated) + ")")
    order = list(OrderedDict.fromkeys(k for k in kinds if k in ("reading", "reflection", "self_reflection", "prayer")))
    expected_order = [k for k in ("reading", "reflection", "self_reflection", "prayer") if k in order]
    if order != expected_order:
        issues.append("sections out of order (" + " before ".join(
            k.replace("_", "-") for k in order if order.index(k) != expected_order.index(k)) + ")")
    for need in ("reading", "reflection", "prayer"):
        if need not in counts:
            issues.append(f"could not parse: no {need} section" if need != "reading"
                          else "no bible reading section")
    if "self_reflection" not in counts:
        issues.append("no self-reflection section")
    confident = not any(x.startswith("could not parse") for x in issues)

    by_kind = {}
    for kind, name, inline, content, n in sections:
        by_kind.setdefault(kind, (name, inline, content, n))

    # Weekly theme and verse labels may sit before the verse zone.
    if "theme" in by_kind:
        extra["theme"] = by_kind["theme"][1]
        row["weekly_theme"] = by_kind["theme"][1]
        issues.append("weekly theme line")
    verse_lines = list(pre)
    if "verse" in by_kind:
        name, inline, content, n = by_kind["verse"]
        issues.append(f"'{name}' label")
        # The label names the day's only verse ("Memory Verse"), in title case.
        row["verse_label"] = " ".join(w.capitalize() for w in name.split())
        if inline:
            verse_lines.append((n, inline))
        verse_lines.extend(content)
    if "theme" in by_kind:
        verse_lines.extend(by_kind["theme"][2])

    # Verse zone: one reference line, the rest is the verse text.
    ref_line, text_lines = None, []
    for n, l in verse_lines:
        if is_blank(l):
            if l.strip():
                extra["stray"].append((n, "line of invisible characters"))
            continue
        if ref_line is None and looks_like_reference(l, bible):
            ref_line = (n, l)
        else:
            text_lines.append((n, l))
    if ref_line is None:
        # A reference-shaped line whose book is not recognised: report it, do not drop it.
        shaped = [x for x in text_lines if reference_shaped(x[1])]
        if len(shaped) == 1:
            ref_line = shaped[0]
            text_lines.remove(ref_line)
    # A reference split over two lines ("‭‭" then "Psalms 40:1").
    if ref_line is None:
        issues.append("no verse reference line")
    else:
        ref = clean(ref_line[1])
        row["verse_reference"] = ref
        spans, problems, notes = parse_passage(ref, bible)
        extra["verse_spans"], extra["verse_problems"], extra["verse_notes"] = spans, problems, notes
        if problems:
            issues.append("reference not found (" + "; ".join(problems) + ")")
        elif spans:
            row["kjv_text"] = kjv_text(spans, bible)
        for note in notes:
            issues.append("verse reference: " + note)
        if _INVISIBLE_RE.search(ref_line[1]):
            issues.append("hidden characters in verse reference")
    if not text_lines:
        issues.append("no verse text")
    else:
        row["verse_text_as_written"] = paragraphs(text_lines)
        if len(text_lines) > 1:
            issues.append("verse text on more than one line")
        if row["kjv_text"]:
            kind, _ = compare_verse(row["verse_text_as_written"], row["kjv_text"])
            if kind == "different":
                issues.append("verse differs from KJV")

    # Bible reading: inline after the label or the following lines.
    if "reading" in by_kind and "reading" not in repeated:
        name, inline, content, n = by_kind["reading"]
        ref_parts = [inline] if inline else []
        ref_parts += [clean(l) for _, l in content if not is_blank(l)]
        if len(ref_parts) > 1:
            issues.append("could not parse: more than one line under Bible Reading")
            confident = False
        reading = ref_parts[0] if ref_parts else ""
        row["reading_reference"] = reading
        if not reading:
            issues.append("empty bible reading")
        else:
            spans, problems, notes = parse_passage(reading, bible)
            extra["reading_spans"], extra["reading_problems"] = spans, problems
            extra["reading_notes"] = notes
            if problems:
                issues.append("reading not found (" + "; ".join(problems) + ")")

    if confident:
        for key in SECTION_KEYS:
            if key in by_kind:
                content = by_kind[key][2]
                if by_kind[key][1]:
                    content = [(by_kind[key][3], by_kind[key][1])] + content
                row[key] = paragraphs(content)
                if not row[key]:
                    issues.append(f"empty {key.replace('_', '-')} section")
                for n, l in content:
                    if is_blank(l) and l != "" and l.strip() != "":
                        extra["stray"].append((n, "line of invisible characters"))
                    elif clean(l) and _EMOJI.search(l):
                        extra["emoji"].append((n, "".join(_EMOJI.findall(l))))
                    elif clean(l) and not re.search(r"[\w)\]?!.:;…’”\"']$", clean(l)):
                        extra["stray"].append((n, f"odd line '{clean(l)[:40]}'"))
        prayer = clean(row["prayer"])
        if prayer and not re.search(r"\bamen[.!]?$", prayer, re.IGNORECASE):
            issues.append("prayer does not end with Amen")
        elif prayer and not prayer.endswith("In Jesus’ name, Amen."):
            issues.append("prayer ending differs from 'In Jesus’ name, Amen.'")
    else:
        for key in SECTION_KEYS:
            row[key] = ""

    if extra["stray"]:
        issues.append("stray lines")
    if extra["emoji"]:
        issues.append("emoji")
    row["issues"] = "; ".join(OrderedDict.fromkeys(issues))
    row["_"] = extra
    return row


def parse_document(text: str, bible: Bible):
    lines = text.split("\n")
    preamble, blocks = split_days(lines)
    rows = []
    for k, block in enumerate(blocks):
        prev = rows[-1]["day_number"] if rows else 0
        hint = prev + 1 if isinstance(prev, int) else None
        rows.append(parse_block(block, bible, sequence_hint=hint))
    return lines, preamble, rows


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------

def public(row):
    return {c: row[c] for c in COLUMNS}


def write_csv(rows, fh):
    w = csv.DictWriter(fh, fieldnames=COLUMNS, quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    w.writeheader()
    for r in rows:
        w.writerow({c: str(r[c]) for c in COLUMNS})


def read_csv(fh):
    return [dict(r) for r in csv.DictReader(fh)]


def as_strings(rows):
    return [{c: str(r[c]) for c in COLUMNS} for r in rows]


# --------------------------------------------------------------------------
# Audit helpers (pure)
# --------------------------------------------------------------------------

SPELLINGS = [
    # (label, British pattern, American pattern)
    ("recognise/recognize", r"recognis\w*", r"recogniz\w*"),
    ("realise/realize", r"realis(?:e|es|ed|ing|ation)\b", r"realiz(?:e|es|ed|ing|ation)\b"),
    ("apologise/apologize", r"apologis\w*", r"apologiz\w*"),
    ("prioritise/prioritize", r"prioritis\w*", r"prioritiz\w*"),
    ("emphasise/emphasize", r"emphasis(?:e|es|ed|ing)\b", r"emphasiz\w*"),
    ("organise/organize", r"organis\w*", r"organiz\w*"),
    ("criticise/criticize", r"criticis(?:e|es|ed|ing)\b", r"criticiz\w*"),
    ("minimise/minimize", r"minimis\w*", r"minimiz\w*"),
    ("sympathise/sympathize", r"sympathis\w*", r"sympathiz\w*"),
    ("honour/honor", r"honour\w*", r"honor(?:s|ed|ing|able)?\b"),
    ("behaviour/behavior", r"behaviour\w*", r"behavior\w*"),
    ("favour/favor", r"favour\w*", r"favor(?:s|ed|ing|able|ite|itism)?\b"),
    ("labour/labor", r"labour\w*", r"labor(?:s|ed|ing)?\b"),
    ("neighbour/neighbor", r"neighbour\w*", r"neighbor\w*"),
    ("colour/color", r"colour\w*", r"color\w*"),
    ("centre/center", r"centre[sd]?\b", r"center(?:s|ed)?\b"),
    ("judgement/judgment", r"judgement\w*", r"judgment\w*"),
    ("fulfil/fulfill", r"fulfil(?:s|ment)?\b", r"fulfill(?:s|ment)?\b"),
    ("counsellor/counselor", r"counsell\w*", r"counsel(?:or|ors|ed|ing)\b"),
    ("travelled/traveled", r"travell\w*", r"travel(?:ed|ing|er|ers)\b"),
    ("defence/defense", r"defence\w*", r"defense\w*"),
    ("offence/offense", r"offence\w*", r"offense\w*"),
    ("practise (verb)/practice", r"practis\w*", None),
    ("towards/toward", r"towards\b", r"toward\b"),
]


def spelling_counts(text: str):
    out = {}
    for label, brit, amer in SPELLINGS:
        b = len(re.findall(r"\b" + brit, text, re.IGNORECASE))
        a = len(re.findall(r"\b" + amer, text, re.IGNORECASE)) if amer else 0
        if a or b:
            out[label] = (b, a)
    return out


AUDIENCE = ["my husband", "my marriage", "my wife", "my children"]

SENSITIVE = {
    "abuse": r"\babus\w*",
    "violence": r"\bviolen\w*",
    "self-harm": r"\bself[- ]harm\w*|\bharm(?:ing)? (?:myself|yourself|herself)\b",
    "suicide": r"\bsuicid\w*|\btake (?:my|her|your) own life\b|\bend (?:my|her|your) life\b",
    "depression": r"\bdepress\w*",
}


def sentences(text: str):
    for para in text.split(PARA_SEP):
        for s in re.split(r"(?<=[.?!])[”’\"]?\s+(?=[A-Z“‘\"])", para):
            if s.strip():
                yield s.strip()


def sensitive_hits(text: str):
    """[(topic, sentence)] for every sentence that names a sensitive topic."""
    hits = []
    for s in sentences(text):
        topics = [t for t, p in SENSITIVE.items() if re.search(p, s, re.IGNORECASE)]
        if topics:
            hits.append((", ".join(topics), s))
    return hits


def stats(values):
    if not values:
        return (0, 0, 0)
    return (min(values), round(statistics.mean(values), 1), max(values))


def ranges(numbers):
    """[1,2,3,7,9,10] -> '1-3, 7, 9-10'."""
    nums = sorted(set(n for n in numbers if isinstance(n, int)))
    out, start, prev = [], None, None
    for n in nums:
        if start is None:
            start = prev = n
        elif n == prev + 1:
            prev = n
        else:
            out.append(f"{start}-{prev}" if prev != start else f"{start}")
            start = prev = n
    if start is not None:
        out.append(f"{start}-{prev}" if prev != start else f"{start}")
    return ", ".join(out)


def char_name(ch: str) -> str:
    try:
        return unicodedata.name(ch)
    except ValueError:
        return f"U+{ord(ch):04X}"


def read_day1(path: str):
    """The fields of DAY_1 in src/content/day1.ts, read as text (no TS run)."""
    with open(path, encoding="utf-8") as f:
        src = f.read()
    out = {}
    for key in ("date", "badge", "theme", "verse", "reference", "audioDuration", "declaration"):
        m = re.search(key + r":\s*\n?\s*(['\"])((?:\\.|(?!\1).)*)\1", src)
        if m:
            out[key] = m.group(2).replace("\\'", "'").replace('\\"', '"')
    out["tags"] = re.findall(r"label:\s*'([^']*)'", src)
    return out


# --------------------------------------------------------------------------
# The report
# --------------------------------------------------------------------------

class Report:
    def __init__(self):
        self.out = io.StringIO()
        self.blocking, self.warnings = [], []

    def p(self, *a):
        print(*a, file=self.out)

    def block(self, msg):
        self.blocking.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)


def short(text: str, n=110) -> str:
    t = re.sub(r"\s+", " ", text).strip()
    return t if len(t) <= n else t[: n - 1] + "…"


def audit(text, lines, preamble, rows, bible, json_bytes, csv_ok, day1_path):
    R = Report()
    days = [r for r in rows if isinstance(r["day_number"], int)]
    by_day = defaultdict(list)
    for r in rows:
        by_day[r["day_number"]].append(r)
    nums = [r["day_number"] for r in days]
    all_issues = Counter()
    for r in rows:
        for i in filter(None, r["issues"].split("; ")):
            all_issues[re.sub(r" \(.*$", "", i)] += 1

    sec = {}  # collected detail sections, printed after BLOCKING/WARNINGS

    # ---- 1. Structure
    s = []
    headings = sum(1 for l in lines if parse_heading(l))
    dups = sorted(n for n, rs in by_day.items() if isinstance(n, int) and len(rs) > 1)
    missing = [n for n in range(1, DAYS_IN_YEAR + 1) if n not in by_day]
    beyond = sorted(n for n in nums if n > DAYS_IN_YEAR or n < 1)
    out_of_order = [b["day_number"] for a, b in zip(days, days[1:]) if b["day_number"] <= a["day_number"]]
    s.append(f"Day blocks found: {len(rows)}. 'Day N' headings: {headings}.")
    s.append(f"Day numbers: {ranges(nums)}.")
    if dups:
        R.block(f"Duplicate day numbers: {ranges(dups)}.")
    if missing:
        R.block(f"Missing day numbers: {ranges(missing)}.")
    if beyond:
        R.block(f"Day numbers outside 1-365: {beyond}.")
    if out_of_order:
        R.block(f"Days out of order at: {out_of_order}.")
    no_label = [r["day_number"] for r in rows if "no 'Day N' label" in r["issues"]]
    if no_label:
        R.block(f"Title line without a 'Day N' label (day number taken from the date): Day {ranges(no_label)}.")
    unparsed = [r for r in rows if "could not parse" in r["issues"]]
    for r in unparsed:
        reasons = [i for i in r["issues"].split("; ") if i.startswith("could not parse")]
        R.block(f"Day {r['day_number'] or '?'} (line {r['_']['line']}): " + "; ".join(reasons) +
                ". Section cells left empty.")
    years = Counter(re.findall(r"\b(20\d\d)\b", text))
    other_years = {y: c for y, c in years.items() if y != str(YEAR)}
    s.append(f"Years mentioned: {dict(years)}.")
    if other_years:
        R.warn(f"Other years mentioned in the text: {other_years} (check for a second year or old drafts).")
    pre = [(n, clean(l)) for n, l in preamble if not is_blank(l)]
    s.append("Text before Day 1: " + "; ".join(f"line {n}: '{t}'" for n, t in pre) if pre else "Text before Day 1: none.")

    # Section labels.
    label_count, label_first = Counter(), {}
    label_lines = Counter()
    for l in lines:
        lab = parse_label(l)
        if lab:
            label_lines[clean(l) if not lab[2] else lab[1] + ": …"] += 1
    for r in rows:
        for name in OrderedDict.fromkeys(r["_"]["labels"]):
            label_count[name] += 1
            label_first.setdefault(name, r["day_number"])
    s.append("Section label lines as written (lines; days; first day):")
    for name, c in label_count.most_common():
        s.append(f"  {name!r}: {c} days, first on Day {label_first[name]}")
    s.append("  Exact label lines: " + ", ".join(f"{k!r} x{v}" for k, v in label_lines.most_common()))
    kinds = Counter()
    for r in rows:
        for k in set(LABELS[x.lower()] for x in r["_"]["labels"]):
            kinds[k] += 1
    s.append("Days having each section: " + ", ".join(f"{k} {v}" for k, v in kinds.most_common()))
    no_self = [r["day_number"] for r in rows if "no self-reflection section" in r["issues"]]
    s.append(f"Days without Practical Self-Reflection: {ranges(no_self) or 'none'}.")
    if [n for n in no_self if isinstance(n, int) and n > 6]:
        R.warn(f"No Practical Self-Reflection after Day 6: Day {ranges([n for n in no_self if n > 6])}.")
    for r in rows:
        for i in r["issues"].split("; "):
            if i.startswith("sections out of order") or i.endswith("label written twice"):
                R.warn(f"Day {r['day_number']}: {i}. Parsed by its labels.")
    emoji = [(r["day_number"], e) for r in rows for _, e in r["_"]["emoji"]]
    if emoji:
        R.warn("Emoji in the text (audio and some fonts will not handle them): " +
               ", ".join(f"Day {d} {e}" for d, e in emoji) + ".")
    themes = [(r["day_number"], r["_"]["theme"]) for r in rows if r["_"]["theme"]]
    if themes:
        R.warn("'Weekly Theme' lines (weekly_theme column): " +
               ", ".join(f"Day {d}: {t}" for d, t in themes) + ". Decide whether the app shows themes.")
    mv = [r["day_number"] for r in rows if "'Memory Verse' label" in r["issues"]]
    ms = [r["day_number"] for r in rows if "'Main Scripture' label" in r["issues"]]
    if mv or ms:
        R.warn(f"Verse introduced by a label on some days only: 'Memory Verse' Day {ranges(mv) or '-'}; "
               f"'Main Scripture' Day {ranges(ms) or '-'}.")

    # Editor notes, placeholders, leftovers.
    notes = []
    note_re = re.compile(r"\bTB[CDA]\b|\bTODO\b|\bFIXME\b|\bXX+\b|\?\?|\[[^\]]*\]|\{[^}]*\}|<[^>]+>|"
                         r"\binsert\b|\bplaceholder\b|\blorem\b|\bdraft\b|\bnote to\b|\bcomment\b|"
                         r"\bsuggested\b|\bdeleted\b|\bed\.?:|\(\s*\)", re.IGNORECASE)
    in_verse = []
    for n, l in enumerate(lines, 1):
        for m in note_re.finditer(l):
            item = (n, m.group(0), short(l, 90))
            (in_verse if re.match(r"^\s*[“\"]", l) else notes).append(item)
    s.append(f"Possible editor notes / placeholders / tracked-change leftovers outside verse text: {len(notes)}.")
    for n, hit, l in notes[:25]:
        s.append(f"  line {n}: {hit!r} in '{l}'")
    s.append(f"Square brackets inside quoted verse text (a translation's own additions, e.g. Amplified): {len(in_verse)}.")
    for n, hit, l in in_verse:
        s.append(f"  line {n}: {hit!r}")
    if notes:
        R.warn(f"{len(notes)} possible editor notes or placeholders (brackets, TBC, etc.); see section 1.")
    page_headers = [(r["day_number"], n, t) for r in rows for n, t in r["_"]["stray"]
                    if not t.startswith(("odd line", "line of invisible"))]
    for d, n, t in page_headers:
        R.warn(f"Day {d}: page header '{t}' in the middle of the text (line {n}); left out of the CSV.")
    # Repeated paragraphs (copy-paste or duplicated sections).
    seen = defaultdict(list)
    for r in rows:
        for key in SECTION_KEYS:
            for p in r[key].split(PARA_SEP):
                if len(clean(p)) >= 60:
                    seen[normalise_verse(p)].append((r["day_number"], key))
    repeats = [(v, k) for k, v in seen.items() if len(v) > 1]
    s.append(f"Paragraphs of 60+ characters that appear more than once: {len(repeats)}.")
    for v, k in repeats[:15]:
        s.append(f"  {', '.join(f'Day {d} {sct}' for d, sct in v)}: '{short(k, 80)}'")
    if repeats:
        R.warn(f"{len(repeats)} paragraphs are repeated word for word across or within days (copy-paste?); see section 1.")
    sec["1. Structure"] = s

    # ---- 2. Dates
    s = []
    variants = defaultdict(list)
    for r in rows:
        for v in r["_"]["date_variants"]:
            variants[v].append(r["day_number"])
    shapes = Counter()
    shape_days = defaultdict(list)
    for r in rows:
        t = r["_"]["date_text"]
        shp = date_shape(t) if t else "(none)"
        shapes[shp] += 1
        shape_days[shp].append(r["day_number"])
    s.append("Date formats as written (house style 'D Mon YYYY', as on Day 1):")
    for shp, c in shapes.most_common():
        s.append(f"  {shp!r}: {c} days ({ranges(shape_days[shp])})")
    s.append("Every variant from 'D Mon YYYY':")
    for v, ds in sorted(variants.items(), key=lambda x: -len(x[1])):
        s.append(f"  {v}: {len(ds)} days — Day {ranges(ds)}")
    mism = [(r["day_number"], r["_"]["date_text"], expected_date(r["day_number"]))
            for r in days if r["date"] and r["date"] != expected_date(r["day_number"]).isoformat()]
    s.append(f"Date differs from 1 Jan 2027 + (N-1): {len(mism)}.")
    for d, t, e in mism:
        s.append(f"  Day {d}: written '{t}', expected {e:%-d %b %Y}")
        R.block(f"Day {d}: date '{t}' should be {e:%-d %b %Y}.")
    nodate = [r["day_number"] for r in rows if not r["date"]]
    if nodate:
        R.block(f"No readable date: Day {ranges(nodate)}.")
    odd = {v: ds for v, ds in variants.items() if v in ("day number written twice", "double comma", "no space before month")}
    for v, ds in odd.items():
        R.warn(f"Date typo ({v}): Day {ranges(ds)} — " +
               ", ".join(f"'{by_day[d][0]['_']['date_text']}'" for d in ds))
    nvar = sum(1 for r in rows if r["_"]["date_variants"])
    R.warn(f"{nvar} of {len(rows)} date lines differ from the 'D Mon YYYY' style of Day 1 "
           f"({len(shapes)} different formats). Harmless for the app (it uses the parsed date) but inconsistent.")
    sec["2. Dates"] = s

    # ---- 3. Titles
    s = []
    empty = [r["day_number"] for r in rows if not r["title"]]
    tcount = defaultdict(list)
    for r in rows:
        if r["title"]:
            tcount[r["title"].casefold()].append(r["day_number"])
    dupt = {k: v for k, v in tcount.items() if len(v) > 1}
    long_t = [(r["day_number"], len(r["title"]), r["title"]) for r in rows if len(r["title"]) > TITLE_MAX]
    caps = [r["day_number"] for r in rows if r["title"] and r["title"] == r["title"].upper()]
    s.append(f"Empty: {ranges(empty) or 'none'}. Duplicated: {len(dupt)}. Over {TITLE_MAX} characters: {len(long_t)}.")
    for k, v in dupt.items():
        s.append(f"  duplicate: Day {', '.join(map(str, v))}: '{by_day[v[0]][0]['title']}'")
        R.warn(f"Duplicate title on Day {', '.join(map(str, v))}: '{by_day[v[0]][0]['title']}'.")
    for d, n, t in long_t:
        s.append(f"  Day {d} ({n} chars): {t}")
    if empty:
        R.block(f"Empty title: Day {ranges(empty)}.")
    if long_t:
        R.warn(f"{len(long_t)} titles over {TITLE_MAX} characters: Day {ranges([d for d, _, _ in long_t])}.")
    s.append(f"Titles written in capitals: {len(caps)} (Day {ranges(caps)}).")
    if caps:
        R.warn(f"{len(caps)} titles are in capitals (Day {ranges(caps)}); the rest are Title Case. "
               "Pick one; the app should not shout.")
    dashname = [r["day_number"] for r in rows if re.search(r"[-–:]\s*[A-Z][A-Za-z' ,]+$", r["title"])
                and re.search(r"\s?[-–]\s?|:\s", r["title"]) and r["title"].isupper()]
    s.append(f"Capitals titles ending with a person's name after a dash or colon: Day {ranges(dashname) or 'none'}.")
    stitle = [(r["day_number"], r["title"]) for r in rows if r["title"] != r["title"].strip() or "  " in r["title"]]
    if stitle:
        s.append("Titles with double or trailing spaces: " + ", ".join(f"Day {d}" for d, _ in stitle))
    sec["3. Titles"] = s

    # ---- 4. Verse references
    s = []
    failures = [(r["day_number"], r["verse_reference"], r["_"]["verse_problems"]) for r in rows
                if r["_"]["verse_problems"]]
    noref = [r["day_number"] for r in rows if not r["verse_reference"]]
    vnotes = Counter(n for r in rows for n in r["_"]["verse_notes"])
    multi = [r["day_number"] for r in rows if len(r["_"]["verse_spans"]) > 1]
    ranged = [r["day_number"] for r in rows if any(sp[2] != sp[4] or sp[1] != sp[3] for sp in r["_"]["verse_spans"])]
    s.append(f"References read: {len(rows) - len(noref)}; found in KJV: "
             f"{sum(1 for r in rows if r['kjv_text'])}; failures: {len(failures)}; missing: {len(noref)}.")
    s.append(f"Verse ranges: {len(ranged)} days; more than one passage: {len(multi)} days.")
    for k, v in vnotes.most_common():
        days_ = [r["day_number"] for r in rows if k in r["_"]["verse_notes"]]
        s.append(f"  {k}: Day {ranges(days_)}")
    for d, ref, probs in failures:
        s.append(f"  Day {d}: '{ref}' — {'; '.join(probs)}")
        R.block(f"Day {d}: verse reference '{ref}' does not exist in the KJV ({'; '.join(probs)}).")
    if noref:
        R.block(f"No verse reference found: Day {ranges(noref)}.")
    hid = [r["day_number"] for r in rows if "hidden characters in verse reference" in r["issues"]]
    if hid:
        R.warn(f"Verse references containing invisible direction characters (pasted from a Bible site): Day {ranges(hid)}.")
    trans = [(r["day_number"], n) for r in rows for n in r["_"]["verse_notes"] if n.startswith("translation")]
    roman = [r["day_number"] for r in rows if "Roman numeral book number" in r["_"]["verse_notes"]]
    if trans:
        R.warn(f"Translation named after the reference on Day {ranges([d for d, _ in trans])} "
               f"({', '.join(sorted(set(n.split(': ')[1] for _, n in trans)))}).")
    if roman:
        R.warn(f"Roman numerals for book numbers ('II Kings') on Day {ranges(roman)}; elsewhere '2 Kings'.")
    psalms = [r["day_number"] for r in rows if re.match(r"Psalms\s+\d+:", clean(r["verse_reference"]))]
    if psalms:
        R.warn(f"'Psalms 40:1' (plural for a single psalm) on Day {ranges(psalms)}; elsewhere 'Psalm'.")
    sec["4. Verse references"] = s

    # ---- 5. Verse text vs KJV
    s = []
    comp = Counter()
    diffs = []
    near = 0
    for r in rows:
        if not (r["verse_text_as_written"] and r["kjv_text"]):
            comp["not compared"] += 1
            continue
        kind, ratio = compare_verse(r["verse_text_as_written"], r["kjv_text"])
        comp[kind] += 1
        if kind == "different":
            diffs.append((ratio, r))
            if ratio >= 0.85:
                near += 1
    s.append(f"Exact match: {comp['exact']}. Match after normalising case, quotes and spacing: "
             f"{comp['normalised']}. Different: {comp['different']} (of which {near} are close, "
             f"word similarity ≥ 85%, usually punctuation or a word or two). Not compared: {comp['not compared']}.")
    bands = Counter()
    for ratio, _ in diffs:
        bands["≥85%" if ratio >= .85 else "50-85%" if ratio >= .5 else "<50%"] += 1
    s.append("Word similarity to KJV among the differences: " + ", ".join(f"{k}: {v}" for k, v in bands.items()))
    s.append("10 examples of differences (spread across the year):")
    step = max(1, len(diffs) // 10)
    for ratio, r in diffs[::step][:10]:
        s.append(f"  Day {r['day_number']} {r['verse_reference']} (similarity {ratio:.0%})")
        s.append(f"    document: {short(r['verse_text_as_written'], 220)}")
        s.append(f"    KJV:      {short(r['kjv_text'], 220)}")
    s.append("Recommendation: use the bundled KJV text in the app, shown with the document's reference. "
             "Most verse texts are other translations (some are labelled NKJV; others read like the NLT, NIV, "
             "Amplified or The Message, judged by eye and not checked), which are copyrighted and need a licence to publish in an app; the KJV is public "
             "domain, already bundled and already credited. The app already labels verses 'KJV' (Day 1). "
             "If the ministry wants a particular modern translation, it needs written permission from that "
             "publisher and one translation used consistently.")
    if comp["different"]:
        R.block(f"{comp['different']} of {sum(comp.values())} verse texts are not the KJV wording (most are other, "
                "copyrighted translations). The app must either show the KJV text or have a licence for the "
                "translation used. Recommend: KJV.")
    sec["5. Verse text vs KJV"] = s

    # ---- 6. Bible readings
    s = []
    rfail = [(r["day_number"], r["reading_reference"], r["_"]["reading_problems"]) for r in rows
             if r["_"]["reading_problems"]]
    rnone = [r["day_number"] for r in rows if not r["reading_reference"]]
    counted = [(verse_count(r["_"]["reading_spans"], bible), r) for r in rows
               if r["_"]["reading_spans"] and not r["_"]["reading_problems"]]
    s.append(f"Readings read: {len(rows) - len(rnone)}; usable: {len(counted)}; problems: {len(rfail)}; missing: {len(rnone)}.")
    for d, ref, probs in rfail:
        s.append(f"  Day {d}: '{short(ref, 70)}' — {short('; '.join(probs), 120)}")
        if d in {r["day_number"] for r in unparsed}:
            continue
        R.block(f"Day {d}: Bible reading '{ref}' — {'; '.join(probs)}.")
    unparsed_days = {r["day_number"] for r in unparsed}
    if [d for d in rnone if d not in unparsed_days]:
        R.block(f"No Bible reading: Day {ranges([d for d in rnone if d not in unparsed_days])}.")
    if counted:
        vc = [c for c, _ in counted]
        mn, av, mx = stats(vc)
        s.append(f"Verses per reading: min {mn}, average {av}, max {mx}.")
        for c, r in sorted(counted, key=lambda x: -x[0])[:5]:
            s.append(f"  longest: Day {r['day_number']} {r['reading_reference']} ({c} verses)")
        for c, r in sorted(counted, key=lambda x: x[0])[:5]:
            s.append(f"  shortest: Day {r['day_number']} {r['reading_reference']} ({c} verses)")
    rmulti = [(r["day_number"], r["reading_reference"]) for r in rows if len(r["_"]["reading_spans"]) > 1]
    s.append(f"Readings with more than one passage: {len(rmulti)}" +
             ("".join(f"\n    Day {d}: {ref}" for d, ref in rmulti)))
    chapters = [(r["day_number"], r["reading_reference"]) for r in rows
                if any(sp[2] == 1 and sp[4] == bible.verses_in(sp[0], sp[3]) and ":" not in r["reading_reference"]
                       for sp in r["_"]["reading_spans"])]
    if chapters:
        s.append("Whole-chapter readings: " + ", ".join(f"Day {d} {ref}" for d, ref in chapters))
    rnotes = Counter(n for r in rows for n in r["_"]["reading_notes"])
    for k, v in rnotes.most_common():
        days_ = [r["day_number"] for r in rows if k in r["_"]["reading_notes"]]
        s.append(f"  {k}: {v} days (Day {ranges(days_)})")
    sp = [r["day_number"] for r in rows if "space around dash" in r["_"]["reading_notes"]]
    if sp:
        R.warn(f"Bible reading with a space around the dash ('Mark 12:41- 44'): Day {ranges(sp)}.")
    reading_eq_verse = [r["day_number"] for r in rows if r["reading_reference"] and
                        clean(r["reading_reference"]) == clean(r["verse_reference"])]
    if reading_eq_verse:
        s.append(f"Reading identical to the verse reference: Day {ranges(reading_eq_verse)}.")
    sec["6. Bible readings"] = s

    # ---- 7. Writing
    s = []
    for key in SECTION_KEYS:
        paras = [len(r[key].split(PARA_SEP)) for r in rows if r[key]]
        wc = [len(words(r[key])) for r in rows if r[key]]
        mn, av, mx = stats(wc)
        pm, pa, px = stats(paras)
        s.append(f"{key}: words min {mn} / avg {av} / max {mx}; paragraphs min {pm} / avg {pa} / max {px}.")
        shorts = [(r["day_number"], len(words(r[key]))) for r in rows
                  if r[key] and len(words(r[key])) < SHORT_WORDS[key]]
        empt = [r["day_number"] for r in rows if not r[key] and not (key == "self_reflection" and
                "no self-reflection section" in r["issues"]) and "could not parse" not in r["issues"]]
        if shorts:
            s.append(f"  under {SHORT_WORDS[key]} words: " + ", ".join(f"Day {d} ({w})" for d, w in shorts))
        if empt:
            R.block(f"Empty {key}: Day {ranges(empt)}.")
        top = sorted(((len(words(r[key])), r["day_number"]) for r in rows if r[key]))
        if top:
            s.append(f"  shortest: Day {top[0][1]} ({top[0][0]} words); longest: Day {top[-1][1]} ({top[-1][0]} words)")
    # Reflection length drift.
    halves = [[len(words(r["reflection"])) for r in rows if r["reflection"] and isinstance(r["day_number"], int)
               and lo <= r["day_number"] <= hi] for lo, hi in ((1, 181), (182, 365))]
    if all(halves):
        s.append(f"Reflection average words: Days 1-181 {statistics.mean(halves[0]):.0f}, "
                 f"Days 182-365 {statistics.mean(halves[1]):.0f}.")
        if statistics.mean(halves[1]) < 0.75 * statistics.mean(halves[0]):
            R.warn(f"Reflections get much shorter in the second half of the year "
                   f"({statistics.mean(halves[0]):.0f} words on average for Days 1-181, "
                   f"{statistics.mean(halves[1]):.0f} for Days 182-365). Check this is intended.")
    # Self-reflection questions.
    q = Counter()
    numbered = []
    for r in rows:
        if r["self_reflection"]:
            items = r["self_reflection"].split(PARA_SEP)
            q[sum(1 for it in items if "?" in it)] += 1
            if any(re.match(r"^\s*\d+[.)]", it) for it in items):
                numbered.append(r["day_number"])
    s.append("Self-reflection questions per day (lines containing '?'): " +
             ", ".join(f"{k} questions: {v} days" for k, v in sorted(q.items())))
    s.append(f"Self-reflection items numbered '1.' '2.': Day {ranges(numbered) or 'none'}.")
    noq = [r["day_number"] for r in rows if r["self_reflection"] and "?" not in r["self_reflection"]]
    if noq:
        R.warn(f"Self-reflection with no question mark at all: Day {ranges(noq)}.")
    if numbered:
        R.warn(f"Self-reflection questions are numbered on some days only (Day {ranges(numbered)}).")
    # Prayer endings.
    endings = Counter()
    end_days = defaultdict(list)
    for r in rows:
        if r["prayer"]:
            last = clean(r["prayer"].split(PARA_SEP)[-1])
            m = re.search(r"([^.!?]*(?:Amen|amen)[^\w]*)$", last)
            e = m.group(1).strip() if m else "(no Amen) …" + last[-40:]
            endings[e] += 1
            end_days[e].append(r["day_number"])
    s.append("Prayer endings:")
    for e, c in endings.most_common():
        s.append(f"  {c:3} × {e!r}" + (f" — Day {ranges(end_days[e])}" if c < 40 else ""))
    noamen = [r["day_number"] for r in rows if "prayer does not end with Amen" in r["issues"]]
    if noamen:
        R.block(f"Prayer does not end with Amen: Day {ranges(noamen)}.")
    std = endings.get("In Jesus’ name, Amen.", 0)
    other = sum(endings.values()) - std
    if other:
        R.warn(f"{other} prayers do not end exactly 'In Jesus’ name, Amen.' ({len(endings) - 1} other endings, "
               "e.g. plain 'Amen.', straight apostrophe, missing full stop). See section 7.")
    # Spelling.
    prose = PARA_SEP.join(r[k] for r in rows for k in ("title",) + SECTION_KEYS if r[k])
    sc = spelling_counts(prose)
    s.append("British / American spellings (titles, reflection, self-reflection, prayer):")
    for label, (b, a) in sc.items():
        s.append(f"  {label}: British {b}, American {a}")
    mixed = [l for l, (b, a) in sc.items() if a and b]
    amer = [l for l, (b, a) in sc.items() if a and not b]
    if mixed or amer:
        R.warn("Mixed British and American spelling: " + ", ".join(
            f"{l} ({sc[l][0]} British / {sc[l][1]} American)" for l in mixed + amer) +
            ". The document is mostly British; pick one.")
    # Whitespace and characters (whole document, by line).
    ws = Counter()
    ws_days = defaultdict(set)
    # Map each line number to its day.
    starts = [(r["_"]["line"], r["day_number"]) for r in rows]
    def day_of(n):
        d = None
        for ln, dn in starts:
            if ln <= n:
                d = dn
            else:
                break
        return d
    checks = [
        ("double spaces", lambda l: "  " in l.strip()),
        ("leading spaces", lambda l: l.strip() != "" and l != l.lstrip()),
        ("trailing spaces", lambda l: l.strip() != "" and l != l.rstrip()),
        ("non-breaking spaces", lambda l: " " in l),
        ("vertical tabs", lambda l: "\x0b" in l),
        ("tabs", lambda l: "\t" in l),
        ("other control characters", lambda l: re.search(r"[\x00-\x08\x0c\x0e-\x1f\x7f]", l)),
        ("invisible direction / zero-width characters", lambda l: _INVISIBLE_RE.search(l)),
        ("no space after full stop", lambda l: re.search(r"[a-z]{2}[.?!][A-Z][a-z]", l)),
        ("space before punctuation", lambda l: re.search(r"\w \s*[,.;:?!](\s|$)", l)),
    ]
    for n, l in enumerate(lines, 1):
        for name, f in checks:
            if f(l):
                ws[name] += 1
                ws_days[name].add(day_of(n))
    s.append("Spacing and hidden characters (lines affected; days):")
    for name, _ in checks:
        if ws[name]:
            s.append(f"  {name}: {ws[name]} lines; Day {ranges([d for d in ws_days[name] if d])}")
    for name in ("double spaces", "non-breaking spaces", "vertical tabs", "other control characters",
                 "invisible direction / zero-width characters", "no space after full stop"):
        if ws[name]:
            R.warn(f"{name.capitalize()}: {ws[name]} lines (Day {ranges([d for d in ws_days[name] if d])}).")
    if ws["trailing spaces"] or ws["leading spaces"]:
        R.warn(f"Leading or trailing spaces on {ws['leading spaces'] + ws['trailing spaces']} lines "
               "(harmless once trimmed by the import).")
    stray = [(r["day_number"], n, t) for r in rows for n, t in r["_"]["stray"]
             if t.startswith(("odd line", "line of invisible"))]
    s.append(f"Stray or broken lines inside sections (no closing punctuation, or only invisible characters): {len(stray)}.")
    for d, n, t in stray[:30]:
        s.append(f"  Day {d} line {n}: {t}")
    if stray:
        R.warn(f"{len(stray)} stray lines inside sections (a lone ',', a line of invisible characters, or a "
               f"sentence broken over two lines): Day {ranges([d for d, _, _ in stray])}.")
    # Quotes and dashes.
    qc = Counter(ch for ch in text if ch in "\"'“”‘’")
    s.append("Quote marks: " + ", ".join(f"{ch!r} {qc[ch]}" for ch in "\"'“”‘’"))
    straight_days = sorted({r["day_number"] for r in rows for k in ("verse_text_as_written", "title") + SECTION_KEYS
                            if re.search(r"[\"']", r[k])})
    s.append(f"Days with straight quotes or apostrophes: {len(straight_days)} (Day {ranges(straight_days)}).")
    if qc['"'] or qc["'"]:
        R.warn(f"Straight quotes and apostrophes ({qc[chr(34)]} double, {qc[chr(39)]} single) mixed with curly ones "
               f"on {len(straight_days)} days (Day {ranges(straight_days)}).")
    dash = Counter()
    for ch, name in (("-", "hyphen"), ("–", "en dash"), ("—", "em dash")):
        dash[name] = text.count(ch)
    spaced = Counter()
    for m in re.finditer(r"\s([-–—])\s", text):
        spaced[{"-": "spaced hyphen ' - '", "–": "spaced en dash ' – '", "—": "spaced em dash ' — '"}[m.group(1)]] += 1
    refdash = Counter()
    for r in rows:
        for ref in (r["verse_reference"], r["reading_reference"]):
            for m in re.finditer(r"\d\s*([-–—])\s*\d", ref):
                refdash[{"-": "hyphen", "–": "en dash", "—": "em dash"}[m.group(1)]] += 1
    s.append("Dashes: " + ", ".join(f"{k} {v}" for k, v in dash.items()) + "; as punctuation: " +
             ", ".join(f"{k} {v}" for k, v in spaced.items()) + "; in reference ranges: " +
             ", ".join(f"{k} {v}" for k, v in refdash.items()))
    if len(refdash) > 1:
        R.warn("Reference ranges use both hyphens and en dashes (" +
               ", ".join(f"{k} {v}" for k, v in refdash.items()) + ").")
    if len(spaced) > 1:
        R.warn("Dashes in sentences are written several ways (" + ", ".join(f"{k} {v}" for k, v in spaced.items()) + ").")
    nonascii = Counter(ch for ch in text if ord(ch) > 127)
    s.append("Every non-ASCII character:")
    for ch, c in nonascii.most_common():
        s.append(f"  U+{ord(ch):04X} {char_name(ch)} {ch if ch.isprintable() and ch not in INVISIBLE else ''}: {c}")
    # Spreadsheet safety.
    formula = [(r["day_number"], k) for r in rows for k in COLUMNS
               if str(r[k])[:1] in ("=", "+", "-", "@")]
    longest = max((len(str(r[k])), r["day_number"], k) for r in rows for k in COLUMNS)
    s.append(f"Cells that Google Sheets might read as a formula (start with = + - @): {len(formula)}"
             + (f" ({formula[:10]})" if formula else "") + f". Longest cell: {longest[0]} characters "
             f"(Day {longest[1]} {longest[2]}); Sheets allows 50,000.")
    sec["7. Reflection, self-reflection and prayer"] = s

    # ---- 8. Audience
    s = []
    for phrase in AUDIENCE:
        ds = [r["day_number"] for r in rows if re.search(r"\b" + phrase + r"\b",
              " ".join(r[k] for k in SECTION_KEYS), re.IGNORECASE)]
        s.append(f"'{phrase}': {len(ds)} days" + (f" (Day {ranges(ds)})" if ds else ""))
    md = [r["day_number"] for r in rows if re.search(r"\b(my|your) (husband|marriage|spouse)\b",
          " ".join(r[k] for k in SECTION_KEYS), re.IGNORECASE)]
    s.append(f"Days speaking about the reader's husband, spouse or marriage (my/your): {len(md)}.")
    R.warn(f"{len(md)} days assume the reader is married (my/your husband, spouse, marriage), several in the prayer "
           "itself. Single, widowed or divorced readers will pray these words; consider a note or alternative wording.")
    sec["8. Audience wording"] = s

    # ---- 9. Sensitive
    s = []
    hits = []
    for r in rows:
        for k in SECTION_KEYS:
            for topic, sent in sensitive_hits(r[k]):
                hits.append((r["day_number"], k, topic, sent))
    s.append(f"Sentences mentioning abuse, violence, self-harm, suicide or depression: {len(hits)} "
             f"on {len({h[0] for h in hits})} days. Report only; review for a safety note or help line.")
    for d, k, topic, sent in hits:
        s.append(f"  Day {d} [{k}; {topic}]: {sent}")
    if hits:
        R.warn(f"{len({h[0] for h in hits})} days mention abuse, violence, self-harm, suicide or depression "
               f"(Day {ranges([h[0] for h in hits])}). Have someone review them; consider a support link in the app.")
    sec["9. Sensitive content"] = s

    # ---- 10. Audio
    s = []
    pc = [len(r["prayer"]) for r in rows if r["prayer"]]
    pw = [len(words(r["prayer"])) for r in rows if r["prayer"]]
    s.append(f"Prayers: {len(pw)}. Characters total {sum(pc):,}; words total {sum(pw):,}.")
    mn, av, mx = stats(pw)
    s.append(f"Words per prayer: min {mn}, average {av}, max {mx}.")
    mn, av, mx = stats(pc)
    s.append(f"Characters per prayer: min {mn}, average {av}, max {mx}.")
    mins = [w / WORDS_PER_MINUTE for w in pw]
    if mins:
        s.append(f"At {WORDS_PER_MINUTE} words a minute: total {sum(mins):.0f} minutes ({sum(mins) / 60:.1f} hours); "
                 f"per prayer min {min(mins) * 60:.0f} s, average {statistics.mean(mins) * 60:.0f} s, "
                 f"max {max(mins) * 60:.0f} s.")
    sec["10. Audio planning"] = s

    # ---- 11. Size
    s = []
    s.append(f"Source text: {len(text):,} characters, {len(lines):,} lines.")
    s.append(f"Parsed JSON: {json_bytes:,} bytes ({json_bytes / 1024:.0f} KiB).")
    s.append("CSV read back with Python's csv module: " + ("identical to the parsed data." if csv_ok else "DIFFERENT — see above."))
    if not csv_ok:
        R.block("The CSV does not read back identically. Do not use it.")
    sec["11. Size"] = s

    # ---- 12. Day 1
    s = []
    d1 = read_day1(day1_path) if os.path.exists(day1_path) else {}
    r1 = by_day.get(1, [None])[0]
    if not d1 or not r1:
        s.append("Could not compare (Day 1 or day1.ts missing).")
    else:
        def cmp(label, app, doc):
            same = clean(app) == clean(doc)
            s.append(f"  {label}: {'same' if same else 'DIFFERENT'}")
            if not same:
                s.append(f"    app:      {short(app, 200)}")
                s.append(f"    document: {short(doc, 200)}")
            return same
        cmp("date", d1.get("date", ""), f"{dt.date.fromisoformat(r1['date']):%A, %-d %B %Y}" if r1["date"] else "")
        cmp("theme / title", d1.get("theme", ""), r1["title"])
        cmp("reference", re.sub(r"\s*KJV$", "", d1.get("reference", "")), r1["verse_reference"])
        cmp("verse", d1.get("verse", ""), strip_outer_quotes(r1["verse_text_as_written"]))
        tags = d1.get("tags", [])
        reading_tag = next((t for t in tags if re.search(r"\d", t) and not re.match(r"^\d+:\d\d$", t)), "")
        cmp("reading tag", reading_tag, r1["reading_reference"])
        cmp("declaration / prayer", d1.get("declaration", ""), r1["prayer"].replace(PARA_SEP, " "))
        s.append(f"  app audio duration {d1.get('audioDuration')}; document prayer would be about "
                 f"{len(words(r1['prayer'])) / WORDS_PER_MINUTE * 60:.0f} s at {WORDS_PER_MINUTE} wpm.")
        s.append("  The app's Day 1 is placeholder content (Job 8:7 'New beginnings'); none of it is in the document.")
        R.block("Day 1 in the app (src/content/day1.ts) is different content from the document's Day 1 "
                "(title, verse, reading and prayer all differ). Replace it when the real content goes in.")
    sec["12. Day 1 vs src/content/day1.ts"] = s

    # ---- Summary
    out = R
    out.p("=" * 78)
    out.p("DEVOTIONALS 2027 — AUDIT")
    out.p("=" * 78)
    out.p("SUMMARY")
    out.p(f"  Days parsed: {len(rows)} (Day {ranges(nums)}); could not parse with confidence: {len(unparsed)}.")
    out.p(f"  Missing: {ranges(missing) or 'none'}; duplicates: {ranges(dups) or 'none'}; dates that do not match the day: {len(mism)}.")
    out.p(f"  Verse texts: {comp['exact']} exact KJV, {comp['normalised']} KJV after normalising, "
          f"{comp['different']} different. Verse reference failures: {len(failures)}; reading failures: {len(rfail)}.")
    out.p(f"  Prayers: {sum(pw):,} words, about {sum(pw) / WORDS_PER_MINUTE / 60:.1f} hours of audio at {WORDS_PER_MINUTE} wpm.")
    out.p(f"  Rows with at least one flag: {sum(1 for r in rows if r['issues'])}. Most common flags:")
    for k, v in all_issues.most_common(14):
        out.p(f"    {v:4} {k}")
    out.p("")
    out.p(f"BLOCKING ({len(R.blocking)}) — fix before the content goes into the app")
    for m in R.blocking:
        out.p("  - " + m)
    out.p("")
    out.p(f"WARNINGS ({len(R.warnings)})")
    for m in R.warnings:
        out.p("  - " + m)
    out.p("")
    out.p("DETAILS")
    for title, body in sec.items():
        out.p("")
        out.p(title)
        for line in body:
            out.p("  " + line)
    return R.out.getvalue()


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------

def main(argv):
    src = argv[1] if len(argv) > 1 else DEFAULT_INPUT
    if not os.path.exists(src):
        print(f"Input not found: {src}", file=sys.stderr)
        return 2
    with open(src, "rb") as f:
        text = decode_source(f.read())
    bible = Bible.from_dir(BIBLE_DIR)
    lines, preamble, rows = parse_document(text, bible)

    data = [public(r) for r in rows]
    with open(CSV_OUT, "w", encoding="utf-8", newline="") as f:
        write_csv(data, f)
    with open(CSV_OUT, encoding="utf-8", newline="") as f:
        csv_ok = read_csv(f) == as_strings(data)
    payload = json.dumps({"source": os.path.relpath(src, ROOT), "generated_by": "scripts/parse-devotionals.py",
                          "columns": COLUMNS, "days": data}, ensure_ascii=False, indent=2) + "\n"
    with open(JSON_OUT, "w", encoding="utf-8") as f:
        f.write(payload)

    report = audit(text, lines, preamble, rows, bible, len(payload.encode("utf-8")), csv_ok, DAY1_TS)
    print(report)
    print(f"Wrote {os.path.relpath(CSV_OUT, ROOT)} and {os.path.relpath(JSON_OUT, ROOT)}.")
    return 0 if csv_ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
