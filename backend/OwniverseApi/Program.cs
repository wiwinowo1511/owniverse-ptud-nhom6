// =====================================================
// OWNIVERSE - BACKEND API (ASP.NET Minimal API, .NET 10)

// TẤT CẢ CÁC ENDPOINT ĐỀU NẰM TRONG FILE NÀY (Program.cs).

// Các file của backend:
//   Program.cs   - TẤT CẢ các API (file này)
//   Model.cs     - kiểu dữ liệu (User, Artist, Product...)
//   SeedData.cs  - dữ liệu mẫu
//   SqlDatabase.cs - nạp và lưu dữ liệu PostgreSQL
//
// =====================================================
// BẢNG MỤC LỤC CÁC NHÓM ENDPOINT (Ctrl + F tìm theo số):
//   1. DỮ LIỆU NẠP TỪ POSTGRESQL        (users, artists, categories, products, communities...)
//   2. HÀM HỖ TRỢ                        (Msg, GetCurrentUser, CheckRole, PublicUser, CartView...)
//   3. TÀI KHOẢN                         (POST /api/auth/register, login, forgot-password, reset-password, logout; GET/PUT /api/users/me)
//   4. NGHỆ SĨ                           (GET/PUT /api/artists, follow, admin CRUD /api/artists)
//   5. QUẢN TRỊ: TÀI KHOẢN               (/api/admin/users ...)
//   6. QUẢN TRỊ: LIÊN KẾT TÀI KHOẢN NGHỆ SĨ   (/api/admin/artists/{id}/account)
//   7. QUẢN TRỊ: DANH MỤC SẢN PHẨM       (/api/admin/categories ...)
//   8. QUẢN TRỊ: SẢN PHẨM VÀ BIẾN THỂ   (/api/admin/products ...)
//   9. PHẦN CỦA NGƯỜI B                  (/api/products công khai, /api/cart, /api/orders)
//  10. TIN TỨC                           (/api/news, đọc từ PostgreSQL)
//   Middleware lưu trạng thái vào SQL    (app.Use ... trước app.Run)
// =====================================================

using System.Collections.Concurrent;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Dapper;
using Microsoft.AspNetCore.Identity;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls($"http://0.0.0.0:{Environment.GetEnvironmentVariable("PORT") ?? "3000"}");
var connectionString = builder.Configuration.GetConnectionString("Owniverse");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException(
        "Thiếu cấu hình ConnectionStrings:Owniverse. Hãy đặt ConnectionStrings__Owniverse bằng biến môi trường hoặc .NET User Secrets.");
var database = new SqlDatabase(connectionString);
var adminRepository = new AdminRepository(connectionString);
var adminStatsRepository = new AdminStatsRepository(connectionString);

var configuredCorsOrigins = builder.Configuration.GetSection("CorsOrigins").Get<string[]>()
    ?? Array.Empty<string>();

builder.Services.AddCors(options => options.AddPolicy("FrontendPreview", policy =>
    policy.SetIsOriginAllowed(origin =>
        {
            if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri)) return false;
            if ((uri.Host == "localhost" || uri.Host == "127.0.0.1")
                && uri.Scheme is "http" or "https")
                return true;
            // Cho phep frontend Vercel (va preview) goi API ma khong can cau hinh CorsOrigins
            if (uri.Host.EndsWith(".vercel.app", StringComparison.OrdinalIgnoreCase)
                && uri.Scheme == "https")
                return true;
            return configuredCorsOrigins.Any(allowed =>
                allowed.Trim().TrimEnd('/').Equals(origin.TrimEnd('/'), StringComparison.OrdinalIgnoreCase));
        })
        .AllowAnyHeader()
        .AllowAnyMethod()));
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddHostedService<PendingOrderAutoCancelService>();
// GHN Shipping Service
builder.Services.AddHttpClient<GhnService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(20);
});
builder.Services.AddSingleton<GmailService>();
builder.Services.AddSingleton<PasswordRecovery>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<PasswordRecovery>());
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;
var mailEnabled = builder.Configuration.GetValue<bool>("OrderMail:Enabled");
var testMailbox = builder.Configuration["OrderMail:TestEmail"]?.Trim();
var activation = builder.Configuration.GetValue<DateTimeOffset?>("OrderMail:AllVerifiedFromUtc")?.UtcDateTime;
if (mailEnabled && activation is null && string.IsNullOrWhiteSpace(testMailbox))
    throw new InvalidOperationException("Configure OrderMail:TestEmail or OrderMail:AllVerifiedFromUtc.");
// A fixed UTC cutoff survives restarts and excludes old pending messages.
var orderMailOptions = new OrderMailOptions(mailEnabled,
    activation.HasValue ? null : testMailbox, activation);
builder.Services.AddSingleton(orderMailOptions);
builder.Services.AddSingleton(new OrderRepository(connectionString, orderMailOptions));
if (mailEnabled) builder.Services.AddHostedService<OrderMailWorker>();
builder.Services.AddSingleton<EmailVerificationService>();
builder.Services.AddSingleton<EmailVerificationRepository>(serviceProvider =>
    new EmailVerificationRepository(
        connectionString,
        serviceProvider.GetRequiredService<EmailVerificationService>()
    )
);
var supportEnabled = builder.Configuration.GetValue<bool>("Support:Enabled");
if (supportEnabled) builder.Services.AddHostedService<SupportMailWorker>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("contact", (HttpContext ctx) =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(5), PermitLimit = 10, QueueLimit = 0
            }));
    options.AddPolicy("otp", (HttpContext ctx) =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(1),
                PermitLimit = 12,
                QueueLimit = 0
            }));
});
var app = builder.Build();
app.Services.GetRequiredService<EmailVerificationService>();
var passwordHasher = app.Services.GetRequiredService<IPasswordHasher<User>>();
var userRepository = new UserRepository(connectionString);
var wishlistRepository = new WishlistRepository(connectionString);
var addressRepository = new AddressRepository(connectionString);
var communityRepository = new CommunityRepository(connectionString);
var orderRepository = app.Services.GetRequiredService<OrderRepository>();
var shippingRepository =
    new ShippingRepository(connectionString);
var newsRepository = new NewsRepository(connectionString);
app.UseCors("FrontendPreview");
app.UseStaticFiles();
app.UseRateLimiter();
if (supportEnabled)
    app.MapPost("/api/contact", SupportApi.Submit)
        .WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(32768))
        .RequireRateLimiting("contact");

// =====================================================
// 1. DỮ LIỆU NẠP TỪ POSTGRESQL
// =====================================================

var users = new List<User>();
var developmentAdmin = await AdminBootstrap.EnsureDevelopmentAdminAsync(
    app.Configuration,
    app.Environment,
    passwordHasher,
    app.Lifetime.ApplicationStopping);
if (developmentAdmin is not null)
    users.Add(developmentAdmin);
if (await ArtistBootstrap.EnsureKairoAccountAsync(
        app.Configuration,
        app.Environment,
        passwordHasher,
        app.Lifetime.ApplicationStopping))
    app.Logger.LogWarning("Artist bootstrap is enabled; KAIRO account and community setup were applied.");
await adminRepository.EnsureCancelRequestColumnsAsync(app.Lifetime.ApplicationStopping);
if (string.Equals(Environment.GetEnvironmentVariable("OWNIVERSE_SEED_DASHBOARD_ORDERS"), "true", StringComparison.OrdinalIgnoreCase))
    await DashboardOrderSeedBootstrap.EnsureAsync(connectionString, app.Logger, app.Lifetime.ApplicationStopping);

var nextUserId = await userRepository.GetNextUserIdAsync(app.Lifetime.ApplicationStopping);

var artists = SeedData.CreateArtists();
var nextArtistId = artists.Max(a => a.Id) + 1;

var categories = SeedData.CreateCategories();
var nextCategoryId = categories.Max(c => c.Id) + 1;

var products = SeedData.CreateProducts();
var nextProductId = products.Max(p => p.Id) + 1;
var nextVariantId = products.SelectMany(p => p.Variants).Max(v => v.Id) + 1;

var carts = new Dictionary<int, List<CartItem>>();
var orders = new List<Order>();

// Theo DB: Artists 1:1 Communities; Users N:N Communities qua CommunityMembers.
var communities = artists.Select(a => new Community
{
    Id = a.Id,
    ArtistId = a.Id,
    Name = $"Cộng đồng {a.Name}",
    Description = a.Summary,
    Avatar = a.Avatar,
    Cover = a.Cover
}).ToList();
var communityMembers = new List<CommunityMember>();
var nextCommunityId = communities.Max(c => c.Id) + 1;

var passwordResetTokens = new List<PasswordResetToken>();

// Dữ liệu SQL là nguồn chuẩn; metadata không có cột tương ứng được giữ trong bảng ArtistApiData.
await database.CheckConnectionAsync();
var updatedArtistSocialLinks = await database.EnsureKairoAndRheaFacebookLinksAsync(
    app.Lifetime.ApplicationStopping);
if (updatedArtistSocialLinks > 0)
    app.Logger.LogInformation("Added Facebook links for KAIRO and RHEA while preserving other social links.");
await database.EnsureProductPromotionsAsync(app.Lifetime.ApplicationStopping);
await database.LoadAsync(
    users, artists, categories, products, communities, communityMembers,
    passwordResetTokens, carts, orders);

nextUserId = users.Select(user => user.Id).DefaultIfEmpty(0).Max() + 1;
nextArtistId = artists.Select(artist => artist.Id).DefaultIfEmpty(0).Max() + 1;
nextCategoryId = categories.Select(category => category.Id).DefaultIfEmpty(0).Max() + 1;
nextProductId = products.Select(product => product.Id).DefaultIfEmpty(0).Max() + 1;
nextVariantId = products.SelectMany(product => product.Variants).Select(variant => variant.Id).DefaultIfEmpty(0).Max() + 1;
nextCommunityId = communities.Select(community => community.Id).DefaultIfEmpty(0).Max() + 1;

// Database luôn chứa PasswordHash, không bao giờ trả mật khẩu ra ngoài.
foreach (var u in users)
    if (string.IsNullOrEmpty(u.Password))
        throw new InvalidOperationException($"Tài khoản {u.Email} không có PasswordHash hợp lệ.");

// TODO-DB: có thể giữ nguyên, hoặc đổi sang JWT / bảng Sessions
var sessions = new ConcurrentDictionary<string, SessionEntry>(); // token -> user and last activity
var sessionIdleTimeout = TimeSpan.FromMinutes(90);

// =====================================================
// 2. HÀM HỖ TRỢ
// =====================================================

IResult Msg(int status, string message) => Results.Json(new { message }, statusCode: status);

async Task<NewsArticleWriteDto?> BuildAdminNewsArticleAsync(
    AdminNewsArticleRequest req,
    AdminNewsArticleDto? existing,
    NewsRepository repository,
    HttpContext ctx)
{
    var categories = await repository.GetAdminCategoriesAsync(ctx.RequestAborted);
    var categoryId = req.CategoryId ?? existing?.CategoryId;
    if (categoryId is null || !categories.Any(category => category.Id == categoryId.Value))
        return null;

    var title = req.Title?.Trim() ?? existing?.Title?.Trim();
    var excerpt = req.Excerpt?.Trim() ?? existing?.Excerpt?.Trim();
    var content = req.Content?.Trim() ?? existing?.Content?.Trim();
    var status = req.Status?.Trim().ToLowerInvariant() ?? existing?.Status ?? "draft";
    if (string.IsNullOrWhiteSpace(title) || title.Length > 255 ||
        string.IsNullOrWhiteSpace(excerpt) || excerpt.Length > 500 ||
        string.IsNullOrWhiteSpace(content) ||
        status is not ("draft" or "published" or "archived"))
        return null;

    var slugSource = req.Slug?.Trim();
    var slug = string.IsNullOrWhiteSpace(slugSource)
        ? Slugify(title)
        : Slugify(slugSource);
    if (string.IsNullOrWhiteSpace(slug) || slug.Length > 255)
        return null;

    var authorName = req.AuthorName?.Trim();
    if (string.IsNullOrWhiteSpace(authorName))
        authorName = existing?.AuthorName?.Trim();
    if (string.IsNullOrWhiteSpace(authorName))
        authorName = "Owniverse";
    if (authorName.Length > 100)
        return null;

    var readingMinutes = req.ReadingMinutes ?? existing?.ReadingMinutes;
    if (readingMinutes is <= 0)
        readingMinutes = null;

    var publishedAt = req.PublishedAt;
    if (status == "published")
    {
        publishedAt ??= existing?.PublishedAt ?? DateTime.UtcNow;
        if (publishedAt.Value.Kind == DateTimeKind.Unspecified)
            publishedAt = DateTime.SpecifyKind(publishedAt.Value, DateTimeKind.Utc);
    }
    else
    {
        publishedAt = null;
    }

    string? nullIfBlank(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    var thumbnailUrl = req.ThumbnailUrl is null ? existing?.ThumbnailUrl : req.ThumbnailUrl;
    var thumbnailAlt = req.ThumbnailAlt is null ? existing?.ThumbnailAlt : req.ThumbnailAlt;
    var coverUrl = req.CoverUrl is null ? existing?.CoverUrl : req.CoverUrl;
    var coverAlt = req.CoverAlt is null ? existing?.CoverAlt : req.CoverAlt;

    return new NewsArticleWriteDto(
        (short)categoryId.Value,
        title,
        slug,
        excerpt,
        content,
        nullIfBlank(thumbnailUrl),
        nullIfBlank(thumbnailAlt),
        nullIfBlank(coverUrl),
        nullIfBlank(coverAlt),
        authorName,
        readingMinutes,
        status,
        publishedAt);
}

string NormalizeEmail(string? email) => (email ?? "").Trim().ToLowerInvariant();

bool IsValidEmail(string email) =>
    System.Text.RegularExpressions.Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$");

bool IsValidRole(string role) =>
    role == Roles.Customer || role == Roles.Artist || role == Roles.Admin;

// Bỏ dấu tiếng Việt, đổi thành chữ thường: "Áo Thun" -> "ao thun" (dùng để tìm kiếm)
string Fold(string? text)
{
    var normalized = (text ?? "").Trim().ToLowerInvariant().Replace('đ', 'd')
        .Normalize(System.Text.NormalizationForm.FormD);
    var builder2 = new System.Text.StringBuilder();
    foreach (var ch in normalized)
    {
        if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(ch) != System.Globalization.UnicodeCategory.NonSpacingMark)
            builder2.Append(ch);
    }
    return builder2.ToString();
}

// "Mira Official" -> "mira-official", "Áo thun" -> "ao-thun"
string Slugify(string? text) =>
    System.Text.RegularExpressions.Regex.Replace(Fold(text), "[^a-z0-9]+", "-").Trim('-');

bool IsAllowedArtistImageReference(string? value)
{
    if (string.IsNullOrWhiteSpace(value)) return true;
    if (System.Text.RegularExpressions.Regex.IsMatch(value, @"^[a-zA-Z][a-zA-Z0-9+.-]*:"))
        return Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;
    return !value.StartsWith("//", StringComparison.Ordinal)
        && value[0] != '\\'
        && !value.Contains('\0');
}

// Slug không được trùng với đường dẫn đặc biệt (/api/artists/me) hoặc là số (vì số được hiểu là id)
bool IsReservedSlug(string slug) => slug == "me" || int.TryParse(slug, out _);

// Frontend gửi token qua header:  Authorization: Bearer <token>
string GetToken(HttpContext ctx)
{
    var authorization = ctx.Request.Headers.Authorization.ToString();
    return authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
        ? authorization[7..].Trim() : "";
}


// Không để reset-token trong response.
void InvalidateResetTokens(int userId)
{
    foreach (var t in passwordResetTokens.Where(t => t.UserId == userId && t.UsedAt is null))
        t.UsedAt = DateTime.UtcNow;
}

Community? CommunityForArtist(int artistId) => communities.FirstOrDefault(c => c.ArtistId == artistId);

// Khóa cùng lúc các thay đổi đối với các collection dùng bởi API handlers.
var dataLock = new object();

void CacheUser(User user)
{
    lock (dataLock)
    {
        var index = users.FindIndex(existing => existing.Id == user.Id);
        if (index < 0) users.Add(user);
        else users[index] = user;
    }
}

// Lấy người dùng đang đăng nhập (null nếu chưa đăng nhập hoặc tài khoản đã bị khóa/xóa)
User? GetCurrentUser(HttpContext ctx)
{
    var token = GetToken(ctx);
    if (!TryGetActiveSession(token, out var userId)) return null;

    var user = users.FirstOrDefault(u => u.Id == userId); // TODO-DB: SELECT * FROM Users WHERE Id = @id
    if (user is null || user.Status != "active")
    {
        sessions.TryRemove(token, out _);
        return null;
    }
    return user;
}

async Task<User?> GetCurrentUserFromDatabaseAsync(HttpContext ctx)
{
    var token = GetToken(ctx);
    if (!TryGetActiveSession(token, out var userId)) return null;

    var user = await userRepository.FindByIdAsync(userId, ctx.RequestAborted);
    if (user is null || user.Status != "active")
    {
        sessions.TryRemove(token, out _);
        return null;
    }

    CacheUser(user);
    return user;
}

bool TryGetActiveSession(string token, out int userId)
{
    userId = 0;
    while (sessions.TryGetValue(token, out var session))
    {
        var now = DateTime.UtcNow;
        if (now - session.LastActivityUtc >= sessionIdleTimeout)
        {
            sessions.TryRemove(token, out _);
            return false;
        }

        var touched = session with { LastActivityUtc = now };
        if (sessions.TryUpdate(token, touched, session))
        {
            userId = session.UserId;
            return true;
        }
    }
    return false;
}

