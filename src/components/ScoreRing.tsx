import { motion } from "framer-motion";

export default function ScoreRing({ score, size = 160, label }: { score: number; size?: number; label?: string }) {
  const r = size / 2 - 12, c = 2 * Math.PI * r;
  const color = score >= 70 ? "#4ade80" : score >= 45 ? "#fbbf24" : "#f87171";
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={12} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1.1, ease: "easeOut" }} />
      </svg>
      <div className="num" style={{ color }}>{score}</div>
      {label && <div className="muted" style={{ position: "absolute", bottom: size * 0.2, fontSize: ".75rem" }}>{label}</div>}
    </div>
  );
}
