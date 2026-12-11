# Kids Task

Hebrew-first kids chores app (React Native / Expo) with kid and parent modes.

## Stage 1 — Foundation

Infrastructure only: Expo + TypeScript (strict), expo-router, i18n (he/en + RTL), design tokens, base UI components, and a demo screen. No auth, database, or pet yet.

### Run

```bash
npm install
npx expo start
```

Web:

```bash
npx expo start --web
```

Typecheck:

```bash
npm run typecheck
```

### Notes

- Default language is Hebrew with `I18nManager.forceRTL(true)`.
- Switching language reloads the app so RTL/LTR can take effect.
- `@supabase/supabase-js` is installed but unused until Stage 2.
