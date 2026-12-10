-- Message contents stay private to conversation participants; the administrator sees only a count.
ALTER POLICY msg_read_parties ON public.messages USING (public.usta_can_message(thread_id));

CREATE OR REPLACE FUNCTION public.priskoci_admin_message_count()
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.current_user_is_admin() THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN (SELECT count(*) FROM public.messages);
END;
$$;
REVOKE ALL ON FUNCTION public.priskoci_admin_message_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.priskoci_admin_message_count() TO authenticated;
