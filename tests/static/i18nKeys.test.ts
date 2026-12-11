import en from '../../locales/en.json';
import he from '../../locales/he.json';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function flatten(value: Json, prefix = ''): Record<string, string> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { [prefix]: String(value ?? '') };
  }
  return Object.entries(value).reduce<Record<string, string>>((acc, [key, nested]) => {
    const next = prefix ? `${prefix}.${key}` : key;
    return { ...acc, ...flatten(nested as Json, next) };
  }, {});
}

describe('i18n locale parity', () => {
  const heFlat = flatten(he as Json);
  const enFlat = flatten(en as Json);

  it('he.json and en.json have identical key sets', () => {
    expect(Object.keys(heFlat).sort()).toEqual(Object.keys(enFlat).sort());
  });

  it('has no empty values in either locale', () => {
    for (const [key, value] of Object.entries(heFlat)) {
      expect(value.trim().length).toBeGreaterThan(0);
      expect(key).toBeTruthy();
    }
    for (const [key, value] of Object.entries(enFlat)) {
      expect(value.trim().length).toBeGreaterThan(0);
      expect(key).toBeTruthy();
    }
  });
});
