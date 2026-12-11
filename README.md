# Kids Task

Hebrew-first kids chores app (React Native / Expo) with kid and parent modes.

## Stage 2 — Auth, PIN, onboarding

App-side Stage 2: Supabase client (or local mock), Zustand stores, parent email/password auth, hashed PIN gate, onboarding, and profile selection. DB migrations / `types/database.ts` are owned by the schema worker.

### Run

```bash
npm install
cp .env.example .env   # leave Supabase blank to use mock
npx expo start
```

Web / typecheck:

```bash
npx expo start --web
npm run typecheck
```

### Notes

- Mock backend activates when `EXPO_PUBLIC_SUPABASE_URL` / `ANON_KEY` are empty, or `EXPO_PUBLIC_USE_MOCK=true`.
- PIN is stored as SHA-256(`pin + ':' + userId`) only — never plaintext.
- Stage 1 demo lives at `/demo`.
