import {
  applyDailyDecay,
  clampPetStat,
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
});
