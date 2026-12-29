import { Cpu, Lightbulb, Sparkles } from "lucide-react";

const PRIORITY_STYLES = {
  high: "bg-status-error/15 text-red-400 border-status-error/30",
  medium: "bg-status-warning/15 text-status-warning border-status-warning/30",
  low: "bg-brand-royal/15 text-blue-300 border-brand-royal/30",
};

export default function RecommendationCard({ recommendation }) {
  if (!recommendation) return null;
  const prio = (recommendation.priority || "medium").toLowerCase();
  const isAI = recommendation.source === "ai";

  return (
    <div className="rx-card p-5 space-y-3 hover:border-brand-royal/35 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              isAI
                ? "bg-brand-royal/15 border-brand-royal/35 text-brand-royal"
                : "bg-bg-secondary border-white/[0.08] text-txt-secondary"
            }`}
          >
            {isAI ? <Sparkles className="w-4 h-4" /> : <Lightbulb className="w-4 h-4 text-status-warning" />}
          </div>
          <span className="text-xs font-medium text-txt-secondary">{recommendation.category}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rx-badge px-2.5 py-0.5 text-[11px] ${
              isAI
                ? "bg-brand-royal/15 text-blue-300 border-brand-royal/30"
                : "bg-bg-secondary text-txt-secondary border-white/[0.08]"
            }`}
          >
            {isAI ? (
              <>
                <Sparkles className="w-3 h-3" /> AI Assessment
              </>
            ) : (
              <>
                <Cpu className="w-3 h-3" /> Rule-Based
              </>
            )}
          </span>
          <span className={`rx-badge px-2.5 py-0.5 text-[11px] uppercase ${PRIORITY_STYLES[prio] || PRIORITY_STYLES.medium}`}>
            {prio}
          </span>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-white">{recommendation.title}</h4>
        <p className="text-xs text-txt-secondary mt-1.5 leading-relaxed">
          {recommendation.description}
        </p>
      </div>

      {recommendation.example && (
        <div className="rounded-xl bg-bg-secondary/80 border border-white/[0.06] px-3.5 py-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-royal block mb-1">
            Suggested Phrasing Pattern
          </span>
          <p className="text-xs text-white/90 leading-relaxed">{recommendation.example}</p>
        </div>
      )}
    </div>
  );
}
