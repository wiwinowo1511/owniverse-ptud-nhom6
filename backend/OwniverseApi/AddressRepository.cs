
using Dapper;
using Npgsql;

public sealed record AddressRequest(
    string? ReceiverName,
    string? ReceiverPhone,
    string? AddressLine,
    string? Ward,
    string? District,
    string? City,
    bool IsDefault
);

public sealed class AddressRepository(string connectionString)
{
    // Khóa theo tài khoản để tránh hai thao tác địa chỉ
    // đồng thời làm phát sinh nhiều địa chỉ mặc định.
    private static async Task LockUserAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        int userId,
        CancellationToken ct)
    {
        await connection.ExecuteAsync(new CommandDefinition(
            "SELECT pg_advisory_xact_lock(73121, @UserId);",
            new { UserId = userId },
            transaction,
            cancellationToken: ct));
    }

    private static async Task ClearDefaultAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        int userId,
        CancellationToken ct)
    {
        await connection.ExecuteAsync(new CommandDefinition(
            """
            UPDATE public.useraddresses
            SET isdefault = false
            WHERE userid = @UserId
              AND isdefault = true;
            """,
            new { UserId = userId },
            transaction,
            cancellationToken: ct));
    }

    private static async Task EnsureDefaultAsync(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        int userId,
        CancellationToken ct)
    {
        await connection.ExecuteAsync(new CommandDefinition(
            """
            UPDATE public.useraddresses
            SET isdefault = true
            WHERE userid = @UserId
              AND addressid = (
                  SELECT addressid
                  FROM public.useraddresses
                  WHERE userid = @UserId
                  ORDER BY addressid DESC
                  LIMIT 1
              )
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.useraddresses
                  WHERE userid = @UserId
                    AND isdefault = true
              );
            """,
            new { UserId = userId },
            transaction,
            cancellationToken: ct));
    }

    // =========================================
    // 1. THÊM ĐỊA CHỈ
    // =========================================

    public async Task<int> CreateAsync(
        int userId,
        AddressRequest request,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        await LockUserAsync(
            connection, transaction, userId, ct);

        if (request.IsDefault)
        {
            await ClearDefaultAsync(
                connection, transaction, userId, ct);
        }

        const string sql = """
            INSERT INTO public.useraddresses (
                userid,
                receivername,
                receiverphone,
                addressline,
                ward,
                district,
                city,
                isdefault
            )
            VALUES (
                @UserId,
                @ReceiverName,
                @ReceiverPhone,
                @AddressLine,
                @Ward,
                @District,
                @City,
                @IsDefault
            )
            RETURNING addressid;
            """;

        var addressId =
            await connection.ExecuteScalarAsync<int>(
                new CommandDefinition(
                    sql,
                    new
                    {
                        UserId = userId,
                        request.ReceiverName,
                        request.ReceiverPhone,
                        request.AddressLine,
                        request.Ward,
                        request.District,
                        request.City,
                        request.IsDefault
                    },
                    transaction,
                    cancellationToken: ct));

        await EnsureDefaultAsync(
            connection, transaction, userId, ct);

        await transaction.CommitAsync(ct);

        return addressId;
    }

    // =========================================
    // 2. CHỈNH SỬA ĐỊA CHỈ
    // =========================================

    public async Task<bool> UpdateAsync(
        int userId,
        int addressId,
        AddressRequest request,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        await LockUserAsync(
            connection, transaction, userId, ct);

        var currentDefault =
            await connection.QuerySingleOrDefaultAsync<bool?>(
                new CommandDefinition(
                    """
                    SELECT isdefault
                    FROM public.useraddresses
                    WHERE addressid = @AddressId
                      AND userid = @UserId
                    FOR UPDATE;
                    """,
                    new
                    {
                        AddressId = addressId,
                        UserId = userId
                    },
                    transaction,
                    cancellationToken: ct));

        if (currentDefault is null)
        {
            await transaction.RollbackAsync(ct);
            return false;
        }

        var makeDefault =
            request.IsDefault || currentDefault.Value;

        if (makeDefault)
        {
            await ClearDefaultAsync(
                connection, transaction, userId, ct);
        }

        const string sql = """
            UPDATE public.useraddresses
            SET receivername = @ReceiverName,
                receiverphone = @ReceiverPhone,
                addressline = @AddressLine,
                ward = @Ward,
                district = @District,
                city = @City,
                isdefault = @IsDefault
            WHERE addressid = @AddressId
              AND userid = @UserId;
            """;

        var affected =
            await connection.ExecuteAsync(
                new CommandDefinition(
                    sql,
                    new
                    {
                        AddressId = addressId,
                        UserId = userId,
                        request.ReceiverName,
                        request.ReceiverPhone,
                        request.AddressLine,
                        request.Ward,
                        request.District,
                        request.City,
                        IsDefault = makeDefault
                    },
                    transaction,
                    cancellationToken: ct));

        await EnsureDefaultAsync(
            connection, transaction, userId, ct);

        await transaction.CommitAsync(ct);

        return affected > 0;
    }

    // =========================================
    // 3. XÓA ĐỊA CHỈ
    // =========================================

    public async Task<bool> DeleteAsync(
        int userId,
        int addressId,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        await LockUserAsync(
            connection, transaction, userId, ct);

        var affected =
            await connection.ExecuteAsync(
                new CommandDefinition(
                    """
                    DELETE FROM public.useraddresses
                    WHERE addressid = @AddressId
                      AND userid = @UserId;
                    """,
                    new
                    {
                        AddressId = addressId,
                        UserId = userId
                    },
                    transaction,
                    cancellationToken: ct));

        if (affected == 0)
        {
            await transaction.RollbackAsync(ct);
            return false;
        }

        await EnsureDefaultAsync(
            connection, transaction, userId, ct);

        await transaction.CommitAsync(ct);

        return true;
    }

    // =========================================
    // 4. ĐẶT ĐỊA CHỈ MẶC ĐỊNH
    // =========================================

    public async Task<bool> SetDefaultAsync(
        int userId,
        int addressId,
        CancellationToken ct = default)
    {
        await using var connection =
            new NpgsqlConnection(connectionString);

        await connection.OpenAsync(ct);

        await using var transaction =
            await connection.BeginTransactionAsync(ct);

        await LockUserAsync(
            connection, transaction, userId, ct);

        var exists =
            await connection.ExecuteScalarAsync<bool>(
                new CommandDefinition(
                    """
                    SELECT EXISTS (
                        SELECT 1
                        FROM public.useraddresses
                        WHERE addressid = @AddressId
                          AND userid = @UserId
                    );
                    """,
                    new
                    {
                        AddressId = addressId,
                        UserId = userId
                    },
                    transaction,
                    cancellationToken: ct));

        if (!exists)
        {
            await transaction.RollbackAsync(ct);
            return false;
        }

        await ClearDefaultAsync(
            connection, transaction, userId, ct);

        var affected =
            await connection.ExecuteAsync(
                new CommandDefinition(
                    """
                    UPDATE public.useraddresses
                    SET isdefault = true
                    WHERE addressid = @AddressId
                      AND userid = @UserId;
                    """,
                    new
                    {
                        AddressId = addressId,
                        UserId = userId
                    },
                    transaction,
                    cancellationToken: ct));

        if (affected == 0)
        {
            await transaction.RollbackAsync(ct);
            return false;
        }

        await transaction.CommitAsync(ct);

        return true;
    }
}
