import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Mail, X } from 'lucide-react';
import { authService } from '../../services/authService';
import { verifyRecaptchaAction } from '../../lib/recaptcha';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  readOnlyEmail?: boolean;
  onSuccess?: (email: string) => void;
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  initialEmail = '',
  readOnlyEmail = false,
  onSuccess,
  onClose,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (readOnlyEmail ? initialEmail : email).trim();
    if (!targetEmail) {
      setError('Please enter your registered email address.');
      return;
    }

    setSending(true);
    setError(null);
    try {
      await verifyRecaptchaAction('forgot_password');
      await authService.sendPasswordReset(targetEmail);
      setSentTo(targetEmail);
      onSuccess?.(targetEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send password reset email');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl border border-slate-200/80 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Forgot Password</h3>
            <p className="text-xs text-slate-500">
              Receive a secure Firebase reset link in your inbox
            </p>
          </div>
        </div>

        {sentTo ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-900 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold">Reset Link Sent</p>
                <p className="text-emerald-800 leading-relaxed">
                  We sent a password reset link to <strong>{sentTo}</strong>. Check your inbox (and
                  spam folder) and follow the link to choose a new password.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSentTo(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
              >
                Resend
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={readOnlyEmail ? initialEmail : email}
                  readOnly={readOnlyEmail}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  required
                  className={`w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
                    readOnlyEmail
                      ? 'bg-slate-100/80 border-slate-200 text-slate-600 cursor-not-allowed'
                      : 'bg-slate-50 border-slate-200/80'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition disabled:opacity-50"
              >
                {sending ? 'Sending Link...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
