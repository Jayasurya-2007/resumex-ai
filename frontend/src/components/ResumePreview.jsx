import { AlertTriangle, CheckCircle2, FileText } from "lucide-react";

export default function ResumePreview({ text = "", meta = null, warnings = [] }) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="rx-card p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-royal" />
          <h3 className="text-sm font-semibold text-white">Extracted Text Preview</h3>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-txt-secondary">
          <span>{words} words</span>
          {meta?.used_ocr && (
            <span className="rx-badge px-2 py-0.5 bg-status-warning/15 border-status-warning/30 text-status-warning">
              OCR Extracted
            </span>
          )}
          {meta && !meta.used_ocr && (
            <span className="rx-badge px-2 py-0.5 bg-status-success/15 border-status-success/30 text-status-success">
              <CheckCircle2 className="w-3 h-3" />
              Selectable Text
            </span>
          )}
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="space-y-1.5">
          {warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-start gap-2 rounded-xl bg-status-warning/10 border border-status-warning/25 px-3 py-2 text-xs text-amber-200"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-status-warning" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-bg-main border border-white/[0.06] p-4 max-h-64 overflow-y-auto">
        {text.trim() ? (
          <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-txt-secondary">
            {text.slice(0, 6000)}
            {text.length > 6000 && "\n\n... (preview truncated; full text will be analyzed)"}
          </pre>
        ) : (
          <p className="text-xs text-txt-secondary/70 italic py-6 text-center">
            Upload a file or paste your resume text to preview what ATS parsers see.
          </p>
        )}
      </div>
    </div>
  );
}
