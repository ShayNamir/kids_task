import type {
  ChildAvatar,
  ChildProfile,
  FamilyProfile,
  ParentProfile,
  PetType,
  SessionUser,
} from '../types/models';
import { hashPin } from '../utils/pin';
import { mockBackend } from './mockBackend';
import {
  getSupabase,
  isMockBackend,
  rpcCreateChildWithPet,
  rpcCreateFamily,
  rpcVerifyPin,
} from './supabase';

export type AuthResult = {
  user: SessionUser;
};

async function mapSessionUser(): Promise<SessionUser | null> {
  if (isMockBackend) {
    if (await mockBackend.isSignedOut()) {
      return null;
    }
    return mockBackend.getSession();
  }
  const { data } = await getSupabase().auth.getSession();
  const user = data.session?.user;
  if (!user?.email) {
    return null;
  }
  return { id: user.id, email: user.email };
}

export const familyApi = {
  isMock: isMockBackend,

  async getSession(): Promise<SessionUser | null> {
    return mapSessionUser();
  },

  async signUp(email: string, password: string, displayName: string): Promise<AuthResult> {
    if (isMockBackend) {
      const user = await mockBackend.signUp(email, password, displayName);
      await mockBackend.clearSignedOut();
      return { user };
    }
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error || !data.user?.email) {
      throw error ?? new Error('Sign up failed');
    }
    return { user: { id: data.user.id, email: data.user.email } };
  },

  async signIn(email: string, password: string): Promise<AuthResult> {
    if (isMockBackend) {
      await mockBackend.clearSignedOut();
      const user = await mockBackend.signIn(email, password);
      return { user };
    }
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user?.email) {
      throw error ?? new Error('Sign in failed');
    }
    return { user: { id: data.user.id, email: data.user.email } };
  },

  async signOut(): Promise<void> {
    if (isMockBackend) {
      await mockBackend.signOut();
      return;
    }
    const { error } = await getSupabase().auth.signOut();
    if (error) {
      throw error;
    }
  },

  async createFamilyWithPin(args: {
    familyName: string;
    displayName: string;
    pin: string;
    userId: string;
  }): Promise<string> {
    const pinHash = await hashPin(args.pin, args.userId);
    if (isMockBackend) {
      return mockBackend.createFamily(args.familyName, args.displayName, pinHash);
    }
    return rpcCreateFamily({
      familyName: args.familyName,
      displayName: args.displayName,
      pinHash,
    });
  },

  async createChildWithPet(args: {
    name: string;
    age: number;
    avatar: ChildAvatar;
    petType: PetType;
    petName: string;
  }): Promise<string> {
    if (isMockBackend) {
      return mockBackend.createChildWithPet(args);
    }
    return rpcCreateChildWithPet(args);
  },

  async completeOnboardingSeedTasks(taskIds: string[]): Promise<void> {
    if (isMockBackend) {
      await mockBackend.setSeedTasks(taskIds);
      return;
    }
    // Task assignment seeding is filled in by later stage workers.
    void taskIds;
  },

  async verifyParentPin(userId: string, pin: string): Promise<boolean> {
    if (isMockBackend) {
      return mockBackend.verifyPin(userId, pin);
    }
    const candidateHash = await hashPin(pin, userId);
    return rpcVerifyPin(candidateHash);
  },

  async loadParent(): Promise<ParentProfile | null> {
    if (isMockBackend) {
      return mockBackend.getParent();
    }
    const session = await mapSessionUser();
    if (!session) {
      return null;
    }
    const { data, error } = await getSupabase()
      .from('parents')
      .select('id, family_id, display_name')
      .eq('id', session.id)
      .maybeSingle();
    if (error || !data) {
      return null;
    }
    return {
      id: data.id,
      familyId: data.family_id,
      displayName: data.display_name,
      email: session.email,
      onboardingComplete: true,
    };
  },

  async loadFamily(): Promise<FamilyProfile | null> {
    if (isMockBackend) {
      return mockBackend.getFamily();
    }
    const parent = await this.loadParent();
    if (!parent) {
      return null;
    }
    const { data, error } = await getSupabase()
      .from('families')
      .select('id, name, plan')
      .eq('id', parent.familyId)
      .maybeSingle();
    if (error || !data) {
      return null;
    }
    return { id: data.id, name: data.name, plan: data.plan };
  },

  async loadChildren(): Promise<ChildProfile[]> {
    if (isMockBackend) {
      return mockBackend.getChildren();
    }
    const family = await this.loadFamily();
    if (!family) {
      return [];
    }
    const { data, error } = await getSupabase()
      .from('children')
      .select('id, family_id, name, age, avatar, coins')
      .eq('family_id', family.id);
    if (error || !data) {
      return [];
    }

    const children: ChildProfile[] = [];
    for (const row of data) {
      const { data: pet } = await getSupabase()
        .from('pets')
        .select('id, child_id, type, name, stage, happiness, hunger, active_days, last_active')
        .eq('child_id', row.id)
        .maybeSingle();

      children.push({
        id: row.id,
        familyId: row.family_id,
        name: row.name,
        age: row.age,
        avatar: (row.avatar ?? 'fox') as ChildAvatar,
        coins: row.coins,
        pet: pet
          ? {
              id: pet.id,
              childId: pet.child_id,
              type: pet.type as PetType,
              name: pet.name,
              stage: pet.stage,
              happiness: pet.happiness,
              hunger: pet.hunger,
              activeDays: pet.active_days,
              lastActive: pet.last_active,
            }
          : null,
      });
    }
    return children;
  },
};
