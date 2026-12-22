import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { postService } from '../services/postService';
import { loadEncryptedLocalDraft } from '../lib/offlineDraftCrypto';
import { BlogPost, DashboardStats, PostVisibility } from '../types';
import { getReapplyCooldown } from '../lib/moderation';
import { Toast } from '../components/common/Toast';
import { Modal } from '../components/common/Modal';
import { AvatarImg } from '../components/common/AvatarImg';
import { PwaInstallCard } from '../components/common/PwaInstallCard';
import {
  FileText,
  CheckCircle,
  Clock,
  MessageSquare,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  LifeBuoy,
  Globe,
  Link2,
  Lock,
  Copy
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, profile, isAdmin } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [localDraft, setLocalDraft] = useState<{ title?: string; content?: string; excerpt?: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLocalDraft(null);
      return;
    }
    void loadEncryptedLocalDraft<{ title?: string; content?: string; excerpt?: string }>(
      `journal_local_draft_${user.id}`,
      user.id
    ).then((parsed) => {
      if (!active) return;
      if (!parsed || (!parsed.title?.trim() && !parsed.content?.trim() && !parsed.excerpt?.trim())) {
        setLocalDraft(null);
      } else {
        setLocalDraft(parsed);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const loadedPosts =
        isAdmin && scope === 'all'
          ? await postService.getAllPostsForAdmin()
          : await postService.getPosts({ authorId: user.id, status: 'all' });
      setPosts(loadedPosts);

      const publishedPosts = loadedPosts.filter(p => p.published).length;
      const draftPosts = loadedPosts.filter(p => !p.published).length;
      const totalComments = loadedPosts.reduce((acc, p) => acc + (p.comments_count || 0), 0);
      setStats({
        totalPosts: loadedPosts.length,
        publishedPosts,
        draftPosts,
        totalComments,
        estimatedViews: loadedPosts.length * 142 + 28,
      });
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, scope]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await postService.deletePost(deleteTargetId);
      setToastMessage('Post deleted successfully');
      fetchDashboardData();
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to delete post');
    } finally {
      setDeleteTargetId(null);
    }
  };

  const filteredPosts = posts.filter(p => {
    if (filter === 'published') return p.published;
    if (filter === 'draft') return !p.published;
    return true;
  });

  const handleVisibilityChange = async (postId: string, nextVisibility: PostVisibility) => {
    try {
      await postService.updatePostVisibility(postId, nextVisibility);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, visibility: nextVisibility } : p))
      );
      setToastMessage(
        nextVisibility === 'public'
          ? 'Article set to Public'
          : nextVisibility === 'unlisted'
            ? 'Article set to Unlisted (link only)'
            : 'Article set to Private'
      );
    } catch (err: any) {
      setToastMessage(err?.message || 'Could not update visibility');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <Modal
        isOpen={!!deleteTargetId}
        title="Delete Article?"
        description="Are you sure you want to permanently remove this article from your dashboard?"
        confirmLabel="Delete"
        isDangerous={true}
        onConfirm={handleDelete}
        onClose={() => setDeleteTargetId(null)}
      />

      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/60">
        <div className="flex items-center gap-4">
          <AvatarImg
            src={profile?.avatar_url}
            fallbackSeed={user?.id || 'author'}
            alt={profile?.display_name || 'User'}
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Author Studio
            </h1>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
              <span>{profile?.display_name || 'Creator'}</span>
              <span className="hidden sm:inline">•</span>
              <span className="truncate max-w-[200px] sm:max-w-none">{user?.email}</span>
              <span
                className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${
                  isAdmin
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                    : 'bg-slate-100 text-slate-600 border-slate-200/80'
                }`}
              >
                {isAdmin ? 'Admin' : 'Author'}
              </span>
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto flex items-center gap-2.5">
          <Link
            to="/help"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 hover:bg-slate-50 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
          >
            <LifeBuoy className="w-4 h-4 text-slate-600" />
            <span>Help</span>
          </Link>
          <Link
            to="/create-post"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,box-shadow,transform] duration-150 shadow-sm active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Write New Article</span>
          </Link>
        </div>
      </div>

      {/* PWA Install Option (hidden in PWA standalone mode or after install) */}
      <PwaInstallCard
        variant="banner"
        onInstalled={() => setToastMessage('Journal App installed successfully')}
      />

      {/* Unsynced Local Draft Banner */}
      {localDraft && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-900">
                Unsynced local draft: {localDraft.title?.trim() || 'Untitled Draft'}
              </p>
              <p className="text-[11px] text-amber-700">
                Saved on this device. Open it to sync to your cloud drafts or publish.
              </p>
            </div>
          </div>
          <Link
            to="/create-post"
            className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-full transition shrink-0"
          >
            Resume Draft
          </Link>
        </div>
      )}

      {/* Stats Widgets Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="apple-card p-4 sm:p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Total Articles</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {stats?.totalPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-4 sm:p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Published</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {stats?.publishedPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-4 sm:p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Drafts</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {stats?.draftPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-4 sm:p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Comments</span>
            <MessageSquare className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900">
            {stats?.totalComments ?? 0}
          </p>
        </div>
      </div>

      {/* Posts Table / List */}
      <div className="apple-card p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {isAdmin && scope === 'all' ? 'All Platform Articles' : 'My Articles'}
            </h3>
            <p className="text-xs text-slate-500">
              {isAdmin && scope === 'all'
                ? 'Admin moderation view across all authors'
                : 'Manage and edit your stories'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <div className="flex items-center gap-1 bg-indigo-50/80 p-1 rounded-full text-xs font-medium border border-indigo-200/60">
                <button
                  onClick={() => setScope('mine')}
                  className={`px-3 py-1 rounded-full transition ${
                    scope === 'mine' ? 'bg-white text-indigo-900 font-semibold shadow-2xs' : 'text-indigo-700 hover:text-indigo-900'
                  }`}
                >
                  My Articles
                </button>
                <button
                  onClick={() => setScope('all')}
                  className={`px-3 py-1 rounded-full transition ${
                    scope === 'all' ? 'bg-white text-indigo-900 font-semibold shadow-2xs' : 'text-indigo-700 hover:text-indigo-900'
                  }`}
                >
                  All Articles (Admin)
                </button>
              </div>
            )}

            {/* Filter Status Buttons */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full text-xs font-medium">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'all' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({posts.length})
            </button>
            <button
              onClick={() => setFilter('published')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'published' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Published ({posts.filter(p => p.published).length})
            </button>
            <button
              onClick={() => setFilter('draft')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'draft' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Drafts ({posts.filter(p => !p.published).length})
            </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading articles...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <h4 className="text-sm font-semibold text-slate-700">No articles found</h4>
            <p className="text-xs text-slate-400 mt-1 mb-4">You haven't written any articles matching this status yet.</p>
            <Link
              to="/create-post"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-full"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Write Article</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPosts.map(post => {
              const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              const handleVisibilityChange = async (postId: string, nextVisibility: PostVisibility) => {
    try {
      await postService.updatePostVisibility(postId, nextVisibility);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, visibility: nextVisibility } : p))
      );
      setToastMessage(
        nextVisibility === 'public'
          ? 'Article set to Public'
          : nextVisibility === 'unlisted'
            ? 'Article set to Unlisted (link only)'
            : 'Article set to Private'
      );
    } catch (err: any) {
      setToastMessage(err?.message || 'Could not update visibility');
    }
  };

  return (
                <div
                  key={post.id}
                  className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <img src={post.cover_image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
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
                        <span className="text-[11px] text-slate-400">{post.category}</span>
                        <span className="text-[11px] text-slate-400">•</span>
                        <span className="text-[11px] text-slate-400">{formattedDate}</span>
                        {(post.visibility === 'unlisted' || post.visibility === 'private') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/80">
                            {post.visibility === 'unlisted' ? (
                              <Link2 className="w-3 h-3 text-slate-500" />
                            ) : (
                              <Lock className="w-3 h-3 text-slate-500" />
                            )}
                            <span>{post.visibility === 'unlisted' ? 'Unlisted' : 'Private'}</span>
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/post/${post.published ? post.slug : post.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-slate-600 transition line-clamp-1"
                      >
                        {post.title}
                      </Link>
                      {post.moderation_status === 'rejected' && (
                        <div className="mt-1.5 text-xs text-rose-700 bg-rose-50/80 border border-rose-200/80 rounded-xl px-3 py-1.5 space-y-0.5">
                          <p className="line-clamp-2">
                            <span className="font-semibold">Rejection reason:</span>{' '}
                            {post.rejection_reason || 'Does not meet editorial guidelines.'}
                          </p>
                          {(() => {
                            const cooldown = getReapplyCooldown(post.rejected_at);
                            const handleVisibilityChange = async (postId: string, nextVisibility: PostVisibility) => {
    try {
      await postService.updatePostVisibility(postId, nextVisibility);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, visibility: nextVisibility } : p))
      );
      setToastMessage(
        nextVisibility === 'public'
          ? 'Article set to Public'
          : nextVisibility === 'unlisted'
            ? 'Article set to Unlisted (link only)'
            : 'Article set to Private'
      );
    } catch (err: any) {
      setToastMessage(err?.message || 'Could not update visibility');
    }
  };

  return (
                              <p className="text-[11px] text-rose-600">
                                {cooldown.isLocked
                                  ? `Reapply available in ${cooldown.remainingLabel}`
                                  : '24h cooldown complete — ready to edit & reapply'}
                              </p>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Action Controls */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
                      {(post.visibility || 'public') === 'public' ? (
                        <Globe className="w-3 h-3 text-slate-500 shrink-0" />
                      ) : post.visibility === 'unlisted' ? (
                        <Link2 className="w-3 h-3 text-slate-500 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                      )}
                      <select
                        value={post.visibility || 'public'}
                        onChange={(e) => void handleVisibilityChange(post.id, e.target.value as PostVisibility)}
                        aria-label="Article visibility"
                        className="bg-transparent text-[11px] font-medium text-slate-700 focus:outline-none cursor-pointer"
                      >
                        <option value="public">Public</option>
                        <option value="unlisted">Unlisted</option>
                        <option value="private">Private</option>
                      </select>
                    </div>
                    {post.visibility === 'unlisted' && (
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/post/${post.published ? post.slug : post.id}`;
                          void navigator.clipboard
                            .writeText(url)
                            .then(() => setToastMessage('Unlisted link copied to clipboard'))
                            .catch(() => setToastMessage('Could not copy link'));
                        }}
                        className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                        data-tooltip="Copy Unlisted Link"
                        aria-label="Copy Unlisted Link"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    <Link
                      to={`/post/${post.published ? post.slug : post.id}`}
                      className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
                      data-tooltip="View Article"
                      aria-label="View Article"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <Link
                      to={`/edit-post/${post.id}`}
                      className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
                      data-tooltip="Edit Article"
                      aria-label="Edit Article"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => setDeleteTargetId(post.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-full hover:bg-rose-50 transition"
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
        )}
      </div>
    </div>
  );
};
