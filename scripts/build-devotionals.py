#!/usr/bin/env python3
"""Build the app's devotional data from the ministry's text export.

    python3 scripts/build-devotionals.py        (or: npm run content)

Python standard library only. No network. The document is never edited: our
own fixes live in data/content/corrections.json, and everything else is done
by the rules below. Reads:

  data/content/devotionals-2027.txt     the Google Doc exported as plain text
  data/content/corrections.json         our corrections (see CORRECTIONS below)
  src/content/bible/                    the bundled KJV

Writes src/content/devotionals/devotionals-2027.json (generated; never edit it
by hand) and prints a report. Exits with an error, writing nothing, when a
blocking problem has no correction.

The steps, in order:
  1. "source" corrections, on one day's lines of the text export
  2. parse (scripts/parse-devotionals.py)
  3. "parsed" corrections (the default stage), on the parsed fields
  4. clean-up: hidden characters, spacing, a missing space after a full stop,
     letter-less paragraphs, self-reflection numbering, curly quotes, ALL-CAPS
     titles to title case, every reference rebuilt in one house style
  5. "final" corrections, on the cleaned fields
  6. KJV text for every verse reference, from the bundled Bible
  7. validation, then output

CORRECTIONS: a JSON list of
  {"day": 121, "field": "verse_reference", "old": "...", "new": "...",
   "stage": "parsed", "note": "why"}
"old" must occur exactly once in that day's field, as whole words at its
edges ("STRENGT" does not match inside "STRENGTH"). Found once: applied. Not
found: "correction no longer needed" (the document was fixed) and the build
carries on. Found more than once: the build stops (ambiguous). An empty "old"
means "the field is empty now". Field "source" (stage "source" only) is the
day's own lines of the text export, joined with newlines.
"""
import hashlib
import importlib.util
import json
import os
import re
import sys
from collections import OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "data", "content", "devotionals-2027.txt")
CORRECTIONS = os.path.join(ROOT, "data", "content", "corrections.json")
BIBLE_DIR = os.path.join(ROOT, "src", "content", "bible")
OUTPUT = os.path.join(ROOT, "src", "content", "devotionals", "devotionals-2027.json")

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__
_spec = importlib.util.spec_from_file_location(
    "parse_devotionals", os.path.join(ROOT, "scripts", "parse-devotionals.py"))
parser = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(parser)

YEAR = 2027
DAYS = 365
STAGES = ("source", "parsed", "final")
TEXT_FIELDS = ("title", "weekly_theme", "verse_label", "verse_reference", "verse_text_as_written",
               "reading_reference", "reflection", "self_reflection", "prayer")
PARAGRAPH_FIELDS = ("reflection", "self_reflection", "prayer")
SEP = parser.PARA_SEP


class BuildError(Exception):
    pass


# --------------------------------------------------------------------------
# Corrections
# --------------------------------------------------------------------------

def load_corrections(raw: str):
    """Parse and check corrections.json. Raises BuildError on a bad entry."""
    data = json.loads(raw)
    if not isinstance(data, list):
        raise BuildError("corrections.json must be a list")
    out = []
    for i, c in enumerate(data):
        where = f"correction {i + 1}"
        if not isinstance(c, dict):
            raise BuildError(f"{where}: not an object")
        unknown = set(c) - {"day", "field", "old", "new", "stage", "note"}
        if unknown:
            raise BuildError(f"{where}: unknown keys {sorted(unknown)}")
        stage = c.get("stage", "parsed")
        if stage not in STAGES:
            raise BuildError(f"{where}: stage must be one of {STAGES}")
        if not isinstance(c.get("day"), int) or not 1 <= c["day"] <= DAYS:
            raise BuildError(f"{where}: day must be 1-{DAYS}")
        field = c.get("field")
        if (stage == "source") != (field == "source"):
            raise BuildError(f"{where}: field 'source' goes with stage 'source' and only there")
        if field != "source" and field not in TEXT_FIELDS:
            raise BuildError(f"{where}: unknown field {field!r}")
        if not isinstance(c.get("old"), str) or not isinstance(c.get("new"), str):
            raise BuildError(f"{where}: old and new must be text")
        if c["old"] == c["new"]:
            raise BuildError(f"{where}: old and new are the same")
        out.append({**c, "stage": stage})
    return out


