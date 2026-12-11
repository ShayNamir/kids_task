import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(__dirname, '../..');
const TARGET_DIRS = ['app', 'components'];

function walk(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(tsx|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Heuristic: flag simple JSX text children that look like user-facing copy.
 * Only matches a single-line text node between tags, e.g. <Text>Hello world</Text>.
 */
function findHardcodedJsxText(source: string, file: string): string[] {
  const findings: string[] = [];
  const textNode = /<(Text|ParentButton|KidButton|Pressable)[^>]*>\s*([^<{][^<]*?)\s*<\/\1>/g;
  let match: RegExpExecArray | null;
  while ((match = textNode.exec(source)) !== null) {
    const text = match[2]?.trim() ?? '';
    if (!text) {
      continue;
    }
    if (/^[\d\s.,:!?\-_/\\|]+$/.test(text)) {
      continue;
    }
    if (text.includes('{') || text.includes('t(') || text.includes('`')) {
      continue;
    }
    const looksHebrew = /[\u0590-\u05FF]/.test(text);
    const looksSentence = /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(text);
    if (looksHebrew || looksSentence) {
      findings.push(`${path.relative(ROOT, file)}: "${text}"`);
    }
  }
  return findings;
}

describe('no hardcoded user-facing strings', () => {
  it('avoids literal JSX copy in app/ and components/', () => {
    const files = TARGET_DIRS.flatMap((dir) => walk(path.join(ROOT, dir)));
    const findings = files.flatMap((file) =>
      findHardcodedJsxText(fs.readFileSync(file, 'utf8'), file),
    );
    expect(findings).toEqual([]);
  });
});
