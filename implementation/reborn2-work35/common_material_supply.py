#!/usr/bin/env python3
"""Common research supply projection for verified JRA/NAR source packets."""
from __future__ import annotations

import json

FORBIDDEN = ("odds", "popularity", "payback", "payout", "market", "人気", "払戻")


def project_jra(packet: dict) -> dict:
    if packet.get("schema") != "REBORN2_JRA_ANNUAL_RESULT_OBSERVATION_1":
        raise ValueError("JRA_SCHEMA_REJECTED")
    return {
        "circuit": "JRA",
        "event": packet["race"],
        "roster": packet["result_rows"],
        "roster_scope": "HISTORICAL_RESULT_ROWS_NOT_PRESTART_DECLARATION",
        "checkpoint_observations": packet["checkpoints"],
        "race_laps": packet["race_laps"],
        "evidence": packet["source"],
        "formal_admission": False,
        "holds": packet["holds"],
    }


def project_local(packet: dict) -> dict:
    if packet.get("schema") != "REBORN2_NAR_HISTORICAL_MATERIAL_1":
        raise ValueError("LOCAL_SCHEMA_REJECTED")
    events = []
    for row in packet.get("races", []):
        events.append({
            "event": row["race"],
            "roster": row["runners"],
            "checkpoint_observations": [
                {"horse_no": h["horse_no"], "passages": h.get("corner_passages", [])}
                for h in row["runners"]
            ],
        })
    return {
        "circuit": "LOCAL",
        "events": events,
        "evidence": packet["source"],
        "formal_admission": bool(packet.get("formal_analysis_ready")),
        "holds": [] if packet.get("formal_analysis_ready") else [packet.get("remaining_gate")],
    }


def assert_clean(material: dict) -> None:
    encoded = json.dumps(material, ensure_ascii=False).lower()
    for token in FORBIDDEN:
        if token.lower() in encoded:
            raise ValueError("FORBIDDEN_FIELD_LEAK:" + token)
