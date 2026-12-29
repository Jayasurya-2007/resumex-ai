import { ArrowRight, Briefcase, CheckCircle2, Info, XCircle } from "lucide-react";
import { Link } from "react-router-dom";

export default function JobMatchCard({ jobMatch }) {
  if (!jobMatch) return null;

  if (!jobMatch.has_job_description) {
    return (
      <div className="rx-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-dashed border-brand-royal/30">
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-royal" />
            Job Match Analysis Unavailable
          </h3>
          <p className="text-sm text-txt-secondary max-w-xl">
            {jobMatch.relevant_experience_note ||
              "Add a target job description to calculate resume-to-job semantic similarity and identify missing skills."}
          </p>
        </div>
        <Link to="/analyze" className="rx-btn-secondary shrink-0">
          Add Job Description
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const simScore = Math.round(Number(jobMatch.similarity_score) || 0);
  const matchingSkills = jobMatch.matching_skills || [];
  const missingSkills = jobMatch.missing_skills || [];
  const recs = jobMatch.alignment_recommendations || [];

  const scoreColor =
    simScore >= 75 ? "text-status-success" : simScore >= 50 ? "text-brand-royal" : "text-status-warning";

  return (
    <div className="rx-card p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-royal" />
            Job Match Analysis
          </h3>
          <p className="text-xs text-txt-secondary mt-1">
            {jobMatch.target_role ? `Target role: ${jobMatch.target_role} • ` : ""}
            {jobMatch.relevant_experience_note}
          </p>
        </div>
        <div className="text-right">
          <span className={`text-3xl font-extrabold tabular-nums ${scoreColor}`}>{simScore}%</span>
          <p className="text-[11px] uppercase tracking-wider text-txt-secondary">Similarity Score</p>
        </div>
      </div>

      {/* Similarity Meter */}
      <div className="space-y-1.5">
        <div className="h-3 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-electric to-brand-royal transition-all duration-700"
            style={{ width: `${Math.max(0, Math.min(100, simScore))}%` }}
          />
        </div>
        <p className="text-[11px] text-txt-secondary flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 text-brand-royal" />
          Method: <span className="text-white/80">{jobMatch.similarity_method}</span>
          {jobMatch.technical_skill_match_rate !== undefined && (
            <>
              {" • "}Skill Overlap:{" "}
              <span className="text-white/80">{Math.round(jobMatch.technical_skill_match_rate)}%</span>
            </>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-bg-secondary/70 border border-white/[0.06] p-4 space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-status-success flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Matching Skills ({matchingSkills.length})
          </h4>
          {matchingSkills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {matchingSkills.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded-md bg-status-success/10 text-emerald-300 text-xs">
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-txt-secondary">No overlapping skills detected.</p>
          )}
        </div>

        <div className="rounded-xl bg-bg-secondary/70 border border-white/[0.06] p-4 space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" />
            Missing Skills ({missingSkills.length})
          </h4>
          {missingSkills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded-md bg-status-error/10 text-red-300 text-xs">
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-300">All detected JD skills are represented!</p>
          )}
        </div>
      </div>

      {recs.length > 0 && (
        <div className="space-y-2 pt-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-secondary">
            Alignment Recommendations
          </h4>
          <ul className="space-y-1.5">
            {recs.map((r, idx) => (
              <li key={idx} className="text-xs text-txt-secondary flex items-start gap-2 leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-royal mt-1.5 shrink-0" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
