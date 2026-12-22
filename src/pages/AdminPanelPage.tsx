import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle2,
  Edit,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  Mail,
  MailX,
  MessageSquareOff,
  Send,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ADMIN_EMAIL } from '../services/authService';
import { adminService, DEFAULT_PLATFORM_SETTINGS } from '../services/adminService';
import { postService } from '../services/postService';
import { commentService } from '../services/commentService';
import { buildReporterMailtoUrl, reportService } from '../services/reportService';
import { ticketService } from '../services/ticketService';
import { contactService } from '../services/contactService';
import { BlogPost, Comment, ContactMessage, PlatformSettings, Profile, Report, SiteNotification, SupportTicket, UnsubscribeRecord } from '../types';
import { Toast } from '../components/common/Toast';
import { Reveal } from '../components/common/MotionPrimitives';
import { AvatarImg } from '../components/common/AvatarImg';
import { NotFoundPage } from './NotFoundPage';

type AdminTab = 'approvals' | 'deleted' | 'users' | 'comments' | 'reports' | 'tickets' | 'contacts' | 'notifications' | 'unsubscribes' | 'settings';

const VALID_ADMIN_TABS: AdminTab[] = ['approvals', 'deleted', 'users', 'comments', 'reports', 'tickets', 'contacts', 'notifications', 'unsubscribes', 'settings'];

