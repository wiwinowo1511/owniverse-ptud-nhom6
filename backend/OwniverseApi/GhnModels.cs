public sealed record ShippingQuoteRequest(
    int ProvinceId,
    int WardId,
    string? Address,
    string? CouponCode,
    List<CouponValidationItem>? Items
);

public sealed class ShippingPackageRow
{
    public int VariantId { get; set; }
    public int? WeightGram { get; set; }
    public int? LengthCm { get; set; }
    public int? WidthCm { get; set; }
    public int? HeightCm { get; set; }
}

public sealed record ShippingQuoteResponse(
    decimal Subtotal,
    decimal DiscountAmount,
    decimal OriginalShippingFee,
    decimal ShippingDiscountAmount,
    decimal ShippingFee,
    bool IsFreeShipping,
    decimal FreeShippingThreshold,
    decimal TotalAmount,
    int Weight,
    int Length,
    int Width,
    int Height,
    string ProvinceName,
    string WardName,
    string FullAddress
);

public sealed class GhnWebhookRequest
{
    public int ShopID { get; set; }

    public string? OrderCode { get; set; }

    public string? ClientOrderCode { get; set; }

    public string? Type { get; set; }

    public string? Status { get; set; }

    public DateTimeOffset? Time { get; set; }
}
