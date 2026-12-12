import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { Comment, PlatformSettings, Profile, UnsubscribeRecord } from '../types';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  require_post_approval: true,
  allow_comments: true,
  allow_registrations: true,
  maintenance_notice: '',
};

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured.');
  }
};

export const adminService = {
  async getPlatformSettings(): Promise<PlatformSettings> {
    if (!db || !isFirebaseConfigured()) return DEFAULT_PLATFORM_SETTINGS;
    try {
      const snap = await getDoc(doc(db, 'settings', 'platform'));
      if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
      return {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...(snap.data() as Partial<PlatformSettings>),
      };
    } catch {
      return DEFAULT_PLATFORM_SETTINGS;
    }
  },

  async updatePlatformSettings(updates: Partial<PlatformSettings>): Promise<PlatformSettings> {
    ensureDbReady();
    const current = await this.getPlatformSettings();
    const next: PlatformSettings = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    await setDoc(doc(db!, 'settings', 'platform'), next, { merge: true });
    return next;
  },

  async getAllUsers(): Promise<Profile[]> {
    ensureDbReady();
    const snapshot = await getDocs(collection(db!, 'profiles'));
    const users = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Profile);
    return users.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async updateUserModeration(
    userId: string,
    updates: Partial<Pick<Profile, 'blocked' | 'blocked_reason' | 'comment_blocked' | 'role'>>
  ): Promise<void> {
    ensureDbReady();
    await updateDoc(doc(db!, 'profiles', userId), {
      ...updates,
      updated_at: new Date().toISOString(),
    });
  },

  async getAllCommentsForAdmin(): Promise<(Comment & { post_title?: string })[]> {
    ensureDbReady();
    const [commentsSnap, profilesSnap, postsSnap] = await Promise.all([
      getDocs(collection(db!, 'comments')),
      getDocs(collection(db!, 'profiles')),
      getDocs(collection(db!, 'posts')),
    ]);

    const profilesMap: Record<string, Profile> = {};
    for (const d of profilesSnap.docs) {
      profilesMap[d.id] = { id: d.id, ...d.data() } as Profile;
    }

    const postTitlesMap: Record<string, string> = {};
    for (const d of postsSnap.docs) {
      const data = d.data() as { title?: string };
      postTitlesMap[d.id] = data.title || 'Untitled Post';
    }

    const comments = commentsSnap.docs.map((d) => {
      const data = { id: d.id, ...d.data() } as Comment;
      return {
        ...data,
        user: data.user || profilesMap[data.user_id],
        post_title: postTitlesMap[data.post_id] || 'Deleted Post',
      };
    });

    return comments.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async blockComment(
    commentId: string,
    reason = 'Blocked due to privacy policy breach'
  ): Promise<void> {
    ensureDbReady();
    await updateDoc(doc(db!, 'comments', commentId), {
      blocked: true,
      blocked_reason: reason,
      updated_at: new Date().toISOString(),
    });
  },

  async unblockComment(commentId: string): Promise<void> {
    ensureDbReady();
    await updateDoc(doc(db!, 'comments', commentId), {
      blocked: false,
      blocked_reason: '',
      updated_at: new Date().toISOString(),
    });
  },

  async approvePost(postId: string): Promise<void> {
    ensureDbReady();
    await updateDoc(doc(db!, 'posts', postId), {
      published: true,
      moderation_status: 'approved',
      rejection_reason: '',
      rejected_at: '',
      updated_at: new Date().toISOString(),
    });
  },

  async rejectPost(postId: string, reason = 'Did not meet editorial guidelines'): Promise<void> {
    ensureDbReady();
    const now = new Date().toISOString();
    await updateDoc(doc(db!, 'posts', postId), {
      published: false,
      moderation_status: 'rejected',
      rejection_reason: reason.trim() || 'Did not meet editorial guidelines',
      rejected_at: now,
      updated_at: now,
    });
  },

  async addUnsubscribe(
    email: string,
    reason = '',
    source = 'email_footer'
  ): Promise<UnsubscribeRecord> {
    ensureDbReady();
    const cleanEmail = email.trim().toLowerCase();
    const payload = {
      email: cleanEmail,
      reason: reason.trim(),
      source,
      created_at: new Date().toISOString(),
    };
    const ref = await addDoc(collection(db!, 'unsubscribes'), payload);
    return { id: ref.id, ...payload };
  },

  async getUnsubscribes(): Promise<UnsubscribeRecord[]> {
    if (!db || !isFirebaseConfigured()) return [];
    const q = query(collection(db, 'unsubscribes'), orderBy('created_at', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as UnsubscribeRecord));
  },

  async deleteUnsubscribe(id: string): Promise<void> {
    ensureDbReady();
    await deleteDoc(doc(db!, 'unsubscribes', id));
  },
};
