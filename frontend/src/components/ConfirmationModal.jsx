import { AlertTriangle, X } from "lucide-react";

export default function ConfirmationModal({
  open,
  title = "Confirm Action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="rx-card w-full max-w-md p-6 space-y-5 border-white/[0.12]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                danger
                  ? "bg-status-error/15 border-status-error/30 text-status-error"
                  : "bg-brand-royal/15 border-brand-royal/30 text-brand-royal"
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 id="confirm-modal-title" className="text-base font-bold text-white">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-txt-secondary hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-txt-secondary leading-relaxed">{message}</p>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button type="button" onClick={onCancel} disabled={loading} className="rx-btn-secondary py-2.5 px-4">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={danger ? "rx-btn-danger py-2.5 px-4" : "rx-btn-primary py-2.5 px-4"}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