def _pattern(old: str):
    """old as a regex that matches whole words at its edges: the typo
    'STRENGT' must not match inside 'STRENGTH' once the document is fixed."""
    left = r"(?<![A-Za-z0-9])" if re.match(r"[A-Za-z0-9]", old) else ""
    right = r"(?![A-Za-z0-9])" if re.search(r"[A-Za-z0-9]$", old) else ""
    return re.compile(left + re.escape(old) + right)


def apply_correction(text: str, old: str, new: str):
    """(new text, status): 'applied', 'no longer needed' or 'ambiguous'."""
    if old == "":
        return (new, "applied") if text == "" else (text, "no longer needed")
    matches = list(_pattern(old).finditer(text))
    if len(matches) == 1:
        m = matches[0]
        return text[:m.start()] + new + text[m.end():], "applied"
    if not matches:
        return text, "no longer needed"
    return text, "ambiguous"


def describe(c) -> str:
    def cut(s):
        s = s.replace("\n", "⏎")
        return s if len(s) <= 60 else s[:59] + "…"
    return f"Day {c['day']} {c['stage']}/{c['field']}: '{cut(c['old'])}' -> '{cut(c['new'])}'"


# --------------------------------------------------------------------------
# Clean-up rules (pure)
# --------------------------------------------------------------------------

_INVISIBLE = parser._INVISIBLE_RE
_SMALL_WORDS = {"a", "an", "the", "and", "but", "or", "nor", "for", "of", "in", "on", "at",
                "to", "by", "with", "as", "from"}
# Only a hyphen or dash with a space on at least one side separates a title
# from a person's name ("WORDS- HANNAH"); "SELF-CONTROL" and "EBED-MELECH" stay.
_TITLE_SEPARATOR = re.compile(r"\s*[-–—]\s+|\s+[-–—]\s*")
# "stay.It": two lower-case letters, a full stop, then a capitalised word.
_MISSING_SPACE = re.compile(r"(?<=[a-z]{2}[.?!])(?=[A-Z][a-z])")


def tidy_spacing(text: str) -> str:
    """Hidden characters out, NBSP to space, single spaces, trimmed."""
    text = _INVISIBLE.sub("", text).replace(" ", " ")
    return re.sub(r"[ \t]{2,}", " ", text).strip()


def fix_missing_spaces(text: str):
    """('stay. It', [(before, after), ...]) for every 'stay.It' found."""
    fixes = []
    for m in _MISSING_SPACE.finditer(text):
        left = text[max(0, m.start() - 20):m.start()]
        right = text[m.start():m.start() + 20]
        fixes.append((left.split(" ", 1)[-1] if " " in left else left,
                      right.rsplit(" ", 1)[0] if " " in right else right))
    return _MISSING_SPACE.sub(" ", text), fixes


def strip_numbering(text: str) -> str:
    """'1. What…' -> 'What…'."""
    return re.sub(r"^\s*\d{1,2}[.)]\s+", "", text)


def curly_quotes(text: str) -> str:
    """Straight quotes and apostrophes to curly ones; curly ones are kept."""
    out = []
    for i, ch in enumerate(text):
        prev = text[i - 1] if i else ""
        nxt = text[i + 1] if i + 1 < len(text) else ""
        opening = prev == "" or prev.isspace() or prev in "([{“‘—–-/"
        if ch == '"':
            out.append("“" if opening else "”")
        elif ch == "'":
            if prev.isalnum() and nxt.isalnum():
                out.append("’")              # don't, God's
            elif opening and nxt.isalnum():
                out.append("‘")              # opening single quote
            else:
                out.append("’")              # closing quote, parents'
        else:
            out.append(ch)
    return "".join(out)


def unbalanced_quotes(text: str) -> bool:
    return text.count("“") != text.count("”")


def title_case_word(word: str, first: bool) -> str:
    """'GOD'S' -> 'God's', 'EBED-MELECH' -> 'Ebed-Melech', 'OF' -> 'of'."""
    m = re.match(r"^([^A-Za-z]*)(.*?)([^A-Za-z]*)$", word)
    lead, core, trail = m.groups()
    if not core:
        return word
    if not first and core.lower() in _SMALL_WORDS:
        return lead + core.lower() + trail
    parts = re.split(r"(-)", core)
    cased = []
    for p in parts:
        if p == "-" or not p:
            cased.append(p)
        elif p.upper() == "I":
            cased.append("I")
        else:
            # Letters after an apostrophe stay lower: God's, Don't.
            cased.append(p[0].upper() + p[1:].lower())
    return lead + "".join(cased) + trail


