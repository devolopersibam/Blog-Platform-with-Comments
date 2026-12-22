import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  reauthenticateWithPopup,
  linkWithPopup,
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  updatePassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
  sendEmailVerification,
  deleteUser,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { memoryCache } from '../lib/memoryCache';
import {
  clearSessionActivity,
  isSessionInactiveExpired,
  touchSessionActivity,
} from '../lib/sessionSecurity';
import { adminService } from './adminService';
import { Profile, User, UserRole } from '../types';
import { getAvatarUrl } from '../lib/media';
import {
  assertTrustedEmail,
  checkActionCooldown,
  checkAuthRateLimit,
  clearAuthRateLimit,
  recordActionCooldown,
  recordAuthFailure,
} from '../lib/emailSecurity';

export class EmailVerificationRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailVerificationRequiredError';
  }
}

export const ADMIN_EMAIL = 'sibambijali@gmail.com';

const resolveRole = (email: string, storedRole?: UserRole): UserRole => {
  if (email.trim().toLowerCase() === ADMIN_EMAIL) return 'admin';
  return storedRole === 'admin' ? 'admin' : 'author';
};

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
  email: user.email,
  display_name: displayName || user.user_metadata?.display_name || user.email.split('@')[0] || 'User',
  avatar_url: user.user_metadata?.avatar_url || getAvatarUrl(user.id),
  bio: 'Member of Blog Platform',
  role: resolveRole(user.email),
  blocked: false,
  comment_blocked: false,
  created_at: new Date().toISOString(),
});

const assertNotDeletedUser = async (fbUser: FirebaseUser): Promise<void> => {
  if (!db || !auth) return;
  const deletedSnap = await getDoc(doc(db, 'deleted_users', fbUser.uid));
  if (deletedSnap.exists()) {
    try {
      await deleteUser(fbUser);
    } catch {
      await signOut(auth);
    }
    throw new Error('This account was deleted by an administrator.');
  }
};

const fetchFirestoreProfile = async (user: User): Promise<Profile> => {
  if (!db) return buildFallbackProfile(user);
  const deletedSnap = await getDoc(doc(db, 'deleted_users', user.id));
  if (deletedSnap.exists()) {
    throw new Error('This account was deleted by an administrator.');
  }
  const profileRef = doc(db, 'profiles', user.id);
  const snap = await getDoc(profileRef);

  if (snap.exists()) {
    const data = snap.data() as Profile;
    const resolvedRole = resolveRole(user.email, data.role);
    const merged: Profile = {
      ...data,
      id: snap.id,
      email: data.email || user.email,
      role: resolvedRole,
    };

    // Ensure admin/role & email are persisted in Firestore
    if (data.role !== resolvedRole || !data.email) {
      await setDoc(
        profileRef,
        { role: resolvedRole, email: merged.email, updated_at: new Date().toISOString() },
        { merge: true }
      );
    }

    return merged;
  }

  // Auto-create missing Firestore profile doc on first login
  const created = buildFallbackProfile(user);
  await setDoc(profileRef, created, { merge: true });
  return created;
};

const ensureFirebaseReady = () => {
  if (!auth || !db || !isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Please check your .env.local variables.');
  }
};

