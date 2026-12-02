"""Tests for the pure parts of build-devotionals.py.

    python3 -B -m unittest discover -s scripts -p 'test_*.py'

Uses a tiny made-up Bible so the tests do not depend on the bundled KJV.
"""

import importlib.util
import json
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__

_spec = importlib.util.spec_from_file_location(
    "build_devotionals", Path(__file__).with_name("build-devotionals.py")
)
b = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(b)
p = b.parser

INDEX = {"books": [
    {"id": "PSA", "name": "Psalms", "verses": [6, 12, 8, 10]},
    {"id": "LUK", "name": "Luke", "verses": [80, 52, 38]},
    {"id": "JHN", "name": "John", "verses": [51, 25, 36]},
    {"id": "JON", "name": "Jonah", "verses": [17, 10, 10]},
    {"id": "2KI", "name": "2 Kings", "verses": [18, 25, 27, 44]},
    {"id": "1CO", "name": "1 Corinthians", "verses": [31, 16]},
]}


def fake_load(book_id):
    counts = next(x["verses"] for x in INDEX["books"] if x["id"] == book_id)
    return [[f"{book_id} {c}:{v}" for v in range(1, n + 1)] for c, n in enumerate(counts, 1)]


BIBLE = p.Bible(INDEX, fake_load)


def day_lines(n, title="A Title", verse_ref="John 1:3", reading="Luke 2:1-3",
              self_reflection=("Question?",), prayer=("Father, help me. Amen.",)):
    date = p.expected_date(n)
    lines = [f"{date.day} {date:%b} 2027", f"Day {n}: {title}", verse_ref, "“Words.”",
             "Bible Reading:", reading, "Devotional Reflection", "Para one.", "", "Para two.",
             "Prayer"] + list(prayer)
    if self_reflection:
        i = lines.index("Prayer")
        lines[i:i] = ["Practical Self-Reflection"] + list(self_reflection)
    return lines


def document(overrides=None, days=None):
    """A whole year; overrides maps day number -> list of lines."""
    overrides = overrides or {}
    out = ["LADIES AFLAME 2027 DEVOTIONAL"]
    for n in range(1, (days or b.DAYS) + 1):
        out += overrides.get(n) or day_lines(n)
    return "\n".join(out)


def corr(**kw):
    return b.load_corrections(json.dumps([kw]))


class Corrections(unittest.TestCase):
    def test_applies_when_found_once(self):
        self.assertEqual(b.apply_correction("let me words be", "let me words", "let my words"),
                         ("let my words be", "applied"))

    def test_no_longer_needed_when_not_found(self):
        self.assertEqual(b.apply_correction("let my words", "let me words", "x"),
                         ("let my words", "no longer needed"))

    def test_ambiguous_when_found_twice(self):
        self.assertEqual(b.apply_correction("me me", "me", "my")[1], "ambiguous")

    def test_whole_words_at_the_edges(self):
        # After the document is fixed, the typo must not match inside the fix.
        self.assertEqual(b.apply_correction("GOD'S STRENGTH", "GOD'S STRENGT", "GOD'S STRENGTH"),
                         ("GOD'S STRENGTH", "no longer needed"))
        self.assertEqual(b.apply_correction("GOD'S STRENGT", "GOD'S STRENGT", "GOD'S STRENGTH"),
                         ("GOD'S STRENGTH", "applied"))

    def test_empty_old_means_field_is_empty(self):
        self.assertEqual(b.apply_correction("", "", "James 1:22"), ("James 1:22", "applied"))
        self.assertEqual(b.apply_correction("James 1:22", "", "James 1:22")[1], "no longer needed")

    def test_bad_entries_are_refused(self):
        bad = [
            [{"day": 1, "field": "title", "old": "a", "new": "a"}],
            [{"day": 0, "field": "title", "old": "a", "new": "b"}],
            [{"day": 1, "field": "colour", "old": "a", "new": "b"}],
            [{"day": 1, "field": "source", "old": "a", "new": "b"}],
            [{"day": 1, "field": "title", "stage": "source", "old": "a", "new": "b"}],
            [{"day": 1, "field": "title", "old": "a", "new": "b", "typo": 1}],
        ]
        for entry in bad:
            with self.assertRaises(b.BuildError, msg=entry):
                b.load_corrections(json.dumps(entry))

    def test_default_stage_is_parsed(self):
        self.assertEqual(corr(day=1, field="title", old="a", new="b")[0]["stage"], "parsed")


