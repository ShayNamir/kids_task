import fs from 'node:fs';
import path from 'node:path';

import { kidTheme } from '../../theme/tokens';

const ROOT = path.join(__dirname, '../..');
const TARGETS = [
  path.join(ROOT, 'theme/tokens.ts'),
  path.join(ROOT, 'app/(kid)'),
  path.join(ROOT, 'components/kid'),
  path.join(ROOT, 'components/ui'),
  path.join(ROOT, 'components/pet'),
];

const RED_PATTERNS = [
  /#(?:ff0000|f00|e00|c00|b91c1c|dc2626|ef4444|f87171|fee2e2)\b/i,
  /\bred\b/i,
  /rgb\(\s*2[0-5]?\d\s*,\s*0+\s*,\s*0+\s*\)/i,
];

function walk(target: string): string[] {
  if (!fs.existsSync(target)) {
    return [];
  }
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    return [target];
  }
  return fs.readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      return walk(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('kid theme has no red colors', () => {
  it('kidTheme tokens avoid red hues', () => {
    const values = Object.values(kidTheme.colors);
    for (const value of values) {
      for (const pattern of RED_PATTERNS) {
        expect(value).not.toMatch(pattern);
      }
    }
  });

  it('kid screens/components avoid red color literals', () => {
    const findings: string[] = [];
    for (const file of TARGETS.flatMap(walk)) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (/forbidden|no red|avoid red/i.test(line)) {
          return;
        }
        for (const pattern of RED_PATTERNS) {
          if (pattern.test(line)) {
            findings.push(`${path.relative(ROOT, file)}:${index + 1}: ${line.trim()}`);
          }
        }
      });
    }
    expect(findings).toEqual([]);
  });
});
