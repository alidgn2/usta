-- Only new offers change. Billing requires a separate explicit release.
ALTER TABLE public.offers ALTER COLUMN fee_amount SET DEFAULT 0;

CREATE OR REPLACE FUNCTION public.protect_marketplace_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Older installations send 1.50. Never turn the legacy display price into a debt.
  IF TG_TABLE_NAME = 'offers' AND TG_OP = 'INSERT' THEN
    IF NEW.fee_amount IN (0, 1.50) AND NOT NEW.fee_paid THEN NEW.fee_amount := 0; END IF;
  END IF;
  -- Privileged server operations and administrators remain available.
  IF current_user NOT IN ('authenticated', 'anon') OR auth.uid() IS NULL OR public.current_user_is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'provider_profiles' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.user_id <> auth.uid() OR NEW.verification <> 'unverified'
         OR NEW.rating <> 0 OR NEW.review_count <> 0 OR NEW.jobs_completed <> 0
         OR NEW.is_demo THEN
        RAISE EXCEPTION 'Protected provider profile fields';
      END IF;
    ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.verification IS DISTINCT FROM OLD.verification
       OR NEW.rating IS DISTINCT FROM OLD.rating
       OR NEW.review_count IS DISTINCT FROM OLD.review_count
       OR NEW.jobs_completed IS DISTINCT FROM OLD.jobs_completed
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo THEN
      RAISE EXCEPTION 'Protected provider profile fields';
    END IF;
  ELSIF TG_TABLE_NAME = 'offers' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.provider_id <> auth.uid() OR NEW.fee_paid OR NEW.status <> 'pending'
         OR NEW.fee_amount IS DISTINCT FROM 0 OR NEW.is_demo THEN
        RAISE EXCEPTION 'Protected offer fields';
      END IF;
    ELSIF NEW.request_id IS DISTINCT FROM OLD.request_id
       OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
       OR NEW.price IS DISTINCT FROM OLD.price
       OR NEW.estimated_days IS DISTINCT FROM OLD.estimated_days
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.fee_paid IS DISTINCT FROM OLD.fee_paid
       OR NEW.fee_amount IS DISTINCT FROM OLD.fee_amount
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
       OR NEW.status NOT IN ('accepted', 'declined')
       OR OLD.status <> 'pending' THEN
      RAISE EXCEPTION 'Protected offer fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Keep the legacy endpoint idempotent for old web clients without recording a payment.
CREATE OR REPLACE FUNCTION public.record_offer_fee_demo(p_request_id uuid)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT NULL::uuid $$;
REVOKE EXECUTE ON FUNCTION public.record_offer_fee_demo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_offer_fee_demo(uuid) TO authenticated;
