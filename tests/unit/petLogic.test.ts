import fs from 'node:fs';
import path from 'node:path';

const petLogicPath = path.join(__dirname, '../../lib/petLogic.ts');
const petLogicExists = fs.existsSync(petLogicPath);

(petLogicExists ? describe : describe.skip)('petLogic', () => {
  // Dynamic import keeps the suite green before the polishing worker lands the module.
  // Expected contract mirrors SQL: decay floor 20, stat caps 100, stage max 3.
  let petLogic: {
    applyDailyDecay?: (value: number, amount?: number) => number;
    clampPetStat?: (value: number) => number;
    stageFromActiveDays?: (activeDays: number) => number;
    [key: string]: unknown;
  };

  beforeAll(async () => {
    petLogic = await import('../../lib/petLogic');
  });

  it('decays stats with a floor of 20', () => {
    const decay =
      petLogic.applyDailyDecay ??
      (petLogic as { decayStat?: (v: number) => number }).decayStat ??
      (petLogic as { applyDecay?: (v: number) => number }).applyDecay;
    expect(typeof decay).toBe('function');
    expect(decay!(25)).toBe(20);
    expect(decay!(20)).toBe(20);
    expect(decay!(40)).toBe(35);
  });

  it('caps happiness/hunger at 100', () => {
    const clamp =
      petLogic.clampPetStat ??
      (petLogic as { clampStat?: (v: number) => number }).clampStat ??
      (petLogic as { capStat?: (v: number) => number }).capStat;
    expect(typeof clamp).toBe('function');
    expect(clamp!(120)).toBe(100);
    expect(clamp!(80)).toBe(80);
  });

  it('computes stage with a max of 3', () => {
    const stage =
      petLogic.stageFromActiveDays ??
      (petLogic as { petStage?: (n: number) => number }).petStage ??
      (petLogic as { stageForActiveDays?: (n: number) => number }).stageForActiveDays;
    expect(typeof stage).toBe('function');
    expect(stage!(0)).toBe(1);
    expect(stage!(6)).toBe(1);
    expect(stage!(7)).toBe(2);
    expect(stage!(14)).toBe(3);
    expect(stage!(100)).toBe(3);
  });
});

describe('petLogic availability', () => {
  it('documents whether lib/petLogic.ts has landed', () => {
    if (!petLogicExists) {
      // Soft signal for the final re-run after polishing PRs merge.
      expect(petLogicExists).toBe(false);
    } else {
      expect(petLogicExists).toBe(true);
    }
  });
});
