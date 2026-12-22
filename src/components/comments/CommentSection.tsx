import React, { useState, useEffect, useCallback } from 'react';
import { Comment } from '../../types';
import { commentService } from '../../services/commentService';
import { verifyRecaptchaAction } from '../../lib/recaptcha';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { Toast } from '../common/Toast';
import { ReportModal } from '../common/ReportModal';
import { AvatarImg } from '../common/AvatarImg';
import { MessageSquare, Trash2, Send, Lock, ShieldAlert, Flag, Pin, PinOff } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CommentSectionProps {
  postId: string;
  postAuthorId?: string;
}

export const CommentSection: React.FC<CommentSectionProps> = ({ postId, postAuthorId }) => {
  const { user, profile, isAdmin } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [newComment, setNewComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [allowComments, setAllowComments] = useState<boolean>(true);

  // Delete & report modal state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [reportCommentTarget, setReportCommentTarget] = useState<Comment | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const [data, settings] = await Promise.all([
        commentService.getCommentsByPostId(postId),
        adminService.getPlatformSettings(),
      ]);
      setComments(data);
      setAllowComments(settings.allow_comments);
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      await verifyRecaptchaAction('comment');
      const added = await commentService.addComment(
        postId,
        user.id,
        newComment,
        profile
      );
      setComments(prev => [...prev, added]);
      setNewComment('');
      setToastMessage('Comment posted successfully');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await commentService.deleteComment(deleteTargetId);
      setComments(prev => prev.filter(c => c.id !== deleteTargetId));
      setToastMessage('Comment deleted');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to delete comment');
    } finally {
      setDeleteTargetId(null);
    }
  };

  const handleToggleBlockComment = async (comment: Comment) => {
    try {
      if (comment.blocked) {
        await adminService.unblockComment(comment.id);
        setComments(prev => prev.map(c => (c.id === comment.id ? { ...c, blocked: false, blocked_reason: '' } : c)));
        setToastMessage('Comment unblocked');
      } else {
        const reason = 'Blocked due to privacy policy breach';
        await adminService.blockComment(comment.id, reason);
        setComments(prev => prev.map(c => (c.id === comment.id ? { ...c, blocked: true, blocked_reason: reason } : c)));
        setToastMessage('Comment blocked for privacy policy breach');
      }
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to update comment');
    }
  };

  const handleTogglePinComment = async (comment: Comment) => {
    const nextPinned = !comment.pinned;
    try {
      await commentService.setCommentPinned(postId, comment.id, nextPinned);
      setComments((prev) => {
        const updated = prev.map((c) => {
          if (c.id === comment.id) {
            return { ...c, pinned: nextPinned, pinned_at: nextPinned ? new Date().toISOString() : '' };
          }
          if (nextPinned && c.pinned) {
            return { ...c, pinned: false, pinned_at: '' };
          }
          return c;
        });
        updated.sort((a, b) => {
          if (Boolean(a.pinned) !== Boolean(b.pinned)) {
            return a.pinned ? -1 : 1;
          }
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        });
        return updated;
      });
      setToastMessage(nextPinned ? 'Comment pinned to top' : 'Comment unpinned');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to update pin status');
    }
  };

  return (
    <section id="comments" className="mt-10 pt-8 sm:mt-16 sm:pt-12 border-t border-slate-200/80 scroll-mt-20">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <Modal
        isOpen={!!deleteTargetId}
        title="Delete Comment?"
        description="Are you sure you want to remove this comment? This action cannot be undone."
        confirmLabel="Delete"
        isDangerous={true}
        onConfirm={handleDelete}
        onClose={() => setDeleteTargetId(null)}
      />

      {reportCommentTarget && (
        <ReportModal
          isOpen={true}
          targetType="comment"
          targetId={reportCommentTarget.id}
          targetLabel={reportCommentTarget.content.slice(0, 80)}
          postId={postId}
          onSuccess={(msg) => setToastMessage(msg)}
          onClose={() => setReportCommentTarget(null)}
        />
      )}

      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-slate-700" strokeWidth={1.5} />
          <span className="tabular-nums">Discussion ({comments.length})</span>
        </h3>
      </div>

      {/* Add Comment Form or Login Banner */}
      {!allowComments ? (
        <div className="mb-10 p-5 apple-card bg-slate-50/80 text-center text-xs text-slate-500">
          Comments are currently paused by the administrator.
        </div>
      ) : user && (profile?.blocked || profile?.comment_blocked) ? (
        <div className="mb-10 p-5 apple-card bg-rose-50/80 border border-rose-200/80 text-center text-xs text-rose-700">
          Your account is restricted from posting comments ({profile.blocked_reason || 'Policy restriction'}).
        </div>
      ) : user ? (
        <form onSubmit={handleSubmit} className="mb-10 apple-card p-4 sm:p-6 bg-white/80">
          <div className="flex items-start gap-3 mb-3">
            <AvatarImg
              src={profile?.avatar_url}
              fallbackSeed={user.id}
              alt={profile?.display_name || 'User'}
              className="w-8 h-8 rounded-full object-cover border border-slate-200"
            />
            <div className="flex-1">
              <span className="text-xs font-semibold text-slate-900">
                {profile?.display_name || 'You'}
              </span>
              <textarea
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Share your thoughts on this article..."
                rows={3}
                maxLength={500}
                className="w-full mt-2 p-3 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-slate-400 font-medium tabular-nums">
              {500 - newComment.length} characters left
            </span>

            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-black rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" strokeWidth={1.5} />
              <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-10 p-6 apple-card bg-slate-50/80 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2">
            <Lock className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-semibold text-slate-900 mb-1">
            Join the conversation
          </h4>
          <p className="text-xs text-slate-500 mb-4">
            Sign in to post comments and interact with the author.
          </p>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full shadow-2xs hover:bg-slate-50 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-full shadow-sm hover:bg-black transition"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(n => (
            <div key={n} className="p-4 rounded-2xl bg-white border border-slate-100 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="w-24 h-4 bg-slate-200 rounded-full" />
                <div className="w-full h-12 bg-slate-200 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-500">
          No comments yet. Be the first to share a thought
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {comments.map(comment => {
            const isOwner = user?.id === comment.user_id;
            const canDelete = isOwner || isAdmin;
            const canPin = Boolean(user && !comment.blocked && (user.id === postAuthorId || isAdmin));
            const formattedTime = new Date(comment.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={comment.id}
                className={`p-4 sm:p-5 rounded-xl border flex flex-col gap-3 group transition-colors duration-150 ${
                  comment.pinned
                    ? 'bg-slate-50/90 border-slate-300/90'
                    : 'bg-white border-slate-200/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarImg
                      src={comment.user?.avatar_url}
                      fallbackSeed={comment.user_id}
                      alt={comment.user?.display_name || 'User'}
                      className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs font-medium text-slate-900 truncate">
                          {comment.user?.display_name || 'Community Member'}
                        </span>
                        {comment.pinned && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-slate-900 text-white">
                            <Pin className="w-3 h-3" strokeWidth={1.5} />
                            <span>Pinned</span>
                          </span>
                        )}
                      </div>
                      <span className="block text-[11px] text-slate-400 tabular-nums mt-0.5">
                        {formattedTime}
                      </span>
                    </div>
                  </div>

                  {(canPin || canDelete || isAdmin || (user && !isOwner)) && (
                    <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                      {canPin && (
                        <button
                          type="button"
                          onClick={() => void handleTogglePinComment(comment)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg transition-colors duration-150 ${
                            comment.pinned
                              ? 'bg-slate-900 text-white hover:bg-black'
                              : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
                          }`}
                          data-tooltip={comment.pinned ? 'Unpin comment' : 'Pin comment to top'}
                          aria-label={comment.pinned ? 'Unpin comment' : 'Pin comment to top'}
                        >
                          {comment.pinned ? <PinOff className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />}
                          <span className="hidden sm:inline">{comment.pinned ? 'Unpin' : 'Pin'}</span>
                        </button>
                      )}
                      {user && !isOwner && (
                        <button
                          onClick={() => setReportCommentTarget(comment)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors duration-150"
                          data-tooltip="Report comment"
                          aria-label="Report comment"
                        >
                          <Flag className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => void handleToggleBlockComment(comment)}
                          className="px-2.5 py-1.5 text-[11px] font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors duration-150"
                          data-tooltip={comment.blocked ? 'Unblock comment' : 'Block for privacy policy breach'}
                        >
                          {comment.blocked ? 'Unblock' : 'Privacy Block'}
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => setDeleteTargetId(comment.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors duration-150"
                          data-tooltip={isOwner ? 'Delete your comment' : 'Delete comment (Admin)'}
                          aria-label={isOwner ? 'Delete your comment' : 'Delete comment (Admin)'}
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {comment.blocked ? (
                  <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200/70 text-xs text-rose-700">
                    <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>
                      {comment.blocked_reason || 'This comment was blocked due to a privacy policy breach.'}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm sm:text-xs text-slate-700 leading-relaxed font-normal break-words">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
