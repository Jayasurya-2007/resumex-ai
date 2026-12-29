import { AlertCircle, CheckCircle2, Sparkles, Tag } from "lucide-react";

export default function KeywordList({ keywordResults }) {
  if (!keywordResults) return null;

  const hasJD = keywordResults.has_job_description;
  const matching = keywordResults.matching_keywords || [];
  const missing = keywordResults.missing_keywords || [];
  const techSkills = keywordResults.important_technical_skills || [];
  const suggested = keywordResults.suggested_keywords || [];
  const frequency = keywordResults.keyword_frequency || [];

  return (
    <div className="rx-card p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-brand-royal" />
            Keyword & Skills Analysis
          </h3>
          <p className="text-xs text-txt-secondary mt-1">
            {hasJD
              ? "Comparison of keywords detected in your resume against the supplied job description."
              : keywordResults.note || "Technical skills and frequent keywords extracted from your resume."}
          </p>
        </div>
        {hasJD && keywordResults.keyword_match_rate !== undefined && (
          <span className="rx-badge bg-brand-royal/15 text-blue-300 border-brand-royal/30 text-xs">
            Keyword Match Rate: {Math.round(keywordResults.keyword_match_rate)}%
          </span>
        )}
      </div>

      {hasJD ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Matching */}
          <div className="rounded-xl bg-bg-secondary/70 border border-status-success/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-status-success flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Matching Keywords
              </span>
              <span className="text-xs text-txt-secondary tabular-nums">{matching.length}</span>
            </div>
            {matching.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {matching.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-1 rounded-lg bg-status-success/10 border border-status-success/25 text-xs font-medium text-emerald-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-txt-secondary">No direct keyword matches detected.</p>
            )}
          </div>

          {/* Missing */}
          <div className="rounded-xl bg-bg-secondary/70 border border-status-error/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Missing Keywords
              </span>
              <span className="text-xs text-txt-secondary tabular-nums">{missing.length}</span>
            </div>
            {missing.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {missing.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-1 rounded-lg bg-status-error/10 border border-status-error/25 text-xs font-medium text-red-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-300">Great alignment — no major JD terms missing!</p>
            )}
          </div>
        </div>
      ) : null}

      {/* Important Technical Skills */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-secondary">
          Detected Technical Skills ({techSkills.length})
        </h4>
        {techSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {techSkills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-1 rounded-lg bg-brand-royal/12 border border-brand-royal/30 text-xs font-medium text-blue-200"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-txt-secondary">
            No recognized technical skills were detected. Explicitly list your tools and technologies.
          </p>
        )}
      </div>

      {/* Suggested Keywords (only if JD provided) */}
      {hasJD && suggested.length > 0 && (
        <div className="rounded-xl bg-brand-royal/5 border border-brand-royal/20 p-4 space-y-2">
          <p className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Suggested Keywords to Consider (only add skills you genuinely possess)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggested.map((kw) => (
              <span
                key={kw}
                className="px-2 py-0.5 rounded-md bg-bg-secondary border border-white/[0.08] text-xs text-white/90"
              >
                + {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Frequency Table */}
      {frequency.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-secondary">
            Keyword Frequency Snapshot
          </h4>
          <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
            <table className="w-full text-left text-xs">
              <thead className="bg-bg-secondary text-txt-secondary">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Keyword</th>
                  <th className="px-4 py-2.5 font-semibold text-center">In Resume</th>
                  {hasJD && <th className="px-4 py-2.5 font-semibold text-center">In Job Desc.</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {frequency.slice(0, 12).map((row) => (
                  <tr key={row.keyword} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2 font-medium text-white">{row.keyword}</td>
                    <td className="px-4 py-2 text-center tabular-nums">
                      <span
                        className={
                          row.count > 0 ? "text-status-success font-medium" : "text-red-400 font-medium"
                        }
                      >
                        {row.count}
                      </span>
                    </td>
                    {hasJD && (
                      <td className="px-4 py-2 text-center tabular-nums text-txt-secondary">
                        {row.jd_count ?? 0}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
