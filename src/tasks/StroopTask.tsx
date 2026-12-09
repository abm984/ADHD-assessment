import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { StroopTrial } from "../lib/types";
import { frame, isQuick, pick, shuffle, sleep } from "./util";

const NAMES = ["RED", "GREEN", "BLUE", "YELLOW"] as const;
type Name = (typeof NAMES)[number];
const HEX: Record<Name, string> = { RED: "#f87171", GREEN: "#4ade80", BLUE: "#60a5fa", YELLOW: "#facc15" };
const KEYS: Record<string, Name> = { r: "RED", g: "GREEN", b: "BLUE", y: "YELLOW" };

export default function StroopTask({ onDone, count, practice }: { onDone: (t: StroopTrial[]) => void; count?: number; practice?: boolean }) {
  const [N] = useState(() => count ?? (isQuick() ? 6 : practice ? 5 : 48));
  const [shown, setShown] = useState<{ word: Name; ink: Name } | null>(null);
  const [idx, setIdx] = useState(0);
  const [fb, setFb] = useState<"✓" | "✗" | null>(null);
  const answer = useRef<((c: Name) => void) | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  const choose = (c: Name) => answer.current?.(c);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const c = KEYS[e.key.toLowerCase()]; if (c) choose(c); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let dead = false;
    (async () => {
      await sleep(0);
      const plan = shuffle(Array.from({ length: N }, (_, i) => {
        const congruent = i < N / 2;
        const word = pick(NAMES);
        return { word, ink: congruent ? word : pick(NAMES.filter((n) => n !== word)), congruent };
      }));
      const out: StroopTrial[] = [];
      for (let i = 0; i < plan.length; i++) {
        if (dead) return;
        const t = plan[i];
        flushSync(() => { setShown({ word: t.word, ink: t.ink }); setIdx(i + 1); setFb(null); });
        await frame();
        const t0 = performance.now();
        const c = await new Promise<Name>((res) => { answer.current = res; });
        answer.current = null;
        const rt = Math.round(performance.now() - t0);
        const correct = c === t.ink;
        out.push({ i, congruent: t.congruent, correct, rt });
        setShown(null);
        setFb(correct ? "✓" : "✗");
        await sleep(350);
      }
      if (!dead) done.current(out);
    })();
    return () => { dead = true; answer.current = null; };
  }, []);

  return (
    <div>
      <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={N} aria-valuenow={idx}><div style={{ width: `${(idx / N) * 100}%` }} /></div>
      <div className="stage" style={{ cursor: "default" }}>
        {shown ? <div className="word" style={{ color: HEX[shown.ink] }}>{shown.word}</div> : <span className="fixation">+</span>}
        {fb && <div className="fb" aria-live="polite" style={{ color: fb === "✓" ? "#4ade80" : "#f87171" }}>{fb}</div>}
      </div>
      <div className="colorbtns">
        {NAMES.map((n) => (
          <button key={n} className="btn ghost" style={{ ["--c" as string]: HEX[n] }} onPointerDown={() => choose(n)}>{n} <small className="muted">({n[0]})</small></button>
        ))}
      </div>
      <p className="muted center">{practice ? "Practice · " : ""}Choose the INK colour · {idx}/{N}</p>
    </div>
  );
}
