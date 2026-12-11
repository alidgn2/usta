-- Do not let an auth/profile deletion cascade into another party's marketplace history.
-- A dedicated deletion workflow must later anonymize or retain records before deletion.
CREATE OR REPLACE FUNCTION public.priskoci_protect_account_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.service_requests WHERE customer_id=OLD.id)
     OR EXISTS (SELECT 1 FROM public.offers WHERE provider_id=OLD.id)
     OR EXISTS (SELECT 1 FROM public.messages WHERE sender_id=OLD.id)
     OR EXISTS (SELECT 1 FROM public.reviews WHERE customer_id=OLD.id OR provider_id=OLD.id)
     OR EXISTS (SELECT 1 FROM public.payment_records WHERE provider_id=OLD.id)
     OR EXISTS (SELECT 1 FROM public.complaints WHERE filed_by=OLD.id OR against_user_id=OLD.id) THEN
    RAISE EXCEPTION 'Account has marketplace history; use the protected deletion workflow';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.priskoci_protect_account_history() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER priskoci_protect_account_history BEFORE DELETE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.priskoci_protect_account_history();
