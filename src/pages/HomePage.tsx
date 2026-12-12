import React from 'react';
import { Link } from 'react-router-dom';
import { usePosts } from '../hooks/usePosts';
import { PostCard } from '../components/blog/PostCard';
import { PostGrid } from '../components/blog/PostGrid';
import { ArrowRight, Sparkles, TrendingUp, Compass } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { posts, loading } = usePosts({ status: 'published', sortBy: 'latest' });

  const featuredPost = posts[0];
  const remainingPosts = posts.slice(1);

  const categories = ['All', 'Design', 'Technology', 'Engineering', 'Productivity'];

  return (
    <div className="space-y-16 pb-12">
      {/* Editorial Hero Section */}
      <section className="pt-12 pb-8 text-center max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/80 border border-slate-200/80 shadow-xs mb-6 text-xs font-medium text-slate-700">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Crafted for writers & readers</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1] mb-6">
          Thoughtful perspectives on design, technology, & software.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-8">
          A high-craft publication exploring human-computer interaction, clean typography, system architecture, and modern full-stack engineering.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-slate-900 hover:bg-black rounded-full transition shadow-md hover:shadow-lg"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Articles</span>
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-full transition shadow-xs"
          >
            <span>Start Writing</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Featured Article Section */}
      {!loading && featuredPost && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-700" />
              <span>Editor's Choice</span>
            </h2>
          </div>
          <PostCard post={featuredPost} featured={true} />
        </section>
      )}

      {/* Latest Articles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Latest Essays & Guides
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Fresh insights published by community authors
            </p>
          </div>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-slate-600 transition"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <PostGrid posts={remainingPosts} loading={loading} />
      </section>

      {/* Topics Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl shadow-lg border border-slate-800/80 p-8 sm:p-12 bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <h3 className="text-2xl font-bold tracking-tight mb-3">
              Curated Reading Collections
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              Browse essays organized by discipline. From visual design systems to real-time database architecture.
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <Link
                  key={cat}
                  to={`/blog?category=${cat}`}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10 transition"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