def clean_title(title: str) -> str:
    """Spacing tidied; an ALL-CAPS title becomes title case; separators ' – '."""
    title = tidy_spacing(title)
    if title == title.upper() and re.search(r"[A-Z]", title):
        segments = _TITLE_SEPARATOR.split(title)
        out = []
        for seg in segments:
            words = seg.split(" ")
            new, start = [], True
            for w in words:
                new.append(title_case_word(w, start))
                # A word after a colon starts afresh ("Truth: Huldah").
                start = w.endswith(":")
            out.append(" ".join(new))
        title = " – ".join(out)
    else:
        title = _TITLE_SEPARATOR.sub(" – ", title)
    return curly_quotes(title)


# References ------------------------------------------------------------------

def display_book(book_id: str, bible) -> str:
    return "Psalm" if book_id == "PSA" else bible.name(book_id)


def format_passages(spans, bible, written: str = "") -> str:
    """House style: 'Luke 22:39–46', 'Jonah 1:1–3; 2:1–10', 'Luke 1:5–25, 57–66',
    'Psalm 73', 'Genesis 1–2', 'John 1:50–2:2', with an en dash."""
    out = []
    prev = None
    for book, c1, v1, c2, v2 in spans:
        # Shown as a whole chapter only when written that way ("Psalm 73"),
        # never when the verses were spelt out ("Jonah 2:1-10").
        whole = ":" not in written and v1 == 1 and v2 == bible.verses_in(book, c2)
        if whole and c1 == c2:
            body = f"{c1}"
        elif whole:
            body = f"{c1}–{c2}"
        elif c1 != c2:
            body = f"{c1}:{v1}–{c2}:{v2}"
        else:
            body = f"{c1}:{v1}" + (f"–{v2}" if v2 != v1 else "")
        if prev and prev[0] == book and prev[1] == c1 and not whole and ":" in prev[2] and c1 == c2:
            # Same chapter again: "Luke 1:5–25, 57–66".
            out.append(", " + (f"{v1}" + (f"–{v2}" if v2 != v1 else "")))
        elif prev and prev[0] == book:
            out.append("; " + body)
        else:
            out.append(("; " if out else "") + f"{display_book(book, bible)} {body}")
        prev = (book, c2, body)
    return "".join(out)


def passages_json(spans):
    """Spans as the app's Passage objects."""
    out = []
    for book, c1, v1, c2, v2 in spans:
        p = {"book": book, "chapter": c1, "verse": v1}
        if c2 != c1:
            p["endChapter"] = c2
        if (c2, v2) != (c1, v1):
            p["endVerse"] = v2
        out.append(p)
    return out


# --------------------------------------------------------------------------
# The build
# --------------------------------------------------------------------------

class Report:
    def __init__(self):
        self.corrections, self.titles, self.spaces, self.dropped = [], [], [], []
        self.warnings, self.blocking = [], []


