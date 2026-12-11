# Supabase backend (kids-chores)

Parent-only auth: children are profiles inside the parent's family. The logged-in parent session drives kid mode and parent mode (PIN gate is app UX, verified against `parents.pin_hash`).

## Layout

| Path | Purpose |
|------|---------|
| `migrations/` | Schema, RLS, RPCs, Realtime publication |
| `tests/` | Local Postgres SQL harness (auth stub + assertions) |
| `config.toml` | Minimal Supabase CLI config |

## PIN hash design

1. After sign-in, the app hashes the 4-digit PIN **client-side** before it ever touches the wire as plaintext in RPCs that store it:
   ```
   pin_hash = hex( SHA-256( UTF-8( pin + ":" + userId ) ) )
   ```
   - `pin` — exactly 4 digits (`/^\d{4}$/`)
   - `userId` — `auth.users.id` / `session.user.id` (UUID string)
   - Output — lowercase hex (64 chars). Expo: `expo-crypto` `digestStringAsync(CryptoDigestAlgorithm.SHA256, ...)`.

2. **Sign-up**: call `create_family(family_name, display_name, pin_hash)` once per new auth user. It inserts `families` + `parents` atomically.

3. **Parent gate**: call `verify_pin(candidate_hash)` with a freshly computed hash of the entered PIN. Returns `boolean`. Prefer this over comparing client-side to a downloaded `pin_hash` so the hash never needs to leave the server response path for verification.

4. **Change PIN**: `set_pin(new_pin_hash)` after a successful `verify_pin` of the old PIN.

Why this shape: short PINs are weak; binding the hash to `userId` blocks naive rainbow tables across accounts. Server still stores only the digest (`parents.pin_hash`). Upgrade path later: switch to `pgcrypto` `crypt()` / Argon2 without changing the RPC names.

## RPCs the app should call

| RPC | Args | Returns | Notes |
|-----|------|---------|-------|
| `create_family` | `family_name text`, `display_name text`, `pin_hash text` | `uuid` (family id) | Sign-up only; one family per auth user |
| `create_child_with_pet` | `name text`, `age int`, `avatar text`, `pet_type text`, `pet_name text` | `uuid` (child id) | Creates child + pet (stage 1, happiness/hunger 80) |
| `verify_pin` | `candidate_hash text` | `boolean` | Parent-mode unlock |
| `set_pin` | `new_pin_hash text` | `void` | Update stored PIN hash |
| `approve_completion` | `completion_id uuid` | `void` | Coins + pet boost + active_days / stage |
| `return_completion` | `completion_id uuid` | `void` | Status → `returned`; no punishment |
| `request_redemption` | `reward_id uuid`, `child_id uuid` | `uuid` (redemption id) | Status `requested`; **no** coin deduct |
| `resolve_redemption` | `redemption_id uuid`, `fulfilil boolean` | `void` | Deducts coins only when `fulfilil` and balance ≥ cost |
| `daily_decay` | _(none)_ | `void` | −5 happiness/hunger, floor 20; **service_role / cron only** |
| `current_family_id` | _(none)_ | `uuid` | Helper; also used by RLS |

Example (supabase-js):

```ts
await supabase.rpc("create_family", {
  family_name: "משפחת כהן",
  display_name: "אמא",
  pin_hash,
});

await supabase.rpc("approve_completion", { completion_id });
await supabase.rpc("resolve_redemption", { redemption_id, fulfil: true });
```

## Realtime

Publication `supabase_realtime` includes: `completions`, `redemptions`, `children`, `pets`.

## `daily_decay` scheduling

If `pg_cron` is available (Supabase Pro+), the migration schedules:

```
0 3 * * *  →  SELECT public.daily_decay();
```

Otherwise run daily via:

- Supabase Dashboard → Database → Cron / scheduled functions, or
- an Edge Function / external cron calling the SQL with the **service role**, or
- `select cron.schedule(...)` after enabling the extension.

Decay never lowers happiness/hunger below **20** (pet never dies — iron rule).

## Local verification

```bash
# Requires Postgres 15+ (tests use a stub auth schema)
./supabase/tests/run_local.sh
```

This applies the migration against a throwaway database and asserts RLS isolation, approve math/caps, decay floor, stage progression, and redemption rules.

## Types

Hand-written `types/database.ts` at the repo root matches this schema for `@supabase/supabase-js` (`Database` with `Tables` Row/Insert/Update and `Functions` Args/Returns).
