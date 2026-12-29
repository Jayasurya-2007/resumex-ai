import { ShieldCheck } from "lucide-react";

export default function LegalPage({ type = "privacy" }) {
  const isPrivacy = type === "privacy";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-royal">
          <ShieldCheck className="w-4 h-4" />
          RESUMEX AI Legal Documentation
        </div>
        <h1 className="text-3xl font-bold text-white">
          {isPrivacy ? "Privacy Policy" : "Terms of Service"}
        </h1>
        <p className="text-xs text-txt-secondary">Last updated: December 2026</p>
      </div>

      <div className="rx-card p-6 sm:p-8 space-y-6 text-sm text-txt-secondary leading-relaxed">
        {isPrivacy ? (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">1. Temporary File Processing</h2>
              <p>
                Uploaded resume files (PDF, DOCX, TXT) are validated using size and content-signature checks,
                parsed inside temporary storage to extract text and layout metadata, and permanently deleted
                immediately after parsing completes. We do not keep permanent copies of original uploaded binaries.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">2. Data Stored for Registered Accounts</h2>
              <p>
                When you register an account, we store your name, email address, securely hashed password (bcrypt),
                and structured ATS analysis reports (scores, compatibility flags, keyword comparisons, and recommendations).
                You may delete individual reports or permanently delete your entire account at any time from your Dashboard.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">3. External AI Provider Disclosure</h2>
              <p>
                Core parsing, section detection, and numeric ATS scoring run on our backend server. If the deployment
                administrator enables an external AI provider (such as OpenAI or Google Gemini) for qualitative suggestions
                or rewriting, relevant resume excerpts are sent securely over HTTPS to that provider. Every analysis result
                explicitly states whether external AI was used.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">4. Security Controls</h2>
              <p>
                API keys are strictly stored as backend environment variables and never exposed to browsers. Authentication
                uses signed JWT tokens, passwords are never stored in plaintext, and reports are scoped strictly to their owning user.
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">1. Acceptable Use</h2>
              <p>
                You agree to upload only resumes or documents that you own or have permission to analyze, and not to
                submit malicious files, attempt unauthorized access, or abuse API rate limits.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">2. No Guarantee of Hiring Outcomes</h2>
              <p>
                RESUMEX AI provides transparent heuristic estimates based on formatting, structure, keyword overlap,
                and writing clarity. Actual Applicant Tracking Systems vary widely, and scores do not guarantee interviews,
                shortlisting, or employment offers.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-white">3. Accuracy Responsibility</h2>
              <p>
                While our prompts and rules prohibit fabricating degrees, employers, skills, or metrics, you are solely
                responsible for verifying that every statement in your final resume is truthful and accurate before applying.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