def build(source_text: str, corrections, bible):
    """(days for the app, Report). Pure apart from reading the Bible."""
    rep = Report()
    lines = source_text.split("\n")
    _, blocks = parser.split_days(lines)
    hint = 0
    rows = []
    for b in blocks:
        r = parser.parse_block(b, bible, sequence_hint=hint + 1)
        rows.append(r)
        hint = r["day_number"] if isinstance(r["day_number"], int) else hint + 1

    by_stage = {s: [c for c in corrections if c["stage"] == s] for s in STAGES}
    emptied_readings = set()

    def record(c, status):
        rep.corrections.append((describe(c), status))
        if status == "ambiguous":
            rep.blocking.append(f"{describe(c)}: old text found more than once")

    # 1. Source corrections: edit one day's lines, then parse that day again.
    index = {r["day_number"]: i for i, r in enumerate(rows) if isinstance(r["day_number"], int)}
    for c in by_stage["source"]:
        i = index.get(c["day"])
        if i is None:
            record(c, "no longer needed")
            continue
        start = blocks[i][0][0]
        text = "\n".join(l for _, l in blocks[i])
        new, status = apply_correction(text, c["old"], c["new"])
        record(c, status)
        if status == "applied":
            blocks[i] = [(start + k, l) for k, l in enumerate(new.split("\n"))]
            rows[i] = parser.parse_block(blocks[i], bible, sequence_hint=c["day"])

    for r in rows:
        if "could not parse" in r["issues"]:
            reasons = [x for x in r["issues"].split("; ") if x.startswith("could not parse")]
            rep.blocking.append(f"Day {r['day_number'] or '?'}: " + "; ".join(reasons))
    numbers = [r["day_number"] for r in rows]
    if numbers != list(range(1, DAYS + 1)):
        rep.blocking.append(f"expected days 1-{DAYS} in order, found {len(numbers)} days: "
                            f"{parser.ranges([n for n in numbers if isinstance(n, int)])}")
    fields = {r["day_number"]: {f: r.get(f, "") for f in TEXT_FIELDS} for r in rows
              if isinstance(r["day_number"], int)}

    def apply_stage(stage):
        for c in by_stage[stage]:
            f = fields.get(c["day"])
            if f is None:
                record(c, "no longer needed")
                continue
            new, status = apply_correction(f[c["field"]], c["old"], c["new"])
            record(c, status)
            if status == "applied":
                f[c["field"]] = new
                if c["field"] == "reading_reference" and new == "":
                    emptied_readings.add(c["day"])

    # 3. Parsed-stage corrections.
    apply_stage("parsed")

    # 4. Clean-up.
    for day, f in fields.items():
        before = f["title"]
        f["title"] = clean_title(f["title"])
        if before == before.upper() and re.search(r"[A-Z]", before):
            rep.titles.append((day, tidy_spacing(before), f["title"]))
        for key in ("weekly_theme", "verse_label"):
            f[key] = curly_quotes(tidy_spacing(f[key]))
        for key in PARAGRAPH_FIELDS:
            paras = []
            for para in f[key].split(SEP) if f[key] else []:
                para = tidy_spacing(para)
                if not re.search(r"[A-Za-z0-9]", para):
                    if para:
                        rep.dropped.append((day, key, para))
                    continue
                para, fixes = fix_missing_spaces(para)
                for left, right in fixes:
                    rep.spaces.append((day, key, f"{left}{right}", f"{left} {right}"))
                if key == "self_reflection":
                    para = strip_numbering(para)
                para = curly_quotes(para)
                if unbalanced_quotes(para):
                    rep.warnings.append(f"Day {day} {key}: unbalanced quotes in '{para[:60]}…'")
                paras.append(para)
            f[key] = paras

    # 5. Final-stage corrections (titles only make sense here, but any text
    #    field is allowed; paragraph fields are matched paragraph by paragraph).
    for c in by_stage["final"]:
        f = fields.get(c["day"])
        if f is None:
            record(c, "no longer needed")
            continue
        value = f[c["field"]]
        joined = SEP.join(value) if isinstance(value, list) else value
        new, status = apply_correction(joined, c["old"], c["new"])
        record(c, status)
        if status == "applied":
            f[c["field"]] = new.split(SEP) if isinstance(value, list) else new

    # The title report shows what ships, after the final-stage corrections.
    rep.titles = [(day, before, fields[day]["title"]) for day, before, _ in rep.titles]

    # 6. References and KJV text; 7. validation.
    days = []
    for day in sorted(fields):
        f = fields[day]
        entry = OrderedDict(day=day, title=f["title"])
        if not f["title"]:
            rep.blocking.append(f"Day {day}: empty title")

        spans, problems, _ = parser.parse_passage(f["verse_reference"], bible) \
            if f["verse_reference"] else ([], ["no verse reference"], [])
        if problems or not spans:
            rep.blocking.append(f"Day {day}: verse reference '{f['verse_reference']}': "
                                + "; ".join(problems or ["not found"]))
            verse = None
        else:
            verse = OrderedDict(reference=format_passages(spans, bible, f["verse_reference"]),
                                text=parser.kjv_text(spans, bible),
                                passages=passages_json(spans))
            if f["verse_label"]:
                verse["label"] = f["verse_label"]
        entry["verse"] = verse

        if f["reading_reference"]:
            spans, problems, _ = parser.parse_passage(f["reading_reference"], bible)
            if problems or not spans:
                rep.blocking.append(f"Day {day}: reading '{f['reading_reference']}': "
                                    + "; ".join(problems or ["not found"]))
                entry["reading"] = None
            else:
                entry["reading"] = OrderedDict(reference=format_passages(spans, bible, f["reading_reference"]),
                                               passages=passages_json(spans))
        else:
            entry["reading"] = None
            if day not in emptied_readings:
                rep.blocking.append(f"Day {day}: no Bible reading and no correction for it")
            else:
                rep.warnings.append(f"Day {day}: reading hidden until it is supplied (corrections.json)")

        entry["reflection"] = f["reflection"]
        entry["selfReflection"] = f["self_reflection"]
        entry["prayer"] = f["prayer"]
        for key, label in (("reflection", "reflection"), ("prayer", "prayer")):
            if not f[key]:
                rep.blocking.append(f"Day {day}: empty {label}")
        if not f["self_reflection"] and day > 5:
            rep.warnings.append(f"Day {day}: no self-reflection")
        if f["weekly_theme"]:
            entry["weeklyTheme"] = f["weekly_theme"]

        for key, value in entry.items():
            for text in strings_in(value):
                if _INVISIBLE.search(text):
                    rep.warnings.append(f"Day {day} {key}: hidden characters left")
                if re.search(r"[\"']", text):
                    rep.warnings.append(f"Day {day} {key}: straight quote left")
        days.append(entry)
    return days, rep


