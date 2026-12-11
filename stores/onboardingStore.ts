import { create } from 'zustand';

import type { ChildAvatar, PetType } from '../types/models';

type OnboardingDraft = {
  displayName: string;
  email: string;
  password: string;
  familyName: string;
  pin: string;
  childName: string;
  childAge: number;
  childAvatar: ChildAvatar;
  petType: PetType;
  petName: string;
  selectedTaskIds: string[];
};

type OnboardingState = OnboardingDraft & {
  setAccount: (value: Partial<Pick<OnboardingDraft, 'displayName' | 'email' | 'password' | 'familyName' | 'pin'>>) => void;
  setChild: (value: Partial<Pick<OnboardingDraft, 'childName' | 'childAge' | 'childAvatar'>>) => void;
  setPet: (value: Partial<Pick<OnboardingDraft, 'petType' | 'petName'>>) => void;
  toggleTask: (taskId: string) => void;
  reset: () => void;
};

const initial: OnboardingDraft = {
  displayName: '',
  email: '',
  password: '',
  familyName: '',
  pin: '',
  childName: '',
  childAge: 6,
  childAvatar: 'fox',
  petType: 'bunny',
  petName: '',
  selectedTaskIds: [],
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  ...initial,

  setAccount: (value) => set(value),
  setChild: (value) => set(value),
  setPet: (value) => set(value),

  toggleTask: (taskId) => {
    const selected = get().selectedTaskIds;
    if (selected.includes(taskId)) {
      set({ selectedTaskIds: selected.filter((id) => id !== taskId) });
      return;
    }
    if (selected.length >= 3) {
      return;
    }
    set({ selectedTaskIds: [...selected, taskId] });
  },

  reset: () => set(initial),
}));
