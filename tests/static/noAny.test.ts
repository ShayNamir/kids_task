import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(__dirname, '../..');
const SKIP = new Set(['node_modules', 'coverage', 'dist', '.expo', 'tests']);

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name) || entry.name.startsWith('.')) {
      return [];
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return walk(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('TypeScript any ban', () => {
  it('has no explicit `any` types in app source', () => {
    const findings: string[] = [];
    for (const file of walk(ROOT)) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (line.includes('eslint-disable') && line.includes('any')) {
          return;
        }
        if (/:\s*any\b|<any>|as any\b|Array<any>|Promise<any>/.test(line)) {
          findings.push(`${path.relative(ROOT, file)}:${index + 1}: ${line.trim()}`);
        }
      });
    }
    expect(findings).toEqual([]);
  });
});
