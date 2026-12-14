using Dapper;
using Microsoft.AspNetCore.Identity;
using Npgsql;
using System.Security.Cryptography;
using System.Threading.Channels;

public sealed class PasswordRecovery(IConfiguration config, IServiceProvider services,
    IPasswordHasher<User> hasher, ILogger<PasswordRecovery> log, IHostEnvironment environment)
    : BackgroundService
{
    private readonly Channel<string> requests = Channel.CreateBounded<string>(100);
    public bool Queue(string email) => requests.Writer.TryWrite(email);
    private NpgsqlConnection Connect() => new(config.GetConnectionString("Owniverse"));

    public static Uri TrustedPage(string? url, bool development)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var page) ||
            (page.Scheme != "https" && !(development && page.IsLoopback && page.Scheme == "http")) ||
            page.UserInfo.Length != 0 || page.Query.Length != 0 || page.Fragment.Length != 0 ||
            !page.AbsolutePath.EndsWith("/forgot-password.html", StringComparison.Ordinal))
            throw new InvalidOperationException("Configure PasswordReset:PageUrl with a trusted frontend URL.");
        return page;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await foreach (var email in requests.Reader.ReadAllAsync(ct))
        {
            try
            {
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeout.CancelAfter(TimeSpan.FromSeconds(35));
                await SendAsync(email, timeout.Token);
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception ex)
            {
                log.LogWarning("Password recovery: {Type}, SQL {Code}",
                    ex.GetType().Name, (ex as PostgresException)?.SqlState);
            }
        }
    }

    private async Task SendAsync(string email, CancellationToken ct)
    {
        var page = TrustedPage(config["PasswordReset:PageUrl"], environment.IsDevelopment());
        var token = RandomNumberGenerator.GetBytes(32);
        await using (var db = Connect())
        {
            await db.OpenAsync(ct);
            var count = await db.ExecuteAsync(new CommandDefinition("""
                INSERT INTO public.account_recovery AS r (userid,tokenhash,credentialstamp,issuedat,expiresat)
                SELECT userid,@digest,sha256(convert_to(email || ':' || passwordhash,'UTF8')),
                       now(),now()+interval '15 minutes'
                FROM public.users WHERE email=@email AND status='Active' AND NOT requiresverification
                ON CONFLICT(userid) DO UPDATE SET tokenhash=excluded.tokenhash,
                    credentialstamp=excluded.credentialstamp,issuedat=excluded.issuedat,
                    expiresat=excluded.expiresat
                WHERE r.issuedat <= now()-interval '60 seconds'
                """, new {email, digest=SHA256.HashData(token)},cancellationToken:ct));
            if (count != 1) return;
        }
        var link = page.AbsoluteUri + "#reset=" + Convert.ToHexString(token);
        var html = $"""
            <div style="max-width:540px;margin:auto;font:16px/1.6 Arial;color:#21183f">
              <div style="background:#21183f;color:white;padding:22px;letter-spacing:4px">OWNIVERSE</div>
              <div style="padding:24px;border:1px solid #eae5f8">
                <h2>Đặt lại mật khẩu</h2>
                <p>Liên kết này dùng một lần và có hiệu lực trong 15 phút. Hãy mở thư mới nhất nếu bạn đã yêu cầu nhiều lần.</p>
                <p><a style="display:inline-block;padding:12px 22px;background:#6234b6;border-radius:22px;color:white;text-decoration:none"
                  href="{System.Net.WebUtility.HtmlEncode(link)}">Tạo mật khẩu mới</a></p>
                <p>Đừng chuyển tiếp thư này. Nếu bạn không yêu cầu, hãy bỏ qua thư. Mật khẩu hiện tại vẫn giữ nguyên.</p>
              </div>
            </div>
            """;
        await services.GetRequiredService<GmailService>().SendAsync(email,
            "[OWNIVERSE] Đặt lại mật khẩu",html,
            $"Liên kết dùng một lần trong 15 phút: {link}\nNếu bạn không yêu cầu, hãy bỏ qua thư.",ct:ct);
        log.LogInformation("Password recovery email accepted by Gmail.");
    }

    public async Task<User?> RedeemAsync(string token, string password, CancellationToken ct)
    {
        if (token.Length != 64 || !token.All(char.IsAsciiHexDigit)) return null;
        var digest=SHA256.HashData(Convert.FromHexString(token));
        await using var db=Connect();
        await db.OpenAsync(ct);
        await using var tx=await db.BeginTransactionAsync(ct);
        var id=await db.QuerySingleOrDefaultAsync<int?>(new CommandDefinition("""
            SELECT u.userid FROM public.users u JOIN public.account_recovery r USING(userid)
            WHERE r.tokenhash=@digest AND r.expiresat>clock_timestamp()
              AND u.status='Active' AND NOT u.requiresverification
              AND r.credentialstamp=sha256(convert_to(u.email || ':' || u.passwordhash,'UTF8'))
            FOR UPDATE OF u,r
            """,new {digest},tx,cancellationToken:ct));
        if (id is null) return null;
        var hash=hasher.HashPassword(new User {Id=id.Value},password);
        var updated=await db.ExecuteAsync(new CommandDefinition("""
            WITH consumed AS (
                DELETE FROM public.account_recovery WHERE userid=@id AND tokenhash=@digest
                AND expiresat>clock_timestamp() RETURNING userid
            )
            UPDATE public.users SET passwordhash=@hash, updatedat=now() AT TIME ZONE 'UTC'
            WHERE userid IN (SELECT userid FROM consumed)
            """,new {id,digest,hash},tx,cancellationToken:ct));
        if (updated != 1) return null;
        await tx.CommitAsync(CancellationToken.None);
        return new User {Id=id.Value, Password=hash};
    }
}
