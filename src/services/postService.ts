import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { BlogPost, Category, FilterOptions, DashboardStats, Profile } from '../types';
import { INITIAL_POSTS } from '../data/demoData';

const DEMO_POSTS_KEY = 'blog_demo_posts_v2';

const getInitialDemoPosts = (): BlogPost[] => {
  const stored = localStorage.getItem(DEMO_POSTS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse stored demo posts');
    }
  }
  localStorage.setItem(DEMO_POSTS_KEY, JSON.stringify(INITIAL_POSTS));
  return INITIAL_POSTS;
};

const saveDemoPosts = (posts: BlogPost[]) => {
  localStorage.setItem(DEMO_POSTS_KEY, JSON.stringify(posts));
};

export const calculateReadTime = (content: string): number => {
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
};

export const generateSlug = (title: string): string => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const postService = {
  // Get all posts with optional filtering
  async getPosts(appMode: 'demo' | 'production', options?: Partial<FilterOptions>): Promise<BlogPost[]> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      let query = supabase
        .from('posts')
        .select(`
          *,
          author:profiles(*)
        `);

      if (options?.status === 'published') {
        query = query.eq('published', true);
      } else if (options?.status === 'draft') {
        query = query.eq('published', false);
      }

      if (options?.category && options.category !== 'All') {
        query = query.eq('category', options.category);
      }

      if (options?.searchQuery) {
        query = query.or(`title.ilike.%${options.searchQuery}%,excerpt.ilike.%${options.searchQuery}%`);
      }

      if (options?.sortBy === 'oldest') {
        query = query.order('created_at', { ascending: true });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      if (error) {
        console.error('Supabase getPosts error:', error);
        return [];
      }
      return data || [];
    }

    // Demo Mode Filtering
    let posts = getInitialDemoPosts();

    if (options?.status === 'published') {
      posts = posts.filter(p => p.published);
    } else if (options?.status === 'draft') {
      posts = posts.filter(p => !p.published);
    }

    if (options?.category && options.category !== 'All') {
      posts = posts.filter(p => p.category === options.category);
    }

    if (options?.searchQuery) {
      const q = options.searchQuery.toLowerCase();
      posts = posts.filter(p => 
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author?.display_name.toLowerCase().includes(q)
      );
    }

    if (options?.sortBy === 'oldest') {
      posts.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else {
      posts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return posts;
  },

  // Get post by slug or id
  async getPostBySlug(slug: string, appMode: 'demo' | 'production'): Promise<BlogPost | null> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('posts')
        .select(`*, author:profiles(*)`)
        .eq('slug', slug)
        .single();

      if (error || !data) return null;
      return data;
    }

    const posts = getInitialDemoPosts();
    return posts.find(p => p.slug === slug || p.id === slug) || null;
  },

  // Get post by ID
  async getPostById(id: string, appMode: 'demo' | 'production'): Promise<BlogPost | null> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('posts')
        .select(`*, author:profiles(*)`)
        .eq('id', id)
        .single();

      if (error || !data) return null;
      return data;
    }

    const posts = getInitialDemoPosts();
    return posts.find(p => p.id === id) || null;
  },

  // Create post
  async createPost(
    postData: Omit<BlogPost, 'id' | 'created_at' | 'updated_at' | 'slug' | 'read_time_minutes'>,
    authorProfile: Profile,
    appMode: 'demo' | 'production'
  ): Promise<BlogPost> {
    const slug = generateSlug(postData.title);
    const readTime = calculateReadTime(postData.content);
    const now = new Date().toISOString();

    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: postData.author_id,
          title: postData.title,
          slug,
          excerpt: postData.excerpt,
          content: postData.content,
          cover_image: postData.cover_image,
          category: postData.category,
          published: postData.published,
          read_time_minutes: readTime,
          created_at: now,
          updated_at: now,
        })
        .select(`*, author:profiles(*)`)
        .single();

      if (error) throw new Error(error.message);
      return data;
    }

    // Demo Mode Create
    const newPost: BlogPost = {
      ...postData,
      id: `post-${Date.now()}`,
      slug: `${slug}-${Math.floor(Math.random() * 1000)}`,
      author: authorProfile,
      read_time_minutes: readTime,
      created_at: now,
      updated_at: now,
      comments_count: 0,
    };

    const posts = getInitialDemoPosts();
    posts.unshift(newPost);
    saveDemoPosts(posts);

    return newPost;
  },

  // Update post
  async updatePost(
    id: string,
    updates: Partial<Omit<BlogPost, 'id' | 'author_id' | 'created_at'>>,
    appMode: 'demo' | 'production'
  ): Promise<BlogPost> {
    const now = new Date().toISOString();

    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const payload: any = { ...updates, updated_at: now };
      if (updates.title) {
        payload.slug = generateSlug(updates.title);
      }
      if (updates.content) {
        payload.read_time_minutes = calculateReadTime(updates.content);
      }

      const { data, error } = await supabase
        .from('posts')
        .update(payload)
        .eq('id', id)
        .select(`*, author:profiles(*)`)
        .single();

      if (error) throw new Error(error.message);
      return data;
    }

    // Demo Mode Update
    const posts = getInitialDemoPosts();
    const index = posts.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Post not found');

    const updatedPost: BlogPost = {
      ...posts[index],
      ...updates,
      updated_at: now,
      read_time_minutes: updates.content ? calculateReadTime(updates.content) : posts[index].read_time_minutes,
      slug: updates.title ? generateSlug(updates.title) : posts[index].slug,
    };

    posts[index] = updatedPost;
    saveDemoPosts(posts);
    return updatedPost;
  },

  // Delete post
  async deletePost(id: string, appMode: 'demo' | 'production'): Promise<void> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { error } = await supabase.from('posts').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }

    const posts = getInitialDemoPosts();
    const filtered = posts.filter(p => p.id !== id);
    saveDemoPosts(filtered);
  },

  // Dashboard Stats
  async getDashboardStats(userId: string, appMode: 'demo' | 'production'): Promise<DashboardStats> {
    const posts = await this.getPosts(appMode);
    const userPosts = posts.filter(p => p.author_id === userId);

    const publishedPosts = userPosts.filter(p => p.published).length;
    const draftPosts = userPosts.filter(p => !p.published).length;
    const totalComments = userPosts.reduce((acc, p) => acc + (p.comments_count || 0), 0);

    return {
      totalPosts: userPosts.length,
      publishedPosts,
      draftPosts,
      totalComments,
      estimatedViews: userPosts.length * 142 + 28,
    };
  }
};
