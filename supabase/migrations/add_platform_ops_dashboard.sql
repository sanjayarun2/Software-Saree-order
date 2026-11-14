-- Platform ops dashboard: Velosoft can see all shops' orders via SECURITY DEFINER RPCs.
-- Allowlist emails only; never expose global SELECT to anon/authenticated policies.

CREATE TABLE IF NOT EXISTS public.platform_ops_emails (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_ops_emails ENABLE ROW LEVEL SECURITY;

-- No client policies: only SECURITY DEFINER functions read this table.

INSERT INTO public.platform_ops_emails (email) VALUES
  ('eee2015arunkumar.kn15@gmail.com'),
  ('sanjay.cyber.audit@gmail.com')
ON CONFLICT (email) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_platform_ops()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_ops_emails poe
    WHERE poe.email = lower(trim(COALESCE(auth.jwt() ->> 'email', '')))
  );
$$;

REVOKE ALL ON FUNCTION public.is_platform_ops() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_platform_ops() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_platform_ops() TO authenticated;

CREATE OR REPLACE FUNCTION public.platform_ops_overview(
  p_since timestamptz DEFAULT '1970-01-01'::timestamptz,
  p_until timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_totals jsonb;
  v_shops jsonb;
BEGIN
  IF NOT public.is_platform_ops() THEN
    RAISE EXCEPTION 'not platform ops' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'orderCount', COUNT(*)::int,
    'pendingCount', COUNT(*) FILTER (WHERE status = 'PENDING')::int,
    'despatchedCount', COUNT(*) FILTER (WHERE status = 'DESPATCHED')::int,
    'paidCount', COUNT(*) FILTER (WHERE payment_status = 'paid')::int,
    'unpaidCount', COUNT(*) FILTER (WHERE payment_status = 'unpaid')::int,
    'shopCount', (SELECT COUNT(*)::int FROM public.user_profiles)
  )
  INTO v_totals
  FROM public.orders o
  WHERE o.created_at >= p_since
    AND (p_until IS NULL OR o.created_at < p_until);

  SELECT COALESCE(
    jsonb_agg(to_jsonb(s.*) ORDER BY s."orderCount" DESC),
    '[]'::jsonb
  )
  INTO v_shops
  FROM (
    SELECT
      o.user_id AS "shopId",
      COALESCE(
        NULLIF(trim(up.email), ''),
        NULLIF(trim(up.mobile), ''),
        o.user_id::text
      ) AS "shopName",
      COUNT(*)::int AS "orderCount",
      COUNT(*) FILTER (WHERE o.status = 'PENDING')::int AS "pendingCount",
      COUNT(*) FILTER (WHERE o.status = 'DESPATCHED')::int AS "despatchedCount",
      COUNT(*) FILTER (WHERE o.payment_status = 'paid')::int AS "paidCount",
      COUNT(*) FILTER (WHERE o.payment_status = 'unpaid')::int AS "unpaidCount",
      MAX(o.created_at) AS "lastOrderAt"
    FROM public.orders o
    LEFT JOIN public.user_profiles up ON up.user_id = o.user_id
    WHERE o.created_at >= p_since
      AND (p_until IS NULL OR o.created_at < p_until)
    GROUP BY o.user_id, up.email, up.mobile
  ) s;

  RETURN jsonb_build_object(
    'since', p_since,
    'until', p_until,
    'totals', COALESCE(v_totals, jsonb_build_object(
      'orderCount', 0,
      'pendingCount', 0,
      'despatchedCount', 0,
      'paidCount', 0,
      'unpaidCount', 0,
      'shopCount', (SELECT COUNT(*)::int FROM public.user_profiles)
    )),
    'shops', COALESCE(v_shops, '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.platform_ops_overview(timestamptz, timestamptz) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.platform_ops_overview(timestamptz, timestamptz) FROM anon;
GRANT EXECUTE ON FUNCTION public.platform_ops_overview(timestamptz, timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.platform_ops_shops()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_rows jsonb;
BEGIN
  IF NOT public.is_platform_ops() THEN
    RAISE EXCEPTION 'not platform ops' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(
    jsonb_agg(row_data ORDER BY (row_data->>'lastSignInAt') DESC NULLS LAST),
    '[]'::jsonb
  )
  INTO v_rows
  FROM (
    SELECT jsonb_build_object(
      'shopId', up.user_id,
      'shopName', COALESCE(NULLIF(trim(up.email), ''), NULLIF(trim(up.mobile), ''), up.user_id::text),
      'email', up.email,
      'mobile', up.mobile,
      'productCodePrefix', up.product_code_prefix,
      'maxDevices', up.max_devices,
      'orderCount', COALESCE(oc.cnt, 0),
      'pendingCount', COALESCE(oc.pending_cnt, 0),
      'despatchedCount', COALESCE(oc.despatched_cnt, 0),
      'lastOrderAt', oc.last_at,
      'lastSignInAt', au.last_sign_in_at,
      'signedUpAt', au.created_at,
      'updatedAt', up.updated_at
    ) AS row_data
    FROM public.user_profiles up
    LEFT JOIN auth.users au ON au.id = up.user_id
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*)::int AS cnt,
        COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_cnt,
        COUNT(*) FILTER (WHERE status = 'DESPATCHED')::int AS despatched_cnt,
        MAX(created_at) AS last_at
      FROM public.orders o
      WHERE o.user_id = up.user_id
    ) oc ON true
  ) t;

  RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.platform_ops_shops() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.platform_ops_shops() FROM anon;
GRANT EXECUTE ON FUNCTION public.platform_ops_shops() TO authenticated;

CREATE OR REPLACE FUNCTION public.platform_ops_orders(
  p_since timestamptz DEFAULT '1970-01-01'::timestamptz,
  p_until timestamptz DEFAULT NULL,
  p_shop_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_payment text DEFAULT NULL,
  p_limit int DEFAULT 200,
  p_offset int DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_rows jsonb;
  v_total int;
BEGIN
  IF NOT public.is_platform_ops() THEN
    RAISE EXCEPTION 'not platform ops' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*)::int INTO v_total
  FROM public.orders o
  WHERE o.created_at >= p_since
    AND (p_until IS NULL OR o.created_at < p_until)
    AND (p_shop_id IS NULL OR o.user_id = p_shop_id)
    AND (p_status IS NULL OR o.status = upper(p_status))
    AND (
      p_payment IS NULL
      OR (p_payment = 'paid' AND o.payment_status = 'paid')
      OR (p_payment = 'unpaid' AND o.payment_status = 'unpaid')
      OR (p_payment = 'none' AND o.payment_status IS NULL)
    );

  SELECT COALESCE(jsonb_agg(to_jsonb(t.*) ORDER BY t."createdAt" DESC), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      o.id,
      o.id AS "orderId",
      o.user_id AS "shopId",
      COALESCE(
        NULLIF(trim(up.email), ''),
        NULLIF(trim(up.mobile), ''),
        o.user_id::text
      ) AS "shopName",
      o.status,
      o.payment_status AS "paymentStatus",
      o.quantity,
      o.courier_name AS "courierName",
      o.booking_date AS "bookingDate",
      o.despatch_date AS "despatchDate",
      o.booked_by AS "bookedBy",
      o.booked_mobile_no AS "bookedMobile",
      o.recipient_details AS "recipientDetails",
      o.sender_details AS "senderDetails",
      o.created_at AS "createdAt",
      o.updated_at AS "updatedAt"
    FROM public.orders o
    LEFT JOIN public.user_profiles up ON up.user_id = o.user_id
    WHERE o.created_at >= p_since
      AND (p_until IS NULL OR o.created_at < p_until)
      AND (p_shop_id IS NULL OR o.user_id = p_shop_id)
      AND (p_status IS NULL OR o.status = upper(p_status))
      AND (
        p_payment IS NULL
        OR (p_payment = 'paid' AND o.payment_status = 'paid')
        OR (p_payment = 'unpaid' AND o.payment_status = 'unpaid')
        OR (p_payment = 'none' AND o.payment_status IS NULL)
      )
    ORDER BY o.created_at DESC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 200), 500))
    OFFSET GREATEST(0, COALESCE(p_offset, 0))
  ) t;

  RETURN jsonb_build_object('total', v_total, 'data', v_rows);
