#!/usr/bin/env python3
"""Convert a USFX Bible (as published by eBible.org) into the app's data files.

    python3 scripts/build-bible.py [path/to/settings.json]

Default settings: data/bible-source.json. Python standard library only.

The settings name the source zip, its SHA-256 checksum, the translation names,
any corrections and the licence notice, so another public-domain translation in
the same USFX format can be swapped in without changing this script. The build
stops if the checksum does not match, or if any check below fails.

Output, all in src/content/bible/:
  index.json         translation info, notice, book names, verses per chapter
  books/<CODE>.json  one file per book, loaded only when the book is opened
  loaders.ts         one lazy import() per book (generated; do not edit)
  NOTICE             licence notes for the About screen

Verse text is copied from the source: Strong's tags, footnotes and other markup
are dropped, words marked as added (italics) are kept as plain text, ¶ marks are
removed and recorded as paragraph starts, Psalm titles are kept apart from
verse 1. Nothing is ever typed in by hand except the listed corrections.
"""
import hashlib
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "content", "bible")

# The 66 books of the Protestant canon, in order. Other books in the source
# (Apocrypha / Deuterocanon) are left out.
CANON = [
    "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI",
    "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SNG",
    "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC",
    "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL",
    "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP",
    "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE", "2PE",
    "1JN", "2JN", "3JN", "JUD", "REV",
]

# Elements whose content is not verse text: footnotes, cross references,
# headers, and the book's table-of-contents entries.
SKIP = {"f", "x", "fig", "toc", "h", "id", "ide", "rem", "periph"}
PILCROW = "¶"


class BuildError(Exception):
    pass


def fail(message):
    raise BuildError(message)


def clean(text):
    return re.sub(r"\s+", " ", text).strip()


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def read_source(settings):
    path = os.path.join(ROOT, settings["source"]["file"])
    actual = sha256(path)
    if actual != settings["source"]["sha256"]:
        fail(f"Checksum mismatch for {path}:\n  expected {settings['source']['sha256']}\n  actual   {actual}")
    with zipfile.ZipFile(path) as z:
        usfx = [n for n in z.namelist() if n.endswith("_usfx.xml")]
        if len(usfx) != 1:
            fail(f"Expected one *_usfx.xml in the zip, found {usfx}")
        root = ET.fromstring(z.read(usfx[0]))
        names = {}
        if "BookNames.xml" in z.namelist():
            for b in ET.fromstring(z.read("BookNames.xml")).iter("book"):
                names[b.get("code")] = b.get("short")
    return root, names


def parse(root):
    """Walk the USFX tree in document order and collect each canonical book."""
    books = {}
    state = {"book": None, "chapter": None, "verse": None, "pending_heading": None}
    buf = []

    def current():
        code = state["book"]
        return books.get(code) if code in CANON else None

    def flush():
        book = current()
        if book is not None and state["verse"] is not None:
            text = clean("".join(buf))
            verses = book["verses"].setdefault(state["chapter"], {})
            key = state["verse"]
            verses[key] = clean(verses.get(key, "") + " " + text) if key in verses else text
        buf.clear()

    def end_book():
        flush()
        book = current()
        if book is not None and state["pending_heading"]:
            book["subscription"] = state["pending_heading"]
        state["pending_heading"] = None

    def walk(el, collecting):
        tag = el.tag
        book = current()
        if tag == "book":
            end_book()
            state.update(book=el.get("id"), chapter=None, verse=None)
            if el.get("id") in CANON:
                books[el.get("id")] = {"verses": {}, "titles": {}, "headings": {}}
        elif tag == "c":
            flush()
            state.update(chapter=int(el.get("id")), verse=None)
        elif tag == "v":
            flush()
            state["verse"] = int(el.get("id"))
            if book is not None and state["pending_heading"]:
                book["headings"].setdefault(state["chapter"], {})[state["verse"]] = state["pending_heading"]
                state["pending_heading"] = None
        elif tag == "ve":
            flush()
            state["verse"] = None

        if tag in SKIP:
            return _tail(el, collecting)
        if tag == "d" and book is not None:
            # Psalm titles: kept apart from verse 1.
            book["titles"][state["chapter"]] = clean("".join(el.itertext()))
            return _tail(el, collecting)
        if tag == "s" and book is not None:
            # Section headings (Psalm 119 letters) and closing notes after the
            # epistles: attached to the next verse, or to the book if none follows.
            state["pending_heading"] = clean("".join(el.itertext()))
            return _tail(el, collecting)

        if el.text and state["verse"] is not None and tag not in ("book", "c", "v", "ve"):
            buf.append(el.text)
        for child in el:
            walk(child, collecting)
        _tail(el, collecting)

    def _tail(el, collecting):
        if el.tail and state["verse"] is not None:
            buf.append(el.tail)

    walk(root, True)
    end_book()
    return books


