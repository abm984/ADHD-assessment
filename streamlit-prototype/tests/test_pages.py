"""Smoke tests: every page renders without exceptions."""
from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

from focusflow.demo import make_demo_records
from focusflow.storage import Store

ROOT = Path(__file__).resolve().parent.parent
PAGES = ["app.py"] + sorted(f"pages/{p.name}" for p in (ROOT / "pages").glob("*.py"))


@pytest.mark.parametrize("page", PAGES)
def test_page_renders_empty(page):
    at = AppTest.from_file(str(ROOT / page), default_timeout=30).run()
    assert not at.exception, at.exception


@pytest.mark.parametrize("page", ["pages/6_Results.py", "pages/7_Wellbeing.py"])
def test_page_renders_with_demo_data(page):
    at = AppTest.from_file(str(ROOT / page), default_timeout=30)
    at.session_state["store"] = Store(make_demo_records())
    at.run()
    assert not at.exception, at.exception
