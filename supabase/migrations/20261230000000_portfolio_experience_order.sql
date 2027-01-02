BEGIN;

-- Work and organizational experience each have their own complete ordering.
CREATE FUNCTION public.portfolio_reorder_experience(p_type text, p_rows jsonb)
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
  IF p_type IS NULL OR p_type NOT IN ('work', 'org')
     OR jsonb_typeof(p_rows) IS DISTINCT FROM 'array' THEN
    RAISE invalid_parameter_value;
  END IF;
  IF jsonb_array_length(p_rows) = 0 OR EXISTS (
    SELECT FROM jsonb_array_elements(p_rows) item
    WHERE jsonb_typeof(item) <> 'object' OR NOT (item ? 'previous')
       OR jsonb_typeof(item->'previous') NOT IN ('number','null')
  ) THEN
    RAISE invalid_parameter_value;
  END IF;

  PERFORM id FROM public.experience WHERE type::text = p_type ORDER BY id FOR UPDATE;
  GET DIAGNOSTICS total = ROW_COUNT;
  IF total <> jsonb_array_length(p_rows) THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'List changed';
  END IF;

  WITH positions AS (
    SELECT value->>'id' AS id, (value->>'previous')::integer AS previous,
           ordinality::integer AS desired
    FROM jsonb_array_elements(p_rows) WITH ORDINALITY
  ), valid AS (
    SELECT p.* FROM positions p JOIN public.experience t ON t.id::text = p.id
    WHERE t.type::text = p_type AND t."order" IS NOT DISTINCT FROM p.previous
  ), updated AS (
    UPDATE public.experience t SET "order" = v.desired FROM valid v
    WHERE t.id::text = v.id AND t.type::text = p_type AND v.previous IS DISTINCT FROM v.desired
    RETURNING t.id
  )
  SELECT count(DISTINCT id), count(*) FILTER (WHERE previous IS DISTINCT FROM desired),
         (SELECT count(*) FROM updated)
  INTO matched, expected, changed FROM valid;

  IF matched <> total OR changed <> expected OR
     (SELECT count(*) FROM public.experience WHERE type::text = p_type) <> total THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Order changed';
  END IF;
  RETURN total;
END;
$$;

REVOKE ALL ON FUNCTION public.portfolio_reorder_experience(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portfolio_reorder_experience(text,jsonb) TO authenticated;

COMMIT;
