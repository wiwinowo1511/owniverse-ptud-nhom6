using Dapper;
using Npgsql;
using System.Net;
using System.Security.Cryptography;

public record ContactRequest(Guid RequestId, string? FullName, string? Email, string? Subject, string? Message);

public static class SupportApi
{
    public static bool ValidEmail(string email) =>
        email.Length is > 3 and <= 254 && !email.Any(c => char.IsControl(c) || char.IsWhiteSpace(c)) &&
        System.Net.Mail.MailAddress.TryCreate(email, out var parsed) && parsed.Address == email &&
        parsed.Host.Contains('.') && MimeKit.MailboxAddress.TryParse(email, out var mime) && mime.Address == email;

    public static async Task<IResult> Submit(ContactRequest req, HttpContext ctx, IConfiguration config)
    {
        ctx.Items["SkipApiStateSave"] = true;
        var name = req.FullName?.Trim() ?? "";
        var email = req.Email?.Trim().ToLowerInvariant() ?? "";
        var subject = req.Subject?.Trim() ?? "";
        var message = req.Message?.Trim() ?? "";
        if (req.RequestId == Guid.Empty || name.Length is < 1 or > 100 || name.Any(char.IsControl)
            || !ValidEmail(email) || subject.Length is < 1 or > 160 || subject.Any(char.IsControl)
            || message.Length is < 1 or > 3000 || message.Contains('\0'))
            return Results.BadRequest(new {message="Kiểm tra họ tên, email, chủ đề và nội dung yêu cầu."});

        var ct = ctx.RequestAborted;
        await using var db = new NpgsqlConnection(config.GetConnectionString("Owniverse"));
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var args = new {req.RequestId, name, email, subject, message};
        await db.ExecuteAsync(new CommandDefinition(
            "SELECT pg_advisory_xact_lock(hashtextextended(@email, 7351))", args, tx, cancellationToken:ct));

        var existing = await db.QuerySingleOrDefaultAsync<string>(new CommandDefinition("""
            SELECT ticketcode FROM public.support_requests
            WHERE requestid=@RequestId AND email=@email AND fullname=@name AND subject=@subject AND message=@message
            """,args,tx,cancellationToken:ct));
        if (existing is not null) return Results.Ok(new {ticketCode=existing});

        if (await db.ExecuteScalarAsync<bool>(new CommandDefinition("""
            SELECT count(*) >= 3 OR COALESCE(max(createdat) > now()-interval '60 seconds',false)
            FROM public.support_requests WHERE email=@email AND createdat>now()-interval '15 minutes'
            """,args,tx,cancellationToken:ct)))
            return Results.Json(new {message="Vui lòng chờ trước khi gửi yêu cầu mới."},statusCode:429);

        var ticketCode = "CSKH-" + Convert.ToHexString(RandomNumberGenerator.GetBytes(6));
        var rows = await db.ExecuteAsync(new CommandDefinition("""
            WITH ticket AS (
                INSERT INTO public.support_requests(requestid,ticketcode,fullname,email,subject,message)
                VALUES (@RequestId,@ticketCode,@name,@email,@subject,@message)
                ON CONFLICT (requestid) DO NOTHING RETURNING id
            )
            INSERT INTO public.support_mail(ticketid,kind)
            SELECT id,kind FROM ticket CROSS JOIN (VALUES ('staff'),('customer')) AS jobs(kind)
            """,new {req.RequestId,ticketCode,name,email,subject,message},tx,cancellationToken:ct));
        if (rows != 2) return Results.Conflict(new {message="Hãy tải lại trang và thử lại."});
        await tx.CommitAsync(ct);
        return Results.Json(new {ticketCode},statusCode:201);
    }
}

