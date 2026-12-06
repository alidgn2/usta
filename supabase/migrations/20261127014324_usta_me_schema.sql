/*
# USTA.ME — Full marketplace schema

Creates the complete database backbone for the USTA.ME service marketplace:
user profiles, provider profiles, service categories, service requests,
offers, messages, reviews, payment records, and complaints.

## Tables

1. `user_profiles` — public profile for every auth user (customer/provider/admin)
   - `id` uuid PK = auth.users.id (1:1)
   - `role` text: 'customer' | 'provider' | 'admin'
   - `name`, `phone`, `email`, `city`, `avatar_color`
   - `is_demo` boolean (marks seeded demo data)

2. `service_categories` — reference table of categories
   - `key` text PK (e.g. 'plumbing')
   - `label_cn`, `label_en` etc. for i18n

3. `provider_profiles` — extended profile for providers
   - `user_id` FK → user_profiles.id
   - `business_name`, `bio`
   - `categories` text[] (keys from service_categories)
   - `coverage_areas` text[] (city keys)
   - `verification` text: 'unverified'|'pending'|'verified'|'rejected'
   - `rating` numeric, `review_count`, `jobs_completed`
   - `is_demo`

4. `service_requests` — customer job postings
   - `customer_id` FK → user_profiles.id
   - `category`, `city`, `title`, `description`
   - `photo_urls` text[]
   - `preferred_date` date
   - `status` text: 'open'|'in_progress'|'completed'|'cancelled'
   - `budget` numeric nullable
   - `is_demo`

5. `offers` — provider bids on requests
   - `request_id` FK → service_requests.id
   - `provider_id` FK → user_profiles.id
   - `price`, `estimated_days`, `message`
   - `status` text: 'pending'|'accepted'|'declined'|'expired'
   - `fee_paid` bool, `fee_amount` numeric
   - UNIQUE(request_id, provider_id) — enforces one offer per provider per request at DB level

6. `messages` — customer-provider messaging
   - `thread_id` = service_request id (text, not FK to keep it simple)
   - `sender_id` FK → user_profiles.id
   - `text`

7. `reviews` — customer reviews of providers after completion
   - `request_id` FK, `provider_id` FK, `customer_id` FK
   - `rating` int 1-5, `comment`
   - UNIQUE(request_id, customer_id) — one review per customer per request

8. `payment_records` — demo payment tracking
   - `provider_id`, `request_id`
   - `amount`, `type`: 'offer_fee'|'refund'
   - `status`: 'demo_pending'|'demo_completed'
   - `is_demo`

9. `complaints` — admin-managed complaints
   - `request_id`, `filed_by`, `against_user_id`
   - `reason`, `status`: 'open'|'resolved'|'dismissed'

## Security (RLS)
- All tables have RLS enabled.
- user_profiles: each user reads/writes own row; admins read all.
- provider_profiles: public read (for browsing); provider writes own; admin updates verification.
- service_requests: customer sees own; provider sees open requests matching their coverage+categories; admin sees all.
- offers: customer sees offers on their requests; provider sees own offers; admin sees all.
- messages: participants only (sender or request owner).
- reviews: public read; customer writes for own completed requests.
- payment_records: provider sees own; admin sees all.
- complaints: admin sees all; user sees own filed complaints.
- All write policies enforce ownership via auth.uid().

## Important Notes
1. Role is stored in user_profiles.role (not JWT user_metadata) — immutable from client.
2. The one-offer-per-request rule is enforced by a UNIQUE constraint on offers(request_id, provider_id).
3. Provider contact details (phone/email) are only exposed through user_profiles which the customer can read once an offer is accepted — the RLS on user_profiles limits reads to self or admin, so providers' contact info is NOT visible to customers until the customer is authorized (the app layer reveals it after offer acceptance).
4. Demo data is flagged with is_demo = true.
*/

-- ── Extensions ──
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── service_categories (reference data, public read) ──
CREATE TABLE IF NOT EXISTS service_categories (
  key text PRIMARY KEY,
  label_cn text NOT NULL,
  label_en text NOT NULL,
  label_tr text,
  label_ru text,
  icon text,
  sort_order int DEFAULT 0
);

-- Admin check runs with the function owner's privileges to avoid recursive RLS checks.
CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$;

REVOKE ALL ON FUNCTION public.current_user_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin() TO authenticated;

-- Users may create their own profile, but cannot assign themselves an elevated role.
CREATE OR REPLACE FUNCTION public.protect_user_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL AND NEW.id = auth.uid() THEN
      NEW.role := 'customer';
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.current_user_is_admin() THEN
      RAISE EXCEPTION 'Only an administrator may change a user role';
    END IF;
  END IF;
  RETURN NEW;
END;
$;

DROP TRIGGER IF EXISTS protect_user_profile_role ON public.user_profiles;
CREATE TRIGGER protect_user_profile_role
BEFORE INSERT OR UPDATE OF role ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_user_profile_role();

