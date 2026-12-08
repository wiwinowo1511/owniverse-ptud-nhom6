-- Seed four reviewed-as-draft articles after news-postgresql.sql.
-- Re-running this file leaves existing articles and editorial changes untouched.
BEGIN;

DO $$
DECLARE
    missing_categories TEXT;
BEGIN
    SELECT string_agg(expected.slug, ', ' ORDER BY expected.slug)
    INTO missing_categories
    FROM (VALUES
        ('tin-tuc-owniverse'),
        ('thong-tin-nghe-si'),
        ('san-pham-moi')
    ) AS expected(slug)
    WHERE NOT EXISTS (
        SELECT 1
        FROM public.news_categories AS category
        WHERE category.slug = expected.slug
    );

    IF missing_categories IS NOT NULL THEN
        RAISE EXCEPTION 'Missing news categories: %', missing_categories;
    END IF;
END;
$$;

INSERT INTO public.news_articles (
    category_id, title, slug, excerpt, content, thumbnail_url, thumbnail_alt,
    cover_url, cover_alt, author_name, status, published_at
)
SELECT
    category.id,
    seed.title,
    seed.slug,
    seed.excerpt,
    seed.content,
    NULL,
    NULL,
    NULL,
    NULL,
    'Owniverse',
    'draft',
    NULL
