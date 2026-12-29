import { useState } from "react";
import { AlertTriangle, Check, Copy, Info, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { extractErrorMessage, resumeAPI } from "../api/client";
import { useToast } from "../context/ToastContext";
import ErrorMessage from "../components/ErrorMessage";

const SECTION_TYPES = [
  { id: "summary", label: "Professional Summary", placeholder: "Paste your current summary paragraph..." },
  { id: "experience", label: "Work Experience", placeholder: "Paste experience bullets or paragraphs you want to strengthen..." },
  { id: "project", label: "Project Descriptions", placeholder: "Paste project descriptions with the tools you actually used..." },
  { id: "skills", label: "Technical Skills", placeholder: "Paste your comma-separated or bulleted skills list..." },
  { id: "bullet_points", label: "ATS Bullet Points", placeholder: "Paste rough notes or weak bullet points to sharpen..." },
];

export default function ImprovePage() {
  const toast = useToast();
  const [sectionType, setSectionType] = useState("summary");
  const [content, setContent] = useState(() => {
    try {
      return sessionStorage.getItem("resumex_latest_text")?.slice(0, 1500) || "";
    } catch {
      return "";
    }
  });
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState(null);
  const [copied, setCopied] = useState(false);

  const activeSection = SECTION_TYPES.find((s) => s.id === sectionType) || SECTION_TYPES[0];

  const handleImprove = async (e) => {
    e.preventDefault();
    setError("");
    if (content.trim().length < 10) {
      setError("Please enter at least 10 characters of resume text to improve.");
      return;
    }
    setLoading(true);
    try {
      const data = await resumeAPI.improve({
        section_type: sectionType,
        content: content.trim(),
        target_role: targetRole.trim(),
        job_description: jobDescription.trim(),
      });
      setOutput(data);
      toast.success(
        data.mode === "ai"
          ? "Improved content generated with AI!"
          : "Rule-based wording cleanup complete."
      );
    } catch (err) {
      const msg = extractErrorMessage(err, "Could not improve content.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output?.improved_content) return;
    try {
      await navigator.clipboard.writeText(output.improved_content);
      setCopied(true);
      toast.success("Improved text copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not access clipboard. Select and copy manually.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <span className="rx-badge bg-brand-royal/15 border-brand-royal/30 text-blue-300">
          <Sparkles className="w-3.5 h-3.5" />
          AI Resume Improver
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Strengthen Your Resume Content
        </h1>
        <p className="text-sm text-txt-secondary max-w-2xl">
          Refine summaries, work experience, project descriptions, and skills lists into clear ATS-friendly language.
          We strictly prohibit fabricating degrees, certifications, employers, skills, or achievements.
        </p>
      </div>

      <div className="rounded-xl bg-bg-card border border-white/[0.08] p-4 flex items-start gap-3 text-xs text-txt-secondary">
        <ShieldCheck className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
        <span>
          <strong className="text-white">Anti-Fabrication Guarantee:</strong> Improvements only polish your existing facts.
          Where quantifiable results could strengthen a bullet, placeholders like <code className="text-blue-300">[X%]</code> are used instead of invented numbers.
        </span>
      </div>

      {error && <ErrorMessage title="Improvement Error" message={error} />}

      <form onSubmit={handleImprove} className="rx-card p-6 space-y-5">
        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {SECTION_TYPES.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => {
                setSectionType(sec.id);
                setOutput(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                sectionType === sec.id
                  ? "bg-brand-royal border-brand-royal text-white shadow-royal-sm"
                  : "bg-bg-secondary border-white/[0.08] text-txt-secondary hover:text-white"
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="imp-role" className="text-xs font-semibold text-white/90 block">
              Target Job Title (Optional)
            </label>
            <input
              id="imp-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Backend Engineer"
              className="rx-input"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="imp-jd" className="text-xs font-semibold text-white/90 block">
              Target Job Context (Optional)
            </label>
            <input
              id="imp-jd"
              type="text"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Key requirements or focus keywords..."
              className="rx-input"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="imp-content" className="text-xs font-semibold text-white/90 block">
            Original Content ({activeSection.label})
          </label>
          <textarea
            id="imp-content"
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={activeSection.placeholder}
            className="rx-input resize-y leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setContent("");
              setOutput(null);
            }}
            className="rx-btn-secondary py-2.5 px-4"
          >
            Clear
          </button>
          <button type="submit" disabled={loading || content.trim().length < 10} className="rx-btn-primary py-2.5 px-6">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Improving..." : "Improve Content"}
          </button>
        </div>
      </form>

      {/* Side-by-Side Comparison */}
      {output && (
        <div className="space-y-5 animate-fade-up">
          {(output.warnings || []).map((w, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 rounded-xl bg-status-warning/10 border border-status-warning/30 px-4 py-3 text-xs text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rx-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-txt-secondary uppercase tracking-wider">Original</h2>
                <span className="text-[11px] text-txt-secondary">Before</span>
              </div>
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-txt-secondary bg-bg-secondary/60 border border-white/[0.06] rounded-xl p-4 min-h-[160px]">
                {output.original_content}
              </pre>
            </div>

            <div className="rx-card p-6 space-y-3 border-brand-royal/35">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">Improved</h2>
                  <span className="rx-badge px-2 py-0.5 text-[10px] bg-brand-royal/15 border-brand-royal/30 text-blue-300">
                    {output.mode === "ai" ? "AI Enhanced" : "Rule-Based Cleanup"}
                  </span>
                </div>
                <button type="button" onClick={handleCopy} className="rx-btn-secondary py-1.5 px-3 text-xs">
                  {copied ? <Check className="w-3.5 h-3.5 text-status-success" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-white bg-brand-royal/[0.06] border border-brand-royal/25 rounded-xl p-4 min-h-[160px]">
                {output.improved_content}
              </pre>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rx-card p-5 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Changes & Notes</h3>
              <ul className="space-y-1.5">
                {(output.changes_made || []).map((c, i) => (
                  <li key={i} className="text-xs text-txt-secondary flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success mt-1.5 shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rx-card p-5 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Strong Action Verbs to Consider
              </h3>
              <div className="flex flex-wrap gap-2">
                {(output.action_verbs_suggested || []).map((v) => (
                  <span
                    key={v}
                    className="px-2.5 py-1 rounded-lg bg-bg-secondary border border-white/[0.08] text-xs font-medium text-blue-200"
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-txt-secondary px-1">
            <Info className="w-3.5 h-3.5 text-brand-royal shrink-0 mt-0.5" />
            <span>{output.disclosure}</span>
          </div>
        </div>
      )}
    </div>
  );
}