// Kiểm tra quyền. Trả về lỗi (401/403) nếu không đủ quyền, trả về null nếu hợp lệ.
// Cách dùng:  if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
IResult? CheckRole(HttpContext ctx, params string[] allowedRoles)
{
    var user = GetCurrentUser(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (!allowedRoles.Any(r => r == user.Role)) return Msg(403, "Bạn không có quyền thực hiện thao tác này");
    return null;
}

// Hủy tất cả phiên đăng nhập của một tài khoản (khi khóa, xóa, admin đặt lại mật khẩu)
void RemoveSessionsOf(int userId)
{
    foreach (var item in sessions.Where(s => s.Value.UserId == userId).ToList())
        sessions.TryRemove(item.Key, out _);
}

// Hồ sơ nghệ sĩ gắn với tài khoản đang đăng nhập (null nếu không có) - truy vấn trực tiếp PostgreSQL
async Task<Artist?> GetMyArtist(HttpContext ctx)
{
    var user = GetCurrentUser(ctx);
    if (user is null) return null;

    var jsonOptions = new JsonSerializerOptions(JsonSerializerDefaults.Web);

    await using var conn = new Npgsql.NpgsqlConnection(connectionString);
    await conn.OpenAsync(ctx.RequestAborted);

    var row = await conn.QuerySingleOrDefaultAsync<dynamic>(new CommandDefinition(
        """
        SELECT a."artistid" AS Id, a."userid" AS UserId, a."slug" AS Slug, a."name" AS Name,
               COALESCE(a."style", '') AS Genre, COALESCE(a."bio", '') AS Description,
               COALESCE(a."coverurl", '') AS Cover, COALESCE(a."avatarurl", '') AS Avatar,
               LOWER(a."status") AS Status,
               d."datajson" AS DataJson, a."profiledatajson" AS ProfileDataJson
        FROM public.artists a
        LEFT JOIN public.artistapidata d ON d."artistid" = a."artistid"
        WHERE a."userid" = @UserId
        """, new { UserId = user.Id }, cancellationToken: ctx.RequestAborted));

    if (row is null) return null;

    var artist = new Artist();
    string? json = row.DataJson ?? row.ProfileDataJson;
    if (json is not null)
    {
        try { artist = JsonSerializer.Deserialize<Artist>(json, jsonOptions) ?? artist; }
        catch { /* keep defaults */ }
    }

    artist.Id = row.Id;
    artist.UserId = row.UserId;
    artist.Slug = row.Slug;
    artist.Name = row.Name;
    artist.Genre = row.Genre;
    artist.Description = row.Description;
    artist.Cover = row.Cover;
    artist.Avatar = row.Avatar;
    artist.Status = row.Status;

    var events = await conn.QueryAsync<ArtistActivity>(new CommandDefinition(
        """
        SELECT "title" AS Title, "type" AS Type, "datelabel" AS Date,
               "status" AS Status, "description" AS Description
        FROM public.artistevents
        WHERE "artistid" = @ArtistId
        ORDER BY "sortorder", "eventid"
        """, new { ArtistId = artist.Id }, cancellationToken: ctx.RequestAborted));
    artist.Activities = events.ToList();

    return artist;
}

// Không bao giờ trả mật khẩu về cho frontend
object PublicUser(User u)
{
    // TODO-DB: SELECT Id, Slug FROM Artists WHERE UserId = @userId
    var linked = artists.FirstOrDefault(a => a.UserId == u.Id);
    return new
    {
        u.Id,
        u.FullName,
        u.Email,
        u.Username,
        u.Phone,
        u.Address,
        u.Role,
        u.Status,
        u.CreatedAt,
        ArtistId = linked?.Id,       // có giá trị khi tài khoản là nghệ sĩ
        ArtistSlug = linked?.Slug,
    };
}

// Phòng khi frontend gửi thiếu/null các phần con của nghệ sĩ
void FillMissing(Artist a)
{
    a.Social ??= new SocialLinks();
    a.Promotion ??= new Promotion();
    a.Information ??= new List<TimelineItem>();
    a.Activities ??= new List<ArtistActivity>();
    a.MusicVideos ??= new List<MusicVideo>();
    a.Photos ??= new List<string>();
}

bool HasArtistCardContent(Artist artist) =>
    !string.IsNullOrWhiteSpace(artist.Photo) &&
    !string.IsNullOrWhiteSpace(artist.Summary);

// Sản phẩm kèm tên nghệ sĩ, tên danh mục và tổng tồn kho (cho trang quản trị)
object ProductView(Product p)
{
    // TODO-DB: JOIN Artists, Categories, ProductVariants
    return new
    {
        p.Id,
        p.Name,
        p.Description,
        p.Price,
        p.ArtistId,
        ArtistName = artists.FirstOrDefault(a => a.Id == p.ArtistId)?.Name,
        p.CategoryId,
        CategoryName = categories.FirstOrDefault(c => c.Id == p.CategoryId)?.Name,
        p.Image,
        p.Images,
        p.Status,
        TotalStock = p.Variants.Sum(v => v.Stock),
        p.Variants,
    };
}

object PublicProductView(Product p) => new
{
    p.Id,
    CatalogId = p.CatalogId,
    p.Name,
    p.Description,
    Price = SalePrice(p),
    OriginalPrice = p.Price,
    p.DiscountPercent,
    p.ArtistId,
    Artist = artists.FirstOrDefault(a => a.Id == p.ArtistId)?.Name ?? "",
    p.CategoryId,
    Category = categories.FirstOrDefault(c => c.Id == p.CategoryId)?.Slug ?? "",
    p.Image,
    p.Images,
    Stock = p.Variants.Sum(v => v.Stock),
    Variants = p.Variants.Select(v => new { v.Id, v.Sku, v.Name, v.Stock }),
};

int SalePrice(Product product) =>
    product.DiscountPercent > 0
        ? (int)decimal.Round(product.Price * (100m - product.DiscountPercent) / 100m, 0, MidpointRounding.AwayFromZero)
        : product.Price;

string OrderStatusLabel(string status) => status switch
{
    "Pending" => "Chờ xác nhận",
    "Confirmed" => "Đã xác nhận",
    "Processing" => "Đang chuẩn bị",
    "Shipping" => "Đang giao",
    "Delivered" => "Đã giao",
    "Cancelled" => "Đã hủy",
    _ => status,
};

object CartView(List<CartItem> cart)
{
    var items = cart.Select(item =>
    {
        var product = products.First(p => p.Variants.Any(v => v.Id == item.VariantId));
        var variant = product.Variants.First(v => v.Id == item.VariantId);
        return new
        {
            productId = product.Id,
            variantId = variant.Id,
            productName = product.Name,
            artist = artists.FirstOrDefault(a => a.Id == product.ArtistId)?.Name ?? "",
            category = categories.FirstOrDefault(c => c.Id == product.CategoryId)?.Slug ?? "",
            image = product.Image,
            sku = variant.Sku,
            variantName = variant.Name,
            unitPrice = SalePrice(product),
            quantity = item.Quantity,
            stock = variant.Stock,
            lineTotal = (decimal)SalePrice(product) * item.Quantity,
        };
    }).ToList();

    return new
    {
        items,
        totalQuantity = items.Sum(item => item.quantity),
        subtotal = items.Sum(item => item.lineTotal),
    };
}

object OrderView(Order order) => new
{
    order.Id,
    order.Code,
    order.CouponId,
    order.ReceiverName,
    order.ReceiverPhone,
    order.ShippingAddress,
    order.Note,
    Subtotal = order.Items.Sum(item => item.UnitPrice * item.Quantity),
    order.DiscountAmount,
    order.ShippingFee,
    order.TotalAmount,
    order.Status,
    StatusLabel = OrderStatusLabel(order.Status),
    order.CreatedAt,
    order.CancelRequestedAt,
    order.CancelReason,
    Items = order.Items.Select(item => new
    {
        item.VariantId,
        item.ProductName,
        item.Sku,
        item.Size,
        item.Color,
        item.UnitPrice,
        item.Quantity,
        LineTotal = (decimal)item.UnitPrice * item.Quantity,
    }),
};

// Kiểm tra rồi áp dụng dữ liệu sản phẩm (dùng cho cả thêm và sửa).
// Khi thêm (isCreate = true): bắt buộc có tên, giá, nghệ sĩ, danh mục.
// Khi sửa: chỉ kiểm tra và sửa những trường có gửi lên. Trả về lỗi hoặc null nếu thành công.
IResult? ApplyProduct(Product p, ProductRequest req, bool isCreate)
{
    // ----- Kiểm tra (chưa sửa gì) -----
    if ((isCreate || req.Name is not null) && string.IsNullOrWhiteSpace(req.Name))
        return Msg(400, "Vui lòng nhập tên sản phẩm");
    if ((isCreate || req.Price is not null) && (req.Price is null || req.Price <= 0))
        return Msg(400, "Giá sản phẩm phải lớn hơn 0");
    if ((isCreate || req.ArtistId is not null) &&
        !artists.Any(a => a.Id == req.ArtistId && a.UserId is not null))
        return Msg(400, "Nghệ sĩ không tồn tại hoặc chưa liên kết tài khoản");
    if ((isCreate || req.CategoryId is not null) && !categories.Any(c => c.Id == req.CategoryId))
        return Msg(400, "Danh mục không tồn tại");
    if (req.Status is not null && req.Status != "active" && req.Status != "hidden")
        return Msg(400, "Trạng thái không hợp lệ (active hoặc hidden)");

    // ----- Áp dụng -----
    if (req.Name is not null) p.Name = req.Name.Trim();
    if (req.Description is not null) p.Description = req.Description;
    if (req.Price is not null) p.Price = req.Price.Value;
    if (req.ArtistId is not null) p.ArtistId = req.ArtistId.Value;
    if (req.CategoryId is not null) p.CategoryId = req.CategoryId.Value;
    if (req.Status is not null) p.Status = req.Status;
    if (req.Images is not null)
        p.Images = req.Images.Where(i => !string.IsNullOrWhiteSpace(i)).Select(i => i.Trim()).ToList();
    if (req.Image is not null) p.Image = req.Image.Trim();
    if (string.IsNullOrEmpty(p.Image)) p.Image = p.Images.FirstOrDefault() ?? "";
    return null;
}

// Thêm một biến thể vào sản phẩm. Trả về lỗi hoặc null nếu thành công.
// SKU để trống thì tự đặt; SKU không được trùng với bất kỳ biến thể nào khác.
IResult? AddVariant(Product p, VariantRequest vr)
{
    var stock = vr.Stock ?? 0;
    if (stock < 0) return Msg(400, "Tồn kho không được âm");

    var sku = (vr.Sku ?? "").Trim();
    if (sku == "") sku = "SKU-" + p.Id + "-" + nextVariantId;

    // TODO-DB: SKU nên có ràng buộc UNIQUE trong bảng ProductVariants
    if (products.Any(x => x.Variants.Any(v => v.Sku.Equals(sku, StringComparison.OrdinalIgnoreCase))))
        return Msg(409, "SKU '" + sku + "' đã tồn tại");

    p.Variants.Add(new ProductVariant
    {
        Id = nextVariantId++,
        Sku = sku,
        Name = string.IsNullOrWhiteSpace(vr.Name) ? "Mặc định" : vr.Name.Trim(),
        Stock = stock,
    });
    return null;
}

// =====================================================
// 3. TÀI KHOẢN
//
// POST /api/auth/register      - Đăng ký tài khoản khách hàng (mã hóa mật khẩu, lưu vào SQL)
// POST /api/auth/login         - Đăng nhập (khách hàng / nghệ sĩ / admin dùng chung), trả về token
// POST /api/auth/forgot-password - Gửi link reset mật khẩu (chỉ demo: in ra console nếu Development)
// POST /api/auth/reset-password- Đặt lại mật khẩu từ token
// POST /api/auth/logout        - Hủy phiên hiện tại
// GET  /api/auth/me            - Xem hồ sơ cá nhân (alias của /api/users/me)
// GET  /api/users/me           - Xem hồ sơ cá nhân (cần đăng nhập)
// GET  /api/users/me/orders    - Xem đơn hàng của mình
// GET  /api/users/me/addresses - Xem địa chỉ của mình
// PUT  /api/users/me           - Cập nhật họ tên / email / điện thoại
// PUT  /api/users/me/password  - Đổi mật khẩu (cần mật khẩu cũ)
// =====================================================

// Đăng ký (luôn tạo tài khoản khách hàng)
async Task<bool> SendRegistrationCodeAsync(
    User user,
    string code)
{
    try
    {
        app.Logger.LogInformation(
            "[OTP] Bat dau gui email cho UserId {UserId}",
            user.Id);

        using var timeout =
            CancellationTokenSource.CreateLinkedTokenSource(
                app.Lifetime.ApplicationStopping);

        timeout.CancelAfter(TimeSpan.FromSeconds(30));

        var mail = app.Services
            .GetRequiredService<GmailService>();

        app.Logger.LogInformation(
            "[OTP] Da khoi tao GmailService");

        var messageId = await mail.SendVerificationOtpAsync(
            user.Email,
            user.FullName,
            code,
            timeout.Token
        );

        app.Logger.LogInformation(
            "[OTP] Gmail API gui thanh cong. MessageId: {MessageId}",
            messageId);

        return true;
    }
    catch (Google.GoogleApiException ex)
    {
        app.Logger.LogError(
            "[OTP] Gmail API error: {Status} - {Reason}",
            ex.HttpStatusCode,
            ex.Error?.Errors?.FirstOrDefault()?.Reason);

        return false;
    }
    catch (Google.Apis.Auth.OAuth2.Responses.TokenResponseException ex)
    {
        app.Logger.LogError(
            "[OTP] OAuth error: {Error}",
            ex.Error?.Error);

        return false;
    }
    catch (Exception ex)
    {
        app.Logger.LogError(
            "[OTP] Exception: {Type} - Inner: {Inner}",
            ex.GetType().Name,
            ex.InnerException?.GetType().Name);

        return false;
    }
}

app.MapPost("/api/auth/register", async (RegisterRequest req, HttpContext ctx,
    EmailVerificationRepository codes) =>
{
    var email = NormalizeEmail(req.Email);
    var fullName = req.FullName?.Trim() ?? "";
    var username = req.Username?.Trim() ?? "";
    var phone = req.Phone?.Trim() ?? "";

    if (string.IsNullOrWhiteSpace(fullName) || email == "" || string.IsNullOrEmpty(req.Password) || string.IsNullOrWhiteSpace(username))
        return Msg(400, "Vui lòng nhập đầy đủ tên tài khoản, họ tên, email và mật khẩu");
    if (!IsValidEmail(email))
        return Msg(400, "Email không hợp lệ");
    if (req.Password.Length < 8)
        return Msg(400, "Mật khẩu tối thiểu 8 ký tự");
    if (username.Length < 3)
        return Msg(400, "Tên tài khoản cần có ít nhất 3 ký tự");
    if (!System.Text.RegularExpressions.Regex.IsMatch(username, @"^[A-Za-z0-9._-]+$"))
        return Msg(400, "Tên tài khoản chỉ được chứa chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang");
    if (email.Length > 255 || fullName.Length > 100 || username.Length > 50 || phone.Length > 20)
        return Msg(400, "Email, họ tên, tên tài khoản hoặc số điện thoại vượt quá độ dài cho phép");

    var newUser = new User
    {
        FullName = fullName,
        Email = email,
        Username = username,
        Phone = phone,
        Role = Roles.Customer,
        Status = "active",
    };
    newUser.Password = passwordHasher.HashPassword(newUser, req.Password);
    ctx.Items["SkipApiStateSave"] = true;
    string otp;

    try
    {
        otp = await userRepository.CreateCustomerAsync(newUser, codes, ctx.RequestAborted);
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, ex.ConstraintName == "ux_users_username_normalized"
            ? "Tên đăng nhập đã được sử dụng"
            : "Email đã được sử dụng");
    }

    nextUserId = Math.Max(nextUserId, newUser.Id + 1);
    CacheUser(newUser);

    var sent = await SendRegistrationCodeAsync(newUser, otp);
    return Results.Json(new
    {
        user = PublicUser(newUser),
        requiresVerification = true,
        emailSent = sent,
        message = sent ? "Kiểm tra email để lấy mã OTP."
            : "Tài khoản đang chờ xác thực. Hãy yêu cầu gửi lại mã sau 60 giây."
    }, statusCode: 201);
}).RequireRateLimiting("otp");

app.MapPost("/api/auth/verify-email", async Task<IResult> (
    RegistrationCodeInput req, HttpContext ctx, EmailVerificationRepository codes) =>
{
    ctx.Items["SkipApiStateSave"] = true;
    var email = NormalizeEmail(req.Email);
    var ct = ctx.RequestAborted;
    if (email.Length > 255 || !IsValidEmail(email) || req.Otp is not { Length: 6 } otp ||
        !otp.All(char.IsAsciiDigit))
        return Msg(400, "Nhập email và mã OTP gồm 6 chữ số.");
    var user = await userRepository.FindByEmailAsync(email, ct);
    if (user is null || !await codes.VerifyAsync(user.Id, email, otp, ct))
        return Msg(400, "Mã không hợp lệ hoặc đã hết hạn.");
    return Results.Ok(new { message = "Đã xác thực email. Bạn có thể đăng nhập." });
}).RequireRateLimiting("otp");

app.MapPost("/api/auth/resend-otp", async Task<IResult> (
    RegistrationCodeInput req, HttpContext ctx, EmailVerificationRepository codes) =>
{
    ctx.Items["SkipApiStateSave"] = true;
    var email = NormalizeEmail(req.Email);
    if (email.Length > 255 || !IsValidEmail(email)) return Msg(400, "Email không hợp lệ.");
    var ct = ctx.RequestAborted;
    var user = await userRepository.FindByEmailAsync(email, ct);
    if (user is not null)
    {
        var code = await codes.IssueAsync(user.Id, email, ct);
        if (code is not null) await SendRegistrationCodeAsync(user, code);
    }
    return Results.Ok(new { message = "Nếu tài khoản đang chờ xác thực và đủ thời gian gửi lại, hãy kiểm tra email." });
}).RequireRateLimiting("otp");

// Đăng nhập (khách hàng, nghệ sĩ và admin dùng chung API này; xem user.role trong kết quả)
app.MapPost("/api/auth/login", async (LoginRequest req, HttpContext ctx) =>
{
    var email = NormalizeEmail(req.Email);

    var user = await userRepository.FindByEmailAsync(email, app.Lifetime.ApplicationStopping);
    var verified = false;
    if (user is not null && req.Password is not null)
    {
        try
        {
            verified = passwordHasher.VerifyHashedPassword(user, user.Password, req.Password)
                != PasswordVerificationResult.Failed;
        }
        catch (FormatException)
        {
            // Random locked-import markers are not ASP.NET Identity password hashes.
        }
    }
    if (!verified || user is null)
        return Msg(401, "Sai email hoặc mật khẩu");
    if (user.Status != "active")
        return Msg(403, "Tài khoản bị khóa");

    if (await userRepository.RequiresVerificationAsync(user.Id, app.Lifetime.ApplicationStopping))
        return Results.Json(new
        {
            code = "EMAIL_NOT_VERIFIED",
            message = "Vui lòng xác thực email trước khi đăng nhập."
        }, statusCode: 403);
    // Đăng nhập chỉ tạo session, không cần lưu toàn bộ dữ liệu
    ctx.Items["SkipApiStateSave"] = true;

    CacheUser(user);
    var token = Guid.NewGuid().ToString();
    sessions[token] = new SessionEntry(user.Id, DateTime.UtcNow);

    return Results.Ok(new { message = "Đăng nhập thành công", token, user = PublicUser(user) });
});

// Quên mật khẩu: cố ý trả cùng thông báo dù email tồn tại hay không (chống dò tài khoản).
app.MapPost("/api/auth/forgot-password", IResult (ForgotPasswordRequest req, HttpContext ctx,
    PasswordRecovery recovery) =>
{
    ctx.Items["SkipApiStateSave"] = true;
    var email = NormalizeEmail(req.Email);
    if (email.Length > 255 || !IsValidEmail(email)) return Msg(400, "Email không hợp lệ.");
    if (!recovery.Queue(email)) return Msg(503, "Hệ thống đang bận. Vui lòng thử lại sau.");
    return Msg(200, "Nếu tài khoản đủ điều kiện, bạn sẽ nhận được email trong ít phút. Hãy kiểm tra cả thư rác.");
}).RequireRateLimiting("otp");

app.MapPost("/api/auth/reset-password", async Task<IResult> (ResetPasswordRequest req,
    HttpContext ctx, PasswordRecovery recovery) =>
{
    ctx.Items["SkipApiStateSave"] = true;
    if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length is < 8 or > 256)
        return Msg(400, "Mật khẩu phải có từ 8 đến 256 ký tự.");
    var changed = await recovery.RedeemAsync(req.Token ?? "", req.NewPassword, ctx.RequestAborted);
    if (changed is null) return Msg(400, "Liên kết đã hết hạn hoặc không hợp lệ. Hãy yêu cầu thư mới.");
    lock (dataLock)
    {
        var cached = users.FirstOrDefault(u => u.Id == changed.Id);
        if (cached is not null) cached.Password = changed.Password;
        RemoveSessionsOf(changed.Id);
    }
    return Msg(200, "Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.");
}).RequireRateLimiting("otp");

// Đăng xuất
app.MapPost("/api/auth/logout", IResult (HttpContext ctx) =>
{
    if (GetCurrentUser(ctx) is null) return Msg(401, "Bạn chưa đăng nhập");
    sessions.TryRemove(GetToken(ctx), out _);
    return Msg(200, "Đăng xuất thành công");
});

// Xem thông tin cá nhân. Giữ route cũ và thêm alias dưới auth.
async Task<IResult> GetMe(HttpContext ctx)
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(PublicUser(user));
}
app.MapGet("/api/auth/me", (Delegate)GetMe);
app.MapGet("/api/users/me", (Delegate)GetMe);

app.MapGet("/api/users/me/orders", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(await userRepository.GetAccountOrdersAsync(user.Id, ctx.RequestAborted));
});

app.MapGet("/api/users/me/addresses", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(await userRepository.GetAccountAddressesAsync(user.Id, ctx.RequestAborted));
});

// =====================================================
// QUẢN LÝ SỔ ĐỊA CHỈ KHÁCH HÀNG
// =====================================================

// Chuẩn hóa dữ liệu trước khi lưu
AddressRequest NormalizeAddressRequest(AddressRequest req)
{
    return req with
    {
        ReceiverName = req.ReceiverName?.Trim() ?? "",
        ReceiverPhone = req.ReceiverPhone?.Trim() ?? "",
        AddressLine = req.AddressLine?.Trim() ?? "",
        Ward = string.IsNullOrWhiteSpace(req.Ward)
            ? null : req.Ward.Trim(),
        District = string.IsNullOrWhiteSpace(req.District)
            ? null : req.District.Trim(),
        City = req.City?.Trim() ?? ""
    };
}

// Kiểm tra dữ liệu theo cấu trúc database
string? ValidateAddressRequest(AddressRequest req)
{
    if (string.IsNullOrWhiteSpace(req.ReceiverName) ||
        req.ReceiverName.Length is < 2 or > 100)
        return "Tên người nhận phải từ 2 đến 100 ký tự.";

    if (!System.Text.RegularExpressions.Regex.IsMatch(
        req.ReceiverPhone ?? "",
        @"^[0-9+()\-\s]{8,20}$") ||
        (req.ReceiverPhone ?? "").Count(char.IsDigit) < 8)
        return "Số điện thoại người nhận không hợp lệ.";

    if (string.IsNullOrWhiteSpace(req.AddressLine) ||
        req.AddressLine.Length is < 5 or > 255)
        return "Địa chỉ cụ thể phải từ 5 đến 255 ký tự.";

    if (string.IsNullOrWhiteSpace(req.City) ||
        req.City.Length > 100)
        return "Vui lòng nhập tỉnh hoặc thành phố hợp lệ.";

    if ((req.Ward?.Length ?? 0) > 100)
        return "Tên phường/xã không được vượt quá 100 ký tự.";

    if ((req.District?.Length ?? 0) > 100)
        return "Tên quận/huyện không được vượt quá 100 ký tự.";

    return null;
}

