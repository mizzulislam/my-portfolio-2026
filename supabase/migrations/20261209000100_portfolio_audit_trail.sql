BEGIN;

CREATE SCHEMA IF NOT EXISTS portfolio_private;
REVOKE ALL ON SCHEMA portfolio_private FROM PUBLIC;

CREATE TABLE IF NOT EXISTS public.portfolio_audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid,
  table_name text NOT NULL,
  operation text NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
  row_id text
);

ALTER TABLE public.portfolio_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portfolio_audit_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.portfolio_audit_events TO authenticated;
DROP POLICY IF EXISTS "Read portfolio audit events" ON public.portfolio_audit_events;
CREATE POLICY "Read portfolio audit events" ON public.portfolio_audit_events
  FOR SELECT TO authenticated USING ((SELECT public.is_portfolio_admin()));

CREATE OR REPLACE FUNCTION portfolio_private.log_content_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.portfolio_audit_events (actor_id, table_name, operation, row_id)
  VALUES (
    auth.uid(), TG_TABLE_NAME, TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN OLD.id::text ELSE NEW.id::text END
  );
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION portfolio_private.log_content_change() FROM PUBLIC;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'projects', 'certifications', 'cert_categories', 'education', 'experience',
    'skills', 'hard_skills', 'soft_skills', 'about_photos', 'site_settings', 'messages'
  ] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NULL THEN
      CONTINUE;
    END IF;

    EXECUTE format('DROP TRIGGER IF EXISTS portfolio_audit_change ON public.%I', table_name);
    IF table_name = 'messages' THEN
      EXECUTE format('CREATE TRIGGER portfolio_audit_change AFTER UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION portfolio_private.log_content_change()', table_name);
    ELSE
      EXECUTE format('CREATE TRIGGER portfolio_audit_change AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION portfolio_private.log_content_change()', table_name);
    END IF;
  END LOOP;
END;
$$;

COMMIT;
