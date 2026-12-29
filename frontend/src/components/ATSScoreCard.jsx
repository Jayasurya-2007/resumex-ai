import { CheckCircle2, Info, ShieldAlert } from "lucide-react";
import ScoreGauge from "./ScoreGauge";

const GRADE_STYLE = {
  Excellent: "bg-status-success/15 text-status-success border-status-success/30",
  Good: "bg-brand-royal/15 text-blue-300 border-brand-royal/40",
  Average: "bg-status-warning/15 text-status-warning border-status-warning/30",
  "Needs Improvement": "bg-status-error/15 text-red-400 border-status-error/30",
};

export default function ATSScoreCard({
  overallScore,
  grade,
  explanation,
  scoringMethod,
  filename,
  targetRole,
}) {
  const badgeClass = GRADE_STYLE[grade] || GRADE_STYLE.Average;
  const breakdown = scoringMethod?.breakdown || [];

  return (
    <div className="rx-card p-6 sm:p-7">
      <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8">
        {/* Gauge */}
        <div className="flex flex-col items-center shrink-0">
          <ScoreGauge score={overallScore} size={184} strokeWidth={14} label="ATS Score" />
          <span className={`rx-badge mt-4 ${badgeClass}`}>{grade}</span>
        </div>

        {/* Summary & Weighted Breakdown */}
        <div className="flex-1 w-full space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-txt-secondary mb-2">
              <span className="px-2.5 py-0.5 rounded-md bg-bg-secondary border border-white/[0.06] text-white/90 truncate max-w-[240px]">
                {filename || "Resume"}
              </span>
              {targetRole && (
                <span className="px-2.5 py-0.5 rounded-md bg-brand-royal/15 border border-brand-royal/30 text-blue-300">
                  Target: {targetRole}
                </span>
              )}
              {!scoringMethod?.has_job_description && (
                <span className="px-2.5 py-0.5 rounded-md bg-status-warning/15 border border-status-warning/30 text-status-warning">
                  Standalone Mode (No JD)
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white">Overall ATS Compatibility</h2>
            <p className="text-sm text-txt-secondary mt-1.5 leading-relaxed">{explanation}</p>
          </div>

          {/* Transparent Weighted Scoring Bars */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-txt-secondary">
              <span className="font-semibold uppercase tracking-wider text-white/80">
                Weighted Scoring Breakdown (100 pts)
              </span>
              <span className="inline-flex items-center gap-1 text-status-success">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Deterministic
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {breakdown.map((item) => {
                const pct = item.omitted ? 0 : Math.max(0, Math.min(100, item.percentage || 0));
                const barColor = item.omitted
                  ? "bg-white/10"
                  : pct >= 80
                  ? "bg-status-success"
                  : pct >= 60
                  ? "bg-brand-royal"
                  : pct >= 45
                  ? "bg-status-warning"
                  : "bg-status-error";

                return (
                  <div
                    key={item.key}
                    className={`rounded-xl p-3 border ${
                      item.omitted
                        ? "bg-bg-secondary/40 border-white/[0.04] opacity-60"
                        : "bg-bg-secondary/80 border-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                      <span className="font-medium text-white truncate">{item.label}</span>
                      <span className="tabular-nums text-txt-secondary shrink-0">
                        {item.omitted ? "Omitted" : `${item.earned_points}/${item.max_points}`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {scoringMethod?.note && (
            <div className="flex items-start gap-2.5 text-xs text-txt-secondary bg-bg-secondary/60 border border-white/[0.06] rounded-xl p-3">
              <Info className="w-4 h-4 text-brand-royal shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{scoringMethod.note}</p>
                {scoringMethod.disclaimer && (
                  <p className="text-txt-secondary/80">{scoringMethod.disclaimer}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
