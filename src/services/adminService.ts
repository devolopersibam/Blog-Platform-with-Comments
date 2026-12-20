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
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { Comment, PlatformSettings, Profile, SiteNotification, UnsubscribeRecord } from '../types';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  require_post_approval: true,
  allow_comments: true,
  allow_registrations: true,
  maintenance_notice: '',
  maintenance_notice_enabled: true,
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

  async deleteUserAndData(
    userId: string,
    includeBlogsData = true,
    deletedEmail?: string
  ): Promise<{ authDeleted: boolean; authError?: string }> {
    ensureDbReady();

    let resolvedEmail = (deletedEmail || '').trim().toLowerCase();
    if (!resolvedEmail) {
      try {
        const profileSnap = await getDoc(doc(db!, 'profiles', userId));
        if (profileSnap.exists()) {
          const data = profileSnap.data() as Partial<Profile>;
          resolvedEmail = (data.email || '').trim().toLowerCase();
        }
      } catch {
        // Ignore lookup error and continue deletion
      }
    }

    const tombstonePayload = {
      email: resolvedEmail,
      deleted_at: new Date().toISOString(),
      deleted_by: auth?.currentUser?.uid || 'admin',
      purged_all_data: includeBlogsData,
    };

    if (!includeBlogsData) {
      await Promise.all([
        setDoc(doc(db!, 'deleted_users', userId), tombstonePayload),
        deleteDoc(doc(db!, 'profiles', userId)),
      ]);
    } else {
      const [postsSnap, commentsSnap, reportsSnap] = await Promise.all([
        getDocs(query(collection(db!, 'posts'), where('author_id', '==', userId))),
        getDocs(query(collection(db!, 'comments'), where('user_id', '==', userId))),
        getDocs(query(collection(db!, 'reports'), where('reporter_id', '==', userId))),
      ]);

      const postCommentSnaps = await Promise.all(
        postsSnap.docs.map((p) =>
          getDocs(query(collection(db!, 'comments'), where('post_id', '==', p.id)))
        )
      );

      const commentIdsToDelete = new Set<string>();
      for (const c of commentsSnap.docs) commentIdsToDelete.add(c.id);
      for (const snap of postCommentSnaps) {
        for (const c of snap.docs) commentIdsToDelete.add(c.id);
      }

      await Promise.all([
        setDoc(doc(db!, 'deleted_users', userId), tombstonePayload),
        ...postsSnap.docs.map((d) => deleteDoc(doc(db!, 'posts', d.id))),
        ...Array.from(commentIdsToDelete).map((cid) => deleteDoc(doc(db!, 'comments', cid))),
        ...reportsSnap.docs.map((d) => deleteDoc(doc(db!, 'reports', d.id))),
        deleteDoc(doc(db!, 'profiles', userId)),
      ]);
    }

    // Attempt server-side Firebase Auth deletion if /api/admin/delete-user is configured
    let authDeleted = false;
    let authError: string | undefined;
    try {
      const idToken = await auth?.currentUser?.getIdToken();
      if (idToken) {
        const res = await fetch('/api/admin/delete-user', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ uid: userId }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          authDeleted?: boolean;
          error?: string;
        };
        if (res.ok) {
          authDeleted = Boolean(data.authDeleted);
          authError = data.error;
        } else if (res.status === 404) {
          authError = 'API route /api/admin/delete-user not found (deploy to Vercel or run vercel dev)';
        } else {
          authError = data.error || `HTTP ${res.status}`;
        }
      }
    } catch (err) {
      authError = err instanceof Error ? err.message : 'Network error';
    }

    return { authDeleted, authError };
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
      ever_published: true,
      moderation_status: 'approved',
      rejection_reason: '',
      rejected_at: '',
      updated_at: new Date().toISOString(),
    });
  },

  async purgeExpiredDeletedPosts(): Promise<number> {
    ensureDbReady();
    const q = query(collection(db!, 'posts'), where('deleted_by_author', '==', true));
    const snap = await getDocs(q);
    const nowMs = Date.now();
    let purgedCount = 0;
    for (const d of snap.docs) {
      const data = d.data() as { purge_after?: string; deleted_at?: string };
      const purgeMs = data.purge_after
        ? new Date(data.purge_after).getTime()
        : data.deleted_at
          ? new Date(data.deleted_at).getTime() + 30 * 24 * 60 * 60 * 1000
          : 0;
      if (purgeMs > 0 && purgeMs <= nowMs) {
        const commentsSnap = await getDocs(
          query(collection(db!, 'comments'), where('post_id', '==', d.id))
        );
        await Promise.all(commentsSnap.docs.map((c) => deleteDoc(doc(db!, 'comments', c.id))));
        await deleteDoc(doc(db!, 'posts', d.id));
        purgedCount += 1;
      }
    }
    return purgedCount;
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

  async getNotifications(): Promise<SiteNotification[]> {
    if (!db || !isFirebaseConfigured()) return [];
    const q = query(collection(db, 'notifications'), orderBy('created_at', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as SiteNotification));
  },

  async broadcastNotification(params: {
    title: string;
    message: string;
    link?: string;
    createdBy: string;
  }): Promise<SiteNotification> {
    ensureDbReady();
    const cleanTitle = params.title.trim();
    const cleanMessage = params.message.trim();
    const cleanLink = params.link?.trim() || '';
    if (!cleanMessage) {
      throw new Error('Notification message is required.');
    }
    const payload = {
      title: cleanTitle || 'Platform Update',
      message: cleanMessage,
      link: cleanLink,
      created_by: params.createdBy,
      created_at: new Date().toISOString(),
    };
    const ref = await addDoc(collection(db!, 'notifications'), payload);
    return { id: ref.id, ...payload };
  },

  async deleteNotification(id: string): Promise<void> {
    ensureDbReady();
    await deleteDoc(doc(db!, 'notifications', id));
  },
};
