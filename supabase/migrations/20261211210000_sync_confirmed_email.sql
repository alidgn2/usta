-- Auth owns the login email. Update the profile only after Auth confirms a change.
CREATE OR REPLACE FUNCTION public.usta_sync_confirmed_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.user_profiles SET email = NEW.email WHERE id = NEW.id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.usta_sync_confirmed_email() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS usta_sync_confirmed_email ON auth.users;
CREATE TRIGGER usta_sync_confirmed_email AFTER UPDATE OF email ON auth.users
FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email)
EXECUTE FUNCTION public.usta_sync_confirmed_email();

CREATE OR REPLACE FUNCTION public.usta_protect_profile_email()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Email must be changed through authentication';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS usta_protect_profile_email ON public.user_profiles;
CREATE TRIGGER usta_protect_profile_email BEFORE UPDATE OF email ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.usta_protect_profile_email();
