import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BlogPost, ReportTargetType } from '../types';
import { postService } from '../services/postService';
import { useAuth } from '../context/AuthContext';
import { CommentSection } from '../components/comments/CommentSection';
import { Toast } from '../components/common/Toast';
import { Modal } from '../components/common/Modal';
import { ReportModal } from '../components/common/ReportModal';
import {
  ArrowLeft,
  Clock,
  Share2,
  Edit,
  Trash2,
  Calendar,
  Flag,
  Check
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

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-6 animate-pulse">
        <div className="w-24 h-4 bg-slate-200 rounded-full" />
        <div className="w-3/4 h-10 bg-slate-200 rounded-xl" />
        <div className="w-full h-80 bg-slate-200 rounded-3xl" />
        <div className="space-y-3 pt-6">
          <div className="w-full h-4 bg-slate-200 rounded-full" />
          <div className="w-full h-4 bg-slate-200 rounded-full" />
          <div className="w-2/3 h-4 bg-slate-200 rounded-full" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Article Not Found</h2>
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
  const canManage = isAuthor || isAdmin;
  const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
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
      <div className="mb-8 flex items-center justify-between">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            {isAdmin && !isAuthor && (
              <span className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded-full">
                Admin Access
              </span>
            )}
            <Link
              to={`/edit-post/${post.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 rounded-full hover:bg-slate-50 transition"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>
            <button
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-full hover:bg-rose-100 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Category & Metadata */}
      <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
        <span className="px-3 py-1 bg-slate-900 text-white font-semibold rounded-full text-[11px]">
          {post.category}
        </span>
        <span>•</span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {formattedDate}
        </span>
        <span>•</span>
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {post.read_time_minutes} min read
        </span>
      </div>

      {/* Article Title */}
      <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15] mb-8">
        {post.title}
      </h1>

      {/* Author Card */}
      <div className="flex items-center justify-between pb-8 mb-8 border-b border-slate-200/60">
        <Link to={`/author/${post.author_id}`} className="flex items-center gap-3 group">
          <img
            src={
              post.author?.avatar_url ||
              `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author_id}`
            }
            alt={post.author?.display_name || 'Author'}
            className="w-11 h-11 rounded-full object-cover border border-slate-200 shadow-2xs"
          />
          <div>
            <h4 className="text-sm font-bold text-slate-900 group-hover:underline">
              {post.author?.display_name || 'Journal Author'}
            </h4>
            <p className="text-xs text-slate-500 line-clamp-1 max-w-sm">
              {post.author?.bio || 'Technical Writer & Contributor'}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {user && !isAuthor && (
            <button
              onClick={() =>
                setReportTarget({
                  type: 'publisher',
                  id: post.author_id,
                  label: post.author?.display_name || 'Journal Author',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-full hover:text-rose-600 hover:border-rose-200 transition shadow-2xs"
              title="Report Publisher"
            >
              <Flag className="w-3.5 h-3.5" />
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-full hover:text-rose-600 hover:border-rose-200 transition shadow-2xs"
              title="Report Article"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report Article</span>
            </button>
          )}
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 rounded-full hover:bg-slate-50 transition shadow-2xs"
            title="Share Article Link"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Hero Cover Image */}
      {post.cover_image && (
        <div className="mb-10 rounded-3xl overflow-hidden shadow-sm bg-slate-100 max-h-[420px]">
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Article Content */}
      <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed font-normal space-y-6 text-base sm:text-lg">
        {post.content.split('\n\n').map((paragraph, idx) => {
          if (paragraph.startsWith('# ')) {
            return (
              <h2 key={idx} className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 pt-4">
                {paragraph.replace('# ', '')}
              </h2>
            );
          }
          if (paragraph.startsWith('## ')) {
            return (
              <h3 key={idx} className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 pt-3">
                {paragraph.replace('## ', '')}
              </h3>
            );
          }
          if (paragraph.startsWith('> ')) {
            return (
              <blockquote key={idx} className="p-4 border-l-4 border-slate-900 bg-slate-50 rounded-r-2xl italic text-slate-700 my-4 text-base">
                {paragraph.replace('> ', '')}
              </blockquote>
            );
          }
          return <p key={idx}>{paragraph}</p>;
        })}
      </div>

      {/* Interactive Comment Section */}
      <CommentSection postId={post.id} />
    </article>
  );
};
