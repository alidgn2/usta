-- Telephone numbers are absent by default; a customer may publish one per request.
ALTER TABLE public.service_requests ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE public.service_requests ADD CONSTRAINT priskoci_contact_phone_length CHECK (contact_phone IS NULL OR length(trim(contact_phone)) BETWEEN 5 AND 30);

