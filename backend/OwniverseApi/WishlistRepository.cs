using Dapper;
using Npgsql;

public sealed class WishlistRepository(string connectionString)
{
    // Lấy danh sách ID sản phẩm yêu thích của khách hàng
    public async Task<List<int>> GetAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT CAST(SUBSTRING(p.slug FROM '^owniverse-js-([0-9]+)$') AS INTEGER)
            FROM public.wishlists w
            JOIN public.products p ON p.productid = w.productid
            WHERE w.userid = @UserId
              AND p.slug ~ '^owniverse-js-[0-9]+$'
            ORDER BY w.addedat DESC;
            """;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(cancellationToken);

        var result = await connection.QueryAsync<int>(
            new CommandDefinition(
                sql,
                new { UserId = userId },
                cancellationToken: cancellationToken));

        return result.ToList();
    }

    // ProductId ở frontend là ID ổn định trong products.js, không phải khóa chính trong DB.
    public async Task<bool> ProductExistsAsync(
        int productId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT EXISTS (
                SELECT 1
                FROM public.products
                WHERE slug = 'owniverse-js-' || @ProductId::text
            );
            """;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(cancellationToken);

        return await connection.ExecuteScalarAsync<bool>(
            new CommandDefinition(
                sql,
                new { ProductId = productId },
                cancellationToken: cancellationToken));
    }

    // Thêm sản phẩm yêu thích
    public async Task AddAsync(
        int userId,
        int productId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            INSERT INTO public.wishlists (userid, productid, addedat)
            SELECT @UserId, productid, NOW()
            FROM public.products
            WHERE slug = 'owniverse-js-' || @ProductId::text
            ON CONFLICT (userid, productid) DO NOTHING;
            """;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(cancellationToken);

        await using var transaction =
            await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            await connection.ExecuteAsync(
                new CommandDefinition(
                    sql,
                    new
                    {
                        UserId = userId,
                        ProductId = productId
                    },
                    transaction: transaction,
                    cancellationToken: cancellationToken));

            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }
    }

    // Xóa sản phẩm yêu thích
    public async Task RemoveAsync(
        int userId,
        int productId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            DELETE FROM public.wishlists
            WHERE userid = @UserId
              AND productid = (
                  SELECT productid
                  FROM public.products
                  WHERE slug = 'owniverse-js-' || @ProductId::text
              );
            """;

        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(cancellationToken);

        await using var transaction =
            await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            await connection.ExecuteAsync(
                new CommandDefinition(
                    sql,
                    new
                    {
                        UserId = userId,
                        ProductId = productId
                    },
                    transaction: transaction,
                    cancellationToken: cancellationToken));

            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }
    }
}