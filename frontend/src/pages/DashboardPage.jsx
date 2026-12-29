import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  ExternalLink,
  FilePlus2,
  FileSearch,
  Settings,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";
import AnalysisChart from "../components/AnalysisChart";
import ConfirmationModal from "../components/ConfirmationModal";
import LoadingScreen from "../components/LoadingScreen";
import ErrorMessage from "../components/ErrorMessage";
import { extractErrorMessage, resumeAPI } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function DashboardPage() {
  const { user, updateProfile, deleteAccount } = useAuth();
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [activeTab, setActiveTab] = useState("overview"); // overview | settings
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await resumeAPI.history();
      setHistory(data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load analysis history."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (user?.name) setNameInput(user.name);
  }, [user?.name]);

  const stats = useMemo(() => {
    if (!history.length) return { total: 0, avg: 0, best: 0, latest: 0 };
    const scores = history.map((h) => Number(h.overall_score) || 0);
    return {
      total: history.length,
      avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      best: Math.round(Math.max(...scores)),
      latest: Math.round(scores[0]),
    };
  }, [history]);

  const trendData = useMemo(() => {
    return [...history]
      .reverse()
      .slice(-12)
      .map((item, idx) => ({
        label: new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) + (history.length > 1 ? ` #${idx + 1}` : ""),
        score: Math.round(Number(item.overall_score) || 0),
      }));
  }, [history]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resumeAPI.remove(deleteTarget.id);
      setHistory((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success("Analysis deleted from history.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete analysis."));
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = async (item) => {
    try {
      await resumeAPI.downloadReport(item.id, `RESUMEX_AI_${item.filename || "Report"}.pdf`);
      toast.success("PDF report downloaded.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to download PDF report."));
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile(nameInput.trim());
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Could not update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      toast.info("Your account and analysis history have been permanently deleted.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete account."));
    } finally {
      setDeletingAccount(false);
      setShowDeleteAccount(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-royal/15 border border-brand-royal/30 flex items-center justify-center">
            <User className="w-6 h-6 text-brand-royal" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Welcome, {user?.name}</h1>
            <p className="text-xs text-txt-secondary">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "overview" ? "settings" : "overview")}
            className="rx-btn-secondary py-2.5 px-4"
          >
            <Settings className="w-4 h-4" />
            {activeTab === "overview" ? "Account Settings" : "Back to Overview"}
          </button>
          <Link to="/analyze" className="rx-btn-primary py-2.5 px-4">
            <FilePlus2 className="w-4 h-4" />
            New Analysis
          </Link>
        </div>
      </div>

      {activeTab === "settings" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleUpdateProfile} className="rx-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">Profile Information</h2>
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="text-xs font-semibold text-white/90 block">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="rx-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-white/90 block">Email Address</label>
              <input type="email" value={user?.email || ""} disabled className="rx-input opacity-60 cursor-not-allowed" />
            </div>
            <button type="submit" disabled={savingProfile} className="rx-btn-primary py-2.5 px-5">
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <div className="rx-card p-6 border-status-error/25 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-red-400">Delete Account</h2>
              <p className="text-sm text-txt-secondary leading-relaxed">
                Permanently remove your RESUMEX AI account and delete all saved analysis reports. This action cannot be undone.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setShowDeleteAccount(true)}
                className="rx-btn-danger"
              >
                <Trash2 className="w-4 h-4" />
                Delete My Account
              </button>
            </div>
          </div>
        </div>
      ) : loading ? (
        <LoadingScreen title="Loading dashboard..." subtitle="Retrieving your saved analysis history." compact />
      ) : error ? (
        <ErrorMessage title="Dashboard Error" message={error} onRetry={loadHistory} />
      ) : (
        <>
          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Analyses", value: stats.total },
              { label: "Latest ATS Score", value: stats.total ? `${stats.latest}/100` : "—" },
              { label: "Average Score", value: stats.total ? `${stats.avg}/100` : "—" },
              { label: "Highest Score", value: stats.total ? `${stats.best}/100` : "—" },
            ].map((m) => (
              <div key={m.label} className="rx-card p-5 space-y-1.5">
                <span className="text-xs text-txt-secondary">{m.label}</span>
                <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Trend Chart */}
          <div className="rx-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-royal" />
                ATS Score Comparison Over Time
              </h2>
              <span className="text-xs text-txt-secondary">Recent {trendData.length} run(s)</span>
            </div>
            <AnalysisChart type="trend" data={trendData} height={240} />
          </div>

          {/* History Table */}
          <div className="rx-card overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Recent Analysis History & Saved Reports</h2>
              <span className="text-xs text-txt-secondary">{history.length} report(s)</span>
            </div>

            {history.length === 0 ? (
              <div className="px-6 py-14 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-bg-secondary border border-white/[0.08] mx-auto flex items-center justify-center">
                  <FileSearch className="w-6 h-6 text-txt-secondary" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">No analyses yet</p>
                  <p className="text-xs text-txt-secondary">
                    Upload your first resume to generate an ATS compatibility report and track improvements over time.
                  </p>
                </div>
                <Link to="/analyze" className="rx-btn-primary py-2.5 px-5">
                  Analyze First Resume
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-bg-secondary/70 text-xs text-txt-secondary uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Document</th>
                      <th className="px-6 py-3 font-semibold">Target Role</th>
                      <th className="px-6 py-3 font-semibold text-center">ATS Score</th>
                      <th className="px-6 py-3 font-semibold text-center">Job Match</th>
                      <th className="px-6 py-3 font-semibold">Date</th>
                      <th className="px-6 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {history.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 font-medium text-white max-w-[220px] truncate">
                          {item.filename}
                        </td>
                        <td className="px-6 py-4 text-xs text-txt-secondary max-w-[180px] truncate">
                          {item.target_role || "Standalone check"}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`rx-badge px-2.5 py-0.5 text-xs tabular-nums ${
                              item.overall_score >= 80
                                ? "bg-status-success/15 text-status-success border-status-success/30"
                                : item.overall_score >= 60
                                ? "bg-brand-royal/15 text-blue-300 border-brand-royal/30"
                                : "bg-status-warning/15 text-status-warning border-status-warning/30"
                            }`}
                          >
                            {Math.round(item.overall_score)} / 100
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center text-xs text-txt-secondary tabular-nums">
                          {item.has_job_description && item.job_match_score !== null
                            ? `${Math.round(item.job_match_score)}%`
                            : "—"}
                        </td>
                        <td className="px-6 py-4 text-xs text-txt-secondary whitespace-nowrap">
                          {new Date(item.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={`/results/${item.id}`}
                              className="p-2 rounded-lg bg-bg-secondary hover:bg-brand-royal/20 text-txt-secondary hover:text-white transition-colors"
                              title="View Report"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDownload(item)}
                              className="p-2 rounded-lg bg-bg-secondary hover:bg-brand-royal/20 text-txt-secondary hover:text-white transition-colors"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-2 rounded-lg bg-bg-secondary hover:bg-status-error/20 text-txt-secondary hover:text-red-400 transition-colors"
                              title="Delete Analysis"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        title="Delete Analysis Report"
        message={`Are you sure you want to delete "${deleteTarget?.filename || "this analysis"}"? This cannot be undone.`}
        confirmLabel="Delete Report"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmationModal
        open={showDeleteAccount}
        title="Permanently Delete Account"
        message="This will permanently delete your profile and every saved resume analysis report. Are you sure?"
        confirmLabel="Yes, Delete Account"
        danger
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteAccount(false)}
      />
    </div>
  );
}
