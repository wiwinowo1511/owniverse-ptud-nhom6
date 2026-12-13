-- Khuyến mãi theo sản phẩm. Có thể chạy lại an toàn sau khi cập nhật seed album.
BEGIN;

CREATE TABLE IF NOT EXISTS public.productpromotions (
    "productid" INTEGER PRIMARY KEY
        REFERENCES public.products ("productid") ON DELETE CASCADE,
    "discountpercent" NUMERIC(5,2) NOT NULL
        CHECK ("discountpercent" > 0 AND "discountpercent" <= 100),
    "isactive" BOOLEAN NOT NULL DEFAULT TRUE,
    "createdat" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedat" TIMESTAMP WITH TIME ZONE NULL
);

INSERT INTO public.productpromotions
    ("productid", "discountpercent", "isactive", "updatedat")
SELECT product."productid", target."discountpercent", TRUE, NOW()
FROM public.products product
JOIN public.artists artist ON artist."artistid" = product."artistid"
JOIN public.categories category ON category."categoryid" = product."categoryid"
JOIN (VALUES
    ('kairo', 10.00::NUMERIC),
    ('rhea', 15.00::NUMERIC),
    ('mira', 20.00::NUMERIC)
) AS target("artistslug", "discountpercent")
    ON LOWER(artist."slug") = target."artistslug"
WHERE LOWER(category."slug") = 'album'
ON CONFLICT ("productid") DO UPDATE
SET "discountpercent" = EXCLUDED."discountpercent",
    "isactive" = TRUE,
    "updatedat" = NOW();

SELECT product."productid", product."name", artist."slug" AS "artistslug",
       category."slug" AS "categoryslug", promotion."discountpercent"
FROM public.productpromotions promotion
JOIN public.products product ON product."productid" = promotion."productid"
JOIN public.artists artist ON artist."artistid" = product."artistid"
JOIN public.categories category ON category."categoryid" = product."categoryid"
WHERE LOWER(category."slug") = 'album'
  AND LOWER(artist."slug") IN ('kairo', 'rhea', 'mira')
  AND promotion."isactive" = TRUE
ORDER BY LOWER(artist."slug"), product."productid";

COMMIT;
