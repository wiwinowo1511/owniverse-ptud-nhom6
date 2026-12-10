using System.Net.Http.Json;
using System.Text.Json;

public sealed class GhnService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;

    public GhnService(
        HttpClient httpClient,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _configuration = configuration;
    }

    // Gửi request đến GHN API
    private async Task<JsonElement> SendAsync(
        HttpMethod method,
        string path,
        object? body = null,
        CancellationToken ct = default)
    {
        var baseUrl = _configuration["Ghn:BaseUrl"]
            ?? "https://dev-online-gateway.ghn.vn";

        baseUrl = baseUrl.TrimEnd('/');

        if (baseUrl != "https://dev-online-gateway.ghn.vn"
            && baseUrl != "https://online-gateway.ghn.vn")
        {
            throw new InvalidOperationException(
                "GHN BaseUrl không hợp lệ."
            );
        }

        var token = _configuration["Ghn:Token"];
        var shopId = _configuration["Ghn:ShopId"];

        if (string.IsNullOrWhiteSpace(token)
            || !int.TryParse(shopId, out var shopNumber)
            || shopNumber <= 0)
        {
            throw new InvalidOperationException(
                "Chưa cấu hình GHN Token hoặc ShopId."
            );
        }

        using var request = new HttpRequestMessage(
            method,
            $"{baseUrl}{path}"
        );

        request.Headers.Add("Token", token);
        request.Headers.Add("ShopId", shopId);

        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        using var response =
            await _httpClient.SendAsync(request, ct);

        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(
            await response.Content.ReadAsStringAsync(ct)
        );

        var root = document.RootElement;

        if (!root.TryGetProperty("code", out var code)
            || !code.TryGetInt32(out var codeValue)
            || codeValue != 200)
        {
            throw new InvalidOperationException(
                "GHN xử lý yêu cầu không thành công."
            );
        }

        if (!root.TryGetProperty("data", out var data)
            || data.ValueKind == JsonValueKind.Null)
        {
            throw new InvalidOperationException(
                "GHN không trả về dữ liệu."
            );
        }

        return data.Clone();
    }

    // 1. Lấy danh sách tỉnh/thành phố
    public Task<JsonElement> GetProvincesAsync(
        CancellationToken ct = default)
    {
        return SendAsync(
            HttpMethod.Get,
            "/shiip/public-api/v3/master-data/province/all?limit=200",
            ct: ct
        );
    }

    // 2. Lấy danh sách phường/xã
    public Task<JsonElement> GetWardsAsync(
        int provinceId,
        CancellationToken ct = default)
    {
        return SendAsync(
            HttpMethod.Get,
            "/shiip/public-api/v3/master-data/ward/all-by-province-id"
            + $"?province_id={provinceId}&limit=200",
            ct: ct
        );
    }

    // Xác minh địa chỉ theo danh mục chính thức GHN
    public async Task<(
        string ProvinceName,
        string WardName
    )?> ResolveAddressAsync(
        int provinceId,
        int wardId,
        CancellationToken ct = default)
    {
        var provinces = await GetProvincesAsync(ct);

        var provinceName = FindAddressName(
            provinces, provinceId);

        if (provinceName is null)
            return null;

        var wards = await GetWardsAsync(
            provinceId, ct);

        var wardName = FindAddressName(
            wards, wardId);

        if (wardName is null)
            return null;

        return (provinceName, wardName);
    }

    private static string? FindAddressName(
        JsonElement rows, int id)
    {
        if (rows.ValueKind != JsonValueKind.Array)
            return null;

        foreach (var row in rows.EnumerateArray())
        {
            if (row.GetProperty("_id").GetInt32() == id
                && row.GetProperty("status").GetInt32() == 1)
            {
                return row.GetProperty("name").GetString();
            }
        }

        return null;
    }
    // 3. Tính phí vận chuyển
    public Task<JsonElement> CalculateFeeAsync(
        object body,
        CancellationToken ct = default)
    {
        return SendAsync(
            HttpMethod.Post,
            "/shiip/public-api/v2/shipping-order/fee",
            body,
            ct
        );
    }

    // Tra cứu thông tin vận đơn GHN
    public Task<JsonElement> GetShipmentDetailAsync(
        string trackingCode,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(trackingCode))
        {
            throw new ArgumentException(
                "Mã vận đơn không hợp lệ."
            );
        }

        return SendAsync(
            HttpMethod.Get,
            "/shiip/public-api/v2/shipping-order/detail"
            + "?order_code="
            + Uri.EscapeDataString(trackingCode),
            ct: ct
        );
    }
    // 4. Tạo vận đơn GHN
    public Task<JsonElement> CreateShipmentAsync(
        object body,
        CancellationToken ct = default)
    {
        return SendAsync(
            HttpMethod.Post,
            "/shiip/public-api/v2/shipping-order/create",
            body,
            ct
        );
    }
}
