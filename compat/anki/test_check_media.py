"""What Anki's Check Media reports as unused, run with Anki's own code.

Evidence for concerns CON-1, CON-2 and CON-3 in claims-data/CONCERNS.md, and for
issue 21. Uses Anki's Python package (compat/anki/requirements.txt pins
the version in compat/anki-targets.js), so it needs no Anki app.

Each media file is referenced in exactly one way, so the report shows which
kinds of reference Anki counts as "used". Check Media lists unused files
and offers to delete them; this test checks only what it lists.

Run: python -m unittest discover -s compat/anki -v
"""
import os
import tempfile
import unittest

from anki.collection import Collection

# file name -> how it is referenced
FILES = {
    "css_plain.woff2": "note type CSS url(), no underscore",
    "_css_underscore.woff2": "note type CSS url(), leading underscore",
    "tmpl_plain.jpg": "template <img src>, no underscore",
    "_tmpl_underscore.jpg": "template <img src>, leading underscore",
    "field_plain.jpg": "note field <img src>, no underscore",
    "orphan_plain.jpg": "referenced nowhere, no underscore",
    "_orphan_underscore.jpg": "referenced nowhere, leading underscore",
}


def check_media():
    """Build a collection that references FILES as described, run Check Media.

    Returns (the files Check Media reports as unused, the files in the media folder when it ran).
    """
    with tempfile.TemporaryDirectory() as folder:
        col = Collection(os.path.join(folder, "collection.anki2"))
        try:
            note_type = col.models.copy(col.models.by_name("Basic"))
            note_type["name"] = "Media probe"
            note_type["css"] += (
                "\n@font-face { font-family: a; src: url(css_plain.woff2); }"
                "\n@font-face { font-family: b; src: url(_css_underscore.woff2); }\n"
            )
            note_type["tmpls"][0]["qfmt"] = (
                '{{Front}}<img src="tmpl_plain.jpg"><img src="_tmpl_underscore.jpg">'
            )
            col.models.update_dict(note_type)

            note = col.new_note(col.models.by_name("Media probe"))
            note["Front"] = 'front <img src="field_plain.jpg">'
            note["Back"] = "back"
            col.add_note(note, col.decks.id("Default"))

            for name in FILES:
                with open(os.path.join(col.media.dir(), name), "wb") as f:
                    f.write(b"probe " + name.encode())

            present = set(os.listdir(col.media.dir()))
            return set(col.media.check().unused), present
        finally:
            col.close()


class CheckMediaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.unused, cls.present = check_media()

    # Controls: the files exist, and the check tells used from unused at all.
    # Without the first, the "is not unused" tests would pass with no files at all.
    def test_control_every_file_is_in_the_media_folder(self):
        self.assertEqual(self.present, set(FILES))

    def test_control_a_file_a_note_field_uses_is_not_unused(self):
        self.assertNotIn("field_plain.jpg", self.unused)

    def test_control_a_file_nothing_uses_is_unused(self):
        self.assertIn("orphan_plain.jpg", self.unused)

    # CON-1, CON-2: a file used only from note type CSS counts as unused...
    def test_css_only_file_without_underscore_is_unused(self):
        self.assertIn("css_plain.woff2", self.unused)

    # ...unless its name starts with "_".
    def test_css_only_file_with_underscore_is_not_unused(self):
        self.assertNotIn("_css_underscore.woff2", self.unused)

    # CON-3: the same for a file used only from a template.
    def test_template_only_file_without_underscore_is_unused(self):
        self.assertIn("tmpl_plain.jpg", self.unused)

    def test_template_only_file_with_underscore_is_not_unused(self):
        self.assertNotIn("_tmpl_underscore.jpg", self.unused)

    # The "_" exemption doesn't depend on any use.
    def test_underscore_file_nothing_uses_is_not_unused(self):
        self.assertNotIn("_orphan_underscore.jpg", self.unused)

    def test_reports_exactly_the_three_plain_unused_files(self):
        self.assertEqual(self.unused, {"css_plain.woff2", "tmpl_plain.jpg", "orphan_plain.jpg"})


if __name__ == "__main__":
    unittest.main()
