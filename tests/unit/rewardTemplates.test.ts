import { rewardTemplates } from '../../data/rewardTemplates';

describe('rewardTemplates', () => {
  it('includes bilingual titles and positive prices', () => {
    expect(rewardTemplates.length).toBeGreaterThanOrEqual(5);
    for (const template of rewardTemplates) {
      expect(template.id).toBeTruthy();
      expect(template.title.he.trim().length).toBeGreaterThan(0);
      expect(template.title.en.trim().length).toBeGreaterThan(0);
      expect(template.cost).toBeGreaterThan(0);
      expect(template.icon).toBeTruthy();
    }
  });

  it('includes the expensive big surprise reward', () => {
    const big = rewardTemplates.find((reward) => reward.id === 'big-surprise');
    expect(big?.cost).toBe(300);
    expect(big?.title.he).toContain('הפתעה');
  });
});
