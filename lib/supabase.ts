import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../types/database';
import { secureSessionStorage } from './sessionStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isMockBackend =
  process.env.EXPO_PUBLIC_USE_MOCK === 'true' ||
  !supabaseUrl ||
  !supabaseAnonKey;

let client: SupabaseClient<Database> | null = null;

export function getSupabase(): SupabaseClient<Database> {
  if (isMockBackend) {
    throw new Error('Supabase client is unavailable in mock mode');
  }
  if (!client) {
    client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: secureSessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export type CreateFamilyArgs = {
  familyName: string;
  displayName: string;
  pinHash: string;
};

export type CreateChildWithPetArgs = {
  name: string;
  age: number;
  avatar: string;
  petType: string;
  petName: string;
};

export async function rpcCreateFamily(args: CreateFamilyArgs): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_family', {
    family_name: args.familyName,
    display_name: args.displayName,
    pin_hash: args.pinHash,
  });
  if (error) {
    throw error;
  }
  return String(data);
}

export async function rpcCreateChildWithPet(
  args: CreateChildWithPetArgs,
): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_child_with_pet', {
    name: args.name,
    age: args.age,
    avatar: args.avatar,
    pet_type: args.petType,
    pet_name: args.petName,
  });
  if (error) {
    throw error;
  }
  return String(data);
}

export async function rpcVerifyPin(candidateHash: string): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('verify_pin', {
    candidate_hash: candidateHash,
  });
  if (error) {
    throw error;
  }
  return Boolean(data);
}

export async function rpcSetPin(newPinHash: string): Promise<void> {
  const { error } = await getSupabase().rpc('set_pin', {
    new_pin_hash: newPinHash,
  });
  if (error) {
    throw error;
  }
}
