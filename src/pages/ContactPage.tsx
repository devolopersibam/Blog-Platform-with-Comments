import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  Heart,
  Mail,
  Send,
  Building2,
  Code2,
} from 'lucide-react';
import { Reveal } from '../components/common/MotionPrimitives';
import { Toast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { contactService } from '../services/contactService';

const CONTACT_EMAIL = 'support@bjournal.us.ci';
const LINKEDIN_URL = 'https://www.linkedin.com/in/sibambijali/';
const GITHUB_URL = 'https://github.com/devolopersibam';
const RAZORPAY_SUPPORT_URL = 'https://razorpay.me/@editingstudio';

export const ContactPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.display_name && !name) {
      setName(profile.display_name);
    }
    if (user?.email && !senderEmail) {
      setSenderEmail(user.email);
    }
  }, [profile?.display_name, user?.email, name, senderEmail]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      setToastMessage('Email address copied to clipboard');
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setToastMessage(`Email: ${CONTACT_EMAIL}`);
    }
  };

  const handleSendMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await contactService.submitMessage({
        name,
        email: senderEmail,
        user_id: user?.id,
        subject,
        message,
      });
      setSentSuccess(true);
      setMessage('');
      setToastMessage('Message sent! Our team has been notified.');
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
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

      {/* Page Header */}
      <Reveal immediate>
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
            Contact Us
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Questions, editorial feedback, partnership inquiries, or account support. Reach out directly through email or LinkedIn.
          </p>
        </div>
      </Reveal>

      {/* Main Contact Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Direct Contact Channels & Project Credits */}
        <div className="lg:col-span-5 space-y-4">
          <Reveal delayMs={60}>
            <div className="apple-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Direct Contact</h2>

              {/* Email */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">Email</p>
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors break-all"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 hover:bg-slate-100 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                  >
                    {copiedEmail ? (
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

              {/* LinkedIn */}
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 hover:bg-slate-100/80 transition-[background-color,transform] duration-150 active:scale-[0.99] group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">LinkedIn</p>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      linkedin.com/in/sibambijali
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
              </a>
            </div>
          </Reveal>

          {/* Creator & Management Credits */}
          <Reveal delayMs={120}>
            <div className="apple-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Project &amp; Management</h2>

              <div className="space-y-3 text-xs text-slate-600">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 hover:bg-slate-100/80 transition-[background-color,transform] duration-150 active:scale-[0.99] group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                      <Code2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500">Created by</p>
                      <p className="text-sm font-semibold text-slate-900">
                        Sibam Developer
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
                </a>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Managed by</p>
                    <p className="text-sm font-semibold text-slate-900">Editing Studio</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Contact Message Form */}
        <div className="lg:col-span-7">
          <Reveal delayMs={90}>
            <form onSubmit={handleSendMail} className="apple-card p-6 sm:p-8 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Send a Message</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Send your message directly to our team ({CONTACT_EMAIL}) — it will appear in our inbox right away.
                </p>
              </div>

              {sentSuccess && (
                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-4 py-3 text-xs text-emerald-900">
                  Your message has been delivered to our team. Thank you for reaching out!
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    required
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Your Email
                  </label>
                  <input
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Topic
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 text-slate-800"
                >
                  <option value="General Inquiry">General Inquiry</option>
                  <option value="Editorial & Publishing">Editorial &amp; Publishing</option>
                  <option value="Account & Moderation Support">Account &amp; Moderation Support</option>
                  <option value="Partnership & Sponsorship">Partnership &amp; Sponsorship</option>
                  <option value="Bug Report or Feedback">Bug Report or Feedback</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  required
                  placeholder="Write your message here..."
                  className="w-full p-3.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-y"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,transform] duration-150 shadow-sm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>

      {/* Bottom Support Us Section */}
      <Reveal delayMs={150}>
        <section className="rounded-2xl border border-slate-800 bg-slate-900 text-white p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Heart className="w-4 h-4 text-rose-400" />
              <span>Support Us</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Support Journal &amp; Editing Studio
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This platform was created by Sibam Developer and is currently managed by Editing Studio. If you enjoy reading and writing here, consider supporting ongoing hosting and development.
            </p>
          </div>

          <a
            href={RAZORPAY_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] shrink-0"
          >
            <Heart className="w-4 h-4 text-rose-500" />
            <span>Support via Razorpay</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </section>
      </Reveal>
    </div>
  );
};
