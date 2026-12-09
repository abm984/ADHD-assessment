import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { SignalTrial } from "../lib/types";
import { frame, isQuick, pick, shuffle, sleep } from "./util";

export type SignalVariant = "cpt" | "gonogo" | "nback";

export const SIGNAL_CONFIG = {
  cpt: { n: 120, soa: 1500, stimMs: 250, hint: "Tap or press SPACE when you see X" },
  gonogo: { n: 100, soa: 1200, stimMs: 500, hint: "Tap or press SPACE for GREEN only" },
  nback: { n: 40, soa: 2200, stimMs: 700, hint: "Tap or press SPACE if it matches 2 letters ago" },
} as const;

interface Planned { stim: string; isTarget: boolean }

export function planSignalTrials(variant: SignalVariant, n: number): Planned[] {
  if (variant === "cpt") {
    const others = "ABCDEFGHJKLMNOPRSTUVWZ".split("");
    const nt = Math.round(n * 0.2);
    return shuffle(Array.from({ length: n }, (_, i) => (i < nt ? { stim: "X", isTarget: true } : { stim: pick(others), isTarget: false })));
  }
  if (variant === "gonogo") {
    const ng = Math.round(n * 0.75);
    return shuffle(Array.from({ length: n }, (_, i) => ({ stim: i < ng ? "green" : "red", isTarget: i < ng })));
  }
  // 2-back: ~30% targets, the first two items can never be targets
  const pool = "BCDFGHKLMNPR".split("");
  const seq: Planned[] = [];
  for (let i = 0; i < n; i++) {
    if (i >= 2 && Math.random() < 0.3) {
      seq.push({ stim: seq[i - 2].stim, isTarget: true });
    } else {
      let s = pick(pool);
      while (i >= 2 && s === seq[i - 2].stim) s = pick(pool);
      seq.push({ stim: s, isTarget: false });
    }
  }
  return seq;
}

interface Cur extends SignalTrial { t0: number | null }

export default function SignalTask({ variant, onDone }: { variant: SignalVariant; onDone: (t: SignalTrial[]) => void }) {
  const base = SIGNAL_CONFIG[variant];
  const cfg = useMemo(() => ({ ...base, n: isQuick() ? 10 : base.n }), [base]);
  const [stim, setStim] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [pressed, setPressed] = useState(false);
  const cur = useRef<Cur | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  const respond = useCallback(() => {
    setPressed(true);
    setTimeout(() => setPressed(false), 110);
    const c = cur.current;
    if (!c || c.t0 === null) return;
    if (c.responded) { c.extra += 1; return; }
    c.responded = true;
    c.rt = Math.round(performance.now() - c.t0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === "Space") { e.preventDefault(); respond(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [respond]);

  useEffect(() => {
    let dead = false;
    (async () => {
      await sleep(0); // leave the effect before using flushSync
      const plan = planSignalTrials(variant, cfg.n);
      const out: SignalTrial[] = [];
      for (let i = 0; i < plan.length; i++) {
        if (dead) return;
        const c: Cur = { i, stim: plan[i].stim, isTarget: plan[i].isTarget, responded: false, rt: null, extra: 0, t0: null };
        cur.current = c;
        flushSync(() => { setStim(c.stim); setProgress(i + 1); });
        await frame();
        const t0 = (c.t0 = performance.now()); // stamped on the frame the stimulus is painted
        await sleep(cfg.stimMs);
        if (dead) return;
        setStim(null);
        await sleep(Math.max(0, cfg.soa - (performance.now() - t0)));
        out.push({ i, stim: c.stim, isTarget: c.isTarget, responded: c.responded, rt: c.rt, extra: c.extra });
      }
      cur.current = null;
      if (!dead) done.current(out);
    })();
    return () => { dead = true; cur.current = null; };
  }, [variant, cfg]);

  return (
    <div>
      <div className="progress-bar"><div style={{ width: `${(progress / cfg.n) * 100}%` }} /></div>
      <div className={"stage" + (pressed ? " pressed" : "")} onPointerDown={respond} role="button" aria-label={cfg.hint}>
        {stim === null ? <span className="fixation">+</span>
          : variant === "gonogo" ? <div className="circle" style={{ background: stim === "green" ? "#4ade80" : "#f87171", color: stim === "green" ? "#4ade80" : "#f87171" }} />
          : <div className="letter">{stim}</div>}
      </div>
      <p className="muted center">{cfg.hint} · {progress}/{cfg.n}</p>
    </div>
  );
}
