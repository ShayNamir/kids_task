-- Stage 5: push_tokens RLS + daily_decay floor re-check.
\set ON_ERROR_STOP on

DO $$
DECLARE
  u1 uuid := '33333333-3333-3333-3333-333333333333';
  u2 uuid := '44444444-4444-4444-4444-444444444444';
  fam1 uuid;
  fam2 uuid;
  child1 uuid;
  token_id uuid;
  v_count integer;
  v_happy integer;
  v_hunger integer;
BEGIN
  PERFORM set_config('app.failures', '0', false);

  INSERT INTO auth.users (id, email) VALUES
    (u1, 'notify1@example.com'),
    (u2, 'notify2@example.com')
  ON CONFLICT (id) DO NOTHING;

  PERFORM test.login(u1);
  fam1 := public.create_family('Notify Family', 'Notify Parent', repeat('d', 64));
  child1 := public.create_child_with_pet('Noa', 6, 'owl', 'bunny', 'Fluff');

  token_id := public.register_push_token(
    'ExponentPushToken[test-parent-notify]',
    'parent',
    NULL,
    'ios'
  );
  PERFORM test.assert(token_id IS NOT NULL, 'register_push_token returns id');

  SELECT count(*) INTO v_count
  FROM public.push_tokens
  WHERE parent_id = u1;
  PERFORM test.assert(v_count >= 1, 'parent can read own push tokens');

  BEGIN
    PERFORM public.register_push_token('ExponentPushToken[bad-kid]', 'kid', NULL, 'ios');
    PERFORM test.assert(false, 'kid token without child_id should fail');
  EXCEPTION
    WHEN OTHERS THEN
      PERFORM test.assert(true, 'kid token without child_id rejected');
  END;

  token_id := public.register_push_token(
    'ExponentPushToken[test-kid-notify]',
    'kid',
    child1,
    'android'
  );
  PERFORM test.assert(token_id IS NOT NULL, 'register_push_token kid role works');

  PERFORM test.login(u2);
  fam2 := public.create_family('Other Notify Family', 'Other Parent', repeat('e', 64));
  SELECT count(*) INTO v_count
  FROM public.push_tokens
  WHERE token = 'ExponentPushToken[test-parent-notify]';
  PERFORM test.assert(v_count = 0, 'RLS hides other family push tokens');

  -- daily_decay floor 20 (direct call as table owner / superuser path after logout)
  PERFORM test.logout();
  UPDATE public.pets
  SET happiness = 22, hunger = 21
  WHERE child_id = child1;

  -- daily_decay is granted to service_role; as postgres superuser we can still call it.
  PERFORM public.daily_decay();

  SELECT happiness, hunger INTO v_happy, v_hunger
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(v_happy = 20, 'stage5 daily_decay happiness floor 20');
  PERFORM test.assert(v_hunger = 20, 'stage5 daily_decay hunger floor 20');

  PERFORM public.daily_decay();
  SELECT happiness, hunger INTO v_happy, v_hunger
  FROM public.pets WHERE child_id = child1;
  PERFORM test.assert(
    v_happy = 20 AND v_hunger = 20,
    'stage5 daily_decay stays at floor 20'
  );

  PERFORM test.assert(fam1 IS DISTINCT FROM fam2, 'notify families are distinct');
END;
$$;

DO $$
DECLARE
  failures int := COALESCE(NULLIF(current_setting('app.failures', true), ''), '0')::int;
BEGIN
  IF failures > 0 THEN
    RAISE EXCEPTION '% stage5 assertion(s) failed', failures;
  END IF;
  RAISE NOTICE 'Stage 5 notification/decay tests passed';
END;
$$;
