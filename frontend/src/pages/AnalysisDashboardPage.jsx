import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import ATSScoreCard from "../components/ATSScoreCard";
import SectionScoreCard from "../components/SectionScoreCard";
import KeywordList from "../components/KeywordList";
import JobMatchCard from "../components/JobMatchCard";
import RecommendationCard from "../components/RecommendationCard";
import AnalysisChart from "../components/AnalysisChart";
import LoadingScreen from "../components/LoadingScreen";
import ErrorMessage from "../components/ErrorMessage";
import { extractErrorMessage, resumeAPI } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AnalysisDashboardPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [result, setResult] = useState(() => location.state?.result || null);
  const [loading, setLoading] = useState(!location.state?.result && Boolean(id));
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      if (id) {
        if (location.state?.result?.id === id) {
          setResult(location.state.result);
          setLoading(false);
          return;
        }
        setLoading(true);
        setError("");
        try {
          const data = await resumeAPI.getById(id);
          if (active) setResult(data);
        } catch (err) {
          if (active) setError(extractErrorMessage(err, "Could not load analysis report."));
        } finally {
          if (active) setLoading(false);
        }
      } else if (!location.state?.result) {
        try {
          const cached = sessionStorage.getItem("resumex_latest_result");
          if (cached) setResult(JSON.parse(cached));
        } catch {
          // Ignore invalid session data
        }
        setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [id, location.state]);

  const handleDownloadPDF = async () => {
    if (!result?.id) {
      toast.info("Create a free account or log in to save reports and download PDFs.");
      navigate("/register");
      return;
    }
    setDownloading(true);
    try {
      await resumeAPI.downloadReport(result.id, `RESUMEX_AI_${result.filename || "Report"}.pdf`);
      toast.success("PDF report downloaded.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to generate PDF report."));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <LoadingScreen title="Loading analysis report..." subtitle="Fetching your saved ATS breakdown." />;
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6">
        <ErrorMessage title="Report Not Available" message={error} />
        <Link to="/analyze" className="rx-btn-primary">
          Run New Analysis
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-brand-royal/15 border border-brand-royal/30 mx-auto flex items-center justify-center">
          <Info className="w-7 h-7 text-brand-royal" />
        </div>
        <h1 className="text-2xl font-bold text-white">No Analysis Selected</h1>
        <p className="text-sm text-txt-secondary">
          Upload a resume or paste text in the ATS Checker to generate a detailed report.
        </p>
        <Link to="/analyze" className="rx-btn-primary">
          Go to ATS Checker
        </Link>
      </div>
    );
  }

  const sectionEntries = Object.entries(result.section_scores || {});
  const chartData = sectionEntries.map(([key, val]) => ({
    label: (val.label || key).replace("Professional ", "").replace("Information", "Info").replace("Technical ", ""),
    score: Math.round(Number(val.score) || 0),
  }));

  const compatChecks = result.ats_compatibility?.checks || [];
  const recommendations = result.recommendations || [];
  const disclosure = result.processing_disclosure || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={isAuthenticated ? "/dashboard" : "/analyze"}
            className="p-2 rounded-xl bg-bg-card border border-white/[0.08] text-txt-secondary hover:text-white transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">ATS Analysis Dashboard</h1>
            <p className="text-xs text-txt-secondary">
              {result.created_at ? new Date(result.created_at).toLocaleString() : "Just now"}
              {result.saved ? " • Saved to your history" : " • Guest preview (not saved)"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/improve" className="rx-btn-secondary py-2.5 px-4">
            <Sparkles className="w-4 h-4 text-brand-royal" />
            Improve Content
          </Link>
          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="rx-btn-primary py-2.5 px-4"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : result.id ? (
              <Download className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {result.id ? "Download PDF Report" : "Sign Up for PDF"}
          </button>
        </div>
      </div>

      {/* Guest Banner */}
      {result.is_guest_preview && (
        <div className="rounded-2xl bg-brand-royal/10 border border-brand-royal/30 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-xs text-blue-100 space-y-0.5">
            <p className="font-semibold text-white">Viewing Limited Guest Preview</p>
            <p className="text-blue-200/90">
              Showing top 3 recommendations. Create a free account to unlock full recommendations, AI Resume Improver, saved history, and PDF downloads.
            </p>
          </div>
          <Link to="/register" className="rx-btn-primary py-2 px-4 text-xs shrink-0">
            Create Free Account
          </Link>
        </div>
      )}

      {/* 1. Overall ATS Score */}
      <ATSScoreCard
        overallScore={result.overall_score}
        grade={result.grade}
        explanation={result.score_explanation}
        scoringMethod={result.scoring_method}
        filename={result.filename}
        targetRole={result.target_role}
      />

      {/* Quick Stats + Section Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          {[
            { label: "Word Count", value: result.detected_metadata?.word_count ?? "—" },
            { label: "Est. Pages", value: result.detected_metadata?.page_count ?? "—" },
            { label: "Tech Skills", value: result.detected_metadata?.technical_skills_count ?? 0 },
            { label: "Action Verbs", value: result.detected_metadata?.action_verb_count ?? 0 },
            { label: "Metrics Found", value: result.detected_metadata?.quantified_metrics_count ?? 0 },
            { label: "Compat. Issues", value: result.ats_compatibility?.issues_count ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rx-card p-4 flex flex-col justify-between">
              <span className="text-[11px] uppercase tracking-wider text-txt-secondary">{stat.label}</span>
              <span className="text-2xl font-bold text-white tabular-nums mt-2">{stat.value}</span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 rx-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Section Score Overview</h2>
            <span className="text-xs text-txt-secondary">0–100 Rule-Based Scale</span>
          </div>
          <AnalysisChart type="section" data={chartData} height={240} />
        </div>
      </div>

      {/* 2. Section-wise Analysis */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">Section-wise Analysis</h2>
          <p className="text-xs text-txt-secondary mt-1">
            Detailed evaluation of core resume sections detected during parsing.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sectionEntries.map(([key, section]) => (
            <SectionScoreCard key={key} section={section} />
          ))}
        </div>
      </section>

      {/* 3. ATS Compatibility Checks */}
      <section className="rx-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-royal" />
              ATS Formatting & Compatibility Checks
            </h2>
            <p className="text-xs text-txt-secondary mt-1">
              Objective checks for parseability, tables, columns, images, headings, contact placement, and length.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rx-badge bg-status-success/15 text-status-success border-status-success/30">
              {result.ats_compatibility?.passed_count ?? 0} Passed
            </span>
            <span className="rx-badge bg-status-warning/15 text-status-warning border-status-warning/30">
              {result.ats_compatibility?.warnings_count ?? 0} Warnings
            </span>
            <span className="rx-badge bg-status-error/15 text-red-400 border-status-error/30">
              {result.ats_compatibility?.issues_count ?? 0} Issues
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {compatChecks.map((check) => {
            const isPass = check.status === "pass";
            const isWarn = check.status === "warning";
            return (
              <div
                key={check.id}
                className={`rounded-xl p-4 border flex items-start gap-3 ${
                  isPass
                    ? "bg-bg-secondary/60 border-white/[0.06]"
                    : isWarn
                    ? "bg-status-warning/5 border-status-warning/25"
                    : "bg-status-error/5 border-status-error/25"
                }`}
              >
                {isPass ? (
                  <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                ) : isWarn ? (
                  <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-status-error shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">{check.title}</p>
                  <p className="text-xs text-txt-secondary leading-relaxed">{check.detail}</p>
                  {check.evidence && (
                    <p className="text-[11px] text-white/60">Evidence: {check.evidence}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Keyword Analysis */}
      <KeywordList keywordResults={result.keyword_results} />

      {/* 5. Job Match Analysis */}
      <JobMatchCard jobMatch={result.job_match} />

      {/* 6. Recommendations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white">Actionable Recommendations</h2>
            <p className="text-xs text-txt-secondary mt-1">
              Each card labels whether the suggestion comes from deterministic rules or external AI assessment.
            </p>
          </div>
          <Link to="/improve" className="text-xs font-semibold text-brand-royal hover:text-blue-400">
            Open AI Resume Improver →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recommendations.map((rec, i) => (
            <RecommendationCard key={`${rec.title}-${i}`} recommendation={rec} />
          ))}
        </div>
      </section>

      {/* Privacy & AI Disclosure */}
      {disclosure.message && (
        <div className="rounded-2xl bg-bg-card border border-white/[0.08] p-5 flex items-start gap-3 text-xs text-txt-secondary">
          <Info className="w-4 h-4 text-brand-royal shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-white">
              Privacy & AI Processing Disclosure ({disclosure.external_ai_used ? "External AI Used" : "Rule-Based Only"})
            </p>
            <p className="leading-relaxed">{disclosure.message}</p>
            {(disclosure.warnings || []).map((w, i) => (
              <p key={i} className="text-amber-300/90">
                Note: {w}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
