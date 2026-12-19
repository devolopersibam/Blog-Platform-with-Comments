import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BlogPost } from '../../types';
import { stripMarkdownToPlainText } from './LexicalEditor';
import { AvatarImg } from '../common/AvatarImg';
import { Clock, MessageSquare, ArrowUpRight } from 'lucide-react';

interface PostCardProps {
  post: BlogPost;
  featured?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({ post, featured = false }) => {
  const navigate = useNavigate();
  const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (featured) {
    return (
      <Link
        to={`/post/${post.slug}`}
        className="group relative apple-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 mb-12 cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-900/20"
      >
        {/* Featured Image */}
        <div className="lg:col-span-7 relative h-72 lg:h-auto overflow-hidden bg-slate-100">
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-95"
          />
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1 bg-white/90 backdrop-blur-md text-xs font-semibold text-slate-900 rounded-full border border-white/50 shadow-sm">
              Featured Article
            </span>
          </div>
        </div>

        {/* Featured Content */}
        <div className="lg:col-span-5 p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
              <span className="font-semibold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {post.category}
              </span>
              <span>•</span>
              <span>{formattedDate}</span>
            </div>

            <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 group-hover:text-slate-700 transition-colors leading-snug mb-3">
              {post.title}
            </h2>

            <p className="text-slate-600 text-sm leading-relaxed line-clamp-3 mb-6">
              {stripMarkdownToPlainText(post.excerpt)}
            </p>
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
            {/* Author */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate(`/author/${post.author_id}`);
              }}
              className="flex items-center gap-2.5 rounded-full pr-2 py-1 hover:bg-slate-100/80 transition text-left"
              data-tooltip="View writer profile"
            >
              <AvatarImg
                src={post.author?.avatar_url}
                fallbackSeed={post.author_id}
                alt={post.author?.display_name || 'Author'}
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
              <span className="text-xs font-medium text-slate-800">
                {post.author?.display_name || 'Blogger'}
              </span>
            </button>

            {/* Read & Comment Stats */}
            <div className="flex items-center gap-3 text-xs text-slate-400 font-medium tabular-nums">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate(`/post/${post.slug}#comments`);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-slate-100 hover:text-slate-700 transition"
                data-tooltip="View & add comments"
                aria-label="View & add comments"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{post.comments_count ?? 0}</span>
              </button>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {post.read_time_minutes} min read
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-900 group-hover:text-blue-600 transition">
                Read Article
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/post/${post.slug}`}
      className="group apple-card overflow-hidden flex flex-col justify-between h-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-900/20"
    >
      <div>
        {/* Cover Image */}
        <div className="relative h-48 overflow-hidden bg-slate-100">
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-95"
          />
          <div className="absolute top-3 left-3">
            <span className="px-2.5 py-0.5 bg-white/90 backdrop-blur-md text-[11px] font-semibold text-slate-800 rounded-full border border-white/50 shadow-xs">
              {post.category}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <span>{formattedDate}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {post.read_time_minutes} min
            </span>
          </div>

          <h3 className="text-lg font-semibold tracking-tight text-slate-900 group-hover:text-slate-600 transition-colors line-clamp-2 leading-snug mb-2">
            {post.title}
          </h3>

          <p className="text-slate-600 text-xs leading-relaxed line-clamp-2 mb-4">
            {stripMarkdownToPlainText(post.excerpt)}
          </p>
        </div>
      </div>

      {/* Footer info */}
      <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t border-slate-50">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            navigate(`/author/${post.author_id}`);
          }}
          className="flex items-center gap-2 rounded-full pr-2 py-1 hover:bg-slate-100/80 transition text-left"
          data-tooltip="View writer profile"
        >
          <AvatarImg
            src={post.author?.avatar_url}
            fallbackSeed={post.author_id}
            alt={post.author?.display_name || 'Author'}
            className="w-7 h-7 rounded-full object-cover border border-slate-200"
          />
          <span className="text-xs font-medium text-slate-700 truncate max-w-[110px]">
            {post.author?.display_name || 'Blogger'}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            navigate(`/post/${post.slug}#comments`);
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100 font-medium transition"
          data-tooltip="View all comments & comment"
          aria-label="View all comments & comment"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{post.comments_count ?? 0}</span>
        </button>
      </div>
    </Link>
  );
};
