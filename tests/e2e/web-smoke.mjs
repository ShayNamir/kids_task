#!/usr/bin/env node
/**
 * Playwright smoke against `expo export --platform web` output in dist/.
 * Verifies Hebrew → dir=rtl and English → dir=ltr after language preference is applied.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'dist');
const LANGUAGE_KEY = 'kids-task.language';

function contentType(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.ico')) return 'image/x-icon';
  if (filePath.endsWith('.wav')) return 'audio/wav';
  return 'application/octet-stream';
}

async function startStaticServer() {
  if (!existsSync(path.join(DIST, 'index.html'))) {
    throw new Error(`Missing ${DIST}/index.html — run: npx expo export --platform web`);
  }

  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0] || '/');
    let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
    if (!filePath.startsWith(DIST)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = path.join(DIST, 'index.html');
    }
    res.writeHead(200, { 'Content-Type': contentType(filePath) });
    createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function assertLanguage(page, baseUrl, language, expectedDir) {
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [LANGUAGE_KEY, language],
  );
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(
    ([dir, lang]) =>
      document.documentElement.dir === dir && document.documentElement.lang === lang,
    [expectedDir, language],
    { timeout: 15000 },
  );
  const dir = await page.evaluate(() => document.documentElement.dir);
  const lang = await page.evaluate(() => document.documentElement.lang);
  if (dir !== expectedDir || lang !== language) {
    throw new Error(`Expected dir=${expectedDir} lang=${language}, got dir=${dir} lang=${lang}`);
  }
  console.log(`PASS web smoke: language=${language} dir=${dir}`);
}

async function main() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const he = await browser.newPage();
    await assertLanguage(he, baseUrl, 'he', 'rtl');
    await he.close();

    const en = await browser.newPage();
    await assertLanguage(en, baseUrl, 'en', 'ltr');
    await en.close();

    console.log('All Playwright web smoke checks passed');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
