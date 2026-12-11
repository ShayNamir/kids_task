export type PetType = 'bunny' | 'puppy' | 'kitten' | 'dragon';

export type ChildAvatar =
  | 'fox'
  | 'bear'
  | 'owl'
  | 'panda'
  | 'unicorn'
  | 'robot';

export type ChildProfile = {
  id: string;
  familyId: string;
  name: string;
  age: number;
  avatar: ChildAvatar;
  coins: number;
  pet?: PetProfile | null;
};

export type PetProfile = {
  id: string;
  childId: string;
  type: PetType;
  name: string;
  stage: number;
  happiness: number;
  hunger: number;
  activeDays: number;
  lastActive: string | null;
};

export type FamilyProfile = {
  id: string;
  name: string;
  plan: string;
};

export type ParentProfile = {
  id: string;
  familyId: string;
  displayName: string;
  email: string;
  onboardingComplete: boolean;
};

export type SessionUser = {
  id: string;
  email: string;
};
