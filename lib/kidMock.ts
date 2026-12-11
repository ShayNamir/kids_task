import AsyncStorage from '@react-native-async-storage/async-storage';

import { rewardTemplates } from '../data/rewardTemplates';
import { taskTemplates } from '../data/taskTemplates';
import type { KidRedemption, KidReward, KidTodayTask } from '../types/kid';
import { mockBackend } from './mockBackend';

const STORAGE_KEY = 'kids-task.kid-mock.v1';

type MockAssignment = {
  id: string;
  childId: string;
  templateId: string;
  daysOfWeek: number[];
};

type MockCompletion = {
  id: string;
  assignmentId: string;
  date: string;
  status: 'pending' | 'approved' | 'returned';
};

type MockRewardRow = {
  id: string;
  templateId: string;
  familyId: string;
};

type KidMockDb = {
  assignments: MockAssignment[];
  completions: MockCompletion[];
  rewards: MockRewardRow[];
  redemptions: KidRedemption[];
};

type Listener = () => void;

const empty = (): KidMockDb => ({
  assignments: [],
  completions: [],
  rewards: [],
  redemptions: [],
});

let memory = empty();
let loaded = false;
const listeners = new Set<Listener>();

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

async function ensureLoaded(): Promise<void> {
  if (loaded) {
    return;
  }
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  memory = raw ? (JSON.parse(raw) as KidMockDb) : empty();
  loaded = true;
}

async function persist(notify = true): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  if (notify) {
    listeners.forEach((listener) => listener());
  }
}

export function subscribeKidMock(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function ensureAssignments(childId: string): Promise<void> {
  await ensureLoaded();
  if (memory.assignments.some((row) => row.childId === childId)) {
    return;
  }
  const seedIds = await mockBackend.getSeedTaskIds();
  const templates =
    seedIds.length > 0
      ? taskTemplates.filter((task) => seedIds.includes(task.id))
      : taskTemplates.slice(0, 5);
  const days = [0, 1, 2, 3, 4, 5, 6];
  for (const template of templates) {
    memory.assignments.push({
      id: id('asg'),
      childId,
      templateId: template.id,
      daysOfWeek: days,
    });
  }
  await persist(false);
}

async function ensureRewards(familyId: string): Promise<void> {
  await ensureLoaded();
  if (memory.rewards.some((row) => row.familyId === familyId)) {
    return;
  }
  for (const template of rewardTemplates) {
    memory.rewards.push({
      id: id('rew'),
      templateId: template.id,
      familyId,
    });
  }
  await persist(false);
}

export const kidMock = {
  async getTodayTasks(childId: string): Promise<KidTodayTask[]> {
    await ensureAssignments(childId);
    const weekday = new Date().getDay();
    const date = todayIso();
    const rows = memory.assignments.filter(
      (row) => row.childId === childId && row.daysOfWeek.includes(weekday),
    );

    return rows.map((row) => {
      const template = taskTemplates.find((task) => task.id === row.templateId);
      const completion = memory.completions.find(
        (item) => item.assignmentId === row.id && item.date === date,
      );
      let status: KidTodayTask['status'] = 'todo';
      if (completion?.status === 'pending') {
        status = 'pending';
      } else if (completion?.status === 'approved') {
        status = 'approved';
      }
      return {
        assignmentId: row.id,
        taskId: row.templateId,
        titleHe: template?.title.he ?? row.templateId,
        titleEn: template?.title.en ?? row.templateId,
        icon: template?.icon ?? 'Star',
        coins: template?.coins ?? 5,
        status,
        completionId: completion?.id,
      };
    });
  },

  async submitCompletion(assignmentId: string): Promise<string> {
    await ensureLoaded();
    const date = todayIso();
    const existing = memory.completions.find(
      (row) => row.assignmentId === assignmentId && row.date === date,
    );
    if (existing) {
      return existing.id;
    }
    const completionId = id('cmp');
    memory.completions.push({
      id: completionId,
      assignmentId,
      date,
      status: 'pending',
    });

    const assignment = memory.assignments.find((row) => row.id === assignmentId);
    if (assignment) {
      const children = await mockBackend.getChildren();
      const child = children.find((item) => item.id === assignment.childId);
      if (child?.pet) {
        await mockBackend.updateChild(child.id, {
          pet: {
            ...child.pet,
            happiness: Math.min(100, child.pet.happiness + 5),
            hunger: Math.min(100, child.pet.hunger + 3),
          },
        });
      }
    }

    await persist();
    return completionId;
  },

  async getRewards(familyId: string): Promise<KidReward[]> {
    await ensureRewards(familyId);
    return memory.rewards
      .filter((row) => row.familyId === familyId)
      .map((row) => {
        const template = rewardTemplates.find((item) => item.id === row.templateId);
        return {
          id: row.id,
          titleHe: template?.title.he ?? row.templateId,
          titleEn: template?.title.en ?? row.templateId,
          icon: template?.icon ?? 'Gift',
          cost: template?.cost ?? 50,
        };
      });
  },

  async requestRedemption(rewardId: string, childId: string): Promise<string> {
    await ensureLoaded();
    const redemptionId = id('rdm');
    memory.redemptions.push({
      id: redemptionId,
      rewardId,
      childId,
      status: 'requested',
    });
    await persist();
    return redemptionId;
  },

  async getRequestedRewardIds(childId: string): Promise<string[]> {
    await ensureLoaded();
    return memory.redemptions
      .filter((row) => row.childId === childId && row.status === 'requested')
      .map((row) => row.rewardId);
  },

  async approveLatestPending(childId: string): Promise<void> {
    await ensureLoaded();
    const date = todayIso();
    const assignmentIds = memory.assignments
      .filter((row) => row.childId === childId)
      .map((row) => row.id);
    const pending = memory.completions.find(
      (row) =>
        assignmentIds.includes(row.assignmentId) &&
        row.date === date &&
        row.status === 'pending',
    );
    if (!pending) {
      return;
    }
    pending.status = 'approved';
    const children = await mockBackend.getChildren();
    const child = children.find((item) => item.id === childId);
    const assignment = memory.assignments.find((row) => row.id === pending.assignmentId);
    const template = taskTemplates.find((task) => task.id === assignment?.templateId);
    if (child && template) {
      const pet = child.pet
        ? {
            ...child.pet,
            happiness: Math.min(100, child.pet.happiness + 10),
            stage:
              child.pet.stage < 3 && child.pet.happiness + 10 >= 90
                ? child.pet.stage + 1
                : child.pet.stage,
          }
        : child.pet;
      await mockBackend.updateChild(childId, {
        coins: child.coins + template.coins,
        pet,
      });
    }
    await persist();
  },
};
