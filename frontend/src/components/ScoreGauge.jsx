import { useEffect, useState } from "react";

export default function ScoreGauge({ score = 0, size = 180, strokeWidth = 14, label = "ATS Score" }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const timer = requestAnimationFrame(() => setAnimatedScore(clamped));
    return () => cancelAnimationFrame(timer);
  }, [clamped]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? "#22C55E" : clamped >= 60 ? "#4169E1" : clamped >= 45 ? "#F59E0B" : "#EF4444";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={`${label}: ${clamped} out of 100`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease",
            filter: `drop-shadow(0 0 8px ${strokeColor}55)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-extrabold tracking-tight text-white tabular-nums">
          {Math.round(clamped)}
        </span>
        <span className="text-xs font-medium text-txt-secondary mt-0.5">/ 100</span>
        <span className="text-[11px] uppercase tracking-wider text-txt-secondary/80 mt-1">{label}</span>
      </div>
    </div>
  );
}
