/* OWNIVERSE | Order confirmation page. */
(function () {
  "use strict";
  const KEY = "owniverse_checkout_preview";
  const BANK_QR_CONFIG = {
    bankBin: "",
    bankName: "",
    accountNumber: "",
    accountName: ""
  };

  document.addEventListener("DOMContentLoaded", async function () {
    const panel = document.getElementById("preview-details");
    if (!panel) return;

    // ============================================
    // HIỂN THỊ ĐƠN HÀNG THẬT TỪ BACKEND
    // ============================================

    const orderId = new URLSearchParams(
      window.location.search
    ).get("orderId");

    if (orderId !== null) {
      const setText = (id, text) => {
        document.getElementById(id).textContent =
          String(text ?? "");
      };

      const formatMoney = amount =>
        new Intl.NumberFormat("vi-VN")
          .format(Number(amount)) + "đ";

      if (!/^[1-9]\d*$/.test(orderId)) {
        setText(
          "preview-intro",
          "Mã đơn hàng không hợp lệ."
        );
        return;
      }

      if (!isLoggedIn()) {
        setText(
          "preview-intro",
          "Vui lòng đăng nhập để xem đơn hàng."
        );
        return;
      }

      try {
        // Backend kiểm tra quyền sở hữu đơn hàng
        const order = await apiRequest(
          "/api/orders/" +
          encodeURIComponent(orderId),
          {
            auth: true
          }
        );

        if (!order || !Array.isArray(order.items)) {
          throw new Error(
            "Dữ liệu đơn hàng không hợp lệ."
          );
        }

        setText(
          "preview-status",
          order.statusLabel || order.status
        );

        setText(
          "preview-title",
          "Thông tin đơn hàng"
        );

        setText(
          "preview-intro",
          "Đơn hàng đã được ghi nhận. " +
          "Bạn có thể theo dõi trong tài khoản."
        );

        setText(
          "confirmed-order-code",
          order.code
        );

        setText(
          "preview-recipient",
          order.receiverName
        );

        setText(
          "preview-phone",
          order.receiverPhone
        );

        setText(
          "preview-address",
          order.shippingAddress
        );

        setText(
          "preview-items",
          order.items.map(item =>
            item.productName +
            " × " +
            item.quantity
          ).join("; ")
        );

        // Phạm vi bản kiểm thử Shipping: COD
        setText(
          "preview-payment",
          "Thanh toán khi nhận hàng (COD)"
        );

        setText(
          "preview-voucher",
          Number(order.discountAmount) > 0
            ? "−" + formatMoney(
                order.discountAmount
              )
            : "Không áp dụng"
        );

        setText(
          "confirmed-carrier",
          "Giao Hàng Nhanh (GHN)"
        );

        setText(
          "confirmed-shipping-fee",
          formatMoney(order.shippingFee)
        );

        setText(
          "preview-total",
          formatMoney(order.totalAmount)
        );

        document.getElementById(
          "preview-warning"
        ).hidden = true;

        document.getElementById(
          "bank-transfer-panel"
        ).hidden = true;

        panel.hidden = false;

      } catch (error) {
        setText(
          "preview-intro",
          error.message ||
          "Không thể tải thông tin đơn hàng."
        );
      }

      return;
    }
    let order = null;
    try { order = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (_) { /* no preview */ }
    if (!order || order.mode !== "preview" || !order.recipient || !order.shippingAddress || !order.totals || !Array.isArray(order.items)) {
      document.getElementById("preview-intro").textContent = "Không tìm thấy thông tin đơn hàng. Vui lòng quay lại trang thanh toán.";
      return;
    }
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    if (typeof isLoggedIn !== "function" || !isLoggedIn() || !user || String(user.id) !== String(order.customerId)) {
      // Never show private recipient data from a different browser user.
      document.getElementById("preview-intro").textContent = "Bạn cần đăng nhập bằng đúng tài khoản đã đặt hàng để xem thông tin.";
      return;
    }
    const format = function (value) { return new Intl.NumberFormat("vi-VN").format(Number(value) || 0) + "đ"; };
    const setText = function (id, text) { document.getElementById(id).textContent = String(text || ""); };
    setText("preview-recipient", order.recipient.fullName);
    setText("preview-phone", order.recipient.phone);
    const a = order.shippingAddress;
    setText("preview-address", [a.addressLine, a.ward, a.city].filter(Boolean).join(", "));
    setText("preview-items", order.items.map(function (item) { return (item.name || "Sản phẩm") + " × " + item.quantity; }).join("; "));
    setText("preview-payment", order.paymentMethod === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản ngân hàng");
    setText("preview-voucher", order.voucherCode || "Không áp dụng");
    setText("preview-total", format(order.totals.total));
    const warning = document.getElementById("preview-warning");
    warning.hidden = false;
    if (order.paymentMethod === "bank_transfer") {
      setText("preview-status", "CHỜ THANH TOÁN CHUYỂN KHOẢN");
      setText("preview-title", "Hoàn tất thanh toán chuyển khoản");
      setText("preview-intro", "Kiểm tra lại thông tin đơn hàng và thanh toán theo hướng dẫn bên dưới.");
      document.getElementById("bank-transfer-panel").hidden = false;

      const hasBankConfig = /^[A-Za-z0-9_-]+$/.test(BANK_QR_CONFIG.bankBin) &&
        /^\d+$/.test(BANK_QR_CONFIG.accountNumber) &&
        BANK_QR_CONFIG.bankName.trim().length > 0 &&
        BANK_QR_CONFIG.accountName.trim().length > 0;
      if (hasBankConfig) {
        const qrImage = document.getElementById("bank-qr-image");
        const placeholder = document.getElementById("bank-qr-placeholder");
        const amount = Math.round(Number(order.totals.total));
        setText("bank-name", BANK_QR_CONFIG.bankName);
        setText("bank-account", BANK_QR_CONFIG.accountNumber);
        setText("bank-holder", BANK_QR_CONFIG.accountName);
        setText("bank-amount", format(amount));
        document.getElementById("bank-details").hidden = false;
        placeholder.textContent = "Đang tạo mã QR thanh toán...";
        qrImage.addEventListener("load", function () {
          qrImage.hidden = false;
          placeholder.hidden = true;
        }, { once: true });
        qrImage.addEventListener("error", function () {
          qrImage.hidden = true;
          placeholder.hidden = false;
          placeholder.textContent = "Không thể tải mã QR. Vui lòng thử tải lại trang hoặc liên hệ hỗ trợ.";
        }, { once: true });
        const params = new URLSearchParams({
          amount: String(amount),
          addInfo: "OWNIVERSE THANH TOAN",
          accountName: BANK_QR_CONFIG.accountName
        });
        qrImage.src = "https://img.vietqr.io/image/" +
          encodeURIComponent(BANK_QR_CONFIG.bankBin) + "-" +
          encodeURIComponent(BANK_QR_CONFIG.accountNumber) + "-compact2.png?" + params.toString();
      }
    } else {
      setText("preview-status", "COD - XÁC NHẬN ĐẶT HÀNG");
      setText("preview-title", "Thông tin đơn hàng COD");
      setText("preview-intro", "Đơn hàng COD sẽ được thanh toán cho đơn vị giao hàng khi nhận sản phẩm.");
    }
    panel.hidden = false;
  });
})();
