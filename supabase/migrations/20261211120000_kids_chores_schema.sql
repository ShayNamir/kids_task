-- Kids chores schema: families, parents, children, pets, tasks, rewards
-- Kids have no auth accounts; the parent's session operates the whole app.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- pg_cron is optional (available on Supabase Pro+). Schedule daily_decay there
-- when present; see supabase/README.md for the manual alternative.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available; schedule daily_decay() externally';
END;
$$;

-- Roles used by Supabase Data API (no-op if they already exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END;
$$;

-- Realtime publication (Supabase creates this; create locally if missing)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
CREATE TABLE public.families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  plan text NOT NULL DEFAULT 'free'
    CHECK (plan = ANY (ARRAY['free'::text, 'plus'::text, 'family'::text])),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.parents (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES public.families (id) ON DELETE CASCADE,
  display_name text NOT NULL,
  pin_hash text NOT NULL,
  CONSTRAINT parents_display_name_nonempty CHECK (char_length(btrim(display_name)) > 0),
  CONSTRAINT parents_pin_hash_nonempty CHECK (char_length(pin_hash) >= 32)
);

CREATE TABLE public.children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families (id) ON DELETE CASCADE,
  name text NOT NULL,
  age integer NOT NULL CHECK (age >= 0 AND age <= 18),
  avatar text,
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  CONSTRAINT children_name_nonempty CHECK (char_length(btrim(name)) > 0)
);

CREATE TABLE public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL UNIQUE REFERENCES public.children (id) ON DELETE CASCADE,
  type text NOT NULL,
  name text NOT NULL,
  stage integer NOT NULL DEFAULT 1 CHECK (stage >= 1 AND stage <= 3),
  happiness integer NOT NULL DEFAULT 80 CHECK (happiness >= 0 AND happiness <= 100),
  hunger integer NOT NULL DEFAULT 80 CHECK (hunger >= 0 AND hunger <= 100),
  active_days integer NOT NULL DEFAULT 0 CHECK (active_days >= 0),
  last_active date,
  CONSTRAINT pets_name_nonempty CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT pets_type_nonempty CHECK (char_length(btrim(type)) > 0)
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families (id) ON DELETE CASCADE,
  title_he text NOT NULL,
  title_en text NOT NULL,
  icon text,
  coins integer NOT NULL CHECK (coins >= 0),
  is_template boolean NOT NULL DEFAULT false
);

CREATE TABLE public.task_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks (id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES public.children (id) ON DELETE CASCADE,
  days_of_week integer[] DEFAULT ARRAY[]::integer[],
  CONSTRAINT task_assignments_days_valid CHECK (
    days_of_week IS NULL
    OR days_of_week <@ ARRAY[0, 1, 2, 3, 4, 5, 6]
  )
);

CREATE TABLE public.completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.task_assignments (id) ON DELETE CASCADE,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status = ANY (ARRAY['pending'::text, 'approved'::text, 'returned'::text])),
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT completions_assignment_date_unique UNIQUE (assignment_id, date)
);

CREATE TABLE public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families (id) ON DELETE CASCADE,
  title text NOT NULL,
  icon text,
  cost integer NOT NULL CHECK (cost >= 0),
  CONSTRAINT rewards_title_nonempty CHECK (char_length(btrim(title)) > 0)
);

CREATE TABLE public.redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id uuid NOT NULL REFERENCES public.rewards (id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES public.children (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'requested'
    CHECK (status = ANY (ARRAY['requested'::text, 'fulfilled'::text, 'declined'::text])),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX parents_family_id_idx ON public.parents (family_id);
CREATE INDEX children_family_id_idx ON public.children (family_id);
CREATE INDEX pets_child_id_idx ON public.pets (child_id);
CREATE INDEX tasks_family_id_idx ON public.tasks (family_id);
CREATE INDEX task_assignments_task_id_idx ON public.task_assignments (task_id);
CREATE INDEX task_assignments_child_id_idx ON public.task_assignments (child_id);
CREATE INDEX completions_assignment_id_idx ON public.completions (assignment_id);
CREATE INDEX completions_status_idx ON public.completions (status);
CREATE INDEX completions_date_idx ON public.completions (date);
CREATE INDEX rewards_family_id_idx ON public.rewards (family_id);
CREATE INDEX redemptions_reward_id_idx ON public.redemptions (reward_id);
CREATE INDEX redemptions_child_id_idx ON public.redemptions (child_id);
CREATE INDEX redemptions_status_idx ON public.redemptions (status);

-- ---------------------------------------------------------------------------
-- Helper: current parent's family
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_family_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT family_id
  FROM public.parents
  WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_family_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_family_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_family_id() TO service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;

-- families
CREATE POLICY families_select ON public.families
  FOR SELECT TO authenticated
  USING (id = public.current_family_id());

CREATE POLICY families_update ON public.families
  FOR UPDATE TO authenticated
  USING (id = public.current_family_id())
  WITH CHECK (id = public.current_family_id());

-- parents (own row + same-family co-parents)
CREATE POLICY parents_select ON public.parents
  FOR SELECT TO authenticated
  USING (family_id = public.current_family_id());

CREATE POLICY parents_update ON public.parents
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND family_id = public.current_family_id());

-- children
CREATE POLICY children_select ON public.children
  FOR SELECT TO authenticated
  USING (family_id = public.current_family_id());

CREATE POLICY children_insert ON public.children
  FOR INSERT TO authenticated
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY children_update ON public.children
  FOR UPDATE TO authenticated
  USING (family_id = public.current_family_id())
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY children_delete ON public.children
  FOR DELETE TO authenticated
  USING (family_id = public.current_family_id());

-- pets (via child family)
CREATE POLICY pets_select ON public.pets
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = pets.child_id AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY pets_insert ON public.pets
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = pets.child_id AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY pets_update ON public.pets
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = pets.child_id AND c.family_id = public.current_family_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = pets.child_id AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY pets_delete ON public.pets
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = pets.child_id AND c.family_id = public.current_family_id()
    )
  );

