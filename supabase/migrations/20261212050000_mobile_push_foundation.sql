-- Prepared for a future push deployment; requires a separately secured dispatcher.
-- The queue never stores message content or phone numbers.
CREATE TABLE IF NOT EXISTS public.mobile_push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE CHECK (length(token) BETWEEN 20 AND 255),
  platform text NOT NULL CHECK (platform IN ('ios','android')),
  language text NOT NULL CHECK (language IN ('cnr','en','tr','ru')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mobile_push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mobile_push_devices FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.mobile_push_devices TO service_role;

CREATE OR REPLACE FUNCTION public.priskoci_register_push(p_token text, p_platform text, p_language text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR p_platform NOT IN ('ios','android') OR p_language NOT IN ('cnr','en','tr','ru')
     OR p_token IS NULL OR length(p_token) NOT BETWEEN 20 AND 255
     OR p_token !~ '^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$' THEN
    RAISE EXCEPTION 'Invalid device registration';
  END IF;
  INSERT INTO public.mobile_push_devices(user_id,token,platform,language)
  VALUES(auth.uid(),p_token,p_platform,p_language)
  ON CONFLICT(token) DO UPDATE SET user_id=EXCLUDED.user_id,platform=EXCLUDED.platform,
    language=EXCLUDED.language,updated_at=now();
END;
$$;
CREATE OR REPLACE FUNCTION public.priskoci_unregister_push(p_token text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.mobile_push_devices WHERE user_id=auth.uid() AND token=p_token;
$$;
REVOKE ALL ON FUNCTION public.priskoci_register_push(text,text,text), public.priskoci_unregister_push(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_register_push(text,text,text), public.priskoci_unregister_push(text) TO authenticated;

CREATE TABLE IF NOT EXISTS public.mobile_push_queue (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('message','offer')),
  request_id uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  claim_token uuid
);
ALTER TABLE public.mobile_push_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mobile_push_queue FROM PUBLIC, anon, authenticated;

-- Service-only leases prevent two workers from processing the same row at once.
CREATE OR REPLACE FUNCTION public.priskoci_claim_push(p_limit integer DEFAULT 25)
RETURNS TABLE(id bigint,recipient_id uuid,kind text,request_id uuid,offer_id uuid,claim_token uuid)
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH ready AS (
    SELECT q.id FROM public.mobile_push_queue q
    WHERE q.processed_at IS NULL AND q.attempts < 8 AND q.available_at <= now()
      AND (q.locked_until IS NULL OR q.locked_until < now())
    ORDER BY q.id LIMIT least(greatest(p_limit,1),100) FOR UPDATE SKIP LOCKED
  )
  UPDATE public.mobile_push_queue q SET locked_until=now()+interval '2 minutes',
    claim_token=gen_random_uuid(),attempts=q.attempts+1
  FROM ready WHERE q.id=ready.id
  RETURNING q.id,q.recipient_id,q.kind,q.request_id,q.offer_id,q.claim_token;
$$;
CREATE OR REPLACE FUNCTION public.priskoci_finish_push(p_id bigint,p_claim uuid,p_success boolean)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.mobile_push_queue q SET
    processed_at=CASE WHEN p_success THEN now() ELSE NULL END,
    available_at=CASE WHEN p_success THEN q.available_at ELSE now()+make_interval(secs=>least(3600,30*power(2,least(q.attempts,7))::integer)) END,
    locked_until=NULL,claim_token=NULL
  WHERE q.id=p_id AND q.claim_token=p_claim AND q.processed_at IS NULL;
$$;
REVOKE ALL ON FUNCTION public.priskoci_claim_push(integer),public.priskoci_finish_push(bigint,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.priskoci_claim_push(integer),public.priskoci_finish_push(bigint,uuid,boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.priskoci_queue_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_customer uuid; v_provider uuid; v_request uuid; v_offer uuid; v_recipient uuid;
BEGIN
  IF TG_TABLE_NAME='offers' THEN
    IF TG_OP='UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
    SELECT r.customer_id INTO v_customer FROM public.service_requests r WHERE r.id=NEW.request_id;
    v_provider:=NEW.provider_id; v_request:=NEW.request_id; v_offer:=NEW.id;
    v_recipient:=CASE WHEN TG_OP='INSERT' THEN v_customer ELSE v_provider END;
  ELSE
    SELECT r.customer_id,o.provider_id,r.id,o.id INTO v_customer,v_provider,v_request,v_offer
    FROM public.offers o JOIN public.service_requests r ON r.id=o.request_id
    WHERE (o.id::text=NEW.thread_id OR (r.id::text=NEW.thread_id AND o.status='accepted'))
      AND (NEW.sender_id=r.customer_id OR NEW.sender_id=o.provider_id) LIMIT 1;
    v_recipient:=CASE WHEN NEW.sender_id=v_customer THEN v_provider ELSE v_customer END;
  END IF;
  IF v_recipient IS NOT NULL AND v_offer IS NOT NULL AND v_customer IS DISTINCT FROM v_provider THEN
    INSERT INTO public.mobile_push_queue(recipient_id,kind,request_id,offer_id)
    VALUES(v_recipient,CASE WHEN TG_TABLE_NAME='offers' THEN 'offer' ELSE 'message' END,v_request,v_offer);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.priskoci_queue_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER priskoci_push_message AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.priskoci_queue_push();
CREATE TRIGGER priskoci_push_offer AFTER INSERT OR UPDATE OF status ON public.offers FOR EACH ROW EXECUTE FUNCTION public.priskoci_queue_push();
