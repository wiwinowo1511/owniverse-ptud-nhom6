using Dapper;
using Microsoft.AspNetCore.Identity;
using Npgsql;

static class ArtistBootstrap
{
    private const string ArtistSlug = "kairo";
    private const string DefaultArtistEmail = "kairo@owniverse.com";
    private const string DefaultArtistName = "KAIRO";

    public static async Task<bool> EnsureKairoAccountAsync(
        IConfiguration configuration,
        IHostEnvironment environment,
        IPasswordHasher<User> passwordHasher,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue<bool>("ArtistBootstrap:Enabled"))
            return false;
        if (!environment.IsDevelopment())
            throw new InvalidOperationException("Artist bootstrap can only run in Development.");

        var connectionString = configuration.GetConnectionString("Owniverse");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("Artist bootstrap requires ConnectionStrings:Owniverse.");

        var email = (configuration["ArtistBootstrap:Email"] ?? DefaultArtistEmail).Trim().ToLowerInvariant();
        var password = configuration["ArtistBootstrap:Password"];
        var fullName = (configuration["ArtistBootstrap:FullName"] ?? DefaultArtistName).Trim();
        if (!System.Text.RegularExpressions.Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$") || email.Length > 255)
            throw new InvalidOperationException("ArtistBootstrap:Email must be a valid email address.");
        if (string.IsNullOrWhiteSpace(password) || password.Length < 12)
            throw new InvalidOperationException("ArtistBootstrap:Password must be at least 12 characters.");
        if (fullName.Length is 0 or > 100)
            throw new InvalidOperationException("ArtistBootstrap:FullName must contain 1 to 100 characters.");

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(
            System.Data.IsolationLevel.ReadCommitted, cancellationToken);

        try
        {
            var artist = await connection.QuerySingleOrDefaultAsync<ArtistBootstrapRow>(new CommandDefinition(
                """
                SELECT "artistid" AS "Id", "userid" AS "UserId", "name" AS "Name",
                       LOWER("status") AS "Status"
                FROM public.artists
                WHERE LOWER("slug") = @Slug
                FOR UPDATE;
                """,
                new { Slug = ArtistSlug },
                transaction,
                cancellationToken: cancellationToken));
            if (artist is null)
                throw new InvalidOperationException("KAIRO must exist in public.artists before artist bootstrap.");
            if (!string.Equals(artist.Status, "active", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("KAIRO's artist profile must be active before artist bootstrap.");

            var user = await connection.QuerySingleOrDefaultAsync<ArtistBootstrapUserRow>(new CommandDefinition(
                """
                SELECT "userid" AS "Id", "email" AS "Email", "passwordhash" AS "PasswordHash",
                       "fullname" AS "FullName", LOWER("role") AS "Role", LOWER("status") AS "Status"
                FROM public.users
                WHERE LOWER("email") = @Email
                FOR UPDATE;
                """,
                new { Email = email },
                transaction,
                cancellationToken: cancellationToken));

            int userId;
            if (user is null)
            {
                var newUser = new User
                {
                    Email = email,
                    FullName = fullName,
                    Role = Roles.Artist,
                    Status = "active",
                };
                var passwordHash = passwordHasher.HashPassword(newUser, password);
                userId = await connection.QuerySingleAsync<int>(new CommandDefinition(
                    """
                    INSERT INTO public.users ("email", "passwordhash", "fullname", "role", "status")
                    VALUES (@Email, @PasswordHash, @FullName, 'Artist', 'Active')
                    RETURNING "userid";
                    """,
                    new { Email = email, PasswordHash = passwordHash, FullName = fullName },
                    transaction,
                    cancellationToken: cancellationToken));
            }
            else
            {
                if (!string.Equals(user.Role, Roles.Artist, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidOperationException($"Artist bootstrap email {email} belongs to a non-artist account.");

                var linkedArtistId = await connection.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(
                    """
                    SELECT "artistid"
                    FROM public.artists
                    WHERE "userid" = @UserId AND "artistid" <> @ArtistId;
                    """,
                    new { UserId = user.Id, ArtistId = artist.Id },
                    transaction,
                    cancellationToken: cancellationToken));
                if (linkedArtistId is not null)
                    throw new InvalidOperationException("Artist bootstrap account is already linked to another artist profile.");

                var existingUser = new User
                {
                    Id = user.Id,
                    Email = user.Email,
                    FullName = user.FullName,
                    Role = user.Role,
                    Status = user.Status,
                    Password = user.PasswordHash,
                };
                var passwordMatches = false;
                var rehashPassword = false;
                try
                {
                    var verification = passwordHasher.VerifyHashedPassword(existingUser, user.PasswordHash, password);
                    passwordMatches = verification != PasswordVerificationResult.Failed;
                    rehashPassword = verification == PasswordVerificationResult.SuccessRehashNeeded;
                }
                catch (FormatException)
                {
                    // Legacy import markers are replaced with a valid password hash.
                }

                var isActive = string.Equals(user.Status, "active", StringComparison.OrdinalIgnoreCase);
                if (!passwordMatches || rehashPassword || !isActive ||
                    !string.Equals(user.FullName, fullName, StringComparison.Ordinal))
                {
                    var passwordHash = passwordMatches && !rehashPassword
                        ? user.PasswordHash
                        : passwordHasher.HashPassword(existingUser, password);
                    await connection.ExecuteAsync(new CommandDefinition(
                        """
                        UPDATE public.users
                        SET "email" = @Email, "passwordhash" = @PasswordHash, "fullname" = @FullName,
                            "status" = 'Active', "updatedat" = NOW() AT TIME ZONE 'UTC'
                        WHERE "userid" = @UserId;
                        """,
                        new { Email = email, PasswordHash = passwordHash, FullName = fullName, UserId = user.Id },
                        transaction,
                        cancellationToken: cancellationToken));
                }

                userId = user.Id;
            }

            if (artist.UserId != userId)
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    """
                    UPDATE public.artists
                    SET "userid" = @UserId, "updatedat" = NOW() AT TIME ZONE 'UTC'
                    WHERE "artistid" = @ArtistId;
                    """,
                    new { UserId = userId, ArtistId = artist.Id },
                    transaction,
                    cancellationToken: cancellationToken));
            }

            await connection.ExecuteAsync(new CommandDefinition(
                """
                INSERT INTO public.communities ("artistid", "name", "description")
                VALUES (@ArtistId, @CommunityName, @Description)
                ON CONFLICT ("artistid") DO NOTHING;
                """,
                new
                {
                    ArtistId = artist.Id,
                    CommunityName = $"Cộng đồng {artist.Name}",
                    Description = $"Cộng đồng chính thức của {artist.Name}",
                },
                transaction,
                cancellationToken: cancellationToken));

            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch
        {
            await transaction.RollbackAsync(CancellationToken.None);
            throw;
        }
    }

    private sealed class ArtistBootstrapRow
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Name { get; set; } = "";
        public string Status { get; set; } = "";
    }

    private sealed class ArtistBootstrapUserRow
    {
        public int Id { get; set; }
        public string Email { get; set; } = "";
        public string PasswordHash { get; set; } = "";
        public string FullName { get; set; } = "";
        public string Role { get; set; } = "";
        public string Status { get; set; } = "";
    }
}