END;
$$;

REVOKE ALL ON FUNCTION public.platform_ops_orders(timestamptz, timestamptz, uuid, text, text, int, int) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.platform_ops_orders(timestamptz, timestamptz, uuid, text, text, int, int) FROM anon;
GRANT EXECUTE ON FUNCTION public.platform_ops_orders(timestamptz, timestamptz, uuid, text, text, int, int) TO authenticated;

CREATE OR REPLACE FUNCTION public.platform_ops_order_get(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_row jsonb;
BEGIN
  IF NOT public.is_platform_ops() THEN
    RAISE EXCEPTION 'not platform ops' USING ERRCODE = '42501';
  END IF;

  SELECT to_jsonb(t.*) INTO v_row
  FROM (
    SELECT
      o.id,
      o.id AS "orderId",
      o.user_id AS "shopId",
      COALESCE(
        NULLIF(trim(up.email), ''),
        NULLIF(trim(up.mobile), ''),
        o.user_id::text
      ) AS "shopName",
      o.status,
      o.payment_status AS "paymentStatus",
      o.quantity,
      o.courier_name AS "courierName",
      o.booking_date AS "bookingDate",
      o.despatch_date AS "despatchDate",
      o.booked_by AS "bookedBy",
      o.booked_mobile_no AS "bookedMobile",
      o.recipient_details AS "recipientDetails",
      o.sender_details AS "senderDetails",
      o.tracking_number AS "trackingNumber",
      o.created_at AS "createdAt",
      o.updated_at AS "updatedAt"
    FROM public.orders o
    LEFT JOIN public.user_profiles up ON up.user_id = o.user_id
    WHERE o.id = p_id
  ) t;

  IF v_row IS NULL THEN
    RAISE EXCEPTION 'order not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.platform_ops_order_get(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.platform_ops_order_get(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.platform_ops_order_get(uuid) TO authenticated;