// -----------------------------------------------------
// 1. THÊM ĐỊA CHỈ MỚI
// -----------------------------------------------------

app.MapPost("/api/users/me/addresses",
    async Task<IResult> (HttpContext ctx, AddressRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(
        user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    req = NormalizeAddressRequest(req);

    var error = ValidateAddressRequest(req);

    if (error is not null)
        return Msg(400, error);

    var addressId = await addressRepository.CreateAsync(
        user.Id,
        req,
        ctx.RequestAborted);

    ctx.Items["SkipApiStateSave"] = true;

    return Results.Ok(new
    {
        message = "Đã thêm địa chỉ nhận hàng.",
        addressId
    });
});

// -----------------------------------------------------
// 2. CHỈNH SỬA ĐỊA CHỈ
// -----------------------------------------------------

app.MapPut("/api/users/me/addresses/{id:int}",
    async Task<IResult> (
        int id,
        HttpContext ctx,
        AddressRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(
        user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    req = NormalizeAddressRequest(req);

    var error = ValidateAddressRequest(req);

    if (error is not null)
        return Msg(400, error);

    var updated = await addressRepository.UpdateAsync(
        user.Id,
        id,
        req,
        ctx.RequestAborted);

    if (!updated)
        return Msg(404, "Không tìm thấy địa chỉ.");

    ctx.Items["SkipApiStateSave"] = true;

    return Results.Ok(new
    {
        message = "Đã cập nhật địa chỉ nhận hàng."
    });
});

// -----------------------------------------------------
// 3. XÓA ĐỊA CHỈ
// -----------------------------------------------------

app.MapDelete("/api/users/me/addresses/{id:int}",
    async Task<IResult> (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(
        user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    var deleted = await addressRepository.DeleteAsync(
        user.Id,
        id,
        ctx.RequestAborted);

    if (!deleted)
        return Msg(404, "Không tìm thấy địa chỉ.");

    ctx.Items["SkipApiStateSave"] = true;

    return Results.Ok(new
    {
        message = "Đã xóa địa chỉ nhận hàng."
    });
});

// -----------------------------------------------------
// 4. ĐẶT ĐỊA CHỈ MẶC ĐỊNH
// -----------------------------------------------------

app.MapPatch("/api/users/me/addresses/{id:int}/default",
    async Task<IResult> (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(
        user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    var updated = await addressRepository.SetDefaultAsync(
        user.Id,
        id,
        ctx.RequestAborted);

    if (!updated)
        return Msg(404, "Không tìm thấy địa chỉ.");

    ctx.Items["SkipApiStateSave"] = true;

    return Results.Ok(new
    {
        message = "Đã đặt địa chỉ nhận hàng mặc định"
    });
});

// =====================================================
// QUẢN LÝ SẢN PHẨM YÊU THÍCH - WISHLIST
// =====================================================

// Lấy danh sách sản phẩm yêu thích
app.MapGet("/api/users/me/wishlist",
    async Task<IResult> (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    var productIds = await wishlistRepository.GetAsync(
        user.Id,
        ctx.RequestAborted);

    return Results.Ok(new
    {
        productIds,
        productIdFormat = "catalog",
        total = productIds.Count
    });
});

// Thêm sản phẩm vào danh sách yêu thích
app.MapPost("/api/users/me/wishlist/{productId:int}",
    async Task<IResult> (int productId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    var exists = await wishlistRepository.ProductExistsAsync(
        productId,
        ctx.RequestAborted);

    if (!exists)
        return Msg(404, "Sản phẩm không tồn tại");

    await wishlistRepository.AddAsync(
        user.Id,
        productId,
        ctx.RequestAborted);

    ctx.Items["SkipApiStateSave"] = true;


    return Results.Ok(new
    {
        message = "Đã thêm vào danh sách yêu thích",
        productId,
        isFavorite = true
    });
});

// Xóa sản phẩm khỏi danh sách yêu thích
app.MapDelete("/api/users/me/wishlist/{productId:int}",
    async Task<IResult> (int productId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);

    if (user is null)
        return Msg(401, "Bạn chưa đăng nhập");

    if (!string.Equals(user.Role, "Customer",
        StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Chức năng dành cho khách hàng");

    await wishlistRepository.RemoveAsync(
        user.Id,
        productId,
        ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;


    return Results.Ok(new
    {
        message = "Đã xóa khỏi danh sách yêu thích",
        productId,
        isFavorite = false
    });
});

// Cập nhật thông tin cá nhân của User trong SQL.
app.MapPut("/api/users/me", async (HttpContext ctx, UpdateProfileRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");

    var fullName = req.FullName?.Trim() ?? user.FullName;
    var email = req.Email is null ? user.Email : NormalizeEmail(req.Email);
    var phone = req.Phone?.Trim() ?? user.Phone;
    var username = req.Username?.Trim() ?? user.Username;
    if (string.IsNullOrWhiteSpace(fullName)) return Msg(400, "Họ tên không được để trống");
    if (!IsValidEmail(email)) return Msg(400, "Email không hợp lệ");
    if (email.Length > 255 || fullName.Length > 100 || phone.Length > 20 || username.Length > 50)
        return Msg(400, "Email, họ tên hoặc số điện thoại vượt quá độ dài cho phép");
    if (req.Username is not null &&
        (username.Length < 3 || !System.Text.RegularExpressions.Regex.IsMatch(username, @"^[A-Za-z0-9._-]+$")))
        return Msg(400, "Tên đăng nhập cần có 3–50 ký tự gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang");

    try
    {
        var updatedUser = await userRepository.UpdateProfileAsync(
            user.Id, fullName, email, phone, username, ctx.RequestAborted);

        if (updatedUser is null)
            return Msg(401, "Bạn chưa đăng nhập");

        CacheUser(updatedUser);

        // Dữ liệu hồ sơ đã được lưu trực tiếp vào PostgreSQL.
        // Không cần lưu lại toàn bộ trạng thái database.
        ctx.Items["SkipApiStateSave"] = true;

        return Results.Ok(new
        {
            message = "Cập nhật thành công",
            user = PublicUser(updatedUser)
        });
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, ex.ConstraintName == "ux_users_username_normalized"
            ? "Tên đăng nhập đã được sử dụng"
            : "Email đã được sử dụng");
    }
});

// Đổi mật khẩu và lưu hash mới trong SQL.
app.MapPut("/api/users/me/password", async (HttpContext ctx, ChangePasswordRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");

    var oldPasswordValid = false;
    if (req.OldPassword is not null)
    {
        try
        {
            oldPasswordValid = passwordHasher.VerifyHashedPassword(user, user.Password, req.OldPassword)
                != PasswordVerificationResult.Failed;
        }
        catch (FormatException)
        {
            // Malformed random import markers can never verify as passwords.
        }
    }
    if (!oldPasswordValid)
        return Msg(400, "Mật khẩu hiện tại không đúng");
    if (string.IsNullOrEmpty(req.NewPassword) || req.NewPassword.Length < 8)
        return Msg(400, "Mật khẩu mới tối thiểu 8 ký tự");

    var newPasswordHash = passwordHasher.HashPassword(user, req.NewPassword);
    if (!await userRepository.UpdatePasswordHashAsync(user.Id, newPasswordHash, ctx.RequestAborted))
        return Msg(401, "Bạn chưa đăng nhập");

    ctx.Items["SkipApiStateSave"] = true;
    user.Password = newPasswordHash;
    CacheUser(user);
    InvalidateResetTokens(user.Id);
    RemoveSessionsOf(user.Id);
    return Msg(200, "Đổi mật khẩu thành công, vui lòng đăng nhập lại");
});

app.MapPost("/api/uploads/images", async (HttpContext ctx, IFormFile file) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (user.Role is not (Roles.Artist or Roles.Admin)) return Msg(403, "Chỉ Artist được tải ảnh lên");
    if (file is null || file.Length == 0) return Msg(400, "Vui lòng chọn ảnh");
    if (file.Length > 5 * 1024 * 1024) return Msg(400, "Ảnh tối đa 5 MB");
    var signature = new byte[12];
    await using (var stream = file.OpenReadStream()) _ = await stream.ReadAsync(signature, ctx.RequestAborted);
    var extension = DetectImageExtension(signature);
    if (extension is null) return Msg(400, "Chỉ chấp nhận ảnh PNG, JPEG, GIF hoặc WebP hợp lệ");

    var webRoot = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
    var directory = Path.Combine(webRoot, "uploads");
    Directory.CreateDirectory(directory);
    var fileName = Guid.NewGuid().ToString("N") + "." + extension;
    await using (var output = new FileStream(Path.Combine(directory, fileName), FileMode.CreateNew, FileAccess.Write, FileShare.None))
    await using (var input = file.OpenReadStream()) await input.CopyToAsync(output, ctx.RequestAborted);
    var url = $"/uploads/{fileName}";
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Created(url, new { url, mediaType = "Image" });
});

string? DetectImageExtension(byte[] bytes)
{
    if (bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })) return "png";
    if (bytes.Length >= 3 && bytes[0] == 255 && bytes[1] == 216 && bytes[2] == 255) return "jpg";
    if (bytes.Length >= 6 && System.Text.Encoding.ASCII.GetString(bytes, 0, 6) is "GIF87a" or "GIF89a") return "gif";
    if (bytes.Length >= 12 && System.Text.Encoding.ASCII.GetString(bytes, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(bytes, 8, 4) == "WEBP") return "webp";
    return null;
}

// =====================================================
// 4. NGHỆ SĨ
//
// GET  /api/artists                - Danh sách nghệ sĩ đang hoạt động
// GET  /api/artists/me             - Hồ sơ nghệ sĩ của tài khoản đăng nhập (chỉ vai trò artist)
// PUT  /api/artists/me             - Nghệ sĩ tự sửa hồ sơ của mình
// GET  /api/artists/{key}          - Chi tiết 1 nghệ sĩ (theo slug hoặc id)
// POST /api/artists/{id}/follow    - Tham gia cộng đồng nghệ sĩ (chỉ khách hàng)
// DELETE /api/artists/{id}/follow  - Rời cộng đồng nghệ sĩ
// GET  /api/users/me/following     - Danh sách nghệ sĩ đang theo dõi
// POST /api/artists                - Admin tạo nghệ sĩ mới
// PUT  /api/artists/{id}           - Admin sửa toàn bộ thông tin nghệ sĩ
// PUT  /api/admin/artists/{id}/status - Admin ẩn/hiện nghệ sĩ
// GET  /api/admin/artists          - Admin xem danh sách nghệ sĩ (kèm ghi chú)
// DELETE /api/artists/{id}         - Admin xóa nghệ sĩ (chỉ khi không còn sản phẩm)
// =====================================================

// Danh sách nghệ sĩ (trang artist.html dùng)
app.MapGet("/api/artists", () =>
{
    // TODO-DB: SELECT * FROM Artists (+ join các bảng con nếu cần)
    return Results.Ok(artists.Where(a => a.Status == "active").ToList());
});

// Hồ sơ nghệ sĩ của tài khoản đang đăng nhập (chỉ tài khoản có vai trò artist)
app.MapGet("/api/artists/me", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Artist) is { } denied) return denied;

    var artist = await GetMyArtist(ctx);
    return artist is null
        ? Msg(404, "Tài khoản chưa được liên kết với hồ sơ nghệ sĩ nào")
        : Results.Ok(artist);
});

// Nghệ sĩ tự sửa hồ sơ của mình. Chỉ sửa những trường có gửi lên.
// Không đổi được: id và tài khoản liên kết.
app.MapPut("/api/artists/me", async Task<IResult> (HttpContext ctx, ArtistSelfUpdateRequest req) =>
{
    if (CheckRole(ctx, Roles.Artist) is { } denied) return denied;

    var artist = await GetMyArtist(ctx);
    if (artist is null) return Msg(404, "Tài khoản chưa được liên kết với hồ sơ nghệ sĩ nào");

    if (req.Name is { Length: > 100 } || req.RealName is { Length: > 150 } ||
        req.BirthDate is { Length: > 30 } || req.DebutDate is { Length: > 30 } ||
        req.Hometown is { Length: > 150 } || req.Description is { Length: > 4000 } ||
        req.Summary is { Length: > 2000 } || req.Slug is { Length: > 100 })
        return Msg(400, "Nội dung giới thiệu vượt quá độ dài cho phép");
    if (req.Name is not null && string.IsNullOrWhiteSpace(req.Name))
        return Msg(400, "Nghệ danh không được để trống");
    if (req.Avatar is { Length: > 500 } || req.Cover is { Length: > 500 })
        return Msg(400, "Đường dẫn ảnh không được vượt quá 500 ký tự");
    if (!IsAllowedArtistImageReference(req.Avatar) || !IsAllowedArtistImageReference(req.Cover) ||
        !IsAllowedArtistImageReference(req.Photo))
        return Msg(400, "Ảnh phải dùng đường dẫn trong website hoặc URL bảo mật HTTPS");
    var photos = req.Photos?
        .Where(photo => !string.IsNullOrWhiteSpace(photo))
        .Select(photo => photo.Trim())
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToList();
    if (photos is { Count: > 12 })
        return Msg(400, "Thư viện ảnh chỉ được phép có tối đa 12 ảnh");
    if (photos?.Any(photo => photo.Length > 500 || !IsAllowedArtistImageReference(photo)) == true)
        return Msg(400, "Ảnh phải dùng đường dẫn trong website hoặc URL bảo mật HTTPS");
    if (req.Social is not null && new[] { req.Social.Facebook, req.Social.Instagram, req.Social.Youtube, req.Social.Tiktok }
        .Any(value => !string.IsNullOrWhiteSpace(value) &&
            (!Uri.TryCreate(value, UriKind.Absolute, out var socialUrl) || socialUrl.Scheme != Uri.UriSchemeHttps)))
        return Msg(400, "Liên kết mạng xã hội phải là URL HTTPS hợp lệ");

    var slug = req.Slug is null ? null : Slugify(req.Slug);
    if (req.Slug is not null && (string.IsNullOrWhiteSpace(slug) || IsReservedSlug(slug)))
        return Msg(400, "Slug không hợp lệ");
    var name = req.Name?.Trim();
    if ((name is not null || slug is not null) &&
        await database.HasArtistConflictAsync(name, slug, artist.Id, ctx.RequestAborted))
        return Msg(409, "Nghệ danh hoặc slug đã được sử dụng");

    lock (dataLock)
    {
        if (!artists.Contains(artist) || artist.UserId != GetCurrentUser(ctx)?.Id)
            return Msg(404, "Tài khoản chưa được liên kết với hồ sơ nghệ sĩ nào");
        if (name is not null && artists.Any(item =>
            item.Id != artist.Id && item.Name.Equals(name, StringComparison.OrdinalIgnoreCase)))
            return Msg(409, "Nghệ danh đã được sử dụng");
        if (slug is not null && artists.Any(item =>
            item.Id != artist.Id && item.Slug.Equals(slug, StringComparison.OrdinalIgnoreCase)))
            return Msg(409, "Slug đã được sử dụng");

        if (name is not null) artist.Name = name;
        if (slug is not null) artist.Slug = slug;
        if (req.RealName is not null) artist.RealName = req.RealName.Trim();
        if (req.BirthDate is not null) artist.BirthDate = req.BirthDate.Trim();
        if (req.Handle is not null) artist.Handle = req.Handle;
        if (req.Genre is not null) artist.Genre = req.Genre;
        if (req.DebutDate is not null) artist.DebutDate = req.DebutDate.Trim();
        if (req.Hometown is not null) artist.Hometown = req.Hometown.Trim();
        if (req.Description is not null) artist.Description = req.Description;
        if (req.Summary is not null) artist.Summary = req.Summary;
        if (req.Cover is not null) artist.Cover = req.Cover;
        if (req.Avatar is not null) artist.Avatar = req.Avatar;
        if (req.Photo is not null) artist.Photo = req.Photo;
        if (photos is not null) artist.Photos = photos;
        if (req.Social is not null) artist.Social = req.Social;
        if (req.Promotion is not null) artist.Promotion = req.Promotion;
        if (req.Information is not null) artist.Information = req.Information;
        if (req.Activities is not null) artist.Activities = req.Activities;
        if (req.MusicVideos is not null) artist.MusicVideos = req.MusicVideos;

        var community = CommunityForArtist(artist.Id);
        if (community is not null)
        {
            community.Description = artist.Description;
            community.Avatar = artist.Avatar;
            community.Cover = artist.Cover;
        }
    }

    return Results.Ok(artist);
});

app.MapGet("/api/artists/me/events", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Artist) is { } denied) return denied;
    var artist = await GetMyArtist(ctx);
    return artist is null ? Msg(404, "Tài khoản chưa được liên kết với hồ sơ nghệ sĩ nào")
        : Results.Ok(artist.Activities.Select((activity, index) => ToArtistEvent(artist, activity, index)).ToList());
});
app.MapGet("/api/artists/{id:int}/events", IResult (int id) =>
{
    var artist = artists.FirstOrDefault(item => item.Id == id && item.Status == "active");
    return artist is null ? Msg(404, "Không tìm thấy nghệ sĩ")
        : Results.Ok(artist.Activities.Select((activity, index) => ToArtistEvent(artist, activity, index)).ToList());
});
app.MapGet("/api/artists/{id:int}/events/{eventId}", IResult (int id, string eventId) =>
{
    var artist = artists.FirstOrDefault(item => item.Id == id && item.Status == "active");
    if (artist is null) return Msg(404, "Không tìm thấy nghệ sĩ");
    var index = ParseEventId(eventId, id);
    if (index is null || index < 0 || index >= artist.Activities.Count) return Msg(404, "Không tìm thấy sự kiện");
    return Results.Ok(ToArtistEvent(artist, artist.Activities[index.Value], index.Value));
});

object ToArtistEvent(Artist artist, ArtistActivity activity, int index) => new
{
    EventId = $"{artist.Id}-{index}", ArtistId = artist.Id, ArtistSlug = artist.Slug,
    activity.Title, activity.Type, activity.Date, activity.Status, activity.Description, activity.Image, activity.Link
};

int? ParseEventId(string eventId, int artistId)
{
    var prefix = artistId.ToString() + "-";
    return eventId.StartsWith(prefix, StringComparison.Ordinal) && int.TryParse(eventId[prefix.Length..], out var index) ? index : null;
}

// Chi tiết 1 nghệ sĩ (trang artist-detail.html dùng)
// Gọi bằng slug:  /api/artists/kairo   hoặc bằng id:  /api/artists/1
app.MapGet("/api/artists/{key}", IResult (string key) =>
{
    // TODO-DB: SELECT * FROM Artists WHERE Slug = @slug (hoặc WHERE Id = @id)
    var artist = int.TryParse(key, out var id)
        ? artists.FirstOrDefault(a => a.Id == id)
        : artists.FirstOrDefault(a => a.Slug.Equals(key, StringComparison.OrdinalIgnoreCase));

    return artist is null || artist.Status != "active"
        ? Msg(404, "Không tìm thấy nghệ sĩ") : Results.Ok(artist);
});

