import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Toast } from '../components/common/Toast';
import { GoogleRegisterModal } from '../components/common/GoogleRegisterModal';
import { PolicyConsentBox } from '../components/common/PolicyConsentBox';
import { Profile, User as AppUser } from '../types';
import { validateTrustedEmail } from '../lib/emailSecurity';
import { verifyRecaptchaAction } from '../lib/recaptcha';
import { UserPlus, User, Mail, Lock, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { user, loading: authLoading, register, loginWithGoogle, completeGoogleRegistration, logout } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [googleSubmitting, setGoogleSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingGoogle, setPendingGoogle] = useState<{ user: AppUser; profile: Profile } | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(false);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [highlightConsent, setHighlightConsent] = useState<boolean>(false);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);
  const [showEmailForm, setShowEmailForm] = useState<boolean>(false);

  const emailCheck = email.trim() ? validateTrustedEmail(email) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setToastMessage('Please enter a display name');
      return;
    }
    const emailValidation = validateTrustedEmail(email);
    if (!emailValidation.valid) {
      setToastMessage(emailValidation.error || 'Please use a trusted email provider.');
      return;
    }
    if (!privacyAccepted || !termsAccepted) {
      setHighlightConsent(true);
      setToastMessage('Please accept the Privacy Policy and Terms of Service to register.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyRecaptchaAction('register');
      const res = await register(emailValidation.normalizedEmail, displayName, password);
      if (res.verificationRequired) {
        setVerificationSentTo(emailValidation.normalizedEmail);
        setToastMessage('Verification email sent! Please verify your email before signing in.');
      } else {
        setToastMessage('Account created successfully');
        setTimeout(() => navigate('/dashboard'), 500);
      }
    } catch (err: any) {
      setToastMessage(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user && !pendingGoogle && !verificationSentTo) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, user, pendingGoogle, verificationSentTo, navigate]);

  const handleGoogleSignUp = async () => {
    if (!privacyAccepted || !termsAccepted) {
      setHighlightConsent(true);
      setToastMessage('Please accept the Privacy Policy and Terms of Service before continuing with Google.');
      return;
    }
    setSubmitting(true);
    setGoogleSubmitting(true);
    try {
      // Call loginWithGoogle() before any await so the browser preserves the user-gesture token for the popup
      const result = await loginWithGoogle();
      try {
        await verifyRecaptchaAction('register');
      } catch (recaptchaErr) {
        await logout().catch(() => undefined);
        throw recaptchaErr;
      }
      if (result.isNewRegistration) {
        setPendingGoogle({ user: result.user, profile: result.profile });
      } else {
        setToastMessage('Signed in with existing Google account');
        setTimeout(() => navigate('/dashboard'), 500);
      }
    } catch (err: any) {
      setToastMessage(err.message || 'Google sign-in failed');
    } finally {
      setSubmitting(false);
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="w-full max-w-md apple-card p-8 bg-white/90">
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <UserPlus className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Create Journal Account
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Start publishing essays and discussing with creators
          </p>
        </div>

        {verificationSentTo ? (
          <div className="space-y-4 py-2">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-emerald-900">
                <p className="font-semibold">Verify your email to activate your account</p>
                <p className="leading-relaxed text-emerald-800">
                  We sent a verification link to <strong>{verificationSentTo}</strong>. Open the link in your inbox (or spam folder) before signing in.
                </p>
              </div>
            </div>
            <Link
              to="/login"
              className="w-full inline-flex items-center justify-center py-3 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => void handleGoogleSignUp()}
            disabled={submitting}
            className="w-full py-3 px-4 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-full transition shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            {googleSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-slate-700" />
                <span>Verifying with Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
                <span className="ml-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Fast
                </span>
              </>
            )}
          </button>

          <PolicyConsentBox
            privacyAccepted={privacyAccepted}
            termsAccepted={termsAccepted}
            highlightMissing={highlightConsent}
            onPrivacyChange={(checked) => {
              setPrivacyAccepted(checked);
              if (checked && termsAccepted) setHighlightConsent(false);
            }}
            onTermsChange={(checked) => {
              setTermsAccepted(checked);
              if (privacyAccepted && checked) setHighlightConsent(false);
            }}
          />

          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium text-slate-400">or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {!showEmailForm ? (
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="w-full py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4 text-slate-500" />
              <span>Register with Email</span>
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 pt-1 animate-fade-in">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name / Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    required
                    className={`w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 transition ${
                      emailCheck && !emailCheck.valid
                        ? 'border-rose-300 focus:ring-rose-500/15 focus:border-rose-400'
                        : 'border-slate-200/80 focus:ring-slate-900/10 focus:border-slate-400'
                    }`}
                  />
                </div>
                {emailCheck && !emailCheck.valid ? (
                  <p className="text-[11px] text-rose-600 mt-1 flex items-start gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{emailCheck.error}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Google, Microsoft, Zoho, or Apple mail only. Temporary emails are blocked.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
        )}

        <div className="mt-6 pt-6 border-t border-slate-100 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-slate-900 hover:underline">
            Sign In
          </Link>
        </div>
      </div>

      {pendingGoogle && (
        <GoogleRegisterModal
          isOpen={true}
          googleUser={pendingGoogle.user}
          initialProfile={pendingGoogle.profile}
          onComplete={async (name, avatarUrl, bio) => {
            await completeGoogleRegistration(pendingGoogle.user, name, avatarUrl, bio);
            setPendingGoogle(null);
            setToastMessage('Registration completed!');
            setTimeout(() => navigate('/dashboard'), 400);
          }}
          onCancel={async () => {
            setPendingGoogle(null);
            await logout();
          }}
        />
      )}
    </div>
  );
};