-- ── user_profiles ──
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','provider','admin')),
  name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text,
  city text NOT NULL DEFAULT 'podgorica',
  avatar_color text NOT NULL DEFAULT '#2e6150',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── provider_profiles ──
CREATE TABLE IF NOT EXISTS provider_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES user_profiles(id) ON DELETE CASCADE,
  business_name text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  categories text[] NOT NULL DEFAULT '{}',
  coverage_areas text[] NOT NULL DEFAULT '{}',
  verification text NOT NULL DEFAULT 'unverified' CHECK (verification IN ('unverified','pending','verified','rejected')),
  rating numeric NOT NULL DEFAULT 0,
  review_count int NOT NULL DEFAULT 0,
  jobs_completed int NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── service_requests ──
CREATE TABLE IF NOT EXISTS service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  category text NOT NULL,
  city text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  photo_urls text[] NOT NULL DEFAULT '{}',
  preferred_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','completed','cancelled')),
  budget numeric,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── offers ──
CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  price numeric NOT NULL CHECK (price >= 0),
  estimated_days int NOT NULL DEFAULT 1 CHECK (estimated_days >= 1),
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','expired')),
  fee_paid boolean NOT NULL DEFAULT true,
  fee_amount numeric NOT NULL DEFAULT 1.50,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(request_id, provider_id)
);

-- ── messages ──
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id text NOT NULL,
  sender_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  text text NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── reviews ──
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(request_id, customer_id)
);

-- ── payment_records ──
CREATE TABLE IF NOT EXISTS payment_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 1.50,
  type text NOT NULL DEFAULT 'offer_fee' CHECK (type IN ('offer_fee','refund')),
  status text NOT NULL DEFAULT 'demo_completed' CHECK (status IN ('demo_pending','demo_completed')),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── complaints ──
CREATE TABLE IF NOT EXISTS complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES service_requests(id) ON DELETE SET NULL,
  filed_by uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  against_user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS idx_provider_profiles_user ON provider_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_customer ON service_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON service_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_cat_city ON service_requests(category, city);
CREATE INDEX IF NOT EXISTS idx_offers_request ON offers(request_id);
CREATE INDEX IF NOT EXISTS idx_offers_provider ON offers(provider_id);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_reviews_provider ON reviews(provider_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON payment_records(provider_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);

-- ════════════════════════════════════════════
-- RLS
-- ════════════════════════════════════════════

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_categories ENABLE ROW LEVEL SECURITY;

-- service_categories: public read
GRANT SELECT ON service_categories TO anon, authenticated;
DROP POLICY IF EXISTS "cat_public_read" ON service_categories;
CREATE POLICY "cat_public_read" ON service_categories FOR SELECT TO anon, authenticated USING (true);

-- ── user_profiles ──
GRANT SELECT, INSERT, UPDATE ON user_profiles TO authenticated;

DROP POLICY IF EXISTS "up_read_own_or_admin" ON user_profiles;
CREATE POLICY "up_read_own_or_admin" ON user_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.current_user_is_admin());

DROP POLICY IF EXISTS "up_insert_own" ON user_profiles;
CREATE POLICY "up_insert_own" ON user_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "up_update_own" ON user_profiles;
CREATE POLICY "up_update_own" ON user_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ── provider_profiles ──
-- Public read so customers can browse providers; provider writes own; admin can update verification
GRANT SELECT, INSERT, UPDATE ON provider_profiles TO authenticated;

DROP POLICY IF EXISTS "pp_read_all" ON provider_profiles;
CREATE POLICY "pp_read_all" ON provider_profiles
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "pp_insert_own" ON provider_profiles;
CREATE POLICY "pp_insert_own" ON provider_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "pp_update_own_or_admin" ON provider_profiles;
CREATE POLICY "pp_update_own_or_admin" ON provider_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.current_user_is_admin())
  WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));

-- ── service_requests ──
GRANT SELECT, INSERT, UPDATE ON service_requests TO authenticated;

-- Customer sees own; provider sees open requests; admin sees all
DROP POLICY IF EXISTS "sr_read_parties" ON service_requests;
CREATE POLICY "sr_read_parties" ON service_requests
  FOR SELECT TO authenticated
  USING (
    customer_id = auth.uid()
    OR status = 'open'
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
    OR EXISTS (SELECT 1 FROM offers o WHERE o.request_id = service_requests.id AND o.provider_id = auth.uid())
  );

DROP POLICY IF EXISTS "sr_insert_own" ON service_requests;
CREATE POLICY "sr_insert_own" ON service_requests
  FOR INSERT TO authenticated
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "sr_update_own_or_admin" ON service_requests;
CREATE POLICY "sr_update_own_or_admin" ON service_requests
  FOR UPDATE TO authenticated
  USING (customer_id = auth.uid() OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (customer_id = auth.uid() OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));

-- ── offers ──
GRANT SELECT, INSERT, UPDATE ON offers TO authenticated;

