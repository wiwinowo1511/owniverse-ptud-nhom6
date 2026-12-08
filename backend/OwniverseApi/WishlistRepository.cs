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
            SELECT productid
            FROM public.wishlists
            WHERE userid = @UserId
            ORDER BY addedat DESC;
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

    // Kiểm tra sản phẩm có tồn tại hay không
    public async Task<bool> ProductExistsAsync(
        int productId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT EXISTS (
                SELECT 1
                FROM public.products
                WHERE productid = @ProductId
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
            INSERT INTO public.wishlists
                (userid, productid, addedat)
            VALUES
                (@UserId, @ProductId, NOW())
            ON CONFLICT (userid, productid)
            DO NOTHING;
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
              AND productid = @ProductId;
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