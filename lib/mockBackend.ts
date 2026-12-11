import AsyncStorage from '@react-native-async-storage/async-storage';

import { getTaskTemplate } from '../data/taskTemplates';
import type {
  ChildAvatar,
  ChildProfile,
  FamilyProfile,
  ParentProfile,
  PetType,
  SessionUser,
} from '../types/models';
import type {
  ChildTodayProgress,
  CreateRewardInput,
  CreateTaskInput,
  FamilyReward,
  FamilyTask,
  PendingRequest,
  UpdateChildInput,
  UpdateRewardInput,
  UpdateTaskInput,
} from '../types/parent';
import { hashPin } from '../utils/pin';
import { applyApprovalToPet, applyDailyDecayToPet } from './petLogic';

const STORAGE_KEY = 'kids-task.mock.v2';
const LEGACY_STORAGE_KEY = 'kids-task.mock.v1';

type MockTask = {
  id: string;
  familyId: string;
  titleHe: string;
  titleEn: string;
  icon: string | null;
  coins: number;
  isTemplate: boolean;
};

type MockAssignment = {
  id: string;
  taskId: string;
  childId: string;
  daysOfWeek: number[];
};

type MockCompletion = {
  id: string;
  assignmentId: string;
  date: string;
  status: 'pending' | 'approved' | 'returned';
  createdAt: string;
};

type MockReward = {
  id: string;
  familyId: string;
  title: string;
  icon: string | null;
  cost: number;
};

type MockRedemption = {
  id: string;
  rewardId: string;
  childId: string;
  status: 'requested' | 'fulfilled' | 'declined';
  createdAt: string;
};

type MockDb = {
  user: SessionUser | null;
  password: string | null;
  parent: ParentProfile | null;
  family: FamilyProfile | null;
  pinHash: string | null;
  children: ChildProfile[];
  seedTaskIds: string[];
  tasks: MockTask[];
  assignments: MockAssignment[];
  completions: MockCompletion[];
  rewards: MockReward[];
  redemptions: MockRedemption[];
};

const emptyDb = (): MockDb => ({
  user: null,
  password: null,
  parent: null,
  family: null,
  pinHash: null,
  children: [],
  seedTaskIds: [],
  tasks: [],
  assignments: [],
  completions: [],
  rewards: [],
  redemptions: [],
});

let memory: MockDb = emptyDb();
let loaded = false;
const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function weekday(): number {
  return new Date().getDay();
}

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeDb(raw: Partial<MockDb> | null): MockDb {
  const base = emptyDb();
  if (!raw) {
    return base;
  }
  return {
    ...base,
    ...raw,
    tasks: raw.tasks ?? [],
    assignments: raw.assignments ?? [],
    completions: raw.completions ?? [],
    rewards: raw.rewards ?? [],
    redemptions: raw.redemptions ?? [],
    children: raw.children ?? [],
    seedTaskIds: raw.seedTaskIds ?? [],
  };
}

async function ensureLoaded(): Promise<void> {
  if (loaded) {
    return;
  }
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) {
    memory = normalizeDb(JSON.parse(raw) as Partial<MockDb>);
  } else {
    const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    memory = normalizeDb(legacy ? (JSON.parse(legacy) as Partial<MockDb>) : null);
  }
  loaded = true;
}

async function persist(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  emitChange();
}

