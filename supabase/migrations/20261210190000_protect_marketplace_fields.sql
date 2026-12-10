-- Restrict browser-controlled fields. Apply only after testing against the live schema.
BEGIN;

REVOKE INSERT ON public.payment_records FROM authenticated;
DROP POLICY IF EXISTS pay_insert_own ON public.payment_records;

CREATE OR REPLACE FUNCTION public.protect_marketplace_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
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
         OR NEW.fee_amount <> 1.50 OR NEW.is_demo THEN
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

DROP TRIGGER IF EXISTS protect_provider_profile_fields ON public.provider_profiles;
CREATE TRIGGER protect_provider_profile_fields BEFORE INSERT OR UPDATE ON public.provider_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_marketplace_fields();

DROP TRIGGER IF EXISTS protect_offer_fields ON public.offers;
CREATE TRIGGER protect_offer_fields BEFORE INSERT OR UPDATE ON public.offers
FOR EACH ROW EXECUTE FUNCTION public.protect_marketplace_fields();

ALTER TABLE public.offers ALTER COLUMN fee_paid SET DEFAULT false;

CREATE OR REPLACE FUNCTION public.usta_owns_request(p_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.service_requests r WHERE r.id = p_request_id AND r.customer_id = auth.uid()); $$;

CREATE OR REPLACE FUNCTION public.usta_has_offer(p_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.offers o WHERE o.request_id = p_request_id AND o.provider_id = auth.uid()); $$;

CREATE OR REPLACE FUNCTION public.usta_eligible_for_request(p_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.provider_profiles p JOIN public.service_requests r ON r.id = p_request_id WHERE p.user_id = auth.uid() AND r.status = 'open' AND r.category = ANY(p.categories) AND r.city = ANY(p.coverage_areas)); $$;

REVOKE ALL ON FUNCTION public.usta_owns_request(uuid), public.usta_has_offer(uuid), public.usta_eligible_for_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_owns_request(uuid), public.usta_has_offer(uuid), public.usta_eligible_for_request(uuid) TO authenticated;

DROP POLICY IF EXISTS sr_read_parties ON public.service_requests;
CREATE POLICY sr_read_parties ON public.service_requests FOR SELECT TO authenticated
USING (customer_id = auth.uid() OR public.current_user_is_admin() OR public.usta_eligible_for_request(id) OR public.usta_has_offer(id));

DROP POLICY IF EXISTS of_read_parties ON public.offers;
CREATE POLICY of_read_parties ON public.offers FOR SELECT TO authenticated
USING (provider_id = auth.uid() OR public.current_user_is_admin() OR public.usta_owns_request(request_id));

DROP POLICY IF EXISTS of_insert_own ON public.offers;
CREATE POLICY of_insert_own ON public.offers FOR INSERT TO authenticated
WITH CHECK (provider_id = auth.uid() AND public.usta_eligible_for_request(request_id));

-- Only the request owner may respond to an offer.
DROP POLICY IF EXISTS of_update_parties ON public.offers;
CREATE POLICY of_update_parties ON public.offers FOR UPDATE TO authenticated
USING (public.current_user_is_admin() OR public.usta_owns_request(request_id))
WITH CHECK (public.current_user_is_admin() OR public.usta_owns_request(request_id));

-- A conversation belongs to exactly one accepted provider and its customer.
-- The index intentionally fails if existing data contains multiple accepted offers;
-- those records must be reviewed rather than silently altered.
CREATE UNIQUE INDEX IF NOT EXISTS usta_one_accepted_offer_per_request
ON public.offers (request_id) WHERE status = 'accepted';

CREATE OR REPLACE FUNCTION public.usta_can_message(p_thread_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.service_requests r
    JOIN public.offers o ON o.request_id = r.id AND o.status = 'accepted'
    WHERE r.id::text = p_thread_id AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.usta_can_message(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_can_message(text) TO authenticated;

DROP POLICY IF EXISTS msg_read_parties ON public.messages;
CREATE POLICY msg_read_parties ON public.messages FOR SELECT TO authenticated
USING (public.usta_can_message(thread_id) OR public.current_user_is_admin());
DROP POLICY IF EXISTS msg_insert_parties ON public.messages;
CREATE POLICY msg_insert_parties ON public.messages FOR INSERT TO authenticated
WITH CHECK (sender_id = auth.uid() AND public.usta_can_message(thread_id)
  AND length(trim(text)) BETWEEN 1 AND 4000 AND is_demo = false);

CREATE OR REPLACE FUNCTION public.usta_can_review(p_request_id uuid, p_provider_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM public.service_requests r JOIN public.offers o ON o.request_id = r.id
  WHERE r.id = p_request_id AND r.customer_id = auth.uid() AND r.status = 'completed'
    AND o.provider_id = p_provider_id AND o.status = 'accepted'
); $$;
REVOKE ALL ON FUNCTION public.usta_can_review(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_can_review(uuid, uuid) TO authenticated;
DROP POLICY IF EXISTS rv_insert_customer ON public.reviews;
CREATE POLICY rv_insert_customer ON public.reviews FOR INSERT TO authenticated
WITH CHECK (customer_id = auth.uid() AND is_demo = false AND length(comment) <= 2000
  AND public.usta_can_review(request_id, provider_id));

CREATE OR REPLACE FUNCTION public.usta_recalculate_provider_rating()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.provider_profiles p
  SET rating = COALESCE((SELECT round(avg(r.rating)::numeric, 1) FROM public.reviews r WHERE r.provider_id = NEW.provider_id AND NOT r.is_demo), 0),
      review_count = (SELECT count(*) FROM public.reviews r WHERE r.provider_id = NEW.provider_id AND NOT r.is_demo)
  WHERE p.user_id = NEW.provider_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.usta_recalculate_provider_rating() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS usta_update_rating ON public.reviews;
CREATE TRIGGER usta_update_rating AFTER INSERT ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.usta_recalculate_provider_rating();

COMMIT;
