import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BlogPost, ReportTargetType } from '../types';
import { postService } from '../services/postService';
import { adminService } from '../services/adminService';
import { getReapplyCooldown, getSafeLinkedInUrl } from '../lib/moderation';
import { useAuth } from '../context/AuthContext';
import { CommentSection } from '../components/comments/CommentSection';
import { LexicalContentRenderer, stripMarkdownToPlainText } from '../components/blog/LexicalEditor';
import { Toast } from '../components/common/Toast';
import { Modal } from '../components/common/Modal';
import { ReportModal } from '../components/common/ReportModal';
import { AvatarImg } from '../components/common/AvatarImg';
import {
  ArrowLeft,
  Clock,
  Share2,
  Edit,
  Trash2,
  Calendar,
  Flag,
  Check,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Briefcase,
  ArrowUpRight,
  Link2,
  Lock
} from 'lucide-react';

export const PostDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    label: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [moderating, setModerating] = useState<boolean>(false);
  const [rejectFormOpen, setRejectFormOpen] = useState<boolean>(false);
  const [rejectReason, setRejectReason] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    const fetchPost = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const data = await postService.getPostBySlug(slug);
        if (isMounted) {
          if (!data) {
            setError('Article not found.');
          } else {
            setPost(data);
          }
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || 'Failed to load post');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPost();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!post) return;
    const prevTitle = document.title;
    document.title = `${post.title} — Journal`;

    const setMeta = (attr: 'property' | 'name', key: string, content: string) => {
      let tag = document.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    const previewImage =
      post.cover_image && !post.cover_image.startsWith('data:')
        ? post.cover_image
        : `${window.location.origin}/og-cover.png`;

    setMeta('property', 'og:type', 'article');
    setMeta('property', 'og:title', `${post.title} — Journal`);
    const plainExcerpt = stripMarkdownToPlainText(post.excerpt || '');
    setMeta('property', 'og:description', plainExcerpt);
    setMeta('property', 'og:image', previewImage);
    setMeta('property', 'og:url', window.location.href);
    setMeta('name', 'twitter:title', `${post.title} — Journal`);
    setMeta('name', 'twitter:description', plainExcerpt);
    setMeta('name', 'twitter:image', previewImage);

    return () => {
      document.title = prevTitle;
    };
  }, [post]);

  useEffect(() => {
    if (!loading && post && window.location.hash === '#comments') {
      const el = document.getElementById('comments');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [loading, post]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setToastMessage('Article URL copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeletePost = async () => {
    if (!post) return;
    try {
      await postService.deletePost(post.id);
      setToastMessage('Article deleted');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to delete post');
    }
  };

  const handleApprovePreview = async () => {
    if (!post) return;
    setModerating(true);
    try {
      await adminService.approvePost(post.id);
      setPost({
        ...post,
        published: true,
        moderation_status: 'approved',
        rejection_reason: '',
        rejected_at: '',
      });
      setRejectFormOpen(false);
      setToastMessage('Article approved and published');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to approve article');
    } finally {
      setModerating(false);
    }
  };

  const handleRejectPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setToastMessage('Please enter a rejection reason for the author');
      return;
    }
    setModerating(true);
    try {
      await adminService.rejectPost(post.id, reason);
      setPost({
        ...post,
        published: false,
        moderation_status: 'rejected',
        rejection_reason: reason,
        rejected_at: new Date().toISOString(),
      });
      setRejectFormOpen(false);
      setRejectReason('');
      setToastMessage('Article rejected with reason');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to reject article');
    } finally {
      setModerating(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-16 space-y-6">
        <div className="w-24 h-4 bg-slate-100 rounded-full" />
        <div className="w-3/4 h-10 bg-slate-100 rounded-xl" />
        <div className="w-full h-64 sm:h-80 bg-slate-100 rounded-3xl" />
        <div className="space-y-3 pt-6">
          <div className="w-full h-4 bg-slate-100 rounded-full" />
          <div className="w-full h-4 bg-slate-100 rounded-full" />
          <div className="w-2/3 h-4 bg-slate-100 rounded-full" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-20 text-center">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Article Not Found</h2>
        <p className="text-xs text-slate-500 mb-6">
          The essay you are looking for may have been moved or removed.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Articles</span>
        </Link>
      </div>
    );
  }

  const isAuthor = user?.id === post.author_id;
  const isPendingVerification = post.moderation_status === 'pending' && !post.published;
  const isRestrictedVisibility = post.visibility === 'private' || post.visibility === 'unlisted';
  const canManage = isAuthor || (isAdmin && (!isRestrictedVisibility || isPendingVerification));

  if (
    (post.visibility === 'private' && !isAuthor && !(isAdmin && isPendingVerification)) ||
    (post.visibility === 'unlisted' && !post.published && !isAuthor && !(isAdmin && isPendingVerification))
  ) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-20 text-center">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Article Not Found</h2>
        <p className="text-xs text-slate-500 mb-6">
          This article is private or has been removed.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Articles</span>
        </Link>
      </div>
    );
  }

  const cooldown = getReapplyCooldown(post.rejected_at);
  const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 overflow-x-hidden">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <Modal
        isOpen={deleteModalOpen}
        title="Delete Article?"
        description="Are you sure you want to delete this article? This action cannot be reversed."
        confirmLabel="Delete Article"
        isDangerous={true}
        onConfirm={handleDeletePost}
        onClose={() => setDeleteModalOpen(false)}
      />

      {reportTarget && (
        <ReportModal
          isOpen={true}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
          postId={post.id}
          postSlug={post.slug}
          onSuccess={(msg) => setToastMessage(msg)}
          onClose={() => setReportTarget(null)}
        />
      )}

      {/* Back Link */}
      <div className="mb-5 sm:mb-8 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back to Explore</span>
        </Link>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && !isAuthor && (
              <span className="px-2.5 py-1 text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded-md">
                Admin access
              </span>
            )}
            <Link
              to={`/edit-post/${post.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 rounded-lg hover:bg-slate-50 transition-colors duration-150"
            >
              <Edit className="w-4 h-4" strokeWidth={1.5} />
              <span>Edit</span>
            </Link>
            <button
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200/70 rounded-lg hover:bg-rose-100 transition-colors duration-150"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Admin Preview Moderation Bar (hidden once approved/published or rejected) */}
      {isAdmin && !post.published && post.moderation_status !== 'rejected' && !post.deleted_by_author && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-200 bg-amber-50/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-100 text-amber-800">
                  {post.moderation_status === 'pending' ? 'Pending Approval' : 'Draft Preview'}
                </span>
                <span className="text-xs font-semibold text-slate-900">Admin Preview</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Review this article and approve to publish live or reject with a reason.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={moderating}
                onClick={() => void handleApprovePreview()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Accept & Publish</span>
              </button>
              <button
                type="button"
                disabled={moderating}
                onClick={() => setRejectFormOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-full transition disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            </div>
          </div>

          {rejectFormOpen && (
            <form onSubmit={handleRejectPreview} className="pt-3 border-t border-amber-200/80 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-800">
                Rejection Reason (visible to the writer)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={2}
                required
                placeholder="Explain what needs to be fixed before reapplying..."
                className="w-full text-xs sm:text-sm p-3 bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectFormOpen(false);
                    setRejectReason('');
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-amber-100/60 rounded-full transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={moderating}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-full transition disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{moderating ? 'Rejecting...' : 'Confirm Reject'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Author / Admin Rejection Reason Notice */}
      {post.moderation_status === 'rejected' && (isAuthor || isAdmin) && (
        <div className="mb-6 p-4 rounded-2xl border border-rose-200 bg-rose-50/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold">Article Rejected</span>
              </div>
              <p className="text-sm text-rose-900">
                <span className="font-semibold">Reason:</span>{' '}
                {post.rejection_reason || 'Does not meet editorial guidelines.'}
              </p>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={moderating}
                  onClick={() => void handleApprovePreview()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept &amp; Publish</span>
                </button>
                <button
                  type="button"
                  disabled={moderating}
                  onClick={() => {
                    setRejectReason(post.rejection_reason || '');
                    setRejectFormOpen((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-100/70 border border-rose-200 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Update Reason</span>
                </button>
              </div>
            )}
          </div>

          {isAdmin && rejectFormOpen && (
            <form onSubmit={handleRejectPreview} className="pt-3 border-t border-rose-200/80 space-y-2.5">
              <label className="block text-xs font-semibold text-rose-900">
                Update Rejection Reason (visible to the writer)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={2}
                required
                placeholder="Update the rejection reason..."
                className="w-full text-xs sm:text-sm p-3 bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectFormOpen(false);
                    setRejectReason('');
                  }}
                  className="px-3.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/70 rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={moderating}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{moderating ? 'Updating...' : 'Save Reason'}</span>
                </button>
              </div>
            </form>
          )}
          {isAuthor && !isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-rose-700">
              {cooldown.isLocked ? (
                <span>
                  You can reapply to publish in <strong>{cooldown.remainingLabel}</strong>
                  {cooldown.unlockAt
                    ? ` (after ${cooldown.unlockAt.toLocaleString()})`
                    : ''}
                  . You can still edit your draft in the meantime.
                </span>
              ) : (
                <span>24-hour cooldown complete. You can update and reapply to publish now.</span>
              )}
              <Link
                to={`/edit-post/${post.id}`}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-full transition"
              >
                <Edit className="w-3 h-3" />
                <span>{cooldown.isLocked ? 'Edit Draft' : 'Edit & Reapply'}</span>
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Category & Metadata */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 mb-4">
        <span className="px-2.5 py-1 bg-slate-900 text-white font-medium rounded-md text-[11px]">
          {post.category}
        </span>
        <span className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
          <span>{formattedDate}</span>
        </span>
        <span className="flex items-center gap-1.5 tabular-nums">
          <Clock className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
          <span>{post.read_time_minutes} min read</span>
        </span>
        {(post.visibility === 'unlisted' || post.visibility === 'private') && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
            {post.visibility === 'unlisted' ? (
              <Link2 className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            ) : (
              <Lock className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            )}
            <span>{post.visibility === 'unlisted' ? 'Unlisted' : 'Private'}</span>
          </span>
        )}
      </div>

      {/* Article Title */}
      <h1 className="text-2xl sm:text-5xl font-semibold tracking-tight text-slate-900 leading-[1.2] sm:leading-[1.15] mb-5 sm:mb-8">
        {post.title}
      </h1>

      {/* Author Card */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 sm:pb-8 mb-6 border-b border-slate-200/70">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={`/author/${post.author_id}`} className="shrink-0">
            <AvatarImg
              src={post.author?.avatar_url}
              fallbackSeed={post.author_id}
              alt={post.author?.display_name || 'Author'}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border border-slate-200 shadow-2xs"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/author/${post.author_id}`}
                className="text-sm font-medium text-slate-900 hover:text-slate-700 transition-colors duration-150 truncate"
              >
                {post.author?.display_name || 'Journal Author'}
              </Link>
              {(() => {
                const safeLinkedin = getSafeLinkedInUrl(post.author?.linkedin_url);
                if (!safeLinkedin) return null;
                return (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-md transition-colors duration-150"
                  >
                    <Briefcase className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>LinkedIn</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                );
              })()}
            </div>
            <p className="text-xs text-slate-500 line-clamp-1">
              {post.author?.bio || 'Technical Writer & Contributor'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && !isAuthor && (
            <button
              onClick={() =>
                setReportTarget({
                  type: 'publisher',
                  id: post.author_id,
                  label: post.author?.display_name || 'Journal Author',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-lg hover:text-rose-600 hover:border-rose-200 transition-[color,border-color,transform] duration-150 active:scale-[0.98]"
              data-tooltip="Report Publisher"
              aria-label="Report Publisher"
            >
              <Flag className="w-4 h-4" strokeWidth={1.5} />
              <span className="sm:hidden">Publisher</span>
              <span className="hidden sm:inline">Report Publisher</span>
            </button>
          )}
          {user && !isAuthor && (
            <button
              onClick={() =>
                setReportTarget({
                  type: 'post',
                  id: post.id,
                  label: post.title,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-lg hover:text-rose-600 hover:border-rose-200 transition-[color,border-color,transform] duration-150 active:scale-[0.98]"
              data-tooltip="Report Article"
              aria-label="Report Article"
            >
              <Flag className="w-4 h-4" strokeWidth={1.5} />
              <span className="sm:hidden">Article</span>
              <span className="hidden sm:inline">Report Article</span>
            </button>
          )}
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 rounded-lg hover:bg-slate-50 transition-[background-color,transform] duration-150 active:scale-[0.98] ml-auto sm:ml-0"
            data-tooltip="Share Article Link"
            aria-label="Share Article Link"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" strokeWidth={1.5} /> : <Share2 className="w-4 h-4" strokeWidth={1.5} />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Short Excerpt */}
      {post.excerpt && (
        <div className="mb-6 sm:mb-8">
          <LexicalContentRenderer
            content={post.excerpt}
            editorStateJson={post.excerpt_editor_state}
            className="text-base sm:text-lg leading-relaxed text-slate-600"
          />
        </div>
      )}

      {/* Hero Cover Image */}
      {post.cover_image && (
        <div className="mb-6 sm:mb-10 rounded-xl sm:rounded-2xl overflow-hidden border border-slate-900/10 bg-slate-100 max-h-[240px] sm:max-h-[420px]">
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Article Content */}
      <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed font-normal space-y-6 text-base sm:text-lg break-words">
        <LexicalContentRenderer
          content={post.content}
          editorStateJson={post.editor_state}
          codeBlockStyle={post.code_block_style}
          codeBlockColors={post.code_block_colors}
        />
      </div>

      {/* Interactive Comment Section */}
      <CommentSection postId={post.id} postAuthorId={post.author_id} />
    </article>
  );
};
