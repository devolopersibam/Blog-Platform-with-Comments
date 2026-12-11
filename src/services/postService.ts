import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { BlogPost, FilterOptions, DashboardStats, Profile } from '../types';
import { INITIAL_POSTS } from '../data/demoData';

const DEMO_POSTS_KEY = 'blog_demo_posts_v2';

const getInitialDemoPosts = (): BlogPost[] => {
  const stored = localStorage.getItem(DEMO_POSTS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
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

const fetchProfilesMap = async (authorIds: string[]): Promise<Record<string, Profile>> => {
  if (!db || authorIds.length === 0) return {};
  const uniqueIds = Array.from(new Set(authorIds));
  const entries = await Promise.all(
    uniqueIds.map(async (uid) => {
      const snap = await getDoc(doc(db!, 'profiles', uid));
      return snap.exists() ? ([uid, { id: snap.id, ...snap.data() } as Profile] as const) : null;
    })
  );
  const map: Record<string, Profile> = {};
  for (const entry of entries) {
    if (entry) map[entry[0]] = entry[1];
  }
  return map;
};

const applyPostFilters = (posts: BlogPost[], options?: Partial<FilterOptions>): BlogPost[] => {
  let filtered = [...posts];

  if (options?.status === 'published') {
    filtered = filtered.filter((p) => p.published);
  } else if (options?.status === 'draft') {
    filtered = filtered.filter((p) => !p.published);
  }

  if (options?.category && options.category !== 'All') {
    filtered = filtered.filter((p) => p.category === options.category);
  }

  if (options?.searchQuery) {
    const q = options.searchQuery.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.author?.display_name.toLowerCase().includes(q)
    );
  }

  if (options?.sortBy === 'oldest') {
    filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  } else {
    filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  return filtered;
};

export const postService = {
  // Get all posts with optional filtering
  async getPosts(appMode: 'demo' | 'production', options?: Partial<FilterOptions>): Promise<BlogPost[]> {
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      try {
        const postsRef = collection(db, 'posts');
        const q =
          options?.status === 'published'
            ? query(postsRef, where('published', '==', true))
            : options?.status === 'draft'
              ? query(postsRef, where('published', '==', false))
              : postsRef;

        const snapshot = await getDocs(q);
        const rawPosts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as BlogPost);
        const profilesMap = await fetchProfilesMap(rawPosts.map((p) => p.author_id));
        const enriched = rawPosts.map((p) => ({
          ...p,
          author: p.author || profilesMap[p.author_id],
        }));

        return applyPostFilters(enriched, options);
      } catch (error) {
        console.error('Firestore getPosts error:', error);
        return [];
      }
    }

    // Demo Mode Filtering
    return applyPostFilters(getInitialDemoPosts(), options);
  },

  // Get post by slug or id
  async getPostBySlug(slug: string, appMode: 'demo' | 'production'): Promise<BlogPost | null> {
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      const q = query(collection(db, 'posts'), where('slug', '==', slug), limit(1));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        const post = { id: docSnap.id, ...docSnap.data() } as BlogPost;
        const profiles = await fetchProfilesMap([post.author_id]);
        return { ...post, author: post.author || profiles[post.author_id] };
      }

      // Fallback to ID lookup
      return this.getPostById(slug, appMode);
    }

    const posts = getInitialDemoPosts();
    return posts.find((p) => p.slug === slug || p.id === slug) || null;
  },

  // Get post by ID
  async getPostById(id: string, appMode: 'demo' | 'production'): Promise<BlogPost | null> {
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      const docSnap = await getDoc(doc(db, 'posts', id));
      if (!docSnap.exists()) return null;
      const post = { id: docSnap.id, ...docSnap.data() } as BlogPost;
      const profiles = await fetchProfilesMap([post.author_id]);
      return { ...post, author: post.author || profiles[post.author_id] };
    }

    const posts = getInitialDemoPosts();
    return posts.find((p) => p.id === id) || null;
  },

  // Create post
  async createPost(
    postData: Omit<BlogPost, 'id' | 'created_at' | 'updated_at' | 'slug' | 'read_time_minutes'>,
    authorProfile: Profile,
    appMode: 'demo' | 'production'
  ): Promise<BlogPost> {
    const baseSlug = generateSlug(postData.title);
    const slug = `${baseSlug}-${Math.floor(Math.random() * 1000)}`;
    const readTime = calculateReadTime(postData.content);
    const now = new Date().toISOString();

    if (appMode === 'production' && db && isFirebaseConfigured()) {
      const payload = {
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
      };
      const docRef = await addDoc(collection(db, 'posts'), payload);
      return {
        ...payload,
        id: docRef.id,
        author: authorProfile,
        comments_count: 0,
      };
    }

    // Demo Mode Create
    const newPost: BlogPost = {
      ...postData,
      id: `post-${Date.now()}`,
      slug,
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

    if (appMode === 'production' && db && isFirebaseConfigured()) {
      const payload: Record<string, unknown> = { ...updates, updated_at: now };
      if (updates.title) {
        payload.slug = generateSlug(updates.title);
      }
      if (updates.content) {
        payload.read_time_minutes = calculateReadTime(updates.content);
      }

      await updateDoc(doc(db, 'posts', id), payload);
      const updated = await this.getPostById(id, appMode);
      if (!updated) throw new Error('Post not found after update');
      return updated;
    }

    // Demo Mode Update
    const posts = getInitialDemoPosts();
    const index = posts.findIndex((p) => p.id === id);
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
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      await deleteDoc(doc(db, 'posts', id));
      return;
    }

    const posts = getInitialDemoPosts();
    const filtered = posts.filter((p) => p.id !== id);
    saveDemoPosts(filtered);
  },

  // Dashboard Stats
  async getDashboardStats(userId: string, appMode: 'demo' | 'production'): Promise<DashboardStats> {
    const posts = await this.getPosts(appMode);
    const userPosts = posts.filter((p) => p.author_id === userId);

    const publishedPosts = userPosts.filter((p) => p.published).length;
    const draftPosts = userPosts.filter((p) => !p.published).length;
    const totalComments = userPosts.reduce((acc, p) => acc + (p.comments_count || 0), 0);

    return {
      totalPosts: userPosts.length,
      publishedPosts,
      draftPosts,
      totalComments,
      estimatedViews: userPosts.length * 142 + 28,
    };
  },
};
