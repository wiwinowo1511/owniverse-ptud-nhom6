public static class ShippingPolicy
{
    // Ngưỡng miễn phí vận chuyển
    public const decimal FreeShippingThreshold = 1000000m;

    // Kiểm tra đơn hàng có đủ điều kiện Freeship
    public static bool IsFreeShipping(
        decimal subtotal,
        decimal discountAmount)
    {
        decimal netAmount = Math.Max(
            0m,
            subtotal - discountAmount
        );

        return netAmount > FreeShippingThreshold;
    }

    // Tính phí vận chuyển khách phải trả
    public static decimal CalculateShippingFee(
        decimal subtotal,
        decimal discountAmount,
        decimal ghnFee)
    {
        if (ghnFee < 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(ghnFee)
            );
        }

        return IsFreeShipping(subtotal, discountAmount)
            ? 0m
            : ghnFee;
    }

    // Tính số tiền cửa hàng hỗ trợ vận chuyển
    public static decimal CalculateShippingDiscount(
        decimal subtotal,
        decimal discountAmount,
        decimal ghnFee)
    {
        return ghnFee - CalculateShippingFee(
            subtotal,
            discountAmount,
            ghnFee
        );
    }
}
