ALTER TABLE public.provider_profiles ADD COLUMN IF NOT EXISTS logo_path text;
ALTER TABLE public.provider_profiles ADD CONSTRAINT provider_logo_owned CHECK (logo_path IS NULL OR split_part(logo_path, '/', 1) = user_id::text);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('request-photos', 'request-photos', false, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
       ('provider-logos', 'provider-logos', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "request_photos_insert_own" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'request-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "request_photos_delete_own" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'request-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "request_photos_read_authorized" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'request-photos' AND (
  (storage.foldername(name))[1] = auth.uid()::text OR EXISTS (
    SELECT 1 FROM public.service_requests r
    WHERE r.customer_id::text = (storage.foldername(name))[1] AND name = ANY(r.photo_urls)
  ) OR public.current_user_is_admin()
));

CREATE POLICY "provider_logos_insert_own" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'provider-logos' AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (SELECT 1 FROM public.provider_profiles p WHERE p.user_id = auth.uid()));
CREATE POLICY "provider_logos_delete_own" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'provider-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "provider_logos_read_own" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'provider-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.usta_offer_display(p_request_id uuid)
RETURNS TABLE (offer_id uuid, display_name text, logo_path text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT o.id, COALESCE(NULLIF(trim(p.business_name), ''), u.name), p.logo_path
  FROM public.offers o JOIN public.service_requests r ON r.id = o.request_id
  JOIN public.user_profiles u ON u.id = o.provider_id
  LEFT JOIN public.provider_profiles p ON p.user_id = o.provider_id
  WHERE r.id = p_request_id AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.usta_offer_display(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.usta_offer_display(uuid) TO authenticated;
