using Dapper;
using Npgsql;

public sealed class NewsRepository(string connectionString)
{
    public async Task<IReadOnlyList<NewsCategoryDto>> GetAdminCategoriesAsync(
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT id AS "Id", slug AS "Slug", name AS "Name", display_order AS "DisplayOrder"
            FROM public.news_categories
            WHERE is_active = TRUE
            ORDER BY display_order, id;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var items = await connection.QueryAsync<NewsCategoryDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return items.AsList();
    }

    public async Task<IReadOnlyList<AdminNewsArticleDto>> GetAdminArticlesAsync(
        string? query,
        string? category,
        string? status,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT article.id AS "Id", article.slug AS "Slug", article.title AS "Title",
                   article.excerpt AS "Excerpt", article.content AS "Content",
                   article.thumbnail_url AS "ThumbnailUrl", article.thumbnail_alt AS "ThumbnailAlt",
                   article.cover_url AS "CoverUrl", article.cover_alt AS "CoverAlt",
                   article.author_name AS "AuthorName", article.reading_minutes AS "ReadingMinutes",
                   article.status AS "Status", article.published_at AS "PublishedAt",
                   article.created_at AS "CreatedAt", article.updated_at AS "UpdatedAt",
                   category.id AS "CategoryId", category.slug AS "CategorySlug",
                   category.name AS "CategoryName"
            FROM public.news_articles article
            JOIN public.news_categories category ON category.id = article.category_id
            WHERE (@Query IS NULL OR
                   article.title ILIKE '%' || @Query || '%' OR
                   article.slug ILIKE '%' || @Query || '%' OR
                   article.excerpt ILIKE '%' || @Query || '%')
              AND (@Category IS NULL OR category.slug = @Category)
              AND (@Status IS NULL OR article.status = @Status)
            ORDER BY COALESCE(article.updated_at, article.created_at) DESC, article.id DESC;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var normalizedQuery = string.IsNullOrWhiteSpace(query) ? null : query.Trim();
        var normalizedCategory = string.IsNullOrWhiteSpace(category) ? null : category.Trim();
        var normalizedStatus = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToLowerInvariant();
        var items = await connection.QueryAsync<AdminNewsArticleDto>(
            new CommandDefinition(
                sql,
                new { Query = normalizedQuery, Category = normalizedCategory, Status = normalizedStatus },
                cancellationToken: cancellationToken));
        return items.AsList();
    }

    public async Task<AdminNewsArticleDto?> GetAdminArticleAsync(
        long id,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT article.id AS "Id", article.slug AS "Slug", article.title AS "Title",
                   article.excerpt AS "Excerpt", article.content AS "Content",
                   article.thumbnail_url AS "ThumbnailUrl", article.thumbnail_alt AS "ThumbnailAlt",
                   article.cover_url AS "CoverUrl", article.cover_alt AS "CoverAlt",
                   article.author_name AS "AuthorName", article.reading_minutes AS "ReadingMinutes",
                   article.status AS "Status", article.published_at AS "PublishedAt",
                   article.created_at AS "CreatedAt", article.updated_at AS "UpdatedAt",
                   category.id AS "CategoryId", category.slug AS "CategorySlug",
                   category.name AS "CategoryName"
            FROM public.news_articles article
            JOIN public.news_categories category ON category.id = article.category_id
            WHERE article.id = @Id;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<AdminNewsArticleDto>(
            new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken));
    }

    public async Task<long> CreateAsync(
        NewsArticleWriteDto article,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            INSERT INTO public.news_articles (
                category_id, title, slug, excerpt, content, thumbnail_url, thumbnail_alt,
                cover_url, cover_alt, author_name, reading_minutes, status, published_at
            )
            VALUES (
                @CategoryId, @Title, @Slug, @Excerpt, @Content, @ThumbnailUrl, @ThumbnailAlt,
                @CoverUrl, @CoverAlt, @AuthorName, @ReadingMinutes, @Status, @PublishedAt
            )
            RETURNING id;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.ExecuteScalarAsync<long>(
            new CommandDefinition(sql, article, cancellationToken: cancellationToken));
    }

    public async Task<bool> UpdateAsync(
        long id,
        NewsArticleWriteDto article,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            UPDATE public.news_articles
            SET category_id=@CategoryId, title=@Title, slug=@Slug, excerpt=@Excerpt,
                content=@Content, thumbnail_url=@ThumbnailUrl, thumbnail_alt=@ThumbnailAlt,
                cover_url=@CoverUrl, cover_alt=@CoverAlt, author_name=@AuthorName,
                reading_minutes=@ReadingMinutes, status=@Status, published_at=@PublishedAt
            WHERE id=@Id;
            """;
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(sql, new
            {
                Id = id,
                article.CategoryId,
                article.Title,
                article.Slug,
                article.Excerpt,
                article.Content,
                article.ThumbnailUrl,
                article.ThumbnailAlt,
                article.CoverUrl,
                article.CoverAlt,
                article.AuthorName,
                article.ReadingMinutes,
                article.Status,
                article.PublishedAt
            }, cancellationToken: cancellationToken));
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(
        long id,
        CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var rows = await connection.ExecuteAsync(
            new CommandDefinition(
                "DELETE FROM public.news_articles WHERE id=@Id;",
                new { Id = id },
                cancellationToken: cancellationToken));
        return rows > 0;
    }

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
    DateTime PublishedAt,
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
    DateTime PublishedAt,
    string CategorySlug,
    string CategoryName);

public sealed record NewsCategoryDto(
    short Id,
    string Slug,
    string Name,
    short DisplayOrder);

public sealed record AdminNewsArticleDto(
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
    string Status,
    DateTime? PublishedAt,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    short CategoryId,
    string CategorySlug,
    string CategoryName);

public sealed record NewsArticleWriteDto(
    short CategoryId,
    string Title,
    string Slug,
    string Excerpt,
    string Content,
    string? ThumbnailUrl,
    string? ThumbnailAlt,
    string? CoverUrl,
    string? CoverAlt,
    string AuthorName,
    int? ReadingMinutes,
    string Status,
    DateTime? PublishedAt);
