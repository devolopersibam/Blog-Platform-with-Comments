import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Briefcase, Check, Copy, LifeBuoy, Mail } from 'lucide-react';
import { Reveal } from '../components/common/MotionPrimitives';
import { Toast } from '../components/common/Toast';

const HELP_EMAIL = 'sibam.bijali.business@gmail.com';
const LINKEDIN_URL = 'https://www.linkedin.com/in/sibambijali/';

export const HelpPage: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(HELP_EMAIL);
      setCopied(true);
      setToastMessage('Support email copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setToastMessage(`Email: ${HELP_EMAIL}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8">
      {toastMessage && (
        <Toast message={toastMessage} type="success" onClose={() => setToastMessage(null)} />
      )}

      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      <Reveal immediate>
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Help &amp; Writer Support</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
            How can we help
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Need help with writing, publishing, moderation, or your account? Reach out directly using either option below.
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Option 1: By Mail */}
        <Reveal delayMs={60}>
          <div className="apple-card p-6 h-full flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">Help by Email</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Send your question, article issue, or account request directly by email.
                </p>
              </div>
              <p className="text-xs font-medium text-slate-700 break-all">{HELP_EMAIL}</p>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`mailto:${HELP_EMAIL}?subject=${encodeURIComponent('Journal Help & Writer Support')}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Email</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Reveal>

        {/* Option 2: By LinkedIn */}
        <Reveal delayMs={120}>
          <div className="apple-card p-6 h-full flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-700">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">Help by LinkedIn</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Message directly on LinkedIn for quick writer support and platform help.
                </p>
              </div>
              <p className="text-xs font-medium text-slate-700 truncate">
                linkedin.com/in/sibambijali
              </p>
            </div>

            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Open LinkedIn</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </Reveal>
      </div>
    </div>
  );
};
