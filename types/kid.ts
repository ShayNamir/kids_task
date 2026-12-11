import type { CompletionStatus } from './database';

export type KidTaskStatus = 'todo' | 'pending' | 'approved';

export type KidTodayTask = {
  assignmentId: string;
  taskId: string;
  titleHe: string;
  titleEn: string;
  icon: string;
  coins: number;
  status: KidTaskStatus;
  completionId?: string;
};

export type KidReward = {
  id: string;
  titleHe: string;
  titleEn: string;
  icon: string;
  cost: number;
};

export type KidRedemption = {
  id: string;
  rewardId: string;
  childId: string;
  status: 'requested' | 'fulfilled' | 'declined';
};

export type KidRealtimeHandlers = {
  onChildCoins?: (childId: string, coins: number) => void;
  onPetUpdate?: (
    childId: string,
    pet: {
      happiness: number;
      hunger: number;
      stage: number;
      lastActive: string | null;
    },
  ) => void;
  onCompletionChange?: () => void;
};

export type { CompletionStatus };
