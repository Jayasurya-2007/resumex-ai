import { Link } from "react-router-dom";
import { FileSearch, Github, Mail, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#06080D] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-royal/15 border border-brand-royal/40 flex items-center justify-center">
                <FileSearch className="w-4 h-4 text-brand-royal" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-white">
                RESUMEX <span className="text-brand-royal">AI</span>
              </span>
            </Link>
            <p className="text-sm text-txt-secondary max-w-md leading-relaxed">
              Smarter Resumes. Better Careers. Transparent ATS parsing checks, keyword gap analysis,
              and ethical resume improvement recommendations designed to help you stand out without fabricating facts.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-txt-secondary bg-bg-card border border-white/[0.06] rounded-lg px-3 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-status-success shrink-0" />
              Uploaded resume files are deleted immediately after text extraction.
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-txt-secondary">
              <li><Link to="/analyze" className="hover:text-white transition-colors">ATS Resume Checker</Link></li>
              <li><Link to="/improve" className="hover:text-white transition-colors">AI Resume Improver</Link></li>
              <li><Link to="/dashboard" className="hover:text-white transition-colors">User Dashboard</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About & Methodology</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Legal & Contact</h3>
            <ul className="space-y-2 text-sm text-txt-secondary">
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li>
                <a
                  href="mailto:support@resumex-ai.example"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Contact Support
                </a>
              </li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.06] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-txt-secondary">
          <p>© {new Date().getFullYear()} RESUMEX AI. All rights reserved.</p>
          <p>
            ATS scores are heuristic estimates and do not guarantee hiring or recruiter outcomes.
          </p>
        </div>
      </div>
    </footer>
  );
}
