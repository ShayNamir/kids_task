# Playwright web smoke

Runnable after a web export:

```bash
npm run export:web
npm run test:web-smoke
```

Checks `document.documentElement.dir` / `lang` for:
- Hebrew (`kids-task.language=he`) → `dir=rtl`
- English (`kids-task.language=en`) → `dir=ltr`

Requires Chromium via Playwright (`npx playwright install chromium` once per machine).
