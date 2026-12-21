import React from 'react';
import { Link } from 'react-router-dom';
import { usePosts } from '../hooks/usePosts';
import { BLOG_CATEGORIES } from '../types';
import { PostCard } from '../components/blog/PostCard';
import { PostGrid } from '../components/blog/PostGrid';
import { Reveal } from '../components/common/MotionPrimitives';
import { ArrowRight, Compass, PenLine, ShieldCheck, MessageSquareText } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { posts, loading } = usePosts({ status: 'published', sortBy: 'latest' });

  const featuredPost = posts[0];
  const remainingPosts = posts.slice(1);

  const categories = ['All', ...BLOG_CATEGORIES];

  const craftPillars = [
    {
      icon: PenLine,
      title: 'Lexical & Google Fonts Studio',
      description: 'Write in Rich Text or Markdown with 106 typefaces, inline media, and live auto-draft backup.',
    },
    {
      icon: ShieldCheck,
      title: 'Editorial Review & Safety',
      description: 'Moderation workflows, transparent rejection notes, and community reporting keep discussions civil.',
    },
    {
      icon: MessageSquareText,
      title: 'Thoughtful Reader Notes',
      description: 'Every essay opens a focused comment thread where readers and authors exchange perspectives.',
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-16 pb-12 sm:pb-16">
      {/* Editorial Hero Section */}
      <section className="pt-8 sm:pt-12 pb-6 sm:pb-8 text-center max-w-4xl mx-auto px-4">
        <Reveal immediate delayMs={0}>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-900 leading-[1.12] mb-5 sm:mb-6">
            Thoughtful perspectives on design, technology & software
          </h1>
        </Reveal>

        <Reveal immediate delayMs={60}>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-7 sm:mb-8">
            A calm publication for essays on human-computer interaction, typography, system architecture, and modern full-stack engineering.
          </p>
        </Reveal>

        <Reveal immediate delayMs={120}>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-3.5 max-w-sm sm:max-w-none mx-auto">
            <Link
              to="/blog"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-slate-900 hover:bg-black rounded-full transition-[background-color,box-shadow,transform] duration-150 shadow-sm active:scale-[0.98]"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Articles</span>
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-full transition-[background-color,border-color,transform] duration-150 shadow-2xs active:scale-[0.98]"
            >
              <span>Start Writing</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>

        <Reveal immediate delayMs={180}>
          <div className="mt-10 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 py-2.5 rounded-2xl bg-white border border-slate-200/70 text-xs text-slate-500 tabular-nums shadow-2xs">
            <span>
              <strong className="font-semibold text-slate-900">{loading ? '—' : posts.length}</strong> Published essays
            </span>
            <span className="text-slate-300">•</span>
            <span>
              <strong className="font-semibold text-slate-900">{BLOG_CATEGORIES.length}</strong> Editorial topics
            </span>
            <span className="text-slate-300">•</span>
            <span>Open reader discussions</span>
          </div>
        </Reveal>
      </section>

      {/* Featured Article Section */}
      {!loading && featuredPost && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-medium text-slate-600">
                Editor's Choice
              </h2>
            </div>
            <PostCard post={featuredPost} featured={true} />
          </Reveal>
        </section>
      )}

      {/* Latest Articles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Latest Essays & Guides
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Fresh insights published by community authors
              </p>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-slate-600 transition-colors"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>

        <PostGrid posts={remainingPosts} loading={loading} />
      </section>

      {/* Editorial Craft Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Built for focused reading and writing
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Quiet tools that stay out of the way of the words
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {craftPillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.title} delayMs={idx * 60}>
                <div className="apple-card p-6 h-full flex flex-col gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Topics Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-2xl shadow-sm border border-slate-800 p-6 sm:p-12 bg-slate-900 text-white relative overflow-hidden">
            <div className="relative z-10 max-w-xl">
              <h3 className="text-xl sm:text-2xl font-semibold tracking-tight mb-3">
                Curated Reading Collections
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-6">
                Browse essays organized by discipline, from visual design systems to real-time database architecture.
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat}
                    to={`/blog?category=${cat}`}
                    className="px-3.5 py-2 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-[background-color,transform] duration-150 active:scale-[0.98]"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
