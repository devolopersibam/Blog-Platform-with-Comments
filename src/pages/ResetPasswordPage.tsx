import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService';
import { Toast } from '../components/common/Toast';
import { Lock, CheckCircle2, AlertTriangle, ArrowLeft, KeyRound } from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'resetPassword';
  const oobCode = searchParams.get('oobCode') || '';
  const verifiedParam = searchParams.get('verified') === '1';

  const [verifying, setVerifying] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [verifiedEmailMode, setVerifiedEmailMode] = useState<boolean>(false);

  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!oobCode) {
        if (verifiedParam || mode === 'verifyEmail') {
          if (active) {
            setVerifiedEmailMode(true);
            setSuccess(true);
            setVerifying(false);
          }
          return;
        }
        if (active) {
          setCodeError('Missing or invalid reset code. Please request a new password reset email.');
          setVerifying(false);
        }
        return;
      }

      try {
        if (mode === 'verifyEmail') {
          await authService.applyEmailActionCode(oobCode);
          if (active) {
            setVerifiedEmailMode(true);
            setSuccess(true);
          }
        } else {
          const accountEmail = await authService.verifyResetCode(oobCode);
          if (active) {
            setEmail(accountEmail);
          }
        }
      } catch (err: any) {
        if (active) {
          setCodeError(
            err?.code === 'auth/expired-action-code'
              ? 'This reset link has expired. Please request a new password reset email.'
              : err?.code === 'auth/invalid-action-code'
                ? 'This reset link is invalid or has already been used.'
                : err?.message || 'Unable to verify reset link.'
          );
        }
      } finally {
        if (active) setVerifying(false);
      }
    };

    void verify();
    return () => {
      active = false;
    };
  }, [mode, oobCode, verifiedParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setToastMessage('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setToastMessage('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await authService.confirmResetPassword(oobCode, newPassword);
      setSuccess(true);
      setToastMessage('Password updated successfully');
    } catch (err: any) {
      setToastMessage(err?.message || 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="w-full max-w-md apple-card p-8 sm:p-10 space-y-6">
        {verifying ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-10 h-10 rounded-full border-2 border-slate-200 border-t-slate-900 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-600">Verifying reset link...</p>
          </div>
        ) : codeError ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Link Invalid or Expired</h1>
            <p className="text-xs sm:text-sm text-slate-500">{codeError}</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        ) : success ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">
              {verifiedEmailMode ? 'Email Verified' : 'Password Reset Complete'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {verifiedEmailMode
                ? 'Your email address has been verified. You can now sign in to your account.'
                : 'Your password has been updated. Sign in with your new password.'}
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition"
            >
              <span>Go to Sign In</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Reset Password
              </h1>
              <p className="text-xs text-slate-500">
                Choose a new password for <span className="font-medium text-slate-700">{email}</span>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    minLength={6}
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    minLength={6}
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Updating Password...' : 'Save New Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
