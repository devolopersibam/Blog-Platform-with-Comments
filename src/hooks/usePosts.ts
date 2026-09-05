import { useState, useEffect, useCallback } from 'react';
import { BlogPost, FilterOptions } from '../types';
import { postService } from '../services/postService';
import { useAuth } from '../context/AuthContext';

export const usePosts = (initialOptions?: Partial<FilterOptions>) => {
  const { appMode } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [options, setOptions] = useState<FilterOptions>({
    searchQuery: initialOptions?.searchQuery || '',
    category: initialOptions?.category || 'All',
    status: initialOptions?.status || 'published',
    sortBy: initialOptions?.sortBy || 'latest',
  });

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await postService.getPosts(appMode, options);
      setPosts(data);
    } catch (err: any) {
      console.error('Error in usePosts fetchPosts:', err);
      setError(err.message || 'Failed to fetch blog posts');
    } finally {
      setLoading(false);
    }
  }, [appMode, options]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const setCategory = (category: string) => {
    setOptions(prev => ({ ...prev, category }));
  };

  const setSearchQuery = (searchQuery: string) => {
    setOptions(prev => ({ ...prev, searchQuery }));
  };

  const setStatus = (status: 'all' | 'published' | 'draft') => {
    setOptions(prev => ({ ...prev, status }));
  };

  const setSortBy = (sortBy: 'latest' | 'oldest' | 'popular') => {
    setOptions(prev => ({ ...prev, sortBy }));
  };

  return {
    posts,
    loading,
    error,
    options,
    setCategory,
    setSearchQuery,
    setStatus,
    setSortBy,
    refetch: fetchPosts,
  };
};
