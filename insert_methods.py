p='backend/OwniverseApi/OrderRepository.cs'
s=open(p).read()
anchor='public sealed record CouponValidationResult('
methods='''    public async Task<int> GetSePayMethodIdAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        var id = await connection.QuerySingleOrDefaultAsync<int?>(
            new CommandDefinition(
                """SELECT "methodid" FROM public.paymentmethods WHERE "code" = 'SEPAY_BANK' LIMIT 1;""",
                cancellationToken: cancellationToken));
        if (id is null) throw new InvalidOperationException("Phuong thuc thanh toan SEPAY_BANK chua duoc cau hinh.");
        return id.Value;
    }

    public async Task<decimal?> GetOrderTotalAsync(int orderId, int userId, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<decimal?>(
            new CommandDefinition(
                """SELECT "totalamount" FROM public.orders WHERE "orderid" = @OrderId AND "userid" = @UserId;""",
                new { OrderId = orderId, UserId = userId },
                cancellationToken: cancellationToken));
    }

'''
assert anchor in s
s=s.replace(anchor, methods+anchor, 1)
open(p,'w').write(s)
print("ok")
'''