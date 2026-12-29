import { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from "lucide-react";

const ToastContext = createContext(null);

const ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-status-success shrink-0" />,
  error: <AlertCircle className="w-4 h-4 text-status-error shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-status-warning shrink-0" />,
  info: <Info className="w-4 h-4 text-brand-royal shrink-0" />,
};

const STYLES = {
  success: "border-status-success/30 bg-[#0F1B17]/95",
  error: "border-status-error/30 bg-[#1F1215]/95",
  warning: "border-status-warning/30 bg-[#1E1A10]/95",
  info: "border-brand-royal/30 bg-[#111521]/95",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = "info", duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider
      value={{
        notify,
        success: (msg, dur) => notify(msg, "success", dur),
        error: (msg, dur) => notify(msg, "error", dur ?? 6000),
        warning: (msg, dur) => notify(msg, "warning", dur ?? 5500),
        info: (msg, dur) => notify(msg, "info", dur),
      }}
    >
      {children}
      <div
        className="fixed top-20 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-card-dark text-sm text-white animate-fade-up ${
              STYLES[t.type] || STYLES.info
            }`}
          >
            <div className="mt-0.5">{ICONS[t.type] || ICONS.info}</div>
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="text-txt-secondary hover:text-white transition-colors"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
