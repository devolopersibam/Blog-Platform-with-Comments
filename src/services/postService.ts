import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { memoryCache } from '../lib/memoryCache';
import { BlogPost, FilterOptions, DashboardStats, PostVisibility, Profile } from '../types';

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

const PROFILE_CACHE_TTL_MS = 5 * 60_000;
const POSTS_CACHE_TTL_MS = 60_000;
const POST_DETAIL_CACHE_TTL_MS = 2 * 60_000;
const COMMENT_COUNTS_TTL_MS = 60_000;

const fetchProfilesMap = async (authorIds: string[]): Promise<Record<string, Profile>> => {
  if (!db || authorIds.length === 0) return {};
  const uniqueIds = Array.from(new Set(authorIds));
  const entries = await Promise.all(
    uniqueIds.map(async (uid) => {
      const profile = await memoryCache.getOrFetch<Profile | null>(
        `profile:${uid}`,
        async () => {
          const snap = await getDoc(doc(db!, 'profiles', uid));
          return snap.exists() ? ({ id: snap.id, ...snap.data() } as Profile) : null;
        },
        { ttlMs: PROFILE_CACHE_TTL_MS, swr: true }
      );
      return profile ? ([uid, profile] as const) : null;
    })
  );
  const map: Record<string, Profile> = {};
  for (const entry of entries) {
    if (entry) map[entry[0]] = entry[1];
  }
  return map;
};

const fetchCommentCountsMap = async (): Promise<Record<string, number>> => {
  if (!db) return {};
  try {
    return await memoryCache.getOrFetch<Record<string, number>>(
      'comments:counts',
      async () => {
        const snap = await getDocs(collection(db!, 'comments'));
        const counts: Record<string, number> = {};
        for (const d of snap.docs) {
          const postId = (d.data() as { post_id?: string }).post_id;
          if (postId) counts[postId] = (counts[postId] || 0) + 1;
        }
        return counts;
      },
      { ttlMs: COMMENT_COUNTS_TTL_MS, swr: true }
    );
  } catch {
    return {};
  }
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

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured. Please check your .env.local variables.');
  }
};

