import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  FileText,
  Layers,
  Lock,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";
import HeroSection from "../components/HeroSection";

const FEATURES = [
  {
    icon: ScanSearch,
    title: "Real ATS Parsing Checks",
    desc: "Detects multi-column layouts, embedded tables, images, decorative icons, risky header/footer placement, and text extractability.",
  },
  {
    icon: Target,
    title: "Job Description Matching",
    desc: "Compares your resume against any target job description to calculate similarity, skill overlap, and missing keywords.",
  },
  {
    icon: Layers,
    title: "Section-by-Section Audit",
    desc: "Evaluates Contact Info, Summary, Education, Technical Skills, Work Experience, Projects, and Certifications individually.",
  },
  {
    icon: Sparkles,
    title: "Ethical AI Recommendations",
    desc: "Rewrites weak phrases and suggests stronger action verbs while strictly refusing to fabricate degrees, employers, or metrics.",
  },
  {
    icon: FileCheck2,
    title: "Downloadable PDF Reports",
    desc: "Export a clean, structured report covering your overall score, weighted breakdown, missing keywords, and improvement actions.",
  },
  {
    icon: Lock,
    title: "Privacy-First Architecture",
    desc: "Uploaded files are validated, parsed in temporary storage, and permanently deleted right after text extraction.",
  },
];

const STEPS = [
  {
    num: "01",
    icon: Upload,
    title: "Upload or Paste Resume",
    desc: "Drop a PDF, DOCX, or TXT file (up to 10 MB), or paste your resume text directly. Preview exactly what ATS parsers read.",
  },
  {
    num: "02",
    icon: FileText,
    title: "Add Target Job Description",
    desc: "Optionally paste a job description and target role title to activate keyword gap matching and semantic fit scoring.",
  },
  {
    num: "03",
    icon: Sparkles,
    title: "Review Score & Improve",
    desc: "Inspect your transparent 100-point score, fix formatting warnings, refine bullet points, and download your PDF report.",
  },
];

const WHY_CHOOSE = [
  {
    title: "Transparent Weighted Scoring",
    desc: "Every point is broken down across 6 clear categories — no random numbers or hidden black-box formulas.",
  },
  {
    title: "Rule-Based vs. AI Clarity",
    desc: "We explicitly separate measurable formatting checks from qualitative AI suggestions so you know what is objective.",
  },
  {
    title: "Honest AI Guardrails",
    desc: "Our prompts forbid inventing skills, certifications, dates, or fake metrics. Where numbers help, we insert clear placeholders.",
  },
  {
    title: "Full AI Processing Disclosure",
    desc: "We tell you plainly when external AI APIs are configured and never claim fully local processing if text leaves the server.",
  },
];

const FAQS = [
  {
    q: "What file formats are supported?",
    a: "RESUMEX AI supports PDF (.pdf), Microsoft Word (.docx), and plain text (.txt) files up to 10 MB. You can also paste resume text manually. For scanned image PDFs, OCR runs automatically if Tesseract is enabled on the server.",
  },
  {
    q: "Do you store my uploaded resume file?",
    a: "No. Uploaded files are validated using magic-byte checks, processed in temporary storage, and deleted immediately after text extraction. For signed-in users, only the structured analysis metrics and report findings are saved to history.",
  },
  {
    q: "Can I analyze my resume without a job description?",
    a: "Yes. When no job description is provided, RESUMEX AI omits the 20-point job description keyword category and proportionally redistributes the remaining 80 points to total 100 points, explaining the exact adjustment on your dashboard.",
  },
  {
    q: "Does an ATS score guarantee an interview or job offer?",
    a: "No. Every ATS platform parses resumes differently, and hiring decisions are made by humans. Our score measures objective parsing compatibility, structure, keyword alignment, and writing clarity — it does not predict hiring outcomes.",
  },
  {
    q: "Is my resume sent to an external AI provider?",
    a: "Only when the server administrator enables an external AI provider (such as OpenAI or Google Gemini) via environment variables. Every analysis result displays a clear privacy disclosure stating whether external AI was used or whether processing stayed strictly rule-based.",
  },
  {
    q: "Do I need an account to try RESUMEX AI?",
    a: "No. Visitors can run a guest resume analysis immediately without signing up. Creating a free account unlocks full recommendations, the AI Resume Improver, historical score trend charts, and downloadable PDF reports.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="space-y-24 pb-8">
      <HeroSection />

      {/* Features Section */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="rx-badge bg-brand-royal/15 border-brand-royal/30 text-blue-300">
            Platform Capabilities
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Built for Clarity, Accuracy, and Speed
          </h2>
          <p className="text-sm sm:text-base text-txt-secondary">
            Everything you need to audit formatting risks, align with target roles, and strengthen your resume honestly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rx-card p-6 space-y-4 hover:border-brand-royal/40 hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-royal/15 border border-brand-royal/30 flex items-center justify-center">
                <Icon className="w-5 h-5 text-brand-royal" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-white">{title}</h3>
                <p className="text-sm text-txt-secondary leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="rx-badge bg-bg-secondary border-white/[0.1] text-txt-secondary">
            Simple 3-Step Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            How RESUMEX AI Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map(({ num, icon: Icon, title, desc }) => (
            <div key={num} className="rx-card p-6 relative overflow-hidden space-y-4">
              <span className="absolute top-4 right-5 text-4xl font-black text-white/[0.05] select-none">
                {num}
              </span>
              <div className="w-11 h-11 rounded-xl bg-bg-secondary border border-white/[0.08] flex items-center justify-center">
                <Icon className="w-5 h-5 text-brand-royal" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-white">{title}</h3>
                <p className="text-sm text-txt-secondary leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose RESUMEX AI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rx-card p-8 sm:p-10 bg-gradient-to-br from-bg-card via-bg-card to-brand-royal/[0.08] border-brand-royal/20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-status-success">
                <ShieldCheck className="w-4 h-4" />
                Transparent by Design
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Why Choose RESUMEX AI?
              </h2>
              <p className="text-sm text-txt-secondary leading-relaxed">
                Many resume checkers hide behind opaque scores, push invented bullet points, or quietly store uploaded documents.
                RESUMEX AI is engineered around verifiable parsing checks, honest disclosures, and zero fabricated claims.
              </p>
              <Link to="/analyze" className="rx-btn-primary mt-2">
                Try the ATS Checker
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WHY_CHOOSE.map((item) => (
                <div key={item.title} className="rounded-xl bg-bg-secondary/80 border border-white/[0.07] p-5 space-y-1.5">
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-txt-secondary leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-white">Frequently Asked Questions</h2>
          <p className="text-sm text-txt-secondary">
            Straightforward answers about scoring, privacy, and AI processing.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.q} className="rx-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? -1 : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors"
                  aria-expanded={expanded}
                >
                  <span className="text-sm font-semibold text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-txt-secondary shrink-0 transition-transform duration-200 ${
                      expanded ? "rotate-180 text-brand-royal" : ""
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="px-6 pb-5 text-sm text-txt-secondary leading-relaxed border-t border-white/[0.05] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rx-card p-8 sm:p-12 text-center space-y-5 border-brand-royal/25 shadow-royal-sm">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Ready to Audit Your Resume?
          </h2>
          <p className="text-sm sm:text-base text-txt-secondary max-w-xl mx-auto">
            Run a free analysis in seconds with clear section feedback, keyword matching, and privacy-first file handling.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link to="/analyze" className="rx-btn-primary px-7 py-3.5 w-full sm:w-auto">
              Analyze My Resume
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/register" className="rx-btn-secondary px-7 py-3.5 w-full sm:w-auto">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
