import json

import pytest

from focusflow.demo import make_demo_records
from focusflow.insights import recommendations
from focusflow.storage import Store, new_record, parse_upload


def test_roundtrip_through_json():
    s = Store(make_demo_records())
    again = parse_upload(s.to_json())
    assert len(again) == len(s.records)


def test_demo_has_all_kinds_and_frames():
    s = Store(make_demo_records())
    assert {r["kind"] for r in s.records} == {"asrs", "task", "checkin"}
    assert set(s.task_frame()["task"]) == {"cpt", "gonogo", "stroop", "span"}
    assert not s.checkin_frame().empty


@pytest.mark.parametrize("raw", ["{}", "[1]", json.dumps([{"id": "x", "ts": "t", "kind": "evil"}])])
def test_upload_validation(raw):
    with pytest.raises(ValueError):
        parse_upload(raw)


def test_latest_and_clear():
    s = Store()
    a = s.add(new_record("asrs", result={}))
    assert s.latest("asrs") is a
    s.clear()
    assert s.latest("asrs") is None


def test_recommendations_always_nonempty():
    assert recommendations({}, None, [])
    tips = recommendations({"cpt": 30, "gonogo": 90}, None, [])
    assert any("Attention lapses" in t for t in tips)
