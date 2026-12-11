/**
 * Pure pet stat helpers mirroring supabase approve_completion / daily_decay.
 * Exported for unit tests and used by the mock backend.
 */

export type PetStats = {
  happiness: number;
  hunger: number;
  stage: number;
  activeDays: number;
  lastActive: string | null;
};

export const PET_STAT_MAX = 100;
export const PET_DECAY_FLOOR = 20;
export const PET_DECAY_STEP = 5;
export const PET_APPROVE_HAPPINESS = 15;
export const PET_APPROVE_HUNGER = 20;
export const PET_STAGE_MAX = 3;
export const PET_DAYS_PER_STAGE = 7;

export function clampPetStat(value: number, min = 0, max = PET_STAT_MAX): number {
  return Math.max(min, Math.min(max, value));
}

/** stage = min(3, 1 + floor(activeDays / 7)) */
export function stageFromActiveDays(activeDays: number): number {
  return Math.min(PET_STAGE_MAX, 1 + Math.floor(activeDays / PET_DAYS_PER_STAGE));
}

/**
 * Apply approve_completion pet updates.
 * +15 happiness, +20 hunger (cap 100); bump active_days once per calendar day;
 * stage from active_days.
 */
export function applyApprovalToPet(
  pet: PetStats,
  todayIso: string,
): PetStats {
  const activeDays =
    pet.lastActive === todayIso ? pet.activeDays : pet.activeDays + 1;
  return {
    happiness: clampPetStat(pet.happiness + PET_APPROVE_HAPPINESS),
    hunger: clampPetStat(pet.hunger + PET_APPROVE_HUNGER),
    activeDays,
    lastActive: todayIso,
    stage: stageFromActiveDays(activeDays),
  };
}

/** Single-stat daily decay: −5, never below 20. */
export function applyDailyDecay(
  value: number,
  amount: number = PET_DECAY_STEP,
): number {
  return clampPetStat(value - amount, PET_DECAY_FLOOR);
}

/** daily_decay: -5 happiness/hunger, never below 20. */
export function applyDailyDecayToPet(pet: PetStats): PetStats {
  return {
    ...pet,
    happiness: applyDailyDecay(pet.happiness),
    hunger: applyDailyDecay(pet.hunger),
  };
}

/** Sleeping when happiness is very low — never "dead". */
export function isPetSleeping(happiness: number): boolean {
  return happiness < 25;
}
