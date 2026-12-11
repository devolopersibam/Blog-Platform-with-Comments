import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { Profile, User } from '../types';
import { DEMO_USER } from '../data/demoData';

const DEMO_USER_KEY = 'blog_demo_current_user';

const mapFirebaseUser = (fbUser: FirebaseUser): User => ({
  id: fbUser.uid,
  email: fbUser.email || '',
  user_metadata: {
    display_name: fbUser.displayName || undefined,
    avatar_url: fbUser.photoURL || undefined,
  },
});

const buildFallbackProfile = (user: User, displayName?: string): Profile => ({
  id: user.id,
  display_name: displayName || user.user_metadata?.display_name || user.email.split('@')[0] || 'User',
  avatar_url: user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
  bio: 'Member of Blog Platform',
  created_at: new Date().toISOString(),
});

const fetchFirestoreProfile = async (user: User): Promise<Profile> => {
  if (!db) return buildFallbackProfile(user);
  const snap = await getDoc(doc(db, 'profiles', user.id));
  if (snap.exists()) {
    return { id: snap.id, ...snap.data() } as Profile;
  }
  return buildFallbackProfile(user);
};

export const authService = {
  // Get current user and profile
  async getCurrentSession(appMode: 'demo' | 'production'): Promise<{ user: User | null; profile: Profile | null }> {
    if (appMode === 'production' && auth && isFirebaseConfigured()) {
      try {
        await auth.authStateReady();
        const fbUser = auth.currentUser;
        if (!fbUser) return { user: null, profile: null };

        const user = mapFirebaseUser(fbUser);
        const profile = await fetchFirestoreProfile(user);
        return { user, profile };
      } catch (err) {
        console.error('Error fetching Firebase session:', err);
        return { user: null, profile: null };
      }
    }

    // Demo Mode session handling
    const stored = localStorage.getItem(DEMO_USER_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return { user: parsed.user, profile: parsed.profile };
      } catch {
        localStorage.removeItem(DEMO_USER_KEY);
      }
    }
    return { user: null, profile: null };
  },

  // Login
  async login(
    email: string,
    appMode: 'demo' | 'production',
    password = 'password123'
  ): Promise<{ user: User; profile: Profile }> {
    if (appMode === 'production' && auth && isFirebaseConfigured()) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = mapFirebaseUser(cred.user);
      const profile = await fetchFirestoreProfile(user);
      return { user, profile };
    }

    // Demo Mode login
    const user: User = {
      id: DEMO_USER.id,
      email: email || 'alex.rivera@example.com',
      user_metadata: { display_name: DEMO_USER.display_name, avatar_url: DEMO_USER.avatar_url },
    };
    const profile = DEMO_USER;

    localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ user, profile }));
    return { user, profile };
  },

  // Register
  async register(
    email: string,
    displayName: string,
    appMode: 'demo' | 'production',
    password = 'password123'
  ): Promise<{ user: User; profile: Profile }> {
    if (appMode === 'production' && auth && db && isFirebaseConfigured()) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`;
      await updateFirebaseAuthProfile(cred.user, {
        displayName,
        photoURL: avatarUrl,
      });

      const user = mapFirebaseUser(cred.user);
      const profile: Profile = {
        id: user.id,
        display_name: displayName,
        avatar_url: avatarUrl,
        bio: 'Newly registered blogger.',
        created_at: new Date().toISOString(),
      };

      await setDoc(doc(db, 'profiles', user.id), profile);
      return { user, profile };
    }

    // Demo Mode register
    const newId = `demo-user-${Date.now()}`;
    const user: User = {
      id: newId,
      email,
      user_metadata: { display_name: displayName },
    };
    const profile: Profile = {
      id: newId,
      display_name: displayName,
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`,
      bio: 'Demo user account',
      created_at: new Date().toISOString(),
    };

    localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ user, profile }));
    return { user, profile };
  },

  // Logout
  async logout(appMode: 'demo' | 'production'): Promise<void> {
    if (appMode === 'production' && auth && isFirebaseConfigured()) {
      await signOut(auth);
    }
    localStorage.removeItem(DEMO_USER_KEY);
  },

  // Update Profile
  async updateProfile(
    updates: Partial<Profile>,
    appMode: 'demo' | 'production',
    currentProfile: Profile
  ): Promise<Profile> {
    const updatedProfile: Profile = {
      ...currentProfile,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (appMode === 'production' && db && isFirebaseConfigured()) {
      await setDoc(doc(db, 'profiles', currentProfile.id), updatedProfile, { merge: true });
      if (auth?.currentUser && (updates.display_name || updates.avatar_url)) {
        await updateFirebaseAuthProfile(auth.currentUser, {
          displayName: updatedProfile.display_name,
          photoURL: updatedProfile.avatar_url,
        });
      }
    } else {
      const stored = localStorage.getItem(DEMO_USER_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.profile = updatedProfile;
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(parsed));
      }
    }

    return updatedProfile;
  },
};
