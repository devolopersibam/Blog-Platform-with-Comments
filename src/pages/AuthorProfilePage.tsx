import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, Flag, Briefcase, ArrowUpRight } from 'lucide-react';
import { BlogPost, Profile } from '../types';
import { authService } from '../services/authService';
import { postService } from '../services/postService';
import { PostGrid } from '../components/blog/PostGrid';
import { ReportModal } from '../components/common/ReportModal';
import { Toast } from '../components/common/Toast';
import { AvatarImg } from '../components/common/AvatarImg';
import { useAuth } from '../context/AuthContext';
import { getSafeLinkedInUrl } from '../lib/moderation';

export const AuthorProfilePage: React.FC = () => {
  const { authorId } = useParams<{ authorId: string }>();
  const { user } = useAuth();
  const [author, setAuthor] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadAuthor = async () => {
      if (!authorId) return;
      setLoading(true);
      try {
        const [profileData, authorPosts] = await Promise.all([
          authService.getProfileById(authorId),
          postService.getPosts({ authorId, status: 'published' }),
        ]);
        if (active) {
          setAuthor(profileData);
          setPosts(authorPosts.filter((p) => p.published));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadAuthor();
    return () => {
      active = false;
    };
  }, [authorId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-16 space-y-6">
        <div className="h-32 rounded-3xl bg-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-3xl bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  if (!author) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Writer Not Found</h2>
        <p className="text-xs text-slate-500 mb-6">
          This author profile could not be found.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-full"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Explore</span>
        </Link>
      </div>
    );
  }

  const joinedDate = new Date(author.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 sm:space-y-10">
      {toastMessage && (
        <Toast message={toastMessage} type="info" onClose={() => setToastMessage(null)} />
      )}

      <ReportModal
        isOpen={reportOpen}
        targetType="publisher"
        targetId={author.id}
        targetLabel={author.display_name}
        onSuccess={(msg) => setToastMessage(msg)}
        onClose={() => setReportOpen(false)}
      />

      <Link
        to="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </Link>

      {/* Writer Profile Card */}
      <div className="apple-card p-6 sm:p-8 bg-white/95 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <AvatarImg
            src={author.avatar_url}
            fallbackSeed={author.id}
            alt={author.display_name}
            className="w-20 h-20 rounded-full object-cover border border-slate-200 shadow-sm shrink-0"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {author.display_name}
              </h1>
              <span
                className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                  author.role === 'admin'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                    : 'bg-slate-100 text-slate-600 border-slate-200/80'
                }`}
              >
                {author.role === 'admin' ? 'Admin' : 'Author'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
              {author.bio || 'Writer & contributor on Journal.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Joined {joinedDate}
              </span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                {posts.length} {posts.length === 1 ? 'Published Article' : 'Published Articles'}
              </span>
              {(() => {
                const safeLinkedin = getSafeLinkedInUrl(author.linkedin_url);
                if (!safeLinkedin) return null;
                return (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-full transition-colors"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>LinkedIn Profile</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                );
              })()}
            </div>
          </div>
        </div>

        {user && user.id !== author.id && (
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-full hover:text-rose-600 hover:border-rose-200 transition shrink-0"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report Publisher</span>
          </button>
        )}
      </div>

      {/* Published Articles by Writer */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Articles by {author.display_name}
        </h2>
        <PostGrid posts={posts} loading={false} />
      </section>
    </div>
  );
};
