using System.Net;

public static class EmailTemplates
{
    // ====================================================
    // OWNIVERSE - EMAIL XÁC THỰC TÀI KHOẢN
    // ====================================================

    public static string VerificationOtp(
        string fullName,
        string otp)
    {
        var safeName = WebUtility.HtmlEncode(fullName);
        var safeOtp = WebUtility.HtmlEncode(otp);

        var expirationMinutes =
            EmailVerificationService.ExpirationMinutes;

        return $$"""
        <!DOCTYPE html>
        <html lang="vi">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport"
                  content="width=device-width, initial-scale=1.0">
            <title>Xác thực tài khoản OWNIVERSE</title>
        </head>

        <body style="margin:0;padding:0;
                     background-color:#f4f4f5;
                     font-family:Arial,sans-serif;">

            <div style="max-width:600px;
                        margin:30px auto;
                        background:#ffffff;
                        border-radius:16px;
                        overflow:hidden;
                        border:1px solid #e5e5e5;">

                <!-- HEADER -->

                <div style="background:#101010;
                            padding:36px 20px;
                            text-align:center;">

                    <h1 style="margin:0;
                               color:#ffffff;
                               font-size:28px;
                               letter-spacing:6px;
                               font-weight:700;">
                        OWNIVERSE
                    </h1>

                    <p style="color:#bbbbbb;
                              font-size:12px;
                              letter-spacing:2px;
                              margin:10px 0 0;">
                        EMAIL VERIFICATION
                    </p>

                </div>

                <!-- NỘI DUNG -->

                <div style="padding:36px 28px;">

                    <h2 style="margin:0 0 24px;
                               color:#111111;
                               font-size:24px;
                               text-align:center;">
                        Xác thực tài khoản
                    </h2>

                    <p style="font-size:15px;
                              color:#333333;
                              line-height:1.7;">
                        Xin chào <strong>{{safeName}}</strong>,
                    </p>

                    <p style="font-size:15px;
                              color:#333333;
                              line-height:1.7;">
                        Cảm ơn bạn đã đăng ký tài khoản tại
                        <strong>OWNIVERSE</strong>.
                        Vui lòng sử dụng mã xác thực dưới đây
                        để hoàn tất quá trình đăng ký.
                    </p>

                    <!-- KHUNG OTP -->

                    <div style="background:#f5f5f5;
                                border:1px dashed #cccccc;
                                border-radius:12px;
                                padding:24px 10px;
                                margin:28px 0;
                                text-align:center;">

                        <p style="margin:0 0 12px;
                                  font-size:12px;
                                  color:#777777;
                                  letter-spacing:2px;">
                            MÃ XÁC THỰC CỦA BẠN
                        </p>

                        <div style="font-size:36px;
                                    font-weight:700;
                                    letter-spacing:8px;
                                    color:#111111;
                                    font-family:monospace;">
                            {{safeOtp}}
                        </div>

                        <p style="margin:14px 0 0;
                                  font-size:13px;
                                  color:#666666;">
                            Có hiệu lực trong
                            <strong>{{expirationMinutes}} phút</strong>
                        </p>

                    </div>

                    <!-- CẢNH BÁO BẢO MẬT -->

                    <div style="background:#fff8eb;
                                border-left:4px solid #e9af43;
                                border-radius:6px;
                                padding:14px;
                                margin-bottom:24px;">

                        <p style="margin:0;
                                  font-size:13px;
                                  color:#805b18;
                                  line-height:1.6;">
                            <strong>Lưu ý bảo mật</strong><br>
                            Không chia sẻ mã OTP với bất kỳ ai,
                            kể cả người tự nhận là nhân viên
                            OWNIVERSE.
                        </p>

                    </div>

                    <p style="font-size:14px;
                              color:#666666;
                              line-height:1.7;">
                        Nếu bạn không thực hiện yêu cầu đăng ký
                        này, vui lòng bỏ qua email.
                    </p>

                    <p style="font-size:15px;
                              line-height:1.7;
                              margin-top:24px;">
                        Trân trọng,<br>
                        <strong>Đội ngũ OWNIVERSE</strong>
                    </p>

                </div>

                <!-- FOOTER -->

                <div style="background:#f7f7f7;
                            border-top:1px solid #eeeeee;
                            padding:24px;
                            text-align:center;">

                    <p style="font-size:13px;
                              font-weight:bold;
                              letter-spacing:3px;
                              color:#222222;
                              margin:0;">
                        OWNIVERSE
                    </p>

                    <p style="font-size:12px;
                              color:#888888;
                              line-height:1.6;">
                        Email được gửi tự động từ hệ thống.
                        <br>
                        © {{DateTime.UtcNow.Year}} OWNIVERSE.
                        All rights reserved.
                    </p>

                </div>

            </div>

        </body>
        </html>
        """;
    }
}