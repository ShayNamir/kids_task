-- Stage 5: push tokens + notification dispatch hooks for completions/redemptions.
-- Kids share the parent auth session; tokens are stored per parent device with a role.

CREATE TABLE public.push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES public.parents (id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES public.families (id) ON DELETE CASCADE,
  token text NOT NULL,
  device_role text NOT NULL CHECK (device_role IN ('parent', 'kid')),
  child_id uuid REFERENCES public.children (id) ON DELETE SET NULL,
  platform text,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT push_tokens_token_nonempty CHECK (char_length(btrim(token)) > 0),
  CONSTRAINT push_tokens_kid_child CHECK (
    device_role <> 'kid' OR child_id IS NOT NULL
  ),
  CONSTRAINT push_tokens_unique_device UNIQUE (parent_id, token, device_role)
);

CREATE INDEX push_tokens_family_role_idx
  ON public.push_tokens (family_id, device_role);

CREATE INDEX push_tokens_child_idx
  ON public.push_tokens (child_id)
  WHERE child_id IS NOT NULL;

ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_tokens TO authenticated;
GRANT ALL ON public.push_tokens TO service_role;

CREATE POLICY push_tokens_select ON public.push_tokens
  FOR SELECT TO authenticated
  USING (family_id = public.current_family_id() AND parent_id = auth.uid());

CREATE POLICY push_tokens_insert ON public.push_tokens
  FOR INSERT TO authenticated
  WITH CHECK (family_id = public.current_family_id() AND parent_id = auth.uid());

CREATE POLICY push_tokens_update ON public.push_tokens
  FOR UPDATE TO authenticated
  USING (family_id = public.current_family_id() AND parent_id = auth.uid())
  WITH CHECK (family_id = public.current_family_id() AND parent_id = auth.uid());

CREATE POLICY push_tokens_delete ON public.push_tokens
  FOR DELETE TO authenticated
  USING (family_id = public.current_family_id() AND parent_id = auth.uid());

