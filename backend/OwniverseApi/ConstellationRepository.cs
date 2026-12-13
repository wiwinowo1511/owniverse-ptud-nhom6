using Dapper;
using Npgsql;

// =====================================================
// CHÒM SAO (CONSTELLATION) - điểm sao theo nghệ sĩ
// Mỗi nghệ sĩ có một chòm sao gồm nhiều ngôi sao. Khi khách đặt hàng
// thành công, toàn bộ sao của chòm sao nghệ sĩ đó được "thắp sáng"
// (idempotent theo đơn: gọi lại cùng một đơn không thắp trùng).
// Thắp đủ số sao theo mốc sẽ mở khóa quà tương ứng.
// =====================================================

public sealed record ConstellationStar(int Index, string Name, double X, double Y, string Description);

public sealed record ConstellationReward(int RequiredStars, string Name, string Description, string Badge, bool Unlocked);

public sealed record ConstellationView(
    string Slug,
    string Name,
    string Color,
    IReadOnlyList<ConstellationStar> Stars,
    IReadOnlyList<int> Lit,
    IReadOnlyList<ConstellationReward> Rewards);

public sealed record MyConstellation(IReadOnlyList<int> Lit, IReadOnlyList<int> UnlockedRewardStars);

public sealed record ConstellationAward(
    string Slug,
    IReadOnlyList<int> NewlyLit,
    IReadOnlyList<int> Lit,
    int TotalStars,
    IReadOnlyList<int> RewardsUnlocked);

public sealed record AwardStarsResult(IReadOnlyList<ConstellationAward> Awards);

public sealed class ConstellationRepository(string connectionString)
{
    private sealed record SeedReward(int RequiredStars, string Name, string Description, string Badge);

    private sealed record SeedConstellation(
        string Slug,
        string Name,
        string Color,
        ConstellationStar[] Stars,
        SeedReward[] Rewards);

