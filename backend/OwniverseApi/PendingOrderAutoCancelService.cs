using Dapper;
using Npgsql;

public sealed class PendingOrderAutoCancelService(
    IConfiguration configuration,
    ILogger<PendingOrderAutoCancelService> logger) : BackgroundService
{
    private readonly string? _connectionString = configuration.GetConnectionString("Owniverse");
    private readonly int _pendingTimeoutHours =
        Math.Max(1, configuration.GetValue<int?>("AutoCancelPendingHours") ?? 24);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (string.IsNullOrWhiteSpace(_connectionString))
        {
            logger.LogWarning("PendingOrderAutoCancelService: thieu ConnectionStrings:Owniverse, tat tu dong huy don.");
            return;
        }

        var repository = new AdminRepository(_connectionString);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await SweepAsync(repository, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "PendingOrderAutoCancelService: loi khi quet don qua han.");
            }

            try
            {
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    private async Task SweepAsync(AdminRepository repository, CancellationToken cancellationToken)
    {
        List<int> orderIds;
        await using (var connection = new NpgsqlConnection(_connectionString))
        {
            await connection.OpenAsync(cancellationToken);
            orderIds = (await connection.QueryAsync<int>(
                new CommandDefinition(
                    """
                    SELECT o."orderid"
                    FROM public.orders o
                    WHERE o."orderstatus" = 'Pending'
                      AND COALESCE(o."note", '') <> 'DASHBOARD-SEED'
                      AND NOT EXISTS (
                          SELECT 1 FROM public.payments p
                          WHERE p."orderid" = o."orderid"
                            AND LOWER(p."paymentstatus") IN ('paid', 'success', 'completed')
                      )
                      AND (
                          o."createdat" < NOW() - (@Hours * INTERVAL '1 hour')
                          OR EXISTS (
                              SELECT 1 FROM public.payments p
                              WHERE p."orderid" = o."orderid"
                                AND LOWER(p."paymentstatus") = 'pending'
                                AND p."expiresat" IS NOT NULL
                                AND p."expiresat" < NOW()
                                AND p."paymentid" = (
                                    SELECT p2."paymentid"
                                    FROM public.payments p2
                                    WHERE p2."orderid" = o."orderid"
                                    ORDER BY p2."createdat" DESC, p2."paymentid" DESC
                                    LIMIT 1
                                )
                          )
                      )
                    ORDER BY o."orderid"
                    LIMIT 200;
                    """,
                    new { Hours = _pendingTimeoutHours },
                    cancellationToken: cancellationToken))).ToList();
        }

        foreach (var orderId in orderIds)
        {
            try
            {
                if (await repository.SetOrderStatusAsync(
                        orderId,
                        "Cancelled",
                        null,
                        "Tự động hủy: quá hạn thanh toán/chờ xác nhận",
                        cancellationToken))
                {
                    logger.LogInformation("PendingOrderAutoCancelService: da tu dong huy don {OrderId}.", orderId);
                }
            }
            catch (ShippingStatusConflictException ex)
            {
                logger.LogWarning("PendingOrderAutoCancelService: bo qua don {OrderId}: {Message}", orderId, ex.Message);
            }
        }
    }
}