// Tương thích frontend cũ: follow được hiểu là tham gia cộng đồng nghệ sĩ.
app.MapPost("/api/artists/{id:int}/follow", async (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (user.Role != Roles.Customer) return Msg(403, "Chỉ tài khoản khách hàng được tham gia cộng đồng");
    var communityId = await userRepository.GetCommunityIdForArtistAsync(id, ctx.RequestAborted);
    if (communityId is null) return Msg(404, "Không tìm thấy cộng đồng");
    await userRepository.JoinCommunityAsync(communityId.Value, user.Id, ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã tham gia cộng đồng nghệ sĩ");
});
app.MapDelete("/api/artists/{id:int}/follow", async (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var communityId = await userRepository.GetCommunityIdForArtistAsync(id, ctx.RequestAborted);
    if (communityId is null) return Msg(404, "Không tìm thấy cộng đồng");
    await userRepository.LeaveCommunityAsync(communityId.Value, user.Id, ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã rời cộng đồng nghệ sĩ");
});
app.MapGet("/api/users/me/following", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(await communityRepository.GetFollowingArtistIdsAsync(user.Id, ctx.RequestAborted));
});

// Gợi ý nghệ sĩ để theo dõi: trừ nghệ sĩ đang follow, ưu tiên cùng thể loại với nghệ sĩ đang follow.
// Tham số tùy chọn: ?like={artistId} (nghệ sĩ tương tự, dùng ở trang chi tiết nghệ sĩ) và ?limit={1..12}.
app.MapGet("/api/artists/suggested", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    int? likeId = int.TryParse(ctx.Request.Query["like"].ToString(), out var parsedLike) ? parsedLike : null;
    var limit = int.TryParse(ctx.Request.Query["limit"].ToString(), out var parsedLimit)
        ? Math.Clamp(parsedLimit, 1, 12)
        : 6;
    var followedIds = new HashSet<int>();
    if (user is not null)
    {
        followedIds = new HashSet<int>(await communityRepository.GetFollowingArtistIdsAsync(user.Id, ctx.RequestAborted));
    }

    // Genre là chuỗi ghép ("Pop / R&B / Dance-pop") nên tách thành các thẻ rồi chấm điểm theo số thẻ trùng.
    static HashSet<string> GenreTokens(string? genre) =>
        (genre ?? "")
            .Split('/', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(token => token.ToLowerInvariant())
            .ToHashSet();

    var tasteWeights = artists
        .Where(a => followedIds.Contains(a.Id))
        .SelectMany(a => GenreTokens(a.Genre))
        .GroupBy(token => token)
        .ToDictionary(group => group.Key, group => group.Count());

    // Nghệ sĩ đang xem hồ sơ: loại khỏi kết quả và cộng trọng số thể loại của họ.
    if (likeId is int likedId)
    {
        var liked = artists.FirstOrDefault(a => a.Id == likedId);
        if (liked is not null)
        {
            foreach (var token in GenreTokens(liked.Genre))
            {
                tasteWeights[token] = tasteWeights.GetValueOrDefault(token) + 3;
            }
        }
    }

    int TasteScore(Artist a) => GenreTokens(a.Genre).Sum(token => tasteWeights.GetValueOrDefault(token));

    var suggested = artists
        .Where(a => a.Status == "active" && !followedIds.Contains(a.Id) && a.Id != likeId)
        .OrderByDescending(a => TasteScore(a))
        .ThenBy(a => a.Name)
        .Take(limit)
        .Select(a => new
        {
            a.Id,
            a.Slug,
            a.Name,
            a.Handle,
            a.Genre,
            a.Description,
            a.Cover,
            a.Avatar,
            a.Summary,
            a.CommunityLink,
            Social = a.Social,
            Promotion = a.Promotion,
            Status = a.Status
        })
        .ToList();

    return Results.Ok(suggested);
});

// API cộng đồng đọc/ghi trực tiếp PostgreSQL.
app.MapGet("/api/communities", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    return Results.Ok(await communityRepository.GetCommunitiesAsync(user?.Id, ctx.RequestAborted));
});
app.MapGet("/api/communities/{id:int}", async (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    var community = await communityRepository.GetCommunityAsync(id, user?.Id, ctx.RequestAborted);
    return community is null ? Msg(404, "Không tìm thấy cộng đồng") : Results.Ok(community);
});
app.MapPut("/api/communities/{id:int}", async (int id, HttpContext ctx, CommunityUpdateRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (user.Role != Roles.Artist || await communityRepository.GetMemberArtistOwnerAsync(id, ctx.RequestAborted) != user.Id)
        return Msg(403, "Chỉ nghệ sĩ quản lý cộng đồng được cập nhật thông tin");
    var description = req.Description?.Trim() ?? "";
    var cover = req.Cover?.Trim();
    var rules = (req.Rules ?? new List<string>()).Select(rule => rule?.Trim() ?? "").Where(rule => rule.Length > 0).ToList();
    if (description.Length > 1000 || rules.Count > 30 || rules.Any(rule => rule.Length > 500)) return Msg(400, "Giới thiệu hoặc quy tắc vượt quá giới hạn cho phép");
    if (cover is { Length: > 500 } || !IsAllowedArtistImageReference(cover)) return Msg(400, "Ảnh bìa phải là đường dẫn website hoặc URL HTTPS");
    if (!await communityRepository.UpdateCommunityAsync(id, description, cover, rules, ctx.RequestAborted)) return Msg(404, "Không tìm thấy cộng đồng");
    var cached = communities.FirstOrDefault(item => item.Id == id);
    if (cached is not null)
    {
        cached.Description = description;
        cached.Cover = cover ?? "";
        cached.Rules = rules;
        cached.RulesJson = System.Text.Json.JsonSerializer.Serialize(rules);
    }
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(new { message = "Đã cập nhật cộng đồng", description, cover, rules });
});
app.MapPost("/api/communities/{id:int}/join", async (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (user.Role != Roles.Customer) return Msg(403, "Chỉ tài khoản khách hàng được tham gia cộng đồng");
    if (!await userRepository.JoinCommunityAsync(id, user.Id, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy cộng đồng");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã tham gia cộng đồng");
});
app.MapDelete("/api/communities/{id:int}/leave", async (int id, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (!await userRepository.LeaveCommunityAsync(id, user.Id, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy cộng đồng");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã rời cộng đồng");
});
app.MapGet("/api/users/me/communities", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(await userRepository.GetAccountCommunitiesAsync(user.Id, ctx.RequestAborted));
});
app.MapGet("/api/users/me/notifications", async (HttpContext ctx, int? limit, int? offset) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    return Results.Ok(await communityRepository.GetNotificationsAsync(user.Id, Math.Clamp(limit ?? 50, 1, 100), Math.Max(0, offset ?? 0), ctx.RequestAborted));
});
app.MapPatch("/api/users/me/notifications/{notificationId:int}/read", async (int notificationId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (!await communityRepository.MarkNotificationReadAsync(user.Id, notificationId, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy thông báo");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã đánh dấu thông báo đã đọc");
});
app.MapPost("/api/users/me/notifications/read-all", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var count = await communityRepository.MarkAllNotificationsReadAsync(user.Id, ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(new { message = "Đã đánh dấu tất cả thông báo đã đọc", updatedCount = count });
});
app.MapPost("/api/users/me/notifications/unread-all", async (HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var count = await communityRepository.MarkAllNotificationsUnreadAsync(user.Id, ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(new { message = "Đã đánh dấu tất cả thông báo chưa đọc", updatedCount = count });
});
app.MapGet("/api/communities/{id:int}/members", async (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin, Roles.Artist) is { } denied) return denied;
    if (!await communityRepository.IsCommunityActiveAsync(id, ctx.RequestAborted)) return Msg(404, "Không tìm thấy cộng đồng");
    var me = await GetCurrentUserFromDatabaseAsync(ctx);
    if (me?.Role == Roles.Artist && await communityRepository.GetMemberArtistOwnerAsync(id, ctx.RequestAborted) != me.Id)
        return Msg(403, "Bạn không quản lý cộng đồng này");
    return Results.Ok(await communityRepository.GetMembersAsync(id, ctx.RequestAborted));
});
// ----- Admin quản lý nghệ sĩ (cần đăng nhập bằng tài khoản admin) -----

