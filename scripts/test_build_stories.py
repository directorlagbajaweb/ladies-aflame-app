"""Tests for build-stories.py.

    python3 -B -m unittest discover -s scripts -p 'test_*.py'
"""

import copy
import importlib.util
import sys
import tomllib
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__

_spec = importlib.util.spec_from_file_location("build_stories", Path(__file__).with_name("build-stories.py"))
b = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = b  # dataclasses look the module up while it loads
_spec.loader.exec_module(b)

TODAY = date(2026, 12, 5)
VERSES = {
    1: ["In the beginning the shepherd went out.", "And he said, Rejoice with me; for I have found my sheep.",
        "Then he came home rejoicing.", "Fourth verse.", "Fifth verse."],
    2: ["Second chapter, first verse.", "Second chapter, second verse.", "Æneas said, Ye’re welcome."],
}
BIBLE = b.Bible({"TST": ("Testbook", [5, 3])}, lambda code: [VERSES[1], VERSES[2]])
FILES = {"cover.png", "art.png"}


def words(n, word="word"):
    return " ".join([word] * n)


def good():
    """A real story that passes: 7 passages, 514 words, one of them illustrated,
    one with a KJV quote."""
    passages = [{"text": words(85)} for _ in range(6)]
    passages[1] = {"text": words(55) + " *Rejoice with me; for I have found my sheep.* " + words(20)}
    passages[2] = {"text": words(60), "image": "art.png", "alt": "A shepherd on a hill."}
    passages.append({"text": words(30)})
    return {
        "slug": "lost-sheep",
        "title": "The lost sheep",
        "reference_label": "Testbook 1",
        "release_date": date(2027, 1, 4),
        "cover_image": "cover.png",
        "cover_alt": "A hill at dusk.",
        "refs": [{"book": "TST", "chapter": 1, "label": "Testbook 1"}],
        "approval": {"status": "approved", "approved_by": "Jane Doe", "approved_on": date(2026, 12, 1)},
        "passages": passages,
    }


def check(data, folder="lost-sheep", files=FILES):
    return b.validate_story(data, folder, files, BIBLE, TODAY)


def errors_of(data, **kw):
    story, errors = check(data, **kw)
    return errors


class GoodStory(unittest.TestCase):
    def test_passes(self):
        story, errors = check(good())
        self.assertEqual(errors, [])
        self.assertEqual(story.art, {"cover.jpg": "cover.png", "p3.jpg": "art.png"})
        self.assertEqual(story.refs, [{"book": "TST", "chapter": 1, "verse": 1, "endVerse": 5, "label": "Testbook 1"}])
        self.assertEqual(story.passages[2], {"key": "p3", "text": words(60), "image": "p3.jpg", "alt": "A shepherd on a hill."})
        self.assertEqual(story.passages[0]["image"], None)
        self.assertEqual(story.sql_name, "2027-01-04_lost-sheep.sql")

    def test_text_is_one_line(self):
        d = good()
        d["passages"][0]["text"] = "  Naomi  had \n lost\teverything " + words(80)
        story, errors = check(d)
        self.assertEqual(errors, [])
        self.assertTrue(story.passages[0]["text"].startswith("Naomi had lost everything word"))


