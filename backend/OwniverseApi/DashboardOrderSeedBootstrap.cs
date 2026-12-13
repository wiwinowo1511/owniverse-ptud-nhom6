using Dapper;
using Microsoft.Extensions.Logging;
using Npgsql;

public static class DashboardOrderSeedBootstrap
{
    private const string SeedNote = "DASHBOARD-SEED";
    private static readonly string[] AllStatuses =
        ["Pending", "Confirmed", "Processing", "Shipping", "Delivered", "Cancelled"];

    public static async Task EnsureAsync(
        string connectionString,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        var rng = new Random(20261212);
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        var users = (await connection.QueryAsync<SeedUser>(
            new CommandDefinition(
                """
                SELECT u."userid" AS UserId, u."fullname" AS FullName, u."phone" AS Phone, u."address" AS Address
                FROM public.users u
                WHERE LOWER(u."role") = 'customer'
                  AND LOWER(u."status") = 'active'
                  AND EXISTS (SELECT 1 FROM public.communitymembers cm WHERE cm."userid" = u."userid")
                ORDER BY u."userid";
                """, cancellationToken: cancellationToken))).ToList();

        var usedFallback = false;
        if (users.Count == 0)
        {
            usedFallback = true;
            users = (await connection.QueryAsync<SeedUser>(
                new CommandDefinition(
                    """
                    SELECT u."userid" AS UserId, u."fullname" AS FullName, u."phone" AS Phone, u."address" AS Address
                    FROM public.users u
                    WHERE LOWER(u."role") = 'customer'
                      AND LOWER(u."status") = 'active'
                    ORDER BY u."userid";
                    """, cancellationToken: cancellationToken))).ToList();
        }

        if (users.Count == 0)
        {
            logger.LogWarning("DashboardOrderSeed: khong tim thay tai khoan Customer nao, bo qua seed.");
            return;
        }

        var shippingMethodId = await connection.QuerySingleOrDefaultAsync<int?>(
            new CommandDefinition(
                """
                SELECT COALESCE(
                    (SELECT "shippingmethodid"
                     FROM public.shippingmethods
                     WHERE "code" = 'STANDARD' AND "isactive" = TRUE
                     LIMIT 1),
                    (SELECT "shippingmethodid"
                     FROM public.shippingmethods
                     WHERE "isactive" = TRUE
                     ORDER BY "shippingmethodid"
                     LIMIT 1)
                );
                """, cancellationToken: cancellationToken));

        var paymentMethods = new List<int>();
        try
        {
            paymentMethods = (await connection.QueryAsync<int>(
                new CommandDefinition(
                    "SELECT \"methodid\" FROM public.paymentmethods ORDER BY \"methodid\" LIMIT 10;",
                    cancellationToken: cancellationToken))).ToList();
        }
        catch (Exception ex) when (ex is NpgsqlException or InvalidOperationException)
        {
            logger.LogWarning("DashboardOrderSeed: khong doc duoc paymentmethods ({Message}), se khong tao payment mau.", ex.Message);
        }

        var statusCounts = AllStatuses.ToDictionary(s => s, _ => 0);
        var couponOrderCount = 0;
        var paymentCount = 0;
        var inserted = 0;
        var deletedPrevious = 0;

        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        try
        {
            var previousIds = (await connection.QueryAsync<int>(
                new CommandDefinition(
                    "SELECT \"orderid\" FROM public.orders WHERE \"note\" = @Note;",
                    new { Note = SeedNote }, transaction, cancellationToken: cancellationToken))).ToList();

            if (previousIds.Count > 0)
            {
                var ids = previousIds.ToArray();
                await connection.ExecuteAsync(
                    new CommandDefinition(
                        """
                        UPDATE public.productvariants pv
                        SET "stockquantity" = pv."stockquantity" + oi."quantity"
                        FROM public.orderitems oi
                        WHERE oi."variantid" = pv."variantid" AND oi."orderid" = ANY(@Ids);
                        """, new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition("DELETE FROM public.payments WHERE \"orderid\" = ANY(@Ids);",
                        new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition("DELETE FROM public.shipments WHERE \"orderid\" = ANY(@Ids);",
                        new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition("DELETE FROM public.orderstatushistory WHERE \"orderid\" = ANY(@Ids);",
                        new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition("DELETE FROM public.orderitems WHERE \"orderid\" = ANY(@Ids);",
                        new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition("DELETE FROM public.orders WHERE \"orderid\" = ANY(@Ids);",
                        new { Ids = ids }, transaction, cancellationToken: cancellationToken));
                deletedPrevious = previousIds.Count;
            }

            var variants = (await connection.QueryAsync<SeedVariant>(
                new CommandDefinition(
                    """
                    SELECT pv."variantid" AS VariantId, p."name" AS ProductName, pv."sku" AS Sku,
                           pv."size" AS Size, pv."color" AS Color,
                           (p."baseprice" + pv."pricedelta") AS UnitPrice, pv."stockquantity" AS Stock
                    FROM public.productvariants pv
                    JOIN public.products p ON p."productid" = pv."productid"
                    WHERE pv."isactive" = TRUE AND LOWER(p."status") = 'active' AND pv."stockquantity" > 0
                    ORDER BY pv."variantid";
                    """, transaction, cancellationToken: cancellationToken))).ToList();

            if (variants.Count == 0)
            {
                await transaction.RollbackAsync(cancellationToken);
                logger.LogWarning("DashboardOrderSeed: khong co bien the san pham nao con hang, bo qua seed.");
                return;
            }

            var coupons = (await connection.QueryAsync<SeedCoupon>(
                new CommandDefinition(
                    """
                    SELECT "couponid" AS CouponId, "code" AS Code, "discounttype" AS DiscountType,
                           "discountvalue" AS DiscountValue, "maxdiscountamount" AS MaxDiscountAmount,
                           "minorderamount" AS MinOrderAmount, "usagelimit" AS UsageLimit,
                           "peruserlimit" AS PerUserLimit, "startsat" AS StartsAt,
                           "expiresat" AS ExpiresAt, "isactive" AS IsActive
                    FROM public.coupons
                    WHERE "isactive" = TRUE
                    ORDER BY "couponid";
                    """, transaction, cancellationToken: cancellationToken))).ToList();

            var couponUsedTotal = (await connection.QueryAsync<CouponCount>(
                new CommandDefinition(
                    """
                    SELECT "couponid" AS CouponId, COUNT(*) AS Count
                    FROM public.orders WHERE "couponid" IS NOT NULL
                    GROUP BY "couponid";
                    """, transaction, cancellationToken: cancellationToken)))
                .ToDictionary(c => c.CouponId, c => (long)c.Count);

            var couponUsedByUser = (await connection.QueryAsync<CouponUserCount>(
                new CommandDefinition(
                    """
                    SELECT "couponid" AS CouponId, "userid" AS UserId, COUNT(*) AS Count
                    FROM public.orders WHERE "couponid" IS NOT NULL
                    GROUP BY "couponid", "userid";
                    """, transaction, cancellationToken: cancellationToken)))
                .ToDictionary(c => (c.CouponId, c.UserId), c => (long)c.Count);

            var remainingStock = variants.ToDictionary(v => v.VariantId, v => v.Stock);
            var ordersPerUser = users.Select(_ => rng.Next(3, 6)).ToList();
            var totalOrders = ordersPerUser.Sum();

            var statuses = new List<string>(totalOrders);
            for (var i = 0; i < totalOrders; i++)
            {
                var roll = rng.Next(100);
                statuses.Add(roll switch
                {
                    < 34 => "Delivered",
                    < 48 => "Shipping",
                    < 62 => "Processing",
                    < 76 => "Confirmed",
                    < 88 => "Pending",
                    _ => "Cancelled",
                });
            }

            foreach (var status in AllStatuses)
            {
                var minimum = Math.Min(2, totalOrders);
                while (statuses.Count(s => s == status) < minimum)
                {
                    var donor = AllStatuses
                        .Where(s => s != status)
                        .OrderByDescending(s => statuses.Count(x => x == s))
                        .First();
                    var index = statuses.IndexOf(donor);
                    if (index < 0) break;
                    statuses[index] = status;
                }
            }

            for (var i = statuses.Count - 1; i > 0; i--)
            {
                var j = rng.Next(i + 1);
                (statuses[i], statuses[j]) = (statuses[j], statuses[i]);
            }

            var now = DateTime.UtcNow;
            var cursor = 0;

            foreach (var user in users)
            {
                var receiverName = string.IsNullOrWhiteSpace(user.FullName) ? "Khách hàng" : user.FullName.Trim();
                var receiverPhone = string.IsNullOrWhiteSpace(user.Phone) ? "0912345678" : user.Phone.Trim();
                var address = string.IsNullOrWhiteSpace(user.Address) ? "Việt Nam" : user.Address.Trim();

                for (var n = 0; n < ordersPerUser[users.IndexOf(user)]; n++)
                {
                    var status = statuses[cursor++];

                    var daysAgo = status switch
                    {
                        "Delivered" => rng.Next(6, 90),
                        "Shipping" => rng.Next(3, 61),
                        "Processing" => rng.Next(2, 46),
                        "Confirmed" => rng.Next(1, 31),
                        "Pending" => rng.Next(0, 21),
                        _ => rng.Next(0, 61),
                    };
                    var createdAt = now.Date.AddDays(-daysAgo).AddHours(rng.Next(0, 24)).AddMinutes(rng.Next(0, 60));
                    if (createdAt > now) createdAt = createdAt.AddDays(-1);

                    var itemCount = rng.Next(1, 4);
                    var picked = new List<(SeedVariant Variant, int Quantity)>();
                    var usedVariants = new HashSet<int>();
                    for (var k = 0; k < itemCount; k++)
                    {
                        var candidate = variants[rng.Next(variants.Count)];
                        if (!usedVariants.Add(candidate.VariantId)) continue;
                        var available = remainingStock[candidate.VariantId];
                        if (available <= 0) continue;
                        var quantity = Math.Min(available, rng.NextDouble() < 0.3 ? 2 : 1);
                        picked.Add((candidate, quantity));
                        remainingStock[candidate.VariantId] -= quantity;
                    }
                    if (picked.Count == 0) continue;

                    var subtotal = picked.Sum(p => p.Variant.UnitPrice * p.Quantity);
                    int? couponId = null;
                    var discount = 0m;
                    if (rng.NextDouble() < 0.35 && coupons.Count > 0)
                    {
                        var eligible = coupons.Where(c =>
                            c.StartsAt <= createdAt &&
                            (c.ExpiresAt is null || c.ExpiresAt.Value > createdAt) &&
                            subtotal >= c.MinOrderAmount &&
                            (c.UsageLimit is null || couponUsedTotal.GetValueOrDefault(c.CouponId) < c.UsageLimit.Value) &&
                            couponUsedByUser.GetValueOrDefault((c.CouponId, user.UserId)) < c.PerUserLimit)
                            .ToList();
                        if (eligible.Count > 0)
                        {
                            var coupon = eligible[rng.Next(eligible.Count)];
                            discount = string.Equals(coupon.DiscountType, "Percent", StringComparison.OrdinalIgnoreCase)
                                ? subtotal * coupon.DiscountValue / 100m
                                : coupon.DiscountValue;
                            if (coupon.MaxDiscountAmount is not null)
                                discount = Math.Min(discount, coupon.MaxDiscountAmount.Value);
                            discount = Math.Min(subtotal, decimal.Round(discount, 2, MidpointRounding.AwayFromZero));
                            if (discount > 0)
                            {
                                couponId = coupon.CouponId;
                                couponOrderCount++;
                                couponUsedTotal[coupon.CouponId] = couponUsedTotal.GetValueOrDefault(coupon.CouponId) + 1;
                                var key = (coupon.CouponId, user.UserId);
                                couponUsedByUser[key] = couponUsedByUser.GetValueOrDefault(key) + 1;
                            }
                        }
                    }

                    var totalAmount = Math.Max(0, subtotal - discount);
                    var orderCode = $"OV{createdAt:yyMMdd}{Guid.NewGuid():N}"[..20].ToUpperInvariant();

                    var orderId = await connection.QuerySingleAsync<int>(
                        new CommandDefinition(
                            """
                            INSERT INTO public.orders
                                ("ordercode", "userid", "shippingmethodid", "couponid", "receivername",
                                 "receiverphone", "shippingaddress", "note", "discountamount",
                                 "shippingfee", "totalamount", "orderstatus", "createdat")
                            VALUES
                                (@Code, @UserId, @ShippingMethodId, @CouponId, @ReceiverName,
                                 @ReceiverPhone, @ShippingAddress, @Note, @DiscountAmount,
                                 0, @TotalAmount, @Status, @CreatedAt)
                            RETURNING "orderid";
                            """,
                            new
                            {
                                Code = orderCode,
                                UserId = user.UserId,
                                ShippingMethodId = shippingMethodId,
                                CouponId = couponId,
                                ReceiverName = receiverName,
                                ReceiverPhone = receiverPhone,
                                ShippingAddress = address,
                                Note = SeedNote,
                                DiscountAmount = discount,
                                TotalAmount = totalAmount,
                                Status = status,
                                CreatedAt = createdAt,
                            },
                            transaction, cancellationToken: cancellationToken));

                    foreach (var (variant, quantity) in picked)
                    {
                        var updated = await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                UPDATE public.productvariants
                                SET "stockquantity" = "stockquantity" - @Quantity
                                WHERE "variantid" = @VariantId AND "stockquantity" >= @Quantity;
                                """, new { VariantId = variant.VariantId, Quantity = quantity },
                                transaction, cancellationToken: cancellationToken));
                        if (updated != 1)
                            throw new InvalidOperationException($"Het hang bien the {variant.VariantId} khi seed don mau.");

                        await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                INSERT INTO public.orderitems
                                    ("orderid", "variantid", "productname", "sku", "size", "color", "unitprice", "quantity")
                                VALUES (@OrderId, @VariantId, @ProductName, @Sku, @Size, @Color, @UnitPrice, @Quantity);
                                """,
                                new
                                {
                                    OrderId = orderId,
                                    variant.VariantId,
                                    variant.ProductName,
                                    variant.Sku,
                                    variant.Size,
                                    variant.Color,
                                    variant.UnitPrice,
                                    Quantity = quantity,
                                },
                                transaction, cancellationToken: cancellationToken));
                    }

                    var path = BuildStatusPath(status, rng);
                    var changedAt = createdAt;
                    for (var i = 0; i < path.Count; i++)
                    {
                        if (i > 0)
                        {
                            changedAt = Advance(changedAt, path[i], rng);
                            if (changedAt > now) changedAt = now.AddMinutes(-1);
                            if (changedAt <= createdAt) changedAt = createdAt.AddMinutes(i);
                        }
                        await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                INSERT INTO public.orderstatushistory ("orderid", "status", "changedby", "note", "changedat")
                                VALUES (@OrderId, @Status, NULL, @Note, @ChangedAt);
                                """,
                                new { OrderId = orderId, Status = path[i], Note = SeedNote, ChangedAt = changedAt },
                                transaction, cancellationToken: cancellationToken));
                    }

                    if (paymentMethods.Count > 0 && ShouldSeedPayment(status, rng))
                    {
                        var paymentStatus = PaymentStatusFor(status, rng);
                        await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                INSERT INTO public.payments
                                    ("orderid", "methodid", "amount", "paymentstatus", "paymentcode", "expiresat", "createdat", "paidat")
                                VALUES (@OrderId, @MethodId, @Amount, @PaymentStatus, @PaymentCode, @ExpiresAt, @CreatedAt, @PaidAt);
                                """,
                                new
                                {
                                    OrderId = orderId,
                                    MethodId = paymentMethods[rng.Next(paymentMethods.Count)],
                                    Amount = totalAmount,
                                    PaymentStatus = paymentStatus,
                                    PaymentCode = $"SEEDPAY{orderId}{rng.Next(1000, 9999)}",
                                    ExpiresAt = createdAt.AddDays(3),
                                    CreatedAt = createdAt,
                                    PaidAt = paymentStatus == "Paid" ? changedAt : (DateTime?)null,
                                },
                                transaction, cancellationToken: cancellationToken));
                        paymentCount++;
                    }

                    statusCounts[status]++;
                    inserted++;
                }
            }

            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }

        logger.LogWarning(
            "DashboardOrderSeed: xong. fallbackUsers={Fallback}, taiKhoan={Users}, xoaDonSeedCu={Deleted}, donDaTao={Inserted}, donCoMa={CouponOrders}, paymentDaTao={Payments}, theoTrangThai={Statuses}",
            usedFallback, users.Count, deletedPrevious, inserted, couponOrderCount, paymentCount,
            string.Join(", ", statusCounts.Select(kv => $"{kv.Key}={kv.Value}")));
    }

    private static List<string> BuildStatusPath(string status, Random rng) => status switch
    {
        "Pending" => ["Pending"],
        "Confirmed" => ["Pending", "Confirmed"],
        "Processing" => ["Pending", "Confirmed", "Processing"],
        "Shipping" => ["Pending", "Confirmed", "Processing", "Shipping"],
        "Delivered" => ["Pending", "Confirmed", "Processing", "Shipping", "Delivered"],
        "Cancelled" => rng.NextDouble() < 0.5
            ? ["Pending", "Cancelled"]
            : ["Pending", "Confirmed", "Cancelled"],
        _ => ["Pending"],
    };

    private static DateTime Advance(DateTime from, string nextStatus, Random rng) => nextStatus switch
    {
        "Confirmed" => from.AddHours(rng.Next(2, 21)),
        "Processing" => from.AddDays(rng.Next(1, 3)).AddHours(rng.Next(0, 12)),
        "Shipping" => from.AddDays(rng.Next(1, 3)).AddHours(rng.Next(0, 12)),
        "Delivered" => from.AddDays(rng.Next(2, 6)).AddHours(rng.Next(0, 12)),
        "Cancelled" => from.AddHours(rng.Next(1, 49)),
        _ => from.AddHours(1),
    };

    private static bool ShouldSeedPayment(string status, Random rng) => status switch
    {
        "Delivered" => true,
        "Shipping" or "Processing" or "Confirmed" => rng.NextDouble() < 0.9,
        "Pending" => rng.NextDouble() < 0.7,
        "Cancelled" => rng.NextDouble() < 0.5,
        _ => false,
    };

    private static string PaymentStatusFor(string status, Random rng) => status switch
    {
        "Delivered" => "Paid",
        "Shipping" or "Processing" or "Confirmed" => rng.NextDouble() < 0.75 ? "Paid" : "Pending",
        _ => "Pending",
    };

    private sealed class SeedUser
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = "";
        public string? Phone { get; set; }
        public string? Address { get; set; }
    }

    private sealed class SeedVariant
    {
        public int VariantId { get; set; }
        public string ProductName { get; set; } = "";
        public string? Sku { get; set; }
        public string? Size { get; set; }
        public string? Color { get; set; }
        public decimal UnitPrice { get; set; }
        public int Stock { get; set; }
    }

    private sealed class SeedCoupon
    {
        public int CouponId { get; set; }
        public string DiscountType { get; set; } = "";
        public decimal DiscountValue { get; set; }
        public decimal? MaxDiscountAmount { get; set; }
        public decimal MinOrderAmount { get; set; }
        public int? UsageLimit { get; set; }
        public int PerUserLimit { get; set; }
        public DateTime StartsAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
    }

    private sealed class CouponCount
    {
        public int CouponId { get; set; }
        public long Count { get; set; }
    }

    private sealed class CouponUserCount
    {
        public int CouponId { get; set; }
        public int UserId { get; set; }
        public long Count { get; set; }
    }
}
