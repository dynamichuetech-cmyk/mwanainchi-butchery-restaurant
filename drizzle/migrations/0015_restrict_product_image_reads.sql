DROP POLICY IF EXISTS "product images public read" ON storage.objects;
CREATE POLICY "published product images read" ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'product-images' AND EXISTS (SELECT 1 FROM public.products p WHERE p.image_key = 'upload:' || storage.objects.name));
CREATE POLICY "admin read product images" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'product-images' AND public.has_role(auth.uid(), 'admin'::public.app_role));