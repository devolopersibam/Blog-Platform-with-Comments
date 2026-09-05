import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { postService } from '../services/postService';
import { BlogPost, DashboardStats } from '../types';
import { Toast } from '../components/common/Toast';
import { Modal } from '../components/common/Modal';
import {
  FileText,
  CheckCircle,
  Clock,
  MessageSquare,
  Eye,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, profile, appMode } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const allPosts = await postService.getPosts(appMode);
      const myPosts = allPosts.filter(p => p.author_id === user.id);
      setPosts(myPosts);

      const dashboardStats = await postService.getDashboardStats(user.id, appMode);
      setStats(dashboardStats);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [user, appMode]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await postService.deletePost(deleteTargetId, appMode);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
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
          <img
            src={
              profile?.avatar_url ||
              `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`
            }
            alt={profile?.display_name || 'User'}
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {profile?.display_name || 'Creator'}
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>{user?.email}</span>
              <span>•</span>
              <span className="capitalize font-medium text-slate-700">Mode: {appMode}</span>
            </p>
          </div>
        </div>

        <Link
          to="/create-post"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm hover:shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Write New Article</span>
        </Link>
      </div>

      {/* Stats Widgets Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="apple-card p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Articles</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900">
            {stats?.totalPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Published</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900">
            {stats?.publishedPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Drafts</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900">
            {stats?.draftPosts ?? 0}
          </p>
        </div>

        <div className="apple-card p-6">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Comments</span>
            <MessageSquare className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900">
            {stats?.totalComments ?? 0}
          </p>
        </div>
      </div>

      {/* Posts Table / List */}
      <div className="apple-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">My Articles</h3>
            <p className="text-xs text-slate-500">Manage and edit your stories</p>
          </div>

          {/* Filter Status Buttons */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full text-xs font-medium">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'all' ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({posts.length})
            </button>
            <button
              onClick={() => setFilter('published')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'published' ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Published ({posts.filter(p => p.published).length})
            </button>
            <button
              onClick={() => setFilter('draft')}
              className={`px-3 py-1 rounded-full transition ${
                filter === 'draft' ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Drafts ({posts.filter(p => !p.published).length})
            </button>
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
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            post.published
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {post.published ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-[11px] text-slate-400">{post.category}</span>
                        <span className="text-[11px] text-slate-400">•</span>
                        <span className="text-[11px] text-slate-400">{formattedDate}</span>
                      </div>

                      <Link
                        to={`/post/${post.slug}`}
                        className="text-sm font-bold text-slate-900 hover:text-slate-600 transition line-clamp-1"
                      >
                        {post.title}
                      </Link>
                    </div>
                  </div>

                  {/* Quick Action Controls */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Link
                      to={`/post/${post.slug}`}
                      className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
                      title="View Article"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <Link
                      to={`/edit-post/${post.id}`}
                      className="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition"
                      title="Edit Article"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => setDeleteTargetId(post.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-full hover:bg-rose-50 transition"
                      title="Delete Article"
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