export const postService = {
  // Get all posts with optional filtering (cached in temp memory by scope)
  async getPosts(options?: Partial<FilterOptions>): Promise<BlogPost[]> {
    if (!db || !isFirebaseConfigured()) return [];

    const cacheKey = options?.authorId ? `posts:author:${options.authorId}` : 'posts:published';

    try {
      const enriched = await memoryCache.getOrFetch<BlogPost[]>(
        cacheKey,
        async () => {
          const postsRef = collection(db!, 'posts');
          const q = options?.authorId
            ? query(postsRef, where('author_id', '==', options.authorId))
            : query(postsRef, where('published', '==', true));

          const snapshot = await getDocs(q);
          const rawPosts = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }) as BlogPost)
            .filter((p) => !p.deleted_by_author);
          const [profilesMap, commentCountsMap] = await Promise.all([
            fetchProfilesMap(rawPosts.map((p) => p.author_id)),
            fetchCommentCountsMap(),
          ]);
          return rawPosts.map((p) => ({
            ...p,
            author: p.author || profilesMap[p.author_id],
            comments_count: commentCountsMap[p.id] ?? p.comments_count ?? 0,
          }));
        },
        { ttlMs: POSTS_CACHE_TTL_MS, swr: true }
      );

      // Hide unlisted & private posts from public feeds, search, and other users' author pages
      const isOwnAuthorFeed = Boolean(options?.authorId && auth?.currentUser?.uid === options.authorId);
      const visibilityFiltered = isOwnAuthorFeed
        ? enriched
        : enriched.filter((p) => {
            const vis = p.visibility || 'public';
            return vis === 'public';
          });

      return applyPostFilters(visibilityFiltered, options);
    } catch (error) {
      console.error('Firestore getPosts error:', error);
      return [];
    }
  },

  // Get public posts + pending verification posts across all authors (Admin only)
  // Excludes other users' non-pending private/unlisted posts
  async getAllPostsForAdmin(): Promise<BlogPost[]> {
    if (!db || !isFirebaseConfigured()) return [];
    const currentUid = auth?.currentUser?.uid;
    const isVisibleToAdmin = (p: BlogPost) =>
      p.author_id === currentUid ||
      p.moderation_status === 'pending' ||
      (p.visibility !== 'private' && p.visibility !== 'unlisted');

    try {
      const [publicSnap, pendingSnap] = await Promise.all([
        getDocs(query(collection(db, 'posts'), where('visibility', '==', 'public'))),
        getDocs(query(collection(db, 'posts'), where('moderation_status', '==', 'pending'))),
      ]);
      const mergedMap = new Map<string, BlogPost>();
      for (const d of [...publicSnap.docs, ...pendingSnap.docs]) {
        const post = { id: d.id, ...d.data() } as BlogPost;
        if (isVisibleToAdmin(post)) mergedMap.set(post.id, post);
      }
      const rawPosts = Array.from(mergedMap.values());
      const profilesMap = await fetchProfilesMap(rawPosts.map((p) => p.author_id));
      const enriched = rawPosts.map((p) => ({
        ...p,
        author: p.author || profilesMap[p.author_id],
      }));
      return applyPostFilters(enriched, { status: 'all', sortBy: 'latest' });
    } catch {
      // Fallback for legacy posts without a `visibility` field:
      // combine published public posts + current admin's own posts/drafts
      const publishedPosts = await this.getPosts({ status: 'published' });
      const ownPosts = currentUid
        ? await this.getPosts({ authorId: currentUid, status: 'all' })
        : [];
      const mergedMap = new Map<string, BlogPost>();
      for (const p of [...publishedPosts, ...ownPosts]) {
        if (isVisibleToAdmin(p)) mergedMap.set(p.id, p);
      }
      return applyPostFilters(Array.from(mergedMap.values()), { status: 'all', sortBy: 'latest' });
    }
  },

  // Get post by slug or id
  async getPostBySlug(slug: string): Promise<BlogPost | null> {
    if (!db || !isFirebaseConfigured()) return null;

    // Fast path: check cached published posts list before hitting Firestore
    const cachedPublished = await memoryCache.get<BlogPost[]>('posts:published');
    if (cachedPublished && !cachedPublished.isStale) {
      const hit = cachedPublished.data.find((p) => p.slug === slug || p.id === slug);
      if (hit) return hit;
    }

    return memoryCache.getOrFetch<BlogPost | null>(
      `post:slug:${slug}`,
      async () => {
        try {
          const q = query(
            collection(db!, 'posts'),
            where('slug', '==', slug),
            where('published', '==', true),
            limit(1)
          );
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const docSnap = snapshot.docs[0];
            const post = { id: docSnap.id, ...docSnap.data() } as BlogPost;
            const profiles = await fetchProfilesMap([post.author_id]);
            return { ...post, author: post.author || profiles[post.author_id] };
          }
        } catch {
          const publishedPosts = await this.getPosts({ status: 'published' });
          const match = publishedPosts.find((p) => p.slug === slug || p.id === slug);
          if (match) return match;
        }

        const byId = await this.getPostById(slug);
        if (byId) return byId;

        if (auth?.currentUser?.uid) {
          const authorPosts = await this.getPosts({ authorId: auth.currentUser.uid, status: 'all' });
          const authorMatch = authorPosts.find((p) => p.slug === slug || p.id === slug);
          if (authorMatch) return authorMatch;

          try {
            const q = query(collection(db!, 'posts'), where('slug', '==', slug), limit(1));
            const snapshot = await getDocs(q);
            if (!snapshot.empty) {
              const docSnap = snapshot.docs[0];
              const post = { id: docSnap.id, ...docSnap.data() } as BlogPost;
              const profiles = await fetchProfilesMap([post.author_id]);
              return { ...post, author: post.author || profiles[post.author_id] };
            }
          } catch {
            // Non-admins will receive permission-denied on unfiltered slug query; ignore
          }
        }

        return null;
      },
      { ttlMs: POST_DETAIL_CACHE_TTL_MS, swr: true }
    );
  },

  // Get post by ID
  async getPostById(id: string): Promise<BlogPost | null> {
    if (!db || !isFirebaseConfigured()) return null;

    return memoryCache.getOrFetch<BlogPost | null>(
      `post:id:${id}`,
      async () => {
        try {
          const docSnap = await getDoc(doc(db!, 'posts', id));
          if (!docSnap.exists()) return null;
          const post = { id: docSnap.id, ...docSnap.data() } as BlogPost;
          const profiles = await fetchProfilesMap([post.author_id]);
          return { ...post, author: post.author || profiles[post.author_id] };
        } catch {
          return null;
        }
      },
      { ttlMs: POST_DETAIL_CACHE_TTL_MS, swr: true }
    );
  },

  // Create post
  async createPost(
    postData: Omit<BlogPost, 'id' | 'created_at' | 'updated_at' | 'slug' | 'read_time_minutes'>,
    authorProfile: Profile
  ): Promise<BlogPost> {
    ensureDbReady();
    const baseSlug = generateSlug(postData.title);
    const slug = `${baseSlug}-${Math.floor(Math.random() * 1000)}`;
    const readTime = calculateReadTime(postData.content);
    const now = new Date().toISOString();

    const payload = {
      author_id: postData.author_id,
      title: postData.title,
      slug,
      excerpt: postData.excerpt,
      ...(postData.excerpt_editor_state ? { excerpt_editor_state: postData.excerpt_editor_state } : {}),
      content: postData.content,
      ...(postData.editor_state ? { editor_state: postData.editor_state } : {}),
      ...(postData.code_block_style ? { code_block_style: postData.code_block_style } : {}),
      ...(postData.code_block_colors ? { code_block_colors: postData.code_block_colors } : {}),
      cover_image: postData.cover_image,
      category: postData.category,
      published: postData.published,
      visibility: postData.visibility || 'public',
      ever_published: Boolean(postData.published),
      moderation_status: postData.moderation_status || (postData.published ? 'approved' : 'draft'),
      rejection_reason: postData.rejection_reason || '',
      read_time_minutes: readTime,
      created_at: now,
      updated_at: now,
    };
    const docRef = await addDoc(collection(db!, 'posts'), payload);
    memoryCache.invalidate('posts:');
    memoryCache.invalidate('post:');
    return {
      ...payload,
      id: docRef.id,
      author: authorProfile,
      comments_count: 0,
    };
  },

  // Update post
  async updatePost(
    id: string,
    updates: Partial<Omit<BlogPost, 'id' | 'author_id' | 'created_at'>>
  ): Promise<BlogPost> {
    ensureDbReady();
    const now = new Date().toISOString();
    const payload: Record<string, unknown> = { ...updates, updated_at: now };
    if (updates.title) {
      payload.slug = generateSlug(updates.title);
    }
    if (updates.content) {
      payload.read_time_minutes = calculateReadTime(updates.content);
    }
    if (updates.published === true) {
      payload.ever_published = true;
    }
    if ('code_block_colors' in updates) {
      if (updates.code_block_colors && Object.keys(updates.code_block_colors).length > 0) {
        payload.code_block_colors = updates.code_block_colors;
      } else {
        payload.code_block_colors = deleteField();
      }
    }

    await updateDoc(doc(db!, 'posts', id), payload);
    memoryCache.invalidate('posts:');
    memoryCache.invalidate('post:');
    const updated = await this.getPostById(id);
    if (updated) return updated;
    return {
      id,
      author_id: auth?.currentUser?.uid || '',
      title: String(updates.title || ''),
      slug: String(payload.slug || ''),
      excerpt: String(updates.excerpt || ''),
      content: String(updates.content || ''),
      cover_image: String(updates.cover_image || ''),
      category: (updates.category || 'General') as BlogPost['category'],
      published: Boolean(updates.published),
      moderation_status: updates.moderation_status,
      rejection_reason: updates.rejection_reason,
      read_time_minutes: Number(payload.read_time_minutes || 1),
      created_at: now,
      updated_at: now,
    };
  },

  // Quick-update post visibility (public | unlisted | private)
  async updatePostVisibility(id: string, visibility: PostVisibility): Promise<void> {
    ensureDbReady();
    await updateDoc(doc(db!, 'posts', id), {
      visibility,
      updated_at: new Date().toISOString(),
    });
    memoryCache.invalidate('posts:');
    memoryCache.invalidate('post:');
  },

  // Delete post:
  // If published at least once, soft-delete and retain post + comments for 30 days for admin audit.
  // Never-published drafts are permanently deleted immediately.
  async deletePost(id: string): Promise<void> {
    ensureDbReady();
    const existing = await this.getPostById(id);
    if (existing && (existing.published || existing.ever_published)) {
      const now = new Date();
      const purgeAfter = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      await updateDoc(doc(db!, 'posts', id), {
        published: false,
        ever_published: true,
        deleted_by_author: true,
        deleted_at: now.toISOString(),
        purge_after: purgeAfter,
        updated_at: now.toISOString(),
      });
      memoryCache.invalidate('posts:');
      memoryCache.invalidate('post:');
      return;
    }
    await deleteDoc(doc(db!, 'posts', id));
    memoryCache.invalidate('posts:');
    memoryCache.invalidate('post:');
  },

  // Permanently delete a post and all of its stored comments (Admin / 30-day purge)
  async permanentlyDeletePost(id: string): Promise<void> {
    ensureDbReady();
    const commentsSnap = await getDocs(
      query(collection(db!, 'comments'), where('post_id', '==', id))
    );
    await Promise.all(commentsSnap.docs.map((d) => deleteDoc(doc(db!, 'comments', d.id))));
    await deleteDoc(doc(db!, 'posts', id));
    memoryCache.invalidate('posts:');
    memoryCache.invalidate('post:');
    memoryCache.invalidate('comments:');
  },

  // Dashboard Stats
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const userPosts = await this.getPosts({ authorId: userId, status: 'all' });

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
