-- Lock the request first in both flows to serialize new offers and customer decisions.
CREATE OR REPLACE FUNCTION public.usta_respond_to_offer(p_offer_id uuid, p_action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_request_id uuid; v_owner uuid; v_request_status text; v_offer_status text;
BEGIN
  IF auth.uid() IS NULL OR p_action NOT IN ('accepted', 'declined') THEN
    RAISE EXCEPTION 'Invalid offer response';
  END IF;
  SELECT r.id, r.customer_id, r.status INTO v_request_id, v_owner, v_request_status
  FROM public.service_requests r JOIN public.offers o ON o.request_id = r.id
  WHERE o.id = p_offer_id FOR UPDATE OF r;
  IF v_request_id IS NULL OR v_owner <> auth.uid() THEN RAISE EXCEPTION 'Offer unavailable'; END IF;
  SELECT status INTO v_offer_status FROM public.offers WHERE id = p_offer_id FOR UPDATE;
  IF p_action = 'accepted' AND v_offer_status = 'accepted' AND v_request_status = 'in_progress' THEN RETURN; END IF;
  IF v_request_status <> 'open' OR v_offer_status <> 'pending' THEN RAISE EXCEPTION 'Offer is no longer available'; END IF;
  UPDATE public.offers SET status = p_action WHERE id = p_offer_id;
  IF p_action = 'accepted' THEN
    UPDATE public.service_requests SET status = 'in_progress' WHERE id = v_request_id;
    UPDATE public.offers SET status = 'declined' WHERE request_id = v_request_id AND id <> p_offer_id AND status = 'pending';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.usta_respond_to_offer(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_respond_to_offer(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.usta_lock_request_for_new_offer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_status text;
BEGIN
  SELECT status INTO v_status FROM public.service_requests WHERE id = NEW.request_id FOR UPDATE;
  IF v_status IS DISTINCT FROM 'open' THEN RAISE EXCEPTION 'Request is no longer open'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.usta_lock_request_for_new_offer() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER usta_lock_request_for_new_offer BEFORE INSERT ON public.offers
FOR EACH ROW EXECUTE FUNCTION public.usta_lock_request_for_new_offer();