def strings_in(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for v in value.values():
            yield from strings_in(v)
    elif isinstance(value, list):
        for v in value:
            yield from strings_in(v)


def render(days, source_sha256: str) -> str:
    """The output file: one day per line, so a change shows as a one-line diff."""
    head = json.dumps(OrderedDict(
        year=YEAR,
        source=OrderedDict(file="data/content/devotionals-2027.txt", sha256=source_sha256),
        generatedBy="scripts/build-devotionals.py (do not edit; run npm run content)",
    ), ensure_ascii=False)[:-1]
    body = ",\n".join("    " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) for d in days)
    return f"{head}, \"days\": [\n{body}\n]}}\n"


def longest(days):
    def size(d, key):
        v = d[key]
        return len(SEP.join(v)) if isinstance(v, list) else len(v)
    out = {}
    out["title"] = max(((len(d["title"]), d["day"], d["title"]) for d in days))
    out["verse"] = max(((len(d["verse"]["text"]), d["day"], d["verse"]["reference"]) for d in days if d["verse"]))
    out["reflection"] = max(((size(d, "reflection"), d["day"], f"{len(d['reflection'])} paragraphs") for d in days))
    out["prayer"] = max(((size(d, "prayer"), d["day"], f"{len(d['prayer'])} paragraphs") for d in days))
    return out


def main(argv):
    if not os.path.exists(SOURCE):
        print(f"Source not found: {SOURCE}", file=sys.stderr)
        return 2
    with open(SOURCE, "rb") as fh:
        raw = fh.read()
    text = parser.decode_source(raw)
    with open(CORRECTIONS, encoding="utf-8") as fh:
        corrections = load_corrections(fh.read())
    bible = parser.Bible.from_dir(BIBLE_DIR)
    days, rep = build(text, corrections, bible)

    print("CORRECTIONS")
    for d, status in rep.corrections:
        print(f"  {status:17} {d}" if status != "no longer needed" else f"  correction no longer needed: {d}")
    print(f"\nTITLES ({len(rep.titles)} converted from capitals)")
    for day, before, after in rep.titles:
        print(f"  Day {day}: {before} -> {after}")
    print(f"\nMISSING SPACE AFTER A FULL STOP ({len(rep.spaces)} fixed)")
    for day, key, before, after in rep.spaces:
        print(f"  Day {day} {key}: '{before}' -> '{after}'")
    print(f"\nPARAGRAPHS DROPPED (no letters) ({len(rep.dropped)})")
    for day, key, para in rep.dropped:
        print(f"  Day {day} {key}: {para!r}")
    print(f"\nWARNINGS ({len(rep.warnings)})")
    for w in rep.warnings:
        print("  " + w)
    if rep.blocking:
        print(f"\nBLOCKING ({len(rep.blocking)}): nothing written", file=sys.stderr)
        for b in rep.blocking:
            print("  " + b, file=sys.stderr)
        return 1
    out = render(days, hashlib.sha256(raw).hexdigest())
    json.loads(out)  # must parse
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as fh:
        fh.write(out)
    print("\nLONGEST")
    for k, (n, day, extra) in longest(days).items():
        print(f"  {k}: Day {day}, {n} characters ({extra})")
    print(f"\nWrote {os.path.relpath(OUTPUT, ROOT)} ({len(out.encode('utf-8')):,} bytes, {len(days)} days).")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv))
    except BuildError as e:
        print(f"corrections.json: {e}", file=sys.stderr)
        sys.exit(1)
