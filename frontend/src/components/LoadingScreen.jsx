import { Loader2 } from "lucide-react";

export default function LoadingScreen({
  title = "Analyzing your resume...",
  subtitle = "Running text parsing, section detection, keyword matching, and ATS compatibility checks.",
  compact = false,
}) {
  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
        <Loader2 className="w-8 h-8 text-brand-royal animate-spin" />
        <p className="text-sm font-medium text-white">{title}</p>
        {subtitle && <p className="text-xs text-txt-secondary max-w-sm">{subtitle}</p>}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 space-y-8">
      <div className="flex flex-col items-center text-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-brand-royal/15 border border-brand-royal/30 flex items-center justify-center shadow-royal-sm">
          <Loader2 className="w-7 h-7 text-brand-royal animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <p className="text-sm text-txt-secondary max-w-md">{subtitle}</p>
      </div>

      {/* Loading Skeletons */}
      <div className="rx-card p-6 space-y-4">
        <div className="flex items-center gap-6">
          <div className="w-36 h-36 rounded-full rx-skeleton shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-6 w-2/3 rounded-lg rx-skeleton" />
            <div className="h-4 w-full rounded-lg rx-skeleton" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-12 rounded-xl rx-skeleton" />
              <div className="h-12 rounded-xl rx-skeleton" />
              <div className="h-12 rounded-xl rx-skeleton" />
              <div className="h-12 rounded-xl rx-skeleton" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
