import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  PenSquare,
  LayoutDashboard,
  User as UserIcon,
  LogOut,
  Sparkles,
  Menu,
  X,
  Compass,
  Home,
  Database,
  ChevronDown
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, profile, logout, appMode, setAppMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    setUserDropdownOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-nav transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform duration-200">
                <span className="font-semibold text-base tracking-tighter">B</span>
              </div>
              <span className="text-lg font-semibold tracking-tight text-slate-900">
                Journal<span className="text-slate-400 font-normal">.</span>
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                to="/"
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                  isActive('/')
                    ? 'text-slate-900 bg-slate-100/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Home
              </Link>
              <Link
                to="/blog"
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                  isActive('/blog')
                    ? 'text-slate-900 bg-slate-100/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Explore
              </Link>
              {user && (
                <Link
                  to="/dashboard"
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                    isActive('/dashboard')
                      ? 'text-slate-900 bg-slate-100/80 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Dashboard
                </Link>
              )}
            </nav>
          </div>

          {/* Right Action Bar */}
          <div className="hidden md:flex items-center gap-3">
            {/* Mode Switcher Badge */}
            <div className="relative">
              <button
                onClick={() => setModeMenuOpen(!modeMenuOpen)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition ${
                  appMode === 'demo'
                    ? 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100'
                }`}
                title="Switch between Demo Mode and Supabase Mode"
              >
                {appMode === 'demo' ? (
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>{appMode === 'demo' ? 'Demo Mode' : 'Supabase Active'}</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {modeMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-2xl rounded-2xl p-2 shadow-xl border border-slate-200/80 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 font-semibold text-slate-700">
                    Backend Mode Selection
                  </div>
                  <button
                    onClick={() => {
                      setAppMode('demo');
                      setModeMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition ${
                      appMode === 'demo' ? 'bg-amber-50 text-amber-900 font-medium' : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div>
                      <div className="font-medium">Demo Mode (Local)</div>
                      <div className="text-[11px] text-slate-400 font-normal">Works instantly with mock data</div>
                    </div>
                    {appMode === 'demo' && <div className="w-2 h-2 rounded-full bg-amber-500" />}
                  </button>
                  <button
                    onClick={() => {
                      setAppMode('production');
                      setModeMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition ${
                      appMode === 'production' ? 'bg-emerald-50 text-emerald-900 font-medium' : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div>
                      <div className="font-medium">Production (Supabase)</div>
                      <div className="text-[11px] text-slate-400 font-normal">Requires env credentials</div>
                    </div>
                    {appMode === 'production' && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                  </button>
                </div>
              )}
            </div>

            {/* Create Post Link */}
            {user && (
              <Link
                to="/create-post"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium text-white bg-slate-900 hover:bg-black transition shadow-sm"
              >
                <PenSquare className="w-3.5 h-3.5" />
                <span>Write</span>
              </Link>
            )}

            {/* Auth Dropdown or Sign In */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 transition"
                >
                  <img
                    src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                    alt={profile?.display_name || 'User'}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-2xl rounded-2xl p-2 shadow-xl border border-slate-200/80 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {profile?.display_name || 'Blogger'}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition"
                      >
                        <LayoutDashboard className="w-4 h-4 text-slate-400" />
                        Dashboard
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition"
                      >
                        <UserIcon className="w-4 h-4 text-slate-400" />
                        Profile Settings
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-slate-100">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-2xl border-b border-slate-200/80 px-4 pt-2 pb-6 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
          >
            <Home className="w-4 h-4 text-slate-400" />
            Home
          </Link>
          <Link
            to="/blog"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
          >
            <Compass className="w-4 h-4 text-slate-400" />
            Explore Articles
          </Link>
          {user && (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <LayoutDashboard className="w-4 h-4 text-slate-400" />
                Dashboard
              </Link>
              <Link
                to="/create-post"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <PenSquare className="w-4 h-4 text-slate-400" />
                Write Post
              </Link>
            </>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Mode:</span>
            <button
              onClick={() => {
                setAppMode(appMode === 'demo' ? 'production' : 'demo');
              }}
              className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-800"
            >
              {appMode === 'demo' ? '⚡ Demo Mode' : '🟢 Supabase'}
            </button>
          </div>

          {!user ? (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-full"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium text-white bg-slate-900 rounded-full shadow-sm"
              >
                Get Started
              </Link>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full mt-2 py-2 text-sm font-medium text-rose-600 bg-rose-50 rounded-full"
            >
              Sign Out
            </button>
          )}
        </div>
      )}
    </header>
  );
};
