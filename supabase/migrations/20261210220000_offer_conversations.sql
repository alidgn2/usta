-- An offer identifies one private customer/provider conversation. Legacy messages
-- use the request ID and remain readable only by the accepted offer's parties.
CREATE OR REPLACE FUNCTION public.usta_can_message(p_thread_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o
    JOIN public.service_requests r ON r.id = o.request_id
    WHERE (o.id::text = p_thread_id OR (r.id::text = p_thread_id AND o.status = 'accepted'))
      AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid())
  );
$$;

-- Return only the name needed for the conversation list, not contact details.
CREATE OR REPLACE FUNCTION public.usta_conversations()
RETURNS TABLE (offer_id uuid, request_id uuid, request_title text, other_name text, legacy_thread_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT o.id, r.id, r.title,
    CASE WHEN r.customer_id = auth.uid()
      THEN COALESCE(NULLIF(trim(pp.business_name), ''), up.name)
      ELSE uc.name END,
    CASE WHEN o.status = 'accepted' THEN r.id::text ELSE NULL END
  FROM public.offers o
  JOIN public.service_requests r ON r.id = o.request_id
  JOIN public.user_profiles uc ON uc.id = r.customer_id
  JOIN public.user_profiles up ON up.id = o.provider_id
  LEFT JOIN public.provider_profiles pp ON pp.user_id = o.provider_id
  WHERE r.customer_id = auth.uid() OR o.provider_id = auth.uid()
  ORDER BY o.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.usta_conversations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_conversations() TO authenticated;
