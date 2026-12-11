-- Integration tests for kids-chores schema / RLS / RPCs.
-- Runner applies auth stub + migration first, then this file as a superuser
-- that SET ROLEs to authenticated for RLS checks.

CREATE SCHEMA IF NOT EXISTS test;
GRANT USAGE ON SCHEMA test TO authenticated;
GRANT USAGE ON SCHEMA test TO postgres;

CREATE OR REPLACE FUNCTION test.assert(condition boolean, message text)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT condition THEN
    PERFORM set_config(
      'app.failures',
      (COALESCE(NULLIF(current_setting('app.failures', true), ''), '0')::int + 1)::text,
      false
    );
    RAISE WARNING 'FAIL: %', message;
  ELSE
    RAISE NOTICE 'PASS: %', message;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION test.login(uid uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE 'SET ROLE authenticated';
  PERFORM set_config('request.jwt.claim.sub', uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
END;
$$;

CREATE OR REPLACE FUNCTION test.logout()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '', true);
  EXECUTE 'RESET ROLE';
END;
$$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test TO postgres;

DO $$
DECLARE
  u1 uuid := '11111111-1111-1111-1111-111111111111';
  u2 uuid := '22222222-2222-2222-2222-222222222222';
  fam1 uuid;
  fam2 uuid;
  child1 uuid;
  child2 uuid;
  task1 uuid;
  assign1 uuid;
  comp1 uuid;
  reward1 uuid;
  red1 uuid;
  red2 uuid;
  v_coins int;
  v_happiness int;
  v_hunger int;
  v_stage int;
  v_active int;
  v_status text;
  v_visible int;
  v_last date;
BEGIN
  PERFORM set_config('app.failures', '0', false);

  INSERT INTO auth.users (id, email) VALUES
    (u1, 'parent1@example.com'),
    (u2, 'parent2@example.com')
  ON CONFLICT (id) DO NOTHING;

  -- ------------------------------------------------------------------
  -- Sign-up
  -- ------------------------------------------------------------------
  PERFORM test.login(u1);
  fam1 := public.create_family('Family One', 'Parent One', repeat('a', 64));
  PERFORM test.assert(fam1 IS NOT NULL, 'create_family returns family id');
  PERFORM test.assert(public.current_family_id() = fam1, 'current_family_id after signup');
  PERFORM test.assert(public.verify_pin(repeat('a', 64)), 'verify_pin accepts matching hash');
  PERFORM test.assert(NOT public.verify_pin(repeat('b', 64)), 'verify_pin rejects wrong hash');

  PERFORM test.login(u2);
  fam2 := public.create_family('Family Two', 'Parent Two', repeat('c', 64));
  PERFORM test.assert(fam2 IS DISTINCT FROM fam1, 'second family is distinct');

  -- ------------------------------------------------------------------
  -- Children + pets
  -- ------------------------------------------------------------------
  PERFORM test.login(u1);
  child1 := public.create_child_with_pet('Yael', 7, 'fox', 'dragon', 'Draco');
  PERFORM test.assert(child1 IS NOT NULL, 'create_child_with_pet returns child id');

  SELECT stage, happiness, hunger, active_days
  INTO v_stage, v_happiness, v_hunger, v_active
  FROM public.pets WHERE child_id = child1;

  PERFORM test.assert(
    v_stage = 1 AND v_happiness = 80 AND v_hunger = 80 AND v_active = 0,
    'new pet defaults stage=1 happiness/hunger=80 active_days=0'
  );

  PERFORM test.login(u2);
  child2 := public.create_child_with_pet('Noam', 5, 'cat', 'bunny', 'Fluff');

  -- ------------------------------------------------------------------
  -- RLS isolation
  -- ------------------------------------------------------------------
  PERFORM test.login(u1);
  SELECT count(*) INTO v_visible FROM public.children;
  PERFORM test.assert(v_visible = 1, 'RLS: parent1 sees exactly 1 child');

  SELECT count(*) INTO v_visible FROM public.children WHERE id = child2;
  PERFORM test.assert(v_visible = 0, 'RLS: parent1 cannot see parent2 child');

  SELECT count(*) INTO v_visible FROM public.pets WHERE child_id = child2;
  PERFORM test.assert(v_visible = 0, 'RLS: parent1 cannot see parent2 pet');

  SELECT count(*) INTO v_visible FROM public.families;
  PERFORM test.assert(v_visible = 1, 'RLS: parent1 sees only own family');

  PERFORM test.login(u2);
  SELECT count(*) INTO v_visible FROM public.children;
  PERFORM test.assert(v_visible = 1, 'RLS: parent2 sees exactly 1 child');

  -- ------------------------------------------------------------------
  -- Task / assignment / completion fixtures (as family 1)
  -- ------------------------------------------------------------------
  PERFORM test.login(u1);

  INSERT INTO public.tasks (family_id, title_he, title_en, icon, coins)
  VALUES (fam1, 'לסדר חדר', 'Tidy room', 'broom', 10)
  RETURNING id INTO task1;

  INSERT INTO public.task_assignments (task_id, child_id, days_of_week)
  VALUES (task1, child1, ARRAY[0,1,2,3,4,5,6])
  RETURNING id INTO assign1;

  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE, 'pending')
  RETURNING id INTO comp1;

  -- ------------------------------------------------------------------
  -- approve_completion: coins + caps
  -- ------------------------------------------------------------------
  -- Direct pet tweak via SECURITY DEFINER path: temporarily reset role
  PERFORM test.logout();
  UPDATE public.pets
  SET happiness = 95, hunger = 90
  WHERE child_id = child1;

  PERFORM test.login(u1);
  PERFORM public.approve_completion(comp1);

  SELECT coins INTO v_coins FROM public.children WHERE id = child1;
  PERFORM test.assert(v_coins = 10, 'approve_completion adds task coins');

  SELECT happiness, hunger, active_days, stage, last_active
  INTO v_happiness, v_hunger, v_active, v_stage, v_last
  FROM public.pets WHERE child_id = child1;

  PERFORM test.assert(v_happiness = 100, 'approve happiness capped at 100 (95+15)');
  PERFORM test.assert(v_hunger = 100, 'approve hunger capped at 100 (90+20)');
  PERFORM test.assert(v_active = 1, 'approve increments active_days on new day');
  PERFORM test.assert(v_stage = 1, 'stage still 1 after 1 active day');
  PERFORM test.assert(v_last = (timezone('utc', now()))::date, 'last_active set to today');

  SELECT status INTO v_status FROM public.completions WHERE id = comp1;
  PERFORM test.assert(v_status = 'approved', 'completion status becomes approved');

  -- Same calendar day: active_days must not bump again
  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE - 1, 'pending')
  RETURNING id INTO comp1;

  PERFORM test.logout();
  UPDATE public.pets
  SET last_active = (timezone('utc', now()))::date
  WHERE child_id = child1;

  PERFORM test.login(u1);
  PERFORM public.approve_completion(comp1);
  SELECT active_days INTO v_active FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_active = 1, 'same-day approve does not increment active_days again');

  -- ------------------------------------------------------------------
  -- return_completion: no punishment
  -- ------------------------------------------------------------------
  SELECT coins INTO v_coins FROM public.children WHERE id = child1;
  SELECT happiness INTO v_happiness FROM public.pets WHERE child_id = child1;

  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE - 2, 'pending')
  RETURNING id INTO comp1;

  PERFORM public.return_completion(comp1);
  SELECT status INTO v_status FROM public.completions WHERE id = comp1;
  PERFORM test.assert(v_status = 'returned', 'return_completion sets returned');
  PERFORM test.assert(
    (SELECT coins FROM public.children WHERE id = child1) = v_coins,
    'return_completion does not change coins'
  );
  PERFORM test.assert(
    (SELECT happiness FROM public.pets WHERE child_id = child1) = v_happiness,
    'return_completion does not change pet happiness'
  );

  -- ------------------------------------------------------------------
  -- Stage progression
  -- ------------------------------------------------------------------
  PERFORM test.logout();
  UPDATE public.pets
  SET active_days = 6, last_active = CURRENT_DATE - 10, stage = 1,
      happiness = 50, hunger = 50
  WHERE child_id = child1;

  PERFORM test.login(u1);
  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE - 3, 'pending')
  RETURNING id INTO comp1;
  PERFORM public.approve_completion(comp1);

  SELECT active_days, stage INTO v_active, v_stage
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_active = 7 AND v_stage = 2, '7 active days raises stage to 2');

  PERFORM test.logout();
  UPDATE public.pets
  SET active_days = 13, last_active = CURRENT_DATE - 10, stage = 2
  WHERE child_id = child1;

  PERFORM test.login(u1);
  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE - 4, 'pending')
  RETURNING id INTO comp1;
  PERFORM public.approve_completion(comp1);

  SELECT active_days, stage INTO v_active, v_stage
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_active = 14 AND v_stage = 3, '14 active days raises stage to 3');

  PERFORM test.logout();
  UPDATE public.pets
  SET active_days = 20, last_active = CURRENT_DATE - 10, stage = 3
  WHERE child_id = child1;

  PERFORM test.login(u1);
  INSERT INTO public.completions (assignment_id, date, status)
  VALUES (assign1, CURRENT_DATE - 5, 'pending')
  RETURNING id INTO comp1;
  PERFORM public.approve_completion(comp1);
  SELECT stage INTO v_stage FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_stage = 3, 'stage capped at 3');

  -- ------------------------------------------------------------------
  -- daily_decay floor of 20
  -- ------------------------------------------------------------------
  PERFORM test.logout();
  UPDATE public.pets SET happiness = 22, hunger = 21 WHERE child_id = child1;
  -- daily_decay is service_role / owner only (cron)
  PERFORM public.daily_decay();
  SELECT happiness, hunger INTO v_happiness, v_hunger
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_happiness = 20 AND v_hunger = 20,
    'daily_decay reduces by 5 but not below 20');

  PERFORM public.daily_decay();
  SELECT happiness, hunger INTO v_happiness, v_hunger
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_happiness = 20 AND v_hunger = 20,
    'daily_decay stays at floor 20');

  UPDATE public.pets SET happiness = 50, hunger = 50 WHERE child_id = child1;
  PERFORM public.daily_decay();
  SELECT happiness, hunger INTO v_happiness, v_hunger
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_happiness = 45 AND v_hunger = 45,
    'daily_decay subtracts 5 when above floor');

  -- ------------------------------------------------------------------
  -- Redemption rules
  -- ------------------------------------------------------------------
  PERFORM test.logout();
  UPDATE public.children SET coins = 15 WHERE id = child1;

  PERFORM test.login(u1);
  INSERT INTO public.rewards (family_id, title, icon, cost)
  VALUES (fam1, 'Ice cream', 'ice', 10)
  RETURNING id INTO reward1;

  red1 := public.request_redemption(reward1, child1);
  PERFORM test.assert(red1 IS NOT NULL, 'request_redemption returns id');
  PERFORM test.assert(
    (SELECT coins FROM public.children WHERE id = child1) = 15,
    'request_redemption does not deduct coins'
  );
  PERFORM test.assert(
    (SELECT status FROM public.redemptions WHERE id = red1) = 'requested',
    'request_redemption status is requested'
  );

  red2 := public.request_redemption(reward1, child1);
  PERFORM public.resolve_redemption(red2, false);
  PERFORM test.assert(
    (SELECT status FROM public.redemptions WHERE id = red2) = 'declined',
    'resolve_redemption(false) declines'
  );
  PERFORM test.assert(
    (SELECT coins FROM public.children WHERE id = child1) = 15,
    'decline does not deduct coins'
  );

  PERFORM public.resolve_redemption(red1, true);
  PERFORM test.assert(
    (SELECT status FROM public.redemptions WHERE id = red1) = 'fulfilled',
    'resolve_redemption(true) fulfils'
  );
  PERFORM test.assert(
    (SELECT coins FROM public.children WHERE id = child1) = 5,
    'fulfilil deducts reward cost'
  );

  PERFORM test.logout();
  UPDATE public.children SET coins = 3 WHERE id = child1;

  PERFORM test.login(u1);
  red1 := public.request_redemption(reward1, child1);
  BEGIN
    PERFORM public.resolve_redemption(red1, true);
    PERFORM test.assert(false, 'fulfilil with insufficient coins should raise');
  EXCEPTION
    WHEN OTHERS THEN
      PERFORM test.assert(
        SQLERRM ILIKE '%insufficient%',
        'fulfilil with insufficient coins raises insufficient coins'
      );
  END;
  PERFORM test.assert(
    (SELECT coins FROM public.children WHERE id = child1) = 3,
    'failed fulfil leaves coins unchanged'
  );
  PERFORM test.assert(
    (SELECT status FROM public.redemptions WHERE id = red1) = 'requested',
    'failed fulfil leaves redemption requested'
  );

  -- ------------------------------------------------------------------
  -- Cross-family approve rejected
  -- ------------------------------------------------------------------
  SELECT c.id INTO comp1
  FROM public.completions c
  JOIN public.task_assignments ta ON ta.id = c.assignment_id
  WHERE ta.child_id = child1 AND c.status = 'returned'
  LIMIT 1;

  PERFORM test.logout();
  UPDATE public.completions SET status = 'pending' WHERE id = comp1;

  PERFORM test.login(u2);
  BEGIN
    PERFORM public.approve_completion(comp1);
    PERFORM test.assert(false, 'cross-family approve_completion should fail');
  EXCEPTION
    WHEN OTHERS THEN
      PERFORM test.assert(
        SQLERRM ILIKE '%family%' OR SQLERRM ILIKE '%not found%',
        'cross-family approve_completion is rejected'
      );
  END;

  PERFORM test.logout();
  RAISE NOTICE '---- failures: % ----', current_setting('app.failures', true);
END;
$$;

DO $$
BEGIN
  IF COALESCE(NULLIF(current_setting('app.failures', true), ''), '0')::int > 0 THEN
    RAISE EXCEPTION 'Schema tests failed: % assertion(s)',
      current_setting('app.failures', true);
  END IF;
END;
$$;
