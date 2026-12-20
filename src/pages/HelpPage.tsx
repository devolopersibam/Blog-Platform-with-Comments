import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  LifeBuoy,
  Mail,
  Send,
  Tag,
  Ticket,
} from 'lucide-react';
import { Reveal } from '../components/common/MotionPrimitives';
import { Toast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { TICKET_PROBLEM_TAGS, ticketService } from '../services/ticketService';
import { SupportTicket, TicketProblemTag, TicketStatus } from '../types';

const HELP_EMAIL = 'support@bjournal.us.ci';
const LINKEDIN_URL = 'https://www.linkedin.com/in/sibambijali/';

const STATUS_BADGE: Record<TicketStatus, { label: string; className: string }> = {
  open: {
    label: 'Open',
    className: 'bg-amber-50 text-amber-700 border-amber-200/80',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-sky-50 text-sky-700 border-sky-200/80',
  },
  solved: {
    label: 'Solved',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
};

export const HelpPage: React.FC = () => {
  const { user, profile } = useAuth();
  const location = useLocation();
  const myTicketsRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // In-page ticket form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [problemTag, setProblemTag] = useState<TicketProblemTag>('Account & Login');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCreatedTicket, setLastCreatedTicket] = useState<SupportTicket | null>(null);

  // Signed-in user's ticket history
  const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  useEffect(() => {
    if (profile?.display_name && !name) {
      setName(profile.display_name);
    }
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [profile?.display_name, user?.email, name, email]);

  const loadMyTickets = useCallback(async () => {
    if (!user?.id) {
      setMyTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const data = await ticketService.getMyTickets(user.id);
      setMyTickets(data);
    } catch (err) {
      console.warn('Could not load support tickets:', err);
    } finally {
      setLoadingTickets(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadMyTickets();
  }, [loadMyTickets]);

  useEffect(() => {
    if (location.hash === '#my-tickets' && myTicketsRef.current) {
      window.setTimeout(() => {
        myTicketsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [location.hash, myTickets.length]);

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

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !subject.trim() || !message.trim()) {
      setToastMessage('Please complete your email, subject, and message.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await ticketService.createTicket({
        name,
        email,
        user_id: user?.id,
        problem_tag: problemTag,
        subject,
        message,
      });
      setLastCreatedTicket(created);
      if (user?.id) {
        setMyTickets((prev) => [created, ...prev]);
      }
      setSubject('');
      setMessage('');
      setToastMessage(`Ticket ${created.ticket_number} submitted`);
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to submit support ticket');
    } finally {
      setSubmitting(false);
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
            Need help with writing, publishing, moderation, or your account? Submit a support ticket below or reach out directly.
          </p>
        </div>
      </Reveal>

      {/* Top Section: Say Your Problem (Ticket System) */}
      <Reveal delayMs={60}>
        <div className="apple-card p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Say Your Problem</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Select a problem tag and send your message directly here. You will receive a ticket ID and can track when it is solved.
              </p>
            </div>
          </div>

          {lastCreatedTicket && (
            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/80 p-4 space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <p className="text-xs font-semibold text-emerald-950">
                  Ticket {lastCreatedTicket.ticket_number} created
                </p>
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-white text-emerald-800 border border-emerald-200">
                  {lastCreatedTicket.problem_tag}
                </span>
              </div>
              <p className="text-xs text-emerald-800">
                Our support team will review your ticket and notify you when it is solved.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmitTicket} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                <span>Problem Tag</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TICKET_PROBLEM_TAGS.map((tag) => {
                  const selected = problemTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setProblemTag(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Message <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your problem in detail..."
                className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-none"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
              </button>
            </div>
          </form>
        </div>
      </Reveal>

      {/* Mail & LinkedIn Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Option 1: Copy Support Email */}
        <Reveal delayMs={120}>
          <div className="apple-card p-6 h-full flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">Help by Email</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Copy our support email address to send your question, article issue, or account request.
                </p>
              </div>
              <p className="text-xs font-medium text-slate-700 break-all">{HELP_EMAIL}</p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Email Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </Reveal>

        {/* Option 2: By LinkedIn */}
        <Reveal delayMs={160}>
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

      {/* Signed-in User's Ticket Tracker & Admin Replies */}
      {user && (
        <Reveal delayMs={200}>
          <div id="my-tickets" ref={myTicketsRef} className="apple-card p-6 sm:p-8 space-y-4 scroll-mt-24">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  My Support Tickets ({myTickets.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Track your submitted tickets and admin replies
                </p>
              </div>
            </div>

            {loadingTickets ? (
              <p className="text-xs text-slate-400 py-4">Loading your tickets...</p>
            ) : myTickets.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                You haven&apos;t submitted any support tickets yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myTickets.map((ticket) => {
                  const badge = STATUS_BADGE[ticket.status] || STATUS_BADGE.open;
                  return (
                    <div key={ticket.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-slate-900">
                            {ticket.ticket_number}
                          </span>
                          <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
                            {ticket.problem_tag}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" />
                          {new Date(ticket.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900">{ticket.subject}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{ticket.message}</p>

                      {ticket.admin_reply && (
                        <div className="mt-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-2.5">
                          <p className="text-[11px] font-semibold text-emerald-900">
                            Support Reply
                          </p>
                          <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                            {ticket.admin_reply}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Reveal>
      )}
    </div>
  );
};
