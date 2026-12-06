-- Create a profile automatically whenever a user signs up with Supabase Auth.
-- Public registration can create customers or providers, never administrators.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  selected_role text;
BEGIN
  selected_role := CASE
    WHEN NEW.raw_user_meta_data ->> 'role' = 'provider' THEN 'provider'
    ELSE 'customer'
  END;

  INSERT INTO public.user_profiles (
    id, role, name, phone, email, city, avatar_color, is_demo
  )
  VALUES (
    NEW.id,
    selected_role,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'city', 'podgorica'),
    '#2e6150',
    false
  )
  ON CONFLICT (id) DO NOTHING;

  IF selected_role = 'provider' THEN
    INSERT INTO public.provider_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
