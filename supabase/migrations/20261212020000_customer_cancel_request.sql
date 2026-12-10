-- Serialize cancellation with offer creation and acceptance, preserving records.
CREATE OR REPLACE FUNCTION public.priskoci_cancel_request(p_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_owner uuid; v_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT customer_id, status INTO v_owner, v_status
    FROM public.service_requests WHERE id = p_request_id FOR UPDATE;
  IF v_owner IS NULL OR v_owner <> auth.uid() THEN RAISE EXCEPTION 'Request unavailable'; END IF;
  IF v_status = 'cancelled' THEN RETURN; END IF;
  IF v_status <> 'open' THEN RAISE EXCEPTION 'Only open requests can be cancelled'; END IF;
  UPDATE public.service_requests SET status = 'cancelled' WHERE id = p_request_id;
  UPDATE public.offers SET status = 'expired' WHERE request_id = p_request_id AND status = 'pending';
END;
$$;
REVOKE ALL ON FUNCTION public.priskoci_cancel_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_cancel_request(uuid) TO authenticated;
