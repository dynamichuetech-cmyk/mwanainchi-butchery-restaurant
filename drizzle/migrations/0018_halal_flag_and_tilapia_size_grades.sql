ALTER TABLE public.products ADD COLUMN IF NOT EXISTS halal boolean NOT NULL DEFAULT false;
UPDATE public.products SET halal = true WHERE category <> 'Pork' AND name NOT ILIKE '%pork%' AND name NOT ILIKE '%bacon%';
UPDATE public.products SET name='Fresh Tilapia — Medium', sell_type='unit', unit='fish', price=450, promo_price=NULL, min_qty=1, step=1, stock=20, serving_info='350 g – 450 g whole fish' WHERE slug='tilapia';
INSERT INTO public.products (slug,name,category,section,price,unit,sell_type,min_qty,step,stock,prep_options,image_key,sort,description,serving_info,available,halal)
SELECT v.slug, v.name, p.category, p.section, v.price, 'fish', 'unit', 1, 1, 20, p.prep_options, p.image_key, p.sort, p.description, v.info, true, true
FROM public.products p, (VALUES ('tilapia-large','Fresh Tilapia — Large',650,'500 g – 650 g whole fish'),('tilapia-jumbo','Fresh Tilapia — Jumbo',850,'700 g – 900 g+ whole fish')) AS v(slug,name,price,info)
WHERE p.slug='tilapia' ON CONFLICT (slug) DO NOTHING;