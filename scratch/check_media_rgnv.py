"""Shows that compat/anki/test_check_media.py can fail, and fails for the right reasons. From the repo root:
    python scratch/check_media_rgnv.py        (needs compat/anki/requirements.txt installed)

Each arm loads the test module from its source text with one or more edits, in memory, and runs its tests:
  green    no edit: every test passes
  red      no media files are written: every test that expects a file to be reported, or present, fails
  prove    one deliberate change to how a file is referenced: the named tests fail
  control  in every arm, every test not named for that arm still passes
An edit that doesn't match the source exactly once stops the run, so no arm can pass by changing nothing.
No file is written. Exits 1 when an arm doesn't end as it should.
"""
import os
import sys
import types
import unittest

PATH = os.path.join(os.path.dirname(__file__), "..", "compat", "anki", "test_check_media.py")
SOURCE = open(PATH, encoding="utf-8").read()

FIELD_LINE = """note["Front"] = 'front <img src="field_plain.jpg">'"""

# [arm, title, tests that must fail, edits]
ARMS = [
    ("green", "the tests as they are", set(), []),
    ("red", "no media files are written", {
        "test_control_every_file_is_in_the_media_folder",
        "test_control_a_file_nothing_uses_is_unused",
        "test_css_only_file_without_underscore_is_unused",
        "test_template_only_file_without_underscore_is_unused",
        "test_reports_exactly_the_three_plain_unused_files",
    }, [("            for name in FILES:", "            for name in []:")]),
    ("prove", "the CSS-only file is also used in a note field", {
        "test_css_only_file_without_underscore_is_unused",
        "test_reports_exactly_the_three_plain_unused_files",
    }, [(FIELD_LINE, """note["Front"] = 'front <img src="field_plain.jpg"><img src="css_plain.woff2">'""")]),
    ("prove", "the template-only file is also used in a note field", {
        "test_template_only_file_without_underscore_is_unused",
        "test_reports_exactly_the_three_plain_unused_files",
    }, [(FIELD_LINE, """note["Front"] = 'front <img src="field_plain.jpg"><img src="tmpl_plain.jpg">'""")]),
    ("prove", "no note field uses a file", {
        "test_control_a_file_a_note_field_uses_is_not_unused",
        "test_reports_exactly_the_three_plain_unused_files",
    }, [(FIELD_LINE, """note["Front"] = 'front'""")]),
    ("prove", "the CSS refers to the underscore font without its underscore", {
        "test_css_only_file_with_underscore_is_not_unused",
        "test_reports_exactly_the_three_plain_unused_files",
    }, [("src: url(_css_underscore.woff2)", "src: url(css_underscore.woff2)"),
        ('"_css_underscore.woff2": ', '"css_underscore.woff2": '),
        ('self.assertNotIn("_css_underscore.woff2"', 'self.assertNotIn("css_underscore.woff2"')]),
]


def edited(edits):
    text = SOURCE
    for old, new in edits:
        count = text.count(old)
        if count != 1:
            raise ValueError(f"the edit matches {count} times, not once: {old[:70]!r}")
        text = text.replace(old, new)
    return text


def failing_tests(text):
    module = types.ModuleType("test_check_media_edited")
    exec(compile(text, PATH, "exec"), module.__dict__)
    suite = unittest.TestLoader().loadTestsFromTestCase(module.CheckMediaTest)
    result = unittest.TestResult()
    suite.run(result)
    names = {test.id().rsplit(".", 1)[-1] for test, _ in result.failures + result.errors}
    return names, result.testsRun


wrong = 0
for arm, title, must_fail, edits in ARMS:
    try:
        failed, ran = failing_tests(edited(edits))
    except ValueError as e:
        print(f"EDIT  {arm} - {title}: {e}")
        wrong += 1
        continue
    missing = sorted(must_fail - failed)      # should have failed, didn't
    extra = sorted(failed - must_fail)        # failed, shouldn't have: a control broke
    ok = not missing and not extra and ran > 0
    wrong += not ok
    detail = (f" | did not fail: {', '.join(missing)}" if missing else "") + \
             (f" | also failed: {', '.join(extra)}" if extra else "")
    print(f"{'ok   ' if ok else 'WRONG'} {arm} - {title} ({len(failed)} of {ran} fail){detail}")

print(f"{wrong} of {len(ARMS)} arms are not as they should be" if wrong else f"{len(ARMS)} of {len(ARMS)} arms as they should be")
sys.exit(1 if wrong else 0)
