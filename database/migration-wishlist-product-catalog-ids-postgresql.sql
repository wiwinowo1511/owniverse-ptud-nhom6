-- Remap wishlist rows written with products.js IDs to the matching database ProductIds.
-- Run once, before the updated wishlist API is used.
BEGIN;

CREATE TEMP TABLE wishlist_catalog_id_migration ON COMMIT DROP AS
SELECT wishlist.userid,
       COALESCE(catalog_product.productid, wishlist.productid) AS productid,
       MAX(wishlist.addedat) AS addedat
FROM public.wishlists wishlist
LEFT JOIN public.products catalog_product
  ON catalog_product.slug = 'owniverse-js-' || wishlist.productid::text
GROUP BY wishlist.userid,
         COALESCE(catalog_product.productid, wishlist.productid);

DELETE FROM public.wishlists;

INSERT INTO public.wishlists (userid, productid, addedat)
SELECT userid, productid, addedat
FROM wishlist_catalog_id_migration;

COMMIT;
