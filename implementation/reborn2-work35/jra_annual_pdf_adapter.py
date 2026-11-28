#!/usr/bin/env python3
"""Fail-closed reader for JRA annual-result PDF evidence.

The adapter authenticates bytes and metadata, but never guesses race values
from glyphs whose Unicode mapping is unsafe.  A separately reviewed page
observation can be bound to the exact PDF hash and projected without market or
payout data.  This is a research-only boundary, not a crawler or production
admission path.
"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

FORBIDDEN = frozenset({"odds", "popularity", "payback", "payout", "market", "人気", "払戻"})
ALLOWED_STATUS = frozenset({"FINISHED", "CANCELLED", "EXCLUDED", "DID_NOT_FINISH", "DISQUALIFIED"})


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def _run(*args: str) -> str:
    p = subprocess.run(args, check=True, text=True, capture_output=True)
    return p.stdout


def inspect_pdf(path: str | Path) -> dict:
    p = Path(path)
    info = _run("pdfinfo", str(p))
    text = _run("pdftotext", "-layout", str(p), "-")
    meta = {}
    for line in info.splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip().lower().replace(" ", "_")] = v.strip()
    # The 2025 JRA report uses custom glyph mapping.  Required Japanese labels
    # can survive while digits and symbols map to punctuation.  Presence of
    # labels is therefore not enough for numeric admission.
    placeholder_runs = len(re.findall(r"[!\"#$%&'()*+,./:;<=>?@\\^_`{|}~]{3,}", text))
    digit_count = len(re.findall(r"\d", text))
    safe_numeric_extraction = digit_count >= 100 and placeholder_runs < 20
    return {
        "sha256": sha256(p),
        "size_bytes": p.stat().st_size,
        "pages": int(meta.get("pages", "0")),
        "title": meta.get("title"),
        "creation_date": meta.get("creationdate"),
        "mod_date": meta.get("moddate"),
        "text_probe": {
            "digit_count": digit_count,
            "placeholder_runs": placeholder_runs,
            "safe_numeric_extraction": safe_numeric_extraction,
            "decision": "DIRECT_NUMERIC_EXTRACTION_ALLOWED" if safe_numeric_extraction else "GLYPH_MAPPING_REVIEW_REQUIRED",
        },
    }


def bind_reviewed_observation(path: str | Path, observation: dict) -> dict:
    inspection = inspect_pdf(path)
    if observation.get("source_sha256") != inspection["sha256"]:
        raise ValueError("SOURCE_SHA256_MISMATCH")
    if observation.get("review_method") not in {"VISUAL_PAGE_REVIEW", "AUTHORIZED_OCR_REVIEW"}:
        raise ValueError("REVIEW_METHOD_REQUIRED")
    if not observation.get("reviewed_at") or not observation.get("source_url"):
        raise ValueError("REVIEW_PROVENANCE_REQUIRED")
    page = observation.get("pdf_page")
    if not isinstance(page, int) or not 1 <= page <= inspection["pages"]:
        raise ValueError("PDF_PAGE_OUT_OF_RANGE")

    race = observation.get("race") or {}
    required = ("race_id", "race_date", "track", "race_no", "scheduled_time", "class_name", "surface", "turn", "course", "distance_m", "reported_starter_count")
    if any(race.get(k) in (None, "") for k in required):
        raise ValueError("RACE_FIELDS_INCOMPLETE")
    roster = observation.get("result_rows") or []
    if len(roster) != race["reported_starter_count"]:
        raise ValueError("REPORTED_STARTER_COUNT_MISMATCH")
    numbers = [r.get("horse_no") for r in roster]
    if len(set(numbers)) != len(numbers) or any(not isinstance(n, int) or n < 1 for n in numbers):
        raise ValueError("ROSTER_HORSE_NUMBER_INVALID")
    for row in roster:
        if row.get("status") not in ALLOWED_STATUS:
            raise ValueError("ROSTER_STATUS_INVALID")
        if row.get("native_horse_id") is not None:
            raise ValueError("PDF_NATIVE_ID_MUST_NOT_BE_INFERRED")
        if row.get("identity_status") != "PDF_NATIVE_ID_NOT_PUBLISHED":
            raise ValueError("IDENTITY_HOLD_REQUIRED")

    checkpoints = observation.get("checkpoints") or []
    labels = [x.get("label") for x in checkpoints]
    if labels != ["1コーナー", "2コーナー", "3コーナー", "4コーナー"]:
        raise ValueError("CHECKPOINT_LABELS_NOT_EXPLICIT")
    for cp in checkpoints:
        if cp.get("individual_ordinals_inferred") is not False:
            raise ValueError("INDIVIDUAL_ORDINAL_INFERENCE_FORBIDDEN")
        if "raw_group_notation" not in cp:
            raise ValueError("RAW_GROUP_NOTATION_STATE_REQUIRED")

    laps = observation.get("race_laps") or []
    if any(not isinstance(x, (int, float)) or x <= 0 for x in laps):
        raise ValueError("RACE_LAP_INVALID")
    expected = race["distance_m"] // 200
    if race["distance_m"] % 200 == 0 and len(laps) != expected:
        raise ValueError("RACE_LAP_COUNT_MISMATCH")

    encoded = json.dumps(observation, ensure_ascii=False).lower()
    if any(k.lower() in encoded for k in FORBIDDEN):
        raise ValueError("FORBIDDEN_MARKET_OR_PAYOUT_FIELD")
    return {
        "schema": "REBORN2_JRA_ANNUAL_RESULT_OBSERVATION_1",
        "fixed_engine": "V48",
        "source": {**inspection, "url": observation["source_url"], "reviewed_at": observation["reviewed_at"], "pdf_page": page},
        "race": race,
        "result_rows": roster,
        "checkpoints": checkpoints,
        "race_laps": laps,
        "guards": {
            "market_used": False,
            "payout_used": False,
            "native_ids_inferred": False,
            "group_notation_converted_to_exact_ordinals": False,
            "target_race_result_used": False,
            "production_changed": False,
        },
        "formal_admission": False,
        "holds": ["SOURCE_USE_PERMISSION_NOT_ESTABLISHED", "NATIVE_HORSE_ID_NOT_IN_PDF", "AUTOMATED_GLYPH_EXTRACTION_NOT_SAFE"],
    }


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--observation")
    ns = ap.parse_args()
    result = inspect_pdf(ns.pdf) if not ns.observation else bind_reviewed_observation(ns.pdf, json.loads(Path(ns.observation).read_text()))
    print(json.dumps(result, ensure_ascii=False, indent=2))
