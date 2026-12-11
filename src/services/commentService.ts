import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { Comment, Profile } from '../types';
import { INITIAL_COMMENTS } from '../data/demoData';

const DEMO_COMMENTS_KEY = 'blog_demo_comments_v2';

const getInitialDemoComments = (): Comment[] => {
  const stored = localStorage.getItem(DEMO_COMMENTS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      console.error('Failed to parse stored demo comments');
    }
  }
  localStorage.setItem(DEMO_COMMENTS_KEY, JSON.stringify(INITIAL_COMMENTS));
  return INITIAL_COMMENTS;
};

const saveDemoComments = (comments: Comment[]) => {
  localStorage.setItem(DEMO_COMMENTS_KEY, JSON.stringify(comments));
};

const fetchCommentProfiles = async (userIds: string[]): Promise<Record<string, Profile>> => {
  if (!db || userIds.length === 0) return {};
  const uniqueIds = Array.from(new Set(userIds));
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

export const commentService = {
  // Get comments for a post
  async getCommentsByPostId(postId: string, appMode: 'demo' | 'production'): Promise<Comment[]> {
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      try {
        const q = query(collection(db, 'comments'), where('post_id', '==', postId));
        const snapshot = await getDocs(q);
        const comments = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Comment);
        comments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

        const profilesMap = await fetchCommentProfiles(comments.map((c) => c.user_id));
        return comments.map((c) => ({
          ...c,
          user: c.user || profilesMap[c.user_id],
        }));
      } catch (error) {
        console.error('Firestore getComments error:', error);
        return [];
      }
    }

    const comments = getInitialDemoComments();
    return comments.filter((c) => c.post_id === postId);
  },

  // Add a comment
  async addComment(
    postId: string,
    userId: string,
    content: string,
    userProfile: Profile,
    appMode: 'demo' | 'production'
  ): Promise<Comment> {
    const trimmed = content.trim();
    if (!trimmed) throw new Error('Comment content cannot be empty');

    const now = new Date().toISOString();

    if (appMode === 'production' && db && isFirebaseConfigured()) {
      const payload = {
        post_id: postId,
        user_id: userId,
        content: trimmed,
        created_at: now,
      };
      const docRef = await addDoc(collection(db, 'comments'), payload);
      return {
        ...payload,
        id: docRef.id,
        user: userProfile,
      };
    }

    // Demo Mode Add Comment
    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      post_id: postId,
      user_id: userId,
      user: userProfile,
      content: trimmed,
      created_at: now,
    };

    const comments = getInitialDemoComments();
    comments.push(newComment);
    saveDemoComments(comments);

    return newComment;
  },

  // Delete a comment
  async deleteComment(commentId: string, appMode: 'demo' | 'production'): Promise<void> {
    if (appMode === 'production' && db && isFirebaseConfigured()) {
      await deleteDoc(doc(db, 'comments', commentId));
      return;
    }

    const comments = getInitialDemoComments();
    const filtered = comments.filter((c) => c.id !== commentId);
    saveDemoComments(filtered);
  },
};
