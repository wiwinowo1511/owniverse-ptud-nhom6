using System.Globalization;
using System.Net;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

public static class InvoiceService
{
    private static readonly CultureInfo Vi = CultureInfo.GetCultureInfo("vi-VN");
    private const string Ink = "#21183F", Violet = "#6438B8", Muted = "#625B75";
    public static string Money(decimal price) => price.ToString("N0", Vi) + " đ";
    public static string Method(string? method) => method switch
    {
        "cod" => "Thanh toán khi nhận hàng (COD)",
        "bank_transfer" => "Chuyển khoản ngân hàng",
        _ => "Xem chi tiết trong tài khoản"
    };
    private static string Detail(OrderItem i) => string.Join(" · ",
        new[] { i.Sku, i.Color, i.Size }.Where(x => !string.IsNullOrWhiteSpace(x)));
    private static decimal Subtotal(Order o) => o.Items.Sum(i => i.Quantity * i.UnitPrice);

    public static byte[] Generate(Order order, string? method)
    {
        return Document.Create(doc => doc.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(36);
            page.DefaultTextStyle(t => t.FontFamily("Lato").FontSize(10).FontColor(Ink));
            page.Header().PaddingBottom(18).Background(Ink).Padding(18).Row(row =>
            {
                row.RelativeItem().Text("OWNIVERSE").FontSize(21).Bold().FontColor(Colors.White);
                row.RelativeItem().AlignRight().AlignMiddle().Text(order.Code).FontColor("#E4D9FF").Bold();
            });
            page.Content().Column(col =>
            {
                col.Spacing(10);
                col.Item().Text("Phiếu xác nhận đơn hàng").FontSize(23).Bold();
                col.Item().Text("Người nhận: " + order.ReceiverName);
                col.Item().Text("Phương thức: " + Method(method)).FontColor(Muted);
                col.Item().PaddingTop(8).Table(table =>
                {
                    table.ColumnsDefinition(c =>
                    {
                        c.RelativeColumn(); c.ConstantColumn(36);
                        c.ConstantColumn(104); c.ConstantColumn(112);
                    });
                    table.Header(h =>
                    {
                        foreach (var label in new[] {"Sản phẩm", "SL", "Đơn giá", "Thành tiền"})
                        {
                            var cell = h.Cell().Background("#EEE9FD").Padding(7);
                            (label == "Sản phẩm" ? cell : cell.AlignRight()).Text(label).Bold().FontColor(Violet);
                        }
                    });
                    IContainer Cell() => table.Cell().BorderBottom(0.6f).BorderColor("#E6E1F0").Padding(7);
                    foreach (var i in order.Items)
                    {
                        Cell().Column(info =>
                        {
                            info.Item().Text(i.ProductName).SemiBold();
                            info.Item().Text(Detail(i)).FontSize(9).FontColor(Muted);
                        });
                        Cell().AlignRight().Text(i.Quantity.ToString());
                        Cell().AlignRight().Text(Money(i.UnitPrice));
                        Cell().AlignRight().Text(Money(i.UnitPrice * i.Quantity));
                    }
                });
                col.Item().ShowEntire().Column(totals =>
                {
                    void Amount(string label, decimal value) => totals.Item().PaddingVertical(4).Row(r =>
                    {
                        r.RelativeItem().AlignRight().Text(label).FontColor(Muted);
                        r.ConstantItem(120).AlignRight().Text(Money(value));
                    });
                    Amount("Tạm tính", Subtotal(order));
                    Amount("Giảm giá", -order.DiscountAmount);
                    Amount("Phí vận chuyển", order.ShippingFee);
                    totals.Item().PaddingTop(8).Background("#EEE9FD").Padding(12).Row(r =>
                    {
                        r.RelativeItem().Text("Tổng đơn hàng").Bold().FontSize(14);
                        r.RelativeItem().AlignRight().Text(Money(order.TotalAmount)).Bold().FontSize(14).FontColor(Violet);
                    });
                    totals.Item().PaddingTop(14).Text("Phiếu ghi nhận đơn tại thời điểm đặt hàng. Vui lòng xem trạng thái mới nhất trong mục Đơn hàng của tôi.").FontColor(Muted);
                });
            });
            page.Footer().BorderTop(1).BorderColor("#E6E1F0").PaddingTop(10).Row(r =>
            {
                r.RelativeItem().Text("Phiếu này không thay thế hóa đơn điện tử hoặc biên nhận thanh toán.").FontSize(9).FontColor(Muted);
                r.ConstantItem(75).AlignRight().Text(t => { t.CurrentPageNumber(); t.Span(" / "); t.TotalPages(); });
            });
        })).GeneratePdf();
    }

    public static (string Html, string Text) Compose(Order o, string? method)
    {
        static string E(string value) => WebUtility.HtmlEncode(value);
        var rows = string.Concat(o.Items.Select(i => $"""
            <tr><td style="padding:12px 0;border-bottom:1px solid #eee">{E(i.ProductName)}
            <br><small>{E(Detail(i))} · SL {i.Quantity}</small></td>
            <td align="right">{Money(i.Quantity*i.UnitPrice)}</td></tr>
            """));
        var html = $"""
            <div style="max-width:580px;margin:auto;font:15px/1.6 Arial,sans-serif;color:#21183f">
              <div style="background:#21183f;color:white;padding:22px;letter-spacing:4px"><b>OWNIVERSE</b></div>
              <div style="padding:22px;border:1px solid #eee">
                <h2>Đã nhận đơn hàng {E(o.Code)}</h2>
                <p>Cảm ơn bạn đã đặt hàng tại Owniverse. Bạn có thể xem trạng thái mới nhất trong mục Đơn hàng của tôi.</p>
                <table width="100%" style="font:14px/1.6 Arial,sans-serif">{rows}
                <tr><td>Tạm tính</td><td align="right">{Money(Subtotal(o))}</td></tr>
                <tr><td>Giảm giá</td><td align="right">{Money(-o.DiscountAmount)}</td></tr>
                <tr><td>Phí vận chuyển</td><td align="right">{Money(o.ShippingFee)}</td></tr>
                <tr style="color:#6438b8"><td><b>Tổng đơn hàng</b></td><td align="right"><b>{Money(o.TotalAmount)}</b></td></tr></table>
                <p>Phương thức: {Method(method)}</p>
                <p>Phiếu xác nhận được đính kèm dưới dạng PDF. Thư này không xác nhận thanh toán.</p>
              </div>
            </div>
            """;
        return (html, $"Owniverse đã nhận đơn {o.Code}. Tổng đơn hàng: {Money(o.TotalAmount)}. {Method(method)}. Xem phiếu PDF đính kèm. Thư này không xác nhận thanh toán.");
    }
}
