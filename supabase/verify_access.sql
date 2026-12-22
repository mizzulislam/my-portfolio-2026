-- Read only. Run with catalog access in the staging SQL Editor.
-- Returns all 13 expected relations, even if a migration skipped a table.
-- Inspect the actual predicates locally. Counts alone cannot validate access.
WITH targets(relation) AS (
  VALUES ('public.projects'), ('public.certifications'), ('public.cert_categories'),
    ('public.education'), ('public.experience'), ('public.skills'), ('public.hard_skills'),
    ('public.soft_skills'), ('public.about_photos'), ('public.site_settings'),
    ('public.messages'), ('public.portfolio_audit_events'), ('storage.objects')
), objects AS (
  SELECT t.relation, c.oid, c.relowner, c.relnamespace, c.relrowsecurity,
    to_regprocedure('public.is_portfolio_admin()') AS admin_check
  FROM targets t
  LEFT JOIN pg_class c ON c.oid = to_regclass(t.relation) AND c.relkind IN ('r', 'p')
)
SELECT o.relation, o.oid IS NOT NULL AS table_present,
  coalesce(o.relrowsecurity, false) AS rls_enabled,
  rights.role_bypass, rights.truncate_granted, rules.guard_count,
  EXISTS (
    SELECT FROM pg_trigger t
    WHERE t.tgrelid = o.oid AND NOT t.tgisinternal AND t.tgenabled IN ('O','A')
      AND t.tgname = 'portfolio_audit_change'
      AND t.tgfoid = to_regprocedure('portfolio_private.log_content_change()')
      -- Row-level AFTER triggers, UPDATE + DELETE, plus INSERT except for inbox.
      AND t.tgtype = CASE WHEN o.relation = 'public.messages' THEN 25 ELSE 29 END
      AND t.tgqual IS NULL AND t.tgattr = ''::int2vector
  ) AS audit_enabled,
  rights.grants, coalesce(rules.policies, '[]'::jsonb) AS policies,
  to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS history_available
FROM objects o
CROSS JOIN LATERAL (
  SELECT bool_or(r.rolsuper OR r.rolbypassrls OR pg_has_role(r.oid, o.relowner, 'USAGE')) AS role_bypass,
    bool_or(has_table_privilege(r.oid, o.oid, 'TRUNCATE')) AS truncate_granted,
    jsonb_object_agg(r.rolname, jsonb_build_object(
      'schema_usage', has_schema_privilege(r.oid, o.relnamespace, 'USAGE'),
      'admin_check', has_function_privilege(r.oid, o.admin_check, 'EXECUTE'),
      'table', ARRAY(
        SELECT perm FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p(perm)
        WHERE has_table_privilege(r.oid, o.oid, perm)
      )
    )) AS grants
  FROM pg_roles r WHERE r.rolname IN ('anon', 'authenticated')
) rights
CROSS JOIN LATERAL (
  SELECT (count(DISTINCT p.polcmd) FILTER (
    WHERE NOT p.polpermissive
      AND p.polroles @> ARRAY['anon'::regrole::oid, 'authenticated'::regrole::oid]
      AND (p.polcmd IN ('a','w','d') OR (o.relation = 'public.messages' AND p.polcmd = 'r'))
      AND (p.polcmd = 'a' OR p.polqual IS NOT NULL)
      AND (p.polcmd IN ('r','d') OR p.polwithcheck IS NOT NULL)
      AND EXISTS (
        SELECT FROM pg_depend d WHERE d.classid = 'pg_policy'::regclass AND d.objid = p.oid
          AND d.refclassid = 'pg_proc'::regclass AND d.refobjid = o.admin_check
      )
  ))::int AS guard_count,
    jsonb_agg(jsonb_build_object(
      'name', p.polname, 'permissive', p.polpermissive,
      'command', CASE p.polcmd WHEN 'a' THEN 'INSERT' WHEN 'w' THEN 'UPDATE'
        WHEN 'd' THEN 'DELETE' WHEN 'r' THEN 'SELECT' ELSE 'ALL' END,
      'roles', ARRAY(SELECT CASE WHEN id = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(id) END
        FROM unnest(p.polroles) AS role_list(id)),
      'using', pg_get_expr(p.polqual, p.polrelid),
      'check', pg_get_expr(p.polwithcheck, p.polrelid)
    ) ORDER BY p.polname) AS policies
  FROM pg_policy p WHERE p.polrelid = o.oid
) rules
ORDER BY o.relation;
