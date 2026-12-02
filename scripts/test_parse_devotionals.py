"""Tests for the pure parts of parse-devotionals.py.

    python3 -B -m unittest discover -s scripts -p 'test_*.py'

Uses a tiny made-up Bible so the tests do not depend on the bundled KJV.
"""

import csv
import datetime as dt
import importlib.util
import io
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__

_spec = importlib.util.spec_from_file_location(
    "parse_devotionals", Path(__file__).with_name("parse-devotionals.py")
)
p = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(p)

# A small Bible: verse text is "<book> c:v" so lookups are easy to check.
INDEX = {"books": [
    {"id": "PSA", "name": "Psalms", "verses": [6, 12, 8]},
    {"id": "LUK", "name": "Luke", "verses": [80, 52, 38]},
    {"id": "JHN", "name": "John", "verses": [51, 25, 36]},
    {"id": "1CO", "name": "1 Corinthians", "verses": [31, 16]},
    {"id": "2CO", "name": "2 Corinthians", "verses": [24]},
    {"id": "2KI", "name": "2 Kings", "verses": [18, 25, 27, 44]},
    {"id": "PHP", "name": "Philippians", "verses": [30]},
    {"id": "PHM", "name": "Philemon", "verses": [25]},
    {"id": "JUD", "name": "Jude", "verses": [25]},
]}


def fake_load(book_id):
    counts = next(b["verses"] for b in INDEX["books"] if b["id"] == book_id)
    return [[f"{book_id} {c}:{v}" for v in range(1, n + 1)] for c, n in enumerate(counts, 1)]


BIBLE = p.Bible(INDEX, fake_load)


class Decode(unittest.TestCase):
    def test_bom_and_crlf(self):
        raw = "\ufeffLine one\r\nLine two\r\n".encode("utf-8")
        self.assertEqual(p.decode_source(raw), "Line one\nLine two\n")


class Dates(unittest.TestCase):
    def check(self, line, date, variants=()):
        got = p.parse_date_line(line)
        self.assertIsNotNone(got, line)
        self.assertEqual(got[0], date)
        for v in variants:
            self.assertIn(v, got[1], line)
        return got

    def test_house_style_has_no_variant(self):
        got = self.check("1 Jan 2027", dt.date(2027, 1, 1))
        self.assertEqual(got[1], [])

    def test_variants_are_named(self):
        self.check("21Jan 2027", dt.date(2027, 1, 21), ["no space before month"])
        self.check("24 Feb, 2027", dt.date(2027, 2, 24), ["comma after month"])
        self.check("1, August 2027", dt.date(2027, 8, 1), ["comma after day", "full month name"])
        self.check("Mar 3, 2027", dt.date(2027, 3, 3), ["month before day"])
        self.check("June 2, 2027", dt.date(2027, 6, 2), ["month before day", "full month name"])
        self.check("20 May,, 2027", dt.date(2027, 5, 20), ["double comma"])
        self.check("5 Feb  2027", dt.date(2027, 2, 5), ["double space"])
        self.check("01 July 2027 ", dt.date(2027, 7, 1), ["leading zero", "stray spaces or hidden characters"])
        self.check("31 DECEMBER 2027", dt.date(2027, 12, 31), ["month not in title case"])
        self.check("3 May 3, 2027", dt.date(2027, 5, 3), ["day number written twice"])

    def test_conflicting_or_impossible_dates_are_not_guessed(self):
        self.assertIsNone(p.parse_date_line("3 May 4, 2027")[0])
        self.assertIsNone(p.parse_date_line("31 Feb 2027")[0])

    def test_title_on_the_same_line(self):
        date, _, rest = p.parse_date_line("1 Jan 2027 Day 1: God Is Still Working")
        self.assertEqual(date, dt.date(2027, 1, 1))
        self.assertEqual(rest, "Day 1: God Is Still Working")

    def test_not_a_date(self):
        for line in ("Day 4: You Can Rise Again", "Luke 22:42", "Prayer", "12 men followed"):
            self.assertIsNone(p.parse_date_line(line), line)

    def test_expected_date(self):
        self.assertEqual(p.expected_date(1), dt.date(2027, 1, 1))
        self.assertEqual(p.expected_date(365), dt.date(2027, 12, 31))
        self.assertEqual(p.day_for_date(dt.date(2027, 8, 7)), 219)

    def test_date_shape(self):
        self.assertEqual(p.date_shape("24 Feb, 2027"), "D Mon, YYYY")
        self.assertEqual(p.date_shape("June 2, 2027"), "Month D, YYYY")
        self.assertEqual(p.date_shape("31 DECEMBER 2027"), "D MONTH YYYY")


