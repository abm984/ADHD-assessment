"""FocusFlow home page. Run with: streamlit run app.py"""
import streamlit as st

from focusflow import ui
from focusflow.demo import make_demo_records
from focusflow.storage import get_store

ui.setup("FocusFlow", "🧠")
store = get_store()

st.markdown("##### Check your attention, track it over time, and look after your mind.")
ui.disclaimer()

c1, c2, c3 = st.columns(3)
with c1:
    ui.card("1 · Questionnaire", "The WHO ASRS-v1.1 self-report screener (18 questions, ~3 min).")
with c2:
    ui.card("2 · Cognitive trials", "Four short, timed tasks that measure sustained attention, impulse control, "
                                     "cognitive control and working memory.")
with c3:
    ui.card("3 · Wellbeing", "Daily mood/sleep check-ins, breathing and grounding exercises, "
                              "and tips tailored to your results.")

st.subheader("Start here")
st.page_link("pages/1_Questionnaire.py", label="Take the ASRS questionnaire", icon="📝")
st.page_link("pages/2_Attention_Test.py", label="Sustained attention (CPT)", icon="🎯")
st.page_link("pages/3_Go_NoGo.py", label="Go / No-Go (impulse control)", icon="🚦")
st.page_link("pages/4_Stroop.py", label="Stroop (cognitive control)", icon="🎨")
st.page_link("pages/5_Digit_Span.py", label="Digit span (working memory)", icon="🔢")
st.page_link("pages/6_Results.py", label="Results dashboard", icon="📊")
st.page_link("pages/7_Wellbeing.py", label="Wellbeing toolkit", icon="🌿")

st.divider()
st.subheader("Your data")
st.caption("Everything stays in this browser session. Nothing is saved on the server. "
           "Download your data on the Results page to keep it.")
if st.button("Load demo data (8 synthetic sessions)", disabled=bool(store.records)):
    store.replace_all(make_demo_records())
    st.success("Demo data loaded. Open the Results page.")
    st.rerun()
if store.records:
    st.write(f"{len(store.records)} records in this session.")

with st.expander("How the science works"):
    st.markdown(
        "- **CPT** and **Go/No-Go** are signal-detection tasks: misses show inattention, false alarms "
        "show impulsivity, and reaction-time variability is a well-studied marker of fluctuating attention.\n"
        "- **Stroop** measures how much slower you are when automatic reading conflicts with the task.\n"
        "- **Digit span** measures working-memory capacity (forward) and manipulation (backward).\n"
        "- Domain scores (0-100) use illustrative reference ranges, **not clinical norms**. "
        "Use them to compare *yourself* over time.")