// Thêm nghệ sĩ (gửi toàn bộ thông tin nghệ sĩ dạng JSON, giống dữ liệu trong GET /api/artists/kairo)
// Tài khoản đăng nhập của nghệ sĩ được gắn riêng ở API: PUT /api/admin/artists/{id}/account
app.MapGet("/api/communities/{id:int}/posts", async (int id, string? section, bool? includeHidden, int? limit, int? offset, HttpContext ctx) =>
{
    if (!await communityRepository.IsCommunityActiveAsync(id, ctx.RequestAborted)) return Msg(404, "Không tìm thấy cộng đồng");
    var normalizedSection = string.IsNullOrWhiteSpace(section) ? null : section.Trim();
    if (normalizedSection is not null && normalizedSection is not ("Fan" or "Artist")) return Msg(400, "Section không hợp lệ");
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    var canSeeHidden = includeHidden == true && user?.Role == Roles.Artist
        && await communityRepository.GetMemberArtistOwnerAsync(id, ctx.RequestAborted) == user.Id;
    if (includeHidden == true && !canSeeHidden) return Msg(403, "Chỉ nghệ sĩ quản lý cộng đồng được xem bài ẩn");
    return Results.Ok(await communityRepository.GetPostsAsync(id, normalizedSection, user?.Id, ctx.RequestAborted,
        Math.Clamp(limit ?? 50, 1, 100), Math.Max(0, offset ?? 0), canSeeHidden));
});
app.MapGet("/api/communities/{id:int}/spotlight", async (int id, int? limit, HttpContext ctx) =>
{
    if (!await communityRepository.IsCommunityActiveAsync(id, ctx.RequestAborted)) return Msg(404, "Không tìm thấy cộng đồng");
    return Results.Ok(await communityRepository.GetSpotlightLeadersAsync(id, Math.Clamp(limit ?? 3, 1, 10), ctx.RequestAborted));
});
app.MapPost("/api/communities/{id:int}/posts", async (int id, HttpContext ctx, CommunityPostRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (!await communityRepository.IsCommunityActiveAsync(id, ctx.RequestAborted)) return Msg(404, "Không tìm thấy cộng đồng");
    var section = user.Role == Roles.Customer ? "Fan"
        : user.Role == Roles.Artist && await communityRepository.GetMemberArtistOwnerAsync(id, ctx.RequestAborted) == user.Id ? "Artist" : "";
    if (section == "") return Msg(403, "Bạn không có quyền đăng bài trong cộng đồng này");
    if (user.Role == Roles.Customer && !await communityRepository.IsMemberAsync(id, user.Id, ctx.RequestAborted))
        return Msg(403, "Bạn cần tham gia cộng đồng trước khi đăng bài");
    if (!string.IsNullOrWhiteSpace(req.Section) && !req.Section.Equals(section, StringComparison.OrdinalIgnoreCase))
        return Msg(403, "Bạn không có quyền đăng vào mục này");
    var content = req.Content?.Trim();
    var mediaError = ValidateCommunityMedia(req.Media);
    if (string.IsNullOrEmpty(content) && (req.Media?.Count ?? 0) == 0) return Msg(400, "Bài viết cần có nội dung hoặc media");
    if (content?.Length > 5000) return Msg(400, "Nội dung bài viết tối đa 5000 ký tự");
    if (mediaError is not null) return Msg(400, mediaError);
    var postId = await communityRepository.CreatePostAsync(id, user.Id, section, content, req.Media ?? [], ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Created($"/api/posts/{postId}", new { postId });
});
app.MapGet("/api/posts/{postId:int}", async (int postId, HttpContext ctx) =>
{
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status != "Visible" || permission.CommunityId is null) return Msg(404, "Không tìm thấy bài viết");
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    var post = (await communityRepository.GetPostsAsync(
        permission.CommunityId.Value, null, user?.Id, ctx.RequestAborted, limit: 1, postId: postId))
        .FirstOrDefault();
    return post is null ? Msg(404, "Không tìm thấy bài viết") : Results.Ok(post);
});
app.MapPut("/api/posts/{postId:int}", async (int postId, HttpContext ctx, CommunityPostRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status is not ("Visible" or "Hidden")) return Msg(404, "Không tìm thấy bài viết");
    if (user.Role != Roles.Admin && permission.CommunityId is { } updateCommunityId
        && !await communityRepository.IsMemberAsync(updateCommunityId, user.Id, ctx.RequestAborted)
        && !(user.Role == Roles.Artist && await communityRepository.GetMemberArtistOwnerAsync(updateCommunityId, ctx.RequestAborted) == user.Id))
        return Msg(403, "Bạn cần là thành viên cộng đồng để sửa bài viết");
    if (permission.AuthorId != user.Id && user.Role != Roles.Admin) return Msg(403, "Bạn không có quyền sửa bài viết này");
    var content = req.Content?.Trim();
    if (content?.Length > 5000) return Msg(400, "Nội dung bài viết tối đa 5000 ký tự");
    if (string.IsNullOrEmpty(content) && (req.Media?.Count ?? 0) == 0) return Msg(400, "Bài viết cần có nội dung hoặc media");
    var mediaError = ValidateCommunityMedia(req.Media);
    if (mediaError is not null) return Msg(400, mediaError);
    if (!await communityRepository.UpdatePostAsync(postId, content, req.Media, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã cập nhật bài viết");
});
app.MapDelete("/api/posts/{postId:int}", async (int postId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status is not ("Visible" or "Hidden")) return Msg(404, "Không tìm thấy bài viết");
    if (user.Role != Roles.Admin && permission.CommunityId is { } deleteCommunityId
        && !await communityRepository.IsMemberAsync(deleteCommunityId, user.Id, ctx.RequestAborted)
        && !(user.Role == Roles.Artist && await communityRepository.GetMemberArtistOwnerAsync(deleteCommunityId, ctx.RequestAborted) == user.Id))
        return Msg(403, "Bạn cần là thành viên cộng đồng để xóa bài viết");
    if (permission.AuthorId != user.Id && user.Role != Roles.Admin) return Msg(403, "Bạn không có quyền xóa bài viết này");
    if (!await communityRepository.DeletePostAsync(postId, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã xóa bài viết");
});
app.MapPut("/api/posts/{postId:int}/status", async (int postId, HttpContext ctx, CommunityStatusRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (req.Status is not ("Visible" or "Hidden")) return Msg(400, "Trạng thái chỉ nhận Visible hoặc Hidden");
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status is not ("Visible" or "Hidden")) return Msg(404, "Không tìm thấy bài viết");
    if (user.Role != Roles.Admin && permission.AuthorId != user.Id) return Msg(403, "Bạn không có quyền cập nhật trạng thái bài viết này");
    if (user.Role == Roles.Artist && permission.CommunityId is { } communityId
        && await communityRepository.GetMemberArtistOwnerAsync(communityId, ctx.RequestAborted) != user.Id)
        return Msg(403, "Chỉ nghệ sĩ quản lý cộng đồng được cập nhật trạng thái bài viết");
    if (!await communityRepository.SetPostStatusAsync(postId, req.Status, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(new { status = req.Status });
});
app.MapPost("/api/posts/{postId:int}/repost", async (int postId, HttpContext ctx, ArtistPostShareRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (user.Role != Roles.Artist) return Msg(403, "Chỉ nghệ sĩ mới có thể chia sẻ bài viết lên trang nghệ sĩ");

    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status != "Visible" || permission.CommunityId is null)
        return Msg(404, "Không tìm thấy bài viết");
    if (!await communityRepository.IsCommunityActiveAsync(permission.CommunityId.Value, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy cộng đồng");
    if (permission.Section != "Fan")
        return Msg(400, "Chỉ có thể chia sẻ bài viết của cộng đồng Fan");
    if (await communityRepository.GetMemberArtistOwnerAsync(permission.CommunityId.Value, ctx.RequestAborted) != user.Id)
        return Msg(403, "Bạn chỉ có thể chia sẻ bài viết trong cộng đồng nghệ sĩ của mình");

    var caption = req.Caption?.Trim();
    if (caption?.Length > 5000) return Msg(400, "Caption tối đa 5000 ký tự");
    var repostId = await communityRepository.CreateArtistRepostAsync(postId, user.Id, caption, ctx.RequestAborted);
    if (repostId is null) return Msg(404, "Bài viết không còn khả dụng để chia sẻ");

    ctx.Items["SkipApiStateSave"] = true;
    return Results.Created($"/api/posts/{repostId}", new { postId = repostId });
});
app.MapPost("/api/posts/{postId:int}/share", async (int postId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    if (!await communityRepository.CreateShareAsync(postId, user.Id, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã ghi nhận chia sẻ");
});
app.MapPost("/api/posts/{postId:int}/like", async (int postId, HttpContext ctx) => await SetCommunityLikeAsync(postId, ctx, true));
app.MapDelete("/api/posts/{postId:int}/like", async (int postId, HttpContext ctx) => await SetCommunityLikeAsync(postId, ctx, false));
app.MapGet("/api/posts/{postId:int}/comments", async (int postId, int? limit, int? offset, HttpContext ctx) =>
{
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status != "Visible") return Msg(404, "Không tìm thấy bài viết");
    return Results.Ok(await communityRepository.GetCommentsAsync(postId, ctx.RequestAborted,
        Math.Clamp(limit ?? 50, 1, 100), Math.Max(0, offset ?? 0)));
});
app.MapPost("/api/posts/{postId:int}/comments", async (int postId, HttpContext ctx, CommunityCommentRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status != "Visible" || permission.CommunityId is null) return Msg(404, "Không tìm thấy bài viết");
    if (!await CanInteractWithCommunityAsync(user, permission.CommunityId.Value, ctx.RequestAborted))
        return Msg(403, "Bạn cần tham gia cộng đồng trước khi bình luận");
    var content = req.Content?.Trim() ?? "";
    if (content.Length == 0 || content.Length > 2000) return Msg(400, "Bình luận phải có từ 1 đến 2000 ký tự");
    var commentId = await communityRepository.CreateCommentAsync(postId, user.Id, req.ParentCommentId, content, ctx.RequestAborted);
    if (commentId is null) return Msg(404, "Không tìm thấy bài viết");
    if (commentId == -1) return Msg(400, "Bình luận trả lời không hợp lệ");
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Created($"/api/comments/{commentId}", new { commentId });
});
app.MapPut("/api/comments/{commentId:int}", async (int commentId, HttpContext ctx, CommunityCommentRequest req) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetCommentPermissionAsync(commentId, ctx.RequestAborted);
    if (permission.Status != "Visible") return Msg(404, "Không tìm thấy bình luận");
    if (user.Role != Roles.Admin && permission.CommunityId is { } updateCommentCommunityId
        && !await CanInteractWithCommunityAsync(user, updateCommentCommunityId, ctx.RequestAborted))
        return Msg(403, "Bạn cần là thành viên cộng đồng để sửa bình luận");
    if (permission.UserId != user.Id && user.Role != Roles.Admin) return Msg(403, "Bạn không có quyền sửa bình luận này");
    var content = req.Content?.Trim() ?? "";
    if (content.Length == 0 || content.Length > 2000) return Msg(400, "Bình luận phải có từ 1 đến 2000 ký tự");
    if (!await communityRepository.UpdateCommentAsync(commentId, content, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bình luận");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã cập nhật bình luận");
});
app.MapDelete("/api/comments/{commentId:int}", async (int commentId, HttpContext ctx) =>
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetCommentPermissionAsync(commentId, ctx.RequestAborted);
    if (permission.Status != "Visible") return Msg(404, "Không tìm thấy bình luận");
    if (user.Role != Roles.Admin && permission.CommunityId is { } deleteCommentCommunityId
        && !await CanInteractWithCommunityAsync(user, deleteCommentCommunityId, ctx.RequestAborted))
        return Msg(403, "Bạn cần là thành viên cộng đồng để xóa bình luận");
    if (permission.UserId != user.Id && user.Role != Roles.Admin) return Msg(403, "Bạn không có quyền xóa bình luận này");
    if (!await communityRepository.DeleteCommentAsync(commentId, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bình luận");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, "Đã xóa bình luận");
});

string? ValidateCommunityMedia(List<CommunityMediaRequest>? media)
{
    if (media is null) return null;
    if (media.Count > 10) return "Mỗi bài viết tối đa 10 tệp media";
    foreach (var item in media)
    {
        if (item.MediaType is null || !(item.MediaType.Equals("Image", StringComparison.OrdinalIgnoreCase)
            || item.MediaType.Equals("Video", StringComparison.OrdinalIgnoreCase))) return "MediaType chỉ nhận Image hoặc Video";
        var url = item.MediaUrl?.Trim() ?? "";
        if (url.Length == 0 || url.Length > 500 || url.Any(char.IsControl)) return "Đường dẫn media không hợp lệ";
        if (Uri.TryCreate(url, UriKind.Absolute, out var absolute)
            ? absolute.Scheme is not ("http" or "https")
            : url.StartsWith("//", StringComparison.Ordinal) || url.Contains("..", StringComparison.Ordinal))
            return "Media chỉ nhận URL HTTP(S) hoặc đường dẫn tương đối an toàn";
    }
    return null;
}

async Task<IResult> SetCommunityLikeAsync(int postId, HttpContext ctx, bool liked)
{
    var user = await GetCurrentUserFromDatabaseAsync(ctx);
    if (user is null) return Msg(401, "Bạn chưa đăng nhập");
    var permission = await communityRepository.GetPostPermissionAsync(postId, ctx.RequestAborted);
    if (permission.Status != "Visible" || permission.CommunityId is null) return Msg(404, "Không tìm thấy bài viết");
    if (!await CanInteractWithCommunityAsync(user, permission.CommunityId.Value, ctx.RequestAborted))
        return Msg(403, "Bạn cần tham gia cộng đồng trước khi thích bài viết");
    if (!await communityRepository.SetLikeAsync(postId, user.Id, liked, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Msg(200, liked ? "Đã thích bài viết" : "Đã bỏ thích bài viết");
}

async Task<bool> CanInteractWithCommunityAsync(User user, int communityId, CancellationToken ct) =>
    user.Role == Roles.Admin ||
    await communityRepository.IsMemberAsync(communityId, user.Id, ct) ||
    user.Role == Roles.Artist &&
    await communityRepository.GetMemberArtistOwnerAsync(communityId, ct) == user.Id;

app.MapPost("/api/artists", async Task<IResult> (HttpContext ctx, Artist req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (string.IsNullOrWhiteSpace(req.Name)) return Msg(400, "Vui lòng nhập tên nghệ sĩ");
    if (req.Name.Length > 100) return Msg(400, "Nghệ danh không được vượt quá 100 ký tự");
    if (string.Equals(req.Status, OwniverseApi.ArtistStatus.Active, StringComparison.OrdinalIgnoreCase) &&
        !HasArtistCardContent(req))
        return Msg(400, "Nghệ sĩ đang hoạt động cần có ảnh (photo) và mô tả ngắn (summary)");

    req.Slug = Slugify(string.IsNullOrWhiteSpace(req.Slug) ? req.Name : req.Slug);
    if (req.Slug == "" || req.Slug.Length > 100 || IsReservedSlug(req.Slug)) return Msg(400, "Slug không hợp lệ");
    if (req.UserId is null) return Msg(400, "Vui lòng tạo tài khoản nghệ sĩ trước và cung cấp userId");

    if (await database.HasArtistConflictAsync(req.Name.Trim(), req.Slug, null, ctx.RequestAborted))
        return Msg(409, "Tên nghệ sĩ hoặc slug đã được sử dụng");

    FillMissing(req);

    lock (dataLock)
    {
        var account = users.FirstOrDefault(user => user.Id == req.UserId);
        if (account is null) return Msg(404, "Không tìm thấy tài khoản nghệ sĩ");
        if (account.Role != Roles.Artist) return Msg(400, "Tài khoản phải có vai trò artist");
        if (artists.Any(artist => artist.UserId == account.Id))
            return Msg(409, "Tài khoản này đã liên kết với nghệ sĩ khác");
        if (artists.Any(artist =>
            artist.Slug.Equals(req.Slug, StringComparison.OrdinalIgnoreCase) ||
            artist.Name.Equals(req.Name.Trim(), StringComparison.OrdinalIgnoreCase)))
            return Msg(409, "Tên nghệ sĩ hoặc slug đã được sử dụng");

        req.Name = req.Name.Trim();
        req.Id = nextArtistId++;
        artists.Add(req);
        communities.Add(new Community
        {
            Id = nextCommunityId++,
            ArtistId = req.Id,
            Name = $"Cộng đồng {req.Name}",
            Description = req.Summary,
            Avatar = req.Avatar,
            Cover = req.Cover
        });
    }
    return Results.Json(req, statusCode: 201);
});

// Sửa nghệ sĩ (gửi lại TOÀN BỘ thông tin nghệ sĩ, id lấy theo địa chỉ; tài khoản liên kết được giữ nguyên)
app.MapPut("/api/artists/{id:int}", async Task<IResult> (int id, HttpContext ctx, Artist req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var index = artists.FindIndex(a => a.Id == id);
    if (index == -1) return Msg(404, "Không tìm thấy nghệ sĩ");
    if (string.IsNullOrWhiteSpace(req.Name)) return Msg(400, "Vui lòng nhập tên nghệ sĩ");
    if (req.Name.Length > 100) return Msg(400, "Nghệ danh không được vượt quá 100 ký tự");
    if (string.Equals(artists[index].Status, OwniverseApi.ArtistStatus.Active, StringComparison.OrdinalIgnoreCase) &&
        !HasArtistCardContent(req))
        return Msg(400, "Nghệ sĩ đang hoạt động cần có ảnh (photo) và mô tả ngắn (summary)");

    req.Slug = string.IsNullOrWhiteSpace(req.Slug) ? artists[index].Slug : Slugify(req.Slug);
    if (req.Slug == "" || req.Slug.Length > 100 || IsReservedSlug(req.Slug)) return Msg(400, "Slug không hợp lệ");

    if (await database.HasArtistConflictAsync(req.Name.Trim(), req.Slug, id, ctx.RequestAborted))
        return Msg(409, "Tên nghệ sĩ hoặc slug đã được sử dụng");

    FillMissing(req);

    lock (dataLock)
    {
        index = artists.FindIndex(artist => artist.Id == id);
        if (index == -1) return Msg(404, "Không tìm thấy nghệ sĩ");
        if (artists.Any(artist => artist.Id != id &&
            (artist.Slug.Equals(req.Slug, StringComparison.OrdinalIgnoreCase) ||
             artist.Name.Equals(req.Name.Trim(), StringComparison.OrdinalIgnoreCase))))
            return Msg(409, "Tên nghệ sĩ hoặc slug đã được sử dụng");

        req.Id = id;
        req.UserId = artists[index].UserId;
        req.Status = artists[index].Status; // tránh vô tình bật lại nghệ sĩ bị ẩn
        artists[index] = req;
        var community = CommunityForArtist(id);
        if (community is not null)
        {
            community.Description = req.Description;
            community.Avatar = req.Avatar;
            community.Cover = req.Cover;
        }
    }
    return Results.Ok(req);
});

// Admin ẩn/hiện nghệ sĩ. Trạng thái hidden không xuất hiện ở API công khai.
app.MapPut("/api/admin/artists/{id:int}/status", IResult (int id, HttpContext ctx, ArtistStatusRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var a = artists.FirstOrDefault(a => a.Id == id);
    if (a is null) return Msg(404, "Không tìm thấy nghệ sĩ");
    if (req.Status is not ("active" or "hidden")) return Msg(400, "Status phải là active hoặc hidden");
    a.Status = req.Status;
    return Results.Ok(a);
});
app.MapGet("/api/admin/artists", IResult (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    return Results.Ok(artists.Select(a => new
    {
        a.Id,
        a.UserId,
        a.Slug,
        a.Name,
        a.Handle,
        a.Genre,
        a.Description,
        a.Cover,
        a.Avatar,
        a.Photo,
        a.Summary,
        a.CommunityLink,
        a.Social,
        a.Promotion,
        a.Information,
        a.Activities,
        a.MusicVideos,
        a.Status,
        a.AdminNote,
        ProductCount = products.Count(p => p.ArtistId == a.Id),
    }).ToList());
});

// Xóa nghệ sĩ (không xóa được nếu nghệ sĩ còn sản phẩm)
app.MapDelete("/api/artists/{id:int}", IResult (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var artist = artists.FirstOrDefault(a => a.Id == id);
    if (artist is null) return Msg(404, "Không tìm thấy nghệ sĩ");

    // TODO-DB: Products.ArtistId là khóa ngoại nên database cũng sẽ chặn xóa
    var productCount = products.Count(p => p.ArtistId == id);
    if (productCount > 0)
        return Msg(409, "Nghệ sĩ còn " + productCount + " sản phẩm. Hãy xóa hoặc chuyển sản phẩm sang nghệ sĩ khác trước.");

    // TODO-DB: DELETE FROM Artists WHERE Id = @id (nhớ xóa luôn các dòng Follows liên quan)
    artists.Remove(artist);
    var community = CommunityForArtist(id);
    if (community is not null)
    {
        communityMembers.RemoveAll(m => m.CommunityId == community.Id);
        communities.Remove(community);
    }
    return Msg(200, "Đã xóa nghệ sĩ");
});

// =====================================================
// QUẢN TRỊ (ADMIN): mọi API bên dưới bắt đầu bằng /api/admin
// và chỉ tài khoản có vai trò admin dùng được.
//
// 5. QUẢN TRỊ: TÀI KHOẢN
//
// GET    /api/admin/users              - Danh sách tài khoản (lọc: ?role, ?status, ?q)
// GET    /api/admin/users/{id}         - Xem 1 tài khoản
// POST   /api/admin/users              - Tạo tài khoản (customer / artist / admin)
// PUT    /api/admin/users/{id}         - Sửa thông tin tài khoản (email, role, status...)
// PUT    /api/admin/users/{id}/status  - Khóa / mở khóa tài khoản
// PUT    /api/admin/users/{id}/password - Đặt lại mật khẩu cho tài khoản
// DELETE /api/admin/users/{id}         - Xóa tài khoản (không xóa được admin cuối cùng)
//
// 6. QUẢN TRỊ: LIÊN KẾT TÀI KHOẢN NGHỆ SĨ
//
// PUT /api/admin/artists/{id}/account  - Gắn tài khoản artist vào hồ sơ nghệ sĩ
// =====================================================
var admin = app.MapGroup("/api/admin");
admin.MapGet("/communities", async (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    return Results.Ok(await communityRepository.GetAdminCommunitiesAsync(ctx.RequestAborted));
});
admin.MapDelete("/posts/{postId:int}", async (int postId, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    return await communityRepository.DeletePostAsync(postId, ctx.RequestAborted)
        ? Msg(200, "Đã xóa bài viết") : Msg(404, "Không tìm thấy bài viết");
});

// Ghi chú nội bộ của nghệ sĩ được lưu trong ArtistApiData và không trả về API công khai.
admin.MapPut("/artists/{id:int}/note", IResult (int id, HttpContext ctx, AdminArtistNoteRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var artist = artists.FirstOrDefault(a => a.Id == id);
    if (artist is null) return Msg(404, "Không tìm thấy nghệ sĩ");
    if ((req.Note ?? "").Length > 4000) return Msg(400, "Ghi chú không được vượt quá 4000 ký tự");
    artist.AdminNote = req.Note?.Trim() ?? "";
    return Results.Ok(new { artist.Id, artist.AdminNote });
});

// Đơn hàng chỉ cho phép xem và cập nhật trạng thái xử lý; không tạo/xóa đơn ở trang quản trị.
admin.MapGet("/orders", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    return Results.Ok(await adminRepository.GetOrdersAsync(ctx.RequestAborted));
});
admin.MapGet("/stats/dashboard", async Task<IResult> (int? days, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var selectedDays = days ?? 30;
    if (selectedDays is not (7 or 30 or 90)) return Msg(400, "days chỉ nhận giá trị 7, 30 hoặc 90");
    try { return Results.Ok(await adminStatsRepository.GetDashboardAsync(selectedDays, ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê tổng quan"); }
});
admin.MapGet("/stats/orders", async Task<IResult> (int? days, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var selectedDays = days ?? 30;
    if (selectedDays is not (7 or 30 or 90)) return Msg(400, "days chỉ nhận giá trị 7, 30 hoặc 90");
    try { return Results.Ok(await adminStatsRepository.GetOrdersAsync(selectedDays, ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê đơn hàng"); }
});
admin.MapGet("/stats/products", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    try { return Results.Ok(await adminStatsRepository.GetProductsAsync(ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê sản phẩm"); }
});
admin.MapGet("/stats/categories", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    try { return Results.Ok(await adminStatsRepository.GetCategoriesAsync(ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê danh mục"); }
});
admin.MapGet("/stats/artists", async Task<IResult> (int? days, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var selectedDays = days ?? 30;
    if (selectedDays is not (7 or 30 or 90)) return Msg(400, "days chỉ nhận giá trị 7, 30 hoặc 90");
    try { return Results.Ok(await adminStatsRepository.GetArtistsAsync(selectedDays, ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê nghệ sĩ"); }
});
admin.MapGet("/stats/users", async Task<IResult> (int? days, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var selectedDays = days ?? 30;
    if (selectedDays is not (7 or 30 or 90)) return Msg(400, "days chỉ nhận giá trị 7, 30 hoặc 90");
    try { return Results.Ok(await adminStatsRepository.GetUsersAsync(selectedDays, ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê người dùng"); }
});
admin.MapGet("/stats/promotions", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    try { return Results.Ok(await adminStatsRepository.GetPromotionsAsync(ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê khuyến mãi"); }
});
admin.MapGet("/stats/news", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    try { return Results.Ok(await adminStatsRepository.GetNewsAsync(ctx.RequestAborted)); }
    catch (NpgsqlException) { return Msg(500, "Không thể tải thống kê tin tức"); }
});
admin.MapGet("/orders/{id:int}", async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var order = await adminRepository.GetOrderAsync(id, ctx.RequestAborted);
    return order is null ? Msg(404, "Không tìm thấy đơn hàng") : Results.Ok(order);
});

// ADMIN - Tạo vận đơn GHN
admin.MapPost("/orders/{id:int}/shipment",
    async Task<IResult> (
        int id,
        HttpContext ctx,
        GhnService ghnService) =>
{
    if (CheckRole(ctx, Roles.Admin)
        is { } denied)
    {
        return denied;
    }

    ctx.Items["SkipApiStateSave"] = true;

    // Kiểm tra cấu hình tạo vận đơn GHN
   if (!builder.Configuration.GetValue<bool>(
        "Ghn:EnableCheckout")
    || !builder.Configuration.GetValue<bool>(
        "Ghn:EnableShipmentCreation"))
{
    return Msg(503,
        "Tính năng tạo vận đơn GHN chưa được kích hoạt.");
}
    if (!int.TryParse(
            builder.Configuration["Ghn:ShopId"],
            out var shopId)
        || shopId <= 0)
    {
        return Msg(503,
            "Chưa cấu hình GHN ShopId.");
    }

    if (id <= 0)
    {
        return Msg(400,
            "Mã đơn hàng không hợp lệ.");
    }

    try
    {
        var result =
            await shippingRepository.CreateShipmentAsync(
                id,
                shopId,
                ghnService,
                ctx.RequestAborted);

        if (result.Error is not null)
        {
            return Results.Json(
                new { message = result.Error },
                statusCode: result.StatusCode
            );
        }

        return Results.Ok(result.Data);
    }
    catch (Exception ex)
        when (ex is HttpRequestException
                 or InvalidOperationException
                 or System.Text.Json.JsonException
                 or TaskCanceledException
                 or Npgsql.NpgsqlException)
    {
        return Msg(502,
            "Chưa xác nhận được kết quả tạo vận đơn. "
            + "Hãy kiểm tra GHN trước khi thử lại.");
    }
});
admin.MapPut("/orders/{id:int}/status", async Task<IResult> (int id, HttpContext ctx, AdminOrderStatusRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var requested = (req.Status ?? "").Trim().ToLowerInvariant();
    var status = requested switch
    {
        "pending" => "Pending",
        "confirmed" => "Confirmed",
        "processing" => "Processing",
        "shipping" => "Shipping",
        "delivered" => "Delivered",
        "cancelled" => "Cancelled",
        _ => null,
    };
    if (status is null) return Msg(400, "Trạng thái đơn hàng không hợp lệ");

    var adminUser = GetCurrentUser(ctx)!;

    try
    {
        if (!await adminRepository.SetOrderStatusAsync(
            id,
            status,
            adminUser.Id,
            cancellationToken: ctx.RequestAborted))
        {
            return Msg(404,
                "Không tìm thấy đơn hàng");
        }
    }
    catch (ShippingStatusConflictException ex)
    {
        return Msg(409, ex.Message);
    }

    lock (dataLock)
    {
        var cachedOrder = orders.FirstOrDefault(o => o.Id == id);
        if (cachedOrder is not null) cachedOrder.Status = status;
    }
    var updatedOrder = await adminRepository.GetOrderAsync(id, ctx.RequestAborted);
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(updatedOrder);
});

// Khuyến mãi được lưu trực tiếp trong public.coupons.
IResult? BuildPromotion(AdminPromotionRequest req, out AdminPromotionWrite? promotion)
{
    promotion = null;
    var code = (req.Code ?? "").Trim().ToUpperInvariant();
    var name = (req.Name ?? "").Trim();
    var type = (req.Type ?? "").Trim().ToLowerInvariant();
    var release = (req.Release ?? "").Trim().ToLowerInvariant();
    if (!System.Text.RegularExpressions.Regex.IsMatch(code, "^[A-Z0-9]{3,20}$"))
        return Msg(400, "Mã voucher phải gồm 3–20 ký tự chữ hoặc số");
    if (name.Length == 0 || name.Length > 255) return Msg(400, "Tên chương trình không hợp lệ");
    if (type is not ("percent" or "fixed")) return Msg(400, "Loại ưu đãi không hợp lệ");
    if (req.Value is null || req.Value <= 0 || (type == "percent" && req.Value > 100))
        return Msg(400, "Giá trị ưu đãi không hợp lệ");
    if (req.MinimumOrder is null || req.MinimumOrder < 0) return Msg(400, "Đơn tối thiểu không hợp lệ");
    if (req.UsageLimit is < 1) return Msg(400, "Lượt sử dụng tối đa phải từ 1 trở lên");
    if (release is not ("publish" or "draft")) return Msg(400, "Trạng thái phát hành không hợp lệ");
    if (!DateOnly.TryParseExact(req.Start, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None, out var startDate))
        return Msg(400, "Thời gian khuyến mãi không hợp lệ");
    DateOnly? endDate = null;
    if (!string.IsNullOrWhiteSpace(req.End))
    {
        if (!DateOnly.TryParseExact(req.End, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out var parsedEndDate) || parsedEndDate < startDate)
            return Msg(400, "Thời gian khuyến mãi không hợp lệ");
        endDate = parsedEndDate;
    }

    promotion = new AdminPromotionWrite
    {
        Code = code,
        Name = name,
        DiscountType = type == "percent" ? "Percent" : "Fixed",
        Value = req.Value.Value,
        MinimumOrder = req.MinimumOrder.Value,
        UsageLimit = req.UsageLimit,
        StartsAt = startDate.ToDateTime(TimeOnly.MinValue),
        ExpiresAt = endDate?.AddDays(1).ToDateTime(TimeOnly.MinValue).AddTicks(-1),
        IsActive = release == "publish",
    };
    return null;
}

admin.MapGet("/promotions", async Task<IResult> (HttpContext ctx, string? q, string? status) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var allowed = new[] { "running", "upcoming", "expired", "draft" };
    if (!string.IsNullOrWhiteSpace(status) && !allowed.Contains(status.Trim().ToLowerInvariant()))
        return Msg(400, "Trạng thái khuyến mãi không hợp lệ");
    return Results.Ok(await adminRepository.GetPromotionsAsync(q, status, ctx.RequestAborted));
});
admin.MapPost("/promotions", async Task<IResult> (HttpContext ctx, AdminPromotionRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (BuildPromotion(req, out var promotion) is { } invalid) return invalid;
    try
    {
        var id = await adminRepository.CreatePromotionAsync(promotion!, ctx.RequestAborted);
        var created = (await adminRepository.GetPromotionsAsync(null, null, ctx.RequestAborted)).First(p => p.Id == id);
        ctx.Items["SkipApiStateSave"] = true;
        return Results.Json(created, statusCode: StatusCodes.Status201Created);
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, "Mã voucher đã tồn tại");
    }
});
admin.MapPut("/promotions/{id:int}", async Task<IResult> (int id, HttpContext ctx, AdminPromotionRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (BuildPromotion(req, out var promotion) is { } invalid) return invalid;
    try
    {
        if (!await adminRepository.UpdatePromotionAsync(id, promotion!, ctx.RequestAborted))
            return Msg(404, "Không tìm thấy voucher");
        var updated = (await adminRepository.GetPromotionsAsync(null, null, ctx.RequestAborted)).First(p => p.Id == id);
        ctx.Items["SkipApiStateSave"] = true;
        return Results.Ok(updated);
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, "Mã voucher đã tồn tại");
    }
});
admin.MapDelete("/promotions/{id:int}", async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    try
    {
        if (!await adminRepository.DeletePromotionAsync(id, ctx.RequestAborted))
            return Msg(404, "Không tìm thấy voucher");
        ctx.Items["SkipApiStateSave"] = true;
        return Msg(200, "Đã xóa voucher");
    }
    catch (PostgresException ex) when (ex.SqlState == "23503")
    {
        return Msg(409, "Voucher đã được dùng trong đơn hàng nên không thể xóa");
    }
});

// Danh sách tài khoản. Lọc tùy chọn: ?role=artist  ?status=locked  ?q=tu-khoa (tên, email, số điện thoại)
admin.MapGet("/users", IResult (HttpContext ctx, string? role, string? status, string? q) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var roleFilter = (role ?? "").Trim().ToLowerInvariant();
    var statusFilter = (status ?? "").Trim().ToLowerInvariant();
    var keyword = Fold(q);

    // TODO-DB: SELECT ... FROM Users WHERE ... (lọc và tìm kiếm bằng SQL)
    var result = users
        .Where(u => roleFilter == "" || u.Role == roleFilter)
        .Where(u => statusFilter == "" || u.Status == statusFilter)
        .Where(u => keyword == "" || Fold(u.FullName).Contains(keyword) || u.Email.Contains(keyword) || u.Phone.Contains(keyword))
        .OrderBy(u => u.Id)
        .Select(u => PublicUser(u))
        .ToList();
    return Results.Ok(result);
});

// Xem 1 tài khoản
admin.MapGet("/users/{id:int}", IResult (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var target = users.FirstOrDefault(u => u.Id == id);
    return target is null ? Msg(404, "Không tìm thấy tài khoản") : Results.Ok(PublicUser(target));
});

// Tạo tài khoản (role: customer, artist hoặc admin; mặc định customer)
// Tài khoản artist cần được gắn với hồ sơ nghệ sĩ bằng: PUT /api/admin/artists/{id}/account
admin.MapPost("/users", IResult (HttpContext ctx, AdminCreateUserRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var email = NormalizeEmail(req.Email);
    var role = string.IsNullOrWhiteSpace(req.Role) ? Roles.Customer : req.Role.Trim().ToLowerInvariant();

    if (string.IsNullOrWhiteSpace(req.FullName) || email == "" || string.IsNullOrEmpty(req.Password))
        return Msg(400, "Vui lòng nhập đầy đủ họ tên, email và mật khẩu");
    if (!IsValidEmail(email)) return Msg(400, "Email không hợp lệ");
    if (!IsValidRole(role)) return Msg(400, "Vai trò không hợp lệ (customer, artist hoặc admin)");
    if (req.Password.Length < 8) return Msg(400, "Mật khẩu tối thiểu 8 ký tự");

    // TODO-DB: SELECT * FROM Users WHERE Email = @email
    if (users.Any(u => u.Email == email)) return Msg(409, "Email đã được sử dụng");

    // TODO-DB: mã hóa mật khẩu rồi INSERT INTO Users (...) VALUES (...)
    var newUser = new User
    {
        Id = nextUserId++,
        FullName = req.FullName.Trim(),
        Email = email,
        Password = passwordHasher.HashPassword(new User(), req.Password),
        Phone = req.Phone ?? "",
        Address = req.Address ?? "",
        Role = role,
    };
    users.Add(newUser);
    return Results.Json(PublicUser(newUser), statusCode: 201);
});

// Sửa thông tin tài khoản (họ tên, email, số điện thoại, địa chỉ, vai trò). Chỉ sửa trường có gửi lên.
admin.MapPut("/users/{id:int}", async Task<IResult> (int id, HttpContext ctx, AdminUpdateUserRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var target = users.FirstOrDefault(u => u.Id == id);
    if (target is null) return Msg(404, "Không tìm thấy tài khoản");
    var me = GetCurrentUser(ctx)!;

    // ----- Kiểm tra (chưa sửa gì) -----
    if (req.FullName is not null && string.IsNullOrWhiteSpace(req.FullName))
        return Msg(400, "Họ tên không được để trống");

    string? newEmail = null;
    if (req.Email is not null)
    {
        newEmail = NormalizeEmail(req.Email);
        if (!IsValidEmail(newEmail)) return Msg(400, "Email không hợp lệ");
        if (users.Any(u => u.Id != id && u.Email == newEmail)) return Msg(409, "Email đã được sử dụng");
    }

    string? newRole = null;
    if (req.Role is not null)
    {
        newRole = req.Role.Trim().ToLowerInvariant();
        if (!IsValidRole(newRole)) return Msg(400, "Vai trò không hợp lệ (customer, artist hoặc admin)");
        if (target.Id == me.Id && newRole != Roles.Admin) return Msg(400, "Không thể tự hạ quyền của chính mình");
        if (target.Role == Roles.Admin && target.Status == "active" && newRole != Roles.Admin &&
            !users.Any(u => u.Id != target.Id && u.Role == Roles.Admin && u.Status == "active"))
            return Msg(409, "Cần giữ ít nhất một quản trị viên đang hoạt động");
    }

    if (newRole is not null && newRole != Roles.Artist)
    {
        bool linkedInMemory;
        lock (dataLock)
            linkedInMemory = artists.Any(artist => artist.UserId == target.Id);

        if (linkedInMemory || await adminRepository.HasLinkedArtistAsync(target.Id, ctx.RequestAborted))
            return Msg(409, "Không thể đổi vai trò khi tài khoản còn liên kết với hồ sơ nghệ sĩ; hãy xóa hồ sơ nghệ sĩ trước.");
    }

    // ----- Áp dụng -----
    // TODO-DB: UPDATE Users SET ... WHERE Id = @id
    lock (dataLock)
    {
        if (!users.Any(user => user.Id == target.Id)) return Msg(404, "Không tìm thấy tài khoản");
        if (newRole is not null && newRole != Roles.Artist &&
            artists.Any(artist => artist.UserId == target.Id))
            return Msg(409, "Không thể đổi vai trò khi tài khoản còn liên kết với hồ sơ nghệ sĩ; hãy xóa hồ sơ nghệ sĩ trước.");

        if (newEmail is not null) target.Email = newEmail;
        if (req.FullName is not null) target.FullName = req.FullName.Trim();
        if (req.Phone is not null) target.Phone = req.Phone;
        if (req.Address is not null) target.Address = req.Address;
        if (newRole is not null && newRole != target.Role)
        {
            target.Role = newRole;
            RemoveSessionsOf(target.Id);
        }
    }

    return Results.Ok(PublicUser(target));
});

// Khóa / mở khóa tài khoản. Gửi {"status": "locked"} hoặc {"status": "active"}
// Tài khoản bị khóa không đăng nhập được và các phiên đang đăng nhập bị hủy.
admin.MapPut("/users/{id:int}/status", IResult (int id, HttpContext ctx, AdminSetStatusRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var target = users.FirstOrDefault(u => u.Id == id);
    if (target is null) return Msg(404, "Không tìm thấy tài khoản");

    var newStatus = (req.Status ?? "").Trim().ToLowerInvariant();
    if (newStatus != "active" && newStatus != "locked")
        return Msg(400, "Trạng thái không hợp lệ (active hoặc locked)");
    if (newStatus == "locked" && target.Id == GetCurrentUser(ctx)!.Id)
        return Msg(400, "Không thể tự khóa tài khoản của chính mình");
    if (newStatus == "locked" && target.Role == Roles.Admin && target.Status == "active" &&
        !users.Any(u => u.Id != target.Id && u.Role == Roles.Admin && u.Status == "active"))
        return Msg(409, "Cần giữ ít nhất một quản trị viên đang hoạt động");

    // TODO-DB: UPDATE Users SET Status = @status WHERE Id = @id
    target.Status = newStatus;
    if (newStatus == "locked") RemoveSessionsOf(target.Id);

    return Results.Ok(new
    {
        message = newStatus == "locked" ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản",
        user = PublicUser(target),
    });
});

// Admin đặt lại mật khẩu cho tài khoản. Gửi {"newPassword": "..."}
admin.MapPut("/users/{id:int}/password", async Task<IResult> (int id, HttpContext ctx, AdminResetPasswordRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var target = users.FirstOrDefault(u => u.Id == id);
    if (target is null) return Msg(404, "Không tìm thấy tài khoản");
    if (string.IsNullOrEmpty(req.NewPassword) || req.NewPassword.Length < 8)
        return Msg(400, "Mật khẩu mới tối thiểu 8 ký tự");

    ctx.Items["SkipApiStateSave"] = true;
    var replacement = passwordHasher.HashPassword(target, req.NewPassword);
    if (!await userRepository.UpdatePasswordHashAsync(target.Id, replacement, ctx.RequestAborted))
        return Msg(409, "Không thể đổi mật khẩu cho tài khoản này.");
    target.Password = replacement;
    InvalidateResetTokens(target.Id);
    RemoveSessionsOf(target.Id); // buộc đăng nhập lại
    return Msg(200, "Đã đặt lại mật khẩu");
});

// Xóa tài khoản
admin.MapDelete("/users/{id:int}", async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var target = users.FirstOrDefault(u => u.Id == id);
    if (target is null) return Msg(404, "Không tìm thấy tài khoản");
    if (target.Id == GetCurrentUser(ctx)!.Id) return Msg(400, "Không thể tự xóa tài khoản của chính mình");
    if (target.Role == Roles.Admin && target.Status == "active" &&
        !users.Any(u => u.Id != target.Id && u.Role == Roles.Admin && u.Status == "active"))
        return Msg(409, "Cần giữ ít nhất một quản trị viên đang hoạt động");
    lock (dataLock)
    {
        if (artists.Any(artist => artist.UserId == id))
            return Msg(409, "Tài khoản đang liên kết với hồ sơ nghệ sĩ; hãy xóa hồ sơ nghệ sĩ trước khi xóa tài khoản.");
    }
    var deleteBlock = await adminRepository.GetUserDeleteBlockReasonAsync(id, ctx.RequestAborted);
    if (deleteBlock is not null) return Msg(409, deleteBlock);

    // TODO-DB: DELETE FROM Users WHERE Id = @id
    lock (dataLock)
    {
        if (!users.Any(user => user.Id == id)) return Msg(404, "Không tìm thấy tài khoản");
        if (artists.Any(artist => artist.UserId == id))
            return Msg(409, "Tài khoản đang liên kết với hồ sơ nghệ sĩ; hãy xóa hồ sơ nghệ sĩ trước khi xóa tài khoản.");

        communityMembers.RemoveAll(m => m.UserId == id);
        carts.Remove(id);
        RemoveSessionsOf(id);
        passwordResetTokens.RemoveAll(token => token.UserId == id);
        users.Remove(target);
    }
    return Msg(200, "Đã xóa tài khoản");
});

// Gắn tài khoản (vai trò artist) vào hồ sơ nghệ sĩ. Gửi {"userId": 7}.
admin.MapPut("/artists/{id:int}/account", IResult (int id, HttpContext ctx, LinkArtistAccountRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    if (req.UserId is null)
        return Msg(409, "Không thể gỡ liên kết khi hồ sơ nghệ sĩ bắt buộc phải có tài khoản; hãy xóa hồ sơ nghệ sĩ nếu cần.");

    lock (dataLock)
    {
        var artist = artists.FirstOrDefault(a => a.Id == id);
        if (artist is null) return Msg(404, "Không tìm thấy nghệ sĩ");

        // TODO-DB: UPDATE Artists SET UserId = @userId WHERE Id = @id  (cột UserId là UNIQUE)
        var account = users.FirstOrDefault(u => u.Id == req.UserId);
        if (account is null) return Msg(404, "Không tìm thấy tài khoản");
        if (account.Role != Roles.Artist) return Msg(400, "Tài khoản phải có vai trò artist");
        if (artists.Any(a => a.Id != id && a.UserId == account.Id))
            return Msg(409, "Tài khoản này đã liên kết với nghệ sĩ khác");

        artist.UserId = account.Id;
        return Results.Ok(artist);
    }
});

// =====================================================
// 7. QUẢN TRỊ: DANH MỤC SẢN PHẨM
//
// GET    /api/admin/categories     - Danh sách danh mục (kèm số sản phẩm)
// POST   /api/admin/categories     - Tạo danh mục mới
// PUT    /api/admin/categories/{id}- Sửa tên / slug danh mục
// DELETE /api/admin/categories/{id}- Xóa danh mục (chỉ khi không còn sản phẩm)
//
// 8. QUẢN TRỊ: SẢN PHẨM VÀ BIẾN THỂ (hàng hóa)
//
// Mỗi sản phẩm có ít nhất 1 biến thể; tồn kho nằm ở biến thể.
// Sản phẩm có status "hidden" là đang ẩn: API công khai chỉ lấy "active".
//
// GET    /api/admin/products           - Danh sách sản phẩm (lọc: ?q, ?artistId, ?categoryId, ?status)
// GET    /api/admin/products/{id}      - Xem 1 sản phẩm
// POST   /api/admin/products           - Tạo sản phẩm (bắt buộc: name, price, artistId, categoryId)
// PUT    /api/admin/products/{id}      - Sửa sản phẩm (chỉ trường gửi lên)
// DELETE /api/admin/products/{id}      - Xóa sản phẩm (chỉ khi không còn trong giỏ/đơn)
// POST   /api/admin/products/{id}/variants     - Thêm biến thể
// PUT    /api/admin/products/{id}/variants/{variantId} - Sửa biến thể (cập nhật tồn kho)
// DELETE /api/admin/products/{id}/variants/{variantId} - Xóa biến thể (phải còn ≥1 biến thể)
//
// 9. PHẦN CỦA NGƯỜI B: Sản phẩm (công khai) + Giỏ hàng + Đơn hàng
//
// GET  /api/products             - Danh sách sản phẩm công khai (chỉ active, có lọc/sắp xếp)
// GET  /api/products/{id}        - Chi tiết sản phẩm công khai
// GET  /api/cart                 - Xem giỏ hàng của mình (chỉ khách hàng)
// POST /api/cart/items           - Thêm sản phẩm vào giỏ
// PUT  /api/cart/items/{variantId}- Cập nhật số lượng trong giỏ
// DELETE /api/cart/items/{variantId} - Xóa 1 sản phẩm khỏi giỏ
// DELETE /api/cart               - Làm trống giỏ hàng
// POST /api/orders               - Tạo đơn từ giỏ hàng (kiểm tra tồn kho, trừ tồn kho)
// GET  /api/orders               - Danh sách đơn hàng của mình
// GET  /api/orders/{id}          - Chi tiết đơn hàng (chỉ chủ đơn)
// =====================================================

// Danh sách danh mục (kèm số sản phẩm)
admin.MapGet("/categories", IResult (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    // TODO-DB: SELECT c.*, COUNT(p.Id) FROM Categories c LEFT JOIN Products p ... GROUP BY c.Id
    var result = categories
        .OrderBy(c => c.Id)
        .Select(c => new { c.Id, c.Slug, c.Name, ProductCount = products.Count(p => p.CategoryId == c.Id) })
        .ToList();
    return Results.Ok(result);
});

// Thêm danh mục. Gửi {"name": "Áo"}; slug để trống thì tự tạo từ tên.
admin.MapPost("/categories", IResult (HttpContext ctx, CategoryRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (string.IsNullOrWhiteSpace(req.Name)) return Msg(400, "Vui lòng nhập tên danh mục");

    var slug = Slugify(string.IsNullOrWhiteSpace(req.Slug) ? req.Name : req.Slug);
    if (slug == "") return Msg(400, "Slug không hợp lệ");
    if (categories.Any(c => c.Slug == slug)) return Msg(409, "Danh mục đã tồn tại");

    // TODO-DB: INSERT INTO Categories (...) VALUES (...)
    var category = new Category { Id = nextCategoryId++, Slug = slug, Name = req.Name.Trim() };
    categories.Add(category);
    return Results.Json(category, statusCode: 201);
});

// Sửa danh mục (chỉ sửa trường có gửi lên)
admin.MapPut("/categories/{id:int}", IResult (int id, HttpContext ctx, CategoryRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var category = categories.FirstOrDefault(c => c.Id == id);
    if (category is null) return Msg(404, "Không tìm thấy danh mục");

    if (req.Name is not null && string.IsNullOrWhiteSpace(req.Name)) return Msg(400, "Tên danh mục không được để trống");

    string? newSlug = null;
    if (req.Slug is not null)
    {
        newSlug = Slugify(req.Slug);
        if (newSlug == "") return Msg(400, "Slug không hợp lệ");
        if (categories.Any(c => c.Id != id && c.Slug == newSlug)) return Msg(409, "Slug đã được sử dụng");
    }

    // TODO-DB: UPDATE Categories SET ... WHERE Id = @id
    if (req.Name is not null) category.Name = req.Name.Trim();
    if (newSlug is not null) category.Slug = newSlug;
    return Results.Ok(category);
});

// Xóa danh mục (không xóa được nếu còn sản phẩm)
admin.MapDelete("/categories/{id:int}", IResult (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var category = categories.FirstOrDefault(c => c.Id == id);
    if (category is null) return Msg(404, "Không tìm thấy danh mục");

    var productCount = products.Count(p => p.CategoryId == id);
    if (productCount > 0)
        return Msg(409, "Danh mục còn " + productCount + " sản phẩm. Hãy chuyển hoặc xóa sản phẩm trước.");

    // TODO-DB: DELETE FROM Categories WHERE Id = @id
    categories.Remove(category);
    return Msg(200, "Đã xóa danh mục");
});

// Danh sách sản phẩm. Lọc tùy chọn: ?q=tu-khoa  ?artistId=1  ?categoryId=2  ?status=hidden
admin.MapGet("/products", IResult (HttpContext ctx, string? q, int? artistId, int? categoryId, string? status) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var statusFilter = (status ?? "").Trim().ToLowerInvariant();
    var keyword = Fold(q);

    // TODO-DB: SELECT ... FROM Products WHERE ... (lọc và tìm kiếm bằng SQL)
    var result = products
        .Where(p => artistId is null || p.ArtistId == artistId)
        .Where(p => categoryId is null || p.CategoryId == categoryId)
        .Where(p => statusFilter == "" || p.Status == statusFilter)
        .Where(p => keyword == "" || Fold(p.Name).Contains(keyword))
        .OrderBy(p => p.Id)
        .Select(p => ProductView(p))
        .ToList();
    return Results.Ok(result);
});

// Xem 1 sản phẩm
admin.MapGet("/products/{id:int}", IResult (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    return product is null ? Msg(404, "Không tìm thấy sản phẩm") : Results.Ok(ProductView(product));
});

// Thêm sản phẩm. Bắt buộc: name, price (> 0), artistId, categoryId.
// Tùy chọn: description, image, images[], status ("active" hoặc "hidden"), variants[] ({sku, name, stock}).
// Không gửi variants thì tự tạo 1 biến thể "Mặc định" với tồn kho 0.
admin.MapPost("/products", IResult (HttpContext ctx, ProductRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = new Product { Id = nextProductId };
    if (ApplyProduct(product, req, true) is { } invalid) return invalid;

    nextProductId++;
    products.Add(product); // thêm trước để AddVariant kiểm tra được SKU trùng ngay trong yêu cầu này

    var variantRequests = req.Variants is { Count: > 0 }
        ? req.Variants
        : new List<VariantRequest> { new VariantRequest(null, null, 0) };

    foreach (var variantRequest in variantRequests)
    {
        if (AddVariant(product, variantRequest) is { } variantError)
        {
            products.Remove(product); // lỗi biến thể thì hủy luôn sản phẩm vừa tạo dở
            return variantError;
        }
    }

    // TODO-DB: INSERT INTO Products, ProductVariants, ProductImages trong cùng 1 giao dịch (transaction)
    return Results.Json(ProductView(product), statusCode: 201);
});

// Sửa sản phẩm (name, description, price, artistId, categoryId, image, images, status).
// Chỉ sửa trường có gửi lên. Biến thể và tồn kho sửa bằng các API /variants bên dưới.
admin.MapPut("/products/{id:int}", IResult (int id, HttpContext ctx, ProductRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    if (product is null) return Msg(404, "Không tìm thấy sản phẩm");

    // TODO-DB: UPDATE Products SET ... WHERE Id = @id
    if (ApplyProduct(product, req, false) is { } invalid) return invalid;
    return Results.Ok(ProductView(product));
});

// Xóa sản phẩm
admin.MapDelete("/products/{id:int}", IResult (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    if (product is null) return Msg(404, "Không tìm thấy sản phẩm");

    lock (dataLock)
    {
        var variantIds = product.Variants.Select(v => v.Id).ToHashSet();
        if (carts.Values.Any(cart => cart.Any(item => variantIds.Contains(item.VariantId))) ||
            orders.Any(order => order.Items.Any(item => variantIds.Contains(item.VariantId))))
            return Msg(409, "Sản phẩm đang nằm trong giỏ hàng hoặc đơn hàng; hãy ẩn sản phẩm thay vì xóa");

        products.Remove(product);
    }
    return Msg(200, "Đã xóa sản phẩm");
});

// Thêm biến thể cho sản phẩm. Gửi {"sku": "...", "name": "Size M", "stock": 10}
admin.MapPost("/products/{id:int}/variants", IResult (int id, HttpContext ctx, VariantRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    if (product is null) return Msg(404, "Không tìm thấy sản phẩm");

    // TODO-DB: INSERT INTO ProductVariants (...) VALUES (...)
    if (AddVariant(product, req) is { } variantError) return variantError;
    return Results.Json(ProductView(product), statusCode: 201);
});

// Sửa biến thể (sku, name, stock). Chỉ sửa trường có gửi lên. Dùng để cập nhật tồn kho.
admin.MapPut("/products/{id:int}/variants/{variantId:int}", IResult (int id, int variantId, HttpContext ctx, VariantRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    if (product is null) return Msg(404, "Không tìm thấy sản phẩm");
    var variant = product.Variants.FirstOrDefault(v => v.Id == variantId);
    if (variant is null) return Msg(404, "Không tìm thấy biến thể");

    // ----- Kiểm tra (chưa sửa gì) -----
    if (req.Stock is not null && req.Stock < 0) return Msg(400, "Tồn kho không được âm");

    string? newSku = null;
    if (req.Sku is not null)
    {
        newSku = req.Sku.Trim();
        if (newSku == "") return Msg(400, "SKU không được để trống");
        if (products.Any(x => x.Variants.Any(v => v.Id != variantId && v.Sku.Equals(newSku, StringComparison.OrdinalIgnoreCase))))
            return Msg(409, "SKU '" + newSku + "' đã tồn tại");
    }

    // ----- Áp dụng -----
    // TODO-DB: UPDATE ProductVariants SET ... WHERE Id = @variantId
    lock (dataLock)
    {
        if (newSku is not null) variant.Sku = newSku;
        if (!string.IsNullOrWhiteSpace(req.Name)) variant.Name = req.Name.Trim();
        if (req.Stock is not null) variant.Stock = req.Stock.Value;
    }
    return Results.Ok(ProductView(product));
});

// Xóa biến thể (sản phẩm phải còn ít nhất 1 biến thể)
admin.MapDelete("/products/{id:int}/variants/{variantId:int}", IResult (int id, int variantId, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;

    var product = products.FirstOrDefault(p => p.Id == id);
    if (product is null) return Msg(404, "Không tìm thấy sản phẩm");
    var variant = product.Variants.FirstOrDefault(v => v.Id == variantId);
    if (variant is null) return Msg(404, "Không tìm thấy biến thể");
    if (product.Variants.Count <= 1) return Msg(409, "Sản phẩm phải có ít nhất một biến thể");

    lock (dataLock)
    {
        if (carts.Values.Any(cart => cart.Any(item => item.VariantId == variantId)) ||
            orders.Any(order => order.Items.Any(item => item.VariantId == variantId)))
            return Msg(409, "Biến thể đang nằm trong giỏ hàng hoặc đơn hàng, không thể xóa");

        product.Variants.Remove(variant);
    }
    return Results.Ok(ProductView(product));
});

// API tin tức công khai chỉ đọc từ view chứa các bài đã xuất bản.
app.MapGet("/api/news", async Task<IResult> (
    string? category, int? page, int? pageSize, HttpContext ctx) =>
{
    var requestedPage = page ?? 1;
    var requestedPageSize = pageSize ?? 6;
    if (requestedPage < 1 || requestedPageSize is < 1 or > 24)
        return Results.BadRequest(new { message = "Trang hoặc số bài viết mỗi trang không hợp lệ." });

    var result = await newsRepository.GetPageAsync(
        category, requestedPage, requestedPageSize, ctx.RequestAborted);
    return Results.Ok(result);
});

app.MapGet("/api/news/{id:long}", async Task<IResult> (long id, HttpContext ctx) =>
{
    if (id < 1) return Results.NotFound(new { message = "Không tìm thấy bài viết." });
    var article = await newsRepository.GetByIdAsync(id, ctx.RequestAborted);
    return article is null
        ? Results.NotFound(new { message = "Không tìm thấy bài viết." })
        : Results.Ok(article);
});

app.MapGet("/api/news/{id:long}/related", async Task<IResult> (
    long id, int? limit, HttpContext ctx) =>
{
    if (id < 1) return Results.NotFound(new { message = "Không tìm thấy bài viết." });
    var articles = await newsRepository.GetByIdAsync(id, ctx.RequestAborted);
    if (articles is null) return Results.NotFound(new { message = "Không tìm thấy bài viết." });

    var result = await newsRepository.GetRelatedAsync(
        id, Math.Clamp(limit ?? 3, 0, 3), ctx.RequestAborted);
    return Results.Ok(result);
});

// Quản trị tin tức: danh sách đầy đủ, xem draft/archived và thay đổi bài viết.
app.MapGet("/api/admin/news/categories", async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var categories = await newsRepository.GetAdminCategoriesAsync(ctx.RequestAborted);
    return Results.Ok(categories);
});

app.MapGet("/api/admin/news", async Task<IResult> (
    HttpContext ctx, string? q, string? category, string? status) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (!string.IsNullOrWhiteSpace(status) &&
        status.Trim().ToLowerInvariant() is not ("draft" or "published" or "archived"))
        return Msg(400, "Trạng thái bài viết không hợp lệ");
    var articles = await newsRepository.GetAdminArticlesAsync(
        q, category, status, ctx.RequestAborted);
    return Results.Ok(articles);
});

app.MapGet("/api/admin/news/{id:long}", async Task<IResult> (long id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (id < 1) return Msg(404, "Không tìm thấy bài viết");
    var article = await newsRepository.GetAdminArticleAsync(id, ctx.RequestAborted);
    return article is null
        ? Msg(404, "Không tìm thấy bài viết")
        : Results.Ok(article);
});

app.MapPost("/api/admin/news", async Task<IResult> (
    HttpContext ctx, AdminNewsArticleRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    var write = await BuildAdminNewsArticleAsync(req, null, newsRepository, ctx);
    if (write is not { } article) return Msg(400, "Dữ liệu bài viết không hợp lệ");
    try
    {
        var id = await newsRepository.CreateAsync(article, ctx.RequestAborted);
        var created = await newsRepository.GetAdminArticleAsync(id, ctx.RequestAborted);
        ctx.Items["SkipApiStateSave"] = true;
        return Results.Json(created, statusCode: StatusCodes.Status201Created);
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, "Slug bài viết đã tồn tại");
    }
});

app.MapPut("/api/admin/news/{id:long}", async Task<IResult> (
    long id, HttpContext ctx, AdminNewsArticleRequest req) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (id < 1) return Msg(404, "Không tìm thấy bài viết");
    var existing = await newsRepository.GetAdminArticleAsync(id, ctx.RequestAborted);
    if (existing is null) return Msg(404, "Không tìm thấy bài viết");
    var write = await BuildAdminNewsArticleAsync(req, existing, newsRepository, ctx);
    if (write is not { } article) return Msg(400, "Dữ liệu bài viết không hợp lệ");
    try
    {
        await newsRepository.UpdateAsync(id, article, ctx.RequestAborted);
        var updated = await newsRepository.GetAdminArticleAsync(id, ctx.RequestAborted);
        ctx.Items["SkipApiStateSave"] = true;
        return Results.Ok(updated);
    }
    catch (PostgresException ex) when (ex.SqlState == "23505")
    {
        return Msg(409, "Slug bài viết đã tồn tại");
    }
});

app.MapDelete("/api/admin/news/{id:long}", async Task<IResult> (
    long id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Admin) is { } denied) return denied;
    if (!await newsRepository.DeleteAsync(id, ctx.RequestAborted))
        return Msg(404, "Không tìm thấy bài viết");
    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(new { message = "Đã xóa bài viết" });
});

// Danh sách sản phẩm công khai. Sản phẩm ẩn không được hiển thị hoặc đặt mua.
app.MapGet("/api/products", IResult (
    string? q, int? artistId, int? categoryId, int? minPrice, int? maxPrice, string? sort) =>
{
    if (minPrice < 0 || maxPrice < 0 || (minPrice is not null && maxPrice is not null && minPrice > maxPrice))
        return Msg(400, "Khoảng giá không hợp lệ");

    var keyword = Fold(q);
    var result = products
        .Where(p => p.Status == "active")
        .Where(p => artistId is null || p.ArtistId == artistId)
        .Where(p => categoryId is null || p.CategoryId == categoryId)
        .Where(p => minPrice is null || SalePrice(p) >= minPrice)
        .Where(p => maxPrice is null || SalePrice(p) <= maxPrice)
        .Where(p => keyword == "" || Fold(p.Name).Contains(keyword) ||
            Fold(artists.FirstOrDefault(a => a.Id == p.ArtistId)?.Name).Contains(keyword))
        .ToList();

    result = (sort ?? "").Trim().ToLowerInvariant() switch
    {
        "price-asc" => result.OrderBy(SalePrice).ThenBy(p => p.Id).ToList(),
        "price-desc" => result.OrderByDescending(SalePrice).ThenBy(p => p.Id).ToList(),
        "name-asc" => result.OrderBy(p => p.Name).ThenBy(p => p.Id).ToList(),
        _ => result.OrderBy(p => p.Id).ToList(),
    };

    return Results.Ok(result.Select(PublicProductView));
});

// Chi tiết sản phẩm
app.MapGet("/api/products/catalog/{catalogId:int}", IResult (int catalogId) =>
{
    var product = products.FirstOrDefault(p =>
        p.CatalogId == catalogId && p.Status == "active");
    return product is null ? Msg(404, "Không tìm thấy sản phẩm") : Results.Ok(PublicProductView(product));
});

app.MapGet("/api/products/{id:int}", IResult (int id) =>
{
    var product = products.FirstOrDefault(p => p.Id == id && p.Status == "active");
    return product is null ? Msg(404, "Không tìm thấy sản phẩm") : Results.Ok(PublicProductView(product));
});

// Xem giỏ hàng của tài khoản hiện tại
app.MapGet("/api/cart", IResult (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    lock (dataLock)
        return Results.Ok(CartView(carts.GetValueOrDefault(user.Id) ?? new List<CartItem>()));
});

// Thêm sản phẩm/biến thể vào giỏ
app.MapPost("/api/cart/items", IResult (HttpContext ctx, AddCartItemRequest req) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    if (req.ProductId is null || req.Quantity is null || req.Quantity < 1 || req.Quantity > 99)
        return Msg(400, "Sản phẩm và số lượng từ 1 đến 99 là bắt buộc");

    var user = GetCurrentUser(ctx)!;
    lock (dataLock)
    {
        var product = products.FirstOrDefault(p => p.Id == req.ProductId && p.Status == "active");
        if (product is null) return Msg(404, "Không tìm thấy sản phẩm đang bán");

        var variant = req.VariantId is null
            ? product.Variants.Count == 1 ? product.Variants[0] : null
            : product.Variants.FirstOrDefault(v => v.Id == req.VariantId);
        if (variant is null) return Msg(400, "Vui lòng chọn biến thể hợp lệ");

        var cart = carts.GetValueOrDefault(user.Id);
        if (cart is null)
        {
            cart = new List<CartItem>();
            carts[user.Id] = cart;
        }

        var item = cart.FirstOrDefault(i => i.VariantId == variant.Id);
        var nextQuantity = (item?.Quantity ?? 0) + req.Quantity.Value;
        if (nextQuantity > 99) return Msg(400, "Số lượng mỗi biến thể không được vượt quá 99");
        if (nextQuantity > variant.Stock)
            return Msg(409, $"Sản phẩm chỉ còn {variant.Stock} sản phẩm trong kho");

        if (item is null)
            cart.Add(new CartItem { VariantId = variant.Id, Quantity = req.Quantity.Value });
        else
            item.Quantity = nextQuantity;

        return Results.Created("/api/cart", CartView(cart));
    }
});

// Cập nhật số lượng một biến thể trong giỏ
app.MapPut("/api/cart/items/{variantId:int}", IResult (int variantId, HttpContext ctx, UpdateCartItemRequest req) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    if (req.Quantity is null || req.Quantity < 1 || req.Quantity > 99)
        return Msg(400, "Số lượng phải từ 1 đến 99");

    var user = GetCurrentUser(ctx)!;
    lock (dataLock)
    {
        var cart = carts.GetValueOrDefault(user.Id);
        var item = cart?.FirstOrDefault(i => i.VariantId == variantId);
        if (item is null) return Msg(404, "Không tìm thấy sản phẩm trong giỏ hàng");

        var product = products.FirstOrDefault(p => p.Variants.Any(v => v.Id == variantId));
        var variant = product?.Variants.FirstOrDefault(v => v.Id == variantId);
        if (product is null || variant is null || product.Status != "active")
            return Msg(409, "Sản phẩm hiện không thể đặt mua");
        if (req.Quantity > variant.Stock)
            return Msg(409, $"Sản phẩm chỉ còn {variant.Stock} sản phẩm trong kho");

        item.Quantity = req.Quantity.Value;
        return Results.Ok(CartView(cart!));
    }
});

// Xóa một sản phẩm khỏi giỏ
app.MapDelete("/api/cart/items/{variantId:int}", IResult (int variantId, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    lock (dataLock)
    {
        var cart = carts.GetValueOrDefault(user.Id);
        if (cart is null || cart.RemoveAll(i => i.VariantId == variantId) == 0)
            return Msg(404, "Không tìm thấy sản phẩm trong giỏ hàng");
        return Results.Ok(CartView(cart));
    }
});

// Xóa toàn bộ giỏ hàng
app.MapDelete("/api/cart", IResult (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    lock (dataLock)
    {
        carts.Remove(user.Id);
        return Results.Ok(new { message = "Đã làm trống giỏ hàng" });
    }
});

app.MapPost("/api/coupons/validate", async Task<IResult> (HttpContext ctx, CouponValidationRequest req) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    var result = await orderRepository.ValidateCouponAsync(
        user.Id, req.CouponCode, req.Items, ctx.RequestAborted);
    if (!result.Valid)
        return Results.Json(
            new { valid = false, message = result.Message },
            statusCode: result.StatusCode);

    ctx.Items["SkipApiStateSave"] = true;
    return Results.Ok(result);
});

// =====================================================
// SHIPPING - GHN API
// =====================================================

// Frontend must know the checkout mode before placing an order.
app.MapGet("/api/shipping/config", (HttpContext ctx) =>
{
    ctx.Items["SkipApiStateSave"] = true;
    ctx.Response.Headers["Cache-Control"] = "no-store";
    return Results.Ok(new
    {
        checkoutEnabled = builder.Configuration.GetValue<bool>("Ghn:EnableCheckout")
    });
});

// Lấy danh sách tỉnh/thành phố
app.MapGet("/api/shipping/provinces",
    async Task<IResult> (
        GhnService ghnService,
        HttpContext ctx) =>
{
    try
    {
        var data = await ghnService.GetProvincesAsync(
            ctx.RequestAborted
        );

        return Results.Ok(data);
    }
    catch (Exception ex)
        when (ex is HttpRequestException
                 or InvalidOperationException
                 or System.Text.Json.JsonException
                 or TaskCanceledException)
    {
        return Results.Problem(
            "Không thể lấy danh sách tỉnh/thành từ GHN.",
            statusCode: 502
        );
    }
});

// Lấy danh sách phường/xã theo tỉnh/thành
app.MapGet("/api/shipping/wards",
    async Task<IResult> (
        int provinceId,
        GhnService ghnService,
        HttpContext ctx) =>
{
    if (provinceId <= 0)
    {
        return Results.BadRequest(
            new
            {
                message = "ProvinceId không hợp lệ."
            }
        );
    }

    try
    {
        var data = await ghnService.GetWardsAsync(
            provinceId,
            ctx.RequestAborted
        );

        return Results.Ok(data);
    }
    catch (Exception ex)
        when (ex is HttpRequestException
                 or InvalidOperationException
                 or System.Text.Json.JsonException
                 or TaskCanceledException)
    {
        return Results.Problem(
            "Không thể lấy danh sách phường/xã từ GHN.",
            statusCode: 502
        );
    }
});

// Tính phí vận chuyển GHN và Freeship
app.MapPost("/api/shipping/quote",
    async Task<IResult> (
        HttpContext ctx,
        ShippingQuoteRequest req,
        GhnService ghnService) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    ctx.Items["SkipApiStateSave"] = true;

    var user = GetCurrentUser(ctx)!;

    try
    {
        var result =
            await orderRepository.GetShippingQuoteAsync(
                user.Id,
                req,
                ghnService,
                ctx.RequestAborted
            );

        if (result.Error is not null)
        {
            return Results.Json(
                new { message = result.Error },
                statusCode: result.StatusCode
            );
        }

        return Results.Ok(result.Data);
    }
    catch (Exception ex)
        when (ex is HttpRequestException
                 or InvalidOperationException
                 or System.Text.Json.JsonException
                 or TaskCanceledException)
    {
        return Results.Problem(
            "Không thể tính phí vận chuyển từ GHN. "
            + "Vui lòng thử lại.",
            statusCode: 502
        );
    }
});
// Tạo đơn trong một transaction; giá, tồn kho và coupon được xác minh trong PostgreSQL.

async Task<IResult> CreateStandardOrderAsync(HttpContext ctx, CreateOrderRequest req)
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;

    ctx.Items["SkipApiStateSave"] = true;

    var receiverName = (req.ReceiverName ?? "").Trim();
    var receiverPhone = (req.ReceiverPhone ?? "").Trim();
    var shippingAddress = (req.ShippingAddress ?? "").Trim();
    var note = (req.Note ?? "").Trim();
    if (receiverName.Length is < 2 or > 100)
        return Msg(400, "Tên người nhận phải từ 2 đến 100 ký tự");
    if (!System.Text.RegularExpressions.Regex.IsMatch(receiverPhone, @"^[0-9+()\-\s]{8,20}$"))
        return Msg(400, "Số điện thoại người nhận không hợp lệ");
    if (shippingAddress.Length is < 5 or > 500)
        return Msg(400, "Địa chỉ nhận hàng phải từ 5 đến 500 ký tự");
    if (note.Length > 500)
        return Msg(400, "Ghi chú không được vượt quá 500 ký tự");

    var user = GetCurrentUser(ctx)!;
    var result = await orderRepository.CreateOrderFromCartAsync(
        user.Id, receiverName, receiverPhone, shippingAddress, note, req.CouponCode, ctx.RequestAborted, req.Items, req.PaymentMethod);
    if (!result.Success || result.Order is null)
        return Results.Json(
            new { message = result.Message },
            statusCode: result.StatusCode);

    lock (dataLock)
    {
        foreach (var stock in result.StockByVariant)
        {
            var variant = products.SelectMany(product => product.Variants)
                .FirstOrDefault(item => item.Id == stock.Key);
            if (variant is not null) variant.Stock = stock.Value;
        }

        orders.Add(result.Order);
        if (req.Items is null) carts.Remove(user.Id);
    }
    return Results.Created($"/api/orders/{result.Order.Id}", OrderView(result.Order));
}

app.MapPost("/api/orders",
    async Task<IResult> (
        HttpContext ctx,
        CreateOrderRequest req,
        GhnService ghnService) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    ctx.Items["SkipApiStateSave"] = true;
    // Khi GHN đang tắt, giữ luồng checkout hiện tại của main.
    // Không âm thầm bỏ phí GHN nếu khách đã gửi yêu cầu Shipping.
    if (!builder.Configuration.GetValue<bool>("Ghn:EnableCheckout"))
    {
        if (req.Shipping is not null)
            return Msg(503, "Shipping GHN chưa được kích hoạt. Vui lòng tải lại trang.");

        return await CreateStandardOrderAsync(ctx, req);
    }

    var receiverName =
        (req.ReceiverName ?? "").Trim();

    var receiverPhone =
        (req.ReceiverPhone ?? "").Trim();

    var note =
        (req.Note ?? "").Trim();

    var paymentMethod =
        (req.PaymentMethod ?? "")
            .Trim()
            .ToLowerInvariant();

    // Kiểm tra thông tin người nhận
    if (receiverName.Length is < 2 or > 100)
    {
        return Msg(400,
            "Tên người nhận phải từ 2 đến 100 ký tự.");
    }

    if (!System.Text.RegularExpressions.Regex.IsMatch(
        receiverPhone,
        @"^[0-9+()\-\s]{8,20}$"))
    {
        return Msg(400,
            "Số điện thoại người nhận không hợp lệ.");
    }

    if (note.Length > 500)
    {
        return Msg(400,
            "Ghi chú không được vượt quá 500 ký tự.");
    }

    // Kiểm tra dữ liệu Shipping
    if (req.Shipping is null
        || req.ExpectedTotal is null
        || req.ExpectedShippingFee is null
        || req.CheckoutRequestId is null
        || req.CheckoutRequestId == Guid.Empty)
    {
        return Msg(400,
            "Vui lòng tính phí vận chuyển trước khi đặt hàng.");
    }

    // SePay được khởi tạo qua endpoint payments sau khi tạo đơn.
    if (paymentMethod is not ("cod" or "bank_transfer"))
    {
        return Msg(400, "Phương thức thanh toán không hợp lệ.");
    }

    var user = GetCurrentUser(ctx)!;

    try
    {
        var result =
            await orderRepository.CreateGhnOrderFromCartAsync(
                user.Id,
                receiverName,
                receiverPhone,
                note,
                req.Shipping,
                req.ExpectedTotal.Value,
                req.ExpectedShippingFee.Value,
                paymentMethod,
                req.CheckoutRequestId.Value,
                ghnService,
                ctx.RequestAborted);

        if (!result.Success || result.Order is null)
        {
            return Results.Json(
                new { message = result.Message },
                statusCode: result.StatusCode);
        }

        // Đồng bộ dữ liệu với bộ nhớ backend hiện có
        lock (dataLock)
        {
            foreach (var stock in result.StockByVariant)
            {
                var variant = products
                    .SelectMany(product => product.Variants)
                    .FirstOrDefault(item =>
                        item.Id == stock.Key);

                if (variant is not null)
                {
                    variant.Stock = stock.Value;
                }
            }

            if (!orders.Any(
                order => order.Id == result.Order.Id))
            {
                orders.Add(result.Order);
            }
        }

        return Results.Created(
            $"/api/orders/{result.Order.Id}",
            OrderView(result.Order));
    }
    catch (Exception ex)
        when (ex is HttpRequestException
                 or InvalidOperationException
                 or System.Text.Json.JsonException
                 or TaskCanceledException)
    {
        return Results.Problem(
            "Không thể hoàn tất đơn hàng. "
            + "Vui lòng kiểm tra lịch sử đơn "
            + "trước khi thử lại.",
            statusCode: 502);
    }
});

// Danh sách đơn của người dùng hiện tại

// Danh sách đơn hàng lấy trực tiếp từ PostgreSQL
app.MapGet("/api/orders/{id:int:min(1)}/invoice", async Task<IResult> (HttpContext ctx, int id) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var uid = GetCurrentUser(ctx)!.Id;
    var order = (await orderRepository.GetCustomerOrdersAsync(uid, id, ctx.RequestAborted)).SingleOrDefault();
    if (order is null) return Results.NotFound();
    string? method = null;
    if (mailEnabled)
    {
        await using var conn = new Npgsql.NpgsqlConnection(connectionString);
        await conn.OpenAsync(ctx.RequestAborted);
        await using var cmd = new Npgsql.NpgsqlCommand(
            "SELECT method FROM public.order_confirmation_mail WHERE orderid=@id", conn);
        cmd.Parameters.AddWithValue("id", id);
        method = await cmd.ExecuteScalarAsync(ctx.RequestAborted) as string;
    }
    ctx.Response.Headers.CacheControl = "private, no-store";
    return Results.File(InvoiceService.Generate(order, method), "application/pdf", $"OWNIVERSE-{id}.pdf");
});

app.MapGet("/api/orders",
    async Task<IResult> (HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    var user = GetCurrentUser(ctx)!;

    ctx.Response.Headers["Cache-Control"] =
        "no-store";

    var customerOrders =
        await orderRepository.GetCustomerOrdersAsync(
            user.Id,
            ct: ctx.RequestAborted);

    return Results.Ok(
        customerOrders
            .Select(OrderView)
            .ToList());
});

// Chi tiết đơn hàng lấy trực tiếp từ PostgreSQL
app.MapGet("/api/orders/{id:int}",
    async Task<IResult> (
        int id,
        HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    if (id <= 0)
        return Msg(400, "Mã đơn không hợp lệ.");

    var user = GetCurrentUser(ctx)!;

    ctx.Response.Headers["Cache-Control"] =
        "no-store";

    var customerOrders =
        await orderRepository.GetCustomerOrdersAsync(
            user.Id,
            id,
            ctx.RequestAborted);

    var order = customerOrders.FirstOrDefault();

    return order is null
        ? Msg(404, "Không tìm thấy đơn hàng")
        : Results.Ok(OrderView(order));
});

// CUSTOMER - Hủy đơn hàng (chỉ chủ đơn, khi đơn còn Pending/Confirmed,
// chưa có vận đơn GHN và chưa thanh toán)
app.MapPost("/api/orders/{id:int}/cancel",
    async Task<IResult> (
        int id,
        HttpContext ctx,
        CancelOrderRequest? req) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    if (id <= 0)
        return Msg(400, "Mã đơn hàng không hợp lệ.");

    if (req?.Reason is { Length: > 500 })
        return Msg(400, "Lý do hủy quá dài.");

    var user = GetCurrentUser(ctx)!;

    var customerOrders =
        await orderRepository.GetCustomerOrdersAsync(
            user.Id,
            id,
            ctx.RequestAborted);

    var order = customerOrders.FirstOrDefault();

    if (order is null)
        return Msg(404, "Không tìm thấy đơn hàng");

    var currentStatus = (order.Status ?? "").Trim();

    if (!currentStatus.Equals("Pending", StringComparison.OrdinalIgnoreCase)
        && !currentStatus.Equals("Confirmed", StringComparison.OrdinalIgnoreCase))
    {
        return Msg(409,
            "Đơn hàng đã được xử lý nên không thể hủy trực tiếp. "
            + "Vui lòng liên hệ shop nếu cần hỗ trợ.");
    }

    var paymentStatus = (await orderRepository.GetCustomerPaymentStatusAsync(
        id,
        user.Id,
        ctx.RequestAborted))?.Trim().ToLowerInvariant();

    if (paymentStatus is "paid" or "success" or "completed")
    {
        return Msg(409,
            "Đơn hàng đã được thanh toán. "
            + "Vui lòng liên hệ shop để được hoàn tiền.");
    }

    if (order.CancelRequestedAt is not null)
        return Msg(409, "Yêu cầu hủy đơn đang chờ shop duyệt.");

    if (await adminRepository.HasShipmentAsync(id, ctx.RequestAborted))
        return Msg(409,
            "Đơn hàng đã có vận đơn nên không thể yêu cầu hủy trực tuyến. "
            + "Vui lòng liên hệ shop.");

    var reason = string.IsNullOrWhiteSpace(req?.Reason)
        ? null
        : req.Reason.Trim();

    var requested = await adminRepository.RequestOrderCancelAsync(
        id, user.Id, reason, ctx.RequestAborted);

    if (!requested)
        return Msg(409, "Yêu cầu hủy đơn đang chờ shop duyệt.");

    lock (dataLock)
    {
        var cachedOrder = orders.FirstOrDefault(o => o.Id == id);
        if (cachedOrder is not null)
        {
            cachedOrder.CancelRequestedAt = DateTime.UtcNow;
            cachedOrder.CancelReason = reason;
        }
    }

    ctx.Items["SkipApiStateSave"] = true;

    return Results.Ok(new
    {
        message = "Đã gửi yêu cầu hủy đơn. Shop sẽ xem xét và phản hồi.",
        status = currentStatus,
        cancelRequested = true
    });
});

// CUSTOMER - Theo dõi vận đơn GHN
app.MapGet("/api/orders/{id:int}/tracking",
    async Task<IResult> (
        int id,
        HttpContext ctx,
        GhnService ghnService) =>
{
    if (CheckRole(ctx, Roles.Customer)
        is { } denied)
    {
        return denied;
    }

    ctx.Items["SkipApiStateSave"] = true;

    ctx.Response.Headers["Cache-Control"] =
        "no-store";

    if (id <= 0)
    {
        return Msg(400,
            "Mã đơn hàng không hợp lệ.");
    }

    var user = GetCurrentUser(ctx)!;

    int.TryParse(
        builder.Configuration["Ghn:ShopId"],
        out var shopId);

    try
    {
        var result =
            await shippingRepository.GetTrackingAsync(
                id,
                user.Id,
                shopId,
                ghnService,
                ctx.RequestAborted);

        if (result.Error is not null)
        {
            return Results.Json(
                new { message = result.Error },
                statusCode: result.StatusCode
            );
        }

        return Results.Ok(result.Data);
    }
    catch (Npgsql.NpgsqlException)
    {
        return Msg(503,
            "Không thể tải thông tin vận chuyển.");
    }
});

app.MapGet("/api/orders/{id:int}/payment",
    async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied)
        return denied;

    var user = GetCurrentUser(ctx)!;

    var payment = await orderRepository.GetCustomerPaymentAsync(
        id,
        user.Id,
        ctx.RequestAborted);

    return Results.Ok(new
    {
        payment
    });
});

