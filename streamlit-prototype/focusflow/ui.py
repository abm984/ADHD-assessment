"""Shared Streamlit UI helpers."""
from __future__ import annotations

import streamlit as st

DISCLAIMER = (
    "**Not a diagnosis.** FocusFlow is an educational screening and self-tracking tool. "
    "Only a qualified clinician can diagnose ADHD. If you are struggling, please speak to a doctor "
    "or mental-health professional. In a crisis, contact your local emergency number."
)

CSS = """
<style>
.block-container { padding-top: 2rem; max-width: 1050px; }
.ff-card { background:#171B2E; border:1px solid #262C48; border-radius:14px; padding:18px 20px; margin-bottom:12px; }
.ff-card h4 { margin:0 0 4px; }
.ff-muted { color:#9AA3C7; font-size:.92rem; }
[data-testid="stMetricValue"] { font-size:1.7rem; }
</style>
"""


def setup(title: str, icon: str = "🧠") -> None:
    st.set_page_config(page_title=f"{title} · FocusFlow", page_icon=icon, layout="wide")
    st.markdown(CSS, unsafe_allow_html=True)
    st.title(f"{icon} {title}")


def disclaimer() -> None:
    st.info(DISCLAIMER, icon="⚠️")


def card(title: str, body: str) -> None:
    st.markdown(f'<div class="ff-card"><h4>{title}</h4><div class="ff-muted">{body}</div></div>',
                unsafe_allow_html=True)