public sealed class SupportMailWorker(IConfiguration config, IServiceProvider services,
    ILogger<SupportMailWorker> logger) : BackgroundService
{
    private sealed record Job(long Id, string Code, string Kind, string Name, string Email,
        string Subject, string Message, int Attempts);

    public static (string Title,string Html,string Text) Compose(string code, bool staff,
        string name,string email,string subject,string message)
    {
        static string E(string s) => WebUtility.HtmlEncode(s);
        var title = staff ? $"[CSKH] Yêu cầu mới {code}" : $"[OWNIVERSE] Đã tiếp nhận yêu cầu {code}";
        var body = staff
            ? $"Người gửi: {name}\nEmail do khách cung cấp: {email}\nChủ đề: {subject}\n\n{message}"
            : "Cảm ơn bạn đã liên hệ với OWNIVERSE. Chúng mình đã tiếp nhận yêu cầu hỗ trợ của bạn. Vui lòng chờ phản hồi qua email.\n\nKhi cần bổ sung thông tin, hãy trả lời thư này và giữ lại mã yêu cầu. Nếu bạn không gửi yêu cầu, bạn có thể bỏ qua thư này.";
        var html = $"""
            <div style="max-width:560px;margin:auto;font:16px/1.65 Arial;color:#21183f">
              <div style="background:#21183f;color:white;padding:24px;letter-spacing:4px"><b>OWNIVERSE</b></div>
              <div style="padding:26px;border:1px solid #eae5f8">
                <h2 style="margin-top:0">{(staff ? "Yêu cầu hỗ trợ mới" : "Đã tiếp nhận yêu cầu")}</h2>
                <p style="background:#f2edff;color:#513598;padding:14px;border-radius:10px">Mã yêu cầu <b>{E(code)}</b></p>
                <div style="overflow-wrap:anywhere">{E(body).Replace("\n","<br>")}</div>
                <p style="color:#61468b">Đội ngũ CSKH · OWNIVERSE</p>
              </div>
            </div>
            """;
        return (title,html,$"{title}\n\n{body}\n\nĐội ngũ CSKH · OWNIVERSE");
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                if (await SendNext(ct)) continue;
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogWarning("Support queue: {Type} {Sql}",ex.GetType().Name,(ex as PostgresException)?.SqlState); }
            await Task.Delay(TimeSpan.FromSeconds(20),ct);
        }
    }

    private async Task<bool> SendNext(CancellationToken ct)
    {
        var inbox = (config["Support:Inbox"] ?? config["Gmail:SenderEmail"] ?? "").Trim();
        if (!SupportApi.ValidEmail(inbox)) throw new InvalidOperationException("Support:Inbox");
        await using var db = new NpgsqlConnection(config.GetConnectionString("Owniverse"));
        await db.OpenAsync(ct);
        // Uncertain deliveries are held for reconciliation, never sent twice automatically.
        await db.ExecuteAsync(new CommandDefinition("""
            UPDATE public.support_mail SET state='review',errorcode='Interrupted'
            WHERE state='sending' AND dueat < now()-interval '5 minutes'
            """, cancellationToken:ct));
        var job = await db.QuerySingleOrDefaultAsync<Job>(new CommandDefinition("""
            WITH picked AS (
                SELECT ticketid,kind FROM public.support_mail
                WHERE state='pending' AND dueat<=now()
                ORDER BY dueat,ticketid,kind LIMIT 1 FOR UPDATE SKIP LOCKED
            ), claimed AS (
                UPDATE public.support_mail m SET state='sending',attempts=m.attempts+1,dueat=now()
                FROM picked p WHERE m.ticketid=p.ticketid AND m.kind=p.kind
                RETURNING m.ticketid,m.kind,m.attempts
            )
            SELECT t.id AS "Id",t.ticketcode AS "Code",c.kind AS "Kind",t.fullname AS "Name",
                   t.email AS "Email",t.subject AS "Subject",t.message AS "Message",c.attempts AS "Attempts"
            FROM claimed c JOIN public.support_requests t ON t.id=c.ticketid
            """,cancellationToken:ct));
        if (job is null) return false;
        var staff = job.Kind == "staff";
        var state = "sent";
        string? gmail = null, error = null;
        var started = false;
        try
        {
            var mail = services.GetRequiredService<GmailService>();
            var content = Compose(job.Code,staff,job.Name,job.Email,job.Subject,job.Message);
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(40));
            started = true;
            gmail = await mail.SendAsync(staff ? inbox : job.Email, content.Title,content.Html,content.Text,
                ct:timeout.Token,replyTo:staff ? job.Email : inbox);
        }
        catch (Exception ex)
        {
            error = ex.GetType().Name;
            bool retry = !started || ex is Google.GoogleApiException api && (int)api.HttpStatusCode==429;
            state = !retry ? "review" : job.Attempts < 3 ? "pending" : "failed";
            logger.LogWarning("Support {Code} {Kind}: {Error}",job.Code,job.Kind,error);
        }
        await db.ExecuteAsync(new CommandDefinition("""
            UPDATE public.support_mail SET state=@state,errorcode=@error,gmailid=@gmail,
                sentat=CASE WHEN @state='sent' THEN now() END,dueat=now()+make_interval(mins=>attempts)
            WHERE ticketid=@Id AND kind=@Kind AND state='sending'
            """,new {job.Id,job.Kind,state,error,gmail},commandTimeout:10));
        return true;
    }
}