class Refusals(unittest.TestCase):
    def assertRefused(self, data, fragment, **kw):
        errs = errors_of(data, **kw)
        self.assertTrue(any(fragment in e for e in errs), f"{fragment!r} not in {errs}")

    def test_draft(self):
        d = good(); d["approval"]["status"] = "draft"
        self.assertRefused(d, "only \"approved\" stories are built")

    def test_no_approval(self):
        d = good(); del d["approval"]
        self.assertRefused(d, "[approval] is missing")

    def test_placeholder_approver(self):
        d = good(); d["approval"]["approved_by"] = "Name of the approver"
        self.assertRefused(d, "approved_by needs the approver's name")

    def test_approval_in_future(self):
        d = good(); d["approval"]["approved_on"] = date(2026, 12, 6)
        self.assertRefused(d, "is in the future")

    def test_unknown_field(self):
        d = good(); d["passages"][2]["allt"] = "x"
        self.assertRefused(d, "unknown field 'allt'")

    def test_slug_must_match_folder(self):
        self.assertRefused(good(), "must match the folder name", folder="other")

    def test_title_too_long(self):
        d = good(); d["title"] = "x" * 61
        self.assertRefused(d, "title is 61 characters")

    def test_unknown_book(self):
        d = good(); d["refs"][0]["book"] = "XYZ"
        self.assertRefused(d, "isn't a book code")

    def test_chapter_out_of_range(self):
        d = good(); d["refs"][0]["chapter"] = 3
        self.assertRefused(d, "has no chapter 3")

    def test_verses_out_of_range(self):
        d = good(); d["refs"][0].update(verse=2, end_verse=6)
        self.assertRefused(d, "verses 2 to 6 aren't in Testbook 1")

    def test_too_many_refs(self):
        d = good(); d["refs"] = [dict(d["refs"][0]) for _ in range(5)]
        self.assertRefused(d, "refs needs 1 to 4")

    def test_quote_not_word_for_word(self):
        d = good(); d["passages"][1]["text"] = words(60) + " *Rejoice with me, for I found my sheep.*"
        self.assertRefused(d, "isn't word for word")

    def test_quote_outside_the_references(self):
        d = good(); d["passages"][1]["text"] = words(60) + " *Second chapter, first verse.*"
        self.assertRefused(d, "isn't word for word")

    def test_unmatched_asterisk(self):
        d = good(); d["passages"][0]["text"] = words(60) + " *Rejoice with me"
        self.assertRefused(d, "unmatched *")

    def test_bold(self):
        d = good(); d["passages"][0]["text"] = words(60) + " **Rejoice**"
        self.assertRefused(d, "bold isn't allowed")

    def test_html(self):
        d = good(); d["passages"][0]["text"] = words(60) + " <b>hi</b>"
        self.assertRefused(d, "no HTML")

    def test_too_few_passages(self):
        d = good(); d["passages"] = d["passages"][:5]
        self.assertRefused(d, "this one has 5")

    def test_too_many_passages(self):
        d = good(); d["passages"] = [{"text": words(50)} for _ in range(13)]
        self.assertRefused(d, "this one has 13")

    def test_too_few_words(self):
        d = good(); d["passages"] = [{"text": words(50)} for _ in range(6)] + [{"text": words(49)}]
        self.assertRefused(d, "the story has 349 words; it needs 350 to 900")

    def test_350_words_is_enough(self):
        d = good(); d["passages"] = [{"text": words(50)} for _ in range(7)]
        self.assertEqual(errors_of(d), [])

    def test_illustrated_passage_over_60_words(self):
        d = good(); d["passages"][2]["text"] = words(61)
        self.assertRefused(d, "has 61 words; a passage with an illustration has at most 60")

    def test_passage_over_90_words(self):
        d = good(); d["passages"][0]["text"] = words(91)
        self.assertRefused(d, "has 91 words; a passage without an illustration has at most 90")

    def test_two_illustrated_passages(self):
        d = good(); d["passages"][4].update(text=words(60), image="cover.png", alt="Again.")
        self.assertRefused(d, "passages 3, 5 have images; a story has one cover and at most 1 illustrated passage")

    def test_no_cover(self):
        d = good(); del d["cover_image"]
        self.assertRefused(d, "cover_image is missing")

    def test_missing_image_file(self):
        d = good(); d["passages"][2]["image"] = "nope.png"
        self.assertRefused(d, "'nope.png' isn't in the story's folder")

    def test_image_with_path(self):
        d = good(); d["cover_image"] = "../cover.png"
        self.assertRefused(d, "without a path")

    def test_image_without_alt(self):
        d = good(); del d["passages"][2]["alt"]
        self.assertRefused(d, "needs alt")

    def test_alt_without_image(self):
        d = good(); d["passages"][0]["alt"] = "Something."
        self.assertRefused(d, "has alt but no image")

    def test_wrong_weekday(self):
        d = good(); d["release_date"] = date(2027, 1, 5)  # a Tuesday
        self.assertRefused(d, "is a Tuesday; stories come on Mondays, Thursdays and Saturdays")

    def test_before_launch(self):
        d = good(); d["release_date"] = date(2026, 12, 7)
        self.assertRefused(d, "is before launch")

    def test_launch_day_needs_order(self):
        d = good(); d["release_date"] = date(2027, 1, 1)
        self.assertRefused(d, "add launch_order")

    def test_launch_order_only_on_launch_day(self):
        d = good(); d["launch_order"] = 2
        self.assertRefused(d, "launch_order is only for launch day")

    def test_launch_order_range(self):
        d = good(); d.update(release_date=date(2027, 1, 1), launch_order=7)
        self.assertRefused(d, "launch_order must be a whole number from 1 to 6")

    def test_date_with_quotes(self):
        d = good(); d["release_date"] = "2027-01-04"
        self.assertRefused(d, "isn't a date")

    def test_test_slug_needs_test_flag(self):
        d = good(); d["slug"] = "test-x"
        self.assertRefused(d, "are for test stories", folder="test-x")

    def test_every_problem_is_listed(self):
        d = good(); d["title"] = ""; d["approval"]["status"] = "draft"; d["passages"][0]["text"] = words(91)
        self.assertEqual(len(errors_of(d)), 3)