app.MapPost("/api/orders/{id:int}/payments",
    async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    var total = await orderRepository.GetOrderTotalAsync(id, user.Id, ctx.RequestAborted);
    if (total is null) return Msg(404, "Khong tim thay don hang");
    var result = await orderRepository.CreatePaymentAsync(id, user.Id, total.Value, ctx.RequestAborted);
    if (result is null) return Msg(409, "Khong the tao thanh toan");
    return Results.Ok(new { paymentId = result.Value.PaymentId, paymentCode = result.Value.PaymentCode, amount = result.Value.Amount, expiresAt = result.Value.ExpiresAt, status = "Pending" });
});

app.MapGet("/api/orders/{id:int}/payment-status",
    async Task<IResult> (int id, HttpContext ctx) =>
{
    if (CheckRole(ctx, Roles.Customer) is { } denied) return denied;
    var user = GetCurrentUser(ctx)!;
    var status = await orderRepository.GetPaymentStatusAsync(id, user.Id, ctx.RequestAborted);
    if (status is null) return Msg(404, "Khong tim thay thanh toan");
    return Results.Ok(status);
});

// =====================================================
// GHN SHIPPING WEBHOOK
// =====================================================

app.MapPost("/api/webhooks/ghn",
    async Task<IResult> (
        HttpContext ctx,
        GhnWebhookRequest req) =>
{
    ctx.Items["SkipApiStateSave"] = true;

    // Chưa cho phép webhook khi chưa cấu hình môi trường
    if (!builder.Configuration.GetValue<bool>(
        "Ghn:EnableWebhook"))
    {
    return Msg(503,
        "GHN Webhook chưa được kích hoạt.");
    }
    // 1. Đọc secret từ cấu hình backend
    var secret =
        builder.Configuration["Ghn:WebhookSecret"];

    if (string.IsNullOrWhiteSpace(secret)
        || secret.Length < 32)
    {
        return Msg(503,
            "GHN Webhook chưa được cấu hình.");
    }

    // 2. Xác minh custom header từ GHN
    var receivedSecret =
        ctx.Request.Headers[
            "X-Owniverse-GHN-Secret"
        ].ToString();

    var validSecret =
        System.Security.Cryptography
            .CryptographicOperations
            .FixedTimeEquals(
                System.Text.Encoding.UTF8
                    .GetBytes(secret),

                System.Text.Encoding.UTF8
                    .GetBytes(receivedSecret)
            );

    if (!validSecret)
    {
        return Msg(401,
            "Webhook không được xác thực.");
    }

    // 3. Kiểm tra ShopId
    if (!int.TryParse(
            builder.Configuration["Ghn:ShopId"],
            out var configuredShopId)
        || configuredShopId <= 0)
    {
        return Msg(503,
            "Chưa cấu hình GHN ShopId.");
    }

    if (req.ShopID != configuredShopId)
    {
        return Msg(403,
            "GHN ShopId không hợp lệ.");
    }

    // 4. Xử lý và lưu webhook
    try
    {
        var statusCode =
            await shippingRepository
                .ApplyGhnWebhookAsync(
                    req,
                    ctx.RequestAborted
                );

        if (statusCode == 400)
        {
            return Msg(400,
                "Dữ liệu webhook không hợp lệ.");
        }

        if (statusCode == 503)
        {
            return Msg(503,
                "Vận đơn chưa được đồng bộ.");
        }

        return Results.Ok(
            new { success = true }
        );
    }
    catch (Npgsql.NpgsqlException)
    {
        return Msg(503,
            "Không thể lưu trạng thái vận chuyển.");
    }
});

