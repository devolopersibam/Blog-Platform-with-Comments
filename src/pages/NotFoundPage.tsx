import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, FileQuestion } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[76vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md apple-card p-8 sm:p-10 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400 tabular-nums">Error 404</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Page not found
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            The page you requested does not exist or may have been moved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-full transition"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Explore Articles</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
