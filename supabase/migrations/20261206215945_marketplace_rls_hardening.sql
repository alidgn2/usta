-- Marketplace core workflow hardening (idempotent re-application)
-- Providers may only bid on open requests that match their saved service areas.
-- An offer is unpaid until a real payment provider confirms it.

ALTER TABLE public.offers
  ALTER COLUMN fee_paid SET DEFAULT false;

DROP POLICY IF EXISTS "of_insert_own" ON public.offers;
CREATE POLICY "of_insert_own" ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (
    provider_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.provider_profiles pp
      JOIN public.service_requests sr ON sr.id = offers.request_id
      WHERE pp.user_id = auth.uid()
        AND sr.status = 'open'
        AND sr.category = ANY(pp.categories)
        AND sr.city = ANY(pp.coverage_areas)
    )
  );

-- Clients must never be able to create or forge payment records.
REVOKE INSERT ON public.payment_records FROM authenticated;
DROP POLICY IF EXISTS "pay_insert_own" ON public.payment_records;
