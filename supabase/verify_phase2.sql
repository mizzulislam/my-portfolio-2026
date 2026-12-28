-- Read only. No messages, project contents or account data are returned.
WITH expected (target, trigger_name, trigger_type, routine, is_definer) AS (
  VALUES
    ('public.messages', 'portfolio_contact_guard', 7, 'portfolio_private.guard_contact()', true),
    ('public.projects', 'portfolio_project_revision', 19, 'portfolio_private.bump_project_revision()', false)
)
SELECT e.target,
       c.relrowsecurity AS rls,
       coalesce(t.tgenabled IN ('O', 'A') AND t.tgtype = e.trigger_type
         AND t.tgfoid = p.oid AND t.tgqual IS NULL AND t.tgattr = ''::int2vector, false) AS trigger_ok,
       coalesce(p.prosecdef = e.is_definer
         AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
         AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE'), false) AS permissions_ok,
       CASE WHEN e.target = 'public.messages' THEN EXISTS (
         SELECT FROM pg_index WHERE indexrelid = to_regclass('public.messages_created_at_idx')
           AND indrelid = c.oid AND indisvalid AND indisready
       ) ELSE EXISTS (
         SELECT FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'projects' AND column_name = 'revision'
           AND data_type = 'integer' AND is_nullable = 'NO' AND column_default = '1'
       ) END AS schema_ok
FROM expected e
LEFT JOIN pg_class c ON c.oid = to_regclass(e.target)
LEFT JOIN pg_trigger t ON t.tgrelid = c.oid AND t.tgname = e.trigger_name AND NOT t.tgisinternal
LEFT JOIN pg_proc p ON p.oid = to_regprocedure(e.routine)
ORDER BY e.target;
