using Dapper;
using Npgsql;

public sealed class AdminRepository(string connectionString)
{
    public async Task<string?> GetUserDeleteBlockReasonAsync(int userId, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT "reason"
            FROM (
                SELECT 0 AS "priority", N'Tài khoản đang liên kết với hồ sơ nghệ sĩ; hãy xóa hồ sơ nghệ sĩ trước khi xóa tài khoản.' AS "reason"
                WHERE EXISTS (SELECT 1 FROM public.artists WHERE "userid"=@UserId)
                UNION ALL
                SELECT 1 AS "priority", N'Tài khoản đã có đơn hàng; hãy khóa tài khoản thay vì xóa.' AS "reason"
                WHERE EXISTS (SELECT 1 FROM public.orders WHERE "userid"=@UserId)
                UNION ALL
                SELECT 2, N'Tài khoản được ghi nhận trong lịch sử xử lý đơn hàng; hãy khóa tài khoản thay vì xóa.'
                WHERE EXISTS (SELECT 1 FROM public.orderstatushistory WHERE "changedby"=@UserId)
                UNION ALL
                SELECT 3, N'Tài khoản có hoạt động cộng đồng hoặc thông báo liên quan; hãy khóa tài khoản thay vì xóa.'
                WHERE EXISTS (SELECT 1 FROM public.posts WHERE "authorid"=@UserId)
                   OR EXISTS (SELECT 1 FROM public.postlikes WHERE "userid"=@UserId)
                   OR EXISTS (SELECT 1 FROM public.postshares WHERE "userid"=@UserId)
                   OR EXISTS (SELECT 1 FROM public.comments WHERE "userid"=@UserId)
                   OR EXISTS (SELECT 1 FROM public.reports WHERE "reporterid"=@UserId OR "handledby"=@UserId)
                   OR EXISTS (SELECT 1 FROM public.notifications WHERE "userid"=@UserId OR "actorid"=@UserId)
            ) blockers
            ORDER BY "priority"
            LIMIT 1;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<string>(new CommandDefinition(
            sql, new { UserId = userId }, cancellationToken: cancellationToken));
    }

    public async Task<bool> HasLinkedArtistAsync(int userId, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT EXISTS (SELECT 1 FROM public.artists WHERE "userid"=@UserId);
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteScalarAsync<bool>(new CommandDefinition(
            sql, new { UserId = userId }, cancellationToken: cancellationToken));
    }

