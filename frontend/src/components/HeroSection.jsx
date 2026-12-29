import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  ShieldCheck,
  Sparkles,
  Target,
  AlertTriangle,
} from "lucide-react";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-24">
      {/* Subtle focused blue ambient glow */}
      <div
        className="pointer-events-none absolute top-[-160px] left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-20 blur-[120px]"
        style={{ background: "radial-gradient(circle, #4169E1 0%, transparent 70%)" }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-royal/10 border border-brand-royal/30 px-4 py-1.5 text-xs font-semibold text-blue-300">
              <Sparkles className="w-3.5 h-3.5" />
              RESUMEX AI • Smarter Resumes. Better Careers.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.1] text-white">
              Your Resume Deserves to Get{" "}
              <span className="text-brand-royal">Noticed.</span>
            </h1>

            <p className="text-base sm:text-lg text-txt-secondary leading-relaxed max-w-xl mx-auto lg:mx-0">
              Analyze your resume, beat formatting problems, discover missing skills, and improve
              your chances of getting shortlisted.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <Link to="/analyze" className="rx-btn-primary px-7 py-3.5 text-base w-full sm:w-auto">
                Analyze My Resume
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="rx-btn-secondary px-7 py-3.5 text-base w-full sm:w-auto"
              >
                Explore Features
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-xs text-txt-secondary">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-status-success" />
                PDF, DOCX & TXT Support
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-status-success" />
                Files Deleted After Parsing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Target className="w-4 h-4 text-brand-royal" />
                Transparent 100-Pt Scoring
              </span>
            </div>
          </div>

          {/* Right Dashboard UI Preview (clearly labeled illustrative preview) */}
          <div className="lg:col-span-6">
            <div className="rx-glass p-5 sm:p-6 shadow-royal-md border-white/[0.1] relative">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-royal/20 border border-brand-royal/40 flex items-center justify-center">
                    <FileSearch className="w-4 h-4 text-brand-royal" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white leading-none">ATS Analysis Preview</p>
                    <p className="text-[11px] text-txt-secondary mt-1">
                      Illustrative workspace interface
                    </p>
                  </div>
                </div>
                <span className="rx-badge bg-bg-secondary text-txt-secondary border-white/[0.08] text-[10px]">
                  Sample UI
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-5">
                {/* Preview Gauge Card */}
                <div className="sm:col-span-5 rounded-xl bg-bg-secondary/90 border border-white/[0.06] p-4 flex flex-col items-center justify-center text-center">
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="#4169E1"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray="314"
                        strokeDashoffset="69"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold text-white">78</span>
                      <span className="text-[10px] text-txt-secondary">/ 100</span>
                    </div>
                  </div>
                  <span className="mt-2.5 rx-badge bg-brand-royal/15 border-brand-royal/30 text-blue-300 text-[11px] px-2.5 py-0.5">
                    Good Fit
                  </span>
                </div>

                {/* Preview Bars */}
                <div className="sm:col-span-7 space-y-3">
                  {[
                    { label: "ATS Parsing & Formatting", val: "18 / 20", pct: 90, color: "bg-status-success" },
                    { label: "Resume Structure", val: "13 / 15", pct: 86, color: "bg-status-success" },
                    { label: "Skills Relevance", val: "16 / 20", pct: 80, color: "bg-brand-royal" },
                    { label: "JD Keyword Matching", val: "13 / 20", pct: 65, color: "bg-status-warning" },
                    { label: "Experience & Projects", val: "11 / 15", pct: 73, color: "bg-brand-royal" },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-white/90 font-medium">{row.label}</span>
                        <span className="text-txt-secondary tabular-nums">{row.val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preview Checks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/[0.06]">
                <div className="rounded-xl bg-bg-secondary/70 border border-white/[0.06] p-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-white">Table-Free Structure</p>
                    <p className="text-[11px] text-txt-secondary">Clean linear reading order</p>
                  </div>
                </div>
                <div className="rounded-xl bg-bg-secondary/70 border border-white/[0.06] p-3 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-white">Missing JD Keywords</p>
                    <p className="text-[11px] text-txt-secondary">Flagged with truthful guidance</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
