-- Allow self-registration as customer or provider, but never as admin.
-- Existing accounts and admin-assigned role changes remain intact.
CREATE OR REPLACE FUNCTION public.protect_user_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL AND NEW.id = auth.uid() THEN
      IF NEW.role = 'admin' THEN
        NEW.role := 'customer';
      ELSIF NEW.role NOT IN ('customer', 'provider') THEN
        NEW.role := 'customer';
      END IF;
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.current_user_is_admin() THEN
      RAISE EXCEPTION 'Only an administrator may change a user role';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
