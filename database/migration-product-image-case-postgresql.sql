-- Correct primary product image paths for case-sensitive hosts.
BEGIN;

UPDATE public.productimages AS product_image
SET imageurl = CASE product.slug
    WHEN 'owniverse-js-3' THEN 'images/products/Mira-Sticker-01.jpg'
    WHEN 'owniverse-js-8' THEN 'images/products/mira-album-01.png'
END
FROM public.products AS product
WHERE product.productid = product_image.productid
  AND product.slug IN ('owniverse-js-3', 'owniverse-js-8')
  AND product_image.sortorder = 0
  AND (
      (product.slug = 'owniverse-js-3' AND product_image.imageurl = 'images/products/Mira-sticker-01.jpg')
      OR
      (product.slug = 'owniverse-js-8' AND product_image.imageurl = 'images/products/Mira-album-01.png')
  );

COMMIT;
