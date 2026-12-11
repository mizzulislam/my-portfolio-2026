BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM auth.users
    WHERE raw_app_meta_data @> '{"portfolio_admin": true}'::jsonb
  ) THEN
    RAISE EXCEPTION 'Assign portfolio_admin=true in app_metadata to an authorized CMS account before applying this migration';
  END IF;
END
$$;

-- Read the current role from Auth so revocation also applies to existing sessions.
CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = (SELECT auth.uid())
      AND raw_app_meta_data @> '{"portfolio_admin": true}'::jsonb
  );
$$;

REVOKE ALL ON FUNCTION public.is_portfolio_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_portfolio_admin() TO anon, authenticated;

DO $$
DECLARE
  table_name text;
  content_tables text[] := ARRAY[
    'projects', 'certifications', 'cert_categories', 'education', 'experience',
    'skills', 'hard_skills', 'soft_skills', 'about_photos', 'site_settings'
  ];
BEGIN
  FOREACH table_name IN ARRAY content_tables LOOP
    IF to_regclass(format('public.%I', table_name)) IS NULL THEN
      CONTINUE;
    END IF;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Portfolio admin insert guard" ON public.%I', table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Portfolio admin update guard" ON public.%I', table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Portfolio admin delete guard" ON public.%I', table_name);
    EXECUTE format('CREATE POLICY "Portfolio admin insert guard" ON public.%I AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK ((SELECT public.is_portfolio_admin()))', table_name);
    EXECUTE format('CREATE POLICY "Portfolio admin update guard" ON public.%I AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING ((SELECT public.is_portfolio_admin())) WITH CHECK ((SELECT public.is_portfolio_admin()))', table_name);
    EXECUTE format('CREATE POLICY "Portfolio admin delete guard" ON public.%I AS RESTRICTIVE FOR DELETE TO anon, authenticated USING ((SELECT public.is_portfolio_admin()))', table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Portfolio admin access" ON public.%I', table_name);
    EXECUTE format('CREATE POLICY "Portfolio admin access" ON public.%I FOR ALL TO authenticated USING ((SELECT public.is_portfolio_admin())) WITH CHECK ((SELECT public.is_portfolio_admin()))', table_name);
  END LOOP;
END
$$;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Portfolio inbox select guard" ON public.messages;
DROP POLICY IF EXISTS "Portfolio inbox insert guard" ON public.messages;
DROP POLICY IF EXISTS "Portfolio inbox update guard" ON public.messages;
DROP POLICY IF EXISTS "Portfolio inbox delete guard" ON public.messages;
DROP POLICY IF EXISTS "Portfolio inbox admin access" ON public.messages;
CREATE POLICY "Portfolio inbox select guard" ON public.messages AS RESTRICTIVE
  FOR SELECT TO anon, authenticated USING ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio inbox insert guard" ON public.messages AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (
    (SELECT public.is_portfolio_admin()) OR (
      char_length(trim(name)) BETWEEN 2 AND 100
      AND char_length(trim(COALESCE(lastname, ''))) <= 100
      AND char_length(trim(email)) BETWEEN 5 AND 254
      AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      AND char_length(trim(subject)) BETWEEN 3 AND 180
      AND char_length(trim(message)) BETWEEN 10 AND 5000
      AND is_read IS NOT TRUE
    )
  );
CREATE POLICY "Portfolio inbox update guard" ON public.messages AS RESTRICTIVE
  FOR UPDATE TO anon, authenticated USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio inbox delete guard" ON public.messages AS RESTRICTIVE
  FOR DELETE TO anon, authenticated USING ((SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio inbox admin access" ON public.messages
  FOR ALL TO authenticated USING ((SELECT public.is_portfolio_admin()))
  WITH CHECK ((SELECT public.is_portfolio_admin()));

-- Keep public asset URLs and any policies on other buckets intact.
DROP POLICY IF EXISTS "Portfolio upload guard" ON storage.objects;
DROP POLICY IF EXISTS "Portfolio asset update guard" ON storage.objects;
DROP POLICY IF EXISTS "Portfolio asset delete guard" ON storage.objects;
DROP POLICY IF EXISTS "Portfolio asset admin access" ON storage.objects;
CREATE POLICY "Portfolio upload guard" ON storage.objects AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id <> 'portfolio' OR (SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio asset update guard" ON storage.objects AS RESTRICTIVE
  FOR UPDATE TO anon, authenticated USING (bucket_id <> 'portfolio' OR (SELECT public.is_portfolio_admin()))
  WITH CHECK (bucket_id <> 'portfolio' OR (SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio asset delete guard" ON storage.objects AS RESTRICTIVE
  FOR DELETE TO anon, authenticated USING (bucket_id <> 'portfolio' OR (SELECT public.is_portfolio_admin()));
CREATE POLICY "Portfolio asset admin access" ON storage.objects
  FOR ALL TO authenticated USING (bucket_id = 'portfolio' AND (SELECT public.is_portfolio_admin()))
  WITH CHECK (bucket_id = 'portfolio' AND (SELECT public.is_portfolio_admin()));

COMMIT;
