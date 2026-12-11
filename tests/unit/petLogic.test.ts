import {
  applyApprovalToPet,
  applyDailyDecay,
  applyDailyDecayToPet,
  clampPetStat,
  isPetSleeping,
  stageFromActiveDays,
} from '../../lib/petLogic';

describe('petLogic', () => {
  // Contract mirrors SQL: decay floor 20, stat caps 100, stage max 3.
  it('decays stats with a floor of 20', () => {
    expect(applyDailyDecay(25)).toBe(20);
    expect(applyDailyDecay(20)).toBe(20);
    expect(applyDailyDecay(40)).toBe(35);
  });

  it('caps happiness/hunger at 100', () => {
    expect(clampPetStat(120)).toBe(100);
    expect(clampPetStat(80)).toBe(80);
  });

  it('computes stage with a max of 3', () => {
    expect(stageFromActiveDays(0)).toBe(1);
    expect(stageFromActiveDays(6)).toBe(1);
    expect(stageFromActiveDays(7)).toBe(2);
    expect(stageFromActiveDays(14)).toBe(3);
    expect(stageFromActiveDays(100)).toBe(3);
  });

  it('applyApprovalToPet bumps activeDays once per day and stages up', () => {
    const day1 = applyApprovalToPet(
      {
        happiness: 80,
        hunger: 80,
        stage: 1,
        activeDays: 6,
        lastActive: null,
      },
      '2026-12-11',
    );
    expect(day1.activeDays).toBe(7);
    expect(day1.lastActive).toBe('2026-12-11');
    expect(day1.stage).toBe(2);
    expect(day1.happiness).toBe(95);
    expect(day1.hunger).toBe(100);

    const sameDay = applyApprovalToPet(day1, '2026-12-11');
    expect(sameDay.activeDays).toBe(7);
    expect(sameDay.stage).toBe(2);

    const later = applyApprovalToPet(
      { ...day1, activeDays: 13, lastActive: '2026-12-11' },
      '2026-12-12',
    );
    expect(later.activeDays).toBe(14);
    expect(later.stage).toBe(3);

    const capped = applyApprovalToPet(
      { ...later, activeDays: 100, lastActive: '2026-12-12' },
      '2026-12-13',
    );
    expect(capped.stage).toBe(3);
  });

  it('applyDailyDecayToPet never drops below floor 20', () => {
    const decayed = applyDailyDecayToPet({
      happiness: 22,
      hunger: 18,
      stage: 1,
      activeDays: 0,
      lastActive: null,
    });
    expect(decayed.happiness).toBe(20);
    expect(decayed.hunger).toBe(20);
  });

  it('marks sleeping only below happiness 25', () => {
    expect(isPetSleeping(24)).toBe(true);
    expect(isPetSleeping(25)).toBe(false);
  });
});
