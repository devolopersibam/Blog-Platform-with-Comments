import React from 'react';

interface SvgProps {
  className?: string;
}

/** Minimal editorial brand mark (open-source inline SVG). */
export const JournalLogoSvg: React.FC<SvgProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    <path d="M8 7h8" />
    <path d="M8 11h6" />
  </svg>
);

/** Empty-state SVG illustration for articles/posts. */
export const EmptyArticlesSvg: React.FC<SvgProps> = ({ className = 'w-20 h-20 text-slate-300' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="12" y="8" width="40" height="48" rx="6" />
    <path d="M20 20h24" />
    <path d="M20 28h24" />
    <path d="M20 36h14" />
    <circle cx="44" cy="44" r="6" />
    <path d="M48.5 48.5 54 54" />
  </svg>
);

/** Empty-state SVG illustration for comments/discussions. */
export const EmptyCommentsSvg: React.FC<SvgProps> = ({ className = 'w-16 h-16 text-slate-300' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 16a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H26l-10 8v-8h-2a2 2 0 0 1-2-2V16Z" />
    <path d="M22 23h20" />
    <path d="M22 31h12" />
  </svg>
);
