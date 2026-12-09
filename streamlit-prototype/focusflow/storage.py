"""Record storage.

Default: records live in ``st.session_state`` only. A deployed app is shared by
every visitor, so writing to a server file would mix people's health-adjacent
data. Users can download/upload their data as JSON instead.

Set ``FOCUSFLOW_PERSIST=1`` for a single-user local install to also keep records
in ``data/records.json``.
"""
from __future__ import annotations

import json
import os
import uuid
from datetime import datetime
from pathlib import Path

import pandas as pd

PERSIST_PATH = Path(__file__).resolve().parent.parent / "data" / "records.json"


def _persist_enabled() -> bool:
    return os.environ.get("FOCUSFLOW_PERSIST") == "1"


def new_record(kind: str, **fields) -> dict:
    return {"id": uuid.uuid4().hex[:10], "ts": datetime.now().isoformat(timespec="seconds"),
            "kind": kind, **fields}


class Store:
    """Thin wrapper over a list of record dicts."""

    def __init__(self, records: list[dict] | None = None):
        self.records: list[dict] = records if records is not None else []

    def add(self, record: dict) -> dict:
        self.records.append(record)
        self._save()
        return record

    def of_kind(self, kind: str, task: str | None = None) -> list[dict]:
        return [r for r in self.records
                if r["kind"] == kind and (task is None or r.get("task") == task)]

    def latest(self, kind: str, task: str | None = None) -> dict | None:
        rows = self.of_kind(kind, task)
        return max(rows, key=lambda r: r["ts"]) if rows else None

    def replace_all(self, records: list[dict]) -> None:
        self.records[:] = records
        self._save()

    def clear(self) -> None:
        self.replace_all([])

    def to_json(self) -> str:
        return json.dumps(self.records, indent=2)

    def task_frame(self) -> pd.DataFrame:
        rows = [{"ts": pd.to_datetime(r["ts"]), "task": r["task"], "score": r["score"], **r["metrics"]}
                for r in self.of_kind("task")]
        return pd.DataFrame(rows).sort_values("ts") if rows else pd.DataFrame()

    def checkin_frame(self) -> pd.DataFrame:
        rows = [{"ts": pd.to_datetime(r["ts"]), **r["values"]} for r in self.of_kind("checkin")]
        return pd.DataFrame(rows).sort_values("ts") if rows else pd.DataFrame()

    def _save(self) -> None:
        if _persist_enabled():
            PERSIST_PATH.parent.mkdir(exist_ok=True)
            PERSIST_PATH.write_text(self.to_json(), encoding="utf-8")


def parse_upload(raw: bytes | str) -> list[dict]:
    """Validate an uploaded JSON export; raises ValueError on bad input."""
    data = json.loads(raw)
    if not isinstance(data, list):
        raise ValueError("expected a JSON list of records")
    for r in data:
        if not isinstance(r, dict) or not {"id", "ts", "kind"} <= r.keys() \
                or r["kind"] not in ("task", "asrs", "checkin"):
            raise ValueError("file does not look like a FocusFlow export")
    return data


def get_store() -> Store:
    """Per-session store (Streamlit)."""
    import streamlit as st

    if "store" not in st.session_state:
        loaded = []
        if _persist_enabled() and PERSIST_PATH.exists():
            loaded = json.loads(PERSIST_PATH.read_text(encoding="utf-8"))
        st.session_state["store"] = Store(loaded)
    return st.session_state["store"]
