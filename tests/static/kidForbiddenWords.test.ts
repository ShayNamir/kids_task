import en from '../../locales/en.json';
import he from '../../locales/he.json';

const FORBIDDEN_HE = [
  'נכשלת',
  'פספסת',
  'נכשל',
  'פספס',
  'עונש',
  'הענשה',
  'רע מאוד',
];

const FORBIDDEN_EN = [
  'you failed',
  'failed!',
  'you missed',
  'missed it',
  'punish',
  'punishment',
];

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function collect(value: Json, prefix = '', bag: Array<{ key: string; value: string }> = []) {
  if (typeof value === 'string') {
    bag.push({ key: prefix, value });
    return bag;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, nested] of Object.entries(value)) {
      collect(nested as Json, prefix ? `${prefix}.${key}` : key, bag);
    }
  }
  return bag;
}

describe('kid-facing copy avoids punishment language', () => {
  it('he kid strings contain no forbidden words', () => {
    const kid = collect((he as { kid?: Json }).kid ?? {}, 'kid');
    const findings = kid.flatMap(({ key, value }) =>
      FORBIDDEN_HE.filter((word) => value.includes(word)).map(
        (word) => `${key}: contains "${word}" in "${value}"`,
      ),
    );
    expect(findings).toEqual([]);
  });

  it('en kid strings contain no forbidden words', () => {
    const kid = collect((en as { kid?: Json }).kid ?? {}, 'kid');
    const findings = kid.flatMap(({ key, value }) => {
      const lower = value.toLowerCase();
      return FORBIDDEN_EN.filter((word) => lower.includes(word)).map(
        (word) => `${key}: contains "${word}" in "${value}"`,
      );
    });
    expect(findings).toEqual([]);
  });
});