class Headings(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(p.parse_heading("Day 21: When You Have to Surrender the Outcome"),
                         (21, "When You Have to Surrender the Outcome", []))

    def test_variants(self):
        n, title, v = p.parse_heading("DAY 224:STAYING CONNECTED")
        self.assertEqual((n, title), (224, "STAYING CONNECTED"))
        self.assertIn("heading in capitals", v)
        self.assertIn("no space after colon", v)

    def test_not_a_heading(self):
        self.assertIsNone(p.parse_heading("RESPONDING WITH RESTRAINT - MALCHUS"))
        self.assertIsNone(p.parse_heading("Today, remember"))


class Labels(unittest.TestCase):
    def test_labels(self):
        self.assertEqual(p.parse_label("Bible Reading:"), ("reading", "Bible Reading", ""))
        self.assertEqual(p.parse_label("Bible Reading: Luke 22:39–46"),
                         ("reading", "Bible Reading", "Luke 22:39–46"))
        self.assertEqual(p.parse_label(" Prayer "), ("prayer", "Prayer", ""))
        self.assertEqual(p.parse_label("Practical Self-Reflection")[0], "self_reflection")
        self.assertEqual(p.parse_label("Memory Verse: Acts 2:42")[0], "verse")

    def test_sentences_are_not_labels(self):
        self.assertIsNone(p.parse_label("Prayer is not only about asking."))
        self.assertIsNone(p.parse_label("Prayer for others should not replace help."))


class References(unittest.TestCase):
    def spans(self, text):
        spans, problems, notes = p.parse_passage(text, BIBLE)
        return spans, problems, notes

    def test_single_verse_and_ranges(self):
        self.assertEqual(self.spans("Luke 22:42")[1], ["Luke has no chapter 22"])
        self.assertEqual(self.spans("Luke 2:42")[0], [("LUK", 2, 42, 2, 42)])
        self.assertEqual(self.spans("Luke 2:39-46")[0], [("LUK", 2, 39, 2, 46)])
        spans, problems, notes = self.spans("Luke 2:39–46")
        self.assertEqual(spans, [("LUK", 2, 39, 2, 46)])
        self.assertIn("en dash in range", notes)

    def test_numbered_books_and_abbreviations(self):
        self.assertEqual(self.spans("1 Corinthians 2:9")[0], [("1CO", 2, 9, 2, 9)])
        self.assertEqual(self.spans("1 Cor 2:9")[0], [("1CO", 2, 9, 2, 9)])
        self.assertEqual(self.spans("Ps 3:1")[0], [("PSA", 3, 1, 3, 1)])
        self.assertEqual(self.spans("Psalm 3")[0], [("PSA", 3, 1, 3, 8)])
        self.assertEqual(self.spans("Phil 1:3")[0], [("PHP", 1, 3, 1, 3)])

    def test_roman_numerals_and_translation(self):
        spans, problems, notes = self.spans("II Kings 4:9-10 NKJV")
        self.assertEqual(spans, [("2KI", 4, 9, 4, 10)])
        self.assertIn("translation named: NKJV", notes)
        self.assertIn("Roman numeral book number", notes)

    def test_hidden_characters(self):
        spans, _, _ = self.spans("\u202d\u202dJohn\u202c \u202d3\u202c:\u202d16\u202c")
        self.assertEqual(spans, [("JHN", 3, 16, 3, 16)])

    def test_more_than_one_passage(self):
        self.assertEqual(self.spans("Luke 1:5-25, 57-66")[0],
                         [("LUK", 1, 5, 1, 25), ("LUK", 1, 57, 1, 66)])
        self.assertEqual(self.spans("John 1:1-3; Luke 2:1")[0],
                         [("JHN", 1, 1, 1, 3), ("LUK", 2, 1, 2, 1)])
        self.assertEqual(self.spans("John 1:1; 2:3")[0],
                         [("JHN", 1, 1, 1, 1), ("JHN", 2, 3, 2, 3)])

    def test_cross_chapter_and_one_chapter_books(self):
        self.assertEqual(self.spans("John 1:50-2:2")[0], [("JHN", 1, 50, 2, 2)])
        self.assertEqual(self.spans("Jude 3-5")[0], [("JUD", 1, 3, 1, 5)])

    def test_failures(self):
        self.assertIn("unknown book 'Corinthians'", self.spans("Corinthians 10:31")[1])
        self.assertEqual(self.spans("John 3:40")[1], ["John 3 has no verse 40"])
        self.assertTrue(self.spans("John 3:30-40")[1][0].startswith("runs past end of chapter"))
        self.assertTrue(self.spans("Luke 3:18-2")[1][0].startswith("range ends before it starts"))

    def test_space_around_dash(self):
        spans, _, notes = self.spans("John 3:1- 4")
        self.assertEqual(spans, [("JHN", 3, 1, 3, 4)])
        self.assertIn("space around dash", notes)

    def test_kjv_text_and_count(self):
        spans, _, _ = self.spans("John 1:50-2:1")
        self.assertEqual(p.kjv_text(spans, BIBLE), "JHN 1:50 JHN 1:51 JHN 2:1")
        self.assertEqual(p.verse_count(spans, BIBLE), 3)

    def test_reference_lines(self):
        self.assertTrue(p.looks_like_reference("Luke 22:42", BIBLE))
        self.assertTrue(p.looks_like_reference(" Psalms 3:1 NKJV", BIBLE))
        self.assertFalse(p.looks_like_reference("“Luke 2:1 says”", BIBLE))
        self.assertFalse(p.looks_like_reference("Corinthians 10:31", BIBLE))
        self.assertTrue(p.reference_shaped("Corinthians 10:31"))


class VerseComparison(unittest.TestCase):
    def test_exact_normalised_different(self):
        kjv = "Jesus wept."
        self.assertEqual(p.compare_verse("“Jesus wept.”", kjv)[0], "exact")
        self.assertEqual(p.compare_verse("\"JESUS  wept.\"", kjv)[0], "normalised")
        self.assertEqual(p.compare_verse("“Jesus cried.”", kjv)[0], "different")
        self.assertEqual(p.compare_verse("", kjv)[0], None)


def doc(*days):
    return "\n".join(["LADIES AFLAME 2027 DEVOTIONAL"] + [l for d in days for l in d])


DAY_ONE = [
    "1 Jan 2027", "Day 1: A Title", "", "John 1:3", "“Words.”",
    "Bible Reading:", "Luke 2:1-3", "Devotional Reflection", "Para one.", "", "Para two.",
    "Practical Self-Reflection", "Question one?", "Question two?",
    "Prayer", "Father, help me.", "In Jesus’ name, Amen.",
]


class Blocks(unittest.TestCase):
    def parse(self, *days):
        return p.parse_document(doc(*days), BIBLE)[2]

    def test_a_regular_day(self):
        (r,) = self.parse(DAY_ONE)
        self.assertEqual(r["day_number"], 1)
        self.assertEqual(r["date"], "2027-01-01")
        self.assertEqual(r["title"], "A Title")
        self.assertEqual(r["verse_reference"], "John 1:3")
        self.assertEqual(r["verse_text_as_written"], "“Words.”")
        self.assertEqual(r["kjv_text"], "JHN 1:3")
        self.assertEqual(r["reading_reference"], "Luke 2:1-3")
        self.assertEqual(r["reflection"], "Para one.\n\nPara two.")
        self.assertEqual(r["self_reflection"], "Question one?\n\nQuestion two?")
        self.assertEqual(r["prayer"], "Father, help me.\n\nIn Jesus’ name, Amen.")
        self.assertIn("verse differs from KJV", r["issues"])
        self.assertNotIn("could not parse", r["issues"])

    def test_inline_reading_date_and_title_together_and_no_self_reflection(self):
        day = ["2 Jan 2027 Day 2: Second", "Luke 2:1", "“x”", "Bible Reading: John 1:1–3",
               "Devotional Reflection", "Text.", "Prayer", "Lord, amen."]
        (_, r) = self.parse(DAY_ONE, day)
        self.assertEqual((r["day_number"], r["title"]), (2, "Second"))
        self.assertEqual(r["reading_reference"], "John 1:1–3")
        self.assertIn("date and title on one line", r["issues"])
        self.assertIn("no self-reflection section", r["issues"])
        self.assertIn("prayer ending differs", r["issues"])
        self.assertNotIn("prayer does not end with Amen", r["issues"])

    def test_title_without_day_label_takes_number_from_date(self):
        day = ["2 Jan 2027", "RESPONDING WITH RESTRAINT", "John 1:1", "“x”", "Bible Reading",
               "Luke 1:1", "Devotional Reflection", "Text.", "Prayer", "Amen."]
        (_, r) = self.parse(DAY_ONE, day)
        self.assertEqual(r["day_number"], 2)
        self.assertEqual(r["title"], "RESPONDING WITH RESTRAINT")
        self.assertIn("no 'Day N' label", r["issues"])

    def test_date_mismatch(self):
        day = list(DAY_ONE)
        day[0] = "5 Jan 2027"
        (r,) = self.parse(day)
        self.assertIn("date mismatch", r["issues"])

    def test_unclear_day_is_not_guessed(self):
        day = ["1 Jan 2027", "Day 1: T", "John 1:1", "“x”", "Bible Reading", "“verse text”",
               "Bible Reading", "Luke 1:1", "Devotional Reflection", "Text.", "Prayer", "Amen."]
        (r,) = self.parse(day)
        self.assertIn("could not parse: repeated section (reading)", r["issues"])
        for key in ("reading_reference", "reflection", "self_reflection", "prayer"):
            self.assertEqual(r[key], "")

    def test_label_written_twice_with_nothing_between(self):
        day = DAY_ONE[:14] + ["Prayer", "", "Prayer "] + DAY_ONE[15:]
        (r,) = self.parse(day)
        self.assertIn("'Prayer' label written twice", r["issues"])
        self.assertEqual(r["prayer"], "Father, help me.\n\nIn Jesus’ name, Amen.")

    def test_missing_amen_and_page_header(self):
        day = DAY_ONE[:-1] + ["Ladies Aflame Devotional | January 2027"]
        (r,) = self.parse(day)
        self.assertIn("prayer does not end with Amen", r["issues"])
        self.assertIn("page header inside day", r["issues"])
        self.assertNotIn("Ladies Aflame", r["prayer"])

    def test_verse_label_and_weekly_theme_columns(self):
        day = ["1 Jan 2027", "Day 1: A Title", "Weekly Theme: The Word", "Memory Verse",
               "John 1:3", "“Words.”"] + DAY_ONE[5:]
        (r,) = self.parse(day)
        self.assertEqual(r["weekly_theme"], "The Word")
        self.assertEqual(r["verse_label"], "Memory Verse")
        self.assertEqual(r["verse_reference"], "John 1:3")
        self.assertEqual(r["verse_text_as_written"], "“Words.”")
        inline = ["1 Jan 2027", "Day 1: A Title", "MAIN SCRIPTURE: John 1:3", "“Words.”"] + DAY_ONE[5:]
        (r,) = self.parse(inline)
        self.assertEqual(r["verse_label"], "Main Scripture")
        self.assertEqual(r["verse_reference"], "John 1:3")

    def test_no_label_or_theme_means_empty_cells(self):
        (r,) = self.parse(DAY_ONE)
        self.assertEqual((r["verse_label"], r["weekly_theme"]), ("", ""))

    def test_text_before_day_one_is_preamble(self):
        lines, preamble, rows = p.parse_document(doc(DAY_ONE), BIBLE)
        self.assertEqual([l for _, l in preamble], ["LADIES AFLAME 2027 DEVOTIONAL"])


class CsvRoundTrip(unittest.TestCase):
    def test_reading_back_gives_the_same_data(self):
        rows = p.parse_document(doc(DAY_ONE), BIBLE)[2]
        rows[0]["title"] = 'Quotes "inside", commas, and\nnew lines'
        data = [p.public(r) for r in rows]
        buf = io.StringIO(newline="")
        p.write_csv(data, buf)
        back = p.read_csv(io.StringIO(buf.getvalue(), newline=""))
        self.assertEqual(back, p.as_strings(data))
        self.assertEqual(list(back[0].keys()), p.COLUMNS)

    def test_header_row(self):
        buf = io.StringIO(newline="")
        p.write_csv([], buf)
        self.assertEqual(next(csv.reader(io.StringIO(buf.getvalue()))), p.COLUMNS)


class AuditHelpers(unittest.TestCase):
    def test_spelling_counts(self):
        got = p.spelling_counts("We recognise honour. They recognize honor and honoured him.")
        self.assertEqual(got["recognise/recognize"], (1, 1))
        self.assertEqual(got["honour/honor"], (2, 1))

    def test_sensitive_hits_return_the_sentence(self):
        hits = p.sensitive_hits("All is well. Forgiveness does not mean accepting abuse. Next.")
        self.assertEqual(hits, [("abuse", "Forgiveness does not mean accepting abuse.")])

    def test_ranges(self):
        self.assertEqual(p.ranges([1, 2, 3, 7, 9, 10]), "1-3, 7, 9-10")
        self.assertEqual(p.ranges([]), "")

    def test_words(self):
        self.assertEqual(len(p.words("In Jesus’ name, Amen.")), 4)

    def test_read_day1(self):
        src = (Path(__file__).resolve().parent.parent / "src" / "content" / "day1.ts")
        d1 = p.read_day1(str(src))
        self.assertEqual(d1["reference"], "Job 8:7 KJV")
        self.assertTrue(d1["declaration"].endswith("In Jesus' name, Amen."))


if __name__ == "__main__":
    unittest.main()
