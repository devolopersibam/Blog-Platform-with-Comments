import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Profile } from '../types';
import { authService } from '../services/authService';
import { isSessionInactiveExpired, touchSessionActivity } from '../lib/sessionSecurity';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    displayName: string,
    password: string
  ) => Promise<{ verificationRequired: boolean }>;
  loginWithGoogle: () => Promise<{ user: User; profile: Profile; isNewRegistration: boolean }>;
  completeGoogleRegistration: (
    user: User,
    displayName: string,
    avatarUrl: string,
    bio: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const initSession = async () => {
      setLoading(true);
      try {
        const { user: currentUser, profile: currentProfile } = await authService.getCurrentSession();
        if (isMounted) {
          setUser(currentUser);
          setProfile(currentProfile);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // Enforce 10-day inactivity session expiration and track active usage
  useEffect(() => {
    if (!user) return;

    const checkExpiryOrTouch = () => {
      if (isSessionInactiveExpired()) {
        void authService.logout().finally(() => {
          setUser(null);
          setProfile(null);
        });
        return;
      }
      touchSessionActivity();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkExpiryOrTouch();
      }
    };

    window.addEventListener('pointerdown', checkExpiryOrTouch, { passive: true });
    window.addEventListener('keydown', checkExpiryOrTouch, { passive: true });
    window.addEventListener('scroll', checkExpiryOrTouch, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    const intervalId = window.setInterval(checkExpiryOrTouch, 5 * 60_000);

    return () => {
      window.removeEventListener('pointerdown', checkExpiryOrTouch);
      window.removeEventListener('keydown', checkExpiryOrTouch);
      window.removeEventListener('scroll', checkExpiryOrTouch);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(intervalId);
    };
  }, [user]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { user: u, profile: p } = await authService.login(email, password);
      setUser(u);
      setProfile(p);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, displayName: string, password: string) => {
    setLoading(true);
    try {
      const { user: u, profile: p, verificationRequired } = await authService.register(
        email,
        displayName,
        password
      );
      if (!verificationRequired) {
        setUser(u);
        setProfile(p);
      } else {
        setUser(null);
        setProfile(null);
      }
      return { verificationRequired };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    const result = await authService.loginWithGoogle();
    if (!result.isNewRegistration) {
      setUser(result.user);
      setProfile(result.profile);
    }
    return result;
  };

  const completeGoogleRegistration = async (
    googleUser: User,
    displayName: string,
    avatarUrl: string,
    bio: string
  ) => {
    setLoading(true);
    try {
      const createdProfile = await authService.completeGoogleRegistration(
        googleUser,
        displayName,
        avatarUrl,
        bio
      );
      setUser(googleUser);
      setProfile(createdProfile);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const updated = await authService.updateProfile(updates, profile);
    setProfile(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin: profile?.role === 'admin',
        loading,
        login,
        register,
        loginWithGoogle,
        completeGoogleRegistration,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
