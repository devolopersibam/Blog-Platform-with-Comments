import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

interface PolicyConsentBoxProps {
  privacyAccepted: boolean;
  termsAccepted: boolean;
  highlightMissing?: boolean;
  onPrivacyChange: (checked: boolean) => void;
  onTermsChange: (checked: boolean) => void;
}

export const PolicyConsentBox: React.FC<PolicyConsentBoxProps> = ({
  privacyAccepted,
  termsAccepted,
  highlightMissing = false,
  onPrivacyChange,
  onTermsChange,
}) => {
  const showContainerHighlight = highlightMissing && (!privacyAccepted || !termsAccepted);

  return (
    <div
      className={`p-3.5 rounded-2xl border space-y-2.5 text-[11px] transition-[background-color,border-color] duration-150 ${
        showContainerHighlight
          ? 'bg-rose-50/70 border-rose-400 ring-2 ring-rose-500/20 text-slate-700'
          : 'bg-slate-50/90 border-slate-200/80 text-slate-600'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-1.5 text-[11px] font-semibold ${
            showContainerHighlight ? 'text-rose-700' : 'text-slate-600'
          }`}
        >
          <ShieldCheck
            className={`w-3.5 h-3.5 ${
              showContainerHighlight ? 'text-rose-600' : 'text-slate-700'
            }`}
          />
          <span>Privacy Notice &amp; Consent (India DPDP Act)</span>
        </div>
        {showContainerHighlight && (
          <span className="text-[11px] font-semibold text-rose-600">Required</span>
        )}
      </div>

      <p className="leading-relaxed text-slate-500">
        We collect your email, display name, and published content solely to run your Journal
        account. You may withdraw consent or request deletion anytime via{' '}
        <Link to="/privacy-policy" className="font-semibold text-slate-800 underline">
          Privacy Policy
        </Link>
        .
      </p>

      <label
        className={`flex items-start gap-2.5 cursor-pointer select-none p-2 rounded-xl border transition ${
          highlightMissing && !privacyAccepted
            ? 'bg-white border-rose-400 ring-2 ring-rose-500/15'
            : 'border-transparent'
        }`}
      >
        <input
          type="checkbox"
          checked={privacyAccepted}
          onChange={(e) => onPrivacyChange(e.target.checked)}
          className={`mt-0.5 w-3.5 h-3.5 rounded cursor-pointer shrink-0 ${
            highlightMissing && !privacyAccepted
              ? 'accent-rose-600 ring-2 ring-rose-500/40'
              : 'accent-slate-900'
          }`}
        />
        <span className="leading-snug">
          I give explicit consent to process my personal data as described in the{' '}
          <Link to="/privacy-policy" className="font-semibold text-slate-900 hover:underline">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link to="/moderation-policy" className="font-semibold text-slate-900 hover:underline">
            Moderation Policy
          </Link>
          .
        </span>
      </label>

      <label
        className={`flex items-start gap-2.5 cursor-pointer select-none p-2 rounded-xl border transition ${
          highlightMissing && !termsAccepted
            ? 'bg-white border-rose-400 ring-2 ring-rose-500/15'
            : 'border-transparent'
        }`}
      >
        <input
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => onTermsChange(e.target.checked)}
          className={`mt-0.5 w-3.5 h-3.5 rounded cursor-pointer shrink-0 ${
            highlightMissing && !termsAccepted
              ? 'accent-rose-600 ring-2 ring-rose-500/40'
              : 'accent-slate-900'
          }`}
        />
        <span className="leading-snug">
          I agree to the{' '}
          <Link to="/terms-of-service" className="font-semibold text-slate-900 hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/community-guidelines" className="font-semibold text-slate-900 hover:underline">
            Community Guidelines
          </Link>
          .
        </span>
      </label>
    </div>
  );
};
