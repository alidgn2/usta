-- Each panel displays conversations in the participant's corresponding capacity.
CREATE OR REPLACE FUNCTION public.priskoci_conversations_by_role(p_role text)
RETURNS TABLE (offer_id uuid, request_id uuid, request_title text, other_name text, legacy_thread_id text, request_status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.offer_id, c.request_id, c.request_title, c.other_name, c.legacy_thread_id, c.request_status
  FROM public.priskoci_conversations() c
  JOIN public.offers o ON o.id = c.offer_id
  JOIN public.service_requests r ON r.id = c.request_id
  WHERE (p_role = 'customer' AND r.customer_id = auth.uid())
     OR (p_role = 'provider' AND o.provider_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.priskoci_conversations_by_role(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_conversations_by_role(text) TO authenticated;

-- Switching panels must never allow an offer on one's own request.
CREATE OR REPLACE FUNCTION public.usta_eligible_for_request(p_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.provider_profiles p JOIN public.service_requests r ON r.id = p_request_id
    WHERE p.user_id = auth.uid() AND r.customer_id <> auth.uid() AND r.status = 'open'
      AND r.category = ANY(p.categories) AND r.city = ANY(p.coverage_areas)
  );
$$;
