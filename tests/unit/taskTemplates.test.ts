import { getTaskTemplate, taskTemplates } from '../../data/taskTemplates';

describe('taskTemplates', () => {
  it('includes bilingual titles and positive coin rewards', () => {
    expect(taskTemplates.length).toBeGreaterThanOrEqual(10);
    for (const template of taskTemplates) {
      expect(template.id).toBeTruthy();
      expect(template.title.he.trim().length).toBeGreaterThan(0);
      expect(template.title.en.trim().length).toBeGreaterThan(0);
      expect(template.coins).toBeGreaterThan(0);
      expect(template.icon).toBeTruthy();
      expect(['morning', 'evening', 'home', 'study']).toContain(template.category);
    }
  });

  it('covers morning, evening, home, and study categories', () => {
    const categories = new Set(taskTemplates.map((task) => task.category));
    expect(categories).toEqual(new Set(['morning', 'evening', 'home', 'study']));
  });

  it('looks up templates by id', () => {
    expect(getTaskTemplate('make-bed')?.title.en).toBe('Make the bed');
    expect(getTaskTemplate('missing')).toBeUndefined();
  });
});