export const authService = {
  // Get current user and profile
  async getCurrentSession(): Promise<{ user: User | null; profile: Profile | null }> {
    if (!auth || !isFirebaseConfigured()) {
      return { user: null, profile: null };
    }

    try {
      await auth.authStateReady();
      try {
        const redirectCred = await getRedirectResult(auth);
        if (redirectCred?.user) {
          const redirectUser = mapFirebaseUser(redirectCred.user);
          try {
            assertTrustedEmail(redirectUser.email);
          } catch (err) {
            await signOut(auth);
            throw err;
          }
        }
      } catch (redirectErr) {
        console.warn('Google redirect sign-in check:', redirectErr);
      }

      const fbUser = auth.currentUser;
      if (!fbUser) return { user: null, profile: null };
      if (isSessionInactiveExpired()) {
        await this.logout();
        return { user: null, profile: null };
      }
      await assertNotDeletedUser(fbUser);
      if (!fbUser.emailVerified) {
        await signOut(auth);
        return { user: null, profile: null };
      }

      const user = mapFirebaseUser(fbUser);
      const profile = await fetchFirestoreProfile(user);
      touchSessionActivity(true);
      return { user, profile };
    } catch (err) {
      console.error('Error fetching Firebase session:', err);
      return { user: null, profile: null };
    }
  },

  // Login
  async login(email: string, password: string): Promise<{ user: User; profile: Profile }> {
    ensureFirebaseReady();
    const cleanEmail = assertTrustedEmail(email);
    checkAuthRateLimit('login', cleanEmail);

    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth!, cleanEmail, password);
    } catch (err) {
      recordAuthFailure('login', cleanEmail);
      throw err;
    }

    await assertNotDeletedUser(cred.user);

    if (!cred.user.emailVerified) {
      let resent = false;
      if (checkActionCooldown('verify_email', cleanEmail)) {
        try {
          await sendEmailVerification(cred.user, {
            url: `${window.location.origin}/login?verified=1`,
          });
          recordActionCooldown('verify_email', cleanEmail);
          resent = true;
        } catch {
          // Ignore rate limit errors from Firebase
        }
      }
      await signOut(auth!);
      throw new EmailVerificationRequiredError(
        resent
          ? 'Email verification is required before signing in. We sent a fresh verification link to your inbox.'
          : 'Email verification is required before signing in. Please check your inbox (and spam folder) for your verification link.'
      );
    }

    clearAuthRateLimit('login', cleanEmail);
    const user = mapFirebaseUser(cred.user);
    const profile = await fetchFirestoreProfile(user);
    touchSessionActivity(true);
    return { user, profile };
  },

  // Register (requires email verification before account can be opened)
  async register(
    email: string,
    displayName: string,
    password: string
  ): Promise<{ user: User; profile: Profile; verificationRequired: boolean }> {
    ensureFirebaseReady();
    const cleanEmail = assertTrustedEmail(email);
    checkAuthRateLimit('register', cleanEmail);

    if (cleanEmail !== ADMIN_EMAIL) {
      const settings = await adminService.getPlatformSettings();
      if (!settings.allow_registrations) {
        throw new Error('New account registrations are currently paused by the administrator.');
      }
    }
    const cred = await createUserWithEmailAndPassword(auth!, cleanEmail, password);
    const avatarUrl = getAvatarUrl(displayName);
    await updateFirebaseAuthProfile(cred.user, {
      displayName,
      photoURL: avatarUrl,
    });

    await assertNotDeletedUser(cred.user);
    const user = mapFirebaseUser(cred.user);
    const profile: Profile = {
      id: user.id,
      email: user.email,
      display_name: displayName,
      avatar_url: avatarUrl,
      bio: 'Newly registered blogger.',
      role: resolveRole(user.email),
      blocked: false,
      comment_blocked: false,
      consent_accepted_at: new Date().toISOString(),
      consent_version: 'dpdp-2026-v1',
      created_at: new Date().toISOString(),
    };

    await setDoc(doc(db!, 'profiles', user.id), profile);
    await sendEmailVerification(cred.user, {
      url: `${window.location.origin}/login?verified=1`,
    });
    recordActionCooldown('verify_email', cleanEmail);
    await signOut(auth!);

    return { user, profile, verificationRequired: true };
  },

  // Google Sign-In
  async loginWithGoogle(): Promise<{
    user: User;
    profile: Profile;
    isNewRegistration: boolean;
  }> {
    ensureFirebaseReady();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const cred = await (async () => {
      try {
        return await signInWithPopup(auth!, provider);
      } catch (err: any) {
        if (
          err?.code === 'auth/popup-blocked' ||
          err?.code === 'auth/operation-not-supported-in-this-environment'
        ) {
          await signInWithRedirect(auth!, provider);
          throw new Error('Popup was blocked by your browser — redirecting to Google Sign-In...');
        }
        if (err?.code === 'auth/popup-closed-by-user') {
          throw new Error('Google sign-in popup was closed before completing.');
        }
        if (err?.code === 'auth/unauthorized-domain') {
          throw new Error(
            `Domain "${window.location.hostname}" is not authorized in Firebase Authentication.`
          );
        }
        if (err?.code === 'auth/network-request-failed') {
          throw new Error(
            'Network connection to Google Auth (identitytoolkit.googleapis.com) was closed. Disable any ad-blocker/VPN or try again.'
          );
        }
        throw err;
      }
    })();
    await assertNotDeletedUser(cred.user);
    const user = mapFirebaseUser(cred.user);
    try {
      assertTrustedEmail(user.email);
    } catch (err) {
      await signOut(auth!);
      throw err;
    }

    const profileRef = doc(db!, 'profiles', user.id);
    const snap = await getDoc(profileRef);

    if (snap.exists()) {
      const profile = await fetchFirestoreProfile(user);
      touchSessionActivity(true);
      return { user, profile, isNewRegistration: false };
    }

    // Not yet registered in Firestore `profiles`: return auto-filled Google info for popup
    const draftProfile: Profile = {
      id: user.id,
      email: user.email,
      display_name: cred.user.displayName || user.email.split('@')[0] || 'Journal Author',
      avatar_url: cred.user.photoURL || getAvatarUrl(user.id),
      bio: 'Member of Journal',
      role: resolveRole(user.email),
      blocked: false,
      comment_blocked: false,
      created_at: new Date().toISOString(),
    };

    return { user, profile: draftProfile, isNewRegistration: true };
  },

  // Complete registration for first-time Google Sign-In user (no password required)
  async completeGoogleRegistration(
    user: User,
    displayName: string,
    avatarUrl: string,
    bio: string
  ): Promise<Profile> {
    ensureFirebaseReady();
    const cleanName = displayName.trim() || user.email.split('@')[0] || 'Journal Author';
    const cleanAvatar = avatarUrl.trim() || getAvatarUrl(cleanName);

    if (auth?.currentUser) {
      await updateFirebaseAuthProfile(auth.currentUser, {
        displayName: cleanName,
        photoURL: cleanAvatar,
      });
    }

    const profile: Profile = {
      id: user.id,
      email: user.email,
      display_name: cleanName,
      avatar_url: cleanAvatar,
      bio: bio.trim() || 'Member of Journal',
      role: resolveRole(user.email),
      blocked: false,
      comment_blocked: false,
      consent_accepted_at: new Date().toISOString(),
      consent_version: 'dpdp-2026-v1',
      created_at: new Date().toISOString(),
    };

    await setDoc(doc(db!, 'profiles', user.id), profile, { merge: true });
    touchSessionActivity(true);
    return profile;
  },

  // Check if current Firebase Auth user has Email/Password provider linked
  hasPasswordProvider(): boolean {
    if (!auth?.currentUser) return false;
    return auth.currentUser.providerData.some((p) => p.providerId === 'password');
  },

  // Set (for Google-only users) or Update password (requires current password)
  async setOrUpdatePassword(newPassword: string, currentPassword?: string): Promise<void> {
    ensureFirebaseReady();
    const fbUser = auth?.currentUser;
    if (!fbUser || !fbUser.email) {
      throw new Error('You must be signed in to update your password.');
    }

    if (this.hasPasswordProvider()) {
      if (!currentPassword) {
        throw new Error('Please enter your current password.');
      }
      try {
        const credential = EmailAuthProvider.credential(fbUser.email, currentPassword);
        await reauthenticateWithCredential(fbUser, credential);
      } catch (err: any) {
        if (err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
          throw new Error('Current password is incorrect.');
        }
        throw err;
      }
      await updatePassword(fbUser, newPassword);
    } else {
      const credential = EmailAuthProvider.credential(fbUser.email, newPassword);
      await linkWithCredential(fbUser, credential);
    }
  },

  // Send password reset email
  async sendPasswordReset(email: string): Promise<void> {
    ensureFirebaseReady();
    const cleanEmail = assertTrustedEmail(email);
    if (!checkActionCooldown('reset', cleanEmail)) {
      throw new Error('Please wait 60 seconds before requesting another password reset email.');
    }
    await sendPasswordResetEmail(auth!, cleanEmail);
    recordActionCooldown('reset', cleanEmail);
  },

  // Verify Firebase password reset oobCode from Action URL
  async verifyResetCode(oobCode: string): Promise<string> {
    ensureFirebaseReady();
    return await verifyPasswordResetCode(auth!, oobCode);
  },

  // Confirm Firebase password reset with oobCode and new password
  async confirmResetPassword(oobCode: string, newPassword: string): Promise<void> {
    ensureFirebaseReady();
    await confirmPasswordReset(auth!, oobCode, newPassword);
  },

  // Apply Firebase email action code (e.g., verifyEmail)
  async applyEmailActionCode(oobCode: string): Promise<void> {
    ensureFirebaseReady();
    await applyActionCode(auth!, oobCode);
  },

  // Logout
  async logout(): Promise<void> {
    memoryCache.clear();
    clearSessionActivity();
    if (auth && isFirebaseConfigured()) {
      await signOut(auth);
    }
  },

  // Update Profile
  async updateProfile(updates: Partial<Profile>, currentProfile: Profile): Promise<Profile> {
    ensureFirebaseReady();
    const safeRole = resolveRole(currentProfile.email || '', currentProfile.role);
    const updatedProfile: Profile = {
      ...currentProfile,
      ...updates,
      role: safeRole,
      updated_at: new Date().toISOString(),
    };

    await setDoc(doc(db!, 'profiles', currentProfile.id), updatedProfile, { merge: true });
    memoryCache.invalidate(`profile:${currentProfile.id}`);
    memoryCache.invalidate('posts:');
    if (auth?.currentUser && (updates.display_name || updates.avatar_url)) {
      await updateFirebaseAuthProfile(auth.currentUser, {
        displayName: updatedProfile.display_name,
        photoURL: updatedProfile.avatar_url,
      });
    }

    return updatedProfile;
  },

  // Return last known Google profile photo URL if available on current Firebase Auth user
  getLastGooglePhotoUrl(): string | null {
    const fbUser = auth?.currentUser;
    if (!fbUser) return null;
    const googleProvider = fbUser.providerData.find((p) => p.providerId === 'google.com');
    return googleProvider?.photoURL || (fbUser.photoURL?.includes('googleusercontent.com') ? fbUser.photoURL : null);
  },

  // Fetch latest Google profile photo (reauthenticates or links Google, falling back to last Google photo)
  async fetchGoogleProfilePhoto(): Promise<string> {
    ensureFirebaseReady();
    const fbUser = auth?.currentUser;
    if (!fbUser) {
      throw new Error('You must be signed in to fetch your Google profile photo.');
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const hasGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');

    try {
      const cred = hasGoogle
        ? await reauthenticateWithPopup(fbUser, provider)
        : await linkWithPopup(fbUser, provider);
      await cred.user.reload();
      const googleData = cred.user.providerData.find((p) => p.providerId === 'google.com');
      const photo = googleData?.photoURL || cred.user.photoURL;
      if (!photo) {
        throw new Error('No profile photo found on this Google account.');
      }
      return photo;
    } catch (err) {
      const lastPhoto = this.getLastGooglePhotoUrl();
      if (lastPhoto) return lastPhoto;
      throw err;
    }
  },

  // Fetch public profile by user ID
  async getProfileById(userId: string): Promise<Profile | null> {
    if (!db || !isFirebaseConfigured()) return null;
    try {
      const snap = await getDoc(doc(db, 'profiles', userId));
      if (!snap.exists()) return null;
      return { id: snap.id, ...snap.data() } as Profile;
    } catch {
      return null;
    }
  },
};
