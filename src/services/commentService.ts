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
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { Comment, Profile } from '../types';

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

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured. Please check your .env.local variables.');
  }
};

export const commentService = {
  // Get comments for a post
  async getCommentsByPostId(postId: string): Promise<Comment[]> {
    if (!db || !isFirebaseConfigured()) return [];

    try {
      const q = query(collection(db, 'comments'), where('post_id', '==', postId));
      const snapshot = await getDocs(q);
      const comments = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Comment);
      comments.sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

      const profilesMap = await fetchCommentProfiles(comments.map((c) => c.user_id));
      return comments.map((c) => ({
        ...c,
        user: c.user || profilesMap[c.user_id],
      }));
    } catch (error) {
      console.error('Firestore getComments error:', error);
      return [];
    }
  },

  // Add a comment
  async addComment(postId: string, userId: string, content: string, userProfile: Profile): Promise<Comment> {
    ensureDbReady();
    const trimmed = content.trim();
    if (!trimmed) throw new Error('Comment content cannot be empty');

    const now = new Date().toISOString();
    const payload = {
      post_id: postId,
      user_id: userId,
      content: trimmed,
      created_at: now,
    };
    const docRef = await addDoc(collection(db!, 'comments'), payload);
    return {
      ...payload,
      id: docRef.id,
      user: userProfile,
    };
  },

  // Pin or unpin a comment on a post (post author or admin)
  async setCommentPinned(postId: string, commentId: string, pinned: boolean): Promise<void> {
    ensureDbReady();
    const now = new Date().toISOString();
    if (pinned) {
      const q = query(collection(db!, 'comments'), where('post_id', '==', postId));
      const snap = await getDocs(q);
      const unpinOps = snap.docs
        .filter((d) => d.id !== commentId && d.data().pinned === true)
        .map((d) =>
          updateDoc(doc(db!, 'comments', d.id), {
            pinned: false,
            pinned_at: '',
            updated_at: now,
          })
        );
      if (unpinOps.length > 0) {
        await Promise.all(unpinOps);
      }
    }
    await updateDoc(doc(db!, 'comments', commentId), {
      pinned,
      pinned_at: pinned ? now : '',
      updated_at: now,
    });
  },

  // Delete a comment
  async deleteComment(commentId: string): Promise<void> {
    ensureDbReady();
    await deleteDoc(doc(db!, 'comments', commentId));
  },
};
