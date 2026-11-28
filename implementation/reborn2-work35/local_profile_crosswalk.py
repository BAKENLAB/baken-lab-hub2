#!/usr/bin/env python3
"""Bind Work20 NAR CSV rows to row-owned official profile IDs, fail closed."""
from __future__ import annotations

import copy
from datetime import datetime


def _time(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def bind_profile_ids(packet: dict, crosswalk: list[dict], target_cutoff: str) -> dict:
    out = copy.deepcopy(packet)
    if out.get("guards", {}).get("target_result_used") is not False:
        raise ValueError("TARGET_RESULT_GUARD_REQUIRED")
    cutoff = _time(target_cutoff)
    by_key = {}
    for entry in crosswalk:
        key = tuple(entry.get(k) for k in ("horse_name", "birth_date", "sire", "dam", "damsire"))
        if any(v in (None, "") for v in key):
            raise ValueError("CROSSWALK_IDENTITY_FIELDS_INCOMPLETE")
        if key in by_key:
            raise ValueError("CROSSWALK_IDENTITY_DUPLICATE")
        if not entry.get("native_horse_id") or not entry.get("profile_url") or not entry.get("observed_at"):
            raise ValueError("CROSSWALK_PROVENANCE_INCOMPLETE")
        if _time(entry["observed_at"]) >= cutoff:
            raise ValueError("CROSSWALK_NOT_PRESTART")
        if entry.get("row_owned_profile_link") is not True:
            raise ValueError("ROW_OWNED_PROFILE_LINK_REQUIRED")
        by_key[key] = entry

    ids = {}
    unresolved = []
    for race in out.get("races", []):
        for runner in race.get("runners", []):
            candidate = runner.get("identity_candidate") or {}
            key = tuple(candidate.get(k) for k in ("horse_name", "birth_date", "sire", "dam", "damsire"))
            entry = by_key.get(key)
            if not entry:
                unresolved.append({"race_id": runner.get("race_id"), "horse_no": runner.get("horse_no"), "horse_name": runner.get("horse_name")})
                continue
            native = entry["native_horse_id"]
            prior = ids.setdefault(native, key)
            if prior != key:
                raise ValueError("NATIVE_ID_COLLISION")
            runner["native_horse_id"] = native
            runner["identity_status"] = "OFFICIAL_PROFILE_ID_VERIFIED"
            runner["profile_evidence"] = {"profile_url": entry["profile_url"], "observed_at": entry["observed_at"], "row_owned_profile_link": True}

    all_runners = [h for r in out.get("races", []) for h in r.get("runners", [])]
    out["accepted_counts"]["native_horse_ids"] = sum(bool(x.get("native_horse_id")) for x in all_runners)
    out["identity_crosswalk"] = {"provided": len(crosswalk), "bound_rows": out["accepted_counts"]["native_horse_ids"], "unresolved_rows": unresolved}
    out["formal_analysis_ready"] = bool(all_runners) and not unresolved and all(x.get("native_horse_id") for x in all_runners)
    out["remaining_gate"] = None if out["formal_analysis_ready"] else "NAR_PROFILE_ID_CROSSWALK_REQUIRED"
    return out