-- Register / refresh an Expo push token for this parent device.
CREATE OR REPLACE FUNCTION public.register_push_token(
  p_token text,
  p_device_role text,
  p_child_id uuid DEFAULT NULL,
  p_platform text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid := public.current_family_id();
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated or no family';
  END IF;

  IF p_device_role NOT IN ('parent', 'kid') THEN
    RAISE EXCEPTION 'invalid device_role';
  END IF;

  IF p_device_role = 'kid' THEN
    IF p_child_id IS NULL THEN
      RAISE EXCEPTION 'child_id required for kid role';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.children c
      WHERE c.id = p_child_id AND c.family_id = v_family_id
    ) THEN
      RAISE EXCEPTION 'child not in current family';
    END IF;
  END IF;

  INSERT INTO public.push_tokens (
    parent_id, family_id, token, device_role, child_id, platform, updated_at
  )
  VALUES (
    auth.uid(),
    v_family_id,
    btrim(p_token),
    p_device_role,
    CASE WHEN p_device_role = 'kid' THEN p_child_id ELSE NULL END,
    p_platform,
    timezone('utc', now())
  )
  ON CONFLICT (parent_id, token, device_role)
  DO UPDATE SET
    child_id = EXCLUDED.child_id,
    platform = EXCLUDED.platform,
    family_id = EXCLUDED.family_id,
    updated_at = timezone('utc', now())
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_push_token(text, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_push_token(text, text, uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.unregister_push_token(p_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  DELETE FROM public.push_tokens
  WHERE parent_id = auth.uid()
    AND token = btrim(p_token);
END;
$$;

REVOKE ALL ON FUNCTION public.unregister_push_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unregister_push_token(text) TO authenticated;

-- Optional HTTP dispatch via pg_net when configured.
-- Set after deploy (service role / dashboard):
--   ALTER DATABASE postgres SET app.settings.notify_url = 'https://<ref>.supabase.co/functions/v1/notify';
--   ALTER DATABASE postgres SET app.settings.service_role_key = '<service_role_jwt>';
CREATE OR REPLACE FUNCTION public.dispatch_push_notification(
  p_family_id uuid,
  p_device_role text,
  p_child_id uuid,
  p_title text,
  p_body text,
  p_data jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_url text;
  v_key text;
  v_tokens text[];
  v_payload jsonb;
BEGIN
  SELECT array_agg(DISTINCT token)
  INTO v_tokens
  FROM public.push_tokens
  WHERE family_id = p_family_id
    AND device_role = p_device_role
    AND (p_child_id IS NULL OR child_id IS NULL OR child_id = p_child_id);

  IF v_tokens IS NULL OR array_length(v_tokens, 1) IS NULL THEN
    RETURN;
  END IF;

  v_payload := jsonb_build_object(
    'tokens', to_jsonb(v_tokens),
    'title', p_title,
    'body', p_body,
    'data', coalesce(p_data, '{}'::jsonb)
  );

  BEGIN
    v_url := nullif(current_setting('app.settings.notify_url', true), '');
    v_key := nullif(current_setting('app.settings.service_role_key', true), '');
  EXCEPTION
    WHEN OTHERS THEN
      v_url := NULL;
      v_key := NULL;
  END;

  IF v_url IS NULL THEN
    RAISE NOTICE 'notify_url not configured; push skipped for family %', p_family_id;
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    PERFORM net.http_post(
      url := v_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || coalesce(v_key, '')
      ),
      body := v_payload
    );
  ELSE
    RAISE NOTICE 'pg_net unavailable; push skipped (payload ready for % tokens)', array_length(v_tokens, 1);
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'dispatch_push_notification failed: %', SQLERRM;
END;
$$;

REVOKE ALL ON FUNCTION public.dispatch_push_notification(uuid, text, uuid, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dispatch_push_notification(uuid, text, uuid, text, text, jsonb) TO service_role;

-- Parent: child submitted a task completion.
CREATE OR REPLACE FUNCTION public.notify_on_completion_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assignment public.task_assignments%ROWTYPE;
  v_task public.tasks%ROWTYPE;
  v_child public.children%ROWTYPE;
  v_parent public.parents%ROWTYPE;
BEGIN
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_assignment FROM public.task_assignments WHERE id = NEW.assignment_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_task FROM public.tasks WHERE id = v_assignment.task_id;
  SELECT * INTO v_child FROM public.children WHERE id = v_assignment.child_id;
  SELECT * INTO v_parent FROM public.parents WHERE family_id = v_child.family_id LIMIT 1;

  PERFORM public.dispatch_push_notification(
    v_child.family_id,
    'parent',
    NULL,
    'בקשה ממתינה',
    v_child.name || ' סיים/ה: ' || v_task.title_he,
    jsonb_build_object(
      'kind', 'completion_pending',
      'completionId', NEW.id,
      'childId', v_child.id,
      'i18nKey', 'notifications.parentTaskDone',
      'childName', v_child.name,
      'taskTitle', v_task.title_he
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS completions_notify_insert ON public.completions;
CREATE TRIGGER completions_notify_insert
  AFTER INSERT ON public.completions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_completion_insert();

-- Kid: parent approved a completion (positive only — never punish).
CREATE OR REPLACE FUNCTION public.notify_on_completion_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_assignment public.task_assignments%ROWTYPE;
  v_task public.tasks%ROWTYPE;
  v_child public.children%ROWTYPE;
  v_parent public.parents%ROWTYPE;
BEGIN
  IF OLD.status = NEW.status OR NEW.status <> 'approved' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_assignment FROM public.task_assignments WHERE id = NEW.assignment_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_task FROM public.tasks WHERE id = v_assignment.task_id;
  SELECT * INTO v_child FROM public.children WHERE id = v_assignment.child_id;
  SELECT * INTO v_parent FROM public.parents WHERE family_id = v_child.family_id LIMIT 1;

  PERFORM public.dispatch_push_notification(
    v_child.family_id,
    'kid',
    v_child.id,
    'כל הכבוד!',
    coalesce(v_parent.display_name, 'ההורה') || ' אישר/ה! +' || v_task.coins::text || ' כוכבים',
    jsonb_build_object(
      'kind', 'completion_approved',
      'completionId', NEW.id,
      'childId', v_child.id,
      'stars', v_task.coins,
      'i18nKey', 'notifications.kidApproved',
      'parentName', coalesce(v_parent.display_name, 'ההורה')
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS completions_notify_update ON public.completions;
CREATE TRIGGER completions_notify_update
  AFTER UPDATE OF status ON public.completions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_completion_update();

-- Parent: child requested a reward.
CREATE OR REPLACE FUNCTION public.notify_on_redemption_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reward public.rewards%ROWTYPE;
  v_child public.children%ROWTYPE;
BEGIN
  IF NEW.status <> 'requested' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = NEW.reward_id;
  SELECT * INTO v_child FROM public.children WHERE id = NEW.child_id;

  PERFORM public.dispatch_push_notification(
    v_child.family_id,
    'parent',
    NULL,
    'בקשת פרס',
    v_child.name || ' מבקש/ת: ' || v_reward.title,
    jsonb_build_object(
      'kind', 'redemption_requested',
      'redemptionId', NEW.id,
      'childId', v_child.id,
      'i18nKey', 'notifications.parentRewardAsk',
      'childName', v_child.name,
      'rewardTitle', v_reward.title
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS redemptions_notify_insert ON public.redemptions;
CREATE TRIGGER redemptions_notify_insert
  AFTER INSERT ON public.redemptions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_redemption_insert();

-- Kid: reward fulfilled (positive).
CREATE OR REPLACE FUNCTION public.notify_on_redemption_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reward public.rewards%ROWTYPE;
  v_child public.children%ROWTYPE;
  v_parent public.parents%ROWTYPE;
BEGIN
  IF OLD.status = NEW.status OR NEW.status <> 'fulfilled' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = NEW.reward_id;
  SELECT * INTO v_child FROM public.children WHERE id = NEW.child_id;
  SELECT * INTO v_parent FROM public.parents WHERE family_id = v_child.family_id LIMIT 1;

  PERFORM public.dispatch_push_notification(
    v_child.family_id,
    'kid',
    v_child.id,
    'יש פרס!',
    coalesce(v_parent.display_name, 'ההורה') || ' אישר/ה את הפרס: ' || v_reward.title,
    jsonb_build_object(
      'kind', 'redemption_fulfilled',
      'redemptionId', NEW.id,
      'childId', v_child.id,
      'i18nKey', 'notifications.kidRewardReady',
      'parentName', coalesce(v_parent.display_name, 'ההורה'),
      'rewardTitle', v_reward.title
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS redemptions_notify_update ON public.redemptions;
CREATE TRIGGER redemptions_notify_update
  AFTER UPDATE OF status ON public.redemptions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_redemption_update();
