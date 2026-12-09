import streamlit as st

from focusflow import charts, ui
from focusflow.insights import recommendations
from focusflow.scoring import asrs_message
from focusflow.storage import get_store, parse_upload
from focusflow.tasks import TASKS

ui.setup("Results", "📊")
ui.disclaimer()
store = get_store()

tasks_df = store.task_frame()
asrs = store.latest("asrs")
checkins = sorted(store.of_kind("checkin"), key=lambda r: r["ts"])

if tasks_df.empty and not asrs:
    st.info("No results yet. Take the questionnaire or a trial, or load demo data on the home page.")

if asrs:
    st.subheader("Questionnaire (ASRS)")
    r = asrs["result"]
    c1, c2 = st.columns([1, 1])
    with c1:
        st.metric("Part A screen", "Positive" if r["screen_positive"] else "Negative",
                  f"{r['part_a_positive_items']}/6 flagged items", delta_color="off")
        st.write(asrs_message(r))
    with c2:
        st.plotly_chart(charts.asrs_bars(r), use_container_width=True)

latest_scores: dict[str, int] = {}
if not tasks_df.empty:
    st.subheader("Cognitive trials")
    latest = tasks_df.sort_values("ts").groupby("task").tail(1)
    latest_scores = dict(zip(latest["task"], latest["score"].astype(int)))
    left, right = st.columns(2)
    if len(latest_scores) >= 3:
        left.plotly_chart(charts.radar(latest_scores), use_container_width=True)
    else:
        left.info("Complete at least 3 different trials to see your profile radar.")
    right.plotly_chart(charts.score_trend(tasks_df), use_container_width=True)
    with st.expander("Raw metrics"):
        st.dataframe(tasks_df.drop(columns=[]), use_container_width=True, hide_index=True)

if not store.checkin_frame().empty:
    st.subheader("Mood & sleep")
    st.plotly_chart(charts.checkin_trend(store.checkin_frame()), use_container_width=True)

if store.records:
    st.subheader("Suggestions for you")
    for tip in recommendations(latest_scores, asrs["result"] if asrs else None, checkins):
        st.markdown(f"- {tip}")
    st.caption("General wellbeing ideas, not medical advice.")

st.divider()
st.subheader("Your data")
d1, d2, d3 = st.columns(3)
d1.download_button("Download JSON", store.to_json(), "focusflow_data.json", "application/json",
                   disabled=not store.records)
up = d2.file_uploader("Restore a previous export", type="json", label_visibility="collapsed")
if up is not None and st.session_state.get("_uploaded") != up.file_id:
    try:
        store.replace_all(parse_upload(up.getvalue()))
        st.session_state["_uploaded"] = up.file_id
        st.rerun()
    except (ValueError, KeyError) as e:
        st.error(f"Could not import: {e}")
if d3.button("Delete all my data", disabled=not store.records):
    store.clear()
    st.rerun()
