import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FileSearch, LayoutDashboard, LogOut, Menu, Sparkles, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    toast.info("You have been logged out.");
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-white" : "text-txt-secondary hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-bg-main/85 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0" onClick={() => setOpen(false)}>
          <div className="w-9 h-9 rounded-xl bg-brand-royal/15 border border-brand-royal/40 flex items-center justify-center shadow-royal-sm group-hover:bg-brand-royal/25 transition-colors">
            <FileSearch className="w-5 h-5 text-brand-royal" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-white">
              RESUMEX <span className="text-brand-royal">AI</span>
            </span>
            <span className="text-[10px] text-txt-secondary hidden sm:block mt-0.5">
              Smarter Resumes. Better Careers.
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/analyze" className={navLinkClass}>
            ATS Checker
          </NavLink>
          <a href="/#features" className="text-sm font-medium text-txt-secondary hover:text-white transition-colors">
            Features
          </a>
          <a href="/#how-it-works" className="text-sm font-medium text-txt-secondary hover:text-white transition-colors">
            How It Works
          </a>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/improve" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-brand-royal" />
                  AI Improver
                </span>
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 text-sm text-txt-secondary hover:text-white px-3 py-2 rounded-xl bg-bg-secondary/70 border border-white/[0.06] transition-colors"
              >
                <User className="w-4 h-4 text-brand-royal" />
                <span className="max-w-[120px] truncate">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm text-txt-secondary hover:text-red-400 px-3 py-2 rounded-xl transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-txt-secondary hover:text-white px-3 py-2 transition-colors">
                Login
              </Link>
              <Link to="/register" className="rx-btn-primary py-2.5 px-4">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-xl bg-bg-secondary border border-white/[0.08] text-white"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden border-t border-white/[0.06] bg-bg-card px-4 py-4 space-y-2 animate-fade-up">
          <NavLink to="/" end onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm text-white hover:bg-bg-secondary">
            Home
          </NavLink>
          <NavLink to="/analyze" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm text-white hover:bg-bg-secondary">
            ATS Checker
          </NavLink>
          <a href="/#features" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm text-txt-secondary hover:bg-bg-secondary hover:text-white">
            Features
          </a>
          <a href="/#how-it-works" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm text-txt-secondary hover:bg-bg-secondary hover:text-white">
            How It Works
          </a>
          <NavLink to="/about" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm text-txt-secondary hover:bg-bg-secondary hover:text-white">
            About
          </NavLink>

          <div className="border-t border-white/[0.06] pt-3 mt-2 space-y-2">
            {isAuthenticated ? (
              <>
                <NavLink to="/improve" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-white hover:bg-bg-secondary">
                  <Sparkles className="w-4 h-4 text-brand-royal" />
                  AI Resume Improver
                </NavLink>
                <NavLink to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-white hover:bg-bg-secondary">
                  <LayoutDashboard className="w-4 h-4 text-brand-royal" />
                  Dashboard ({user?.name})
                </NavLink>
                <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-status-error/10">
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="rx-btn-secondary py-2.5 text-center">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="rx-btn-primary py-2.5 text-center">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
