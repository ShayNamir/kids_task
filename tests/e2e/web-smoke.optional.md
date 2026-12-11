# Optional Playwright web smoke

Not wired into `npm run test:all` yet. To add later:

1. `npx expo export --platform web`
2. Serve `dist/` statically
3. Assert `document.documentElement.dir === 'rtl'` for he and `'ltr'` for en

Requires Playwright + a short static server; deferred so the core Jest/SQL suite stays dependency-light.
