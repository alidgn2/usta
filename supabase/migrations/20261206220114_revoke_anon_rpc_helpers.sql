-- Lock down direct RPC access to SECURITY DEFINER helper functions.
-- These are used internally by RLS policies; the browser never needs to call them.
-- (Trigger function handle_new_auth_user cannot be invoked via RPC anyway, but
-- revoking keeps the security advisor clean.)

REVOKE EXECUTE ON FUNCTION public.current_user_is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_provider_eligible_for_request(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_request_owned_by_user(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_has_offer_for_request(uuid, uuid) FROM PUBLIC, anon;

-- Keep EXECUTE for authenticated on the two client-facing RPCs
-- (record_offer_fee_demo, create_refund_admin) — granted in the previous migration.
