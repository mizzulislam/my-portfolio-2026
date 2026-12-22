-- Remove direct table-maintenance privileges from the Data API roles.
-- RLS does not protect TRUNCATE. This migration is idempotent and skips
-- optional relations that are not present in an older installation.
BEGIN;

DO $$
DECLARE
  relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY[
    'projects', 'certifications', 'cert_categories', 'education', 'experience',
    'skills', 'hard_skills', 'soft_skills', 'about_photos', 'messages',
    'site_settings', 'portfolio_audit_events'
  ] LOOP
    IF to_regclass(format('public.%I', relation_name)) IS NOT NULL THEN
      EXECUTE format(
        'REVOKE TRUNCATE ON TABLE public.%I FROM anon, authenticated',
        relation_name
      );
    END IF;
  END LOOP;

  IF to_regclass('storage.objects') IS NOT NULL THEN
    REVOKE TRUNCATE ON TABLE storage.objects FROM anon, authenticated;
  END IF;
END
$$;

COMMIT;
