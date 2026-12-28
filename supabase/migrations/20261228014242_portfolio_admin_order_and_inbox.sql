BEGIN;

-- The caller supplies the complete list in desired order and each original position.
CREATE FUNCTION public.portfolio_reorder(p_table text, p_rows jsonb)
RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  total integer;
  matched integer;
  expected integer;
  changed integer;
BEGIN
  IF public.is_portfolio_admin() IS DISTINCT FROM true THEN
    RAISE insufficient_privilege;
  END IF;
  IF p_table IS NULL OR p_table NOT IN ('projects','certifications','cert_categories')
     OR jsonb_typeof(p_rows) IS DISTINCT FROM 'array' THEN
    RAISE invalid_parameter_value;
  END IF;
  IF jsonb_array_length(p_rows) = 0 OR EXISTS (
    SELECT FROM jsonb_array_elements(p_rows) item
    WHERE NOT (item ? 'previous') OR jsonb_typeof(item->'previous') NOT IN ('number','null')
  ) THEN
    RAISE invalid_parameter_value;
  END IF;

  -- Lock in a consistent order even if two admins move different items.
  EXECUTE format('SELECT id FROM public.%I ORDER BY id FOR UPDATE', p_table);
  GET DIAGNOSTICS total = ROW_COUNT;
  IF total <> jsonb_array_length(p_rows) THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'List changed';
  END IF;
  EXECUTE format($query$
    WITH positions AS (
      SELECT (value->>'id')::uuid AS id, (value->>'previous')::integer AS previous,
             ordinality::integer AS desired
      FROM jsonb_array_elements($1) WITH ORDINALITY
    ), valid AS (
      SELECT p.* FROM positions p JOIN public.%1$I t USING (id)
      WHERE t."order" IS NOT DISTINCT FROM p.previous
    ), updated AS (
      UPDATE public.%1$I t SET "order" = v.desired FROM valid v
      WHERE t.id = v.id AND v.previous IS DISTINCT FROM v.desired
      RETURNING t.id
    )
    SELECT count(DISTINCT id), count(*) FILTER (WHERE previous IS DISTINCT FROM desired),
           (SELECT count(*) FROM updated)
    FROM valid
  $query$, p_table) INTO matched, expected, changed USING p_rows;
  IF matched <> total OR changed <> expected THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Order changed';
  END IF;
  RETURN total;
END;
$$;

CREATE FUNCTION public.portfolio_search_inbox(p_query text, p_status text)
RETURNS SETOF public.messages
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  term text := lower(btrim(coalesce(p_query,'')));
BEGIN
  IF public.is_portfolio_admin() IS DISTINCT FROM true THEN
    RAISE insufficient_privilege;
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('all','read','unread') THEN
    RAISE invalid_parameter_value;
  END IF;
  RETURN QUERY SELECT m.* FROM public.messages m
    WHERE (p_status = 'all' OR coalesce(m.is_read,false) = (p_status = 'read'))
      AND (term = '' OR strpos(lower(concat_ws(' ',m.name,m.lastname,m.email,m.subject,m.message)),term) > 0);
END;
$$;

REVOKE ALL ON FUNCTION public.portfolio_reorder(text,jsonb), public.portfolio_search_inbox(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portfolio_reorder(text,jsonb), public.portfolio_search_inbox(text,text) TO authenticated;

COMMIT;
