import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Profile, User } from '../types';
import { DEMO_USER } from '../data/demoData';

const DEMO_USER_KEY = 'blog_demo_current_user';

export const authService = {
  // Get current user and profile
  async getCurrentSession(appMode: 'demo' | 'production'): Promise<{ user: User | null; profile: Profile | null }> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session?.user) return { user: null, profile: null };

        const user: User = {
          id: session.user.id,
          email: session.user.email || '',
          user_metadata: session.user.user_metadata,
        };

        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        return {
          user,
          profile: profile || {
            id: user.id,
            display_name: user.user_metadata?.display_name || user.email.split('@')[0],
            avatar_url: user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
            bio: 'Member of Blog Platform',
            created_at: new Date().toISOString(),
          },
        };
      } catch (err) {
        console.error('Error fetching Supabase session:', err);
        return { user: null, profile: null };
      }
    }

    // Demo Mode session handling
    const stored = localStorage.getItem(DEMO_USER_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return { user: parsed.user, profile: parsed.profile };
      } catch (e) {
        localStorage.removeItem(DEMO_USER_KEY);
      }
    }
    return { user: null, profile: null };
  },

  // Login
  async login(email: string, appMode: 'demo' | 'production'): Promise<{ user: User; profile: Profile }> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: 'password123', // Standard demo password or user password
      });
      if (error || !data.user) throw new Error(error?.message || 'Login failed');

      const user: User = {
        id: data.user.id,
        email: data.user.email || '',
        user_metadata: data.user.user_metadata,
      };

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      const userProfile: Profile = profile || {
        id: user.id,
        display_name: user.user_metadata?.display_name || user.email.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
        bio: 'Member of Blog Platform',
        created_at: new Date().toISOString(),
      };

      return { user, profile: userProfile };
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
  async register(email: string, displayName: string, appMode: 'demo' | 'production'): Promise<{ user: User; profile: Profile }> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: 'password123',
        options: {
          data: {
            display_name: displayName,
          },
        },
      });

      if (error || !data.user) throw new Error(error?.message || 'Registration failed');

      const user: User = {
        id: data.user.id,
        email: data.user.email || '',
        user_metadata: data.user.user_metadata,
      };

      const profile: Profile = {
        id: user.id,
        display_name: displayName,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`,
        bio: 'Newly registered blogger.',
        created_at: new Date().toISOString(),
      };

      // Upsert profile in Supabase
      await supabase.from('profiles').upsert(profile);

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
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(DEMO_USER_KEY);
  },

  // Update Profile
  async updateProfile(updates: Partial<Profile>, appMode: 'demo' | 'production', currentProfile: Profile): Promise<Profile> {
    const updatedProfile: Profile = {
      ...currentProfile,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { error } = await supabase
        .from('profiles')
        .upsert(updatedProfile);
      if (error) throw new Error(error.message);
    } else {
      const stored = localStorage.getItem(DEMO_USER_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.profile = updatedProfile;
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(parsed));
      }
    }

    return updatedProfile;
  }
};
