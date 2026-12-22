-- Optional supplement for missing public access only. Review verify_access.sql
-- and confirm which content may be public before running on an isolated staging DB.
-- The versioned migrations own admin rights, mandatory restrictions and audit.
BEGIN;

DO $$
DECLARE
  tbl text;
  target regclass;
  admin_check regprocedure := to_regprocedure('public.is_portfolio_admin()');
  required_commands text[];
  missing text;
BEGIN
  IF admin_check IS NULL THEN
    RAISE EXCEPTION 'Apply 20261209000000_portfolio_admin_access.sql first';
  END IF;

  FOREACH tbl IN ARRAY ARRAY[
    'projects', 'certifications', 'cert_categories', 'education', 'experience',
    'skills', 'hard_skills', 'soft_skills', 'about_photos', 'site_settings', 'messages'
  ] LOOP
    target := to_regclass(format('public.%I', tbl));
    IF NOT EXISTS (SELECT FROM pg_class WHERE oid = target AND relrowsecurity) THEN
      RAISE EXCEPTION 'Missing table or disabled RLS on public.%', tbl;
    END IF;

    -- A table created after the admin migration may have no guards.
    required_commands := CASE WHEN tbl = 'messages' THEN ARRAY['r','a','w','d']
                              ELSE ARRAY['a','w','d'] END;
    SELECT string_agg(cmd, ', ') INTO missing
    FROM unnest(required_commands) AS required(cmd)
    WHERE NOT EXISTS (
      SELECT FROM pg_policy p
      JOIN pg_depend d ON d.classid = 'pg_policy'::regclass AND d.objid = p.oid
        AND d.refclassid = 'pg_proc'::regclass AND d.refobjid = admin_check
      WHERE p.polrelid = target AND NOT p.polpermissive
        AND p.polcmd::text = cmd
        AND p.polname = format('Portfolio %s %s guard',
          CASE WHEN tbl = 'messages' THEN 'inbox' ELSE 'admin' END,
          CASE cmd WHEN 'r' THEN 'select' WHEN 'a' THEN 'insert'
                   WHEN 'w' THEN 'update' WHEN 'd' THEN 'delete' END)
        AND p.polroles @> ARRAY['anon'::regrole::oid, 'authenticated'::regrole::oid]
        AND (cmd = 'a' OR p.polqual IS NOT NULL)
        AND (cmd IN ('r','d') OR p.polwithcheck IS NOT NULL)
    );
    IF missing IS NOT NULL THEN
      RAISE EXCEPTION 'Check portfolio_admin_access guards on public.% (commands %)', tbl, missing;
    END IF;

    -- Preserve custom rules, including narrower published-only visibility.
    -- The migration's admin-only FOR ALL policy does not provide public access.
    IF EXISTS (
      SELECT FROM pg_policy p WHERE p.polrelid = target AND p.polpermissive
        AND p.polcmd::text IN ('*', CASE WHEN tbl = 'messages' THEN 'a' ELSE 'r' END)
        AND p.polname <> CASE WHEN tbl = 'messages' THEN 'Portfolio inbox admin access'
                              ELSE 'Portfolio admin access' END
    ) THEN
      CONTINUE;
    END IF;

    IF tbl = 'messages' THEN
      -- The restrictive inbox insert guard enforces all field checks.
      CREATE POLICY "Portfolio contact submission" ON public.messages
        FOR INSERT TO anon, authenticated WITH CHECK (is_read IS NOT TRUE);
    ELSE
      EXECUTE format('CREATE POLICY "Portfolio public read" ON public.%I
        FOR SELECT TO anon, authenticated USING (true)', tbl);
    END IF;
  END LOOP;
END
$$;

COMMIT;
