import { create } from 'zustand';

import { familyApi } from '../lib/familyApi';
import type { SessionUser } from '../types/models';

type AuthState = {
  user: SessionUser | null;
  booting: boolean;
  busy: boolean;
  error: string | null;
  parentUnlocked: boolean;
  hydrate: () => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  unlockParent: () => void;
  lockParent: () => void;
  clearError: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  booting: true,
  busy: false,
  error: null,
  parentUnlocked: false,

  hydrate: async () => {
    set({ booting: true, error: null });
    try {
      const user = await familyApi.getSession();
      set({ user, booting: false });
    } catch (error) {
      set({
        user: null,
        booting: false,
        error: error instanceof Error ? error.message : 'hydrate_failed',
      });
    }
  },

  signUp: async (email, password, displayName) => {
    set({ busy: true, error: null });
    try {
      const { user } = await familyApi.signUp(email, password, displayName);
      set({ user, busy: false, parentUnlocked: false });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'sign_up_failed',
      });
      throw error;
    }
  },

  signIn: async (email, password) => {
    set({ busy: true, error: null });
    try {
      const { user } = await familyApi.signIn(email, password);
      set({ user, busy: false, parentUnlocked: false });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'sign_in_failed',
      });
      throw error;
    }
  },

  signOut: async () => {
    set({ busy: true, error: null });
    try {
      await familyApi.signOut();
      set({ user: null, busy: false, parentUnlocked: false });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'sign_out_failed',
      });
      throw error;
    }
  },

  unlockParent: () => set({ parentUnlocked: true }),
  lockParent: () => set({ parentUnlocked: false }),
  clearError: () => set({ error: null }),
}));
