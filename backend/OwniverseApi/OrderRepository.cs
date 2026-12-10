using Dapper;
using Npgsql;

public sealed class OrderRepository(string connectionString)
{

    public async Task<object?> GetCustomerPaymentAsync(
        int orderId,
        int userId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                pm."name" AS "MethodName",
                pm."code" AS "MethodCode",
                p."paymentstatus" AS "PaymentStatus",
                p."amount" AS "Amount",
                p."paidat" AS "PaidAt"
            FROM public.payments p
            INNER JOIN public.orders o
                ON o."orderid" = p."orderid"
            INNER JOIN public.paymentmethods pm
                ON pm."methodid" = p."methodid"
            WHERE p."orderid" = @OrderId
                AND o."userid" = @UserId
            ORDER BY p."createdat" DESC,
                     p."paymentid" DESC
            LIMIT 1;
            """;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(cancellationToken);

        var payment =
            await connection.QueryFirstOrDefaultAsync<CustomerPaymentRow>(
                new CommandDefinition(
                    sql,
                    new
                    {
                        OrderId = orderId,
                        UserId = userId
                    },
                    cancellationToken: cancellationToken));

        if (payment is null)
            return null;

        return new
        {
            methodName = payment.MethodName,
            methodCode = payment.MethodCode,
            paymentStatus = payment.PaymentStatus,
            amount = payment.Amount,
            paidAt = payment.PaidAt
        };
    }

    private sealed class CustomerPaymentRow
    {
        public string MethodName { get; set; } = "";
        public string MethodCode { get; set; } = "";
        public string PaymentStatus { get; set; } = "";
        public decimal Amount { get; set; }
        public DateTime? PaidAt { get; set; }
    }
    public async Task<CouponValidationResult> ValidateCouponAsync(
        int userId,
        string? couponCode,
        IReadOnlyCollection<CouponValidationItem>? items,
        CancellationToken cancellationToken = default)
    {
        var inputError = ValidateSelection(couponCode, items);
        if (inputError is not null)
            return CouponValidationResult.Invalid(inputError, StatusCodes.Status400BadRequest);

        var selections = items!;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        var lines = await LoadSelectedLinesAsync(
            connection, null, selections, cancellationToken);
        var lineError = ValidateLines(lines, selections);
        if (lineError is not null)
            return CouponValidationResult.Invalid(lineError, StatusCodes.Status400BadRequest);

        var subtotal = lines.Sum(line => line.UnitPrice * line.Quantity);
        var coupon = await LoadCouponAsync(connection, null, couponCode!, false, cancellationToken);
        if (coupon is null)
            return CouponValidationResult.Invalid("Không tìm thấy mã giảm giá.", StatusCodes.Status404NotFound);

        var eligibility = await CheckCouponAsync(
            connection, null, coupon, userId, subtotal, cancellationToken);
        if (!eligibility.IsValid)
            return CouponValidationResult.Invalid(eligibility.Message, eligibility.StatusCode);

        return new CouponValidationResult(
            true,
            "Áp dụng mã giảm giá thành công.",
            coupon.Code,
            coupon.CouponId,
            subtotal,
            eligibility.DiscountAmount,
            Math.Max(0, subtotal - eligibility.DiscountAmount),
            lines.Select(ToQuoteLine).ToList());
    }

    public async Task<OrderCreationResult> CreateOrderFromCartAsync(
        int userId,
        string receiverName,
        string receiverPhone,
        string shippingAddress,
        string note,
        string? couponCode,
        CancellationToken cancellationToken = default,
        IReadOnlyCollection<CouponValidationItem>? items = null)
    {
        if (!string.IsNullOrWhiteSpace(couponCode) && couponCode.Trim().Length > 30)
            return OrderCreationResult.Invalid("Mã giảm giá không hợp lệ.", StatusCodes.Status400BadRequest);
        if (items is not null &&
            (items.Count == 0 ||
             items.Any(item => item is null || item.VariantId is null or <= 0 ||
                               item.Quantity is null or < 1 or > 99) ||
             items.Select(item => item.VariantId).Distinct().Count() != items.Count))
            return OrderCreationResult.Invalid("Danh sách sản phẩm hoặc số lượng không hợp lệ.", StatusCodes.Status400BadRequest);

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            int? cartId = null;
            List<CheckoutLine> lines;
            string? lineError;
            if (items is not null)
            {
                lines = await LoadSelectedLinesAsync(connection, transaction, items, cancellationToken);
                lineError = ValidateLines(lines, items);
            }
            else
            {
                cartId = await connection.QuerySingleOrDefaultAsync<int?>(
                    new CommandDefinition(
                        """
                        SELECT "cartid"
                        FROM public.carts
                        WHERE "userid" = @UserId
                        FOR UPDATE;
                        """,
                        new { UserId = userId },
                        transaction,
                        cancellationToken: cancellationToken));
                if (cartId is null)
                    return await RejectAsync("Giỏ hàng đang trống.", StatusCodes.Status409Conflict);

                lines = (await connection.QueryAsync<CheckoutLine>(
                    new CommandDefinition(
                        """
                        SELECT pv."variantid" AS VariantId,
                               p."productid" AS ProductId,
                               p."name" AS ProductName,
                               pv."sku" AS Sku,
                               pv."size" AS Size,
                               pv."color" AS Color,
                               p."baseprice" + pv."pricedelta" AS UnitPrice,
                               pv."stockquantity" AS Stock,
                               pv."isactive" AS VariantActive,
                               LOWER(p."status") AS ProductStatus,
                               ci."quantity" AS Quantity
                        FROM public.carts c
                        JOIN public.cartitems ci ON ci."cartid" = c."cartid"
                        JOIN public.productvariants pv ON pv."variantid" = ci."variantid"
                        JOIN public.products p ON p."productid" = pv."productid"
                        WHERE c."cartid" = @CartId
                        ORDER BY pv."variantid"
                        FOR UPDATE OF c, ci, pv, p;
                        """,
                        new { CartId = cartId.Value },
                        transaction,
                        cancellationToken: cancellationToken))).ToList();
                if (lines.Count == 0)
                    return await RejectAsync("Giỏ hàng đang trống.", StatusCodes.Status409Conflict);

                lineError = ValidateCartLines(lines);
            }
            if (lineError is not null)
                return await RejectAsync(lineError, StatusCodes.Status409Conflict);

            var subtotal = lines.Sum(line => line.UnitPrice * line.Quantity);
            CouponSnapshot? coupon = null;
            var discountAmount = 0m;
            if (!string.IsNullOrWhiteSpace(couponCode))
            {
                coupon = await LoadCouponAsync(
                    connection, transaction, couponCode, true, cancellationToken);
                if (coupon is null)
                    return await RejectAsync("Không tìm thấy mã giảm giá.", StatusCodes.Status400BadRequest);

                var eligibility = await CheckCouponAsync(
                    connection, transaction, coupon, userId, subtotal, cancellationToken);
                if (!eligibility.IsValid)
                    return await RejectAsync(eligibility.Message, eligibility.StatusCode);
                discountAmount = eligibility.DiscountAmount;
            }

            var shippingMethodId = await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(
                    """
                    SELECT "shippingmethodid"
                    FROM public.shippingmethods
                    WHERE "code" = 'STANDARD' AND "isactive" = TRUE;
                    """,
                    transaction: transaction,
                    cancellationToken: cancellationToken));
            if (shippingMethodId is null)
                throw new InvalidOperationException("Phương thức vận chuyển STANDARD chưa được cấu hình.");

            const decimal shippingFee = 0m;
            var totalAmount = Math.Max(0, subtotal - discountAmount + shippingFee);
            var orderCode = $"OV{DateTime.UtcNow:yyMMdd}{Guid.NewGuid():N}"[..20].ToUpperInvariant();
            var created = await connection.QuerySingleAsync<CreatedOrderRow>(
                new CommandDefinition(
                    """
                    INSERT INTO public.orders
                        ("ordercode", "userid", "shippingmethodid", "couponid", "receivername",
                         "receiverphone", "shippingaddress", "note", "discountamount",
                         "shippingfee", "totalamount", "orderstatus")
                    VALUES
                        (@Code, @UserId, @ShippingMethodId, @CouponId, @ReceiverName,
                         @ReceiverPhone, @ShippingAddress, @Note, @DiscountAmount,
                         @ShippingFee, @TotalAmount, 'Pending')
                    RETURNING "orderid" AS Id, "createdat" AS CreatedAt;
                    """,
                    new
                    {
                        Code = orderCode,
                        UserId = userId,
                        ShippingMethodId = shippingMethodId.Value,
                        CouponId = coupon?.CouponId,
                        ReceiverName = receiverName,
                        ReceiverPhone = receiverPhone,
                        ShippingAddress = shippingAddress,
                        Note = note,
                        DiscountAmount = discountAmount,
                        ShippingFee = shippingFee,
                        TotalAmount = totalAmount,
                    },
                    transaction,
                    cancellationToken: cancellationToken));

            var orderItems = lines.Select(line => new OrderItem
            {
                VariantId = line.VariantId,
                ProductName = line.ProductName,
                Sku = line.Sku,
                Size = line.Size,
                Color = line.Color,
                UnitPrice = line.UnitPrice,
                Quantity = line.Quantity,
            }).ToList();

            foreach (var item in orderItems)
            {
                var stockUpdated = await connection.ExecuteAsync(
                    new CommandDefinition(
                        """
                        UPDATE public.productvariants
                        SET "stockquantity" = "stockquantity" - @Quantity
                        WHERE "variantid" = @VariantId
                          AND "isactive" = TRUE
                          AND "stockquantity" >= @Quantity;
                        """,
                        new { item.VariantId, item.Quantity },
                        transaction,
                        cancellationToken: cancellationToken));
                if (stockUpdated != 1)
                    return await RejectAsync(
                        "Một sản phẩm vừa hết hàng hoặc không còn khả dụng.",
                        StatusCodes.Status409Conflict);

                await connection.ExecuteAsync(
                    new CommandDefinition(
                        """
                        INSERT INTO public.orderitems
                            ("orderid", "variantid", "productname", "sku", "size", "color", "unitprice", "quantity")
                        VALUES
                            (@OrderId, @VariantId, @ProductName, @Sku, @Size, @Color, @UnitPrice, @Quantity);
                        """,
                        new
                        {
                            OrderId = created.Id,
                            item.VariantId,
                            item.ProductName,
                            item.Sku,
                            item.Size,
                            item.Color,
                            item.UnitPrice,
                            item.Quantity,
                        },
                        transaction,
                        cancellationToken: cancellationToken));
            }

            await connection.ExecuteAsync(
                new CommandDefinition(
                    """
                    INSERT INTO public.orderstatushistory ("orderid", "status", "changedby", "note")
                    VALUES (@OrderId, 'Pending', NULL, 'Order created');
                    """,
                    new { OrderId = created.Id },
                    transaction,
                    cancellationToken: cancellationToken));

            if (cartId is not null)
            {
                await connection.ExecuteAsync(
                    new CommandDefinition(
                        "DELETE FROM public.cartitems WHERE \"cartid\" = @CartId;",
                        new { CartId = cartId.Value },
                        transaction,
                        cancellationToken: cancellationToken));
                await connection.ExecuteAsync(
                    new CommandDefinition(
                        "DELETE FROM public.carts WHERE \"cartid\" = @CartId;",
                        new { CartId = cartId.Value },
                        transaction,
                        cancellationToken: cancellationToken));
            }

            var stockRows = await connection.QueryAsync<VariantStockRow>(
                new CommandDefinition(
                    """
                    SELECT "variantid" AS VariantId, "stockquantity" AS Stock
                    FROM public.productvariants
                    WHERE "variantid" = ANY(@VariantIds);
                    """,
                    new { VariantIds = orderItems.Select(item => item.VariantId).ToArray() },
                    transaction,
                    cancellationToken: cancellationToken));

            var order = new Order
            {
                Id = created.Id,
                Code = orderCode,
                UserId = userId,
                CouponId = coupon?.CouponId,
                ReceiverName = receiverName,
                ReceiverPhone = receiverPhone,
                ShippingAddress = shippingAddress,
                Note = note,
                DiscountAmount = discountAmount,
                ShippingFee = shippingFee,
                TotalAmount = totalAmount,
                Status = "Pending",
                CreatedAt = created.CreatedAt,
                Items = orderItems,
            };

            await transaction.CommitAsync(cancellationToken);
            return OrderCreationResult.Created(order, stockRows.ToDictionary(row => row.VariantId, row => row.Stock));
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }

        async Task<OrderCreationResult> RejectAsync(string message, int statusCode)
        {
            await transaction.RollbackAsync(CancellationToken.None);
            return OrderCreationResult.Invalid(message, statusCode);
        }
    }

    private static string? ValidateSelection(
        string? couponCode,
        IReadOnlyCollection<CouponValidationItem>? items)
    {
        if (string.IsNullOrWhiteSpace(couponCode) || couponCode.Trim().Length > 30)
            return "Vui lòng nhập mã giảm giá hợp lệ.";
        if (items is null || items.Count == 0)
            return "Danh sách sản phẩm cần kiểm tra không được để trống.";
        if (items.Any(item => item.VariantId is null or <= 0 || item.Quantity is null or <= 0))
            return "Sản phẩm hoặc số lượng không hợp lệ.";
        if (items.Select(item => item.VariantId).Distinct().Count() != items.Count)
            return "Danh sách có sản phẩm bị lặp.";
        return null;
    }

    private static string? ValidateLines(
        IReadOnlyCollection<CheckoutLine> lines,
        IReadOnlyCollection<CouponValidationItem> selections)
    {
        if (lines.Count != selections.Count)
            return "Một hoặc nhiều sản phẩm không tồn tại.";
        foreach (var line in lines)
        {
            if (line.ProductStatus != "active" || !line.VariantActive)
                return $"Sản phẩm '{line.ProductName}' hiện không thể đặt mua.";
            if (line.UnitPrice < 0)
                return $"Giá sản phẩm '{line.ProductName}' không hợp lệ.";
            if (line.Quantity < 1)
                return "Số lượng sản phẩm không hợp lệ.";
            if (line.Stock < line.Quantity)
                return $"Sản phẩm '{line.ProductName}' không đủ tồn kho.";
        }
        return null;
    }

    private static string? ValidateCartLines(IReadOnlyCollection<CheckoutLine> lines)
    {
        foreach (var line in lines)
        {
            if (line.ProductStatus != "active" || !line.VariantActive)
                return $"Sản phẩm '{line.ProductName}' hiện không thể đặt mua.";
            if (line.UnitPrice < 0)
                return $"Giá sản phẩm '{line.ProductName}' không hợp lệ.";
            if (line.Quantity < 1)
                return "Số lượng sản phẩm không hợp lệ.";
            if (line.Stock < line.Quantity)
                return $"Sản phẩm '{line.ProductName}' chỉ còn {line.Stock} sản phẩm trong kho.";
        }
        return null;
    }

    private static async Task<List<CheckoutLine>> LoadSelectedLinesAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction? transaction,
        IReadOnlyCollection<CouponValidationItem> items,
        CancellationToken cancellationToken)
    {
        var variantIds = items.Select(item => item.VariantId!.Value).ToArray();
        var quantities = items.ToDictionary(item => item.VariantId!.Value, item => item.Quantity!.Value);
        var lines = (await connection.QueryAsync<CheckoutLine>(
            new CommandDefinition(
                """
                SELECT pv."variantid" AS VariantId,
                       p."productid" AS ProductId,
                       p."name" AS ProductName,
                       pv."sku" AS Sku,
                       pv."size" AS Size,
                       pv."color" AS Color,
                       p."baseprice" + pv."pricedelta" AS UnitPrice,
                       pv."stockquantity" AS Stock,
                       pv."isactive" AS VariantActive,
                       LOWER(p."status") AS ProductStatus
                FROM public.productvariants pv
                JOIN public.products p ON p."productid" = pv."productid"
                WHERE pv."variantid" = ANY(@VariantIds)
                ORDER BY pv."variantid";
                """,
                new { VariantIds = variantIds },
                transaction,
                cancellationToken: cancellationToken))).ToList();

        foreach (var line in lines)
            line.Quantity = quantities[line.VariantId];
        return lines;
    }

    private static async Task<CouponSnapshot?> LoadCouponAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction? transaction,
        string code,
        bool forUpdate,
        CancellationToken cancellationToken)
    {
        var sql = """
            SELECT "couponid" AS CouponId,
                   "code" AS Code,
                   "discounttype" AS DiscountType,
                   "discountvalue" AS DiscountValue,
                   "maxdiscountamount" AS MaxDiscountAmount,
                   "minorderamount" AS MinOrderAmount,
                   "usagelimit" AS UsageLimit,
                   "peruserlimit" AS PerUserLimit,
                   "startsat" AS StartsAt,
                   "expiresat" AS ExpiresAt,
                   "isactive" AS IsActive
            FROM public.coupons
            WHERE "code" = @Code
            """ + (forUpdate ? " FOR UPDATE;" : ";");

        return await connection.QuerySingleOrDefaultAsync<CouponSnapshot>(
            new CommandDefinition(
                sql,
                new { Code = code.Trim().ToUpperInvariant() },
                transaction,
                cancellationToken: cancellationToken));
    }

    private static async Task<CouponEligibility> CheckCouponAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction? transaction,
        CouponSnapshot coupon,
        int userId,
        decimal subtotal,
        CancellationToken cancellationToken)
    {
        if (!coupon.IsActive)
            return CouponEligibility.Invalid("Mã giảm giá hiện không hoạt động.", StatusCodes.Status400BadRequest);

        var now = DateTime.UtcNow;
        if (coupon.StartsAt > now)
            return CouponEligibility.Invalid("Mã giảm giá chưa đến thời gian sử dụng.", StatusCodes.Status400BadRequest);
        if (coupon.ExpiresAt is not null && coupon.ExpiresAt.Value <= now)
            return CouponEligibility.Invalid("Mã giảm giá đã hết hạn.", StatusCodes.Status400BadRequest);
        if (subtotal < coupon.MinOrderAmount)
            return CouponEligibility.Invalid("Giá trị đơn hàng chưa đạt mức tối thiểu của mã.", StatusCodes.Status400BadRequest);

        var totalUsed = await connection.QuerySingleAsync<long>(
            new CommandDefinition(
                """
                SELECT COUNT(1)
                FROM public.orders
                WHERE "couponid" = @CouponId;
                """,
                new { coupon.CouponId },
                transaction,
                cancellationToken: cancellationToken));
        if (coupon.UsageLimit is not null && totalUsed >= coupon.UsageLimit.Value)
            return CouponEligibility.Invalid("Mã giảm giá đã hết lượt sử dụng.", StatusCodes.Status409Conflict);

        var usedByUser = await connection.QuerySingleAsync<long>(
            new CommandDefinition(
                """
                SELECT COUNT(1)
                FROM public.orders
                WHERE "couponid" = @CouponId
                  AND "userid" = @UserId;
                """,
                new { coupon.CouponId, UserId = userId },
                transaction,
                cancellationToken: cancellationToken));
        if (usedByUser >= coupon.PerUserLimit)
            return CouponEligibility.Invalid("Bạn đã đạt giới hạn sử dụng mã này.", StatusCodes.Status409Conflict);

        decimal discount;
        if (string.Equals(coupon.DiscountType, "Percent", StringComparison.OrdinalIgnoreCase))
            discount = subtotal * coupon.DiscountValue / 100m;
        else if (string.Equals(coupon.DiscountType, "Fixed", StringComparison.OrdinalIgnoreCase))
            discount = coupon.DiscountValue;
        else
            return CouponEligibility.Invalid("Loại giảm giá của mã không hợp lệ.", StatusCodes.Status400BadRequest);

        if (coupon.MaxDiscountAmount is not null)
            discount = Math.Min(discount, coupon.MaxDiscountAmount.Value);
        discount = Math.Min(subtotal, decimal.Round(discount, 2, MidpointRounding.AwayFromZero));
        return CouponEligibility.Valid(discount);
    }

    private static CouponLineQuote ToQuoteLine(CheckoutLine line) =>
        new(line.ProductId, line.VariantId, line.ProductName, line.Sku,
            line.UnitPrice, line.Quantity, line.UnitPrice * line.Quantity);

    private sealed class CheckoutLine
    {
        public int VariantId { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = "";
        public string Sku { get; set; } = "";
        public string? Size { get; set; }
        public string? Color { get; set; }
        public decimal UnitPrice { get; set; }
        public int Stock { get; set; }
        public bool VariantActive { get; set; }
        public string ProductStatus { get; set; } = "";
        public int Quantity { get; set; }
    }

    private sealed class CouponSnapshot
    {
        public int CouponId { get; set; }
        public string Code { get; set; } = "";
        public string DiscountType { get; set; } = "";
        public decimal DiscountValue { get; set; }
        public decimal? MaxDiscountAmount { get; set; }
        public decimal MinOrderAmount { get; set; }
        public int? UsageLimit { get; set; }
        public int PerUserLimit { get; set; }
        public DateTime StartsAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public bool IsActive { get; set; }
    }

    private sealed class CreatedOrderRow
    {
        public int Id { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    private sealed class VariantStockRow
    {
        public int VariantId { get; set; }
        public int Stock { get; set; }
    }

    private sealed record CouponEligibility(bool IsValid, string Message, int StatusCode, decimal DiscountAmount)
    {
        public static CouponEligibility Invalid(string message, int statusCode) =>
            new(false, message, statusCode, 0);

        public static CouponEligibility Valid(decimal discountAmount) =>
            new(true, "", StatusCodes.Status200OK, discountAmount);
    }
    public async Task<int> GetSePayMethodIdAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var id = await connection.QuerySingleOrDefaultAsync<int?>(
            new CommandDefinition(
                "SELECT \"methodid\" FROM public.paymentmethods WHERE \"code\" = 'SEPAY_BANK' LIMIT 1;",
                cancellationToken: cancellationToken));
        if (id is null) throw new InvalidOperationException("Phuong thuc thanh toan SEPAY_BANK chua duoc cau hinh.");
        return id.Value;
    }

    public async Task<decimal?> GetOrderTotalAsync(int orderId, int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<decimal?>(
            new CommandDefinition(
                "SELECT \"totalamount\" FROM public.orders WHERE \"orderid\" = @OrderId AND \"userid\" = @UserId;",
                new { OrderId = orderId, UserId = userId },
                cancellationToken: cancellationToken));
    }

    public async Task<(int PaymentId, string PaymentCode, decimal Amount, DateTime ExpiresAt)?> CreatePaymentAsync(
        int orderId, int userId, decimal amount, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        try
        {
            var orderStatus = await connection.QuerySingleOrDefaultAsync<string>(
                new CommandDefinition(
                    "SELECT \"orderstatus\" FROM public.orders WHERE \"orderid\" = @OrderId AND \"userid\" = @UserId FOR UPDATE;",
                    new { OrderId = orderId, UserId = userId },
                    transaction,
                    cancellationToken: cancellationToken));
            if (orderStatus is null) return null;
            if (orderStatus == "Cancelled") return null;

            var methodId = await GetSePayMethodIdAsync(cancellationToken);

            var existingPaymentId = await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(
                    "SELECT \"paymentid\" FROM public.payments WHERE \"orderid\" = @OrderId ORDER BY \"createdat\" DESC, \"paymentid\" DESC LIMIT 1 FOR UPDATE;",
                    new { OrderId = orderId },
                    transaction,
                    cancellationToken: cancellationToken));
            if (existingPaymentId is not null)
            {
                var existingCode = await connection.QuerySingleAsync<string>(
                    new CommandDefinition(
                        "SELECT \"paymentcode\" FROM public.payments WHERE \"paymentid\" = @Id;",
                        new { Id = existingPaymentId.Value },
                        transaction,
                        cancellationToken: cancellationToken));
                var existingAmount = await connection.QuerySingleAsync<decimal>(
                    new CommandDefinition(
                        "SELECT \"amount\" FROM public.payments WHERE \"paymentid\" = @Id;",
                        new { Id = existingPaymentId.Value },
                        transaction,
                        cancellationToken: cancellationToken));
                var existingExpires = await connection.QuerySingleAsync<DateTime>(
                    new CommandDefinition(
                        "SELECT COALESCE(\"expiresat\", CURRENT_TIMESTAMP + INTERVAL '15 minutes') FROM public.payments WHERE \"paymentid\" = @Id;",
                        new { Id = existingPaymentId.Value },
                        transaction,
                        cancellationToken: cancellationToken));
                await transaction.CommitAsync(cancellationToken);
                return (existingPaymentId.Value, existingCode, existingAmount, existingExpires);
            }

            var paymentCode = "SEVQR SP" + orderId + Random.Shared.Next(1000, 9999).ToString();
            var expiresAt = DateTime.UtcNow.AddMinutes(15);
            var paymentId = await connection.QuerySingleAsync<int>(
                new CommandDefinition(
                    "INSERT INTO public.payments (\"orderid\",\"methodid\",\"amount\",\"paymentstatus\",\"paymentcode\",\"expiresat\",\"createdat\") VALUES (@OrderId,@MethodId,@Amount,'Pending',@PaymentCode,@ExpiresAt,CURRENT_TIMESTAMP) RETURNING \"paymentid\";",
                    new { OrderId = orderId, MethodId = methodId, Amount = amount, PaymentCode = paymentCode, ExpiresAt = expiresAt },
                    transaction,
                    cancellationToken: cancellationToken));

            await transaction.CommitAsync(cancellationToken);
            return (paymentId, paymentCode, amount, expiresAt);
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }
    }

    public async Task<object?> GetPaymentStatusAsync(int orderId, int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<object>(
            new CommandDefinition(
                "SELECT p.\"paymentstatus\" AS \"paymentStatus\", p.\"amount\" AS \"amount\", p.\"paymentcode\" AS \"paymentCode\", p.\"paidat\" AS \"paidAt\", p.\"expiresat\" AS \"expiresAt\" FROM public.payments p JOIN public.orders o ON o.\"orderid\" = p.\"orderid\" WHERE p.\"orderid\" = @OrderId AND o.\"userid\" = @UserId ORDER BY p.\"createdat\" DESC, p.\"paymentid\" DESC LIMIT 1;",
                new { OrderId = orderId, UserId = userId },
                cancellationToken: cancellationToken));
    }

    public async Task<bool> MarkPaymentPaidAsync(string paymentCode, string providerTransactionId, decimal transferAmount, DateTime? transactionDate, string rawPayload, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
        try
        {
            var exists = await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(
                    "SELECT 1 FROM public.paymenttransactions WHERE \"providertransactionid\" = @Id LIMIT 1;",
                    new { Id = providerTransactionId },
                    transaction,
                    cancellationToken: cancellationToken));
            if (exists is not null)
            {
                await transaction.CommitAsync(cancellationToken);
                return false;
            }

            var payment = await connection.QuerySingleOrDefaultAsync<(int PaymentId, decimal Amount)>(
                new CommandDefinition(
                    "SELECT \"paymentid\" AS \"PaymentId\", \"amount\" AS \"Amount\" FROM public.payments WHERE \"paymentcode\" = @Code FOR UPDATE;",
                    new { Code = paymentCode },
                    transaction,
                    cancellationToken: cancellationToken));
            if (payment.PaymentId == 0)
            {
                await transaction.CommitAsync(cancellationToken);
                return false;
            }

            await connection.ExecuteAsync(
                new CommandDefinition(
                    "INSERT INTO public.paymenttransactions (\"paymentid\",\"providertransactionid\",\"transferamount\",\"transfertype\",\"transactiondate\",\"rawpayload\",\"createdat\") VALUES (@PaymentId,@ProviderId,@Amount,'in',@TxDate,@Raw,CURRENT_TIMESTAMP);",
                    new { PaymentId = payment.PaymentId, ProviderId = providerTransactionId, Amount = transferAmount, TxDate = transactionDate, Raw = rawPayload },
                    transaction,
                    cancellationToken: cancellationToken));

            var newStatus = transferAmount >= payment.Amount ? "Paid" : "PartiallyPaid";
            await connection.ExecuteAsync(
                new CommandDefinition(
                    "UPDATE public.payments SET \"paymentstatus\" = @Status, \"paidat\" = CASE WHEN @Status='Paid' THEN CURRENT_TIMESTAMP ELSE \"paidat\" END, \"transactioncode\" = @ProviderId, \"updatedat\" = CURRENT_TIMESTAMP WHERE \"paymentid\" = @PaymentId;",
                    new { Status = newStatus, ProviderId = providerTransactionId, PaymentId = payment.PaymentId },
                    transaction,
                    cancellationToken: cancellationToken));

            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }
    }

}

public sealed record CouponValidationResult(
    bool Valid,
    string Message,
    string? CouponCode,
    int? CouponId,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal TotalAmount,
    IReadOnlyList<CouponLineQuote> Items)
{
    public int StatusCode { get; init; } = StatusCodes.Status200OK;

    public static CouponValidationResult Invalid(string message, int statusCode) =>
        new(false, message, null, null, 0, 0, 0, Array.Empty<CouponLineQuote>())
        {
            StatusCode = statusCode,
        };
}

public sealed record CouponLineQuote(
    int ProductId,
    int VariantId,
    string ProductName,
    string Sku,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);

public sealed record OrderCreationResult(
    bool Success,
    string Message,
    int StatusCode,
    Order? Order,
    IReadOnlyDictionary<int, int> StockByVariant)
{
    public static OrderCreationResult Invalid(string message, int statusCode) =>
        new(false, message, statusCode, null, new Dictionary<int, int>());

    public static OrderCreationResult Created(Order order, IReadOnlyDictionary<int, int> stockByVariant) =>
        new(true, "Đặt hàng thành công.", StatusCodes.Status201Created, order, stockByVariant);
}