def apply_corrections(books, corrections):
    applied = []
    for c in corrections:
        chapters = books.get(c["book"], {}).get("verses", {})
        text = chapters.get(c["chapter"], {}).get(c["verse"])
        if text is None:
            fail(f"Correction target not found: {c['book']} {c['chapter']}:{c['verse']}")
        if text.count(c["find"]) != 1:
            fail(f"Correction text {c['find']!r} must occur exactly once in {c['book']} {c['chapter']}:{c['verse']}")
        chapters[c["chapter"]][c["verse"]] = text.replace(c["find"], c["replace"])
        applied.append(c)
    return applied


def build_book(code, raw, name):
    chapters, paragraphs = [], {}
    if sorted(raw["verses"]) != list(range(1, len(raw["verses"]) + 1)):
        fail(f"{code}: chapters are not numbered 1..n")
    for c in range(1, len(raw["verses"]) + 1):
        verses = raw["verses"][c]
        if sorted(verses) != list(range(1, len(verses) + 1)):
            fail(f"{code} {c}: verses are not numbered 1..n")
        texts = []
        for v in range(1, len(verses) + 1):
            text = verses[v]
            if text.startswith(PILCROW):
                paragraphs.setdefault(str(c), []).append(v)
                text = text[len(PILCROW):].strip()
            if PILCROW in text:
                fail(f"{code} {c}:{v}: ¶ in the middle of a verse")
            if not text:
                fail(f"{code} {c}:{v}: empty verse")
            texts.append(text)
        chapters.append(texts)

    book = {"id": code, "name": name, "chapters": chapters}
    if paragraphs:
        book["paragraphs"] = paragraphs
    if raw["titles"]:
        book["titles"] = {str(c): t for c, t in sorted(raw["titles"].items())}
    if raw["headings"]:
        book["headings"] = {
            str(c): {str(v): t for v, t in sorted(h.items())} for c, h in sorted(raw["headings"].items())
        }
    if raw.get("subscription"):
        book["subscription"] = raw["subscription"]
    return book


def write(path, content):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)


def to_json(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"


def main():
    settings_path = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else "data/bible-source.json")
    with open(settings_path, encoding="utf-8") as f:
        settings = json.load(f)

    root, names = read_source(settings)
    books = parse(root)
    missing = [c for c in CANON if c not in books]
    if missing:
        fail(f"Books missing from the source: {missing}")
    corrections = apply_corrections(books, settings.get("corrections", []))

    os.makedirs(os.path.join(OUT, "books"), exist_ok=True)
    for old in os.listdir(os.path.join(OUT, "books")):
        if old.endswith(".json"):
            os.remove(os.path.join(OUT, "books", old))

    index_books = []
    for code in CANON:
        name = names.get(code) or code
        book = build_book(code, books[code], name)
        write(os.path.join(OUT, "books", f"{code}.json"), to_json(book))
        index_books.append({"id": code, "name": name, "verses": [len(ch) for ch in book["chapters"]]})

    source = settings["source"]
    index = {
        "translation": settings["translation"],
        "name": settings["name"],
        "abbreviation": settings["abbreviation"],
        "source": {"url": source["url"], "page": source["page"], "date": source["date"], "sha256": source["sha256"]},
        "notice": settings["notice"],
        "changes": [
            {"book": c["book"], "chapter": c["chapter"], "verse": c["verse"], "find": c["find"],
             "replace": c["replace"], "note": c["note"]}
            for c in corrections
        ],
        "books": index_books,
    }
    write(os.path.join(OUT, "index.json"), json.dumps(index, ensure_ascii=False, indent=2) + "\n")

    loaders = [
        "// Generated by scripts/build-bible.py. Do not edit.",
        "// One lazy import per book: a book's text loads only when it is opened.",
        "",
        "export const BOOK_LOADERS = {",
        *[f"  '{code}': () => import('./books/{code}.json')," for code in CANON],
        "} as const;",
        "",
    ]
    write(os.path.join(OUT, "loaders.ts"), "\n".join(loaders))

    notice = settings["notice"]
    lines = [
        f"{notice['title']}",
        "",
        notice["statement"],
        "",
        notice["credit"],
        "",
        "United Kingdom: " + notice["ukNote"],
        "",
        f"Source: {source['page']} (file dated {source['date']}, SHA-256 {source['sha256']})",
    ]
    if corrections:
        lines += ["", "Changes to the source text:"]
        lines += [f"- {c['book']} {c['chapter']}:{c['verse']}: {c['note']}" for c in corrections]
    write(os.path.join(OUT, "NOTICE"), "\n".join(lines) + "\n")

    total = sum(sum(b["verses"]) for b in index_books)
    chapters = sum(len(b["verses"]) for b in index_books)
    print(f"{settings['abbreviation']}: {len(index_books)} books, {chapters} chapters, {total} verses")


if __name__ == "__main__":
    try:
        main()
    except BuildError as e:
        sys.exit(f"build-bible: {e}")
