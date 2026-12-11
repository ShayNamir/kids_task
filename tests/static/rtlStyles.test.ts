import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(__dirname, '../..');
const TARGET_DIRS = ['app', 'components'];
const FORBIDDEN = /\b(marginLeft|marginRight|paddingLeft|paddingRight)\b|\b(left|right)\s*:/;

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return walk(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('RTL style props', () => {
  it('does not use left/right/marginLeft/paddingRight style props', () => {
    const findings: string[] = [];
    for (const file of TARGET_DIRS.flatMap((dir) => walk(path.join(ROOT, dir)))) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        // Ignore comments and flexDirection row/column-reverse mentions of "right".
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*')) {
          return;
        }
        if (!FORBIDDEN.test(line)) {
          return;
        }
        // Allow textDirection / writingDirection style names and "copyright" etc.
        if (/\b(textAlign|writingDirection|borderTop|borderBottom)\b/.test(line)) {
          return;
        }
        // Only treat `left:` / `right:` as style keys, not identifiers containing those letters.
        if (
          /\b(marginLeft|marginRight|paddingLeft|paddingRight)\s*:/.test(line) ||
          /(^|[,{\s])(left|right)\s*:/.test(line)
        ) {
          findings.push(`${path.relative(ROOT, file)}:${index + 1}: ${trimmed}`);
        }
      });
    }
    expect(findings).toEqual([]);
  });
});
