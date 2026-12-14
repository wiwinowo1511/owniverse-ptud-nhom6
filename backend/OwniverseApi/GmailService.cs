using Google.Apis.Auth.OAuth2;
using Google.Apis.Auth.OAuth2.Flows;
using Google.Apis.Auth.OAuth2.Responses;
using Google.Apis.Services;
using MimeKit;

using GmailApi = Google.Apis.Gmail.v1.GmailService;
using GmailMessage = Google.Apis.Gmail.v1.Data.Message;

public sealed class GmailService : IDisposable
{
    private readonly GmailApi _gmail;
    private readonly string _sender;
    private readonly string _senderName;

    public GmailService(IConfiguration config)
    {
        string Required(string key) =>
            !string.IsNullOrWhiteSpace(config[key])
                ? config[key]!
                : throw new InvalidOperationException(
                    $"Thiếu cấu hình {key}");

        _sender = Required("Gmail:SenderEmail");
        _senderName = config["Gmail:SenderName"] ?? "OWNIVERSE";

        var flow = new GoogleAuthorizationCodeFlow(
            new GoogleAuthorizationCodeFlow.Initializer
            {
                ClientSecrets = new ClientSecrets
                {
                    ClientId = Required("Gmail:ClientId"),
                    ClientSecret = Required("Gmail:ClientSecret")
                },
                Scopes = new[] { GmailApi.Scope.GmailSend }
            });

        var credential = new UserCredential(
            flow,
            _sender,
            new TokenResponse
            {
                RefreshToken = Required("Gmail:RefreshToken")
            });

        _gmail = new GmailApi(
            new BaseClientService.Initializer
            {
                HttpClientInitializer = credential,
                ApplicationName = "OWNIVERSE"
            });
    }

    public async Task<string> SendAsync(
        string to,
        string subject,
        string html,
        string plainText,
        byte[]? pdf = null,
        string fileName = "DonHang.pdf",
        CancellationToken ct = default, string? replyTo = null)
    {
        var email = new MimeMessage();

        email.From.Add(new MailboxAddress(_senderName, _sender));
        email.To.Add(MailboxAddress.Parse(to));
        if (!string.IsNullOrWhiteSpace(replyTo))
            email.ReplyTo.Add(MailboxAddress.Parse(replyTo));
        email.Subject = subject;

        var body = new BodyBuilder
        {
            HtmlBody = html,
            TextBody = plainText
        };

        if (pdf is { Length: > 0 })
        {
            body.Attachments.Add(
                fileName,
                pdf,
                new ContentType("application", "pdf"));
        }

        email.Body = body.ToMessageBody();

        using var stream = new MemoryStream();
        await email.WriteToAsync(stream, ct);

        var raw = Convert.ToBase64String(stream.ToArray())
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

        var result = await _gmail.Users.Messages
            .Send(new GmailMessage { Raw = raw }, "me")
            .ExecuteAsync(ct);

        return result.Id;
    }

    // ====================================================
    // GỬI EMAIL XÁC THỰC TÀI KHOẢN
    // ====================================================

    public async Task<string> SendVerificationOtpAsync(
        string email,
        string fullName,
        string otp,
        CancellationToken ct = default)
    {
        var subject = "[OWNIVERSE] Mã xác thực tài khoản của bạn";

        var html = EmailTemplates.VerificationOtp(
            fullName,
            otp
        );

        var plainText = $"""
        Xin chào {fullName},

        Cảm ơn bạn đã đăng ký tài khoản tại OWNIVERSE.

        Mã xác thực của bạn là: {otp}

        Mã có hiệu lực trong
        {EmailVerificationService.ExpirationMinutes} phút.

        Vui lòng không chia sẻ mã này với bất kỳ ai.

        Nếu bạn không đăng ký tài khoản,
        vui lòng bỏ qua email này.

        Trân trọng,
        Đội ngũ OWNIVERSE.
        """;

        return await SendAsync(
            email,
            subject,
            html,
            plainText,
            ct: ct
        );
    }
    public void Dispose() => _gmail.Dispose();
}