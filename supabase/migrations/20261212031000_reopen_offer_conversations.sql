-- An offer opens a conversation for its provider and the request owner.
-- Legacy request-wide conversations remain limited to the accepted provider.
CREATE OR REPLACE FUNCTION public.usta_can_message(p_thread_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o JOIN public.service_requests r ON r.id = o.request_id
    WHERE (o.id::text = p_thread_id OR (r.id::text = p_thread_id AND o.status = 'accepted'))
      AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid())
  );
$$;

-- Keep history readable, but prevent writes after the job is closed.
CREATE OR REPLACE FUNCTION public.priskoci_can_send_message(p_thread_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o JOIN public.service_requests r ON r.id = o.request_id
    WHERE r.status IN ('open', 'in_progress')
      AND (o.id::text = p_thread_id OR (r.id::text = p_thread_id AND o.status = 'accepted'))
      AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.priskoci_can_send_message(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_can_send_message(text) TO authenticated;
ALTER POLICY msg_insert_parties ON public.messages WITH CHECK (
  sender_id = auth.uid() AND public.priskoci_can_send_message(thread_id)
  AND length(trim(text)) BETWEEN 1 AND 4000 AND is_demo = false
);

CREATE OR REPLACE FUNCTION public.priskoci_conversations()
RETURNS TABLE (offer_id uuid, request_id uuid, request_title text, other_name text, legacy_thread_id text, request_status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.offer_id, c.request_id, c.request_title, c.other_name, c.legacy_thread_id, r.status::text
  FROM public.usta_conversations() c JOIN public.service_requests r ON r.id = c.request_id;
$$;
REVOKE ALL ON FUNCTION public.priskoci_conversations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_conversations() TO authenticated;

-- A customer cannot reopen a closed job to bypass the messaging rule.
CREATE OR REPLACE FUNCTION public.usta_protect_request_acceptance()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.current_user_is_admin()
     AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status IN ('completed', 'cancelled') THEN
      RAISE EXCEPTION 'A closed request cannot be reopened';
    END IF;
    IF NEW.status = 'in_progress' THEN
      RAISE EXCEPTION 'Accept an offer to start a request';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.usta_conversations()
RETURNS TABLE (offer_id uuid, request_id uuid, request_title text, other_name text, legacy_thread_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT o.id, r.id, r.title,
    CASE WHEN r.customer_id = auth.uid() THEN COALESCE(NULLIF(trim(pp.business_name), ''), up.name) ELSE uc.name END,
    CASE WHEN o.status = 'accepted' THEN r.id::text ELSE NULL END
  FROM public.offers o JOIN public.service_requests r ON r.id = o.request_id
  JOIN public.user_profiles uc ON uc.id = r.customer_id
  JOIN public.user_profiles up ON up.id = o.provider_id
  LEFT JOIN public.provider_profiles pp ON pp.user_id = o.provider_id
  WHERE r.customer_id = auth.uid() OR o.provider_id = auth.uid()
  ORDER BY o.created_at DESC;
$$;
