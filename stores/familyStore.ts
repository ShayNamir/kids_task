import { create } from 'zustand';

import { familyApi } from '../lib/familyApi';
import type { FamilyProfile, ParentProfile } from '../types/models';

type FamilyState = {
  family: FamilyProfile | null;
  parent: ParentProfile | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setOnboardingComplete: () => void;
};

export const useFamilyStore = create<FamilyState>((set, get) => ({
  family: null,
  parent: null,
  loading: false,
  error: null,

  refresh: async () => {
    set({ loading: true, error: null });
    try {
      const [parent, family] = await Promise.all([
        familyApi.loadParent(),
        familyApi.loadFamily(),
      ]);
      set({ parent, family, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'family_load_failed',
      });
    }
  },

  setOnboardingComplete: () => {
    const parent = get().parent;
    if (!parent) {
      return;
    }
    set({ parent: { ...parent, onboardingComplete: true } });
  },
}));