    // Dữ liệu khởi tạo đồng bộ với js/data/constellations.js (phía frontend).
    private static readonly SeedConstellation[] SeedData =
    [
        new SeedConstellation(
            "kairo", "KAIRO", "#38bdf8",
            [
                new ConstellationStar(1, "Bình Minh", 8, 34, "Ngôi sao đầu tiên của chòm sao KAIRO."),
                new ConstellationStar(2, "Thủy Triều", 24, 22, "Làn sóng mở đầu cho hành trình thắp sáng."),
                new ConstellationStar(3, "Cá Heo", 40, 30, "Chú cá heo dẫn lối qua đại dương ánh sao."),
                new ConstellationStar(4, "Ánh Sao", 54, 18, "Điểm sáng giữa bầu trời đêm KAIRO."),
                new ConstellationStar(5, "Đại Dương", 70, 26, "Vùng biển sâu nơi các vì sao hội tụ."),
                new ConstellationStar(6, "Aurora", 88, 32, "Ngôi sao cuối cùng hoàn thiện chòm sao KAIRO."),
            ],
            [
                new SeedReward(2, "Photocard Aurora Blue", "Photocard phiên bản Aurora Blue độc quyền.", "🖼️"),
                new SeedReward(4, "Huy hiệu Cá Heo", "Huy hiệu cá heo dành cho người hâm mộ KAIRO.", "🐬"),
                new SeedReward(6, "First Light (Demo)", "Phần quà demo 'First Light'.", "🎵"),
            ]),
        new SeedConstellation(
            "mira", "MIRA", "#fdba74",
            [
                new ConstellationStar(1, "Điểm Bắt Đầu", 8, 28, "Ngôi sao đầu tiên của chòm sao MIRA."),
                new ConstellationStar(2, "Vòng Quay", 20, 16, "Bước khởi đầu cho vòng quay ánh sáng."),
                new ConstellationStar(3, "Ánh Peach", 34, 24, "Sắc cam đào ấm áp của MIRA."),
                new ConstellationStar(4, "Quỹ Đạo", 46, 14, "Đường quỹ đạo nâng các vì sao lên cao."),
                new ConstellationStar(5, "Điểm Cực", 58, 24, "Điểm cực đạt độ sáng giữa chòm sao."),
                new ConstellationStar(6, "Hào Quang", 70, 16, "Hào quang bao quanh chòm sao MIRA."),
                new ConstellationStar(7, "Thăng Hoa", 82, 26, "Khoảnh khắc thăng hoa trước khi chốt sao."),
                new ConstellationStar(8, "Orbit", 92, 20, "Ngôi sao cuối cùng hoàn thiện chòm sao MIRA."),
            ],
            [
                new SeedReward(3, "Photocard Peach Aurora", "Photocard phiên bản Peach Aurora độc quyền.", "🖼️"),
                new SeedReward(6, "Huy hiệu Bươm Bướm", "Huy hiệu bươm bướm dành cho người hâm mộ MIRA.", "🦋"),
                new SeedReward(8, "Orbit (Demo)", "Phần quà demo 'Orbit'.", "🎵"),
            ]),
        new SeedConstellation(
            "rhea", "RHEA", "#ef4444",
            [
                new ConstellationStar(1, "Tia Lửa Đầu", 10, 36, "Ngôi sao đầu tiên của chòm sao RHEA."),
                new ConstellationStar(2, "Hoa Hồng", 22, 22, "Đóa hồng đầu tiên nở giữa bầu trời."),
                new ConstellationStar(3, "Đóa Đỏ", 36, 30, "Sắc đỏ rực rỡ của chòm sao RHEA."),
                new ConstellationStar(4, "Nhịp Tim", 48, 16, "Nhịp đập mạnh mẽ thắp sáng bầu trời."),
                new ConstellationStar(5, "Ánh Crimson", 60, 28, "Ánh sáng crimson đầy nội lực."),
                new ConstellationStar(6, "Đam Mê", 72, 18, "Ngọn lửa đam mê không ngừng cháy."),
                new ConstellationStar(7, "Rực Rỡ", 82, 30, "Điểm sáng rực rỡ trước ngôi sao cuối cùng."),
                new ConstellationStar(8, "Toàn Thắng", 90, 24, "Khoảnh khắc toàn thắng đang đến gần."),
                new ConstellationStar(9, "ECLIPSE", 50, 44, "Ngôi sao cuối cùng hoàn thiện chòm sao RHEA."),
            ],
            [
                new SeedReward(3, "Photocard Crimson Red", "Photocard phiên bản Crimson Red độc quyền.", "🖼️"),
                new SeedReward(6, "Huy hiệu Hoa Hồng", "Huy hiệu hoa hồng dành cho người hâm mộ RHEA.", "🌹"),
                new SeedReward(9, "ECLIPSE (Demo)", "Phần quà demo 'ECLIPSE'.", "🎵"),
            ]),
    ];

    private sealed class StarRow
    {
        public int Index { get; set; }
        public string Name { get; set; } = "";
        public double X { get; set; }
        public double Y { get; set; }
        public string Description { get; set; } = "";
    }

    private sealed class RewardRow
    {
        public int RequiredStars { get; set; }
        public string Name { get; set; } = "";
        public string Description { get; set; } = "";
        public string Badge { get; set; } = "";
        public bool Unlocked { get; set; }
    }

    private sealed class SlugStarRow
    {
        public string Slug { get; set; } = "";
        public int StarIndex { get; set; }
    }

    private sealed class SlugRewardRow
    {
        public string Slug { get; set; } = "";
        public int RequiredStars { get; set; }
    }

    private sealed class RewardCandidateRow
    {
        public int RewardId { get; set; }
        public int RequiredStars { get; set; }
    }

    private static string NormalizeSlug(string slug) => slug.Trim().ToLowerInvariant();

