INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('verification-documents', 'verification-documents', false, 5242880, ARRAY['application/pdf','image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE TABLE IF NOT EXISTS public.provider_verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  object_path text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.provider_verification_documents ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.provider_verification_documents TO authenticated;
CREATE POLICY "verification_docs_read_own_or_admin" ON public.provider_verification_documents FOR SELECT TO authenticated
USING (provider_id = auth.uid() OR public.current_user_is_admin());

CREATE POLICY "verification_objects_insert_own" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'verification-documents' AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (SELECT 1 FROM public.provider_profiles p WHERE p.user_id = auth.uid()));
CREATE POLICY "verification_objects_read_own_or_admin" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'verification-documents' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.current_user_is_admin()));
CREATE POLICY "verification_objects_delete_unsubmitted" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'verification-documents' AND (storage.foldername(name))[1] = auth.uid()::text
  AND NOT EXISTS (SELECT 1 FROM public.provider_verification_documents d WHERE d.object_path = name));

CREATE OR REPLACE FUNCTION public.usta_submit_verification(p_path text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR split_part(p_path, '/', 1) <> auth.uid()::text
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'verification-documents' AND o.name = p_path)
     OR NOT EXISTS (SELECT 1 FROM public.provider_profiles p WHERE p.user_id = auth.uid() AND p.verification <> 'pending') THEN
    RAISE EXCEPTION 'Invalid verification submission';
  END IF;
  INSERT INTO public.provider_verification_documents (provider_id, object_path) VALUES (auth.uid(), p_path);
  UPDATE public.provider_profiles SET verification = 'pending' WHERE user_id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.usta_submit_verification(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_submit_verification(text) TO authenticated;
