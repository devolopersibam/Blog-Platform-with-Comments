import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePwaInstall } from '../../context/PwaInstallContext';
import { AvatarImg } from './AvatarImg';
import { NotificationBell } from './NotificationBell';
import {
  PenSquare,
  LayoutDashboard,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  Compass,
  Home,
  ShieldCheck,
  LifeBuoy
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, profile, isAdmin, logout } = useAuth();
  const { isStandalone, isInstalled } = usePwaInstall();
  const isPwaMode = isStandalone || isInstalled;
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!userDropdownOpen && !mobileMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (userDropdownOpen && userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
      if (mobileMenuOpen && headerRef.current && !headerRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userDropdownOpen, mobileMenuOpen]);

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    setUserDropdownOpen(false);
    navigate('/');
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-40 w-full glass-nav transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group">
              <img
                src="/app-logo.png"
                alt="Journal logo"
                className="w-8 h-8 rounded-xl object-cover shadow-sm transition-transform group-hover:scale-[1.03]"
              />
              <span className="text-lg font-semibold tracking-tight text-slate-900">
                Journal<span className="text-slate-400 font-normal">.</span>
              </span>
            </Link>

            {/* Desktop Navigation Links (hidden in installed PWA mode) */}
            {!isPwaMode && (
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
                {isAdmin && (
                  <Link
                    to="/editorial-console"
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition flex items-center gap-1.5 ${
                      isActive('/editorial-console')
                        ? 'text-indigo-900 bg-indigo-50 font-semibold'
                        : 'text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50/70'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Panel</span>
                  </Link>
                )}
              </nav>
            )}
          </div>

          {/* Right Action Bar */}
          <div className="hidden md:flex items-center gap-2.5">
            <NotificationBell />

            <Link
              to="/help"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                isActive('/help')
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 bg-slate-100/80 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Help</span>
            </Link>

            {/* Create Post Link (browser mode) */}
            {!isPwaMode && user && (
              <Link
                to="/create-post"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium text-white bg-slate-900 hover:bg-black transition shadow-sm"
              >
                <PenSquare className="w-3.5 h-3.5" />
                <span>Write</span>
              </Link>
            )}

            {/* Admin Panel Icon in PWA Header */}
            {isPwaMode && isAdmin && (
              <Link
                to="/editorial-console"
                aria-label="Admin Panel"
                data-tooltip="Admin Panel"
                data-tooltip-pos="bottom"
                className={`p-2 rounded-full transition-[background-color,color,transform] duration-150 active:scale-[0.95] ${
                  isActive('/editorial-console')
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </Link>
            )}

            {/* Auth Dropdown or Sign In */}
            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 transition"
                >
                  <AvatarImg
                    src={profile?.avatar_url}
                    fallbackSeed={user.id}
                    alt={profile?.display_name || 'User'}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-2xl rounded-2xl p-2 shadow-xl border border-slate-200/80 z-50 origin-top-right journal-modal-enter">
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

          {/* Mobile Menu Toggle Button (or Admin Panel Icon in PWA mode) */}
          <div className="flex md:hidden items-center gap-2">
            <NotificationBell />
            {isPwaMode ? (
              isAdmin && (
                <Link
                  to="/editorial-console"
                  aria-label="Admin Panel"
                  data-tooltip="Admin Panel"
                  data-tooltip-pos="bottom"
                  className={`p-2.5 rounded-full transition-[background-color,color,transform] duration-150 active:scale-[0.95] ${
                    isActive('/editorial-console')
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
                </Link>
              )
            ) : (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="p-2.5 rounded-full text-slate-700 hover:bg-slate-100 active:scale-[0.96] transition-[background-color,transform] duration-150"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation (hidden in installed PWA mode) */}
      {!isPwaMode && mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-2xl border-b border-slate-200/80 px-4 pt-2 pb-6 space-y-1.5 journal-reveal-immediate">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
              isActive('/') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Home className="w-4 h-4 text-slate-500" />
            Home
          </Link>
          <Link
            to="/blog"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
              isActive('/blog') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Compass className="w-4 h-4 text-slate-500" />
            Explore Articles
          </Link>
          <Link
            to="/help"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
              isActive('/help') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <LifeBuoy className="w-4 h-4 text-slate-500" />
            Help
          </Link>
          {user && (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
                  isActive('/dashboard') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-slate-500" />
                Dashboard
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
                  isActive('/profile') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <UserIcon className="w-4 h-4 text-slate-500" />
                Profile Settings
              </Link>
              {isAdmin && (
                <Link
                  to="/editorial-console"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
                    isActive('/editorial-console') ? 'bg-indigo-50 text-indigo-900 font-semibold' : 'text-indigo-700 hover:bg-indigo-50'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-indigo-500" />
                  Admin Panel
                </Link>
              )}
              <Link
                to="/create-post"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.99] ${
                  isActive('/create-post') ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <PenSquare className="w-4 h-4 text-slate-500" />
                Write Post
              </Link>
            </>
          )}

          {!user ? (
            <div className="pt-3 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-full active:scale-[0.98] transition-transform duration-150"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 text-sm font-medium text-white bg-slate-900 rounded-full shadow-sm active:scale-[0.98] transition-transform duration-150"
              >
                Get Started
              </Link>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full mt-3 py-2.5 text-sm font-medium text-rose-600 bg-rose-50 rounded-full active:scale-[0.98] transition-transform duration-150"
            >
              Sign Out
            </button>
          )}
        </div>
      )}
    </header>
  );
};