FROM (
    VALUES
    (
        'tin-tuc-owniverse',
        'Owniverse – Không gian kết nối nghệ sĩ và người hâm mộ qua merchandise',
        'owniverse-khong-gian-ket-noi-nghe-si-va-nguoi-ham-mo',
        'Khám phá Owniverse – nền tảng thương mại điện tử tập trung vào merchandise nghệ sĩ, nơi người hâm mộ có thể tìm hiểu nghệ sĩ yêu thích và khám phá những sản phẩm mang dấu ấn riêng.',
        $owniverse_content$
Owniverse được xây dựng với định hướng trở thành không gian mua sắm trực tuyến dành cho những sản phẩm merchandise gắn liền với nghệ sĩ. Không chỉ đơn thuần là nơi tìm kiếm và lựa chọn sản phẩm, nền tảng còn hướng đến việc tạo ra sự kết nối giữa nghệ sĩ và cộng đồng người hâm mộ thông qua những vật phẩm mang dấu ấn cá nhân.

![Ảnh banner tổng quan thương hiệu Owniverse](images/news/owniverse-banner.jpg)

## Khi merchandise trở thành một cách thể hiện tình yêu âm nhạc

Đối với người hâm mộ, merchandise không chỉ là một món đồ để sử dụng hằng ngày. Một chiếc áo thun, chiếc móc khóa hay album vật lý có thể gợi nhắc về nghệ sĩ, một sản phẩm âm nhạc hoặc những khoảnh khắc đáng nhớ.

Mỗi sản phẩm mang một thiết kế và câu chuyện riêng, giúp người hâm mộ thể hiện sự yêu thích theo cách gần gũi hơn. Đây cũng là lý do merchandise trở thành một phần đáng chú ý trong văn hóa người hâm mộ.

Owniverse hướng đến việc tập hợp những sản phẩm này trong một không gian mua sắm thống nhất, giúp khách hàng dễ dàng khám phá và lựa chọn.

## Khám phá thế giới nghệ sĩ tại Owniverse

Hiện tại, Owniverse sử dụng dữ liệu minh họa của ba nghệ sĩ với ba phong cách âm nhạc và hình tượng khác nhau.

- KAIRO: Theo đuổi Pop, R&B và Dance-pop hiện đại, mang hình tượng trẻ trung, tinh nghịch và giàu năng lượng.
- MIRA: Gắn với V-Pop và Dance-pop, nổi bật với hình ảnh ngọt ngào, tươi sáng và chất giọng trong trẻo.
- RHEA: Theo đuổi Dark Pop, Hip-hop và Alternative R&B, thể hiện cá tính mạnh mẽ, sắc sảo và độc lập.

![Ảnh giới thiệu ba nghệ sĩ KAIRO, MIRA và RHEA](images/news/owniverse-three-artists.jpg)

## Đa dạng sản phẩm dành cho người hâm mộ

Danh mục sản phẩm tại Owniverse được xây dựng với nhiều loại merchandise khác nhau, từ album vật lý đến trang phục và phụ kiện.

Người hâm mộ KAIRO có thể khám phá các sản phẩm như áo thun Signature, Hoodie Signature, túi tote Signature và những album âm nhạc. Với MIRA, danh mục bao gồm sticker họa tiết, móc khóa Acrylic và các album. Trong khi đó, RHEA mang đến những sản phẩm như album After Dark và áo thun Vanta Club.

![Ảnh tổng hợp các sản phẩm merchandise của Owniverse](images/news/owniverse-merchandise-collection.jpg)

## Hướng đến trải nghiệm mua sắm và kết nối

Owniverse được định hướng theo mô hình D2C (Direct-to-Consumer), tập trung giới thiệu sản phẩm và kết nối nghệ sĩ với người hâm mộ thông qua một đơn vị vận hành thống nhất.

Với cách tổ chức thông tin theo nghệ sĩ và danh mục sản phẩm, nền tảng mong muốn giúp người dùng dễ dàng tìm kiếm, khám phá và lựa chọn merchandise phù hợp với sở thích.

Owniverse không chỉ là nơi mua sắm, mà còn là không gian để người hâm mộ lưu giữ những dấu ấn gắn liền với nghệ sĩ mà mình yêu thích.
$owniverse_content$
    ),
    (
        'thong-tin-nghe-si',
        'KAIRO – Hành trình âm nhạc qua First Light, BLUEPRINT và Shiny Paradise',
        'kairo-hanh-trinh-am-nhac-qua-ba-album',
        'Cùng nhìn lại hành trình âm nhạc của KAIRO qua ba dấu mốc First Light, BLUEPRINT và Shiny Paradise, đồng thời khám phá những phiên bản album vật lý dành cho người hâm mộ.',
        $owniverse_content$
Với phong cách Pop, R&B và Dance-pop hiện đại, KAIRO mang đến hình ảnh một nam nghệ sĩ trẻ trung, tinh nghịch và tràn đầy năng lượng tích cực. Âm nhạc của KAIRO được thể hiện qua những dấu mốc phát hành khác nhau, từ single album đầu tay đến các dự án album tiếp theo.

Tại Owniverse, người hâm mộ có thể khám phá hành trình này thông qua ba sản phẩm âm nhạc tiêu biểu: First Light, BLUEPRINT và Shiny Paradise.

![Ảnh chân dung hoặc ảnh concept của KAIRO](images/news/kairo-artist.jpg)

## First Light – Dấu mốc debut đầu tiên

Phát hành ngày 21/06/2024, First Light là single album đầu tay đánh dấu màn debut chính thức của KAIRO.

Phiên bản vật lý được giới thiệu tại Owniverse đi kèm nhiều vật phẩm dành cho người hâm mộ, bao gồm photobook, hai photocard, sticker, postcard, CD và giấy lyrics.

![Ảnh bìa album First Light](images/news/kairo-first-light.jpg)

## BLUEPRINT – Một dấu mốc tiếp theo

Năm 2025, KAIRO tiếp tục giới thiệu BLUEPRINT, mini album đầu tiên của mình.

Sản phẩm được phát hành dưới dạng album vật lý, bao gồm photobook, card, photostrip, giấy lyrics và CD. Với cấu trúc vật phẩm đi kèm, BLUEPRINT mang đến cho người hâm mộ một phiên bản lưu niệm có thể vừa thưởng thức âm nhạc, vừa sưu tầm.

![Ảnh bìa album BLUEPRINT](images/news/kairo-blueprint.jpg)

## Shiny Paradise – Full album đầu tiên

Shiny Paradise là full album đầu tiên của KAIRO, được phát hành năm 2026.

Phiên bản vật lý được giới thiệu với bộ vật phẩm gồm CD, hai card, sách ảnh 100 trang, bookmark và giấy lyrics. Điểm đáng chú ý của sản phẩm là photobook dung lượng lớn, tạo thêm không gian để người hâm mộ lưu giữ hình ảnh và dấu ấn của album.

![Ảnh bìa album Shiny Paradise](images/news/kairo-shiny-paradise.jpg)

## Lưu giữ dấu ấn KAIRO qua merchandise

Bên cạnh các sản phẩm âm nhạc, Owniverse còn giới thiệu những món merchandise mang dấu ấn Signature của KAIRO.

- Áo thun Signature: Chất liệu cotton dày dặn, form oversize, thiết kế logo Signature với đường chỉ nổi.
- Hoodie Signature: Chất liệu nỉ bông dày, mũ hai lớp và logo Signature thêu ở ngực.
- Túi tote Signature: Chất liệu canvas dày, có túi nhỏ bên trong và quai đeo vai tiện dụng.

![Ảnh bộ merchandise Signature của KAIRO](images/news/kairo-signature-merch.jpg)

Từ album âm nhạc đến trang phục và phụ kiện, các sản phẩm của KAIRO tại Owniverse mang đến nhiều lựa chọn để người hâm mộ lưu giữ dấu ấn của nghệ sĩ theo cách riêng.
$owniverse_content$
    ),
    (
        'thong-tin-nghe-si',
        'MIRA – Sắc màu tuổi trẻ qua First Bloom và Summer in My Pocket',
        'mira-sac-mau-tuoi-tre-first-bloom-summer-in-my-pocket',
        'Từ First Bloom đến Summer in My Pocket, khám phá màu sắc âm nhạc tươi sáng của MIRA cùng những sản phẩm album và phụ kiện dành cho người hâm mộ.',
        $owniverse_content$
Ngọt ngào, trẻ trung và tràn đầy năng lượng tích cực là những nét nổi bật trong hình tượng nghệ thuật của MIRA. Theo đuổi V-Pop và Dance-pop, nữ ca sĩ mang đến màu sắc âm nhạc tươi sáng, kết hợp cùng hình ảnh gần gũi và chất giọng trong trẻo.

Tại Owniverse, người hâm mộ có thể khám phá các sản phẩm gắn liền với MIRA, từ những album vật lý đến các món phụ kiện nhỏ xinh.

![Ảnh chân dung hoặc ảnh concept của MIRA](images/news/mira-artist.jpg)

## First Bloom – Khởi đầu của một hành trình

Năm 2023, MIRA ra mắt single First Bloom với ca khúc chủ đề cùng tên.

Sản phẩm mang phong cách tươi mới, mộng mơ và thể hiện nguồn năng lượng tuổi trẻ. Phiên bản album vật lý tại Owniverse bao gồm photobook, hai card, sticker, giấy lyrics và CD.

Những vật phẩm đi kèm giúp album trở thành một món đồ sưu tầm dành cho những người yêu thích hình ảnh và âm nhạc của MIRA.

![Ảnh bìa album First Bloom](images/news/mira-first-bloom.jpg)

## Summer in My Pocket – Mang sắc màu mùa hè vào âm nhạc

Năm 2024, MIRA tiếp tục giới thiệu Summer in My Pocket, mini album đầu tay với ca khúc chủ đề Summer Diary.

Lấy cảm hứng từ concept mùa hè đầy màu sắc, rực rỡ và năng động, album mang đến một hình ảnh tươi sáng, phù hợp với phong cách âm nhạc mà MIRA theo đuổi.

Phiên bản vật lý bao gồm photobook, card, bookmark, giấy lyrics và CD. Đây cũng là một lựa chọn dành cho người hâm mộ muốn lưu giữ trọn vẹn hình ảnh của mini album đầu tay.

![Ảnh bìa album Summer in My Pocket](images/news/mira-summer-in-my-pocket.jpg)

## Những món phụ kiện nhỏ mang dấu ấn MIRA

Ngoài album, Owniverse còn giới thiệu hai sản phẩm phụ kiện dành cho người hâm mộ MIRA.

Sticker họa tiết – Mira: Bộ sticker sử dụng họa tiết do MIRA thiết kế, làm từ chất liệu vinyl chống nước. Người dùng có thể sử dụng để trang trí laptop, sổ tay hoặc bình nước, tạo dấu ấn cá nhân trong những vật dụng thường ngày.

Móc khóa Acrylic – Mira: Móc khóa được làm từ acrylic trong suốt, in hình MIRA ở cả hai mặt và đi kèm khoen kim loại chắc chắn. Thiết kế nhỏ gọn giúp sản phẩm dễ dàng được treo lên túi xách hoặc chùm chìa khóa.

![Ảnh sticker và móc khóa MIRA](images/news/mira-accessories.jpg)

## Lưu giữ những khoảnh khắc cùng MIRA

Từ First Bloom đến Summer in My Pocket, mỗi sản phẩm âm nhạc đều mang một màu sắc riêng trong hành trình của MIRA. Bên cạnh đó, những món phụ kiện nhỏ cũng giúp người hâm mộ đưa hình ảnh nghệ sĩ vào cuộc sống hằng ngày.

Khám phá các sản phẩm MIRA tại Owniverse và lựa chọn món merchandise phù hợp với phong cách của bạn.
$owniverse_content$
    ),
    (
        'san-pham-moi',
        'RHEA – Dấu ấn cá tính qua After Dark và Vanta Club',
        'rhea-dau-an-ca-tinh-after-dark-va-vanta-club',
        'Khám phá phong cách mạnh mẽ, sắc sảo của RHEA qua album After Dark và áo thun Vanta Club – hai sản phẩm merchandise mang dấu ấn riêng của nữ nghệ sĩ.',
        $owniverse_content$
Không đi theo hình ảnh ngọt ngào hay nhẹ nhàng, RHEA tạo nên dấu ấn riêng với phong cách mạnh mẽ, sắc sảo và cá tính độc lập. Theo đuổi Dark Pop, Hip-hop và Alternative R&B, nữ nghệ sĩ mang đến màu sắc nghệ thuật khác biệt, được thể hiện qua cả âm nhạc lẫn phong cách hình ảnh.

Tại Owniverse, hai sản phẩm tiêu biểu gắn với RHEA là album vật lý After Dark và áo thun Vanta Club.

![Ảnh concept nghệ thuật của RHEA](images/news/rhea-artist.jpg)

## After Dark – Lưu giữ dấu ấn âm nhạc

After Dark là album vật lý của RHEA được giới thiệu tại Owniverse.

Sản phẩm đi kèm các vật phẩm sưu tầm gồm photobook, poster và photocard ngẫu nhiên. Đây là lựa chọn dành cho những người hâm mộ muốn sở hữu phiên bản album hữu hình, đồng thời lưu giữ hình ảnh của nghệ sĩ thông qua những vật phẩm đi kèm.

Với tên gọi After Dark, album gợi liên tưởng đến sắc thái nghệ thuật có phần bí ẩn và cá tính, phù hợp với hình tượng mà RHEA theo đuổi.

![Ảnh album After Dark và các vật phẩm đi kèm](images/news/rhea-after-dark.jpg)

## Vanta Club – Phong cách merchandise cá tính

Bên cạnh album, áo thun Vanta Club là sản phẩm thời trang mang dấu ấn của RHEA.

Sản phẩm sử dụng chất liệu cotton mềm, có khả năng thấm hút tốt. Họa tiết được in bằng kỹ thuật cao, hướng đến độ bền màu sau nhiều lần giặt.

Không chỉ là một món đồ mặc thường ngày, Vanta Club còn là lựa chọn dành cho người hâm mộ yêu thích phong cách thời trang có cá tính và muốn thể hiện sự yêu thích dành cho RHEA thông qua trang phục.

![Ảnh áo thun Vanta Club](images/news/rhea-vanta-club.jpg)

## Merchandise – Một phần của phong cách cá nhân

Merchandise nghệ sĩ ngày nay không chỉ giới hạn trong các vật phẩm sưu tầm. Những sản phẩm như áo thun có thể trở thành một phần trong phong cách cá nhân, giúp người sử dụng thể hiện sở thích và cá tính riêng.

Với After Dark và Vanta Club, Owniverse giới thiệu hai lựa chọn mang những trải nghiệm khác nhau: một bên là album vật lý dành cho người yêu âm nhạc và sưu tầm, một bên là trang phục có thể sử dụng trong đời sống hằng ngày.

![Ảnh tổng hợp album After Dark và áo thun Vanta Club](images/news/rhea-merchandise-collection.jpg)

## Khám phá thế giới RHEA tại Owniverse

Nếu yêu thích phong cách Dark Pop, Hip-hop và Alternative R&B, bạn có thể khám phá các sản phẩm của RHEA tại Owniverse.

Từ album After Dark đến áo thun Vanta Club, mỗi sản phẩm là một cách khác nhau để người hâm mộ lưu giữ dấu ấn của nữ nghệ sĩ.
$owniverse_content$
    )
) AS seed(category_slug, title, slug, excerpt, content)
JOIN public.news_categories AS category ON category.slug = seed.category_slug
ON CONFLICT (slug) DO NOTHING;

COMMIT;
