-- Stage 5: reinforce daily_decay scheduling (idempotent; guarded if pg_cron missing).
-- Floor of 20 is enforced inside public.daily_decay() from the base schema.

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available; use Edge Function daily-decay or external cron';
END;
$$;

DO $$
DECLARE
  v_job_id bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    RAISE NOTICE 'Skipping daily_decay cron schedule (extension missing)';
    RETURN;
  END IF;

  -- Unschedule previous job name if present (cron.unschedule by name on newer pg_cron).
  BEGIN
    PERFORM cron.unschedule('kids-chores-daily-decay');
  EXCEPTION
    WHEN OTHERS THEN
      -- Older pg_cron: ignore if job missing / API differs.
      NULL;
  END;

  SELECT cron.schedule(
    'kids-chores-daily-decay',
    '0 3 * * *',
    $cron$SELECT public.daily_decay();$cron$
  ) INTO v_job_id;

  RAISE NOTICE 'Scheduled kids-chores-daily-decay as job %', v_job_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Could not schedule daily_decay via pg_cron: %', SQLERRM;
END;
$$;

-- Re-assert floor math for operators reading migrations:
-- UPDATE pets SET happiness = GREATEST(20, happiness - 5), hunger = GREATEST(20, hunger - 5);
COMMENT ON FUNCTION public.daily_decay() IS
  'Subtracts 5 from pet happiness/hunger; never below 20. service_role / cron only.';
