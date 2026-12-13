using Dapper;
using Npgsql;

public sealed class AdminStatsRepository(string connectionString)
{
    private const string RecognizedOrdersCte = """
        WITH recognized_orders AS (
            SELECT o."orderid",
                   COALESCE(
                       (SELECT MIN(h."changedat")
                        FROM public.orderstatushistory h
                        WHERE h."orderid" = o."orderid"
                          AND h."status" IN ('Confirmed','Processing','Shipping','Delivered')),
                       o."createdat"
                   ) AS "recognizedat",
                   o."userid"
            FROM public.orders o
            WHERE o."orderstatus" IN ('Confirmed','Processing','Shipping','Delivered')
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.payments p
                  WHERE p."orderid" = o."orderid"
                    AND LOWER(COALESCE(p."paymentstatus", '')) IN ('failed','refunded','expired')
                    AND p."paymentid" = (
                        SELECT p2."paymentid"
                        FROM public.payments p2
                        WHERE p2."orderid" = o."orderid"
                        ORDER BY p2."createdat" DESC, p2."paymentid" DESC
                        LIMIT 1
                    )
              )
        )
        """;

    public async Task<object> GetDashboardAsync(int days, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var end = DateTime.UtcNow.AddHours(7).Date; // ngày hiện tại theo giờ VN
        var start = end.AddDays(-(days - 1));
        var previousStart = start.AddDays(-days);
        var previousEnd = start.AddDays(-1);

        var trend = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT TO_CHAR(d."day", 'YYYY-MM-DD') AS "Label",
                   COALESCE(SUM(COALESCE(oi."unitprice", 0) * COALESCE(oi."quantity", 0))
                            FILTER (WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d."day"), 0) AS "Value"
            FROM generate_series(@Start::date, @End::date, '1 day') d("day")
            LEFT JOIN recognized_orders r
              ON (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d."day"
            LEFT JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            GROUP BY d."day"
            ORDER BY d."day";
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var status = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT "orderstatus" AS "Label", COUNT(*)::bigint AS "Value"
            FROM public.orders
            WHERE (("createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                   BETWEEN @Start::date AND @End::date)
            GROUP BY "orderstatus"
            ORDER BY "orderstatus";
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var topProducts = await connection.QueryAsync<TopProductStats>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(p."name", oi."productname", 'Không xác định') AS "Label",
                   COALESCE(SUM(oi."quantity"), 0) AS "Quantity",
                   COALESCE(SUM(oi."unitprice" * oi."quantity"), 0) AS "Revenue"
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            LEFT JOIN public.productvariants pv ON pv."variantid" = oi."variantid"
            LEFT JOIN public.products p ON p."productid" = pv."productid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date
            GROUP BY COALESCE(p."name", oi."productname", 'Không xác định')
            ORDER BY "Quantity" DESC, "Label"
            LIMIT 5;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var artistRevenue = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(a."name", 'Không xác định') AS "Label",
                   COALESCE(SUM(oi."unitprice" * oi."quantity"), 0) AS "Value"
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            LEFT JOIN public.productvariants pv ON pv."variantid" = oi."variantid"
            LEFT JOIN public.products p ON p."productid" = pv."productid"
            LEFT JOIN public.artists a ON a."artistid" = p."artistid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date
            GROUP BY COALESCE(a."name", 'Không xác định')
            ORDER BY "Value" DESC;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var revenueTotal = await connection.ExecuteScalarAsync<decimal>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(SUM(oi."unitprice" * oi."quantity"), 0)
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var previousRevenue = await connection.ExecuteScalarAsync<decimal>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(SUM(oi."unitprice" * oi."quantity"), 0)
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date;
            """, new { Start = previousStart, End = previousEnd }, cancellationToken: cancellationToken));

        var ordersTotal = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COUNT(*) FROM recognized_orders
            WHERE (("recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                   BETWEEN @Start::date AND @End::date);
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));
        var previousOrders = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COUNT(*) FROM recognized_orders
            WHERE (("recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                   BETWEEN @Start::date AND @End::date);
            """, new { Start = previousStart, End = previousEnd }, cancellationToken: cancellationToken));
        var usersTotal = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            """
            SELECT COUNT(*) FROM public.users
            WHERE (("createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                   BETWEEN @Start::date AND @End::date);
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));
        var previousUsers = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            """
            SELECT COUNT(*) FROM public.users
            WHERE (("createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                   BETWEEN @Start::date AND @End::date);
            """, new { Start = previousStart, End = previousEnd }, cancellationToken: cancellationToken));
        var productsTotal = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(SUM(oi."quantity"), 0)
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));
        var previousProducts = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT COALESCE(SUM(oi."quantity"), 0)
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid" = r."orderid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                  BETWEEN @Start::date AND @End::date;
            """, new { Start = previousStart, End = previousEnd }, cancellationToken: cancellationToken));

        return new
        {
            revenue = new { value = revenueTotal, previous = previousRevenue,
                changePercent = PercentChange(revenueTotal, previousRevenue) },
            orders = new { value = ordersTotal, previous = previousOrders,
                changePercent = PercentChange(ordersTotal, previousOrders) },
            users = new { value = usersTotal, previous = previousUsers,
                changePercent = PercentChange(usersTotal, previousUsers) },
            products = new { value = productsTotal, previous = previousProducts,
                changePercent = 0m },
            trend = trend.ToList(),
            status = status.ToList(),
            topProducts = topProducts.ToList(),
            artistRevenue = artistRevenue.ToList()
        };
    }

    public async Task<object> GetOrdersAsync(int days, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var end = DateTime.UtcNow.AddHours(7).Date; // ngày hiện tại theo giờ VN
        var start = end.AddDays(-(days - 1));

        var trend = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            WITH daily AS (
              SELECT d."day",
                     COUNT(*) FILTER (WHERE o."orderstatus" IN ('Confirmed','Processing','Shipping','Delivered')) AS confirmed,
                     COUNT(*) FILTER (WHERE o."orderstatus" = 'Cancelled') AS cancelled
              FROM generate_series(@Start::date, @End::date, '1 day') d("day")
              LEFT JOIN public.orders o
                ON (o."createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d."day"
              GROUP BY d."day"
            )
            SELECT TO_CHAR("day", 'YYYY-MM-DD') AS "Label",
                   confirmed AS "Value",
                   cancelled AS "Value2"
            FROM daily ORDER BY "day";
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var payment = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            WITH latest AS (
              SELECT DISTINCT ON (p."orderid") p."orderid", LOWER(COALESCE(p."paymentstatus", 'Pending')) AS "paymentstatus"
              FROM public.payments p
              ORDER BY p."orderid", p."createdat" DESC, p."paymentid" DESC
            )
            SELECT CASE WHEN l."paymentstatus" IN ('paid','failed','refunded') THEN INITCAP(l."paymentstatus")
                        ELSE 'Pending' END AS "Label",
                   COUNT(*)::bigint AS "Value"
            FROM public.orders o
            LEFT JOIN latest l ON l."orderid" = o."orderid"
            WHERE (o."createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN @Start::date AND @End::date
            GROUP BY 1;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var paymentMethods = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT COALESCE(pm."name", 'Không xác định') AS "Label", COUNT(*)::bigint AS "Value"
            FROM public.orders o
            LEFT JOIN public.payments p ON p."paymentid" = (
              SELECT p2."paymentid" FROM public.payments p2
              WHERE p2."orderid" = o."orderid"
              ORDER BY p2."createdat" DESC, p2."paymentid" DESC LIMIT 1)
            LEFT JOIN public.paymentmethods pm ON pm."methodid" = p."methodid"
            WHERE (o."createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN @Start::date AND @End::date
            GROUP BY 1 ORDER BY "Value" DESC;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        var shippingMethods = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT COALESCE(sm."name", sm."code", 'Không xác định') AS "Label", COUNT(*)::bigint AS "Value"
            FROM public.orders o
            LEFT JOIN public.shippingmethods sm ON sm."shippingmethodid" = o."shippingmethodid"
            WHERE (o."createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN @Start::date AND @End::date
            GROUP BY 1 ORDER BY "Value" DESC;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));

        return new { trend = trend.ToList(), payment = payment.ToList(),
            paymentMethods = paymentMethods.ToList(), shippingMethods = shippingMethods.ToList() };
    }

    public async Task<object> GetProductsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var lowStock = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT p."name" AS "Label",
                   COALESCE(SUM(pv."stockquantity") FILTER (WHERE pv."isactive" = true), 0) AS "Value"
            FROM public.products p
            LEFT JOIN public.productvariants pv ON pv."productid" = p."productid"
            GROUP BY p."productid", p."name"
            ORDER BY "Value" ASC, p."name"
            LIMIT 10;
            """, cancellationToken: cancellationToken));
        var status = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            WITH stocks AS (
              SELECT p."productid", p."status",
                     COALESCE(SUM(pv."stockquantity") FILTER (WHERE pv."isactive" = true), 0) AS "stock"
              FROM public.products p
              LEFT JOIN public.productvariants pv ON pv."productid" = p."productid"
              GROUP BY p."productid", p."status"
            )
            SELECT CASE WHEN "stock" = 0 THEN 'Hết hàng' ELSE INITCAP("status") END AS "Label",
                   COUNT(*)::bigint AS "Value"
            FROM stocks
            GROUP BY CASE WHEN "stock" = 0 THEN 'Hết hàng' ELSE INITCAP("status") END;
            """, cancellationToken: cancellationToken));
        return new { lowStock = lowStock.ToList(), status = status.ToList() };
    }

