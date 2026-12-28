-- Fase 3. Metadata only. Does not call either RPC or read message contents.
WITH expected(signature) AS (
  VALUES ('public.portfolio_reorder(text,jsonb)'), ('public.portfolio_search_inbox(text,text)')
)
SELECT e.signature, p.oid IS NOT NULL AS installed,
       NOT p.prosecdef AS invoker,
       has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
       position('public.is_portfolio_admin()' IN p.prosrc) > 0 AS has_admin_check,
       p.proconfig AS settings
FROM expected e LEFT JOIN pg_proc p ON p.oid = to_regprocedure(e.signature)
ORDER BY e.signature;
