import streamlit as st
import streamlit.components.v1 as components

from focusflow import charts, ui
from focusflow.storage import get_store, new_record

ui.setup("Wellbeing Toolkit", "🌿")
ui.disclaimer()
store = get_store()

tab1, tab2, tab3, tab4 = st.tabs(["Daily check-in", "Breathing", "Grounding", "Focus habits"])

with tab1:
    with st.form("checkin"):
        c1, c2, c3 = st.columns(3)
        mood = c1.slider("Mood", 1, 5, 3, help="1 = very low, 5 = very good")
        energy = c2.slider("Energy", 1, 5, 3)
        focus = c3.slider("Focus today", 1, 5, 3)
        sleep = st.number_input("Hours slept last night", 0.0, 14.0, 7.0, 0.5)
        note = st.text_input("Anything on your mind? (optional, stays in this session)")
        if st.form_submit_button("Save check-in", type="primary"):
            store.add(new_record("checkin", values={"mood": mood, "energy": energy, "focus": focus,
                                                    "sleep_hours": sleep, "note": note}))
            st.success("Saved.")
    df = store.checkin_frame()
    if not df.empty:
        st.plotly_chart(charts.checkin_trend(df), use_container_width=True)
        if len(df) >= 3 and df["sleep_hours"].corr(df["focus"]) > 0.4:
            st.info("In your data, nights with more sleep go with better focus.")

with tab2:
    st.write("**Box breathing** calms the nervous system. Follow the circle for 4 rounds: "
             "in 4 · hold 4 · out 4 · hold 4.")
    components.html("""
    <div style="display:flex;flex-direction:column;align-items:center;font-family:sans-serif;color:#E8EAF6">
      <div id="c" style="width:90px;height:90px;border-radius:50%;background:#7C9CFF;
           transition:transform 4s ease-in-out;margin:60px 0 40px"></div>
      <div id="t" style="font-size:1.6rem;height:2rem">Press start</div>
      <button id="b" style="margin-top:16px;padding:10px 24px;border:0;border-radius:10px;background:#7C9CFF;
           font-weight:700;cursor:pointer">Start</button>
    </div>
    <script>
    const c=document.getElementById('c'),t=document.getElementById('t'),b=document.getElementById('b');
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    b.onclick=async()=>{b.disabled=true;
      for(let i=1;i<=4;i++){
        t.textContent='Breathe in';  c.style.transform='scale(2.2)'; await sleep(4000);
        t.textContent='Hold';        await sleep(4000);
        t.textContent='Breathe out'; c.style.transform='scale(1)';   await sleep(4000);
        t.textContent='Hold';        await sleep(4000);}
      t.textContent='Well done'; b.disabled=false;};
    </script>""", height=380)

with tab3:
    st.write("**5-4-3-2-1 grounding** brings attention back to the present when your mind is racing.")
    steps = [("5", "things you can **see**"), ("4", "things you can **feel**"),
             ("3", "things you can **hear**"), ("2", "things you can **smell**"),
             ("1", "thing you can **taste**")]
    done = [st.checkbox(f"Name **{n}** {txt}", key=f"g{n}") for n, txt in steps]
    if all(done):
        st.success("Take one slow breath. Notice how your body feels now.")

with tab4:
    st.markdown("""
- **Pomodoro:** 25 minutes of one task, then a 5 minute break. Adjust to 15/3 if 25 feels long.
- **Body doubling:** work alongside someone (in person or on a call) to stay on task.
- **Two-minute rule:** if it takes under two minutes, do it now. Otherwise write it down.
- **Externalise:** calendar alerts, sticky notes and one capture list reduce what you must remember.
- **Move:** 10 minutes of brisk exercise reliably improves attention for the next hour or two.
- **Sleep and light:** regular sleep times and morning daylight support focus and mood.
""")
    st.caption("If symptoms affect work, study or relationships, speak to a GP or mental-health professional.")