app.MapPost("/api/webhooks/sepay",
    async Task<IResult> (HttpContext ctx) =>
{
    var secret = Environment.GetEnvironmentVariable("SePay__BankWebhookSecret");
    if (string.IsNullOrWhiteSpace(secret))
    {
        app.Logger.LogError("SePay bank webhook HMAC secret is not configured.");
        return Msg(503, "SePay webhook chua duoc cau hinh");
    }

    using var reader = new StreamReader(ctx.Request.Body);
    var raw = await reader.ReadToEndAsync(ctx.RequestAborted);
    var timestampHeader = ctx.Request.Headers["X-SePay-Timestamp"].ToString();
    if (!long.TryParse(timestampHeader, NumberStyles.None, CultureInfo.InvariantCulture, out var timestamp))
        return Msg(401, "Thoi gian webhook khong hop le");

    const long timestampToleranceSeconds = 300;
    var currentTimestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
    if (timestamp < currentTimestamp - timestampToleranceSeconds ||
        timestamp > currentTimestamp + timestampToleranceSeconds)
        return Msg(401, "Webhook da het han");

    var signature = ctx.Request.Headers["X-SePay-Signature"].ToString();
    var signedPayload = Encoding.UTF8.GetBytes(timestampHeader + "." + raw);
    using (var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret)))
    {
        var hash = Convert.ToHexString(hmac.ComputeHash(signedPayload)).ToLowerInvariant();
        var expectedSignature = Encoding.UTF8.GetBytes("sha256=" + hash);
        if (!CryptographicOperations.FixedTimeEquals(
            expectedSignature,
            Encoding.UTF8.GetBytes(signature)))
            return Msg(401, "Chu ky khong hop le");
    }

    string providerId;
    string? paymentCode;
    string transactionContent;
    string accountNumber;
    string transferType;
    decimal amount;
    DateTime transactionDate;
    try
    {
        using var doc = System.Text.Json.JsonDocument.Parse(raw);
        var root = doc.RootElement;
        if (root.ValueKind != System.Text.Json.JsonValueKind.Object ||
            !root.TryGetProperty("id", out var idElement) ||
            idElement.ValueKind != System.Text.Json.JsonValueKind.Number ||
            !idElement.TryGetInt64(out var transactionId) ||
            transactionId < 0 ||
            !root.TryGetProperty("accountNumber", out var accountNumberElement) ||
            accountNumberElement.ValueKind != System.Text.Json.JsonValueKind.String ||
            string.IsNullOrWhiteSpace(accountNumberElement.GetString()) ||
            !root.TryGetProperty("transferType", out var transferTypeElement) ||
            transferTypeElement.ValueKind != System.Text.Json.JsonValueKind.String ||
            !root.TryGetProperty("transferAmount", out var amountElement) ||
            amountElement.ValueKind != System.Text.Json.JsonValueKind.Number ||
            !amountElement.TryGetDecimal(out amount) ||
            amount <= 0 ||
            !root.TryGetProperty("content", out var contentElement) ||
            contentElement.ValueKind != System.Text.Json.JsonValueKind.String ||
            !root.TryGetProperty("transactionDate", out var transactionDateElement) ||
            transactionDateElement.ValueKind != System.Text.Json.JsonValueKind.String ||
            !DateTime.TryParse(
                transactionDateElement.GetString(),
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out transactionDate) ||
            !root.TryGetProperty("code", out var paymentCodeElement) ||
            paymentCodeElement.ValueKind is not (
                System.Text.Json.JsonValueKind.String or System.Text.Json.JsonValueKind.Null))
            return Msg(400, "Payload webhook khong hop le");

        providerId = transactionId.ToString(CultureInfo.InvariantCulture);
        accountNumber = accountNumberElement.GetString()!;
        transferType = transferTypeElement.GetString()!.Trim();
        transactionContent = contentElement.GetString()!;
        paymentCode = paymentCodeElement.ValueKind == System.Text.Json.JsonValueKind.String
            ? paymentCodeElement.GetString()?.Trim()
            : null;
    }
    catch (System.Text.Json.JsonException)
    {
        return Msg(400, "Payload webhook khong hop le");
    }

    if (providerId == "0")
    {
        app.Logger.LogInformation("Acknowledging SePay test webhook without processing a payment.");
        return Results.Ok(new { success = true });
    }

    var expectedAccountNumber = Environment.GetEnvironmentVariable("SePay__AccountNumber");
    if (string.IsNullOrWhiteSpace(expectedAccountNumber))
    {
        app.Logger.LogError("SePay bank account number is not configured.");
        return Msg(503, "Tai khoan nhan webhook chua duoc cau hinh");
    }
    if (!string.Equals(accountNumber, expectedAccountNumber, StringComparison.Ordinal))
    {
        app.Logger.LogWarning(
            "Ignoring SePay transaction {TransactionId} for an unexpected bank account.",
            providerId);
        return Results.Ok(new { success = true });
    }

    if (!string.Equals(transferType, "in", StringComparison.OrdinalIgnoreCase))
    {
        app.Logger.LogInformation("Ignoring outgoing SePay transaction {TransactionId}.", providerId);
        return Results.Ok(new { success = true });
    }

    var paymentCodes = new List<string>();
    if (!string.IsNullOrWhiteSpace(paymentCode))
    {
        if (paymentCode.StartsWith("SP", StringComparison.OrdinalIgnoreCase))
            paymentCodes.Add("SEVQR " + paymentCode);
        paymentCodes.Add(paymentCode);
    }

    var contentCodeMatch = System.Text.RegularExpressions.Regex.Match(
        transactionContent,
        @"(?<![A-Z0-9])SEVQR[0-9]{5,14}(?![A-Z0-9])",
        System.Text.RegularExpressions.RegexOptions.IgnoreCase |
        System.Text.RegularExpressions.RegexOptions.CultureInvariant);
    if (contentCodeMatch.Success &&
        !paymentCodes.Contains(contentCodeMatch.Value, StringComparer.OrdinalIgnoreCase))
    {
        paymentCodes.Add(contentCodeMatch.Value);
        app.Logger.LogInformation(
            "Using payment code found in SePay transaction content for transaction {TransactionId}.",
            providerId);
    }

    if (paymentCodes.Count == 0)
    {
        app.Logger.LogWarning(
            "Acknowledging SePay transaction {TransactionId} with no recognized payment code.",
            providerId);
        return Results.Ok(new { success = true });
    }

    var paymentUpdated = false;
    foreach (var code in paymentCodes)
    {
        paymentUpdated = await orderRepository.MarkPaymentPaidAsync(
            code,
            providerId,
            amount,
            transactionDate,
            raw,
            ctx.RequestAborted);
        if (paymentUpdated) break;
    }

    if (!paymentUpdated)
        app.Logger.LogWarning(
            "Acknowledging unmatched or duplicate SePay transaction {TransactionId} with payment code {PaymentCode}.",
            providerId,
            paymentCode);

    return Results.Ok(new { success = true });
});