    public async Task<object> GetCategoriesAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var counts = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            "SELECT c.\"name\" AS \"Label\", COUNT(p.\"productid\")::bigint AS \"Value\" FROM public.categories c LEFT JOIN public.products p ON p.\"categoryid\"=c.\"categoryid\" GROUP BY c.\"categoryid\", c.\"name\" ORDER BY \"Value\" DESC;",
            cancellationToken: cancellationToken));
        var revenue = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT c."name" AS "Label", COALESCE(SUM(oi."unitprice"*oi."quantity"),0) AS "Value"
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid"=r."orderid"
            JOIN public.productvariants pv ON pv."variantid"=oi."variantid"
            JOIN public.products p ON p."productid"=pv."productid"
            JOIN public.categories c ON c."categoryid"=p."categoryid"
            GROUP BY c."categoryid", c."name"
            ORDER BY "Value" DESC;
            """, cancellationToken: cancellationToken));
        return new { counts = counts.ToList(), revenue = revenue.ToList() };
    }

    public async Task<object> GetArtistsAsync(int days, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var end = DateTime.UtcNow.AddHours(7).Date; // ngày hiện tại theo giờ VN
        var start = end.AddDays(-(days - 1));
        var sales = await connection.QueryAsync<ArtistStats>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT a."name" AS "Label",
                   COALESCE(SUM(oi."unitprice"*oi."quantity"),0) AS "Revenue",
                   COALESCE(SUM(oi."quantity"),0) AS "Quantity"
            FROM recognized_orders r
            JOIN public.orderitems oi ON oi."orderid"=r."orderid"
            JOIN public.productvariants pv ON pv."variantid"=oi."variantid"
            JOIN public.products p ON p."productid"=pv."productid"
            JOIN public.artists a ON a."artistid"=p."artistid"
            WHERE (r."recognizedat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN @Start::date AND @End::date
            GROUP BY a."artistid", a."name" ORDER BY "Revenue" DESC;
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));
        var community = await connection.QueryAsync<CommunityStats>(new CommandDefinition(
            """
            SELECT a."name" AS "Label",
                   COUNT(DISTINCT cm."userid") AS "Members",
                   COUNT(DISTINCT p."postid") FILTER (WHERE p."status"='Visible') AS "Posts"
            FROM public.artists a
            LEFT JOIN public.communities c ON c."artistid"=a."artistid"
            LEFT JOIN public.communitymembers cm ON cm."communityid"=c."communityid"
            LEFT JOIN public.posts p ON p."communityid"=c."communityid"
            GROUP BY a."artistid", a."name" ORDER BY a."name";
            """, cancellationToken: cancellationToken));
        return new { sales = sales.ToList(), community = community.ToList() };
    }

    public async Task<object> GetUsersAsync(int days, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var end = DateTime.UtcNow.AddHours(7).Date; // ngày hiện tại theo giờ VN
        var start = end.AddDays(-(days - 1));
        var registrations = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT TO_CHAR(d."day",'YYYY-MM-DD') AS "Label",
                   COUNT(u."userid")::bigint AS "Value"
            FROM generate_series(@Start::date,@End::date,'1 day') d("day")
            LEFT JOIN public.users u ON (u."createdat" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=d."day"
            GROUP BY d."day" ORDER BY d."day";
            """, new { Start = start, End = end }, cancellationToken: cancellationToken));
        var roles = await connection.QueryAsync<StatsPoint>(
            "SELECT INITCAP(\"role\") AS \"Label\", COUNT(*)::bigint AS \"Value\" FROM public.users GROUP BY \"role\";");
        var statuses = await connection.QueryAsync<StatsPoint>(
            "SELECT INITCAP(\"status\") AS \"Label\", COUNT(*)::bigint AS \"Value\" FROM public.users GROUP BY \"status\";");
        var buying = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT CASE WHEN EXISTS (
                     SELECT 1 FROM recognized_orders r2 WHERE r2."userid"=u."userid"
                   ) THEN 'Đã mua' ELSE 'Chưa mua' END AS "Label",
                   COUNT(*)::bigint AS "Value"
            FROM public.users u
            WHERE LOWER(u."role")='customer'
            GROUP BY 1;
            """, cancellationToken: cancellationToken));
        return new { registrations = registrations.ToList(), roles = roles.ToList(),
            statuses = statuses.ToList(), buying = buying.ToList() };
    }

    public async Task<object> GetPromotionsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var usage = await connection.QueryAsync<PromotionStats>(new CommandDefinition(
            """
            SELECT c."code" AS "Label", c."usagelimit" AS "Limit",
                   COUNT(o."orderid")::bigint AS "Used"
            FROM public.coupons c
            LEFT JOIN public.orders o ON o."couponid"=c."couponid"
            GROUP BY c."couponid", c."code", c."usagelimit"
            ORDER BY "Used" DESC, c."code";
            """, cancellationToken: cancellationToken));
        var discounts = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            RecognizedOrdersCte + """
            SELECT c."code" AS "Label", COALESCE(SUM(o."discountamount"),0) AS "Value"
            FROM recognized_orders r
            JOIN public.orders o ON o."orderid"=r."orderid"
            JOIN public.coupons c ON c."couponid"=o."couponid"
            GROUP BY c."couponid", c."code" ORDER BY "Value" DESC;
            """, cancellationToken: cancellationToken));
        return new { usage = usage.ToList(), discounts = discounts.ToList() };
    }

    public async Task<object> GetNewsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var status = await connection.QueryAsync<StatsPoint>(
            "SELECT INITCAP(\"status\") AS \"Label\", COUNT(*)::bigint AS \"Value\" FROM public.news_articles GROUP BY \"status\";");
        var categories = await connection.QueryAsync<StatsPoint>(new CommandDefinition(
            """
            SELECT COALESCE(nc."name",'Không phân loại') AS "Label", COUNT(na."id")::bigint AS "Value"
            FROM public.news_categories nc
            LEFT JOIN public.news_articles na ON na."category_id"=nc."id"
            GROUP BY nc."id", nc."name" ORDER BY "Value" DESC;
            """, cancellationToken: cancellationToken));
        return new { status = status.ToList(), categories = categories.ToList() };
    }

    private static decimal PercentChange(decimal current, decimal previous) =>
        previous == 0 ? (current == 0 ? 0 : 100m) : Math.Round((current - previous) * 100m / previous, 1);
    private static decimal PercentChange(long current, long previous) =>
        previous == 0 ? (current == 0 ? 0 : 100m) : Math.Round((current - previous) * 100m / previous, 1);

    public sealed class StatsPoint
    {
        public string Label { get; set; } = "";
        public decimal Value { get; set; }
        public decimal Value2 { get; set; }
    }
    public sealed class TopProductStats
    {
        public string Label { get; set; } = "";
        public long Quantity { get; set; }
        public decimal Revenue { get; set; }
    }
    public sealed class ArtistStats
    {
        public string Label { get; set; } = "";
        public decimal Revenue { get; set; }
        public long Quantity { get; set; }
    }
    public sealed class CommunityStats
    {
        public string Label { get; set; } = "";
        public long Members { get; set; }
        public long Posts { get; set; }
    }
    public sealed class PromotionStats
    {
        public string Label { get; set; } = "";
        public int? Limit { get; set; }
        public long Used { get; set; }
    }
}
