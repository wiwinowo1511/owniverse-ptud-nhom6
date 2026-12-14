using Dapper;
using Npgsql;

// AllVerifiedFromUtc takes precedence over the single test mailbox.
public sealed record OrderMailOptions(bool Enabled, string? TestEmail, DateTime? AllVerifiedFromUtc);
public sealed class OrderMailWorker(OrderRepository orders, OrderMailOptions options,
    IConfiguration config, IServiceProvider services, ILogger<OrderMailWorker> log) : BackgroundService
{
    private sealed record Job(int OrderId, int UserId, string Recipient, string Method, int Attempts);
    private NpgsqlConnection Connect() => new(config.GetConnectionString("Owniverse"));

    public static async Task QueueAsync(NpgsqlTransaction tx, Order order, string? method,
        OrderMailOptions? options, CancellationToken ct)
    {
        if (options?.Enabled != true) return;
        await tx.Connection!.ExecuteAsync(new CommandDefinition("""
            INSERT INTO public.order_confirmation_mail(orderid,recipient,method)
            SELECT @id, u.email, @method FROM public.users u
            WHERE u.userid=@uid AND NOT u.requiresverification AND u.status='Active'
              AND u.emailverifiedat IS NOT NULL AND EXISTS (SELECT 1 FROM public.emailverificationcodes v WHERE v.userid=u.userid AND v.email=u.email AND v.usedat IS NOT NULL)
              AND ((CAST(@cutoff AS timestamptz) IS NOT NULL AND now() >= @cutoff)
                OR (CAST(@cutoff AS timestamptz) IS NULL AND lower(u.email)=lower(CAST(@test AS text))))
            ON CONFLICT (orderid) DO NOTHING
            """, new {id=order.Id, uid=order.UserId, test=options.TestEmail, cutoff=options.AllVerifiedFromUtc,
                method=method is "cod" or "bank_transfer" ? method : "unknown"}, tx, cancellationToken:ct));
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                if (await ProcessOne(ct)) continue;
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { return; }
            catch (Exception e)
            {
                log.LogError("Order queue unavailable: {Type}", e.GetType().Name);
            }
            await Task.Delay(TimeSpan.FromSeconds(20),ct);
        }
    }

    private async Task<bool> ProcessOne(CancellationToken ct)
    {
        await using var db = Connect();
        await db.OpenAsync(ct);
        var job = await db.QuerySingleOrDefaultAsync<Job>(new CommandDefinition("""
            WITH picked AS (
                SELECT q.orderid, o.userid FROM public.order_confirmation_mail q
                JOIN public.orders o USING(orderid)
                WHERE q.state='pending' AND q.dueat<=now()
                  AND ((CAST(@cutoff AS timestamptz) IS NOT NULL AND q.createdat >= @cutoff)
                    OR (CAST(@cutoff AS timestamptz) IS NULL AND lower(q.recipient)=lower(CAST(@test AS text))))
                ORDER BY q.dueat LIMIT 1 FOR UPDATE OF q SKIP LOCKED
            )
            UPDATE public.order_confirmation_mail q
            SET state='sending', attempts=attempts+1, dueat=now()
            FROM picked WHERE picked.orderid=q.orderid
            RETURNING q.orderid AS "OrderId", picked.userid AS "UserId",
                q.recipient AS "Recipient", q.method AS "Method", q.attempts AS "Attempts"
            """,new {test=options.TestEmail, cutoff=options.AllVerifiedFromUtc}, cancellationToken:ct));
        if (job is null) return false;

        Task<int> Finish(string state, string? error=null, string? gmail=null) =>
            db.ExecuteAsync(new CommandDefinition("""
                UPDATE public.order_confirmation_mail SET state=@state, errorcode=@error, gmailid=@gmail,
                    sentat=CASE WHEN @state='sent' THEN now() END,
                    dueat=now()+make_interval(mins=>attempts)
                WHERE orderid=@id AND state='sending'
                """, new {state,error,gmail,id=job.OrderId}, commandTimeout:10));

        bool submitted = false;
        try
        {
            bool eligible = await db.ExecuteScalarAsync<bool>(new CommandDefinition("""
                SELECT EXISTS (SELECT 1 FROM public.users WHERE userid=@uid AND email=@email AND EXISTS (SELECT 1 FROM public.emailverificationcodes v WHERE v.userid=@uid AND v.email=@email AND v.usedat IS NOT NULL)
                    AND status='Active' AND NOT requiresverification AND emailverifiedat IS NOT NULL)
                """,new {uid=job.UserId,email=job.Recipient},cancellationToken:ct));
            var order = (await orders.GetCustomerOrdersAsync(job.UserId,job.OrderId,ct)).SingleOrDefault();
            if (!eligible || order is null || order.Status.StartsWith("Cancel",StringComparison.OrdinalIgnoreCase))
            {
                await Finish("skipped");
                return true;
            }
            var pdf = InvoiceService.Generate(order,job.Method);
            var content = InvoiceService.Compose(order,job.Method);
            var mail = services.GetRequiredService<GmailService>();
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(45));
            submitted = true;
            var messageId = await mail.SendAsync(job.Recipient,
                $"[OWNIVERSE] Đã nhận đơn hàng {order.Code}",content.Html,content.Text,
                pdf,$"OWNIVERSE-{order.Id}.pdf",timeout.Token);
            await Finish("sent",gmail:messageId);
        }
        catch (Exception e)
        {
            // Never automatically replay a request if Gmail may have accepted it.
            var rejected = e is Google.GoogleApiException api && (int)api.HttpStatusCode == 429;
            var state = submitted && !rejected ? "review" : job.Attempts < 3 ? "pending" : "failed";
            log.LogWarning("Order {Id} mail {State}: {Type}", job.OrderId,state,e.GetType().Name);
            await Finish(state,e.GetType().Name);
        }
        return true;
    }
}