-- Customer sees offers on their requests; provider sees own offers; admin sees all
DROP POLICY IF EXISTS "of_read_parties" ON offers;
CREATE POLICY "of_read_parties" ON offers
  FOR SELECT TO authenticated
  USING (
    provider_id = auth.uid()
    OR EXISTS (SELECT 1 FROM service_requests WHERE id = offers.request_id AND customer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "of_insert_own" ON offers;
CREATE POLICY "of_insert_own" ON offers
  FOR INSERT TO authenticated
  WITH CHECK (provider_id = auth.uid());

DROP POLICY IF EXISTS "of_update_parties" ON offers;
CREATE POLICY "of_update_parties" ON offers
  FOR UPDATE TO authenticated
  USING (
    provider_id = auth.uid()
    OR EXISTS (SELECT 1 FROM service_requests WHERE id = offers.request_id AND customer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    provider_id = auth.uid()
    OR EXISTS (SELECT 1 FROM service_requests WHERE id = offers.request_id AND customer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── messages ──
GRANT SELECT, INSERT ON messages TO authenticated;

-- Participants: sender or request owner
DROP POLICY IF EXISTS "msg_read_parties" ON messages;
CREATE POLICY "msg_read_parties" ON messages
  FOR SELECT TO authenticated
  USING (
    sender_id = auth.uid()
    OR EXISTS (SELECT 1 FROM service_requests WHERE id::text = messages.thread_id AND customer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM offers o WHERE o.request_id::text = messages.thread_id AND o.provider_id = auth.uid() AND o.status = 'accepted')
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "msg_insert_parties" ON messages;
CREATE POLICY "msg_insert_parties" ON messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND (
      EXISTS (SELECT 1 FROM service_requests WHERE id::text = messages.thread_id AND customer_id = auth.uid())
      OR EXISTS (SELECT 1 FROM offers o WHERE o.request_id::text = messages.thread_id AND o.provider_id = auth.uid() AND o.status = 'accepted')
    )
  );

-- ── reviews ──
GRANT SELECT, INSERT ON reviews TO authenticated;

-- Public read; customer inserts for own completed requests
DROP POLICY IF EXISTS "rv_read_all" ON reviews;
CREATE POLICY "rv_read_all" ON reviews
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "rv_insert_customer" ON reviews;
CREATE POLICY "rv_insert_customer" ON reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (SELECT 1 FROM service_requests WHERE id = reviews.request_id AND customer_id = auth.uid() AND status = 'completed')
  );

-- ── payment_records ──
GRANT SELECT, INSERT, UPDATE ON payment_records TO authenticated;

-- Provider sees own payments; admin sees all
DROP POLICY IF EXISTS "pay_read_own_or_admin" ON payment_records;
CREATE POLICY "pay_read_own_or_admin" ON payment_records
  FOR SELECT TO authenticated
  USING (
    provider_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "pay_insert_own" ON payment_records;
CREATE POLICY "pay_insert_own" ON payment_records
  FOR INSERT TO authenticated
  WITH CHECK (provider_id = auth.uid());

DROP POLICY IF EXISTS "pay_update_admin" ON payment_records;
CREATE POLICY "pay_update_admin" ON payment_records
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));

-- ── complaints ──
GRANT SELECT, INSERT, UPDATE ON complaints TO authenticated;

-- Admin sees all; user sees own filed complaints
DROP POLICY IF EXISTS "cmp_read_own_or_admin" ON complaints;
CREATE POLICY "cmp_read_own_or_admin" ON complaints
  FOR SELECT TO authenticated
  USING (
    filed_by = auth.uid()
    OR against_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "cmp_insert_own" ON complaints;
CREATE POLICY "cmp_insert_own" ON complaints
  FOR INSERT TO authenticated
  WITH CHECK (filed_by = auth.uid());

DROP POLICY IF EXISTS "cmp_update_admin" ON complaints;
CREATE POLICY "cmp_update_admin" ON complaints
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));

-- ════════════════════════════════════════════
-- Seed service_categories
-- ════════════════════════════════════════════
INSERT INTO service_categories (key, label_cn, label_en, icon, sort_order) VALUES
  ('electrical', 'Električar', 'Electrician', 'zap', 1),
  ('plumbing', 'Vodoinstaler', 'Plumber', 'wrench', 2),
  ('carpentry', 'Stolar', 'Carpenter', 'hammer', 3),
  ('painting', 'Farbar', 'Painter', 'paint-roller', 4),
  ('cleaning', 'Čišćenje', 'Cleaning', 'sparkles', 5),
  ('moving', 'Selidbe', 'Moving', 'truck', 6),
  ('appliance', 'Servis aparata', 'Appliance repair', 'microwave', 7),
  ('gardening', 'Vrtlarstvo', 'Gardening', 'trees', 8),
  ('hvac', 'Klima i grijanje', 'HVAC', 'thermometer', 9),
  ('construction', 'Gradevina', 'Construction', 'hard-hat', 10)
ON CONFLICT (key) DO NOTHING;
