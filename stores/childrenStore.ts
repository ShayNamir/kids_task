import { create } from 'zustand';

import { familyApi } from '../lib/familyApi';
import type { ChildProfile } from '../types/models';

type ChildrenState = {
  children: ChildProfile[];
  activeChildId: string | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setActiveChild: (childId: string | null) => void;
};

export const useChildrenStore = create<ChildrenState>((set) => ({
  children: [],
  activeChildId: null,
  loading: false,
  error: null,

  refresh: async () => {
    set({ loading: true, error: null });
    try {
      const children = await familyApi.loadChildren();
      set({ children, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'children_load_failed',
      });
    }
  },

  setActiveChild: (childId) => set({ activeChildId: childId }),
}));