// Ghi mọi thay đổi thành công vào SQL trước khi trả phản hồi thành công cho client.
app.Use(async (ctx, next) =>
{
    if (HttpMethods.IsGet(ctx.Request.Method) ||
        HttpMethods.IsHead(ctx.Request.Method) ||
        HttpMethods.IsOptions(ctx.Request.Method))
    {
        await next();
        return;
    }

    var originalBody = ctx.Response.Body;
    await using var bufferedBody = new MemoryStream();
    ctx.Response.Body = bufferedBody;
    try
    {
        await next();
        if (ctx.Response.StatusCode < StatusCodes.Status400BadRequest &&
            ctx.Items["SkipApiStateSave"] is not true)
        {
            try
            {
                await database.SaveAsync(
                    users, artists, categories, products, communities, communityMembers,
                    passwordResetTokens, carts, orders);
            }
            catch (Exception ex)
            {
                app.Logger.LogError(ex, "Failed to commit API state to PostgreSQL.");
                ctx.Response.StatusCode = StatusCodes.Status500InternalServerError;
                ctx.Response.ContentType = "application/json; charset=utf-8";
                ctx.Response.Headers.ContentLength = null;
                bufferedBody.SetLength(0);
                await System.Text.Json.JsonSerializer.SerializeAsync(
                    bufferedBody,
                    new { message = "Không thể lưu dữ liệu vào database. Vui lòng thử lại." });
            }
        }
    }
    finally
    {
        ctx.Response.Body = originalBody;
    }

    bufferedBody.Position = 0;
    await bufferedBody.CopyToAsync(originalBody);
});

// =====================================================
// Địa chỉ/cổng lấy từ profile cấu hình khi chạy dotnet run.
// =====================================================
app.MapPost("/api/payments/sepay/ipn",
    async Task<IResult> (HttpContext ctx) =>
{
    using var reader = new StreamReader(ctx.Request.Body);
    var raw = await reader.ReadToEndAsync(ctx.RequestAborted);

    var secret = Environment.GetEnvironmentVariable("SePay__WebhookSecret");
    if (!string.IsNullOrWhiteSpace(secret))
    {
        var sig = ctx.Request.Headers["X-Secret-Key"].ToString();
        if (sig != secret) return Msg(401, "Chu ky khong hop le");
    }

    string? paymentCode = null;
    string? providerId = null;
    decimal amount = 0;
    try
    {
        using var doc = System.Text.Json.JsonDocument.Parse(raw);
        var root = doc.RootElement;
        if (root.TryGetProperty("order", out var order))
        {
            if (order.TryGetProperty("order_invoice_number", out var inv)) paymentCode = inv.GetString();
            if (order.TryGetProperty("order_amount", out var amt)) amount = decimal.Parse(amt.GetString() ?? "0");
        }
        if (root.TryGetProperty("id", out var idEl)) providerId = idEl.ToString();
    }
    catch { return Msg(400, "Payload khong hop le"); }

    if (string.IsNullOrWhiteSpace(paymentCode)) paymentCode = "unknown";
    if (string.IsNullOrWhiteSpace(providerId)) providerId = Guid.NewGuid().ToString();

    await orderRepository.MarkPaymentPaidAsync(paymentCode!, providerId!, amount, null, raw, ctx.RequestAborted);
    return Results.Ok(new { success = true });
});

app.Run();

public sealed record RegistrationCodeInput(string? Email, string? Otp = null);
