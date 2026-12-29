import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorMessage({ title = "Something went wrong", message, onRetry }) {
  return (
    <div className="rounded-2xl bg-status-error/10 border border-status-error/30 p-5 flex items-start gap-3.5">
      <AlertCircle className="w-5 h-5 text-status-error shrink-0 mt-0.5" />
      <div className="flex-1 space-y-1">
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        {message && <p className="text-xs text-red-200/90 leading-relaxed">{message}</p>}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-status-error/25 hover:bg-status-error/35 px-3 py-1.5 rounded-lg mt-2 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}
