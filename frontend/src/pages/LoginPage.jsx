import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FileSearch, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../api/client";
import ErrorMessage from "../components/ErrorMessage";

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12">
      <div className="rx-card w-full max-w-md p-8 space-y-6 border-white/[0.09]">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-royal/15 border border-brand-royal/35 flex items-center justify-center mx-auto shadow-royal-sm">
            <FileSearch className="w-6 h-6 text-brand-royal" />
          </div>
          <h1 className="text-2xl font-bold text-white">Sign In to RESUMEX AI</h1>
          <p className="text-xs text-txt-secondary">
            Access your saved ATS reports, score history, and AI Resume Improver.
          </p>
        </div>

        {error && <ErrorMessage title="Login Failed" message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-semibold text-white/90 block">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="rx-input pl-10"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-semibold text-white/90 block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="rx-input pl-10"
                autoComplete="current-password"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="rx-btn-primary w-full py-3 mt-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-txt-secondary">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-semibold text-brand-royal hover:text-blue-400">
            Create one free
          </Link>
        </p>

        <div className="border-t border-white/[0.06] pt-4 text-center">
          <Link to="/analyze" className="text-xs text-txt-secondary hover:text-white transition-colors">
            Or continue without an account (limited guest preview) →
          </Link>
        </div>
      </div>
    </div>
  );
}
