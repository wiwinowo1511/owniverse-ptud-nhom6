/* OWNIVERSE | Order confirmation and SePay transfer status. */
(function () {
  "use strict";

  const POLL_INTERVAL_MS = 3000;
  const QR_SLOW_AFTER_MS = 8000;
  const BANK = {
    name: "VietinBank",
    bankCode: "ICB",
    accountNumber: "106889040750",
    accountName: "NGUYEN THI ANH HANG"
  };
  const QR_TEXT = {
    loading: "Đang tạo mã QR…",
    slow: "Mạng hơi chậm, mã QR vẫn đang tải…",
    ready: "Mở app ngân hàng và quét mã",
    error: "Không tải được mã QR",
    noCode: "Chưa tạo được mã thanh toán"
  };

  document.addEventListener("DOMContentLoaded", async function () {
    const params = new URLSearchParams(window.location.search);
    const orderId = Number(params.get("orderId"));
    const paymentMethod = params.get("paymentMethod");
    const title = document.getElementById("order-title");
    const intro = document.getElementById("order-intro");
    const status = document.getElementById("order-status");
    const details = document.getElementById("order-details");
    const orderSummary = document.getElementById("order-summary");
    const confirmationGrid = document.getElementById("confirmation-grid");
    const message = document.getElementById("confirmation-message");
    const paymentPanel = document.getElementById("bank-transfer-panel");
    const paymentNote = document.getElementById("payment-status-note");
    const qrFrame = document.getElementById("bank-qr-frame");
    const qrImage = document.querySelector(".ow-bank-qr-image");
    const qrCaption = document.getElementById("bank-qr-caption-text");
    const qrReload = document.getElementById("bank-qr-reload");
    const qrError = document.getElementById("bank-qr-error");
    const retryButton = document.getElementById("payment-retry");
    const checkButton = document.getElementById("payment-check");
    let orderCode = "";
    let paymentCode = "";
    let paymentAmount = "";
    let expiryTimer = null;
    let pollTimer = null;
    let qrSlowTimer = null;
    let pollingStopped = false;
    let statusRequestPending = false;

    function setMessage(text, visible) {
      message.textContent = text;
      message.hidden = !visible;
    }

    function formatMoney(value) {
      return new Intl.NumberFormat("vi-VN").format(Number(value)) + "đ";
    }

    function setText(id, value) {
      document.getElementById(id).textContent = String(value == null ? "" : value);
    }

    // Trạng thái khung QR: loading | ready | error
    function setQrState(state, text) {
      if (state !== "loading") window.clearTimeout(qrSlowTimer);
      qrFrame.dataset.qrState = state;
      qrCaption.textContent = text;
      qrReload.hidden = state !== "error";
    }

    // Thông tin ngân hàng có sẵn, không cần chờ API nên hiện ngay
    function fillStaticBankInfo() {
      setText("bank-name", BANK.name);
      setText("bank-account", BANK.accountNumber);
      setText("bank-holder", BANK.accountName);
      setText("bank-order-code", orderCode);
    }

    function renderPaymentQr(amount, code) {
      const qrUrl = new URL("https://vietqr.app/img");
      qrUrl.searchParams.set("acc", BANK.accountNumber);
      qrUrl.searchParams.set("bank", BANK.bankCode);
      qrUrl.searchParams.set("amount", String(Number(amount)));
      qrUrl.searchParams.set("des", code);
      qrUrl.searchParams.set("template", "qronly");
      // Tắt dòng chữ nhỏ nằm trong ảnh, thông tin đã hiển thị ở cột bên cạnh
      qrUrl.searchParams.set("showinfo", "false");
      qrUrl.searchParams.set("fullacc", "true");
      qrUrl.searchParams.set("holder", BANK.accountName);

      window.clearTimeout(qrSlowTimer);
      qrError.hidden = true;
      setQrState("loading", QR_TEXT.loading);
      qrSlowTimer = window.setTimeout(function () {
        if (qrFrame.dataset.qrState === "loading") qrCaption.textContent = QR_TEXT.slow;
      }, QR_SLOW_AFTER_MS);

      qrImage.onload = function () {
        setQrState("ready", QR_TEXT.ready);
      };
      qrImage.onerror = function () {
        setQrState("error", QR_TEXT.error);
        qrError.hidden = false;
      };
      qrImage.removeAttribute("src");
      qrImage.src = qrUrl.toString();
    }

    function stopPolling() {
      pollingStopped = true;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      pollTimer = null;
    }

    function stopExpiryTimer() {
      if (expiryTimer !== null) window.clearInterval(expiryTimer);
      expiryTimer = null;
    }

    function renderOrder(order) {
      // Gợi ý theo dõi nghệ sĩ / sản phẩm tiếp theo dựa trên các món vừa đặt
      if (window.OwniverseRecoMount) window.OwniverseRecoMount.afterOrder(order);
      orderCode = String(order.code || "");
      const items = Array.isArray(order.items) ? order.items : [];
      setText("order-code", orderCode);
      setText("order-recipient", order.receiverName);
      setText("order-phone", order.receiverPhone);
      setText("order-address", order.shippingAddress);
      setText("order-items", items.map(function (item) {
        return String(item.productName || "Sản phẩm") + " × " +
          String(item.quantity) + " (" + formatMoney(Number(item.unitPrice) * Number(item.quantity)) + ")";
      }).join("; "));
      setText("order-state", order.statusLabel || order.status);
      setText("order-shipping-fee",
        order.shippingFee != null && Number.isFinite(Number(order.shippingFee))
          ? formatMoney(order.shippingFee) : "Chưa có thông tin");
      setText("order-total", formatMoney(order.totalAmount));
      details.hidden = false;
      orderSummary.hidden = false;
    }

    function renderExpiry(expiresAt) {
      const expiry = new Date(expiresAt).getTime();
      if (!Number.isFinite(expiry)) throw new Error("Backend trả về thời hạn thanh toán không hợp lệ.");
      setText("bank-expiry", new Date(expiry).toLocaleString("vi-VN"));
      stopExpiryTimer();
      const update = function () {
        const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
        if (remaining === 0) {
          setText("bank-expiry", "Đã quá hạn — cần đối soát với bộ phận hỗ trợ");
          stopExpiryTimer();
          stopPolling();
          return;
        }
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;
        setText("bank-expiry", "Còn " + minutes + " phút " + String(seconds).padStart(2, "0") + " giây");
      };
      update();
      if (expiry > Date.now()) expiryTimer = window.setInterval(update, 1000);
    }

    function applyPaymentStatus(paymentStatus) {
      const normalized = String(paymentStatus || "").trim().toLowerCase();
      const messages = {
        pending: "Đang chờ SePay xác nhận giao dịch. Trang sẽ tự kiểm tra trạng thái mỗi 3 giây.",
        partiallypaid: "Đã ghi nhận một phần giao dịch. Vui lòng kiểm tra lại số tiền và liên hệ hỗ trợ nếu cần.",
        paid: "Thanh toán thành công. SePay đã xác nhận giao dịch cho đơn hàng này.",
        expired: "Thanh toán đã hết hạn. Vui lòng liên hệ hỗ trợ để được đối soát.",
        failed: "Giao dịch thanh toán không thành công. Vui lòng liên hệ hỗ trợ.",
        needsreview: "Giao dịch cần được đối soát. Vui lòng liên hệ hỗ trợ.",
        refunded: "Giao dịch đã được hoàn tiền."
      };
      if (!Object.prototype.hasOwnProperty.call(messages, normalized)) {
        throw new Error("Backend trả về trạng thái thanh toán không được hỗ trợ.");
      }

      paymentNote.textContent = messages[normalized];
      paymentNote.closest(".ow-payment-status").dataset.paymentState = normalized;
      status.dataset.paymentState = normalized;
      if (normalized === "paid") {
        status.textContent = "ĐÃ THANH TOÁN";
        title.textContent = "Đặt hàng thành công";
        intro.textContent = "Đơn hàng đã được tạo và SePay xác nhận thanh toán thành công.";
        paymentPanel.hidden = true;
        confirmationGrid.classList.add("is-cod");
        stopPolling();
        stopExpiryTimer();
      } else if (normalized === "expired" || normalized === "failed" ||
                 normalized === "needsreview" || normalized === "refunded") {
        status.textContent = normalized === "needsreview" ? "ĐANG ĐỐI SOÁT" : "CẦN HỖ TRỢ";
        stopPolling();
        stopExpiryTimer();
      } else {
        status.textContent = normalized === "partiallypaid" ? "ĐÃ NHẬN MỘT PHẦN" : "CHỜ THANH TOÁN";
      }
      return normalized;
    }

    async function refreshPaymentStatus() {
      if (statusRequestPending) return;
      statusRequestPending = true;
      checkButton.disabled = true;
      try {
        const result = await apiRequest(
          "/api/orders/" + encodeURIComponent(orderId) + "/payment-status",
          { auth: true }
        );
        if (!result || typeof result.paymentStatus !== "string") {
          throw new Error("Backend trả về trạng thái thanh toán không hợp lệ.");
        }
        return applyPaymentStatus(result.paymentStatus);
      } finally {
        statusRequestPending = false;
        checkButton.disabled = false;
      }
    }

    function scheduleStatusCheck(delay) {
      if (pollingStopped || pollTimer !== null) return;
      pollTimer = window.setTimeout(async function () {
        pollTimer = null;
        try {
          const currentStatus = await refreshPaymentStatus();
          if (currentStatus !== "paid" && currentStatus !== "expired" &&
              currentStatus !== "failed" && currentStatus !== "needsreview" &&
              currentStatus !== "refunded") {
            scheduleStatusCheck(POLL_INTERVAL_MS);
          }
        } catch (error) {
          paymentNote.textContent = "Chưa thể kiểm tra trạng thái: " +
            (error && error.message ? error.message : "lỗi kết nối") +
            " Đang thử lại tự động.";
          scheduleStatusCheck(POLL_INTERVAL_MS);
        }
      }, delay);
    }

    async function initializePayment() {
      retryButton.hidden = true;
      setMessage("", false);
      // Bật màn hình chờ: các ô phụ thuộc API hiện khung xương, QR hiện hiệu ứng quét
      paymentPanel.classList.add("is-loading");
      setQrState("loading", QR_TEXT.loading);
      qrError.hidden = true;
      fillStaticBankInfo();
      paymentNote.textContent = "Đang khởi tạo mã thanh toán...";
      try {
        const payment = await apiRequest(
          "/api/orders/" + encodeURIComponent(orderId) + "/payments",
          { method: "POST", auth: true }
        );
        if (!payment || typeof payment.paymentCode !== "string" ||
            !Number.isFinite(Number(payment.amount)) ||
            !payment.expiresAt) {
          throw new Error("Backend trả về thông tin thanh toán không hợp lệ.");
        }
        paymentCode = payment.paymentCode;
        paymentAmount = String(Number(payment.amount));
        setText("bank-amount", formatMoney(payment.amount));
        setText("bank-payment-code", paymentCode);
        pollingStopped = false;
        renderExpiry(payment.expiresAt);
        renderPaymentQr(payment.amount, paymentCode);
        paymentPanel.classList.remove("is-loading");
        paymentPanel.hidden = false;
        setMessage("", false);
        try {
          const currentStatus = await refreshPaymentStatus();
          if (currentStatus !== "paid" && currentStatus !== "expired" &&
              currentStatus !== "failed" && currentStatus !== "needsreview" &&
              currentStatus !== "refunded") {
            scheduleStatusCheck(POLL_INTERVAL_MS);
          }
        } catch (error) {
          paymentNote.textContent = "Mã chuyển khoản đã sẵn sàng, nhưng chưa thể đọc trạng thái: " +
            (error && error.message ? error.message : "lỗi kết nối");
          scheduleStatusCheck(POLL_INTERVAL_MS);
        }
      } catch (error) {
        paymentCode = "";
        paymentAmount = "";
        paymentPanel.classList.remove("is-loading");
        ["bank-amount", "bank-expiry", "bank-payment-code"].forEach(function (id) {
          setText(id, "—");
        });
        setQrState("error", QR_TEXT.noCode);
        paymentNote.textContent = "Không thể khởi tạo thanh toán.";
        setMessage(
          "Không thể tạo thông tin thanh toán: " +
            (error && error.message ? error.message : "vui lòng thử lại."),
          true
        );
        retryButton.hidden = false;
      }
    }

    retryButton.addEventListener("click", initializePayment);
    // Nút "Tải lại mã QR": tải lại ảnh nếu đã có mã, nếu chưa thì tạo lại thanh toán
    qrReload.addEventListener("click", function () {
      if (paymentCode) {
        renderPaymentQr(paymentAmount, paymentCode);
      } else {
        initializePayment();
      }
    });
    checkButton.addEventListener("click", async function () {
      try {
        await refreshPaymentStatus();
      } catch (error) {
        setMessage("Không thể kiểm tra trạng thái: " +
          (error && error.message ? error.message : "lỗi kết nối"), true);
      }
    });
    async function copyValue(value, label) {
      if (!value || value === "—") return;
      try {
        await navigator.clipboard.writeText(value);
        paymentNote.textContent = "Đã sao chép " + label + ".";
      } catch (error) {
        setMessage("Không thể sao chép tự động. Vui lòng chọn và sao chép " + label + " bằng tay.", true);
      }
    }
    document.getElementById("copy-payment-code").addEventListener("click", function () {
      return copyValue(paymentCode, "nội dung chuyển khoản");
    });
    document.getElementById("copy-payment-amount").addEventListener("click", function () {
      return copyValue(paymentAmount, "số tiền");
    });
    document.getElementById("copy-bank-name").addEventListener("click", function () {
      return copyValue(document.getElementById("bank-name").textContent, "tên ngân hàng");
    });
    document.getElementById("copy-bank-account").addEventListener("click", function () {
      return copyValue(document.getElementById("bank-account").textContent, "số tài khoản");
    });
    document.getElementById("copy-bank-holder").addEventListener("click", function () {
      return copyValue(document.getElementById("bank-holder").textContent, "tên chủ tài khoản");
    });
    window.addEventListener("pagehide", function () {
      stopPolling();
      stopExpiryTimer();
      window.clearTimeout(qrSlowTimer);
    }, { once: true });

    if (!Number.isInteger(orderId) || orderId <= 0) {
      title.textContent = "Không tìm thấy đơn hàng";
      intro.textContent = "Liên kết xác nhận thiếu mã đơn hàng hợp lệ.";
      status.textContent = "KHÔNG CÓ ĐƠN HÀNG";
      return;
    }
    if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
      if (typeof goToLogin === "function") {
        goToLogin("order-confirmation.html" + window.location.search);
      } else {
        setMessage("Vui lòng đăng nhập để xem đơn hàng.", true);
      }
      return;
    }
    if (typeof apiRequest !== "function") {
      setMessage("Không khởi tạo được kết nối Backend.", true);
      return;
    }

    try {
      const order = await apiRequest("/api/orders/" + encodeURIComponent(orderId), { auth: true });
      if (!order || Number(order.id) !== orderId || !Array.isArray(order.items) ||
          !Number.isFinite(Number(order.totalAmount))) {
        throw new Error("Backend trả về dữ liệu đơn hàng không hợp lệ.");
      }
      renderOrder(order);
      const download = document.createElement("button");
      download.type = "button";
      download.className = "ow-confirm-button ow-confirm-button--pdf";
      download.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><span>Tải phiếu đơn hàng PDF</span>';
      download.textContent = "Tải phiếu đơn hàng PDF";
      document.querySelector(".ow-confirm-buttons")?.append(download);
      download.onclick = async () => {
        download.disabled = true;
        download.textContent = "Đang tạo PDF…";
        try {
          const response = await fetch(API_BASE_URL + "/api/orders/" + orderId + "/invoice", {
            headers: { Authorization: "Bearer " + getStoredToken() }, cache: "no-store"
          });
          if (!response.ok || !response.headers.get("Content-Type")?.includes("application/pdf"))
            throw new Error("PDF unavailable");
          const url = URL.createObjectURL(await response.blob());
          const a = document.createElement("a");
          a.href = url;
          a.download = "OWNIVERSE-" + orderId + ".pdf";
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch {
          setMessage("Chưa tải được PDF. Kiểm tra phiên đăng nhập và thử lại.", true);
        } finally {
          download.disabled = false;
          download.textContent = "Tải phiếu đơn hàng PDF";
        }
      };
      if (paymentMethod === "bank_transfer") {
        confirmationGrid.classList.remove("is-cod");
        // Chip trạng thái đổi từ "ĐANG TẢI ĐƠN HÀNG" sang bước đang diễn ra
        status.dataset.paymentState = "pending";
        status.textContent = "ĐANG TẠO MÃ THANH TOÁN";
        title.textContent = "Hoàn tất thanh toán chuyển khoản";
        intro.textContent = "Đơn hàng đã được tạo. Hãy chuyển đúng số tiền và nội dung bên dưới; trạng thái chỉ được xác nhận bởi SePay.";
        paymentPanel.hidden = false;
        await initializePayment();
      } else if (paymentMethod === "cod") {
        confirmationGrid.classList.add("is-cod");
        status.dataset.paymentState = "paid";
        status.textContent = "ĐƠN HÀNG ĐÃ ĐƯỢC TẠO";
        title.textContent = "Đặt hàng thành công";
        intro.textContent = "Đơn hàng được lưu trên hệ thống. Bạn sẽ thanh toán khi nhận hàng.";
      } else {
        confirmationGrid.classList.add("is-cod");
        status.dataset.paymentState = "paid";
        status.textContent = "ĐÃ TẠO ĐƠN HÀNG";
        title.textContent = "Thông tin đơn hàng";
        intro.textContent = "Đơn hàng đã được lưu. Mở mục đơn hàng trong tài khoản để xem trạng thái.";
      }
    } catch (error) {
      title.textContent = "Không thể tải đơn hàng";
      intro.textContent = "Vui lòng đăng nhập đúng tài khoản đặt hàng và thử tải lại trang.";
      setMessage(error && error.message ? error.message : "Không thể tải thông tin đơn hàng.", true);
    }

  });
})();