class TestStories(unittest.TestCase):
    def test_test_story(self):
        d = good(); d.update(slug="test-x", test=True, release_in_days=-1)
        del d["release_date"], d["approval"]
        story, errors = check(d, folder="test-x")
        self.assertEqual(errors, [])
        self.assertTrue(story.test)
        self.assertEqual(story.sql_name, "test-x.sql")
        sql = b.story_sql(story, "content/stories/test-x/story.toml")
        self.assertIn("((now() at time zone 'Africa/Lagos')::date - 1)", sql)
        self.assertIn("Releases at 05:00 Lagos 1 day before the day this runs", sql)
        self.assertIn("+ time '05:00') at time zone 'Africa/Lagos')", sql)
        self.assertIn("TEST STORY", sql)

    def test_test_story_needs_days(self):
        d = good(); d.update(slug="test-x", test=True)
        del d["release_date"]
        self.assertTrue(any("needs release_in_days" in e for e in errors_of(d, folder="test-x")))

    def test_test_story_has_no_date(self):
        d = good(); d.update(slug="test-x", test=True, release_in_days=2)
        self.assertTrue(any("not release_date" in e for e in errors_of(d, folder="test-x")))


class Schedule(unittest.TestCase):
    def test_release_is_04_utc(self):
        self.assertEqual(b.release_moment(date(2027, 1, 4)), datetime(2027, 1, 4, 4, 0, tzinfo=timezone.utc))

    def test_launch_gap_is_one_minute(self):
        self.assertEqual(b.LAUNCH_GAP.total_seconds(), 60)

    def test_launch_order_1_releases_last_so_it_is_shown_first(self):
        # The list shows the newest first: 1 at the top, 6 at the bottom.
        utc = lambda m: datetime(2027, 1, 1, 4, m, tzinfo=timezone.utc)
        self.assertEqual([b.release_moment(b.LAUNCH_DATE, n) for n in range(1, 7)],
                         [utc(5), utc(4), utc(3), utc(2), utc(1), utc(0)])

    def test_launch_date_is_the_only_exception(self):
        self.assertEqual(b.LAUNCH_DATE, date(2027, 1, 1))
        self.assertEqual(b.LAUNCH_DATE.strftime("%A"), "Friday")
        self.assertNotIn(b.LAUNCH_DATE.weekday(), b.RELEASE_WEEKDAYS)
        self.assertIsNone(b.schedule_error(b.LAUNCH_DATE, 1))
        self.assertIn("is a Friday", b.schedule_error(date(2027, 1, 8), None))
        self.assertIn("is a Friday", b.schedule_error(date(2027, 1, 15), None))

    def test_allowed_dates(self):
        for d in (date(2027, 1, 2), date(2027, 1, 4), date(2027, 1, 7)):
            self.assertIsNone(b.schedule_error(d, None), d)
        self.assertIsNone(b.schedule_error(date(2027, 1, 1), 1))

    def _story(self, slug, d, order=None):
        data = good(); data.update(slug=slug, release_date=d)
        if order is not None:
            data["launch_order"] = order
        story, errors = check(data, folder=slug)
        assert not errors, errors
        return story

    def test_one_story_per_date(self):
        errs = b.schedule_errors([self._story("a", date(2027, 1, 4)), self._story("c", date(2027, 1, 4))])
        self.assertEqual(errs, ["2 stories on 2027-01-04 (a, c); one story per date"])

    def test_launch_orders_unique(self):
        errs = b.schedule_errors([self._story("a", date(2027, 1, 1), 1), self._story("c", date(2027, 1, 1), 1)])
        self.assertEqual(errs, ["launch_order 1 is used by a, c"])

    def test_six_launch_stories_fit(self):
        stories = [self._story(f"s{i}", date(2027, 1, 1), i) for i in range(1, 7)]
        self.assertEqual(b.schedule_errors(stories), [])


