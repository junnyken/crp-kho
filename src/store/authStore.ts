import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  initializeSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,

  login: async (email, password) => {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      console.error('Login error:', error);
      return false;
    }
    
    // Fetch user details from our users table
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (userData) {
      set({ user: userData as User, isAuthenticated: true });
      return true;
    }
    return false;
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, isAuthenticated: false });
  },

  initializeSession: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();
      if (userData) {
        set({ user: userData as User, isAuthenticated: true });
      }
    }

    // Listen to changes
    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!newSession?.user) {
        set({ user: null, isAuthenticated: false });
      } else {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', newSession.user.id)
          .single();
        if (userData) {
          set({ user: userData as User, isAuthenticated: true });
        }
      }
    });
  },
}));
