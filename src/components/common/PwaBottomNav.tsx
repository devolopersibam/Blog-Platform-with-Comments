import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, SquarePen, Compass, User as UserIcon } from 'lucide-react';
import { usePwaInstall } from '../../context/PwaInstallContext';

export const PWA_BOTTOM_NAV_ROUTES = ['/', '/dashboard', '/blog', '/profile'] as const;

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  isAction?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/create-post', label: 'Write Post', icon: SquarePen, isAction: true },
  { to: '/blog', label: 'Explore', icon: Compass },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

/**
 * Floating glassmorphic bottom navigation shown only when running as an installed PWA
 * and only on Home (`/`), Dashboard (`/dashboard`), Explore (`/blog`), and Profile (`/profile`).
 */
export const PwaBottomNav: React.FC = () => {
  const { isStandalone, isInstalled } = usePwaInstall();
  const location = useLocation();

  const isPwaMode = isStandalone || isInstalled;
  if (!isPwaMode) {
    return null;
  }

  const isVisible = (PWA_BOTTOM_NAV_ROUTES as readonly string[]).includes(location.pathname);
  const activeIndex = NAV_ITEMS.findIndex((item) => item.to === location.pathname);

  return (
    <div
      aria-hidden={!isVisible}
      className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex justify-center pointer-events-none transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      <nav
        aria-label="App navigation"
        className={`relative w-full max-w-md rounded-[26px] p-1.5 glass-bottom-nav ${
          isVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div className="relative grid grid-cols-5 items-center">
          {/* Sliding translucent active indicator */}
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/5 p-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            >
              <div className="w-full h-full rounded-[20px] bg-white/80 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-slate-900/[0.06]" />
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;

            return (
              <Link
                key={item.to}
                to={item.to}
                tabIndex={isVisible ? 0 : -1}
                aria-current={active ? 'page' : undefined}
                className={`relative z-10 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-[20px] select-none transition-[color,transform] duration-200 active:scale-[0.92] ${
                  active
                    ? 'text-slate-900'
                    : item.isAction
                      ? 'text-slate-800 hover:text-slate-950'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active ? '-translate-y-0.5 text-slate-900' : ''
                  }`}
                  strokeWidth={active ? 2 : 1.6}
                />
                <span
                  className={`text-[11px] leading-none tracking-[-0.01em] truncate max-w-full ${
                    active ? 'font-semibold text-slate-900' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
