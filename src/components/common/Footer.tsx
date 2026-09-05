import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const Footer: React.FC = () => {
  const { appMode } = useAuth();

  return (
    <footer className="w-full border-t border-slate-200/60 bg-white/50 backdrop-blur-md mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-slate-900 flex items-center justify-center text-white text-xs font-bold">
                B
              </div>
              <span className="text-base font-semibold text-slate-900 tracking-tight">
                Journal<span className="text-slate-400">.</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
              A minimalist editorial platform for technical writing, design essays, and modern software engineering thoughts. Built with React, Vite, and Supabase.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold text-slate-900 tracking-wider uppercase mb-3">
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
            </ul>
          </div>

          {/* Architecture Status */}
          <div>
            <h4 className="text-xs font-semibold text-slate-900 tracking-wider uppercase mb-3">
              Environment
            </h4>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200/80 text-xs text-slate-700 font-medium">
              <span className={`w-2 h-2 rounded-full ${appMode === 'demo' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span>{appMode === 'demo' ? 'Demo Mode (Mock Data)' : 'Supabase Connected'}</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-slate-200/40 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Journal Publishing Inc. Designed with Apple minimalist aesthetics.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-slate-600 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-pointer">Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