function materializeSeedTasks(): void {
  if (!memory.family || memory.children.length === 0 || memory.seedTaskIds.length === 0) {
    return;
  }
  if (memory.tasks.length > 0) {
    return;
  }
  const firstChild = memory.children[0];
  if (!firstChild) {
    return;
  }
  const childId = firstChild.id;
  for (const templateId of memory.seedTaskIds) {
    const template = getTaskTemplate(templateId);
    if (!template) {
      continue;
    }
    const taskId = id('task');
    memory.tasks.push({
      id: taskId,
      familyId: memory.family.id,
      titleHe: template.title.he,
      titleEn: template.title.en,
      icon: template.icon,
      coins: template.coins,
      isTemplate: true,
    });
    memory.assignments.push({
      id: id('assign'),
      taskId,
      childId,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    });
  }
  // Seed one pending completion so parent dashboard has something to approve.
  const firstAssignment = memory.assignments[0];
  if (firstAssignment) {
    memory.completions.push({
      id: id('completion'),
      assignmentId: firstAssignment.id,
      date: todayIso(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }
}

function toFamilyTask(task: MockTask, assignment: MockAssignment): FamilyTask {
  return {
    id: task.id,
    familyId: task.familyId,
    titleHe: task.titleHe,
    titleEn: task.titleEn,
    icon: task.icon,
    coins: task.coins,
    isTemplate: task.isTemplate,
    assignmentId: assignment.id,
    childId: assignment.childId,
    daysOfWeek: assignment.daysOfWeek,
  };
}

export const mockBackend = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async reset(): Promise<void> {
    memory = emptyDb();
    loaded = true;
    await persist();
  },

  async getSession(): Promise<SessionUser | null> {
    await ensureLoaded();
    return memory.user;
  },

  async signUp(email: string, password: string, displayName: string): Promise<SessionUser> {
    await ensureLoaded();
    if (memory.user) {
      throw new Error('Already signed in');
    }
    const user = { id: id('user'), email: email.trim().toLowerCase() };
    memory.user = user;
    memory.password = password;
    memory.parent = {
      id: user.id,
      familyId: '',
      displayName: displayName.trim(),
      email: user.email,
      onboardingComplete: false,
    };
    await persist();
    return user;
  },

  async signIn(email: string, password: string): Promise<SessionUser> {
    await ensureLoaded();
    if (
      !memory.user ||
      memory.user.email !== email.trim().toLowerCase() ||
      memory.password !== password
    ) {
      throw new Error('Invalid credentials');
    }
    return memory.user;
  },

  async signOut(): Promise<void> {
    await ensureLoaded();
    await AsyncStorage.setItem(`${STORAGE_KEY}.signedOut`, '1');
  },

  async isSignedOut(): Promise<boolean> {
    return (await AsyncStorage.getItem(`${STORAGE_KEY}.signedOut`)) === '1';
  },

  async clearSignedOut(): Promise<void> {
    await AsyncStorage.removeItem(`${STORAGE_KEY}.signedOut`);
  },

  async createFamily(familyName: string, displayName: string, pinHash: string): Promise<string> {
    await ensureLoaded();
    if (!memory.user || !memory.parent) {
      throw new Error('Not authenticated');
    }
    const familyId = id('family');
    memory.family = { id: familyId, name: familyName, plan: 'free' };
    memory.pinHash = pinHash;
    memory.parent = {
      ...memory.parent,
      familyId,
      displayName,
    };
    await persist();
    return familyId;
  },

  async createChildWithPet(args: {
    name: string;
    age: number;
    avatar: ChildAvatar;
    petType: PetType;
    petName: string;
  }): Promise<string> {
    await ensureLoaded();
    if (!memory.family) {
      throw new Error('No family');
    }
    const childId = id('child');
    const petId = id('pet');
    memory.children.push({
      id: childId,
      familyId: memory.family.id,
      name: args.name,
      age: args.age,
      avatar: args.avatar,
      coins: 0,
      pet: {
        id: petId,
        childId,
        type: args.petType,
        name: args.petName,
        stage: 1,
        happiness: 80,
        hunger: 80,
        activeDays: 0,
        lastActive: null,
      },
    });
    await persist();
    return childId;
  },

  async setSeedTasks(taskIds: string[]): Promise<void> {
    await ensureLoaded();
    memory.seedTaskIds = taskIds;
    if (memory.parent) {
      memory.parent = { ...memory.parent, onboardingComplete: true };
    }
    materializeSeedTasks();
    await persist();
  },

  async verifyPin(userId: string, pin: string): Promise<boolean> {
    await ensureLoaded();
    if (!memory.pinHash) {
      return false;
    }
    const hashed = await hashPin(pin, userId);
    return hashed === memory.pinHash;
  },

  async setPin(userId: string, pin: string): Promise<void> {
    await ensureLoaded();
    memory.pinHash = await hashPin(pin, userId);
    await persist();
  },

  async getParent(): Promise<ParentProfile | null> {
    await ensureLoaded();
    return memory.parent;
  },

  async getFamily(): Promise<FamilyProfile | null> {
    await ensureLoaded();
    return memory.family;
  },

  async getChildren(): Promise<ChildProfile[]> {
    await ensureLoaded();
    materializeSeedTasks();
    return memory.children;
  },

  async getSeedTaskIds(): Promise<string[]> {
    await ensureLoaded();
    return memory.seedTaskIds;
  },

  async updateChild(
    childId: string,
    patch: Partial<Pick<ChildProfile, 'coins' | 'pet' | 'name' | 'age' | 'avatar'>>,
  ): Promise<ChildProfile | null> {
    await ensureLoaded();
    const index = memory.children.findIndex((child) => child.id === childId);
    if (index < 0) {
      return null;
    }
    const current = memory.children[index];
    if (!current) {
      return null;
    }
    const next: ChildProfile = {
      ...current,
      ...patch,
      pet: patch.pet === undefined ? current.pet : patch.pet,
    };
    memory.children[index] = next;
    await persist();
    return next;
  },

  async updateChildProfile(input: UpdateChildInput): Promise<void> {
    await this.updateChild(input.childId, {
      name: input.name.trim(),
      age: input.age,
      avatar: input.avatar as ChildAvatar,
    });
  },

  async deleteChild(childId: string): Promise<void> {
    await ensureLoaded();
    const assignmentIds = memory.assignments
      .filter((assignment) => assignment.childId === childId)
      .map((assignment) => assignment.id);
    memory.children = memory.children.filter((child) => child.id !== childId);
    memory.assignments = memory.assignments.filter((assignment) => assignment.childId !== childId);
    memory.completions = memory.completions.filter(
      (completion) => !assignmentIds.includes(completion.assignmentId),
    );
    memory.redemptions = memory.redemptions.filter((redemption) => redemption.childId !== childId);
    await persist();
  },

  async listTasks(): Promise<FamilyTask[]> {
    await ensureLoaded();
    materializeSeedTasks();
    const result: FamilyTask[] = [];
    for (const assignment of memory.assignments) {
      const task = memory.tasks.find((row) => row.id === assignment.taskId);
      if (task) {
        result.push(toFamilyTask(task, assignment));
      }
    }
    return result;
  },

  async createTask(input: CreateTaskInput): Promise<string> {
    await ensureLoaded();
    if (!memory.family) {
      throw new Error('No family');
    }
    const taskId = id('task');
    memory.tasks.push({
      id: taskId,
      familyId: memory.family.id,
      titleHe: input.titleHe.trim(),
      titleEn: input.titleEn.trim(),
      icon: input.icon,
      coins: input.coins,
      isTemplate: false,
    });
    memory.assignments.push({
      id: id('assign'),
      taskId,
      childId: input.childId,
      daysOfWeek: [...input.daysOfWeek].sort((a, b) => a - b),
    });
    await persist();
    return taskId;
  },

  async updateTask(input: UpdateTaskInput): Promise<void> {
    await ensureLoaded();
    memory.tasks = memory.tasks.map((task) =>
      task.id === input.taskId
        ? {
            ...task,
            titleHe: input.titleHe.trim(),
            titleEn: input.titleEn.trim(),
            icon: input.icon,
            coins: input.coins,
          }
        : task,
    );
    memory.assignments = memory.assignments.map((assignment) =>
      assignment.id === input.assignmentId
        ? {
            ...assignment,
            childId: input.childId,
            daysOfWeek: [...input.daysOfWeek].sort((a, b) => a - b),
          }
        : assignment,
    );
    await persist();
  },

  async deleteTask(taskId: string): Promise<void> {
    await ensureLoaded();
    const assignmentIds = memory.assignments
      .filter((assignment) => assignment.taskId === taskId)
      .map((assignment) => assignment.id);
    memory.tasks = memory.tasks.filter((task) => task.id !== taskId);
    memory.assignments = memory.assignments.filter((assignment) => assignment.taskId !== taskId);
    memory.completions = memory.completions.filter(
      (completion) => !assignmentIds.includes(completion.assignmentId),
    );
    await persist();
  },

  async listRewards(): Promise<FamilyReward[]> {
    await ensureLoaded();
    return memory.rewards.map((reward) => ({
      id: reward.id,
      familyId: reward.familyId,
      title: reward.title,
      icon: reward.icon,
      cost: reward.cost,
    }));
  },

  async createReward(input: CreateRewardInput): Promise<string> {
    await ensureLoaded();
    if (!memory.family) {
      throw new Error('No family');
    }
    const rewardId = id('reward');
    memory.rewards.push({
      id: rewardId,
      familyId: memory.family.id,
      title: input.title.trim(),
      icon: input.icon,
      cost: input.cost,
    });
    await persist();
    return rewardId;
  },

  async updateReward(input: UpdateRewardInput): Promise<void> {
    await ensureLoaded();
    memory.rewards = memory.rewards.map((reward) =>
      reward.id === input.rewardId
        ? {
            ...reward,
            title: input.title.trim(),
            icon: input.icon,
            cost: input.cost,
          }
        : reward,
    );
    await persist();
  },

  async deleteReward(rewardId: string): Promise<void> {
    await ensureLoaded();
    memory.rewards = memory.rewards.filter((reward) => reward.id !== rewardId);
    memory.redemptions = memory.redemptions.filter((redemption) => redemption.rewardId !== rewardId);
    await persist();
  },

  async listPendingRequests(): Promise<PendingRequest[]> {
    await ensureLoaded();
    materializeSeedTasks();
    const pending: PendingRequest[] = [];

    for (const completion of memory.completions) {
      if (completion.status !== 'pending') {
        continue;
      }
      const assignment = memory.assignments.find((row) => row.id === completion.assignmentId);
      const task = assignment
        ? memory.tasks.find((row) => row.id === assignment.taskId)
        : undefined;
      const child = assignment
        ? memory.children.find((row) => row.id === assignment.childId)
        : undefined;
      if (!assignment || !task || !child) {
        continue;
      }
      pending.push({
        kind: 'completion',
        id: completion.id,
        childId: child.id,
        childName: child.name,
        taskTitleHe: task.titleHe,
        taskTitleEn: task.titleEn,
        icon: task.icon,
        coins: task.coins,
        date: completion.date,
        createdAt: completion.createdAt,
        status: completion.status,
      });
    }

    for (const redemption of memory.redemptions) {
      if (redemption.status !== 'requested') {
        continue;
      }
      const reward = memory.rewards.find((row) => row.id === redemption.rewardId);
      const child = memory.children.find((row) => row.id === redemption.childId);
      if (!reward || !child) {
        continue;
      }
      pending.push({
        kind: 'redemption',
        id: redemption.id,
        childId: child.id,
        childName: child.name,
        rewardTitle: reward.title,
        icon: reward.icon,
        cost: reward.cost,
        createdAt: redemption.createdAt,
        status: redemption.status,
      });
    }

    return pending.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async runDailyDecay(): Promise<void> {
    await ensureLoaded();
    memory.children = memory.children.map((child) => {
      if (!child.pet) {
        return child;
      }
      return {
        ...child,
        pet: {
          ...child.pet,
          ...applyDailyDecayToPet({
            happiness: child.pet.happiness,
            hunger: child.pet.hunger,
            stage: child.pet.stage,
            activeDays: child.pet.activeDays ?? 0,
            lastActive: child.pet.lastActive ?? null,
          }),
        },
      };
    });
    await persist();
  },

  async approveCompletion(completionId: string): Promise<void> {
    await ensureLoaded();
    const completion = memory.completions.find((row) => row.id === completionId);
    if (!completion || completion.status !== 'pending') {
      throw new Error('Completion not pending');
    }
    const assignment = memory.assignments.find((row) => row.id === completion.assignmentId);
    const task = assignment
      ? memory.tasks.find((row) => row.id === assignment.taskId)
      : undefined;
    if (!assignment || !task) {
      throw new Error('Assignment missing');
    }
    completion.status = 'approved';
    const today = new Date().toISOString().slice(0, 10);
    memory.children = memory.children.map((child) => {
      if (child.id !== assignment.childId) {
        return child;
      }
      const pet = child.pet
        ? {
            ...child.pet,
            ...applyApprovalToPet(
              {
                happiness: child.pet.happiness,
                hunger: child.pet.hunger,
                stage: child.pet.stage,
                activeDays: child.pet.activeDays ?? 0,
                lastActive: child.pet.lastActive ?? null,
              },
              today,
            ),
          }
        : child.pet;
      return { ...child, coins: child.coins + task.coins, pet };
    });
    await persist();
  },

  async returnCompletion(completionId: string): Promise<void> {
    await ensureLoaded();
    const completion = memory.completions.find((row) => row.id === completionId);
    if (!completion || completion.status !== 'pending') {
      throw new Error('Completion not pending');
    }
    completion.status = 'returned';
    await persist();
  },

  async resolveRedemption(redemptionId: string, fulfil: boolean): Promise<void> {
    await ensureLoaded();
    const redemption = memory.redemptions.find((row) => row.id === redemptionId);
    if (!redemption || redemption.status !== 'requested') {
      throw new Error('Redemption not requested');
    }
    const reward = memory.rewards.find((row) => row.id === redemption.rewardId);
    if (!reward) {
      throw new Error('Reward missing');
    }
    if (fulfil) {
      const child = memory.children.find((row) => row.id === redemption.childId);
      if (!child || child.coins < reward.cost) {
        throw new Error('Insufficient coins');
      }
      memory.children = memory.children.map((row) =>
        row.id === child.id ? { ...row, coins: row.coins - reward.cost } : row,
      );
      redemption.status = 'fulfilled';
    } else {
      redemption.status = 'declined';
    }
    await persist();
  },

  /** Demo helper: kid requests a reward redemption. */
  async requestRedemption(rewardId: string, childId: string): Promise<string> {
    await ensureLoaded();
    const redemptionId = id('redemption');
    memory.redemptions.push({
      id: redemptionId,
      rewardId,
      childId,
      status: 'requested',
      createdAt: new Date().toISOString(),
    });
    await persist();
    return redemptionId;
  },

  /** Demo helper: kid marks a task done. */
  async requestCompletion(assignmentId: string): Promise<string> {
    await ensureLoaded();
    const completionId = id('completion');
    memory.completions.push({
      id: completionId,
      assignmentId,
      date: todayIso(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    await persist();
    return completionId;
  },

  async listTodayProgress(): Promise<ChildTodayProgress[]> {
    await ensureLoaded();
    materializeSeedTasks();
    const day = weekday();
    const date = todayIso();
    return memory.children.map((child) => {
      const todaysAssignments = memory.assignments.filter(
        (assignment) =>
          assignment.childId === child.id &&
          (assignment.daysOfWeek.length === 0 || assignment.daysOfWeek.includes(day)),
      );
      const done = todaysAssignments.filter((assignment) =>
        memory.completions.some(
          (completion) =>
            completion.assignmentId === assignment.id &&
            completion.date === date &&
            completion.status === 'approved',
        ),
      ).length;
      return {
        childId: child.id,
        childName: child.name,
        done,
        total: todaysAssignments.length,
      };
    });
  },
};
