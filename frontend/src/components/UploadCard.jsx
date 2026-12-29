import { useRef, useState } from "react";
import { FileText, Loader2, ShieldCheck, UploadCloud, X } from "lucide-react";

const ALLOWED_EXTS = [".pdf", ".docx", ".txt"];
const MAX_SIZE_MB = 10;

export default function UploadCard({
  onFileSelect,
  uploading = false,
  selectedFileMeta = null,
  onClearFile,
  error = "",
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");

  const validateAndEmit = (file) => {
    setLocalError("");
    if (!file) return;
    const lowerName = (file.name || "").toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setLocalError("Unsupported file type. Please upload a PDF, DOCX, or TXT resume.");
      return;
    }
    if (file.size === 0) {
      setLocalError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setLocalError(`File exceeds the ${MAX_SIZE_MB} MB limit. Please upload a smaller file.`);
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndEmit(file);
  };

  const formatBytes = (bytes) => {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const activeError = localError || error;

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200 ${
          dragging
            ? "border-brand-royal bg-brand-royal/10 shadow-royal-sm"
            : selectedFileMeta
            ? "border-status-success/40 bg-status-success/5"
            : "border-white/[0.14] bg-bg-secondary/50 hover:border-brand-royal/60 hover:bg-bg-secondary/80"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="hidden"
          onChange={(e) => {
            validateAndEmit(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="w-10 h-10 text-brand-royal animate-spin" />
            <div>
              <p className="text-sm font-semibold text-white">Extracting resume text securely...</p>
              <p className="text-xs text-txt-secondary mt-1">
                Inspecting layout signals and removing the temporary file immediately.
              </p>
            </div>
          </div>
        ) : selectedFileMeta ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="w-12 h-12 rounded-2xl bg-status-success/15 border border-status-success/30 flex items-center justify-center">
              <FileText className="w-6 h-6 text-status-success" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white break-all">{selectedFileMeta.filename}</p>
              <p className="text-xs text-txt-secondary">
                {selectedFileMeta.file_type} • {formatBytes(selectedFileMeta.file_size_bytes)} •{" "}
                {selectedFileMeta.word_count} words • {selectedFileMeta.page_count} page(s)
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="rx-btn-secondary py-2 px-3.5 text-xs">Replace File</span>
              {onClearFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearFile();
                  }}
                  className="rx-btn-danger py-2 px-3.5 text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-3">
            <div className="w-14 h-14 rounded-2xl bg-brand-royal/15 border border-brand-royal/30 flex items-center justify-center shadow-royal-sm">
              <UploadCloud className="w-7 h-7 text-brand-royal" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-white">
                Drag and drop your resume here
              </p>
              <p className="text-xs text-txt-secondary">
                Supports <strong className="text-white/90">PDF, DOCX, and TXT</strong> up to {MAX_SIZE_MB} MB
              </p>
            </div>
            <button
              type="button"
              className="rx-btn-primary py-2.5 px-5 mt-1"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
            >
              Browse Files
            </button>
          </div>
        )}
      </div>

      {activeError && (
        <p className="text-xs text-red-400 bg-status-error/10 border border-status-error/25 rounded-xl px-3.5 py-2.5">
          {activeError}
        </p>
      )}

      <div className="flex items-center gap-2 text-[11px] text-txt-secondary">
        <ShieldCheck className="w-3.5 h-3.5 text-status-success shrink-0" />
        <span>
          Files are validated with magic-byte checks, parsed temporarily, and permanently deleted right after extraction.
        </span>
      </div>
    </div>
  );
}
