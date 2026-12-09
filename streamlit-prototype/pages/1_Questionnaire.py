import streamlit as st

from focusflow import charts, ui
from focusflow.scoring import ASRS_OPTIONS, ASRS_QUESTIONS, asrs_message, score_asrs
from focusflow.storage import get_store, new_record

ui.setup("ASRS Questionnaire", "📝")
ui.disclaimer()
st.write("Answer based on how you have felt and behaved **over the past 6 months**. "
         "Source: WHO Adult ADHD Self-Report Scale (ASRS) v1.1.")

store = get_store()
with st.form("asrs"):
    answers = []
    for i, q in enumerate(ASRS_QUESTIONS):
        if i == 0:
            st.markdown("#### Part A")
        if i == 6:
            st.markdown("#### Part B")
        choice = st.radio(f"{i + 1}. {q}", ASRS_OPTIONS, index=None, horizontal=True, key=f"asrs_{i}")
        answers.append(choice)
    submitted = st.form_submit_button("See my result", type="primary")

if submitted:
    if any(a is None for a in answers):
        st.warning("Please answer every question.")
    else:
        result = score_asrs([ASRS_OPTIONS.index(a) for a in answers])
        store.add(new_record("asrs", result=result))
        st.session_state["last_asrs"] = result

result = st.session_state.get("last_asrs")
if result:
    st.divider()
    st.subheader("Your result")
    c1, c2, c3 = st.columns(3)
    c1.metric("Part A flagged items", f"{result['part_a_positive_items']} / 6")
    c2.metric("Screen", "Positive" if result["screen_positive"] else "Negative")
    c3.metric("Total score", f"{result['total']} / {result['total_max']}")
    st.write(asrs_message(result))
    st.plotly_chart(charts.asrs_bars(result), use_container_width=True)
