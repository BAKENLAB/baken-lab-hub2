import copy
import json
import os
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "reborn2-work20"))

from jra_annual_pdf_adapter import inspect_pdf, bind_reviewed_observation
from local_profile_crosswalk import bind_profile_ids
from common_material_supply import project_jra, project_local, assert_clean
from nar_daily_csv_bridge import build_historical_material

PDF = Path(os.environ.get("WORK35_JRA_PDF", "/tmp/2025-3kyoto11.pdf"))
OBS = json.loads((HERE / "jra-kyoto7-reviewed-observation.json").read_text())
ZIP = Path(os.environ.get("WORK35_NAR_ZIP", str(Path(__file__).parents[3] / "upload" / "20261128_1795867330_race (1)(1).zip")))


class Work35Test(unittest.TestCase):
    @unittest.skipUnless(PDF.exists(), "authorized JRA PDF bytes not supplied")
    def test_actual_pdf_bytes_and_glyph_gate(self):
        x = inspect_pdf(PDF)
        self.assertEqual(x["sha256"], "a73a5484f3a2e8654296e13f1f0333c81d53bf91e0fa2f725f51e7c00abc8976")
        self.assertEqual(x["pages"], 8)
        self.assertEqual(x["text_probe"]["decision"], "GLYPH_MAPPING_REVIEW_REQUIRED")

    @unittest.skipUnless(PDF.exists(), "authorized JRA PDF bytes not supplied")
    def test_reviewed_jra_observation_binds_actual_pdf(self):
        x = bind_reviewed_observation(PDF, OBS)
        self.assertEqual(x["race"]["reported_starter_count"], 16)
        self.assertEqual(len(x["result_rows"]), 16)
        self.assertEqual(len(x["race_laps"]), 11)
        self.assertFalse(x["formal_admission"])
        assert_clean(project_jra(x))

    @unittest.skipUnless(PDF.exists(), "authorized JRA PDF bytes not supplied")
    def test_pdf_hash_mismatch_is_rejected(self):
        x = copy.deepcopy(OBS)
        x["source_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "SOURCE_SHA256_MISMATCH"):
            bind_reviewed_observation(PDF, x)

    @unittest.skipUnless(PDF.exists(), "authorized JRA PDF bytes not supplied")
    def test_group_notation_cannot_become_individual_ordinal(self):
        x = copy.deepcopy(OBS)
        x["checkpoints"][0]["individual_ordinals_inferred"] = True
        with self.assertRaisesRegex(ValueError, "INDIVIDUAL_ORDINAL_INFERENCE_FORBIDDEN"):
            bind_reviewed_observation(PDF, x)

    @unittest.skipUnless(ZIP.exists(), "authorized NAR ZIP bytes not supplied")
    def test_local_actual_csv_denominator_and_statuses(self):
        x = build_historical_material(ZIP, "2026-11-28T21:07:34+09:00", "2026-11-29T15:40:00+09:00")
        self.assertEqual(x["accepted_counts"]["races"], 23)
        self.assertEqual(x["accepted_counts"]["horses"], 240)
        self.assertEqual(x["accepted_counts"]["nonfinish_rows"], 6)
        y = project_local(x)
        self.assertEqual(sum(len(e["roster"]) for e in y["events"]), 240)
        assert_clean(y)

    @unittest.skipUnless(ZIP.exists(), "authorized NAR ZIP bytes not supplied")
    def test_missing_profile_crosswalk_remains_blocked(self):
        x = build_historical_material(ZIP, "2026-11-28T21:07:34+09:00", "2026-11-29T15:40:00+09:00")
        y = bind_profile_ids(x, [], "2026-11-29T15:40:00+09:00")
        self.assertFalse(y["formal_analysis_ready"])
        self.assertEqual(len(y["identity_crosswalk"]["unresolved_rows"]), 240)

    @unittest.skipUnless(ZIP.exists(), "authorized NAR ZIP bytes not supplied")
    def test_late_or_non_row_owned_profile_is_rejected(self):
        x = build_historical_material(ZIP, "2026-11-28T21:07:34+09:00", "2026-11-29T15:40:00+09:00")
        h = x["races"][0]["runners"][0]
        c = {**h["identity_candidate"], "native_horse_id": "NAR-X", "profile_url": "https://example.invalid/profile", "observed_at": "2026-11-29T15:40:00+09:00", "row_owned_profile_link": True}
        with self.assertRaisesRegex(ValueError, "CROSSWALK_NOT_PRESTART"):
            bind_profile_ids(x, [c], "2026-11-29T15:40:00+09:00")
        c["observed_at"] = "2026-11-29T15:00:00+09:00"
        c["row_owned_profile_link"] = False
        with self.assertRaisesRegex(ValueError, "ROW_OWNED_PROFILE_LINK_REQUIRED"):
            bind_profile_ids(x, [c], "2026-11-29T15:40:00+09:00")


if __name__ == "__main__":
    unittest.main()
