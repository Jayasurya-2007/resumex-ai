import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

const STATUS_CONFIG = {
  Strong: {
    color: "text-status-success",
    bar: "bg-status-success",
    badge: "bg-status-success/15 text-status-success border-status-success/30",
    icon: CheckCircle2,
  },
  Fair: {
    color: "text-status-warning",
    bar: "bg-status-warning",
    badge: "bg-status-warning/15 text-status-warning border-status-warning/30",
    icon: AlertTriangle,
  },
  "Needs Attention": {
    color: "text-status-error",
    bar: "bg-status-error",
    badge: "bg-status-error/15 text-red-400 border-status-error/30",
    icon: AlertCircle,
  },
};

export default function SectionScoreCard({ section }) {
  if (!section) return null;
  const cfg = STATUS_CONFIG[section.status] || STATUS_CONFIG.Fair;
  const Icon = cfg.icon;
  const score = Math.round(Number(section.score) || 0);

  return (
    <div className="rx-card p-5 flex flex-col justify-between gap-4 hover:border-brand-royal/30 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">{section.label}</h3>
            <span className="text-[11px] uppercase tracking-wider text-txt-secondary/70">
              Rule-Based Check
            </span>
          </div>
          <span className={`rx-badge px-2.5 py-0.5 ${cfg.badge}`}>
            <Icon className="w-3 h-3" />
            {section.status}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white tabular-nums">{score}</span>
            <span className="text-xs text-txt-secondary">/ 100</span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${cfg.bar}`}
              style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        {(section.evidence || []).slice(0, 2).map((ev, i) => (
          <p key={`ev-${i}`} className="text-txt-secondary flex items-start gap-2 leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success/80 mt-1.5 shrink-0" />
            <span>{ev}</span>
          </p>
        ))}
        {(section.issues || []).slice(0, 2).map((iss, i) => (
          <p key={`iss-${i}`} className="text-amber-300/90 flex items-start gap-2 leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning mt-1.5 shrink-0" />
            <span>{iss}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