    public async Task<List<AdminOrderRow>> GetOrdersAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT o."orderid" AS Id,
                   o."ordercode" AS Code,
                   u."fullname" AS Customer,
                   o."createdat",
                   COALESCE((SELECT SUM(oi."quantity") FROM public.orderitems oi WHERE oi."orderid" = o."orderid"), 0) AS Quantity,
                   o."totalamount" AS Total,
                   LOWER(COALESCE(p."paymentstatus", 'Pending')) AS PaymentStatus,
                   LOWER(o."orderstatus") AS Status,
                   o."cancelrequestedat" AS CancelRequestedAt,
                   o."cancelreason" AS CancelReason
            FROM public.orders o
            INNER JOIN public.users u ON u."userid" = o."userid"
            LEFT JOIN LATERAL (
                SELECT "paymentstatus"
                FROM public.payments
                WHERE "orderid" = o."orderid"
                ORDER BY "createdat" DESC, "paymentid" DESC
                LIMIT 1
            ) p ON true
            ORDER BY o."createdat" DESC, o."orderid" DESC;
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var rows = await connection.QueryAsync<AdminOrderRow>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<AdminOrderRow?> GetOrderAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT o."orderid" AS Id,
                   o."ordercode" AS Code,
                   u."fullname" AS Customer,
                   o."createdat",
                   COALESCE((SELECT SUM(oi."quantity") FROM public.orderitems oi WHERE oi."orderid" = o."orderid"), 0) AS Quantity,
                   o."totalamount" AS Total,
                   LOWER(COALESCE(p."paymentstatus", 'Pending')) AS PaymentStatus,
                   LOWER(o."orderstatus") AS Status,
                   o."cancelrequestedat" AS CancelRequestedAt,
                   o."cancelreason" AS CancelReason
            FROM public.orders o
            INNER JOIN public.users u ON u."userid" = o."userid"
            LEFT JOIN LATERAL (
                SELECT "paymentstatus"
                FROM public.payments
                WHERE "orderid" = o."orderid"
                ORDER BY "createdat" DESC, "paymentid" DESC
                LIMIT 1
            ) p ON true
            WHERE o."orderid" = @Id;
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<AdminOrderRow>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken));
    }

    public async Task EnsureCancelRequestColumnsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await connection.ExecuteAsync(new CommandDefinition(
            """
            ALTER TABLE public.orders
                ADD COLUMN IF NOT EXISTS "cancelrequestedat" TIMESTAMPTZ,
                ADD COLUMN IF NOT EXISTS "cancelreason" VARCHAR(500);
            """, cancellationToken: cancellationToken));
    }

    public async Task<bool> HasShipmentAsync(int orderId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteScalarAsync<bool>(new CommandDefinition(
            "SELECT EXISTS (SELECT 1 FROM public.shipments WHERE \"orderid\" = @Id);",
            new { Id = orderId }, cancellationToken: cancellationToken));
    }

    public async Task<bool> RequestOrderCancelAsync(
        int orderId, int userId, string? reason, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteAsync(new CommandDefinition(
            """
            UPDATE public.orders
            SET "cancelrequestedat" = NOW() AT TIME ZONE 'UTC', "cancelreason" = @Reason
            WHERE "orderid" = @Id AND "userid" = @UserId AND "cancelrequestedat" IS NULL
            """,
            new { Id = orderId, UserId = userId, Reason = reason },
            cancellationToken: cancellationToken)) == 1;
    }

    public async Task<bool> SetOrderStatusAsync(
        int id, string status, int? changedBy,
        string note = "Cập nhật từ trang quản trị",
        CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        try
        {
            var current = await connection.QuerySingleOrDefaultAsync<string>(
                new CommandDefinition(
                    "SELECT \"orderstatus\" FROM public.orders WHERE \"orderid\"=@Id FOR UPDATE;",
                    new { Id = id }, transaction, cancellationToken: cancellationToken));
            if (current is null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return false;
            }

            var isGhnOrder =
                await connection.ExecuteScalarAsync<bool>(
                    new CommandDefinition(
                        """
                        SELECT EXISTS (
                            SELECT 1
                            FROM public.orders o
                            JOIN public.shippingmethods sm
                              ON sm.shippingmethodid =
                                 o.shippingmethodid
                            WHERE o.orderid = @Id
                              AND sm.code = 'GHN'
                        );
                        """,
                        new { Id = id },
                        transaction,
                        cancellationToken: cancellationToken));

            if (isGhnOrder && current != status)
            {
                var hasShipment =
                    await connection.ExecuteScalarAsync<bool>(
                        new CommandDefinition(
                            """
                            SELECT EXISTS (
                                SELECT 1
                                FROM public.shipments
                                WHERE orderid = @Id
                            );
                            """,
                            new { Id = id },
                            transaction,
                            cancellationToken:
                                cancellationToken));

                var allowed = !hasShipment &&
                    (
                        (current == "Pending"
                            && (status == "Confirmed" || status == "Cancelled"))
                        ||
                        (current == "Confirmed"
                            && (status == "Processing" || status == "Cancelled"))
                    );

                if (!allowed)
                {
                    throw new ShippingStatusConflictException(
                        "Không thể thay đổi trạng thái này "
                        + "đối với đơn hàng GHN. "
                        + "Hãy kiểm tra vận đơn."
                    );
                }
            }

            if (!string.Equals(status, "Cancelled", StringComparison.OrdinalIgnoreCase))
            {
                await connection.ExecuteAsync(new CommandDefinition(
                        """
                        UPDATE public.orders
                        SET "cancelrequestedat" = NULL, "cancelreason" = NULL
                        WHERE "orderid" = @Id AND "cancelrequestedat" IS NOT NULL
                        """,
                        new { Id = id }, transaction, cancellationToken: cancellationToken));
            }

            if (!string.Equals(current, status, StringComparison.OrdinalIgnoreCase))
            {
await connection.ExecuteAsync(new CommandDefinition(
                    "UPDATE public.orders SET \"orderstatus\"=@Status, \"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"orderid\"=@Id",
                    new { Id = id, Status = status }, transaction, cancellationToken: cancellationToken));
            await connection.ExecuteAsync(new CommandDefinition(
                    """
                    INSERT INTO public.orderstatushistory ("orderid", "status", "changedby", "note")
                    VALUES (@Id, @Status, @ChangedBy, @Note)
                    """,
                    new
                    {
                        Id = id, Status = status, ChangedBy = changedBy,
                        Note = note.Length > 255 ? note[..255] : note,
                    }, transaction,
                    cancellationToken: cancellationToken));

            if (string.Equals(status, "Cancelled", StringComparison.OrdinalIgnoreCase))
            {
                await connection.ExecuteAsync(new CommandDefinition(
                        """
                        UPDATE public.productvariants pv
                        SET "stockquantity" = pv."stockquantity" + oi."quantity"
                        FROM public.orderitems oi
                        WHERE oi."variantid" = pv."variantid" AND oi."orderid" = @Id
                        """,
                        new { Id = id }, transaction, cancellationToken: cancellationToken));
            }
            }

            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public async Task<List<AdminPromotionRow>> GetPromotionsAsync(
        string? q, string? status, CancellationToken cancellationToken = default)
    {
        const string sql = """
            WITH CouponRows AS (
                SELECT c."couponid" AS Id,
                       c."code" AS Code,
                       COALESCE(c."description", '') AS Name,
                       LOWER(c."discounttype") AS Type,
                       c."discountvalue" AS Value,
                       c."minorderamount" AS MinimumOrder,
                       c."usagelimit" AS UsageLimit,
                       TO_CHAR(c."startsat", 'YYYY-MM-DD') AS StartDate,
                       TO_CHAR(c."expiresat", 'YYYY-MM-DD') AS EndDate,
                       COALESCE(used."used", 0) AS Used,
                       CASE WHEN c."isactive" = false THEN 'draft'
                            WHEN c."startsat" > NOW() THEN 'upcoming'
                            WHEN c."expiresat" IS NOT NULL AND c."expiresat" <= NOW() THEN 'expired'
                            WHEN c."usagelimit" IS NOT NULL
                             AND COALESCE(used."used", 0) >= c."usagelimit" THEN 'expired'
                            ELSE 'running' END AS Status,
                       CASE WHEN c."isactive" = true THEN 'publish' ELSE 'draft' END AS Release
                FROM public.coupons c
                LEFT JOIN (
                    SELECT o."couponid", COUNT(1) AS "used"
                    FROM public.orders o
                    WHERE o."couponid" IS NOT NULL
                    GROUP BY o."couponid"
                ) used ON used."couponid" = c."couponid"
            )
            SELECT *
            FROM CouponRows
            WHERE (@Query IS NULL OR @Query = '' OR Code ILIKE '%' || @Query || '%'
                   OR Name ILIKE '%' || @Query || '%')
              AND (@Status IS NULL OR Status = @Status)
            ORDER BY Id DESC;
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var rows = await connection.QueryAsync<AdminPromotionRow>(new CommandDefinition(
            sql,
            new { Query = string.IsNullOrWhiteSpace(q) ? null : q.Trim(), Status = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToLowerInvariant() },
            cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<int> CreatePromotionAsync(AdminPromotionWrite promotion, CancellationToken cancellationToken = default)
    {
        const string sql = """
            INSERT INTO public.coupons
                ("code", "description", "discounttype", "discountvalue", "minorderamount", "usagelimit",
                 "peruserlimit", "startsat", "expiresat", "isactive")
            VALUES
                (@Code, @Name, @DiscountType, @Value, @MinimumOrder, @UsageLimit,
                 1, @StartsAt, @ExpiresAt, @IsActive)
            RETURNING "couponid";
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteScalarAsync<int>(new CommandDefinition(
            sql, promotion, cancellationToken: cancellationToken));
    }

    public async Task<bool> UpdatePromotionAsync(int id, AdminPromotionWrite promotion, CancellationToken cancellationToken = default)
    {
        const string sql = """
            UPDATE public.coupons
            SET "description"=@Name, "discounttype"=@DiscountType, "discountvalue"=@Value,
                "minorderamount"=@MinimumOrder, "usagelimit"=@UsageLimit,
                "startsat"=@StartsAt, "expiresat"=@ExpiresAt, "isactive"=@IsActive
            WHERE "couponid"=@Id;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteAsync(new CommandDefinition(
            sql, new
            {
                Id = id, promotion.Name, promotion.DiscountType, promotion.Value,
                promotion.MinimumOrder, promotion.UsageLimit, promotion.StartsAt,
                promotion.ExpiresAt, promotion.IsActive,
            }, cancellationToken: cancellationToken)) == 1;
    }

    public async Task<bool> DeletePromotionAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM public.coupons WHERE \"couponid\"=@Id;";
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteAsync(new CommandDefinition(
            sql, new { Id = id }, cancellationToken: cancellationToken)) == 1;
    }
}

public sealed class AdminOrderRow
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Customer { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public int Quantity { get; set; }
    public decimal Total { get; set; }
    public string PaymentStatus { get; set; } = "pending";
    public string Status { get; set; } = "pending";
    public DateTime? CancelRequestedAt { get; set; }
    public string? CancelReason { get; set; }
}

public sealed class AdminPromotionRow
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Type { get; set; } = "";
    public decimal Value { get; set; }
    public decimal MinimumOrder { get; set; }
    public int? UsageLimit { get; set; }
    public string StartDate { get; set; } = "";
    public string? EndDate { get; set; }
    public int Used { get; set; }
    public string Status { get; set; } = "";
    public string Release { get; set; } = "";
}

public sealed class AdminPromotionWrite
{
    public string Code { get; init; } = "";
    public string Name { get; init; } = "";
    public string DiscountType { get; init; } = "";
    public decimal Value { get; init; }
    public decimal MinimumOrder { get; init; }
    public int? UsageLimit { get; init; }
    public DateTime StartsAt { get; init; }
    public DateTime? ExpiresAt { get; init; }
    public bool IsActive { get; init; }
}
public sealed class ShippingStatusConflictException(
    string message) : Exception(message)
{
}