class SharedCover(unittest.TestCase):
    def test_shared_cover_needs_no_file(self):
        d = good(); d.update(cover_image="shared", cover_alt="An open storybook in soft watercolour.")
        story, errors = check(d, files={"art.png"})
        self.assertEqual(errors, [])
        self.assertEqual(story.art["cover.jpg"], b.SHARED_COVER)

    def test_shared_cover_needs_the_shared_description(self):
        d = good(); d["cover_image"] = "shared"  # cover_alt is "A hill at dusk."
        self.assertTrue(any('cover_alt must be "An open storybook in soft watercolour."' in e
                            for e in errors_of(d, files={"art.png"})))

    def test_own_cover_keeps_its_own_description(self):
        self.assertEqual(errors_of(good()), [])  # cover.png with "A hill at dusk."

    def test_other_names_still_need_a_file(self):
        d = good(); d["cover_image"] = "shared.png"
        self.assertTrue(any("isn't in the story's folder" in e for e in errors_of(d)))

    def test_frame_centres_the_art_on_white(self):
        from PIL import Image

        img = Image.new("RGB", (1600, 900), (252, 253, 251))  # off-white paper
        img.paste((120, 80, 60), (100, 200, 700, 500))  # art, off to the left
        out = b.frame_on_white(img)
        self.assertEqual(out.width * 3, out.height * 4)
        self.assertGreaterEqual(out.size, b.ART_SIZE)
        for corner in ((0, 0), (out.width - 1, 0), (0, out.height - 1), (out.width - 1, out.height - 1)):
            self.assertEqual(out.getpixel(corner), (255, 255, 255))
        box = out.convert("L").point(lambda v: 255 if v < 240 else 0).getbbox()
        self.assertAlmostEqual((box[0] + box[2]) / 2, out.width / 2, delta=1)
        self.assertAlmostEqual((box[1] + box[3]) / 2, out.height / 2, delta=1)
        self.assertEqual(box[2] - box[0], 600)  # never enlarged
        self.assertGreaterEqual(box[0], b.COVER_MARGIN * out.width - 1)

    def test_real_shared_cover(self):
        out = b.shared_cover()
        data, quality = b.encode_art(out)
        self.assertIsNotNone(data)
        self.assertLessEqual(len(data), b.ART_MAX_BYTES)


class Quotes(unittest.TestCase):
    SCRIPTURE = "And he said, Rejoice with me; for I have found my sheep which was lost. Æneas said, Ye’re welcome."

    def test_case_and_punctuation_ignored(self):
        self.assertIsNone(b.quote_error("rejoice with me, for I have found my sheep", self.SCRIPTURE))

    def test_apostrophes_and_ae(self):
        self.assertIsNone(b.quote_error("Aeneas said, Ye're welcome.", self.SCRIPTURE))

    def test_ellipsis_leaves_words_out(self):
        self.assertIsNone(b.quote_error("Rejoice with me … which was lost", self.SCRIPTURE))
        self.assertIsNone(b.quote_error("Rejoice with me... which was lost", self.SCRIPTURE))

    def test_changed_word_refused(self):
        self.assertIsNotNone(b.quote_error("Rejoice with me; for I found my sheep", self.SCRIPTURE))

    def test_words_must_be_whole(self):
        self.assertIsNotNone(b.quote_error("joice with me", self.SCRIPTURE))


