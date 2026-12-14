using System.Security.Cryptography;
using System.Text;

public sealed class EmailVerificationService
{
    private readonly byte[] _secretKey;

    // Cấu hình OTP
    public const int OtpLength = 6;
    public const int ExpirationMinutes = 5;
    public const int ResendCooldownSeconds = 60;
    public const int MaxAttempts = 5;

    public EmailVerificationService(
        IConfiguration configuration,
        IHostEnvironment environment,
        ILogger<EmailVerificationService> logger)
    {
        var secretKey = configuration["EmailVerification:SecretKey"]?.Trim();

        if (!string.IsNullOrWhiteSpace(secretKey))
        {
            try
            {
                _secretKey = Convert.FromBase64String(secretKey);
            }
            catch (FormatException ex)
            {
                throw new InvalidOperationException(
                    "EmailVerification:SecretKey không đúng định dạng Base64. " +
                    "Hãy đặt lại khóa gồm ít nhất 32 byte bằng User Secrets hoặc biến môi trường.",
                    ex);
            }
        }
        else if (environment.IsDevelopment())
        {
            _secretKey = RandomNumberGenerator.GetBytes(32);
            logger.LogWarning(
                "Chưa cấu hình EmailVerification:SecretKey; đang dùng khóa tạm cho tiến trình này " +
                "(chỉ Development). OTP đang chờ sẽ hết hiệu lực khi backend khởi động lại. " +
                "Hãy đặt EmailVerification__SecretKey hoặc chạy: " +
                "dotnet user-secrets set \"EmailVerification:SecretKey\" \"<base64-key-32-byte>\"");
        }
        else
        {
            throw new InvalidOperationException(
                "Thiếu cấu hình EmailVerification:SecretKey. Hãy đặt biến môi trường " +
                "EmailVerification__SecretKey bằng Base64 của khóa gồm ít nhất 32 byte.");
        }

        if (_secretKey.Length < 32)
        {
            throw new InvalidOperationException(
                "Khóa xác thực OTP phải có ít nhất 32 byte.");
        }
    }

    // Tạo OTP ngẫu nhiên gồm 6 chữ số
    public string GenerateOtp()
    {
        return RandomNumberGenerator
            .GetInt32(0, 1_000_000)
            .ToString("D6");
    }

    // Tạo thời điểm hết hạn OTP
    public DateTime GetExpirationTime()
    {
        return DateTime.UtcNow.AddMinutes(ExpirationMinutes);
    }

    // Băm OTP trước khi lưu database
    public string HashOtp(int userId, string email, string otp)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();

        var data = Encoding.UTF8.GetBytes(
            $"{userId}:{normalizedEmail}:{otp}");

        var hash = HMACSHA256.HashData(_secretKey, data);

        return Convert.ToHexString(hash);
    }

    // Kiểm tra OTP khách hàng nhập
    public bool VerifyOtp(
        int userId,
        string email,
        string otp,
        string storedHash)
    {
        if (string.IsNullOrWhiteSpace(otp) ||
            otp.Length != OtpLength ||
            !otp.All(char.IsAsciiDigit))
        {
            return false;
        }

        if (string.IsNullOrWhiteSpace(storedHash) ||
            storedHash.Length != 64)
        {
            return false;
        }

        var inputHash = HashOtp(userId, email, otp);

        return CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(inputHash),
            Encoding.ASCII.GetBytes(storedHash)
        );
    }
}