-- tasks
CREATE POLICY tasks_select ON public.tasks
  FOR SELECT TO authenticated
  USING (family_id = public.current_family_id());

CREATE POLICY tasks_insert ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY tasks_update ON public.tasks
  FOR UPDATE TO authenticated
  USING (family_id = public.current_family_id())
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY tasks_delete ON public.tasks
  FOR DELETE TO authenticated
  USING (family_id = public.current_family_id());

-- task_assignments
CREATE POLICY task_assignments_select ON public.task_assignments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = task_assignments.child_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY task_assignments_insert ON public.task_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = task_assignments.child_id
        AND c.family_id = public.current_family_id()
    )
    AND EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_assignments.task_id
        AND t.family_id = public.current_family_id()
    )
  );

CREATE POLICY task_assignments_update ON public.task_assignments
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = task_assignments.child_id
        AND c.family_id = public.current_family_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = task_assignments.child_id
        AND c.family_id = public.current_family_id()
    )
    AND EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_assignments.task_id
        AND t.family_id = public.current_family_id()
    )
  );

CREATE POLICY task_assignments_delete ON public.task_assignments
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = task_assignments.child_id
        AND c.family_id = public.current_family_id()
    )
  );

-- completions
CREATE POLICY completions_select ON public.completions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.task_assignments ta
      JOIN public.children c ON c.id = ta.child_id
      WHERE ta.id = completions.assignment_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY completions_insert ON public.completions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.task_assignments ta
      JOIN public.children c ON c.id = ta.child_id
      WHERE ta.id = completions.assignment_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY completions_update ON public.completions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.task_assignments ta
      JOIN public.children c ON c.id = ta.child_id
      WHERE ta.id = completions.assignment_id
        AND c.family_id = public.current_family_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.task_assignments ta
      JOIN public.children c ON c.id = ta.child_id
      WHERE ta.id = completions.assignment_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY completions_delete ON public.completions
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.task_assignments ta
      JOIN public.children c ON c.id = ta.child_id
      WHERE ta.id = completions.assignment_id
        AND c.family_id = public.current_family_id()
    )
  );

-- rewards
CREATE POLICY rewards_select ON public.rewards
  FOR SELECT TO authenticated
  USING (family_id = public.current_family_id());

CREATE POLICY rewards_insert ON public.rewards
  FOR INSERT TO authenticated
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY rewards_update ON public.rewards
  FOR UPDATE TO authenticated
  USING (family_id = public.current_family_id())
  WITH CHECK (family_id = public.current_family_id());

CREATE POLICY rewards_delete ON public.rewards
  FOR DELETE TO authenticated
  USING (family_id = public.current_family_id());

-- redemptions
CREATE POLICY redemptions_select ON public.redemptions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = redemptions.child_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY redemptions_insert ON public.redemptions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = redemptions.child_id
        AND c.family_id = public.current_family_id()
    )
    AND EXISTS (
      SELECT 1 FROM public.rewards r
      WHERE r.id = redemptions.reward_id
        AND r.family_id = public.current_family_id()
    )
  );

CREATE POLICY redemptions_update ON public.redemptions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = redemptions.child_id
        AND c.family_id = public.current_family_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = redemptions.child_id
        AND c.family_id = public.current_family_id()
    )
  );

CREATE POLICY redemptions_delete ON public.redemptions
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = redemptions.child_id
        AND c.family_id = public.current_family_id()
    )
  );

-- Grants for Data API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- ---------------------------------------------------------------------------
-- Sign-up / profile RPCs
-- ---------------------------------------------------------------------------

