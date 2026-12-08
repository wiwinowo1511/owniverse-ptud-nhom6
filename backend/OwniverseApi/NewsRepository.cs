using Dapper;
using Npgsql;

public sealed class NewsRepository(string connectionString)
{
    public async Task<NewsPageDto> GetPageAsync(
        string? category,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        category = string.IsNullOrWhiteSpace(category) ? null : category.Trim();

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        const string countSql = """
            SELECT COUNT(*)
            FROM public.v_news_published
            WHERE @Category IS NULL OR category_slug = @Category;
            """;
        var totalItems = await connection.ExecuteScalarAsync<long>(new CommandDefinition(
            countSql, new { Category = category }, cancellationToken: cancellationToken));
        var totalPages = Math.Max(1, (int)Math.Ceiling(totalItems / (double)pageSize));
        var currentPage = Math.Min(page, totalPages);
        var offset = (long)(currentPage - 1) * pageSize;

        const string itemsSql = """
            SELECT id AS "Id", slug AS "Slug", title AS "Title",
                   excerpt AS "Excerpt", thumbnail_url AS "ThumbnailUrl",
                   thumbnail_alt AS "ThumbnailAlt", published_at AS "PublishedAt",
                   category_slug AS "CategorySlug", category_name AS "CategoryName"
            FROM public.v_news_published
            WHERE @Category IS NULL OR category_slug = @Category
            ORDER BY published_at DESC, id DESC
            LIMIT @PageSize OFFSET @Offset;
            """;
        var items = (await connection.QueryAsync<NewsArticleSummaryDto>(new CommandDefinition(
            itemsSql,
            new { Category = category, PageSize = pageSize, Offset = offset },
            cancellationToken: cancellationToken))).AsList();

        return new NewsPageDto(items, currentPage, pageSize, totalItems, totalPages);
    }

    public async Task<NewsArticleDetailDto?> GetByIdAsync(
        long id,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT id AS "Id", slug AS "Slug", title AS "Title",
                   excerpt AS "Excerpt", content AS "Content",
                   thumbnail_url AS "ThumbnailUrl", thumbnail_alt AS "ThumbnailAlt",
                   cover_url AS "CoverUrl", cover_alt AS "CoverAlt",
                   author_name AS "AuthorName", reading_minutes AS "ReadingMinutes",
                   published_at AS "PublishedAt", category_slug AS "CategorySlug",
                   category_name AS "CategoryName"
            FROM public.v_news_published
            WHERE id = @Id;
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<NewsArticleDetailDto>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken));
    }

    public async Task<IReadOnlyList<NewsArticleSummaryDto>> GetRelatedAsync(
        long id,
        int limit,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT id AS "Id", slug AS "Slug", title AS "Title",
                   excerpt AS "Excerpt", thumbnail_url AS "ThumbnailUrl",
                   thumbnail_alt AS "ThumbnailAlt", published_at AS "PublishedAt",
                   category_slug AS "CategorySlug", category_name AS "CategoryName"
            FROM public.news_related_articles(@ArticleId, @Limit);
            """;

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var items = await connection.QueryAsync<NewsArticleSummaryDto>(new CommandDefinition(
            sql,
            new { ArticleId = id, Limit = limit },
            cancellationToken: cancellationToken));
        return items.AsList();
    }
}

public sealed record NewsPageDto(
    IReadOnlyList<NewsArticleSummaryDto> Items,
    int Page,
    int PageSize,
    long TotalItems,
    int TotalPages);

public sealed record NewsArticleSummaryDto(
    long Id,
    string Slug,
    string Title,
    string Excerpt,
    string? ThumbnailUrl,
    string? ThumbnailAlt,
    DateTimeOffset PublishedAt,
    string CategorySlug,
    string CategoryName);

public sealed record NewsArticleDetailDto(
    long Id,
    string Slug,
    string Title,
    string Excerpt,
    string Content,
    string? ThumbnailUrl,
    string? ThumbnailAlt,
    string? CoverUrl,
    string? CoverAlt,
    string AuthorName,
    int? ReadingMinutes,
    DateTimeOffset PublishedAt,
    string CategorySlug,
    string CategoryName);
