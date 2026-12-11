import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  ChildAvatar,
  ChildProfile,
  FamilyProfile,
  ParentProfile,
  PetType,
  SessionUser,
} from '../types/models';
import { hashPin } from '../utils/pin';

const STORAGE_KEY = 'kids-task.mock.v1';

type MockDb = {
  user: SessionUser | null;
  password: string | null;
  parent: ParentProfile | null;
  family: FamilyProfile | null;
  pinHash: string | null;
  children: ChildProfile[];
  seedTaskIds: string[];
};

const emptyDb = (): MockDb => ({
  user: null,
  password: null,
  parent: null,
  family: null,
  pinHash: null,
  children: [],
  seedTaskIds: [],
});

let memory: MockDb = emptyDb();
let loaded = false;

async function ensureLoaded(): Promise<void> {
  if (loaded) {
    return;
  }
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  memory = raw ? (JSON.parse(raw) as MockDb) : emptyDb();
  loaded = true;
}

async function persist(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
}

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const mockBackend = {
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
    return memory.children;
  },

  async getSeedTaskIds(): Promise<string[]> {
    await ensureLoaded();
    return memory.seedTaskIds;
  },

  async updateChild(
    childId: string,
    patch: Partial<Pick<ChildProfile, 'coins' | 'pet'>>,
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
};