class Helpers(unittest.TestCase):
    def test_word_count_ignores_asterisks(self):
        self.assertEqual(b.word_count("*Whither thou goest,* I will go"), 6)

    def test_crop_box_wide(self):
        self.assertEqual(b.art_crop_box(1600, 900), (200, 0, 1400, 900))

    def test_crop_box_tall(self):
        self.assertEqual(b.art_crop_box(1200, 1200), (0, 150, 1200, 1050))

    def test_size_ok(self):
        self.assertIsNone(b.art_size_error(1536, 1024))
        self.assertIsNone(b.art_size_error(1200, 900))

    def test_size_too_small(self):
        self.assertEqual(
            b.art_size_error(1024, 1024),
            "is 1024x1024; cropped to 4:3 that's 1024x768, smaller than 1200x900 "
            "(images are never enlarged: ask for a larger one)",
        )

    def test_sql_text_escapes_quotes(self):
        self.assertEqual(b.sql_text("Naomi's road"), "'Naomi''s road'")

    def test_sql_json_keeps_curly_quotes(self):
        self.assertEqual(b.sql_json(["it’s"]), "'[\n  \"it’s\"\n]'::jsonb")


class Sql(unittest.TestCase):
    def test_upsert_raises_version(self):
        story, _ = check(good())
        sql = b.story_sql(story, "content/stories/lost-sheep/story.toml")
        self.assertIn("insert into public.stories", sql)
        self.assertIn("date '2027-01-04'", sql)
        self.assertIn("timestamptz '2027-01-04 04:00:00+00'", sql)
        self.assertIn("on conflict (slug) do update set", sql)
        self.assertIn("version = public.stories.version + 1", sql)
        self.assertIn("-- Approved by Jane Doe on 2026-12-01.", sql)
        self.assertNotIn("status", sql.split("on conflict")[1])  # a withdrawn story stays withdrawn


class Images(unittest.TestCase):
    def test_encode_size_and_limit(self):
        from PIL import Image
        import numpy as np

        rng = np.random.default_rng(1)
        noisy = Image.fromarray(rng.integers(0, 255, (1200, 1600, 3), dtype=np.uint8))
        data, quality = b.encode_art(noisy)
        # Pure noise can't get under 150 KB: refused rather than ruined.
        self.assertIsNone(data)
        smooth = Image.new("RGB", (1600, 1200), (250, 220, 200))
        data, quality = b.encode_art(smooth)
        self.assertLessEqual(len(data), b.ART_MAX_BYTES)
        self.assertEqual(quality, 82)
        self.assertEqual(Image.open(__import__("io").BytesIO(data)).size, (1200, 900))


class RealContent(unittest.TestCase):
    """The stories in content/stories/ pass, against the app's real Bible.
    Drafts still being proofread are checked as if approved: every other rule
    applies to them."""

    def test_content_stories_pass(self):
        bible = b.Bible.from_dir(b.BIBLE_DIR)
        folders = b.story_folders(b.STORIES_DIR)
        self.assertTrue(folders)
        self.assertNotIn("drafts", [f.name for f in folders])
        today = datetime.now(b.LAGOS).date()  # real approvals carry real dates, as in the script
        stories = []
        for folder in folders:
            data = tomllib.loads((folder / b.STORY_FILE).read_text(encoding="utf-8"))
            if data.get("approval", {}).get("status") == "draft":
                data["approval"] = {"status": "approved", "approved_by": "Test", "approved_on": today}
            files = {p.name for p in folder.iterdir() if p.is_file()}
            story, errors = b.validate_story(data, folder.name, files, bible, today)
            self.assertEqual(errors, [], folder.name)
            images, errors = b.build_images(story, folder)
            self.assertEqual(errors, [], folder.name)
            self.assertIn("cover.jpg", images)
            stories.append(story)
        self.assertEqual(b.schedule_errors(stories), [])

    def test_launch_day_order(self):
        """Newest first on launch day: In the beginning at the top, Deborah last."""
        launch = []
        for folder in b.story_folders(b.STORIES_DIR):
            data = tomllib.loads((folder / b.STORY_FILE).read_text(encoding="utf-8"))
            if data.get("release_date") == b.LAUNCH_DATE:
                launch.append((b.release_moment(b.LAUNCH_DATE, data["launch_order"]), data["slug"]))
        shown = [slug for _, slug in sorted(launch, reverse=True)]
        self.assertEqual(shown[0], "in-the-beginning")
        self.assertEqual(shown[-1], "deborah-judge-of-israel")

    def test_real_bible_quote(self):
        bible = b.Bible.from_dir(b.BIBLE_DIR)
        text = bible.passage("RUT", 1, 16, 16)
        self.assertIsNone(b.quote_error("Whither thou goest, I will go; and where thou lodgest, I will lodge", text))


if __name__ == "__main__":
    unittest.main()
