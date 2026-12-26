import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePwaInstall } from '../../context/PwaInstallContext';
import { PWA_BOTTOM_NAV_ROUTES } from './PwaBottomNav';

export const Footer: React.FC = () => {
  const { isStandalone, isInstalled } = usePwaInstall();
  const location = useLocation();
  const isPwaMode = isStandalone || isInstalled;
  const hasBottomNav =
    isPwaMode && (PWA_BOTTOM_NAV_ROUTES as readonly string[]).includes(location.pathname);

  return (
    <footer className="w-full border-t border-slate-200/60 bg-white/50 backdrop-blur-md mt-20">
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          isPwaMode ? (hasBottomNav ? 'pt-6 pb-28' : 'py-6') : 'py-12'
        }`}
      >
        {!isPwaMode && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2">
              <img
                src="/app-logo.png"
                alt="Journal logo"
                className="w-6 h-6 rounded-lg object-cover shadow-sm"
              />
              <span className="text-base font-semibold text-slate-900 tracking-tight">
                Journal<span className="text-slate-400">.</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
              A minimalist editorial platform for technical writing, design essays, and modern software engineering thoughts. Built with React, Vite, and Firebase.
            </p>
            <p className="text-xs text-slate-500">
              Support:{' '}
              <a
                href="mailto:support@bjournal.us.ci"
                className="font-medium text-slate-700 hover:text-slate-900 transition-colors"
              >
                support@bjournal.us.ci
              </a>
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li>
                <Link to="/" className="hover:text-slate-900 transition">
                  Editorial Home
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-slate-900 transition">
                  Explore Directory
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-slate-900 transition">
                  Author Dashboard
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-slate-900 transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-slate-900 transition">
                  Help
                </Link>
              </li>
            </ul>
          </div>
        </div>
        )}

        {/* Bottom Bar */}
        <div
          className={`flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-4 ${
            isPwaMode ? '' : 'pt-6 border-t border-slate-200/40'
          }`}
        >
          <p>© {new Date().getFullYear()} Journal Publishing Inc.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <Link to="/privacy-policy" className="hover:text-slate-900 transition">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-slate-900 transition">
              Terms of Service
            </Link>
            <Link to="/community-guidelines" className="hover:text-slate-900 transition">
              Community Guidelines
            </Link>
            <Link to="/copyright-policy" className="hover:text-slate-900 transition">
              Copyright &amp; DMCA
            </Link>
            <Link to="/moderation-policy" className="hover:text-slate-900 transition">
              Moderation Policy
            </Link>
            <Link to="/contact" className="hover:text-slate-900 transition">
              Contact Us
            </Link>
            <Link to="/help" className="hover:text-slate-900 transition">
              Help
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
