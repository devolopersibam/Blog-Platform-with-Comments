import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Profile } from '../types';
import { authService } from '../services/authService';
import { getAppMode, isFirebaseConfigured } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  appMode: 'demo' | 'production';
  setAppMode: (mode: 'demo' | 'production') => void;
  login: (email: string, password?: string) => Promise<void>;
  register: (email: string, displayName: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [appMode, setAppModeState] = useState<'demo' | 'production'>(() => getAppMode());

  const setAppMode = (mode: 'demo' | 'production') => {
    if (mode === 'production' && !isFirebaseConfigured()) {
      alert('Firebase credentials (API KEY, AUTH DOMAIN, PROJECT ID, APP ID) are not set in environment. Falling back to Demo Mode.');
      setAppModeState('demo');
      return;
    }
    setAppModeState(mode);
  };

  useEffect(() => {
    let isMounted = true;
    const initSession = async () => {
      setLoading(true);
      try {
        const { user: currentUser, profile: currentProfile } = await authService.getCurrentSession(appMode);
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
  }, [appMode]);

  const login = async (email: string, password?: string) => {
    setLoading(true);
    try {
      const { user: u, profile: p } = await authService.login(email, appMode, password);
      setUser(u);
      setProfile(p);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, displayName: string, password?: string) => {
    setLoading(true);
    try {
      const { user: u, profile: p } = await authService.register(email, displayName, appMode, password);
      setUser(u);
      setProfile(p);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout(appMode);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const updated = await authService.updateProfile(updates, appMode, profile);
    setProfile(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        appMode,
        setAppMode,
        login,
        register,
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
