import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';

interface PolicyLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated?: string;
  children: React.ReactNode;
}

const POLICY_NAV = [
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms of Service', path: '/terms-of-service' },
  { label: 'Community Guidelines', path: '/community-guidelines' },
  { label: 'Copyright & DMCA', path: '/copyright-policy' },
  { label: 'Moderation & Grievance', path: '/moderation-policy' },
];

export const PolicyLayout: React.FC<PolicyLayoutProps> = ({
  title,
  subtitle,
  lastUpdated = 'December 12, 2026',
  children,
}) => {
  const location = useLocation();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <span className="text-[11px] text-slate-400">Last updated: {lastUpdated}</span>
      </div>

      {/* Quick Policy Switcher */}
      <div className="flex flex-wrap items-center gap-1.5">
        {POLICY_NAV.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition border ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <article className="apple-card p-6 sm:p-10 bg-white/95 space-y-6">
        <header className="pb-6 border-b border-slate-100">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold mb-3">
            <Shield className="w-3.5 h-3.5" />
            <span>Journal Legal &amp; Policy</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-2">{subtitle}</p>
        </header>

        <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {children}
        </div>
      </article>
    </div>
  );
};
