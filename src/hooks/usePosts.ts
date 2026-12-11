import { useState, useEffect, useCallback } from 'react';
import { BlogPost, FilterOptions } from '../types';
import { postService } from '../services/postService';

export const usePosts = (initialOptions?: Partial<FilterOptions>) => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<FilterOptions>({
    searchQuery: '',
    category: 'All',
    status: 'published',
    sortBy: 'latest',
    ...initialOptions,
  });

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await postService.getPosts(options);
      setPosts(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  }, [options]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const setCategory = useCallback((category: string) => {
    setOptions((prev) => ({ ...prev, category }));
  }, []);

  const setSearchQuery = useCallback((searchQuery: string) => {
    setOptions((prev) => ({ ...prev, searchQuery }));
  }, []);

  const setSortBy = useCallback((sortBy: FilterOptions['sortBy']) => {
    setOptions((prev) => ({ ...prev, sortBy }));
  }, []);

  const setStatus = useCallback((status: FilterOptions['status']) => {
    setOptions((prev) => ({ ...prev, status }));
  }, []);

  return {
    posts,
    loading,
    error,
    options,
    setOptions,
    setCategory,
    setSearchQuery,
    setSortBy,
    setStatus,
    refetch: fetchPosts,
  };
};
