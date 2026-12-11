import type { CompletionStatus, RedemptionStatus } from './database';

export type FamilyTask = {
  id: string;
  familyId: string;
  titleHe: string;
  titleEn: string;
  icon: string | null;
  coins: number;
  isTemplate: boolean;
  assignmentId: string;
  childId: string;
  daysOfWeek: number[];
};

export type FamilyReward = {
  id: string;
  familyId: string;
  title: string;
  icon: string | null;
  cost: number;
};

export type PendingCompletionRequest = {
  kind: 'completion';
  id: string;
  childId: string;
  childName: string;
  taskTitleHe: string;
  taskTitleEn: string;
  icon: string | null;
  coins: number;
  date: string;
  createdAt: string;
  status: CompletionStatus;
};

export type PendingRedemptionRequest = {
  kind: 'redemption';
  id: string;
  childId: string;
  childName: string;
  rewardTitle: string;
  icon: string | null;
  cost: number;
  createdAt: string;
  status: RedemptionStatus;
};

export type PendingRequest = PendingCompletionRequest | PendingRedemptionRequest;

export type ChildTodayProgress = {
  childId: string;
  childName: string;
  done: number;
  total: number;
};

export type CreateTaskInput = {
  titleHe: string;
  titleEn: string;
  icon: string;
  coins: number;
  childId: string;
  daysOfWeek: number[];
};

export type UpdateTaskInput = {
  taskId: string;
  assignmentId: string;
  titleHe: string;
  titleEn: string;
  icon: string;
  coins: number;
  childId: string;
  daysOfWeek: number[];
};

export type CreateRewardInput = {
  title: string;
  icon: string;
  cost: number;
};

export type UpdateRewardInput = {
  rewardId: string;
  title: string;
  icon: string;
  cost: number;
};

export type UpdateChildInput = {
  childId: string;
  name: string;
  age: number;
  avatar: string;
};
