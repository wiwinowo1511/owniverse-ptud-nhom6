using Dapper;
using Npgsql;
using System.Text.Json;

public sealed class ShippingRepository(
    string connectionString)
{
    public sealed class TrackingRow
    {
        public int? ShipmentId { get; set; }

        public string OrderCode { get; set; } = "";

        public string? Carrier { get; set; }

        public string? TrackingCode { get; set; }

        public string? ShipmentStatus { get; set; }

        public string? GhnStatus { get; set; }

        public int? GhnShopId { get; set; }

        public DateTime? EstimatedDeliveryAt
        { get; set; }

        public DateTime? LastSyncedAt
        { get; set; }
    }

    public sealed class TrackingEventRow
    {
        public string Status { get; set; } = "";

        public string? ProviderStatus { get; set; }

        public DateTime EventAt { get; set; }
    }
    public sealed class ShippingOrderRow
    {
        public int OrderId { get; set; }
        public string OrderCode { get; set; } = "";
        public string ReceiverName { get; set; } = "";
        public string ReceiverPhone { get; set; } = "";
        public string ShippingAddress { get; set; } = "";
        public string ProvinceName { get; set; } = "";
        public string WardName { get; set; } = "";
        public string Note { get; set; } = "";
        public string OrderStatus { get; set; } = "";
        public string PaymentMethod { get; set; } = "";
        public bool HasPaidPayment { get; set; }
        public string ShippingMethod { get; set; } = "";

        public decimal TotalAmount { get; set; }

        public int? Weight { get; set; }
        public int? Length { get; set; }
        public int? Width { get; set; }
        public int? Height { get; set; }
        public int? ServiceTypeId { get; set; }

        public bool HasActivePayment { get; set; }
    }

    public sealed class ShipmentRow
    {
        public int ShipmentId { get; set; }
        public int OrderId { get; set; }
        public string Carrier { get; set; } = "";
        public string? TrackingCode { get; set; }
        public string ShipmentStatus { get; set; } = "";
        public string? GhnStatus { get; set; }
        public DateTimeOffset? EstimatedDeliveryAt
        { get; set; }
        public decimal? GhnShippingFee { get; set; }
    }

    public async Task<(
        object? Data,
        string? Error,
        int StatusCode
    )> GetTrackingAsync(
        int orderId,
        int userId,
        int shopId,
        GhnService ghnService,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        // 1. Kiểm tra đơn hàng thuộc về khách
        var row = await connection
            .QuerySingleOrDefaultAsync<TrackingRow>(
                new CommandDefinition(
                    """
                    SELECT
                        o.ordercode AS "OrderCode",
                        s.shipmentid AS "ShipmentId",
                        s.carrier AS "Carrier",
                        s.trackingcode AS "TrackingCode",
                        s.shipmentstatus AS "ShipmentStatus",
                        s.ghnstatus AS "GhnStatus",
                        s.ghnshopid AS "GhnShopId",
                        s.estimateddeliveryat
                            AS "EstimatedDeliveryAt",
                        s.lastsyncedat AS "LastSyncedAt"
                    FROM public.orders o
                    LEFT JOIN public.shipments s
                        ON s.orderid = o.orderid
                    WHERE o.orderid = @OrderId
                      AND o.userid = @UserId;
                    """,
                    new
                    {
                        OrderId = orderId,
                        UserId = userId
                    },
                    cancellationToken: ct));

        if (row is null)
        {
            return (null,
                "Không tìm thấy đơn hàng.",
                404);
        }

        // 2. Đơn chưa có vận đơn
        if (row.ShipmentId is null)
        {
            return (
                new
                {
                    hasShipment = false,
                    message = "Đơn hàng chưa có vận đơn."
                },
                null,
                200
            );
        }

        // 3. Lấy lịch sử tracking đã lưu trong Neon
        var events = (
            await connection.QueryAsync<TrackingEventRow>(
                new CommandDefinition(
                    """
                    SELECT
                        status AS "Status",
                        providerstatus AS "ProviderStatus",
                        eventat AS "EventAt"
                    FROM public.shipmentevents
                    WHERE shipmentid = @ShipmentId
                    ORDER BY eventat DESC, eventid DESC
                    LIMIT 50;
                    """,
                    new
                    {
                        ShipmentId = row.ShipmentId.Value
                    },
                    cancellationToken: ct)))
            .ToList();

        // Không giữ kết nối DB khi gọi GHN
        await connection.CloseAsync();

        var providerStatus = row.GhnStatus;

        var estimatedDelivery =
            row.EstimatedDeliveryAt;

        DateTime? providerUpdatedAt = null;

        var source = "saved";

        // 4. Lấy trạng thái mới nhất trực tiếp từ GHN
        if (row.Carrier == "GHN"
            && !string.IsNullOrWhiteSpace(
                row.TrackingCode)
            && shopId > 0
            && row.GhnShopId == shopId)
        {
            try
            {
                var detail =
                    await ghnService.GetShipmentDetailAsync(
                        row.TrackingCode,
                        ct);

                // Kiểm tra vận đơn trả về đúng cửa hàng
                if (detail.ValueKind != JsonValueKind.Object
                    || ReadTrackingString(
                        detail, "order_code") != row.TrackingCode
                    || ReadTrackingString(
                        detail, "client_order_code") != row.OrderCode
                    || !detail.TryGetProperty(
                        "shop_id", out var shopElement)
                    || shopElement.ValueKind != JsonValueKind.Number
                    || !shopElement.TryGetInt32(
                        out var responseShopId)
                    || responseShopId != shopId)
                {
                    throw new InvalidOperationException(
                        "Thông tin vận đơn không khớp.");
                }

                var liveStatus = ReadTrackingString(
                    detail, "status");

                if (string.IsNullOrWhiteSpace(liveStatus))
                {
                    throw new InvalidOperationException(
                        "GHN không trả về trạng thái.");
                }

                providerStatus = liveStatus;

                var leadtime = ReadTrackingString(
                    detail, "leadtime");

                if (DateTimeOffset.TryParse(
                    leadtime, out var delivery))
                {
                    estimatedDelivery =
                        delivery.UtcDateTime;
                }

                var updated = ReadTrackingString(
                    detail, "updated_date");

                if (DateTimeOffset.TryParse(
                    updated, out var updatedDate))
                {
                    providerUpdatedAt =
                        updatedDate.UtcDateTime;
                }

                source = "ghn";
            }
            catch (Exception ex)
                when (!ct.IsCancellationRequested
                    && (ex is HttpRequestException
                        or InvalidOperationException
                        or JsonException
                        or TaskCanceledException))
            {
                // GHN lỗi: chỉ hiển thị dữ liệu đã lưu
                source = "saved";
            }
        }

        // 5. Chỉ trả về thông tin tracking cần thiết
        return (
            new
            {
                hasShipment = true,
                carrier = row.Carrier,
                trackingCode = row.TrackingCode,
                shipmentStatus = row.ShipmentStatus,
                providerStatus,
                estimatedDeliveryAt = estimatedDelivery,
                providerUpdatedAt,
                lastSyncedAt = row.LastSyncedAt,
                source,
                events
            },
            null,
            200
        );
    }

    private static string? MapGhnOrderStatus(
        string status)
    {
        return status switch
        {
            "picked" or
            "storing" or
            "sorting" or
            "transporting" or
            "delivering" or
            "money_collect_delivering"
                => "Shipping",

            "delivered"
                => "Delivered",

            _ => null
        };
    }
    // Ánh xạ trạng thái GHN sang database Owniverse
    private static string? MapGhnStatus(string status)
    {
        return status switch
        {
            "ready_to_pick" or
            "picking" or
            "money_collect_picking"
                => "Preparing",

            "picked"
                => "PickedUp",

            "storing" or
            "sorting" or
            "transporting" or
            "delivering" or
            "money_collect_delivering" or
            "waiting_to_return" or
            "return" or
            "return_transporting" or
            "return_sorting" or
            "returning"
                => "InTransit",

            "delivered"
                => "Delivered",

            "delivery_fail" or
            "return_fail" or
            "cancel" or
            "exception" or
            "damage" or
            "lost" or
            "scrap"
                => "Failed",

            "returned"
                => "Returned",

            _ => null
        };
    }

    // Tiếp nhận và lưu sự kiện từ GHN
    public async Task<int> ApplyGhnWebhookAsync(
        GhnWebhookRequest request,
        CancellationToken ct = default)
    {
        var trackingCode =
            (request.OrderCode ?? "").Trim();

        var clientOrderCode =
            (request.ClientOrderCode ?? "").Trim();

        var providerStatus =
            (request.Status ?? "")
                .Trim()
                .ToLowerInvariant();

        var eventType =
            (request.Type ?? "")
                .Trim()
                .ToLowerInvariant();

        // Chỉ xử lý sự kiện liên quan đến trạng thái
        if (eventType != "create"
            && eventType != "switch_status")
        {
            return 200;
        }

        var shipmentStatus =
            MapGhnStatus(providerStatus);

        if (shipmentStatus is null
            || request.Time is null
            || request.ShopID <= 0
            || trackingCode.Length is < 1 or > 50
            || clientOrderCode.Length is < 1 or > 20)
        {
            return 400;
        }

        var eventAt =
            request.Time.Value.ToUniversalTime();

        // Tạo khóa chống lưu sự kiện trùng lặp
        var eventKey =
            $"{trackingCode}:{eventType}:"
            + eventAt.UtcDateTime.Ticks;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        // Khóa đơn hàng trước để tránh xung đột
        // với thao tác quản lý đơn của Admin.
        var lockedOrderId =
            await connection.QuerySingleOrDefaultAsync<int?>(
                new CommandDefinition(
                    """
                    SELECT o.orderid
                    FROM public.orders o
                    JOIN public.shippingmethods sm
                      ON sm.shippingmethodid =
                         o.shippingmethodid
                    WHERE o.ordercode = @OrderCode
                      AND sm.code = 'GHN'
                    FOR UPDATE OF o;
                    """,
                    new
                    {
                        OrderCode = clientOrderCode
                    },
                    transaction,
                    cancellationToken: ct));

        if (lockedOrderId is null)
            return 200;

        // 1. Xác minh và khóa vận đơn
        var shipmentId =
            await connection
                .QuerySingleOrDefaultAsync<int?>(
                    new CommandDefinition(
                        """
                        SELECT s.shipmentid
                        FROM public.shipments s
                        JOIN public.orders o
                            ON o.orderid = s.orderid
                        WHERE s.carrier = 'GHN'
                          AND s.trackingcode = @TrackingCode
                          AND s.ghnshopid = @ShopId
                          AND o.ordercode = @ClientOrderCode
                        FOR UPDATE OF s;
                        """,
                        new
                        {
                            TrackingCode = trackingCode,
                            ShopId = request.ShopID,
                            ClientOrderCode = clientOrderCode
                        },
                        transaction,
                        cancellationToken: ct));

        if (shipmentId is null)
        {
            // GHN có thể gửi callback trước khi
            // backend kịp lưu mã vận đơn vào Neon.
            var knownOrder =
                await connection.ExecuteScalarAsync<bool>(
                    new CommandDefinition(
                        """
                        SELECT EXISTS (
                            SELECT 1
                            FROM public.orders o
                            JOIN public.shippingmethods sm
                                ON sm.shippingmethodid =
                                   o.shippingmethodid
                            WHERE o.ordercode = @OrderCode
                              AND sm.code = 'GHN'
                        );
                        """,
                        new
                        {
                            OrderCode = clientOrderCode
                        },
                        transaction,
                        cancellationToken: ct));

            return knownOrder ? 503 : 200;
        }

        var parameters = new
        {
            ShipmentId = shipmentId.Value,
            ShipmentStatus = shipmentStatus,
            ProviderStatus = providerStatus,
            EventAt = eventAt,
            EventKey = eventKey,
            EventType = eventType
        };

        // 2. Lưu lịch sử vận chuyển
        // Không lưu trùng cùng một sự kiện
        var inserted = await connection.ExecuteAsync(
            new CommandDefinition(
                """
                INSERT INTO public.shipmentevents
                (
                    shipmentid,
                    status,
                    providerstatus,
                    eventat,
                    providereventkey
                )
                VALUES
                (
                    @ShipmentId,
                    @ShipmentStatus,
                    @ProviderStatus,
                    @EventAt,
                    @EventKey
                )
                ON CONFLICT (
                    shipmentid,
                    providereventkey
                )
                WHERE providereventkey IS NOT NULL
                DO NOTHING;
                """,
                parameters,
                transaction,
                cancellationToken: ct));

        // 3. Chỉ cập nhật trạng thái hiện tại
        // khi sự kiện mới không cũ hơn dữ liệu đã lưu
        if (inserted > 0)
        {
            var updatedShipment = await connection.ExecuteAsync(
                new CommandDefinition(
                    """
                    UPDATE public.shipments
                    SET shipmentstatus = @ShipmentStatus,
                        ghnstatus = @ProviderStatus,
                        ghnstatusat = @EventAt,
                        lastsyncedat = NOW(),
                        updatedat = NOW()
                    WHERE shipmentid = @ShipmentId
                      AND (
                          ghnstatusat IS NULL
                          OR ghnstatusat < @EventAt
                          OR (
                              ghnstatusat = @EventAt
                              AND @EventType = 'switch_status'
                          )
                      );
                    """,
                    parameters,
                    transaction,
                    cancellationToken: ct));

            // Đồng bộ trạng thái đơn hàng khi vận đơn
            // vừa nhận được trạng thái mới hợp lệ.
            if (updatedShipment > 0)
            {
                var newOrderStatus =
                    MapGhnOrderStatus(providerStatus);

                if (newOrderStatus is not null)
                {
                    var updatedOrder =
                        await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                UPDATE public.orders
                                SET orderstatus = @Status,
                                    updatedat = NOW()
                                WHERE orderid = @OrderId
                                  AND (
                                      (
                                        @Status = 'Shipping'
                                        AND orderstatus IN (
                                            'Confirmed',
                                            'Processing'
                                        )
                                      )
                                      OR
                                      (
                                        @Status = 'Delivered'
                                        AND orderstatus IN (
                                            'Confirmed',
                                            'Processing',
                                            'Shipping'
                                        )
                                      )
                                  );
                                """,
                                new
                                {
                                    OrderId =
                                        lockedOrderId.Value,

                                    Status =
                                        newOrderStatus
                                },
                                transaction,
                                cancellationToken: ct));

                    if (updatedOrder > 0)
                    {
                        await connection.ExecuteAsync(
                            new CommandDefinition(
                                """
                                INSERT INTO
                                    public.orderstatushistory
                                (
                                    orderid,
                                    status,
                                    changedby,
                                    note
                                )
                                VALUES
                                (
                                    @OrderId,
                                    @Status,
                                    NULL,
                                    @Note
                                );
                                """,
                                new
                                {
                                    OrderId =
                                        lockedOrderId.Value,

                                    Status =
                                        newOrderStatus,

                                    Note =
                                        "Đồng bộ trạng thái GHN: "
                                        + providerStatus
                                },
                                transaction,
                                cancellationToken: ct));
                    }
                }
            }
        }

        await transaction.CommitAsync(ct);

        return 200;
    }

    private static string? ReadTrackingString(
        JsonElement data,
        string property)
    {
        return data.ValueKind == JsonValueKind.Object
            && data.TryGetProperty(property, out var value)
            && value.ValueKind == JsonValueKind.String
                ? value.GetString()
                : null;
    }

    public async Task<(
        ShipmentRow? Data,
        string? Error,
        int StatusCode
    )> CreateShipmentAsync(
        int orderId,
        int shopId,
        GhnService ghnService,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        // 1. Đọc và khóa đơn hàng
        var order = await connection
            .QuerySingleOrDefaultAsync<ShippingOrderRow>(
                new CommandDefinition(
                    """
                    SELECT
                        o.orderid AS "OrderId",
                        o.ordercode AS "OrderCode",
                        o.receivername AS "ReceiverName",
                        o.receiverphone AS "ReceiverPhone",
                        o.shippingaddress AS "ShippingAddress",
                        COALESCE(o.ghnprovincename, '')
                            AS "ProvinceName",
                        COALESCE(o.ghnwardname, '')
                            AS "WardName",
                        COALESCE(o.note, '') AS "Note",
                        o.orderstatus AS "OrderStatus",
                        COALESCE(o.checkoutpaymentmethod, '')
                            AS "PaymentMethod",
                        sm.code AS "ShippingMethod",
                        o.totalamount AS "TotalAmount",
                        o.packageweightgram AS "Weight",
                        o.packagelengthcm AS "Length",
                        o.packagewidthcm AS "Width",
                        o.packageheightcm AS "Height",
                        o.ghnservicetypeid AS "ServiceTypeId",
                        EXISTS (
                            SELECT 1
                            FROM public.payments p
                            WHERE p.orderid = o.orderid
                                AND p.paymentstatus IN (
                                    'Pending', 'Paid', 'PartiallyPaid'
                                )
                        ) AS "HasActivePayment",

                        COALESCE((
                            SELECT
                                p.paymentstatus = 'Paid'
                                AND p.amount = o.totalamount
                                AND p.paidat IS NOT NULL
                                AND pm.code = 'SEPAY_BANK'
                            FROM public.payments p
                            JOIN public.paymentmethods pm
                                ON pm.methodid = p.methodid
                            WHERE p.orderid = o.orderid
                            ORDER BY p.createdat DESC, p.paymentid DESC
                            LIMIT 1
                        ), FALSE) AS "HasPaidPayment"
                    FROM public.orders o
                    JOIN public.shippingmethods sm
                        ON sm.shippingmethodid =
                           o.shippingmethodid
                    WHERE o.orderid = @OrderId
                    FOR UPDATE OF o;
                    """,
                    new { OrderId = orderId },
                    transaction,
                    cancellationToken: ct));

        if (order is null)
        {
            return (null,
                "Không tìm thấy đơn hàng.",
                404);
        }

        // 2. Kiểm tra vận đơn đã tồn tại
        var existing = await connection
            .QuerySingleOrDefaultAsync<ShipmentRow>(
                new CommandDefinition(
                    """
                    SELECT
                        shipmentid AS "ShipmentId",
                        orderid AS "OrderId",
                        carrier AS "Carrier",
                        trackingcode AS "TrackingCode",
                        shipmentstatus AS "ShipmentStatus",
                        ghnstatus AS "GhnStatus",
                        estimateddeliveryat
                            AS "EstimatedDeliveryAt",
                        ghnshippingfee AS "GhnShippingFee"
                    FROM public.shipments
                    WHERE orderid = @OrderId;
                    """,
                    new { OrderId = orderId },
                    transaction,
                    cancellationToken: ct));

        if (existing is not null)
        {
            if (existing.Carrier != "GHN"
                || string.IsNullOrWhiteSpace(
                    existing.TrackingCode))
            {
                return (null,
                    "Đơn hàng có vận đơn cần kiểm tra.",
                    409);
            }

            await transaction.CommitAsync(ct);

            return (existing, null, 200);
        }

        // 3. Kiểm tra điều kiện tạo vận đơn
        if (order.OrderStatus != "Confirmed"
            && order.OrderStatus != "Processing")
        {
            return (null,
                "Đơn hàng phải được xác nhận trước.",
                409);
        }

        if (order.ShippingMethod != "GHN")
        {
            return (null,
                "Đơn hàng không sử dụng GHN.",
                400);
        }
        if (order.PaymentMethod == "cod")
        {
            if (order.HasActivePayment)
            {
                return (null,
                    "Đơn COD đang có giao dịch thanh toán.",
                    409);
            }
        }
        else if (order.PaymentMethod == "bank_transfer")
        {
            if (!order.HasPaidPayment)
            {
                return (null,
                    "Đơn chuyển khoản chưa thanh toán đầy đủ.",
                    409);
            }
        }
        else
        {
            return (null,
                "Phương thức thanh toán không được hỗ trợ.",
                400);
        }
        if (order.Weight is null or <= 0 or >= 20000
            || order.Length is null or <= 0 or > 150
            || order.Width is null or <= 0 or > 150
            || order.Height is null or <= 0 or > 150
            || order.ServiceTypeId != 2
            || string.IsNullOrWhiteSpace(
                order.ProvinceName)
            || string.IsNullOrWhiteSpace(
                order.WardName))
        {
            return (null,
                "Thiếu thông tin địa chỉ hoặc kiện hàng.",
                400);
        }

        if (order.TotalAmount < 0
            || order.TotalAmount > 50000000m
            || decimal.Truncate(order.TotalAmount)
                != order.TotalAmount)
        {
            return (null,
                "Số tiền COD không hợp lệ.",
                400);
        }

        // 4. Gửi yêu cầu tạo vận đơn đến GHN
        var data = await ghnService.CreateShipmentAsync(
            new
            {
                client_order_code = order.OrderCode,

                to_name = order.ReceiverName,
                to_phone = order.ReceiverPhone,
                to_address = order.ShippingAddress,
                to_ward_name = order.WardName,
                to_province_name = order.ProvinceName,

                is_new_to_address = true,

                service_type_id =
                    order.ServiceTypeId.Value,

                weight = order.Weight.Value,
                length = order.Length.Value,
                width = order.Width.Value,
                height = order.Height.Value,

                payment_type_id = 1,

                cod_amount =
                    order.PaymentMethod == "cod"
                        ? decimal.ToInt32(order.TotalAmount)
                        : 0,

                required_note =
                    "CHOXEMHANGKHONGTHU",

                content =
                    "Owniverse merchandise - "
                    + order.OrderCode,

                note = order.Note
            },
            ct);

        if (!data.TryGetProperty(
                "order_code", out var codeElement)
            || codeElement.ValueKind
                != JsonValueKind.String)
        {
            throw new InvalidOperationException(
                "GHN không trả về mã vận đơn.");
        }

        var trackingCode = codeElement.GetString();

        if (string.IsNullOrWhiteSpace(trackingCode)
            || trackingCode.Length > 50)
        {
            throw new InvalidOperationException(
                "Mã vận đơn không hợp lệ.");
        }

        // 5. Đọc phí vận chuyển thực tế
        decimal? actualFee = null;

        if (data.TryGetProperty(
                "total_fee", out var feeElement)
            && feeElement.ValueKind
                == JsonValueKind.Number
            && feeElement.TryGetDecimal(out var fee)
            && fee >= 0)
        {
            actualFee = fee;
        }

        // 6. Đọc thời gian giao hàng dự kiến
        DateTimeOffset? estimatedDelivery = null;

        if (data.TryGetProperty(
                "expected_delivery_time",
                out var deliveryElement)
            && deliveryElement.ValueKind
                == JsonValueKind.String
            && DateTimeOffset.TryParse(
                deliveryElement.GetString(),
                out var deliveryDate))
        {
            estimatedDelivery =
                deliveryDate.ToUniversalTime();
        }

        // 7. Lưu vận đơn vào PostgreSQL
        var shipmentId =
            await connection.ExecuteScalarAsync<int>(
                new CommandDefinition(
                    """
                    INSERT INTO public.shipments
                    (
                        orderid,
                        carrier,
                        trackingcode,
                        shipmentstatus,
                        estimateddeliveryat,
                        ghnshopid,
                        ghnshippingfee,
                        lastsyncedat
                    )
                    VALUES
                    (
                        @OrderId,
                        'GHN',
                        @TrackingCode,
                        'Preparing',
                        @EstimatedDelivery,
                        @ShopId,
                        @ActualFee,
                        NOW()
                    )
                    RETURNING shipmentid;
                    """,
                    new
                    {
                        OrderId = orderId,
                        TrackingCode = trackingCode,
                        EstimatedDelivery =
                            estimatedDelivery,
                        ShopId = shopId,
                        ActualFee = actualFee
                    },
                    transaction,
                    cancellationToken: ct));

        // 8. Ghi sự kiện tracking đầu tiên
        await connection.ExecuteAsync(
            new CommandDefinition(
                """
                INSERT INTO public.shipmentevents
                (
                    shipmentid,
                    status,
                    note,
                    providereventkey
                )
                VALUES
                (
                    @ShipmentId,
                    'Preparing',
                    'Đã tạo vận đơn GHN',
                    @EventKey
                );
                """,
                new
                {
                    ShipmentId = shipmentId,
                    EventKey = "created:" + trackingCode
                },
                transaction,
                cancellationToken: ct));

        await transaction.CommitAsync(ct);

        return (
            new ShipmentRow
            {
                ShipmentId = shipmentId,
                OrderId = orderId,
                Carrier = "GHN",
                TrackingCode = trackingCode,
                ShipmentStatus = "Preparing",
                EstimatedDeliveryAt =
                    estimatedDelivery,
                GhnShippingFee = actualFee
            },
            null,
            200
        );
    }
}