    // Tạo bảng (nếu chưa có) và nạp dữ liệu sao/quà khởi tạo. Chạy lúc khởi động backend.
    public async Task EnsureSchemaAsync(CancellationToken cancellationToken = default)
    {
        const string ddl = """
            CREATE TABLE IF NOT EXISTS public.constellation_stars (
                "starid" SERIAL PRIMARY KEY,
                "slug" TEXT NOT NULL,
                "starindex" INT NOT NULL,
                "name" TEXT NOT NULL,
                "x" DOUBLE PRECISION NOT NULL,
                "y" DOUBLE PRECISION NOT NULL,
                "description" TEXT NOT NULL DEFAULT '',
                UNIQUE ("slug", "starindex")
            );
            CREATE TABLE IF NOT EXISTS public.constellation_rewards (
                "rewardid" SERIAL PRIMARY KEY,
                "slug" TEXT NOT NULL,
                "requiredstars" INT NOT NULL,
                "name" TEXT NOT NULL,
                "description" TEXT NOT NULL DEFAULT '',
                "badge" TEXT NOT NULL DEFAULT '',
                UNIQUE ("slug", "requiredstars")
            );
            CREATE TABLE IF NOT EXISTS public.user_stars (
                "id" SERIAL PRIMARY KEY,
                "userid" INT NOT NULL,
                "slug" TEXT NOT NULL,
                "starindex" INT NOT NULL,
                "source" TEXT NOT NULL,
                "orderid" INT NULL,
                "createdat" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                UNIQUE ("userid", "source", "slug", "starindex")
            );
            CREATE INDEX IF NOT EXISTS "idx_user_stars_user_slug"
                ON public.user_stars ("userid", "slug");
            CREATE TABLE IF NOT EXISTS public.user_rewards (
                "id" SERIAL PRIMARY KEY,
                "userid" INT NOT NULL,
                "rewardid" INT NOT NULL,
                "unlockedat" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                UNIQUE ("userid", "rewardid")
            );
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await connection.ExecuteAsync(new CommandDefinition(ddl, cancellationToken: cancellationToken));

        foreach (var constellation in SeedData)
        {
            foreach (var star in constellation.Stars)
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    """
                    INSERT INTO public.constellation_stars ("slug", "starindex", "name", "x", "y", "description")
                    VALUES (@Slug, @Index, @Name, @X, @Y, @Description)
                    ON CONFLICT ("slug", "starindex") DO NOTHING;
                    """,
                    new { constellation.Slug, star.Index, star.Name, star.X, star.Y, star.Description },
                    cancellationToken: cancellationToken));
            }

            foreach (var reward in constellation.Rewards)
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    """
                    INSERT INTO public.constellation_rewards ("slug", "requiredstars", "name", "description", "badge")
                    VALUES (@Slug, @RequiredStars, @Name, @Description, @Badge)
                    ON CONFLICT ("slug", "requiredstars") DO NOTHING;
                    """,
                    new
                    {
                        constellation.Slug, reward.RequiredStars,
                        reward.Name, reward.Description, reward.Badge
                    },
                    cancellationToken: cancellationToken));
            }
        }
    }

    // Chi tiết một chòm sao kèm danh sách sao đã thắp của người xem (userId = 0 nếu chưa đăng nhập).
    public async Task<ConstellationView?> GetConstellationAsync(
        string slug, int userId, CancellationToken cancellationToken = default)
    {
        var normalized = NormalizeSlug(slug);
        if (normalized.Length == 0) return null;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        var starRows = (await connection.QueryAsync<StarRow>(new CommandDefinition(
            """
            SELECT "starindex" AS Index, "name" AS Name, "x" AS X, "y" AS Y, "description" AS Description
            FROM public.constellation_stars
            WHERE "slug" = @Slug
            ORDER BY "starindex";
            """,
            new { Slug = normalized }, cancellationToken: cancellationToken))).ToList();

        if (starRows.Count == 0) return null;

        var rewardRows = (await connection.QueryAsync<RewardRow>(new CommandDefinition(
            """
            SELECT r."requiredstars" AS RequiredStars, r."name" AS Name,
                   r."description" AS Description, r."badge" AS Badge,
                   (@UserId > 0 AND EXISTS (
                       SELECT 1 FROM public.user_rewards ur
                       WHERE ur."userid" = @UserId AND ur."rewardid" = r."rewardid"
                   )) AS Unlocked
            FROM public.constellation_rewards r
            WHERE r."slug" = @Slug
            ORDER BY r."requiredstars";
            """,
            new { Slug = normalized, UserId = userId }, cancellationToken: cancellationToken))).ToList();

        var lit = userId > 0
            ? (await connection.QueryAsync<int>(new CommandDefinition(
                """
                SELECT DISTINCT "starindex"
                FROM public.user_stars
                WHERE "userid" = @UserId AND "slug" = @Slug
                ORDER BY "starindex";
                """,
                new { Slug = normalized, UserId = userId }, cancellationToken: cancellationToken))).ToList()
            : new List<int>();

        var meta = SeedData.FirstOrDefault(item => item.Slug == normalized);
        return new ConstellationView(
            normalized,
            meta?.Name ?? normalized.ToUpperInvariant(),
            meta?.Color ?? "#38bdf8",
            starRows.Select(row => new ConstellationStar(row.Index, row.Name, row.X, row.Y, row.Description)).ToList(),
            lit,
            rewardRows.Select(row => new ConstellationReward(
                row.RequiredStars, row.Name, row.Description, row.Badge, row.Unlocked)).ToList());
    }

    // Toàn bộ sao đã thắp và quà đã mở khóa của một người dùng, gom theo slug.
    public async Task<Dictionary<string, MyConstellation>> GetMineAsync(
        int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        var litRows = await connection.QueryAsync<SlugStarRow>(new CommandDefinition(
            """
            SELECT "slug" AS Slug, "starindex" AS StarIndex
            FROM public.user_stars
            WHERE "userid" = @UserId
            ORDER BY "slug", "starindex";
            """,
            new { UserId = userId }, cancellationToken: cancellationToken));

        var rewardRows = await connection.QueryAsync<SlugRewardRow>(new CommandDefinition(
            """
            SELECT r."slug" AS Slug, r."requiredstars" AS RequiredStars
            FROM public.user_rewards ur
            INNER JOIN public.constellation_rewards r ON r."rewardid" = ur."rewardid"
            WHERE ur."userid" = @UserId
            ORDER BY r."slug", r."requiredstars";
            """,
            new { UserId = userId }, cancellationToken: cancellationToken));

        var litBySlug = new Dictionary<string, List<int>>(StringComparer.Ordinal);
        foreach (var row in litRows)
        {
            if (!litBySlug.TryGetValue(row.Slug, out var list))
                litBySlug[row.Slug] = list = [];
            if (!list.Contains(row.StarIndex)) list.Add(row.StarIndex);
        }

        var rewardsBySlug = new Dictionary<string, List<int>>(StringComparer.Ordinal);
        foreach (var row in rewardRows)
        {
            if (!rewardsBySlug.TryGetValue(row.Slug, out var list))
                rewardsBySlug[row.Slug] = list = [];
            list.Add(row.RequiredStars);
        }

        var result = new Dictionary<string, MyConstellation>(StringComparer.Ordinal);
        foreach (var slug in litBySlug.Keys.Union(rewardsBySlug.Keys))
        {
            result[slug] = new MyConstellation(
                litBySlug.TryGetValue(slug, out var lit) ? lit : [],
                rewardsBySlug.TryGetValue(slug, out var rewards) ? rewards : []);
        }
        return result;
    }

    // Thắp toàn bộ sao của các nghệ sĩ có trong đơn cho chủ đơn.
    // Trả null nếu đơn không thuộc người dùng. Idempotent theo source "order-{orderId}".
    public async Task<AwardStarsResult?> AwardForOrderAsync(
        int orderId, int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        var orderStatus = await connection.QuerySingleOrDefaultAsync<string?>(new CommandDefinition(
            """
            SELECT "orderstatus"
            FROM public.orders
            WHERE "orderid" = @OrderId AND "userid" = @UserId;
            """,
            new { OrderId = orderId, UserId = userId },
            transaction: transaction, cancellationToken: cancellationToken));

        if (orderStatus is null) return null;

        // Đơn đã hủy thì không thắp sao (chưa có cơ chế thu hồi sao đã thắp của đơn còn hiệu lực).
        if (string.Equals(orderStatus.Trim(), "Cancelled", StringComparison.OrdinalIgnoreCase))
            return new AwardStarsResult([]);

        var slugs = (await connection.QueryAsync<string>(new CommandDefinition(
            """
            SELECT DISTINCT LOWER(a."slug")
            FROM public.orders o
            INNER JOIN public.orderitems oi ON oi."orderid" = o."orderid"
            INNER JOIN public.productvariants pv ON pv."variantid" = oi."variantid"
            INNER JOIN public.products p ON p."productid" = pv."productid"
            INNER JOIN public.artists a ON a."artistid" = p."artistid"
            WHERE o."orderid" = @OrderId AND o."userid" = @UserId;
            """,
            new { OrderId = orderId, UserId = userId },
            transaction: transaction, cancellationToken: cancellationToken)))
            .Select(NormalizeSlug)
            .Where(slug => slug.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .ToList();

        var source = $"order-{orderId}";
        var awards = new List<ConstellationAward>();

        foreach (var slug in slugs)
        {
            var totalStars = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
                """
                SELECT COUNT(*) FROM public.constellation_stars WHERE "slug" = @Slug;
                """,
                new { Slug = slug }, transaction: transaction, cancellationToken: cancellationToken));
            if (totalStars == 0) continue;

            var newlyLit = (await connection.QueryAsync<int>(new CommandDefinition(
                """
                INSERT INTO public.user_stars ("userid", "slug", "starindex", "source", "orderid")
                SELECT @UserId, @Slug, "starindex", @Source, @OrderId
                FROM public.constellation_stars
                WHERE "slug" = @Slug
                ON CONFLICT ("userid", "source", "slug", "starindex") DO NOTHING
                RETURNING "starindex";
                """,
                new { UserId = userId, Slug = slug, Source = source, OrderId = orderId },
                transaction: transaction, cancellationToken: cancellationToken))).ToList();

            var lit = (await connection.QueryAsync<int>(new CommandDefinition(
                """
                SELECT DISTINCT "starindex"
                FROM public.user_stars
                WHERE "userid" = @UserId AND "slug" = @Slug
                ORDER BY "starindex";
                """,
                new { UserId = userId, Slug = slug },
                transaction: transaction, cancellationToken: cancellationToken))).ToList();

            var rewardCandidates = (await connection.QueryAsync<RewardCandidateRow>(
                new CommandDefinition(
                    """
                    SELECT r."rewardid" AS RewardId, r."requiredstars" AS RequiredStars
                    FROM public.constellation_rewards r
                    WHERE r."slug" = @Slug AND @LitCount >= r."requiredstars"
                    ORDER BY r."requiredstars";
                    """,
                    new { Slug = slug, LitCount = lit.Count },
                    transaction: transaction, cancellationToken: cancellationToken))).ToList();

            var rewardsUnlocked = new List<int>();
            foreach (var candidate in rewardCandidates)
            {
                var insertedId = await connection.ExecuteScalarAsync<int?>(new CommandDefinition(
                    """
                    INSERT INTO public.user_rewards ("userid", "rewardid")
                    VALUES (@UserId, @RewardId)
                    ON CONFLICT ("userid", "rewardid") DO NOTHING
                    RETURNING "id";
                    """,
                    new { UserId = userId, candidate.RewardId },
                    transaction: transaction, cancellationToken: cancellationToken));
                if (insertedId is not null) rewardsUnlocked.Add(candidate.RequiredStars);
            }

            awards.Add(new ConstellationAward(slug, newlyLit, lit, totalStars, rewardsUnlocked));
        }

        await transaction.CommitAsync(cancellationToken);
        return new AwardStarsResult(awards);
    }
}
