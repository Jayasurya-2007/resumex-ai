import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Cpu, Lock, Scale, ShieldCheck, Server } from "lucide-react";
import { healthAPI } from "../api/client";

export default function AboutPage() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    healthAPI.check().then(setStatus).catch(() => setStatus(null));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-3">
        <span className="rx-badge bg-brand-royal/15 border-brand-royal/30 text-blue-300">
          About & Methodology
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Transparent Resume Analysis You Can Verify
        </h1>
        <p className="text-sm sm:text-base text-txt-secondary leading-relaxed max-w-3xl">
          RESUMEX AI combines deterministic document parsing checks, transparent weighted scoring,
          NLP keyword & similarity analysis, and optional AI-powered writing assistance. We believe
          job seekers deserve honest diagnostics — never invented credentials or misleading score guarantees.
        </p>
      </div>

      {/* Live Backend Status */}
      <div className="rx-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-royal/15 border border-brand-royal/30 flex items-center justify-center">
            <Server className="w-5 h-5 text-brand-royal" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Current System Status</p>
            <p className="text-xs text-txt-secondary">
              {status
                ? `API: ${status.status.toUpperCase()} • Database: ${status.database} • AI Provider: ${status.ai_provider}`
                : "Checking backend API availability..."}
            </p>
          </div>
        </div>
        <span
          className={`rx-badge ${
            status?.status === "ok"
              ? "bg-status-success/15 text-status-success border-status-success/30"
              : "bg-bg-secondary text-txt-secondary border-white/[0.1]"
          }`}
        >
          {status?.status === "ok" ? "Operational" : "Status Pending"}
        </span>
      </div>

      {/* Weighted Scoring Table */}
      <div className="rx-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Scale className="w-5 h-5 text-brand-royal" />
          How the 100-Point Score Is Calculated
        </h2>
        <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-secondary text-xs text-txt-secondary uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-center">With Job Desc.</th>
                <th className="px-4 py-3 font-semibold text-center">Without Job Desc.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs sm:text-sm">
              {[
                ["ATS Parsing & Formatting", "20 pts", "25 pts"],
                ["Resume Structure & Sections", "15 pts", "19 pts"],
                ["Skills Relevance", "20 pts", "25 pts"],
                ["Job Description Keyword Matching", "20 pts", "Omitted"],
                ["Experience & Project Relevance", "15 pts", "19 pts"],
                ["Readability & Content Quality", "10 pts", "12 pts"],
              ].map(([cat, withJd, noJd]) => (
                <tr key={cat}>
                  <td className="px-4 py-3 font-medium text-white">{cat}</td>
                  <td className="px-4 py-3 text-center text-txt-secondary tabular-nums">{withJd}</td>
                  <td className="px-4 py-3 text-center text-txt-secondary tabular-nums">{noJd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rx-card p-6 space-y-2.5">
          <Cpu className="w-5 h-5 text-brand-royal" />
          <h3 className="text-base font-bold text-white">Rule-Based vs. AI Checks</h3>
          <p className="text-xs text-txt-secondary leading-relaxed">
            Parsing checks (tables, columns, images, contact fields, headings, word counts, keyword overlap)
            run deterministically on the backend. Qualitative writing recommendations come from an optional
            external LLM API when configured, and are always clearly labeled as AI assessments.
          </p>
        </div>

        <div className="rx-card p-6 space-y-2.5">
          <Lock className="w-5 h-5 text-status-success" />
          <h3 className="text-base font-bold text-white">Privacy & Temporary Processing</h3>
          <p className="text-xs text-txt-secondary leading-relaxed">
            Uploaded PDF, DOCX, and TXT files are validated via file signature checks, processed inside
            temporary storage, and deleted immediately after text extraction. For authenticated users,
            only structured score reports are stored in the database.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link to="/analyze" className="rx-btn-primary">
          Start an ATS Check
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/privacy" className="rx-btn-secondary">
          <ShieldCheck className="w-4 h-4" />
          Read Privacy Policy
        </Link>
      </div>
    </div>
  );
}
