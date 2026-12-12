import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminService } from '../services/adminService';
import { Toast } from '../components/common/Toast';
import { CheckCircle2, MailX, ArrowLeft } from 'lucide-react';

export const UnsubscribePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState<string>(initialEmail);
  const [reason, setReason] = useState<string>('No longer want to receive these emails');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [done, setDone] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setToastMessage('Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      await adminService.addUnsubscribe(cleanEmail, reason, 'email_footer');
      setDone(true);
    } catch (err: any) {
      setToastMessage(err?.message || 'Could not process unsubscribe request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="w-full max-w-md apple-card p-8 sm:p-10 space-y-6">
        {done ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Done — You're Unsubscribed</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              <span className="font-medium text-slate-700">{email.trim().toLowerCase()}</span> has
              been removed from Journal email updates and recorded for our team.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Journal</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
                <MailX className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Unsubscribe from Journal
              </h1>
              <p className="text-xs text-slate-500">
                Confirm your email address below to opt out of future notifications.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Reason (Optional)
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="No longer want to receive these emails">
                    No longer want to receive these emails
                  </option>
                  <option value="Too many emails">Too many emails</option>
                  <option value="Did not sign up for notifications">
                    Did not sign up for notifications
                  </option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Confirm Unsubscribe'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
