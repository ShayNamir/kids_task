# Kids Task

Hebrew-first kids chores app (Expo + expo-router + Supabase + Zustand) with **kid mode** and **parent mode** (PIN gate).

## Quick start (mock — no Supabase)

```bash
npm install
cp .env.example .env   # leave Supabase blank; EXPO_PUBLIC_USE_MOCK=true
npx expo start
# or
npx expo start --web
npm run typecheck
```

The mock backend activates when `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_ANON_KEY` are empty, or `EXPO_PUBLIC_USE_MOCK=true`.

## Connect a real Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Apply migrations (see `supabase/README.md`):
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
3. Deploy Edge Functions:
   ```bash
   npx supabase functions deploy notify
   npx supabase functions deploy daily-decay
   ```
4. Copy URL + anon key into `.env`:
   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   EXPO_PUBLIC_USE_MOCK=false
   ```
5. Restart Expo.

Full DB / push / cron details: **`supabase/README.md`**.

## Scripts

| Command | Purpose |
|---------|---------|
| `npx expo start` | Dev server |
| `npx expo start --web` | Web |
| `npm run typecheck` | `tsc --noEmit` |
| `./supabase/tests/run_local.sh` | Local Postgres SQL harness |

## App map

- Profile select: `app/index.tsx`
- Onboarding: `app/onboarding/**`
- Parent (PIN): `app/(parent)/**`
- Kid: `app/(kid)/[childId]/**`
- Stage 1 design demo: `/demo`

## Notifications

- Parent devices register Expo push tokens (`push_tokens` table, role `parent` / `kid`).
- DB triggers notify parents on task completion / reward request, and kids on approval / reward fulfil (never on “return”).
- Mock / foreground: `lib/notifications` local banner + `expo-notifications` schedule.

## Daily pet decay

`daily_decay()` lowers happiness/hunger by 5, **never below 20**. Scheduled via `pg_cron` when available, or the `daily-decay` Edge Function (see Supabase README).
