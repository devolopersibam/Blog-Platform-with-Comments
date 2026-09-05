import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePosts } from '../hooks/usePosts';
import { PostGrid } from '../components/blog/PostGrid';
import { Search, Filter, SlidersHorizontal, X } from 'lucide-react';

export const BlogListPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const {
    posts,
    loading,
    options,
    setCategory,
    setSearchQuery,
    setSortBy,
  } = usePosts({
    status: 'published',
    category: initialCategory,
  });

  const categories = ['All', 'Design', 'Technology', 'Engineering', 'Productivity', 'Tutorials'];

  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && cat !== options.category) {
      setCategory(cat);
    }
  }, [searchParams, options.category, setCategory]);

  const handleCategorySelect = (cat: string) => {
    setCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  const clearFilters = () => {
    setCategory('All');
    setSearchQuery('');
    setSortBy('latest');
    setSearchParams({});
  };

  const hasActiveFilters = options.category !== 'All' || options.searchQuery.trim() !== '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Explore Journal
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Discover long-form essays, tutorials, and engineering insights
        </p>
      </div>

      {/* Controls Bar: Search & Sorting */}
      <div className="apple-card p-4 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Bar */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={options.searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by title, topic, or author..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
          />
          {options.searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <SlidersHorizontal className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-medium text-slate-500">Sort by:</span>
          <select
            value={options.sortBy}
            onChange={e => setSortBy(e.target.value as any)}
            className="text-xs font-medium bg-slate-50 border border-slate-200/80 rounded-full px-3 py-1.5 focus:outline-none text-slate-700"
          >
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map(cat => {
          const isSelected = options.category === cat;
          return (
            <button
              key={cat}
              onClick={() => handleCategorySelect(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition shrink-0 ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
              }`}
            >
              {cat}
            </button>
          );
        })}

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-50 transition shrink-0 flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      {/* Results Count Summary */}
      <div className="text-xs font-medium text-slate-400">
        Showing {posts.length} {posts.length === 1 ? 'article' : 'articles'}
      </div>

      {/* Article Grid */}
      <PostGrid posts={posts} loading={loading} />
    </div>
  );
};