export const AdminPanelPage: React.FC = () => {
  const { isAdmin, user } = useAuth();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as AdminTab | null;
  const [activeTab, setActiveTab] = useState<AdminTab>(
    tabParam && VALID_ADMIN_TABS.includes(tabParam) ? tabParam : 'approvals'
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [comments, setComments] = useState<(Comment & { post_title?: string })[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [contactReplies, setContactReplies] = useState<Record<string, string>>({});
  const [unsubscribes, setUnsubscribes] = useState<UnsubscribeRecord[]>([]);
  const [notifications, setNotifications] = useState<SiteNotification[]>([]);
  const [notifTitle, setNotifTitle] = useState<string>('');
  const [notifMessage, setNotifMessage] = useState<string>('');
  const [notifLink, setNotifLink] = useState<string>('');
  const [sendingNotif, setSendingNotif] = useState<boolean>(false);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [permissionWarning, setPermissionWarning] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState<Profile | null>(null);
  const [deleteAllBlogsData, setDeleteAllBlogsData] = useState<boolean>(true);
  const [deletingUser, setDeletingUser] = useState<boolean>(false);
  const [nowMs] = useState<number>(() => Date.now());
  const mobileNavRef = useRef<HTMLDivElement | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setPermissionWarning(false);
    try {
      await adminService.purgeExpiredDeletedPosts().catch(() => 0);
      const [postsRes, usersRes, commentsRes, reportsRes, ticketsRes, contactsRes, unsubRes, notifRes, settingsRes] = await Promise.allSettled([
        postService.getAllPostsForAdmin(),
        adminService.getAllUsers(),
        adminService.getAllCommentsForAdmin(),
        reportService.getAllReportsForAdmin(),
        ticketService.getAllTicketsForAdmin(),
        contactService.getAllMessagesForAdmin(),
        adminService.getUnsubscribes(),
        adminService.getNotifications(),
        adminService.getPlatformSettings(),
      ]);

      if (postsRes.status === 'fulfilled') setPosts(postsRes.value);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value);
      if (commentsRes.status === 'fulfilled') setComments(commentsRes.value);
      if (reportsRes.status === 'fulfilled') {
        setReports(reportsRes.value);
      } else {
        setPermissionWarning(true);
      }
      if (ticketsRes.status === 'fulfilled') setTickets(ticketsRes.value);
      if (contactsRes.status === 'fulfilled') setContactMessages(contactsRes.value);
      if (unsubRes.status === 'fulfilled') setUnsubscribes(unsubRes.value);
      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value);
      if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value);
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (tabParam && VALID_ADMIN_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  useEffect(() => {
    const activeBtn = mobileNavRef.current?.querySelector<HTMLButtonElement>(
      `[data-admin-tab="${activeTab}"]`
    );
    activeBtn?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activeTab]);

  if (!isAdmin) {
    return <NotFoundPage />;
  }

  const activePosts = posts.filter((p) => !p.deleted_by_author);
  const deletedPosts = posts.filter((p) => Boolean(p.deleted_by_author));
  const pendingPosts = activePosts.filter((p) => p.moderation_status === 'pending');
  const openReports = reports.filter((r) => r.status === 'open');
  const openTickets = tickets.filter((t) => t.status !== 'solved');
  const unreadContacts = contactMessages.filter((c) => c.status === 'unread');

  const adminTabs: Array<{
    id: AdminTab;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    { id: 'approvals', label: 'Articles', count: pendingPosts.length, icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'deleted', label: 'Deleted', count: deletedPosts.length, icon: <Trash2 className="w-3.5 h-3.5" /> },
    { id: 'users', label: 'Users', count: users.length, icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'comments', label: 'Comments', count: comments.length, icon: <MessageSquareOff className="w-3.5 h-3.5" /> },
    { id: 'reports', label: 'Reports', count: openReports.length, icon: <Flag className="w-3.5 h-3.5" /> },
    { id: 'tickets', label: 'Tickets', count: openTickets.length, icon: <Ticket className="w-3.5 h-3.5" /> },
    { id: 'contacts', label: 'Contacts', count: unreadContacts.length, icon: <Mail className="w-3.5 h-3.5" /> },
    { id: 'notifications', label: 'Notifications', count: notifications.length, icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'unsubscribes', label: 'Unsubscribes', count: unsubscribes.length, icon: <MailX className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
  ];

  const handleResolveReport = async (
    report: Report,
    status: 'resolved' | 'dismissed'
  ) => {
    if (!user) return;
    const note =
      window.prompt(
        `Resolution note to include in email to ${report.reporter_email}:`,
        status === 'resolved'
          ? 'Thank you for reporting. We have reviewed and taken appropriate moderation action.'
          : 'Reviewed by our moderation team; no policy violation found.'
      ) ?? '';
    try {
      const emailStatus = await reportService.resolveReport(report, status, note, user.id);
      setToastMessage(
        emailStatus === 'sent'
          ? `Report ${status} and email sent to ${report.reporter_email}`
          : `Report ${status}. Notification queued for ${report.reporter_email}`
      );
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to resolve report');
    }
  };

  const handleApprovePost = async (postId: string) => {
    try {
      await adminService.approvePost(postId);
      setToastMessage('Article approved and published');
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to approve article');
    }
  };

  const handleRejectPost = async (postId: string) => {
    const reason =
      window.prompt('Optional rejection reason:', 'Does not meet editorial guidelines') ?? '';
    try {
      await adminService.rejectPost(postId, reason || 'Does not meet editorial guidelines');
      setToastMessage('Article rejected');
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to reject article');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await postService.deletePost(postId);
      setToastMessage('Article deleted');
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to delete article');
    }
  };

  const handleToggleBlockUser = async (target: Profile) => {
    if (target.email?.toLowerCase() === ADMIN_EMAIL || target.id === user?.id) {
      setToastMessage('Cannot block the primary admin account');
      return;
    }
    const nextBlocked = !target.blocked;
    const reason = nextBlocked
      ? window.prompt('Reason for blocking user:', 'Policy violation') || 'Policy violation'
      : '';
    try {
      await adminService.updateUserModeration(target.id, {
        blocked: nextBlocked,
        blocked_reason: reason,
      });
      setToastMessage(nextBlocked ? `Blocked ${target.display_name}` : `Unblocked ${target.display_name}`);
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to update user status');
    }
  };

  const handleToggleCommentBlockUser = async (target: Profile) => {
    if (target.email?.toLowerCase() === ADMIN_EMAIL) return;
    const nextCommentBlocked = !target.comment_blocked;
    try {
      await adminService.updateUserModeration(target.id, {
        comment_blocked: nextCommentBlocked,
      });
      setToastMessage(
        nextCommentBlocked
          ? `Disabled comments for ${target.display_name}`
          : `Re-enabled comments for ${target.display_name}`
      );
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to update comment access');
    }
  };

  const handleToggleRole = async (target: Profile) => {
    if (target.email?.toLowerCase() === ADMIN_EMAIL) {
      setToastMessage('Root admin role cannot be changed');
      return;
    }
    const nextRole = target.role === 'admin' ? 'author' : 'admin';
    try {
      await adminService.updateUserModeration(target.id, { role: nextRole });
      setToastMessage(`Updated ${target.display_name} to ${nextRole}`);
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to update user role');
    }
  };

  const handleBlockComment = async (commentId: string, currentlyBlocked?: boolean) => {
    try {
      if (currentlyBlocked) {
        await adminService.unblockComment(commentId);
        setToastMessage('Comment unblocked');
      } else {
        await adminService.blockComment(
          commentId,
          'Blocked due to privacy policy breach'
        );
        setToastMessage('Comment blocked for privacy policy breach');
      }
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentService.deleteComment(commentId);
      setToastMessage('Comment permanently deleted');
      void loadAdminData();
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to delete comment');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const updated = await adminService.updatePlatformSettings(settings);
      setSettings(updated);
      setToastMessage('Platform settings saved');
    } catch (err) {
      setToastMessage(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-10 space-y-6 sm:space-y-8">
      {toastMessage && (
        <Toast message={toastMessage} type="info" onClose={() => setToastMessage(null)} />
      )}

      {permissionWarning && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Firestore Security Rules Update Required</p>
            <p className="text-amber-800 mt-0.5">
              Publish the updated <code className="font-mono">firestore.rules</code> in Firebase Console → Firestore → Rules to enable full admin moderation, reports, and platform settings.
            </p>
          </div>
          <a
            href={`https://console.firebase.google.com/project/${
              import.meta.env.FIREBASE_PROJECT_ID || 'my-blogs-d1903'
            }/firestore/rules`}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] shrink-0 text-center"
          >
            Open Firebase Rules
          </a>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-5 pb-6 border-b border-slate-200/60">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Admin Panel</h1>
            <p className="text-xs text-slate-500">
              Approve articles, manage users, moderate comments, and configure platform settings
            </p>
          </div>
        </div>

        {/* Desktop Navigation Tabs (hidden on mobile; mobile uses bottom scrollable nav) */}
        <div className="hidden sm:flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl text-xs font-medium">
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition-[background-color,color,transform] duration-150 active:scale-[0.98] flex items-center gap-1.5 tabular-nums cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="text-[11px] text-slate-400">({tab.count})</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stats Row */}
      {!loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <Reveal immediate delayMs={0}>
            <div className="apple-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Pending Review</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 mt-1">
                {pendingPosts.length}
              </p>
            </div>
          </Reveal>
          <Reveal immediate delayMs={50}>
            <div className="apple-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Active Articles</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 mt-1">
                {activePosts.length}
              </p>
            </div>
          </Reveal>
          <Reveal immediate delayMs={100}>
            <div className="apple-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Registered Users</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 mt-1">
                {users.length}
              </p>
            </div>
          </Reveal>
          <Reveal immediate delayMs={150}>
            <div className="apple-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Open Reports</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 mt-1">
                {openReports.length}
              </p>
            </div>
          </Reveal>
        </div>
      )}

      {loading ? (
        <div className="apple-card p-10 text-center text-xs text-slate-400">
          Loading admin workspace...
        </div>
      ) : (
        <div key={activeTab} className="journal-reveal-immediate">
          {/* TAB 1: Approvals & All Articles */}
          {activeTab === 'approvals' && (
            <div className="space-y-6">
              {/* Pending Approval Queue */}
              <div className="apple-card p-4 sm:p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 tabular-nums">
                    Pending Approval ({pendingPosts.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Articles submitted by authors waiting for your acceptance before going live
                  </p>
                </div>

                {pendingPosts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center bg-slate-50 rounded-2xl border border-slate-100">
                    No articles waiting for approval.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingPosts.map((post) => (
                      <div
                        key={post.id}
                        className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-100 text-amber-800 rounded-full">
                              Pending Review
                            </span>
                            <span className="text-[11px] text-slate-500">{post.category}</span>
                          </div>
                          <Link
                            to={`/post/${post.id}`}
                            className="block text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors"
                          >
                            {post.title}
                          </Link>
                          <p className="text-xs text-slate-600 line-clamp-1">{post.excerpt}</p>
                          <p className="text-[11px] text-slate-500">
                            By {post.author?.display_name || 'Author'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            to={`/post/${post.id}`}
                            className="px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          >
                            Preview
                          </Link>
                          <button
                            onClick={() => void handleApprovePost(post.id)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept & Publish</span>
                          </button>
                          <button
                            onClick={() => void handleRejectPost(post.id)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All Platform Articles */}
              <div className="apple-card p-4 sm:p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 tabular-nums">
                  All Platform Articles ({activePosts.length})
                </h2>
                <div className="divide-y divide-slate-100">
                  {activePosts.map((post) => {
                    const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });

                    return (
                      <div
                        key={post.id}
                        className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                      >
                        <div className="flex items-start gap-4 flex-1 min-w-0">
                          <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                            {post.cover_image ? (
                              <img src={post.cover_image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <FileText className="w-5 h-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  post.published
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : post.moderation_status === 'pending'
                                      ? 'bg-sky-100 text-sky-800'
                                      : post.moderation_status === 'rejected'
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {post.published
                                  ? 'Published'
                                  : post.moderation_status === 'pending'
                                    ? 'Pending Approval'
                                    : post.moderation_status === 'rejected'
                                      ? 'Rejected'
                                      : 'Draft'}
                              </span>
                              <span className="text-[11px] text-slate-500">{post.category}</span>
                              <span className="text-[11px] text-slate-400">•</span>
                              <span className="text-[11px] text-slate-500">{formattedDate}</span>
                              <span className="text-[11px] text-slate-400">•</span>
                              <span className="text-[11px] text-slate-500 truncate">
                                {post.author?.display_name || 'Unknown'}
                              </span>
                            </div>

                            <Link
                              to={`/post/${post.published ? post.slug : post.id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-slate-600 transition-colors line-clamp-1"
                            >
                              {post.title}
                            </Link>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          {!post.published && (
                            <button
                              type="button"
                              onClick={() => void handleApprovePost(post.id)}
                              className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-full transition-colors cursor-pointer mr-1"
                            >
                              Publish
                            </button>
                          )}
                          <Link
                            to={`/post/${post.published ? post.slug : post.id}`}
                            className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
                            data-tooltip="View Article"
                            aria-label="View Article"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/edit-post/${post.id}`}
                            className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
                            data-tooltip="Edit Article"
                            aria-label="Edit Article"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDeletePost(post.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded-full hover:bg-rose-50 transition-colors cursor-pointer"
                            data-tooltip="Delete Article"
                            aria-label="Delete Article"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: Deleted Posts (30-Day Retention) */}
          {activeTab === 'deleted' && (
            <div className="apple-card p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Deleted Posts ({deletedPosts.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Published posts deleted by their author are retained with their comments for 30 days before automatic purge.
                </p>
              </div>

              {deletedPosts.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                  No author-deleted published posts in the 30-day retention window.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {deletedPosts.map((post) => {
                    const postCommentsCount = comments.filter((c) => c.post_id === post.id).length;
                    const daysLeft = post.purge_after
                      ? Math.max(0, Math.ceil((new Date(post.purge_after).getTime() - nowMs) / (24 * 60 * 60 * 1000)))
                      : 30;
                    return (
                      <div
                        key={post.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-rose-50 text-rose-700 border border-rose-200/80">
                              Deleted by Author
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums">
                              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left in archive
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              • {postCommentsCount} {postCommentsCount === 1 ? 'comment' : 'comments'} retained
                            </span>
                          </div>
                          <Link
                            to={`/post/${post.id}`}
                            className="block text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors truncate"
                          >
                            {post.title}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            By {post.author?.display_name || 'Unknown'} • {post.category}
                            {post.deleted_at ? ` • Deleted ${new Date(post.deleted_at).toLocaleDateString()}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={`/post/${post.id}`}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
                          >
                            Preview &amp; Comments
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await postService.permanentlyDeletePost(post.id);
                                setToastMessage('Post and stored comments permanently purged');
                                void loadAdminData();
                              } catch (err) {
                                setToastMessage(err instanceof Error ? err.message : 'Failed to purge post');
                              }
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-full transition-colors"
                          >
                            Purge Now
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Users */}
          {activeTab === 'users' && (
            <div className="apple-card p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">User Management</h2>
                <p className="text-xs text-slate-500">
                  Block users, restrict commenting, or manage admin roles
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {users.map((target) => {
                  const isRootAdmin = target.email?.toLowerCase() === ADMIN_EMAIL;
                  return (
                    <div
                      key={target.id}
                      className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarImg
                          src={target.avatar_url}
                          fallbackSeed={target.id}
                          alt={target.display_name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {target.display_name}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                                target.role === 'admin'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {target.role === 'admin' ? 'Admin' : 'Author'}
                            </span>
                            {target.blocked && (
                              <span className="px-2 py-0.5 text-[11px] font-medium bg-rose-100 text-rose-700 rounded-full">
                                Blocked
                              </span>
                            )}
                            {target.comment_blocked && (
                              <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-100 text-amber-800 rounded-full">
                                Comments Disabled
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{target.email || target.id}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setSelectedUser(target)}
                          className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          data-tooltip="See all details about this user"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>

                        {!isRootAdmin && (
                          <>
                            <button
                              onClick={() => void handleToggleBlockUser(target)}
                              className={`inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] ${
                                target.blocked
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              }`}
                            >
                              {target.blocked ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Unblock User</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Block User</span>
                                </>
                              )}
                            </button>

                          <button
                            onClick={() => void handleToggleCommentBlockUser(target)}
                            className="px-3 py-2 sm:py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          >
                            {target.comment_blocked ? 'Allow Comments' : 'Block Comments'}
                          </button>

                          <button
                            onClick={() => void handleToggleRole(target)}
                            className="px-3 py-2 sm:py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                          >
                            {target.role === 'admin' ? 'Set Author' : 'Make Admin'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDeleteAllBlogsData(true);
                              setDeleteUserTarget(target);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
                            data-tooltip="Permanently delete user & data"
                            aria-label={`Delete ${target.display_name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Comments Moderation */}
          {activeTab === 'comments' && (
            <div className="apple-card p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Comment Moderation</h2>
                <p className="text-xs text-slate-500">
                  Block comments for privacy policy breaches or permanently delete them
                </p>
              </div>

              {comments.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No comments found.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900">
                            {comment.user?.display_name || 'User'}
                          </span>
                          <span className="text-slate-400">on</span>
                          <span className="font-medium text-slate-700 truncate max-w-[200px] sm:max-w-xs">
                            {comment.post_title}
                          </span>
                          {comment.blocked && (
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-rose-100 text-rose-700 rounded-full">
                              Privacy Policy Block
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">{comment.content}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => void handleBlockComment(comment.id, comment.blocked)}
                          className={`px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] ${
                            comment.blocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {comment.blocked ? 'Unblock' : 'Block (Privacy Breach)'}
                        </button>
                        <button
                          onClick={() => void handleDeleteComment(comment.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-full hover:bg-rose-50 transition-colors"
                          data-tooltip="Delete comment"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Reports */}
          {activeTab === 'reports' && (
            <div className="apple-card p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 tabular-nums">
                  User Reports ({openReports.length} open)
                </h2>
                <p className="text-xs text-slate-500">
                  Reports on articles, publishers, and comments. Resolving sends/queues an email to the reporter.
                </p>
              </div>

              {reports.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No reports submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 text-[11px] font-medium capitalize bg-slate-100 text-slate-700 rounded-full">
                            {report.target_type}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                              report.status === 'open'
                                ? 'bg-amber-100 text-amber-800'
                                : report.status === 'resolved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {report.status}
                          </span>
                          {report.email_notification_status && (
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-indigo-50 text-indigo-700 rounded-full">
                              {report.email_notification_status === 'sent'
                                ? 'Email Sent'
                                : 'Mail Queued'}
                            </span>
                          )}
                          <span className="font-semibold text-slate-900 truncate max-w-full">
                            {report.target_label}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-rose-700">Reason: {report.reason}</p>
                        {report.details && (
                          <p className="text-xs text-slate-600">{report.details}</p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          Reported by {report.reporter_name} ({report.reporter_email})
                          {report.post_slug && (
                            <>
                              {' '}
                              •{' '}
                              <Link
                                to={`/post/${report.post_slug}`}
                                className="underline hover:text-slate-700"
                              >
                                View Article
                              </Link>
                            </>
                          )}
                        </p>
                        {report.resolution_note && (
                          <p className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg inline-block">
                            Resolution: {report.resolution_note}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {report.status === 'open' ? (
                          <>
                            <button
                              onClick={() => void handleResolveReport(report, 'resolved')}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Resolve & Notify</span>
                            </button>
                            <button
                              onClick={() => void handleResolveReport(report, 'dismissed')}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
                            >
                              Dismiss
                            </button>
                          </>
                        ) : (
                          report.reporter_email && (
                            <a
                              href={buildReporterMailtoUrl(
                                report,
                                report.status,
                                report.resolution_note || ''
                              )}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-full transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Send via Mail App</span>
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Platform Settings */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="apple-card p-4 sm:p-6 space-y-6 max-w-2xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Platform Settings</h2>
                <p className="text-xs text-slate-500">
                  Control publishing approvals, comments, registrations, and announcements
                </p>
              </div>

              <div className="space-y-3 sm:space-y-4">
                <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Require Admin Approval Before Publishing
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Authors&apos; submitted articles wait in the Pending queue until accepted by an admin
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.require_post_approval}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, require_post_approval: e.target.checked }))
                    }
                    className="w-4 h-4 accent-slate-900 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Allow Comments Site-Wide</p>
                    <p className="text-[11px] text-slate-500">
                      Enable or temporarily pause new comments on all articles
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allow_comments}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, allow_comments: e.target.checked }))
                    }
                    className="w-4 h-4 accent-slate-900 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Allow New Registrations</p>
                    <p className="text-[11px] text-slate-500">
                      Pause or allow new author signups on the registration page
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allow_registrations}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, allow_registrations: e.target.checked }))
                    }
                    className="w-4 h-4 accent-slate-900 shrink-0"
                  />
                </label>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Site-Wide Announcement Banner
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Toggle whether this banner is visible across the entire site
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.maintenance_notice_enabled !== false}
                      aria-label="Toggle site-wide announcement banner"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          maintenance_notice_enabled: prev.maintenance_notice_enabled === false,
                        }))
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        settings.maintenance_notice_enabled !== false
                          ? 'bg-slate-900'
                          : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                          settings.maintenance_notice_enabled !== false
                            ? 'translate-x-6'
                            : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={settings.maintenance_notice}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, maintenance_notice: e.target.value }))
                    }
                    placeholder="e.g. Scheduled maintenance tonight at 11 PM IST"
                    className="w-full px-4 py-2.5 text-xs sm:text-sm bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition disabled:opacity-50"
                >
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 6: Email Unsubscribes */}
          {activeTab === 'unsubscribes' && (
            <div className="apple-card p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Email Unsubscribes ({unsubscribes.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Users who opted out via the email footer unsubscribe link
                </p>
              </div>

              {unsubscribes.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No unsubscribe requests recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {unsubscribes.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900">{item.email}</p>
                        <p className="text-xs text-slate-500">
                          {item.reason || 'No reason provided'} • Source: {item.source} •{' '}
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminService.deleteUnsubscribe(item.id);
                            setUnsubscribes((prev) => prev.filter((u) => u.id !== item.id));
                            setToastMessage('Unsubscribe record removed');
                          } catch (err) {
                            setToastMessage(
                              err instanceof Error ? err.message : 'Failed to remove record'
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition self-start sm:self-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: Support Tickets */}
          {activeTab === 'tickets' && (
            <div className="apple-card p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Help &amp; Support Tickets ({tickets.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Review problem-tagged support mails from users, write a solution, and mark tickets as Solved
                </p>
              </div>

              {tickets.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No support tickets submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {tickets.map((ticket) => {
                    const replyValue =
                      ticketReplies[ticket.id] !== undefined
                        ? ticketReplies[ticket.id]
                        : ticket.admin_reply || '';
                    return (
                      <div key={ticket.id} className="py-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono font-semibold text-slate-900">
                              {ticket.ticket_number}
                            </span>
                            <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
                              {ticket.problem_tag}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                                ticket.status === 'solved'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                  : ticket.status === 'in_progress'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200/80'
                                    : 'bg-amber-50 text-amber-700 border-amber-200/80'
                              }`}
                            >
                              {ticket.status === 'solved'
                                ? 'Solved'
                                : ticket.status === 'in_progress'
                                  ? 'In Progress'
                                  : 'Open'}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(ticket.created_at).toLocaleString()}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-900">{ticket.subject}</p>
                          <p className="text-xs text-slate-600 leading-relaxed">{ticket.message}</p>
                          <p className="text-[11px] text-slate-500">
                            From: <span className="font-medium text-slate-700">{ticket.name}</span> ({ticket.email})
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={replyValue}
                            onChange={(e) =>
                              setTicketReplies((prev) => ({
                                ...prev,
                                [ticket.id]: e.target.value,
                              }))
                            }
                            placeholder="Write solution / reply note for the user..."
                            className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ticket.status !== 'in_progress' && ticket.status !== 'solved' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await ticketService.updateTicketStatus(
                                      ticket,
                                      'in_progress',
                                      replyValue
                                    );
                                    setTickets((prev) =>
                                      prev.map((t) =>
                                        t.id === ticket.id
                                          ? { ...t, status: 'in_progress', admin_reply: replyValue }
                                          : t
                                      )
                                    );
                                    setToastMessage(`Ticket ${ticket.ticket_number} marked In Progress`);
                                  } catch (err) {
                                    setToastMessage(
                                      err instanceof Error ? err.message : 'Failed to update ticket'
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-full transition cursor-pointer"
                              >
                                In Progress
                              </button>
                            )}
                            {ticket.status !== 'solved' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await ticketService.updateTicketStatus(
                                      ticket,
                                      'solved',
                                      replyValue
                                    );
                                    setTickets((prev) =>
                                      prev.map((t) =>
                                        t.id === ticket.id
                                          ? { ...t, status: 'solved', admin_reply: replyValue }
                                          : t
                                      )
                                    );
                                    setToastMessage(`Ticket ${ticket.ticket_number} marked Solved`);
                                  } catch (err) {
                                    setToastMessage(
                                      err instanceof Error ? err.message : 'Failed to solve ticket'
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Solved</span>
                              </button>
                            )}
                            <a
                              href={`mailto:${encodeURIComponent(ticket.email)}?subject=${encodeURIComponent(
                                `Re: [${ticket.ticket_number}] ${ticket.subject}`
                              )}&body=${encodeURIComponent(replyValue || '')}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Reply Mail</span>
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await ticketService.deleteTicket(ticket.id);
                                  setTickets((prev) => prev.filter((t) => t.id !== ticket.id));
                                  setToastMessage(`Ticket ${ticket.ticket_number} deleted`);
                                } catch (err) {
                                  setToastMessage(
                                    err instanceof Error ? err.message : 'Failed to delete ticket'
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: Contact Us Messages */}
          {activeTab === 'contacts' && (
            <div className="apple-card p-4 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Contact Messages ({contactMessages.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Messages sent from the Contact Us page. Save a reply to store it in the database and notify signed-in senders.
                </p>
              </div>

              {contactMessages.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No contact messages received yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {contactMessages.map((msg) => {
                    const replyValue =
                      contactReplies[msg.id] !== undefined
                        ? contactReplies[msg.id]
                        : msg.admin_reply || '';
                    return (
                      <div key={msg.id} className="py-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {msg.subject}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                                msg.status === 'replied'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                  : 'bg-amber-50 text-amber-700 border-amber-200/80'
                              }`}
                            >
                              {msg.status === 'replied' ? 'Replied' : 'New'}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(msg.created_at).toLocaleString()}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs text-slate-600 leading-relaxed">{msg.message}</p>
                          <p className="text-[11px] text-slate-500">
                            From: <span className="font-medium text-slate-700">{msg.name}</span> ({msg.email})
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={replyValue}
                            onChange={(e) =>
                              setContactReplies((prev) => ({
                                ...prev,
                                [msg.id]: e.target.value,
                              }))
                            }
                            placeholder="Write reply to store in database..."
                            className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await contactService.replyToMessage(msg, replyValue);
                                  setContactMessages((prev) =>
                                    prev.map((c) =>
                                      c.id === msg.id
                                        ? { ...c, status: 'replied', admin_reply: replyValue }
                                        : c
                                    )
                                  );
                                  setToastMessage('Contact reply saved');
                                } catch (err) {
                                  setToastMessage(
                                    err instanceof Error ? err.message : 'Failed to save reply'
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Save Reply</span>
                            </button>
                            <a
                              href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(
                                `Re: ${msg.subject}`
                              )}&body=${encodeURIComponent(replyValue || '')}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Reply Mail</span>
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await contactService.deleteMessage(msg.id);
                                  setContactMessages((prev) =>
                                    prev.filter((c) => c.id !== msg.id)
                                  );
                                  setToastMessage('Contact message deleted');
                                } catch (err) {
                                  setToastMessage(
                                    err instanceof Error ? err.message : 'Failed to delete message'
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: Broadcast Notifications */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!user || !notifMessage.trim()) return;
                  setSendingNotif(true);
                  try {
                    const created = await adminService.broadcastNotification({
                      title: notifTitle,
                      message: notifMessage,
                      link: notifLink,
                      createdBy: user.email || user.id,
                    });
                    setNotifications((prev) => [created, ...prev]);
                    setNotifTitle('');
                    setNotifMessage('');
                    setNotifLink('');
                    setToastMessage('Notification sent to everyone');
                  } catch (err) {
                    setToastMessage(
                      err instanceof Error ? err.message : 'Failed to send notification'
                    );
                  } finally {
                    setSendingNotif(false);
                  }
                }}
                className="apple-card p-4 sm:p-6 space-y-4 max-w-2xl"
              >
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Broadcast Notification to Everyone
                  </h2>
                  <p className="text-xs text-slate-500">
                    Share an update, notice, or message to every visitor&apos;s notification bell in real time.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="e.g. Platform Update or New Feature"
                    className="w-full px-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    placeholder="Write the message you want to share with everyone..."
                    className="w-full px-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={notifLink}
                    onChange={(e) => setNotifLink(e.target.value)}
                    placeholder="e.g. /blog or https://..."
                    className="w-full px-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={sendingNotif || !notifMessage.trim()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingNotif ? 'Sending...' : 'Send to Everyone'}</span>
                  </button>
                </div>
              </form>

              <div className="apple-card p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Sent Notifications ({notifications.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Manage previously broadcast messages visible in the navbar bell
                  </p>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No notifications broadcast yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-600 break-words">{item.message}</p>
                          <p className="text-[11px] text-slate-400">
                            Sent {new Date(item.created_at).toLocaleString()}
                            {item.link ? ` • Link: ${item.link}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await adminService.deleteNotification(item.id);
                              setNotifications((prev) => prev.filter((n) => n.id !== item.id));
                              setToastMessage('Notification deleted');
                            } catch (err) {
                              setToastMessage(
                                err instanceof Error ? err.message : 'Failed to delete notification'
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition self-start sm:self-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete User Confirmation UI Popup */}
      {deleteUserTarget && (() => {
        const targetPostsCount = posts.filter((p) => p.author_id === deleteUserTarget.id).length;
        const targetCommentsCount = comments.filter((c) => c.user_id === deleteUserTarget.id).length;

        return createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/35 backdrop-blur-sm journal-backdrop-enter"
              onClick={() => {
                if (!deletingUser) setDeleteUserTarget(null);
              }}
            />
            <div className="relative w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-2xl p-6 shadow-2xl border border-slate-200/80 space-y-5 journal-modal-enter">
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteUserTarget(null)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors disabled:opacity-50"
                aria-label="Close delete dialog"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900">
                    Delete {deleteUserTarget.display_name}?
                  </h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {deleteUserTarget.email || deleteUserTarget.id}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                This permanently removes the user&apos;s profile from Firestore. Choose whether to also delete all of their blogs, comments, and reports.
              </p>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteAllBlogsData}
                  onChange={(e) => setDeleteAllBlogsData(e.target.checked)}
                  disabled={deletingUser}
                  className="mt-0.5 w-4 h-4 accent-rose-600 shrink-0"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-rose-900">
                    Also remove all blogs &amp; user data
                  </p>
                  <p className="text-[11px] text-rose-700 tabular-nums">
                    Deletes {targetPostsCount} {targetPostsCount === 1 ? 'article' : 'articles'}, {targetCommentsCount} {targetCommentsCount === 1 ? 'comment' : 'comments'}, and filed reports.
                  </p>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deletingUser}
                  onClick={() => setDeleteUserTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingUser}
                  onClick={async () => {
                    setDeletingUser(true);
                    try {
                      const res = await adminService.deleteUserAndData(
                        deleteUserTarget.id,
                        deleteAllBlogsData,
                        deleteUserTarget.email
                      );
                      setToastMessage(
                        res.authDeleted
                          ? deleteAllBlogsData
                            ? `Deleted ${deleteUserTarget.display_name}, all blogs & data, and Firebase Auth`
                            : `Deleted ${deleteUserTarget.display_name} profile and Firebase Auth`
                          : `Firestore data deleted, but Firebase Auth was not removed (${res.authError || 'configure FIREBASE_SERVICE_ACCOUNT_JSON in Vercel'})`
                      );
                      setDeleteUserTarget(null);
                      void loadAdminData();
                    } catch (err) {
                      setToastMessage(
                        err instanceof Error
                          ? err.message
                          : 'Failed to delete user (publish updated firestore.rules first)'
                      );
                    } finally {
                      setDeletingUser(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {deletingUser
                      ? 'Deleting...'
                      : deleteAllBlogsData
                        ? 'Delete User & All Data'
                        : 'Delete User Only'}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* User Details Modal */}
      {selectedUser && (() => {
        const userPosts = posts.filter((p) => p.author_id === selectedUser.id);
        const publishedCount = userPosts.filter((p) => p.published).length;
        const userComments = comments.filter((c) => c.user_id === selectedUser.id);
        const blockedCommentsCount = userComments.filter((c) => c.blocked).length;
        const reportsFiled = reports.filter((r) => r.reporter_id === selectedUser.id).length;
        const reportsAgainst = reports.filter(
          (r) =>
            (r.target_type === 'publisher' && r.target_id === selectedUser.id) ||
            userPosts.some((p) => p.id === r.post_id) ||
            userComments.some((c) => c.id === r.target_id)
        ).length;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/35 backdrop-blur-sm journal-backdrop-enter"
              onClick={() => setSelectedUser(null)}
            />
            <div className="relative w-full max-w-xl max-h-[88vh] overflow-y-auto bg-white/95 backdrop-blur-2xl rounded-2xl p-6 shadow-2xl border border-slate-200/80 space-y-5 journal-modal-enter">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                <AvatarImg
                  src={selectedUser.avatar_url}
                  fallbackSeed={selectedUser.id}
                  alt={selectedUser.display_name}
                  className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {selectedUser.display_name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                        selectedUser.role === 'admin'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selectedUser.role === 'admin' ? 'Admin' : 'Author'}
                    </span>
                    {selectedUser.blocked && (
                      <span className="px-2 py-0.5 text-[11px] font-medium bg-rose-100 text-rose-700 rounded-full">
                        Blocked
                      </span>
                    )}
                    {selectedUser.comment_blocked && (
                      <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-100 text-amber-800 rounded-full">
                        Comments Disabled
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{selectedUser.email || 'No email recorded'}</p>
                  <p className="text-[11px] text-slate-400 font-mono truncate">
                    UID: {selectedUser.id}
                  </p>
                </div>
              </div>

              {selectedUser.blocked && selectedUser.blocked_reason && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  <span className="font-semibold">Block reason:</span> {selectedUser.blocked_reason}
                </div>
              )}

              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Bio</p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedUser.bio || 'No bio provided.'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Articles</p>
                  <p className="text-lg font-semibold tabular-nums text-slate-900">
                    {userPosts.length}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      ({publishedCount} live)
                    </span>
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Comments</p>
                  <p className="text-lg font-semibold tabular-nums text-slate-900">
                    {userComments.length}{' '}
                    {blockedCommentsCount > 0 && (
                      <span className="text-[11px] font-normal text-rose-600">
                        ({blockedCommentsCount} blocked)
                      </span>
                    )}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Reports</p>
                  <p className="text-lg font-semibold tabular-nums text-slate-900">
                    {reportsAgainst}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      against • {reportsFiled} filed
                    </span>
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex flex-wrap gap-4">
                <span>
                  Joined: {new Date(selectedUser.created_at).toLocaleDateString()}
                </span>
                {selectedUser.updated_at && (
                  <span>
                    Updated: {new Date(selectedUser.updated_at).toLocaleDateString()}
                  </span>
                )}
              </div>

              {userPosts.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <p className="text-xs font-medium text-slate-500">
                    Recent Articles ({userPosts.length})
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {userPosts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 text-xs p-2 rounded-xl bg-slate-50"
                      >
                        <Link
                          to={`/post/${p.id}`}
                          onClick={() => setSelectedUser(null)}
                          className="font-medium text-slate-800 hover:underline truncate"
                        >
                          {p.title}
                        </Link>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-full shrink-0 ${
                            p.published
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {p.published ? 'Published' : p.moderation_status || 'Draft'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Mobile Bottom Scrollable Admin Navigation */}
      {typeof document !== 'undefined' &&
        createPortal(
          <nav
            aria-label="Admin section navigation"
            className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-2xl border-t border-slate-200/80 shadow-[0_-4px_16px_rgba(15,23,42,0.05)] pb-[env(safe-area-inset-bottom)]"
          >
            <div
              ref={mobileNavRef}
              className="flex items-center gap-2 px-3 py-3 overflow-x-auto scrollbar-none scroll-smooth touch-pan-x"
            >
              {adminTabs.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-admin-tab={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-11 px-4 rounded-xl text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] flex items-center gap-2 shrink-0 tabular-nums cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`text-[11px] ${
                          isSelected ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        ({tab.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>,
          document.body
        )}
    </div>
  );
};
