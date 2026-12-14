using Dapper;
using Npgsql;
using Otp = EmailVerificationService;

public sealed class EmailVerificationRepository(
    string connectionString, EmailVerificationService service)
{
    // Call with the normalized email. Return the code only to the mail sender.
    // Never serialize or log this return value. Null means no mail should be sent.
    public async Task<string?> IssueAsync(int userId, string email, CancellationToken ct = default)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var code = await IssueInTransactionAsync(tx, userId, email, ct);
        await tx.CommitAsync(ct);
        return code;
    }

    // During registration call this inside CreateCustomerAsync, before its commit.
    public async Task<string?> IssueInTransactionAsync(
        NpgsqlTransaction tx, int userId, string email, CancellationToken ct = default)
    {
        var db = tx.Connection ?? throw new InvalidOperationException("Inactive transaction");
        if (!await LockPendingAsync(tx, userId, email, ct)) return null;
        var blocked = await db.ExecuteScalarAsync<bool>(new CommandDefinition("""
            SELECT EXISTS (
                SELECT 1 FROM public.emailverificationcodes
                WHERE userid = @userId
                  AND createdat > clock_timestamp() - make_interval(secs => @seconds)
            )
            """, new { userId, seconds = Otp.ResendCooldownSeconds }, tx, cancellationToken: ct));
        if (blocked) return null;

        await db.ExecuteAsync(new CommandDefinition("""
            UPDATE public.emailverificationcodes SET invalidatedat = clock_timestamp()
            WHERE userid = @userId AND usedat IS NULL AND invalidatedat IS NULL
            """, new { userId }, tx, cancellationToken: ct));

        var code = service.GenerateOtp();
        var hash = service.HashOtp(userId, email, code);
        await db.ExecuteAsync(new CommandDefinition("""
            INSERT INTO public.emailverificationcodes(userid,email,codehash,createdat,expiresat)
            VALUES (@userId,@email,@hash,clock_timestamp(),
                    clock_timestamp() + make_interval(mins => @minutes))
            """, new { userId, email, hash, minutes = Otp.ExpirationMinutes }, tx, cancellationToken: ct));
        return code;
    }

    public async Task<bool> VerifyAsync(int userId, string email, string otp, CancellationToken ct = default)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        if (!await LockPendingAsync(tx, userId, email, ct)) return false;
        var limit = Otp.MaxAttempts;
        var hash = await db.QuerySingleOrDefaultAsync<string>(new CommandDefinition("""
            SELECT codehash FROM public.emailverificationcodes
            WHERE userid = @userId AND email = @email
              AND usedat IS NULL AND invalidatedat IS NULL
              AND attempts < @limit AND expiresat > clock_timestamp()
            FOR UPDATE
            """, new { userId, email, limit }, tx, cancellationToken: ct));
        if (hash is null) return false;

        var valid = service.VerifyOtp(userId, email, otp, hash);
        var changed = await db.ExecuteAsync(new CommandDefinition("""
            UPDATE public.emailverificationcodes
            SET attempts = attempts + CASE WHEN @valid THEN 0 ELSE 1 END,
                usedat = CASE WHEN @valid THEN clock_timestamp() END,
                invalidatedat = CASE WHEN NOT @valid AND attempts + 1 >= @limit
                                     THEN clock_timestamp() END
            WHERE userid = @userId AND email = @email AND codehash = @hash
              AND usedat IS NULL AND invalidatedat IS NULL
              AND attempts < @limit AND expiresat > clock_timestamp()
            """, new { userId, email, hash, valid, limit }, tx, cancellationToken: ct));
        if (changed != 1) return false;
        if (valid)
        {
            var updated = await db.ExecuteAsync(new CommandDefinition("""
                UPDATE public.users
                SET emailverifiedat = clock_timestamp(), requiresverification = FALSE
                WHERE userid = @userId AND email = @email AND requiresverification
                """, new { userId, email }, tx, cancellationToken: ct));
            if (updated != 1) return false;
        }
        // Persist failed attempts too.
        await tx.CommitAsync(ct);
        return valid;
    }

    private static async Task<bool> LockPendingAsync(
        NpgsqlTransaction tx, int userId, string email, CancellationToken ct)
    {
        var db = tx.Connection ?? throw new InvalidOperationException("Inactive transaction");
        return await db.ExecuteScalarAsync<bool>(new CommandDefinition("""
            SELECT TRUE FROM public.users
            WHERE userid = @userId AND email = @email AND requiresverification
              AND role = 'Customer' AND status = 'Active'
            FOR UPDATE
            """, new { userId, email }, tx, cancellationToken: ct));
    }
}
