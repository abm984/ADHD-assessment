import { useEffect, useRef, useState } from "react";
import type { SpanTrial } from "../lib/types";
import { pick, sleep } from "./util";

const START = 3, MAX = 9;

export default function SpanTask({ onDone }: { onDone: (t: SpanTrial[]) => void }) {
  const [phase, setPhase] = useState<"show" | "input" | "note">("note");
  const [digit, setDigit] = useState<number | null>(null);
  const [info, setInfo] = useState({ direction: "forward" as SpanTrial["direction"], length: START });
  const [entered, setEntered] = useState<number[]>([]);
  const submit = useRef<((a: number[]) => void) | null>(null);
  const enteredRef = useRef<number[]>([]);
  enteredRef.current = entered;
  const done = useRef(onDone);
  done.current = onDone;

  const press = (d: number) => setEntered((e) => (e.length < info.length ? [...e, d] : e));
  useEffect(() => {
    if (phase !== "input") return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(Number(e.key));
      else if (e.key === "Backspace") setEntered((x) => x.slice(0, -1));
      else if (e.key === "Enter") submit.current?.(enteredRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    let dead = false;
    (async () => {
      const out: SpanTrial[] = [];
      for (const direction of ["forward", "backward"] as const) {
        setInfo({ direction, length: START });
        setPhase("note");
        await sleep(direction === "forward" ? 600 : 2600);
        let length = START, misses = 0;
        while (length <= MAX && misses < 2) {
          if (dead) return;
          setInfo({ direction, length });
          const seq = Array.from({ length }, () => pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
          setPhase("show");
          for (const d of seq) {
            setDigit(d); await sleep(800);
            setDigit(null); await sleep(300);
            if (dead) return;
          }
          setEntered([]);
          setPhase("input");
          const ans = await new Promise<number[]>((res) => { submit.current = res; });
          submit.current = null;
          const expected = direction === "forward" ? seq : [...seq].reverse();
          const correct = ans.length === expected.length && ans.every((d, i) => d === expected[i]);
          out.push({ direction, length, correct });
          if (correct) { misses = 0; length++; } else misses++;
        }
      }
      if (!dead) done.current(out);
    })();
    return () => { dead = true; submit.current = null; };
  }, []);

  const rev = info.direction === "backward";
  return (
    <div>
      <p className="center"><span className="tag">{info.direction}</span> <span className="tag">length {info.length}</span></p>
      {phase === "note" && <div className="stage" style={{ cursor: "default" }}><div className="center"><h2>{rev ? "Now backward" : "Get ready"}</h2><p className="muted">{rev ? "Enter each sequence in REVERSE order." : "Watch the digits."}</p></div></div>}
      {phase === "show" && <div className="stage" style={{ cursor: "default" }}>{digit !== null ? <div className="digits">{digit}</div> : <span className="fixation">+</span>}</div>}
      {phase === "input" && (
        <div style={{ minHeight: 330 }}>
          <p className="center muted">Enter the {info.length} digits{rev ? " in REVERSE order" : ""} (keyboard works too)</p>
          <div className="entry">{entered.join(" ") || "\u00a0"}</div>
          <div className="pad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} className="btn ghost" onClick={() => press(d)}>{d}</button>)}
            <button className="btn ghost" onClick={() => setEntered((e) => e.slice(0, -1))}>⌫</button>
            <button className="btn ghost" onClick={() => press(0)}>0</button>
            <button className="btn" onClick={() => submit.current?.(entered)}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
}