class CleanUp(unittest.TestCase):
    def test_title_case(self):
        self.assertEqual(b.clean_title("WHEN YOUR HEART IS TOO HEAVY FOR WORDS- HANNAH"),
                         "When Your Heart Is Too Heavy for Words – Hannah")
        self.assertEqual(b.clean_title("LORD, TEACH ME TO PRAY BEFORE I REACT"),
                         "Lord, Teach Me to Pray Before I React")
        self.assertEqual(b.clean_title("BE A VOICE -  EBED-MELECH"), "Be a Voice – Ebed-Melech")
        self.assertEqual(b.clean_title("PRACTISE SELF-CONTROL"), "Practise Self-Control")
        self.assertEqual(b.clean_title("DON'T LET GOD'S WORD GO"), "Don’t Let God’s Word Go")
        self.assertEqual(b.clean_title("THE TRUTH: OF HULDAH"), "The Truth: Of Huldah")

    def test_title_case_leaves_mixed_case_titles(self):
        self.assertEqual(b.clean_title("Trust God with the Process"), "Trust God with the Process")
        self.assertEqual(b.clean_title("God's  Word"), "God’s Word")

    def test_curly_quotes(self):
        self.assertEqual(b.curly_quotes('He said, "Peace, be still." Don\'t fear.'),
                         "He said, “Peace, be still.” Don’t fear.")
        self.assertEqual(b.curly_quotes("the parents' home, 'yes'"), "the parents’ home, ‘yes’")
        self.assertEqual(b.curly_quotes("already “curly” and ‘single’"), "already “curly” and ‘single’")

    def test_missing_space_after_full_stop(self):
        text, fixes = b.fix_missing_spaces("a place to stay.It is the. Fine. e.g. OK")
        self.assertEqual(text, "a place to stay. It is the. Fine. e.g. OK")
        self.assertEqual(len(fixes), 1)

    def test_spacing_and_hidden_characters(self):
        self.assertEqual(b.tidy_spacing("‭ a  b  c ‬"), "a b c")

    def test_numbering(self):
        self.assertEqual(b.strip_numbering("2. What now?"), "What now?")
        self.assertEqual(b.strip_numbering("365 days"), "365 days")


class References(unittest.TestCase):
    def fmt(self, text):
        spans, problems, _ = p.parse_passage(text, BIBLE)
        self.assertEqual(problems, [])
        return b.format_passages(spans, BIBLE, text)

    def test_house_style(self):
        self.assertEqual(self.fmt("Luke 2:39-46"), "Luke 2:39–46")
        self.assertEqual(self.fmt("Luke 2:39 – 46"), "Luke 2:39–46")
        self.assertEqual(self.fmt("II Kings 4:9-10 NKJV"), "2 Kings 4:9–10")
        self.assertEqual(self.fmt("Psalms 3:1 (KJV)"), "Psalm 3:1")
        self.assertEqual(self.fmt("‭Psalms‬ 3:1"), "Psalm 3:1")
        self.assertEqual(self.fmt("Psalm 4"), "Psalm 4")
        self.assertEqual(self.fmt("Psalm 3-4"), "Psalm 3–4")
        self.assertEqual(self.fmt("John 1:50-2:2"), "John 1:50–2:2")

    def test_more_than_one_passage(self):
        self.assertEqual(self.fmt("Jonah 1:1-3; Jonah 2:1-10; Jonah 3:1-10"), "Jonah 1:1–3; 2:1–10; 3:1–10")
        self.assertEqual(self.fmt("Luke 1:5-25, 57-66"), "Luke 1:5–25, 57–66")
        self.assertEqual(self.fmt("John 1:1-3; Psalm 3:1"), "John 1:1–3; Psalm 3:1")

    def test_passages_json(self):
        spans, _, _ = p.parse_passage("John 1:50-2:2; Luke 2:1", BIBLE)
        self.assertEqual(b.passages_json(spans), [
            {"book": "JHN", "chapter": 1, "verse": 50, "endChapter": 2, "endVerse": 2},
            {"book": "LUK", "chapter": 2, "verse": 1},
        ])


