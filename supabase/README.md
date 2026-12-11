# Supabase backend (kids-chores)

Parent-only auth: children are profiles inside the parent's family. The logged-in parent session drives kid mode and parent mode (PIN gate is app UX, verified against `parents.pin_hash`).

## Layout

| Path | Purpose |
|------|---------|
| `migrations/` | Schema, RLS, RPCs, Realtime, push tokens, cron |
| `functions/notify` | Expo push sender (called via `pg_net` when configured) |
| `functions/daily-decay` | Cron alternative when `pg_cron` is unavailable |
| `tests/` | Local Postgres SQL harness |
| `config.toml` | Minimal Supabase CLI config |

## Create a project and run migrations

1. Create a Supabase project (Dashboard → New project).
2. Install the CLI and log in:
   ```bash
   npm i -g supabase   # or use npx supabase
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
3. Push migrations (never edit old files — only add new ones under `migrations/`):
   ```bash
   npx supabase db push
   ```
4. Copy keys into the app `.env`:
   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
   EXPO_PUBLIC_USE_MOCK=false
   ```
5. Optional local mock instead of Supabase: leave URL/key empty or set `EXPO_PUBLIC_USE_MOCK=true`.

## Deploy Edge Functions

```bash
npx supabase functions deploy notify
npx supabase functions deploy daily-decay
```

Secrets (Dashboard → Edge Functions → Secrets, or CLI):

| Secret | Used by | Notes |
|--------|---------|-------|
| `EXPO_ACCESS_TOKEN` | `notify` | Optional Expo push access token |
| `SUPABASE_SERVICE_ROLE_KEY` | `daily-decay` | Usually auto-injected on hosted functions |
| `SUPABASE_URL` | `daily-decay` | Usually auto-injected |

Wire DB → `notify` (after deploy), as a superuser / SQL editor:

```sql
ALTER DATABASE postgres SET app.settings.notify_url =
  'https://<ref>.supabase.co/functions/v1/notify';
ALTER DATABASE postgres SET app.settings.service_role_key =
  '<service_role_jwt>';
```

Requires the `pg_net` extension (available on hosted Supabase). If missing, triggers still no-op safely and the app can rely on Realtime + local notifications.

## PIN hash design

1. After sign-in, the app hashes the 4-digit PIN **client-side** before it ever touches the wire as plaintext in RPCs that store it:
   ```
   pin_hash = hex( SHA-256( UTF-8( pin + ":" + userId ) ) )
   ```
   - `pin` — exactly 4 digits (`/^\d{4}$/`)
   - `userId` — `auth.users.id` / `session.user.id` (UUID string)
   - Output — lowercase hex (64 chars). Expo: `expo-crypto` `digestStringAsync(CryptoDigestAlgorithm.SHA256, ...)`.

2. **Sign-up**: call `create_family(family_name, display_name, pin_hash)` once per new auth user. It inserts `families` + `parents` atomically.

3. **Parent gate**: call `verify_pin(candidate_hash)` with a freshly computed hash of the entered PIN. Returns `boolean`.

4. **Change PIN**: `set_pin(new_pin_hash)` after a successful `verify_pin` of the old PIN.

## RPCs the app should call

| RPC | Args | Returns | Notes |
|-----|------|---------|-------|
| `create_family` | `family_name`, `display_name`, `pin_hash` | `uuid` | Sign-up only |
| `create_child_with_pet` | `name`, `age`, `avatar`, `pet_type`, `pet_name` | `uuid` | Child + pet |
| `verify_pin` | `candidate_hash` | `boolean` | Parent unlock |
| `set_pin` | `new_pin_hash` | `void` | Update PIN |
| `approve_completion` | `completion_id` | `void` | Coins + pet boost; notifies kid |
| `return_completion` | `completion_id` | `void` | No punishment; **no** kid notify |
| `request_redemption` | `reward_id`, `child_id` | `uuid` | Notifies parent |
| `resolve_redemption` | `redemption_id`, `fulfilil` | `void` | Fulfil notifies kid |
| `register_push_token` | `p_token`, `p_device_role`, `p_child_id?`, `p_platform?` | `uuid` | Upsert device token |
| `unregister_push_token` | `p_token` | `void` | Remove token |
| `daily_decay` | _(none)_ | `void` | **service_role / cron only** |
| `current_family_id` | _(none)_ | `uuid` | RLS helper |

## Push tokens

Table `push_tokens`:

- Belongs to the **parent** auth user + family (kids share the parent session).
- `device_role`: `parent` | `kid` (optional `child_id` when role is `kid`).
- RLS: parents only see/manage their own family's tokens.

Triggers call `dispatch_push_notification` → Edge Function `notify` → Expo Push API.

## Realtime

Publication `supabase_realtime` includes: `completions`, `redemptions`, `children`, `pets`.

## `daily_decay` scheduling

Function: −5 happiness/hunger, **floor 20** (pet never dies).

### Option A — `pg_cron` (Supabase Pro+)

Migrations try:

```
0 3 * * *  →  SELECT public.daily_decay();
```

Guarded: if the extension is missing, migrations only `RAISE NOTICE` and continue.

### Option B — Edge Function cron (any plan)

1. Deploy `daily-decay`.
2. Dashboard → Edge Functions → Schedules (or external cron) `POST` hourly/daily with the **service role** Authorization header.

### Option C — SQL / external

```sql
select cron.schedule('kids-chores-daily-decay', '0 3 * * *', $$SELECT public.daily_decay();$$);
-- or call via service_role from any worker
```

## Local verification

```bash
# Requires Postgres 15+ (tests use a stub auth schema)
./supabase/tests/run_local.sh
```

Applies **all** files in `migrations/` (sorted), then:

- `01_schema_tests.sql` — RLS, approve math, decay floor, redemptions
- `02_stage5_notifications_decay.sql` — `push_tokens` RLS + decay floor again

## Types

Hand-written `types/database.ts` at the repo root matches this schema for `@supabase/supabase-js`.
