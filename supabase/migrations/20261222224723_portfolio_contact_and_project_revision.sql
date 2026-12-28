-- Apply before deploying the new CMS. The current form can still insert directly.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE SCHEMA IF NOT EXISTS portfolio_private;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION portfolio_private.bump_project_revision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION portfolio_private.bump_project_revision() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER portfolio_project_revision
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION portfolio_private.bump_project_revision();

CREATE INDEX IF NOT EXISTS messages_created_at_idx ON public.messages (created_at);

-- The trigger can count recent submissions without granting visitors inbox reads.
-- Only the original INSERT runs as the caller and is still subject to RLS.
CREATE OR REPLACE FUNCTION portfolio_private.guard_contact()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
SET timezone = 'UTC'
AS $$
DECLARE
  previous public.messages%ROWTYPE;
  received timestamp;
  recent_total integer;
  recent_email integer;
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.lastname := btrim(NEW.lastname);
  NEW.email := lower(btrim(NEW.email));
  NEW.subject := btrim(NEW.subject);
  NEW.message := btrim(NEW.message);
  IF (char_length(NEW.name) BETWEEN 2 AND 100
    AND char_length(NEW.lastname) BETWEEN 1 AND 100
    AND char_length(NEW.email) BETWEEN 5 AND 254
    AND NEW.email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    AND char_length(NEW.subject) BETWEEN 3 AND 180
    AND char_length(NEW.message) BETWEEN 10 AND 1000
    AND NEW.is_read IS NOT TRUE AND NEW.id IS NOT NULL) IS NOT TRUE THEN
    RAISE insufficient_privilege USING MESSAGE = 'Invalid contact submission';
  END IF;

  -- Serialize quota checks and retries for this low-volume inbox only.
  PERFORM pg_catalog.pg_advisory_xact_lock(20261222, 1);
  SELECT * INTO previous FROM public.messages WHERE id = NEW.id;
  IF FOUND THEN
    IF (previous.name, previous.lastname, previous.email, previous.subject, previous.message)
      IS NOT DISTINCT FROM (NEW.name, NEW.lastname, NEW.email, NEW.subject, NEW.message) THEN
      RETURN NULL;
    END IF;
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Submission conflict';
  END IF;

  received := clock_timestamp();
  SELECT count(*) FILTER (WHERE created_at > received - interval '1 minute'),
         count(*) FILTER (WHERE lower(email) = NEW.email)
    INTO recent_total, recent_email
    FROM public.messages WHERE created_at > received - interval '10 minutes';
  IF recent_email >= 3 OR recent_total >= 30 THEN
    RAISE SQLSTATE 'PT429' USING MESSAGE = 'Please retry later';
  END IF;
  NEW.created_at := received;
  NEW.is_read := false;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION portfolio_private.guard_contact() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER portfolio_contact_guard
  BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION portfolio_private.guard_contact();

NOTIFY pgrst, 'reload schema';
COMMIT;