-- Atomically create family + parents row for the calling auth user.
CREATE OR REPLACE FUNCTION public.create_family(
  family_name text,
  display_name text,
  pin_hash text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_family_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF EXISTS (SELECT 1 FROM public.parents WHERE id = v_uid) THEN
    RAISE EXCEPTION 'parent already belongs to a family';
  END IF;

  IF family_name IS NULL OR char_length(btrim(family_name)) = 0 THEN
    RAISE EXCEPTION 'family_name required';
  END IF;

  IF display_name IS NULL OR char_length(btrim(display_name)) = 0 THEN
    RAISE EXCEPTION 'display_name required';
  END IF;

  IF pin_hash IS NULL OR char_length(pin_hash) < 32 THEN
    RAISE EXCEPTION 'pin_hash required (hex digest, >= 32 chars)';
  END IF;

  INSERT INTO public.families (name)
  VALUES (btrim(family_name))
  RETURNING id INTO v_family_id;

  INSERT INTO public.parents (id, family_id, display_name, pin_hash)
  VALUES (v_uid, v_family_id, btrim(display_name), pin_hash);

  RETURN v_family_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_family(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_family(text, text, text) TO authenticated;

-- Create a child and their pet in one transaction for the caller's family.
CREATE OR REPLACE FUNCTION public.create_child_with_pet(
  name text,
  age integer,
  avatar text,
  pet_type text,
  pet_name text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_child_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF v_family_id IS NULL THEN
    RAISE EXCEPTION 'no family for current user';
  END IF;

  IF name IS NULL OR char_length(btrim(name)) = 0 THEN
    RAISE EXCEPTION 'name required';
  END IF;

  IF age IS NULL OR age < 0 OR age > 18 THEN
    RAISE EXCEPTION 'age must be between 0 and 18';
  END IF;

  IF pet_type IS NULL OR char_length(btrim(pet_type)) = 0 THEN
    RAISE EXCEPTION 'pet_type required';
  END IF;

  IF pet_name IS NULL OR char_length(btrim(pet_name)) = 0 THEN
    RAISE EXCEPTION 'pet_name required';
  END IF;

  INSERT INTO public.children (family_id, name, age, avatar)
  VALUES (v_family_id, btrim(name), age, avatar)
  RETURNING id INTO v_child_id;

  INSERT INTO public.pets (child_id, type, name)
  VALUES (v_child_id, btrim(pet_type), btrim(pet_name));

  RETURN v_child_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_child_with_pet(text, integer, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_child_with_pet(text, integer, text, text, text) TO authenticated;

-- Compare a client-produced PIN hash to the stored hash for auth.uid().
CREATE OR REPLACE FUNCTION public.verify_pin(candidate_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT pin_hash INTO v_stored
  FROM public.parents
  WHERE id = auth.uid();

  IF v_stored IS NULL OR candidate_hash IS NULL THEN
    RETURN false;
  END IF;

  RETURN v_stored = candidate_hash;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_pin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_pin(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_pin(new_pin_hash text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF new_pin_hash IS NULL OR char_length(new_pin_hash) < 32 THEN
    RAISE EXCEPTION 'new_pin_hash required (hex digest, >= 32 chars)';
  END IF;

  UPDATE public.parents
  SET pin_hash = new_pin_hash
  WHERE id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'parent row not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_pin(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_pin(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Server logic RPCs (family-checked, SECURITY DEFINER)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.approve_completion(completion_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_completion public.completions%ROWTYPE;
  v_assignment public.task_assignments%ROWTYPE;
  v_task public.tasks%ROWTYPE;
  v_child public.children%ROWTYPE;
  v_pet public.pets%ROWTYPE;
  v_today date := (timezone('utc', now()))::date;
  v_new_active_days integer;
BEGIN
  IF auth.uid() IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated or no family';
  END IF;

  SELECT * INTO v_completion
  FROM public.completions
  WHERE id = completion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'completion not found';
  END IF;

  IF v_completion.status <> 'pending' THEN
    RAISE EXCEPTION 'completion is not pending';
  END IF;

  SELECT * INTO v_assignment
  FROM public.task_assignments
  WHERE id = v_completion.assignment_id
  FOR UPDATE;

  SELECT * INTO v_task
  FROM public.tasks
  WHERE id = v_assignment.task_id;

  SELECT * INTO v_child
  FROM public.children
  WHERE id = v_assignment.child_id
  FOR UPDATE;

  IF v_child.family_id IS DISTINCT FROM v_family_id
     OR v_task.family_id IS DISTINCT FROM v_family_id THEN
    RAISE EXCEPTION 'completion not in current family';
  END IF;

  UPDATE public.completions
  SET status = 'approved'
  WHERE id = completion_id;

  UPDATE public.children
  SET coins = coins + v_task.coins
  WHERE id = v_child.id;

  SELECT * INTO v_pet
  FROM public.pets
  WHERE child_id = v_child.id
  FOR UPDATE;

  IF FOUND THEN
    v_new_active_days := v_pet.active_days;
    IF v_pet.last_active IS DISTINCT FROM v_today THEN
      v_new_active_days := v_pet.active_days + 1;
    END IF;

    UPDATE public.pets
    SET
      happiness = LEAST(100, happiness + 15),
      hunger = LEAST(100, hunger + 20),
      last_active = v_today,
      active_days = v_new_active_days,
      stage = LEAST(3, 1 + (v_new_active_days / 7))
    WHERE id = v_pet.id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_completion(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_completion(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.return_completion(completion_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_completion public.completions%ROWTYPE;
  v_assignment public.task_assignments%ROWTYPE;
  v_child public.children%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated or no family';
  END IF;

  SELECT * INTO v_completion
  FROM public.completions
  WHERE id = completion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'completion not found';
  END IF;

  IF v_completion.status <> 'pending' THEN
    RAISE EXCEPTION 'completion is not pending';
  END IF;

  SELECT * INTO v_assignment
  FROM public.task_assignments
  WHERE id = v_completion.assignment_id;

  SELECT * INTO v_child
  FROM public.children
  WHERE id = v_assignment.child_id;

  IF v_child.family_id IS DISTINCT FROM v_family_id THEN
    RAISE EXCEPTION 'completion not in current family';
  END IF;

  -- No coin change, no pet punishment — iron rule: no punishments.
  UPDATE public.completions
  SET status = 'returned'
  WHERE id = completion_id;
END;
$$;

REVOKE ALL ON FUNCTION public.return_completion(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.return_completion(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_redemption(
  reward_id uuid,
  child_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_reward public.rewards%ROWTYPE;
  v_child public.children%ROWTYPE;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated or no family';
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = reward_id;
  IF NOT FOUND OR v_reward.family_id IS DISTINCT FROM v_family_id THEN
    RAISE EXCEPTION 'reward not in current family';
  END IF;

  SELECT * INTO v_child FROM public.children WHERE id = child_id;
  IF NOT FOUND OR v_child.family_id IS DISTINCT FROM v_family_id THEN
    RAISE EXCEPTION 'child not in current family';
  END IF;

  -- Coins are NOT deducted here; deduction happens on fulfil only.
  INSERT INTO public.redemptions (reward_id, child_id, status)
  VALUES (reward_id, child_id, 'requested')
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_redemption(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_redemption(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.resolve_redemption(
  redemption_id uuid,
  fulfil boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_redemption public.redemptions%ROWTYPE;
  v_reward public.rewards%ROWTYPE;
  v_child public.children%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated or no family';
  END IF;

  SELECT * INTO v_redemption
  FROM public.redemptions
  WHERE id = redemption_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'redemption not found';
  END IF;

  IF v_redemption.status <> 'requested' THEN
    RAISE EXCEPTION 'redemption is not requested';
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = v_redemption.reward_id;
  SELECT * INTO v_child
  FROM public.children
  WHERE id = v_redemption.child_id
  FOR UPDATE;

  IF v_reward.family_id IS DISTINCT FROM v_family_id
     OR v_child.family_id IS DISTINCT FROM v_family_id THEN
    RAISE EXCEPTION 'redemption not in current family';
  END IF;

  IF NOT fulfil THEN
    UPDATE public.redemptions
    SET status = 'declined'
    WHERE id = redemption_id;
    RETURN;
  END IF;

  IF v_child.coins < v_reward.cost THEN
    RAISE EXCEPTION 'insufficient coins';
  END IF;

  UPDATE public.children
  SET coins = coins - v_reward.cost
  WHERE id = v_child.id;

  UPDATE public.redemptions
  SET status = 'fulfilled'
  WHERE id = redemption_id;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_redemption(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_redemption(uuid, boolean) TO authenticated;

-- Reduce happiness/hunger by 5, never below 20 (pet never "dies").
CREATE OR REPLACE FUNCTION public.daily_decay()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pets
  SET
    happiness = GREATEST(20, happiness - 5),
    hunger = GREATEST(20, hunger - 5);
END;
$$;

REVOKE ALL ON FUNCTION public.daily_decay() FROM PUBLIC;
-- Cron / service role only — must not be callable by any parent session.
GRANT EXECUTE ON FUNCTION public.daily_decay() TO service_role;

-- Schedule via pg_cron when the extension exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'kids-chores-daily-decay',
      '0 3 * * *',
      $cron$SELECT public.daily_decay();$cron$
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Could not schedule daily_decay via pg_cron: %', SQLERRM;
END;
$$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.completions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.redemptions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.children;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pets;
