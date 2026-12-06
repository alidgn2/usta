-- USTA marketplace core security and unpaid offer defaults
-- SECURITY DEFINER helpers avoid recursive RLS joins between requests and offers.

CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_provider_eligible_for_request(p_request_id uuid, p_provider_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.provider_profiles pp
    JOIN public.service_requests sr ON sr.id = p_request_id
    WHERE pp.user_id = p_provider_id
      AND sr.status = 'open'
      AND sr.category = ANY(pp.categories)
      AND sr.city = ANY(pp.coverage_areas)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_request_owned_by_user(p_request_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.service_requests sr
    WHERE sr.id = p_request_id AND sr.customer_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.user_has_offer_for_request(p_request_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o
    WHERE o.request_id = p_request_id AND o.provider_id = p_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_provider_eligible_for_request(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_request_owned_by_user(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_has_offer_for_request(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_provider_eligible_for_request(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_request_owned_by_user(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_offer_for_request(uuid, uuid) TO authenticated;

ALTER TABLE public.offers
  ALTER COLUMN fee_paid SET DEFAULT false;

DROP POLICY IF EXISTS "sr_read_parties" ON public.service_requests;
CREATE POLICY "sr_read_parties" ON public.service_requests
  FOR SELECT TO authenticated
  USING (
    customer_id = auth.uid()
    OR public.is_provider_eligible_for_request(id, auth.uid())
    OR public.current_user_is_admin()
    OR public.user_has_offer_for_request(id, auth.uid())
  );

DROP POLICY IF EXISTS "of_read_parties" ON public.offers;
CREATE POLICY "of_read_parties" ON public.offers
  FOR SELECT TO authenticated
  USING (
    provider_id = auth.uid()
    OR public.is_request_owned_by_user(request_id, auth.uid())
    OR public.current_user_is_admin()
  );

DROP POLICY IF EXISTS "of_insert_own" ON public.offers;
CREATE POLICY "of_insert_own" ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (
    provider_id = auth.uid()
    AND public.is_provider_eligible_for_request(request_id, auth.uid())
  );

-- Only the customer who owns the request (or an administrator) may accept/decline an offer.
DROP POLICY IF EXISTS "of_update_parties" ON public.offers;
CREATE POLICY "of_update_parties" ON public.offers
  FOR UPDATE TO authenticated
  USING (
    public.is_request_owned_by_user(request_id, auth.uid())
    OR public.current_user_is_admin()
  )
  WITH CHECK (
    public.is_request_owned_by_user(request_id, auth.uid())
    OR public.current_user_is_admin()
  );

-- Payment records cannot be forged from the browser client.
REVOKE INSERT ON public.payment_records FROM authenticated;
DROP POLICY IF EXISTS "pay_insert_own" ON public.payment_records;
