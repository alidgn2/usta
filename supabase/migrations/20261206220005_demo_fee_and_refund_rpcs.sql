/*
# Demo offer-fee recording and admin refunds

1. New Functions (SECURITY DEFINER, admin/provider-scoped)
- `record_offer_fee_demo(p_request_id uuid)` — called by the provider right after
  their offer insert succeeds. Verifies the caller actually has an offer on the
  request, then writes ONE payment_records row: amount 1.50, type 'offer_fee',
  status 'demo_pending', is_demo true. This keeps the illustrative €1.50 fee
  visible in payment history without any real payment and without letting the
  browser forge arbitrary payment rows.
- `create_refund_admin(p_payment_id uuid)` — admin-only. Copies the original
  offer_fee row into a new 'refund' row (status 'demo_pending') so refunds are
  recorded server-side, never forged client-side.

2. Security
- EXECUTE on both functions granted to authenticated only, revoked from PUBLIC/anon.
- record_offer_fee_demo validates the caller owns an offer on the request.
- create_refund_admin validates caller is admin via current_user_is_admin().
- Both enforce fixed amounts; no client-supplied money values are trusted.

3. Notes
- Status remains 'demo_pending' — nothing pretends money moved. Marking
  'demo_completed' is an admin action via the existing pay_update_admin policy.
*/

CREATE OR REPLACE FUNCTION public.record_offer_fee_demo(p_request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider uuid := auth.uid();
  v_payment_id uuid;
BEGIN
  IF v_provider IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.offers o
    WHERE o.request_id = p_request_id AND o.provider_id = v_provider
  ) THEN
    RAISE EXCEPTION 'no_offer_on_request';
  END IF;

  -- One fee record per (provider, request, type)
  INSERT INTO public.payment_records (provider_id, request_id, amount, type, status, is_demo)
  SELECT v_provider, p_request_id, 1.50, 'offer_fee', 'demo_pending', true
  WHERE NOT EXISTS (
    SELECT 1 FROM public.payment_records pr
    WHERE pr.provider_id = v_provider
      AND pr.request_id = p_request_id
      AND pr.type = 'offer_fee'
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_refund_admin(p_payment_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_refund_id uuid;
BEGIN
  IF NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  INSERT INTO public.payment_records (provider_id, request_id, amount, type, status, is_demo)
  SELECT pr.provider_id, pr.request_id, pr.amount, 'refund', 'demo_pending', true
  FROM public.payment_records pr
  WHERE pr.id = p_payment_id AND pr.type = 'offer_fee'
  RETURNING id INTO v_refund_id;

  RETURN v_refund_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_offer_fee_demo(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_refund_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_offer_fee_demo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_refund_admin(uuid) TO authenticated;