class Build(unittest.TestCase):
    def run_build(self, text, corrections=()):
        return b.build(text, list(corrections), BIBLE)

    def test_a_clean_year(self):
        days, rep = self.run_build(document())
        self.assertEqual(rep.blocking, [])
        self.assertEqual(len(days), 365)
        d = days[0]
        self.assertEqual(d["verse"], {"reference": "John 1:3", "text": "JHN 1:3",
                                      "passages": [{"book": "JHN", "chapter": 1, "verse": 3}]})
        self.assertEqual(d["reading"]["reference"], "Luke 2:1–3")
        self.assertEqual(d["reflection"], ["Para one.", "Para two."])
        self.assertEqual(d["selfReflection"], ["Question?"])
        self.assertEqual(d["prayer"], ["Father, help me. Amen."])
        self.assertNotIn("weeklyTheme", d)
        self.assertNotIn("label", d["verse"])
        b.json.loads(b.render(days, "x"))  # the output parses

    def test_source_correction_fixes_an_unparseable_day(self):
        broken = day_lines(5)
        broken[4:4] = ["Bible Reading", "“stray verse”"]   # extra label above the reading
        text = document({5: broken})
        days, rep = self.run_build(text)
        self.assertTrue(any("Day 5" in x and "could not parse" in x for x in rep.blocking))
        fix = corr(day=5, stage="source", field="source",
                   old="“Words.”\nBible Reading\n“stray verse”", new="“Words.”")
        days, rep = self.run_build(text, fix)
        self.assertEqual(rep.blocking, [])
        self.assertEqual(rep.corrections[0][1], "applied")
        self.assertEqual(days[4]["reading"]["reference"], "Luke 2:1–3")

    def test_corrections_run_before_title_case_and_final_after(self):
        text = document({7: day_lines(7, title="GOD'S STRENGT-ABI")})
        fixes = b.load_corrections(json.dumps([
            {"day": 7, "field": "title", "old": "GOD'S STRENGT", "new": "GOD'S STRENGTH"},
            {"day": 7, "stage": "final", "field": "title", "old": "Strength-Abi", "new": "Strength – Abi"},
        ]))
        days, rep = self.run_build(text, fixes)
        self.assertEqual(days[6]["title"], "God’s Strength – Abi")
        self.assertEqual([s for _, s in rep.corrections], ["applied", "applied"])

    def test_no_longer_needed_and_ambiguous(self):
        fixes = b.load_corrections(json.dumps([
            {"day": 3, "field": "prayer", "old": "let me words", "new": "let my words"},
            {"day": 3, "field": "reflection", "old": "Para", "new": "Paragraph"},
        ]))
        days, rep = self.run_build(document(), fixes)
        self.assertEqual([s for _, s in rep.corrections], ["no longer needed", "ambiguous"])
        self.assertTrue(any("more than once" in x for x in rep.blocking))

    def test_reading_may_be_empty_only_through_a_correction(self):
        text = document({63: day_lines(63, reading="Luke 2:18-2")})
        days, rep = self.run_build(text)
        self.assertTrue(any(x.startswith("Day 63: reading") for x in rep.blocking))
        fix = corr(day=63, field="reading_reference", old="Luke 2:18-2", new="")
        days, rep = self.run_build(text, fix)
        self.assertEqual(rep.blocking, [])
        self.assertIsNone(days[62]["reading"])

    def test_missing_verse_reference_filled_by_a_correction(self):
        lines = day_lines(90)
        del lines[2]
        text = document({90: lines})
        days, rep = self.run_build(text)
        self.assertTrue(any(x.startswith("Day 90: verse reference") for x in rep.blocking))
        days, rep = self.run_build(text, corr(day=90, field="verse_reference", old="", new="Psalm 3:1"))
        self.assertEqual(rep.blocking, [])
        self.assertEqual(days[89]["verse"]["text"], "PSA 3:1")

    def test_blocking_problems(self):
        no_prayer = day_lines(4)[:-2]
        days, rep = self.run_build(document({4: no_prayer, 6: day_lines(6, verse_ref="John 9:1")}))
        joined = " | ".join(rep.blocking)
        self.assertIn("Day 4", joined)
        self.assertIn("Day 6: verse reference", joined)
        days, rep = self.run_build(document(days=364))
        self.assertTrue(any("expected days 1-365" in x for x in rep.blocking))

    def test_clean_up_in_the_build(self):
        lines = day_lines(30, self_reflection=("1. First?", "2. Second?"),
                          prayer=("Help me.Teach me to say \"yes\". Amen.",))
        lines[lines.index("Para two."):lines.index("Para two.") + 1] = ["Para two.", ","]
        days, rep = self.run_build(document({30: lines}))
        d = days[29]
        self.assertEqual(d["selfReflection"], ["First?", "Second?"])
        self.assertEqual(d["prayer"], ["Help me. Teach me to say “yes”. Amen."])
        self.assertEqual(d["reflection"], ["Para one.", "Para two."])
        self.assertEqual(rep.dropped, [(30, "reflection", ",")])
        self.assertEqual(len(rep.spaces), 1)

    def test_label_and_theme(self):
        lines = day_lines(40)
        lines[2:2] = ["Weekly Theme: The Word", "Memory Verse"]
        days, rep = self.run_build(document({40: lines}))
        self.assertEqual(days[39]["verse"]["label"], "Memory Verse")
        self.assertEqual(days[39]["weeklyTheme"], "The Word")


if __name__ == "__main__":
    unittest.main()
