/* FocusFlow in-browser trials: CPT, Go/No-Go, Stroop, Digit span.
 * Talks to Streamlit with the raw component protocol (no build step).
 * Reaction times use performance.now(), stamped on the frame the stimulus is painted.
 */
(function () {
  "use strict";
  const root = document.getElementById("root");
  let started = false;

  // ---------- Streamlit protocol ----------
  function post(type, data) {
    window.parent.postMessage(Object.assign({ isStreamlitMessage: true, type: type }, data), "*");
  }
  const setValue = (v) => post("streamlit:setComponentValue", { value: v, dataType: "json" });

  window.addEventListener("message", (ev) => {
    if (!ev.data || ev.data.type !== "streamlit:render" || started) return;
    started = true;
    const a = ev.data.args;
    post("streamlit:setFrameHeight", { height: a.height || 560 });
    ({ cpt: runCPT, gonogo: runGoNoGo, stroop: runStroop, span: runSpan })[a.task](a.config, a.run_id);
  });
  post("streamlit:componentReady", { apiVersion: 1 });

  // ---------- helpers ----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; };
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function screen(html) { root.innerHTML = html; }
  function waitClick(id) {
    return new Promise((res) => document.getElementById(id).addEventListener("click", () => res(), { once: true }));
  }
  async function intro(title, bullets, btn) {
    screen(`<h2>${title}</h2><ul>${bullets.map((b) => `<li>${b}</li>`).join("")}</ul>
            <button id="go">${btn || "Start"}</button>`);
    await waitClick("go");
    root.focus();
    for (const n of [3, 2, 1]) { screen(`<div class="big">${n}</div>`); await sleep(700); }
  }
  function finish(task, run_id, trials) {
    screen(`<h2>Done</h2><p>Your results are being calculated below.</p><span class="tag">${trials.length} trials recorded</span>`);
    setValue({ task: task, run_id: run_id, trials: trials });
  }

  // ---------- timed stimulus engine (CPT, Go/No-Go) ----------
  async function runTimed(opts) {
    // opts: trials[], soa, stimMs, showStim(t), hideStim(), buildStage(), respondHint
    screen(`<div class="stage" id="stage"></div>
            <button id="resp" class="secondary">${opts.respondHint}</button>
            <div class="progress" id="prog"></div>`);
    const stage = document.getElementById("stage");
    let cur = null;
    function respond() {
      if (!cur) return;
      if (cur.responded) { cur.extra += 1; return; }
      if (cur.t0 === null) return;
      cur.responded = true;
      cur.rt = Math.round(performance.now() - cur.t0);
    }
    const onKey = (e) => { if (e.code === "Space") { e.preventDefault(); respond(); } };
    document.addEventListener("keydown", onKey);
    document.getElementById("resp").addEventListener("pointerdown", respond);

    const out = [];
    for (let i = 0; i < opts.trials.length; i++) {
      const t = opts.trials[i];
      cur = { i: i, stim: t.stim, is_target: t.is_target, responded: false, rt: null, extra: 0, t0: null };
      opts.showStim(stage, t);
      await nextFrame();
      cur.t0 = performance.now();
      const t0 = cur.t0;
      document.getElementById("prog").textContent = `${i + 1} / ${opts.trials.length}`;
      await sleep(opts.stimMs);
      stage.innerHTML = "";
      await sleep(Math.max(0, opts.soa - (performance.now() - t0)));
      out.push(cur);
    }
    cur = null;
    document.removeEventListener("keydown", onKey);
    return out.map((c) => ({ i: c.i, stim: c.stim, is_target: c.is_target, responded: c.responded, rt: c.rt, extra: c.extra }));
  }

  function balancedTrials(n, targetProb, targetStim, otherStims) {
    const nt = Math.round(n * targetProb);
    const list = [];
    for (let i = 0; i < n; i++) {
      list.push(i < nt ? { stim: targetStim, is_target: true }
                       : { stim: otherStims[Math.floor(Math.random() * otherStims.length)], is_target: false });
    }
    return shuffle(list);
  }

  // ---------- 1. CPT ----------
  async function runCPT(cfg, run_id) {
    await intro("Sustained Attention Test", [
      "Letters flash briefly, one at a time.",
      "Press <b>SPACE</b> (or tap the button) every time you see the letter <b>X</b>.",
      "Do <b>not</b> respond to any other letter.",
      `Takes about ${Math.round(cfg.n_trials * cfg.soa / 60000 * 10) / 10} minutes. Stay focused until the end.`,
    ]);
    const others = "ABCDEFGHJKLMNOPRSTUVWZ".split("");
    const trials = balancedTrials(cfg.n_trials, cfg.target_prob, "X", others);
    const out = await runTimed({
      trials: trials, soa: cfg.soa, stimMs: cfg.stim_ms, respondHint: "Tap here if you see X",
      showStim: (stage, t) => { stage.innerHTML = `<div class="letter">${t.stim}</div>`; },
    });
    finish("cpt", run_id, out);
  }

  // ---------- 2. Go / No-Go ----------
  async function runGoNoGo(cfg, run_id) {
    await intro("Go / No-Go", [
      "A circle appears on screen.",
      "<b style='color:#4ADE80'>GREEN</b> circle: press <b>SPACE</b> (or tap) as fast as you can.",
      "<b style='color:#F87171'>RED</b> circle: do <b>nothing</b>.",
      "Speed matters, but so does holding back.",
    ]);
    const trials = balancedTrials(cfg.n_trials, cfg.go_prob, "green", ["red"]);
    const colors = { green: "#4ADE80", red: "#F87171" };
    const out = await runTimed({
      trials: trials, soa: cfg.soa, stimMs: cfg.stim_ms, respondHint: "Tap here for GREEN",
      showStim: (stage, t) => { stage.innerHTML = `<div class="circle" style="background:${colors[t.stim]}"></div>`; },
    });
    finish("gonogo", run_id, out);
  }

  // ---------- 3. Stroop ----------
  async function runStroop(cfg, run_id) {
    const names = ["RED", "GREEN", "BLUE", "YELLOW"];
    const hex = { RED: "#F87171", GREEN: "#4ADE80", BLUE: "#60A5FA", YELLOW: "#FACC15" };
    const keys = { r: "RED", g: "GREEN", b: "BLUE", y: "YELLOW" };
    await intro("Stroop Colour-Word Test", [
      "A colour word appears, printed in a colour.",
      "Choose the <b>ink colour</b>, not what the word says.",
      "Use the buttons or keys <b>R G B Y</b>. Be fast but accurate.",
    ]);
    const trials = [];
    for (let i = 0; i < cfg.n_trials; i++) {
      const congruent = i < cfg.n_trials / 2;
      const word = names[Math.floor(Math.random() * 4)];
      let ink = word;
      if (!congruent) { const o = names.filter((n) => n !== word); ink = o[Math.floor(Math.random() * 3)]; }
      trials.push({ word: word, ink: ink, congruent: congruent });
    }
    shuffle(trials);
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i];
      screen(`<div class="stage"><div class="word" style="color:${hex[t.ink]}">${t.word}</div></div>
              <div class="row">${names.map((n) => `<button data-c="${n}" class="secondary" style="border-bottom:4px solid ${hex[n]}">${n}</button>`).join("")}</div>
              <div class="progress">${i + 1} / ${trials.length}</div>`);
      await nextFrame();
      const t0 = performance.now();
      const choice = await new Promise((res) => {
        const done = (c) => { document.removeEventListener("keydown", onKey); res(c); };
        const onKey = (e) => { if (keys[e.key.toLowerCase()]) done(keys[e.key.toLowerCase()]); };
        document.addEventListener("keydown", onKey);
        root.querySelectorAll("button[data-c]").forEach((b) => b.addEventListener("pointerdown", () => done(b.dataset.c), { once: true }));
      });
      const rt = Math.round(performance.now() - t0);
      out.push({ i: i, word: t.word, ink: t.ink, congruent: t.congruent, choice: choice, correct: choice === t.ink, rt: rt });
      screen(`<div class="stage"></div>`);
      await sleep(350);
    }
    finish("stroop", run_id, out);
  }

  // ---------- 4. Digit span ----------
  async function runSpan(cfg, run_id) {
    await intro("Digit Span (Working Memory)", [
      "Digits appear one at a time. Remember them.",
      "<b>Forward</b> round: enter them in the same order.",
      "<b>Backward</b> round: enter them in reverse order.",
      "Sequences get longer until you miss two in a row.",
    ]);
    const out = [];
    for (const direction of ["forward", "backward"]) {
      if (direction === "backward") {
        screen(`<h2>Now backward</h2><p>Enter each sequence in <b>reverse</b> order.</p><button id="go">Continue</button>`);
        await waitClick("go");
      }
      let len = cfg.start_length, misses = 0;
      while (len <= cfg.max_length && misses < 2) {
        const seq = Array.from({ length: len }, () => Math.floor(Math.random() * 10));
        for (let k = 0; k < seq.length; k++) {
          if (k > 0 && seq[k] === seq[k - 1]) { /* repeated digit: brief gap already shows it */ }
          screen(`<div class="stage"><div class="digits">${seq[k]}</div></div><div class="progress">${direction} · length ${len}</div>`);
          await sleep(800);
          screen(`<div class="stage"></div>`);
          await sleep(300);
        }
        const answer = await collectDigits(len, direction);
        const expected = direction === "forward" ? seq : seq.slice().reverse();
        const correct = answer.length === expected.length && answer.every((d, i) => d === expected[i]);
        out.push({ direction: direction, length: len, correct: correct, seq: seq.join(""), answer: answer.join("") });
        if (correct) { misses = 0; len += 1; } else { misses += 1; }
      }
    }
    finish("span", run_id, out);
  }

  function collectDigits(len, direction) {
    return new Promise((res) => {
      const entered = [];
      screen(`<p>Enter the ${len} digits${direction === "backward" ? " in <b>reverse</b> order" : ""}</p>
              <div class="entry" id="entry">&nbsp;</div>
              <div class="pad">${[1,2,3,4,5,6,7,8,9].map((d) => `<button data-d="${d}" class="secondary">${d}</button>`).join("")}
                <button id="clr" class="secondary">⌫</button><button data-d="0" class="secondary">0</button><button id="ok">OK</button></div>`);
      const entry = document.getElementById("entry");
      const redraw = () => { entry.textContent = entered.join(" ") || "\u00a0"; };
      root.querySelectorAll("button[data-d]").forEach((b) => b.addEventListener("click", () => {
        if (entered.length < len) { entered.push(parseInt(b.dataset.d, 10)); redraw(); }
      }));
      document.getElementById("clr").addEventListener("click", () => { entered.pop(); redraw(); });
      document.getElementById("ok").addEventListener("click", () => res(entered.slice()));
    });
  }
})();
