-- Apply after the web client uses usta_respond_to_offer.
REVOKE UPDATE ON public.offers FROM authenticated;

CREATE OR REPLACE FUNCTION public.usta_protect_request_acceptance()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.current_user_is_admin()
     AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'in_progress' THEN
    RAISE EXCEPTION 'Accept an offer to start a request';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER usta_protect_request_acceptance BEFORE UPDATE OF status ON public.service_requests
FOR EACH ROW EXECUTE FUNCTION public.usta_protect_request_acceptance();
