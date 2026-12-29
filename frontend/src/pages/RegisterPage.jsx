import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileSearch, Loader2, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../api/client";
import ErrorMessage from "../components/ErrorMessage";

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("Password must include at least one letter and one number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const user = await register(name.trim(), email.trim(), password);
      toast.success(`Account created! Welcome to RESUMEX AI, ${user.name}.`);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Please check your details."));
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
          <h1 className="text-2xl font-bold text-white">Create Your Free Account</h1>
          <p className="text-xs text-txt-secondary">
            Save ATS reports, compare scores over time, export PDFs, and use the AI Resume Improver.
          </p>
        </div>

        {error && <ErrorMessage title="Registration Error" message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="text-xs font-semibold text-white/90 block">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="rx-input pl-10"
                autoComplete="name"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="text-xs font-semibold text-white/90 block">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-email"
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
            <label htmlFor="reg-password" className="text-xs font-semibold text-white/90 block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, letters + numbers"
                className="rx-input pl-10"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="text-xs font-semibold text-white/90 block">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-txt-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="rx-input pl-10"
                autoComplete="new-password"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="rx-btn-primary w-full py-3 mt-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-txt-secondary">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-royal hover:text-blue-400">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
