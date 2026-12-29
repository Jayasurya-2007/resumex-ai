import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, FileText, Info, Sparkles, Upload } from "lucide-react";
import UploadCard from "../components/UploadCard";
import ResumePreview from "../components/ResumePreview";
import LoadingScreen from "../components/LoadingScreen";
import ErrorMessage from "../components/ErrorMessage";
import { extractErrorMessage, resumeAPI } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AnalyzerPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [inputMode, setInputMode] = useState("upload"); // upload | paste
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [fileMeta, setFileMeta] = useState(null);
  const [layoutSignals, setLayoutSignals] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [resumeText, setResumeText] = useState("");
  const [filename, setFilename] = useState("Pasted Resume");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");

  const handleFileSelect = async (file) => {
    setUploadError("");
    setError("");
    setUploading(true);
    try {
      const data = await resumeAPI.upload(file);
      setFileMeta(data);
      setResumeText(data.extracted_text || "");
      setFilename(data.filename || file.name);
      setLayoutSignals(data.layout_signals || null);
      setWarnings(data.warnings || []);
      toast.success(`Extracted ${data.word_count} words from ${data.filename}. Temporary file deleted.`);
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to read uploaded resume.");
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleClearFile = () => {
    setFileMeta(null);
    setLayoutSignals(null);
    setWarnings([]);
    setResumeText("");
    setFilename("Pasted Resume");
    setUploadError("");
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError("");

    const trimmed = resumeText.trim();
    if (trimmed.length < 30) {
      setError("Please upload a readable resume or paste at least 30 characters of resume text.");
      return;
    }

    setAnalyzing(true);
    try {
      const result = await resumeAPI.analyze({
        resume_text: trimmed,
        filename: inputMode === "paste" && !fileMeta ? "Pasted Resume" : filename,
        target_role: targetRole.trim(),
        job_description: jobDescription.trim(),
        layout_signals: layoutSignals,
        save_to_history: isAuthenticated,
      });

      // Keep latest result in sessionStorage so /results works cleanly on reload/guest mode
      try {
        sessionStorage.setItem("resumex_latest_result", JSON.stringify(result));
        sessionStorage.setItem("resumex_latest_text", trimmed.slice(0, 12000));
      } catch {
        // Ignore storage quota errors
      }

      if (result.saved && result.id) {
        toast.success(`Analysis complete! Score: ${Math.round(result.overall_score)}/100 (saved to history).`);
        navigate(`/results/${result.id}`, { state: { result } });
      } else {
        toast.info(`Guest analysis complete! Score: ${Math.round(result.overall_score)}/100.`);
        navigate("/results", { state: { result } });
      }
    } catch (err) {
      const msg = extractErrorMessage(err, "Analysis failed. Please verify your input and try again.");
      setError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  if (analyzing) {
    return (
      <LoadingScreen
        title="Running ATS Analysis Engine..."
        subtitle="Checking layout parseability, section coverage, skill alignment, keyword gaps, and writing quality."
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="rx-badge bg-brand-royal/15 border-brand-royal/30 text-blue-300">
            <Sparkles className="w-3.5 h-3.5" />
            ATS Resume Checker
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Analyze Your Resume
          </h1>
          <p className="text-sm text-txt-secondary max-w-2xl">
            Upload your resume or paste its text below. Compare it against a target job description for missing
            keywords and semantic fit, or run a standalone ATS health check.
          </p>
        </div>

        {!isAuthenticated && (
          <div className="rounded-xl bg-brand-royal/10 border border-brand-royal/25 px-4 py-2.5 text-xs text-blue-200 max-w-xs">
            <strong>Guest Preview Mode:</strong> You can analyze right away. Sign in to unlock full recommendations, history tracking, and PDF exports.
          </div>
        )}
      </div>

      {error && <ErrorMessage title="Analysis Error" message={error} />}

      <form onSubmit={handleAnalyze} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Resume Input */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rx-card p-6 space-y-5">
            {/* Mode Switcher */}
            <div className="flex items-center gap-2 p-1 rounded-xl bg-bg-secondary border border-white/[0.06] w-fit">
              <button
                type="button"
                onClick={() => setInputMode("upload")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  inputMode === "upload"
                    ? "bg-brand-royal text-white shadow-royal-sm"
                    : "text-txt-secondary hover:text-white"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setInputMode("paste")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  inputMode === "paste"
                    ? "bg-brand-royal text-white shadow-royal-sm"
                    : "text-txt-secondary hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Paste Text
              </button>
            </div>

            {inputMode === "upload" ? (
              <UploadCard
                onFileSelect={handleFileSelect}
                uploading={uploading}
                selectedFileMeta={fileMeta}
                onClearFile={handleClearFile}
                error={uploadError}
              />
            ) : (
              <div className="space-y-2.5">
                <label htmlFor="resume-text-input" className="text-sm font-medium text-white block">
                  Paste Resume Content
                </label>
                <textarea
                  id="resume-text-input"
                  rows={12}
                  value={resumeText}
                  onChange={(e) => {
                    setResumeText(e.target.value);
                    if (fileMeta) {
                      setFileMeta(null);
                      setLayoutSignals(null);
                      setFilename("Pasted Resume");
                    }
                  }}
                  placeholder="Paste your full resume text here (including Contact Info, Summary, Skills, Experience, Projects, and Education)..."
                  className="rx-input resize-y leading-relaxed"
                />
                <div className="flex justify-between text-[11px] text-txt-secondary">
                  <span>Include section headings for the most accurate audit.</span>
                  <span>{resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0} words</span>
                </div>
              </div>
            )}
          </div>

          <ResumePreview text={resumeText} meta={fileMeta} warnings={warnings} />
        </div>

        {/* Right Column: Target Role & JD */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rx-card p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-brand-royal" />
                Target Job Details (Optional)
              </h2>
              <p className="text-xs text-txt-secondary leading-relaxed">
                Paste a job posting to unlock missing keyword detection, semantic similarity, and job-specific scoring.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="target-role" className="text-xs font-semibold text-white/90 block">
                Target Job Title
              </label>
              <input
                id="target-role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Full Stack Developer, Data Analyst"
                className="rx-input"
                maxLength={200}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="job-desc" className="text-xs font-semibold text-white/90 block">
                Job Description
              </label>
              <textarea
                id="job-desc"
                rows={10}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job requirements, responsibilities, and preferred skills here..."
                className="rx-input resize-y leading-relaxed"
              />
              <div className="flex justify-between text-[11px] text-txt-secondary">
                <span>Leave blank for standalone resume scoring.</span>
                <span>{jobDescription.trim() ? jobDescription.trim().split(/\s+/).length : 0} words</span>
              </div>
            </div>

            {!jobDescription.trim() && (
              <div className="flex items-start gap-2.5 rounded-xl bg-bg-secondary/70 border border-white/[0.06] p-3 text-xs text-txt-secondary">
                <Info className="w-4 h-4 text-brand-royal shrink-0 mt-0.5" />
                <span>
                  Without a job description, the 20-point keyword match bucket is omitted and the remaining
                  80 points are redistributed fairly to total 100.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || analyzing || resumeText.trim().length < 30}
              className="rx-btn-primary w-full py-3.5 text-base"
            >
              <Sparkles className="w-4 h-4" />
              Analyze Resume
            </button>
          </div>

          <div className="rx-card p-5 space-y-2.5 text-xs text-txt-secondary">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Transparent Scoring Weights
            </h3>
            <ul className="space-y-1.5">
              <li className="flex justify-between"><span>ATS Parsing & Formatting</span><span className="text-white">20 pts</span></li>
              <li className="flex justify-between"><span>Resume Structure</span><span className="text-white">15 pts</span></li>
              <li className="flex justify-between"><span>Skills Relevance</span><span className="text-white">20 pts</span></li>
              <li className="flex justify-between"><span>JD Keyword Matching</span><span className="text-white">20 pts</span></li>
              <li className="flex justify-between"><span>Experience & Projects</span><span className="text-white">15 pts</span></li>
              <li className="flex justify-between"><span>Readability & Quality</span><span className="text-white">10 pts</span></li>
            </ul>
          </div>
        </div>
      </form>
    </div>
  );
}
