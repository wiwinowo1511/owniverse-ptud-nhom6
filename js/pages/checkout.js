/* OWNIVERSE Checkout | Creates orders with server-validated product variants.
   Dependencies: js/auth/auth.js, js/pages/products.js, js/cart/cart-store.js
   Cart schema is owned by cart-store.js: [{ id, quantity }].
   BUY_NOW schema: { id, quantity } from sessionStorage.
   FORM_DATA_KEY: checkout form data persisted in sessionStorage.
 */
(function () {
  "use strict";

  const SHIPPING_FEE = 0;
  const FREE_SHIPPING_THRESHOLD = 1000000;
  const BUY_NOW_KEY = "owniverse_buy_now";
  const FORM_DATA_KEY = "owniverse_checkout_form_data";
  const phonePattern = /^(03|05|07|08|09)\d{8}$/;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function saveFormData(formData) {
    try {
      sessionStorage.setItem(FORM_DATA_KEY, JSON.stringify(formData));
    } catch (error) {
      console.warn("Không thể lưu dữ liệu form:", error);
    }
  }

  function loadFormData() {
    try {
      const raw = sessionStorage.getItem(FORM_DATA_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn("Không thể đọc dữ liệu form:", error);
      return null;
    }
  }

  function clearFormData() {
    try {
      sessionStorage.removeItem(FORM_DATA_KEY);
    } catch (error) {
      console.warn("Không thể xóa dữ liệu form:", error);
    }
  }

  document.addEventListener("DOMContentLoaded", async function () {
    const form = document.getElementById("checkout-form");
    if (!form) return;

    const message = document.getElementById("checkout-message");
    const orderItemsElement = document.getElementById("checkout-order-items");
    const emptyElement = document.getElementById("checkout-empty-cart");
    const submitButton = document.getElementById("checkout-submit");
    const voucherInput = document.getElementById("checkout-voucher");
    const voucherApplyButton = document.getElementById("checkout-voucher-apply");
    const voucherRemoveButton = document.getElementById("checkout-voucher-remove");
    const voucherFeedback = document.getElementById("checkout-voucher-feedback");

    const fieldNames = ["fullName", "phone", "email", "city", "ward", "addressLine"];
    const fieldMap = Object.fromEntries(fieldNames.map(function (name) {
      return [name, form.elements.namedItem(name)];
    }));
    let appliedCoupon = null;
    let isApplyingVoucher = false;
    let isSubmitting = false;
    let currentItems = [];
    let isCartValid = false;
    let ghnEnabled = false;
    let checkoutReady = false;
    const shippingAddressStatus = document.getElementById(
      "shipping-address-status"
    );

    const shippingQuoteStatus = document.getElementById(
      "shipping-quote-status"
    );

    const shippingQuoteButton = document.getElementById(
      "shipping-quote-button"
    );

    const shippingFreeMessage = document.getElementById(
      "shipping-freeship-message"
    );

    const shippingProgress = document.getElementById(
      "shipping-freeship-progress"
    );

    let shippingQuote = null;
    let quoteBusy = false;
    let quoteTimer = null;
    let lastAttemptKey = "";
    let wardRequestId = 0;



    function money(value) {
      if (typeof formatPrice === "function") return formatPrice(value);
      return new Intl.NumberFormat("vi-VN").format(value) + "đ";
    }

    function showError(text) {
      message.textContent = text;
      message.hidden = false;
      message.scrollIntoView({ block: "nearest", behavior: "auto" });
    }

    function clearError() {
      message.textContent = "";
      message.hidden = true;
    }

    function normalizedPhone(value) {
      let phone = String(value || "").trim().replace(/[.\s\-()]/g, "");
      if (phone.startsWith("+84")) phone = "0" + phone.slice(3);
      if (phone.startsWith("84") && phone.length === 11) phone = "0" + phone.slice(2);
      return phone;
    }

    function valueOf(name) {
      return String(fieldMap[name] && fieldMap[name].value || "").trim();
    }

    function getFieldError(name) {
      const value = valueOf(name);
      if (name === "email") return value && !emailPattern.test(value) ? "Email chưa đúng định dạng." : "";
      if (!value) return "Vui lòng điền thông tin này.";
      if (name === "fullName" && value.length < 2) return "Họ và tên phải có ít nhất 2 ký tự.";
      if (name === "phone" && !phonePattern.test(normalizedPhone(value))) {
        return "Số điện thoại Việt Nam phải gồm 10 chữ số hợp lệ.";
      }
      if (name === "addressLine" && value.length < 5) return "Vui lòng nhập địa chỉ cụ thể (ít nhất 5 ký tự).";
      return "";
    }

    function setFieldError(name, error) {
      const input = fieldMap[name];
      const target = form.querySelector('[data-error-for="' + name + '"]');
      if (target) target.textContent = error;
      if (input) input.setAttribute("aria-invalid", error ? "true" : "false");
    }

    function validateFields() {
      let firstInvalid = null;
      fieldNames.forEach(function (name) {
        const error = getFieldError(name);
        setFieldError(name, error);
        if (error && !firstInvalid) firstInvalid = fieldMap[name];
      });
      if (firstInvalid) firstInvalid.focus();
      return !firstInvalid;
    }

    function readItems() {
      if (typeof getProductById !== "function") {
        return { items: [], invalid: true };
      }

      // Check for buy now item first (from sessionStorage)
      const buyNowRaw = sessionStorage.getItem(BUY_NOW_KEY);
      if (buyNowRaw) {
        try {
          const buyNowItem = JSON.parse(buyNowRaw);
          if (buyNowItem && buyNowItem.id && buyNowItem.quantity) {
            const product = getProductById(buyNowItem.id);
            const price = product && Number(product.price);
            if (product && Number.isSafeInteger(price) && price >= 0 &&
              Number.isSafeInteger(buyNowItem.quantity) && buyNowItem.quantity >= 1 && buyNowItem.quantity <= 99) {
              return {
                items: [{
                  id: product.id,
                  name: product.name,
                  artist: product.artist || "",
                  category: product.category || "",
                  image: product.image || "",
                  price: price,
                  quantity: buyNowItem.quantity
                }],
                invalid: false,
                source: "buy_now"
              };
            }
          }
        } catch (error) {
          console.warn("Không thể đọc thông tin mua ngay:", error);
        }
      }

      // Fallback to cart
      if (typeof getCart !== "function") {
        return { items: [], invalid: true };
      }
      const cart = getCart();
      const items = [];
      let invalid = false;
      cart.forEach(function (row) {
        const product = getProductById(row.id);
        const price = product && Number(product.price);
        if (!product || !Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(row.quantity) || row.quantity < 1) {
          invalid = true;
          return;
        }
        items.push({
          id: product.id,
          name: product.name,
          artist: product.artist || "",
          category: product.category || "",
          image: product.image || "",
          price: price,
          quantity: row.quantity
        });
      });
      return { items: items, invalid: invalid, source: "cart" };
    }

    function selectionSignature(items) {
      return JSON.stringify(items
        .map(function (item) { return { id: String(item.id), quantity: item.quantity }; })
        .sort(function (a, b) { return a.id.localeCompare(b.id); }));
    }

    function fillAddressOptions(select, rows, placeholder) {
      if (!Array.isArray(rows)) {
        throw new Error("Danh sách địa chỉ không hợp lệ.");
      }

      select.replaceChildren(new Option(placeholder, ""));

      rows
        .filter(row =>
          Number(row.status) === 1 &&
          Number.isInteger(Number(row._id)) &&
          Number(row._id) > 0 &&
          typeof row.name === "string"
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name, "vi")
        )
        .forEach(row => {
          select.add(
            new Option(row.name, String(row._id))
          );
        });
    }

    // Lấy tỉnh/thành từ backend
    async function loadGhnProvinces() {
      fieldMap.city.disabled = true;
      fieldMap.ward.disabled = true;

      shippingAddressStatus.textContent =
        "Đang tải tỉnh/thành phố...";

      try {
        const provinces = await apiRequest(
          "/api/shipping/provinces"
        );

        fillAddressOptions(
          fieldMap.city,
          provinces,
          "Chọn Tỉnh / Thành phố"
        );

        fieldMap.city.disabled = false;

        shippingAddressStatus.textContent =
          "Vui lòng chọn tỉnh/thành phố.";

      } catch (error) {
        shippingAddressStatus.textContent =
          "Không thể tải địa chỉ GHN. " +
          "Vui lòng thử lại sau.";
      }

      renderTotals();
    }

    // Lấy phường/xã theo tỉnh/thành
    async function loadGhnWards() {
      const requestId = ++wardRequestId;
      const provinceId = Number(fieldMap.city.value);

      fieldMap.ward.replaceChildren(
        new Option("Chọn Phường / Xã", "")
      );

      fieldMap.ward.disabled = true;
      shippingQuote = null;
      lastAttemptKey = "";
      renderTotals();

      if (!provinceId) {
        shippingAddressStatus.textContent =
          "Vui lòng chọn tỉnh/thành phố.";
        return;
      }

      shippingAddressStatus.textContent =
        "Đang tải phường/xã...";

      try {
        const wards = await apiRequest(
          "/api/shipping/wards?provinceId=" +
          encodeURIComponent(provinceId)
        );

        if (requestId !== wardRequestId) return;

        fillAddressOptions(
          fieldMap.ward,
          wards,
          "Chọn Phường / Xã"
        );

        fieldMap.ward.disabled = false;

        shippingAddressStatus.textContent =
          "Vui lòng chọn phường/xã.";

      } catch (error) {
        if (requestId !== wardRequestId) return;

        shippingAddressStatus.textContent =
          "Không thể tải phường/xã từ GHN.";
      }

      renderTotals();
    }

    // Nhận diện địa chỉ, giỏ hàng và voucher hiện tại
    function getShippingKey(items) {
      return JSON.stringify({
        provinceId: fieldMap.city.value,
        wardId: fieldMap.ward.value,
        address: valueOf("addressLine"),
        couponCode: appliedCoupon
          ? appliedCoupon.code
          : null,
        items: selectionSignature(items)
      });
    }

    function hasShippingAddress() {
      return Number(fieldMap.city.value) > 0 &&
        Number(fieldMap.ward.value) > 0 &&
        !fieldMap.city.disabled &&
        !fieldMap.ward.disabled &&
        valueOf("addressLine").length >= 5;
    }

    // Gọi backend để lấy phí thực tế
    async function calculateShipping() {
      if (!checkoutReady || !ghnEnabled || quoteBusy || isApplyingVoucher || isSubmitting) return;

      if (!isCartValid || !hasShippingAddress()) {
        shippingQuoteStatus.textContent =
          "Vui lòng nhập đầy đủ địa chỉ giao hàng.";
        return;
      }

      const selection = readItems();

      if (selection.invalid || !selection.items.length) {
        return;
      }

      const key = getShippingKey(selection.items);

      const body = {
        provinceId: Number(fieldMap.city.value),
        wardId: Number(fieldMap.ward.value),
        address: valueOf("addressLine"),
        couponCode: appliedCoupon
          ? appliedCoupon.code
          : null
      };

      quoteBusy = true;
      shippingQuote = null;
      lastAttemptKey = key;

      shippingQuoteStatus.textContent =
        "Đang tính phí vận chuyển GHN...";

      renderTotals();

      try {
        body.items = await resolveBackendItems(
          selection.items
        );

        const result = await apiRequest(
          "/api/shipping/quote",
          {
            method: "POST",
            auth: true,
            body: body
          }
        );

        // Không dùng kết quả nếu khách đã đổi địa chỉ
        const latest = readItems();

        if (latest.invalid ||
          getShippingKey(latest.items) !== key ||
          isApplyingVoucher) {
          return;
        }

        const numericFields = [
          "subtotal",
          "discountAmount",
          "originalShippingFee",
          "shippingDiscountAmount",
          "shippingFee",
          "totalAmount"
        ];

        if (!result ||
          numericFields.some(field =>
            typeof result[field] !== "number" ||
            !Number.isFinite(result[field]) ||
            result[field] < 0
          ) ||
          typeof result.isFreeShipping !== "boolean" ||
          typeof result.fullAddress !== "string" || !result.fullAddress.trim()) {
          throw new Error(
            "Kết quả tính phí không hợp lệ."
          );
        }

        shippingQuote = {
          ...result,
          key: key,
          items: body.items
        };

        shippingQuoteStatus.textContent =
          "Đã tính phí vận chuyển.";

      } catch (error) {
        if (getShippingKey(readItems().items) === key) {
          shippingQuoteStatus.textContent =
            error.message ||
            "Không thể tính phí vận chuyển.";
        }

      } finally {
        quoteBusy = false;
        renderTotals();
      }
    }

    // Tự động tính lại phí khi thay đổi thông tin
    function scheduleShippingQuote() {
      clearTimeout(quoteTimer);

      if (!checkoutReady || !ghnEnabled || !isCartValid ||
        !hasShippingAddress() ||
        quoteBusy ||
        isApplyingVoucher ||
        isSubmitting) {
        return;
      }

      const key = getShippingKey(currentItems);

      if (shippingQuote?.key === key ||
        lastAttemptKey === key) {
        return;
      }

      quoteTimer = setTimeout(
        calculateShipping,
        600
      );
    }

    function calcTotals(items) {
      if (ghnEnabled) return calcGhnTotals(items);
      const shippingFee = items.length ? SHIPPING_FEE : 0;
      if (appliedCoupon && appliedCoupon.selectionKey === selectionSignature(items)) {
        return {
          subtotal: appliedCoupon.subtotal,
          shippingFee: shippingFee,
          discount: appliedCoupon.discountAmount,
          // The validation API returns merchandise total; shipping is display-only here.
          total: appliedCoupon.totalAmount + shippingFee
        };
      }

      const subtotal = items.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0);
      return { subtotal: subtotal, shippingFee: shippingFee, discount: 0, total: subtotal + shippingFee };
    }

    function calcGhnTotals(items) {
      const key = getShippingKey(items);

      // Ưu tiên kết quả chính thức từ backend
      if (shippingQuote && shippingQuote.key === key) {
        return {
          subtotal: shippingQuote.subtotal,
          shippingFee: shippingQuote.shippingFee,
          discount: shippingQuote.discountAmount,
          total: shippingQuote.totalAmount,
          isFreeShipping: shippingQuote.isFreeShipping,
          hasQuote: true
        };
      }

      // Chưa có phí vận chuyển chính thức
      const subtotal = appliedCoupon
        ? appliedCoupon.subtotal
        : items.reduce(
          (sum, item) =>
            sum + item.price * item.quantity,
          0
        );

      const discount = appliedCoupon
        ? appliedCoupon.discountAmount
        : 0;

      return {
        subtotal: subtotal,
        discount: discount,
        shippingFee: null,
        total: null,
        isFreeShipping: false,
        hasQuote: false
      };
    }

    function textElement(tag, className, content) {
      const el = document.createElement(tag);
      if (className) el.className = className;
      el.textContent = content;
      return el;
    }

    function renderOrderItem(item) {
      const wrapper = document.createElement("div");
      wrapper.className = "ow-order-item";
      const image = document.createElement("img");
      image.className = "ow-order-item-img";
      image.loading = "lazy";
      image.alt = "Ảnh " + item.name;
      image.src = item.image || (typeof PLACEHOLDER_IMAGE === "string" ? PLACEHOLDER_IMAGE : "");
      image.addEventListener("error", function () {
        const fallback = typeof PLACEHOLDER_IMAGE === "string" ? PLACEHOLDER_IMAGE : "";
        if (fallback && image.src !== fallback) image.src = fallback;
      });
      const details = textElement("div", "ow-order-item-details", "");
      const link = textElement("a", "", item.name);
      link.href = typeof getProductDetailUrl === "function" ? getProductDetailUrl(item.id) : "products.html";
      details.appendChild(link);
      if (item.artist) details.appendChild(textElement("span", "", "Nghệ sĩ: " + item.artist));
      details.appendChild(textElement("span", "", "Số lượng: " + item.quantity));
      const price = textElement("div", "ow-order-item-price", money(item.price * item.quantity));
      wrapper.append(image, details, price);
      return wrapper;
    }

    function renderTotals() {
      const data = readItems();
      currentItems = data.items;
      isCartValid = !data.invalid && currentItems.length > 0;
      if (appliedCoupon && appliedCoupon.selectionKey !== selectionSignature(currentItems)) {
        appliedCoupon = null;
        voucherRemoveButton.hidden = true;
        setVoucherMessage("Giỏ hàng đã thay đổi. Vui lòng áp dụng lại mã giảm giá.", true);
      }
      orderItemsElement.replaceChildren();
      currentItems.forEach(function (item) { orderItemsElement.appendChild(renderOrderItem(item)); });
      emptyElement.hidden = isCartValid;
      if (data.invalid) {
        emptyElement.querySelector("p").textContent = "Giỏ hàng có sản phẩm không còn khả dụng. Hãy kiểm tra lại giỏ trước khi thanh toán.";
      } else {
        emptyElement.querySelector("p").textContent = "Giỏ hàng của bạn đang trống. Hãy chọn sản phẩm để tiếp tục.";
      }
      const count = currentItems.reduce(function (sum, item) { return sum + item.quantity; }, 0);
      document.getElementById("checkout-item-count").textContent = String(count);
      const totals = calcTotals(currentItems);
      if (ghnEnabled) {
      document.getElementById(
        "checkout-subtotal"
      ).textContent = money(totals.subtotal);

      document.getElementById(
        "checkout-shipping"
      ).textContent = totals.hasQuote
          ? (totals.isFreeShipping
            ? "0đ (Freeship)"
            : money(totals.shippingFee))
          : "Chưa tính";

      document.getElementById(
        "checkout-discount"
      ).textContent = totals.discount
          ? "− " + money(totals.discount)
          : "0đ";

      document.getElementById(
        "checkout-total"
      ).textContent = totals.hasQuote
          ? money(totals.total)
          : "Chờ tính phí";

      const netAmount = Math.max(
        0,
        totals.subtotal - totals.discount
      );

      shippingProgress.value = Math.min(
        netAmount,
        FREE_SHIPPING_THRESHOLD + 1
      );

      if (totals.hasQuote && totals.isFreeShipping) {
        shippingFreeMessage.textContent =
          "Bạn đã được miễn phí vận chuyển!";

      } else if (netAmount > FREE_SHIPPING_THRESHOLD) {
        shippingFreeMessage.textContent =
          "Đơn hàng dự kiến đủ điều kiện Freeship.";

      } else {
        shippingFreeMessage.textContent =
          "Mua thêm " +
          money(
            FREE_SHIPPING_THRESHOLD + 1 - netAmount
          ) +
          " sau giảm giá để được Freeship.";
      }

      shippingQuoteButton.disabled =
        !checkoutReady || isSubmitting || !isCartValid ||
        !hasShippingAddress() ||
        quoteBusy ||
        isApplyingVoucher;

      shippingQuoteButton.textContent = quoteBusy
        ? "ĐANG TÍNH PHÍ..."
        : "TÍNH PHÍ VẬN CHUYỂN";

      if (!hasShippingAddress()) {
        shippingQuoteStatus.textContent =
          "Vui lòng nhập đầy đủ địa chỉ.";
      } else if (!totals.hasQuote &&
        !quoteBusy &&
        lastAttemptKey !==
        getShippingKey(currentItems)) {
        shippingQuoteStatus.textContent =
          "Đang chờ tính phí vận chuyển.";
      }
      scheduleShippingQuote();
      submitButton.disabled =
        !checkoutReady || !isCartValid ||
        isSubmitting ||
        isApplyingVoucher ||
        quoteBusy ||
        !totals.hasQuote ||
        !hasShippingAddress();
      } else {
      document.getElementById("checkout-subtotal").textContent = money(totals.subtotal);
      document.getElementById("checkout-shipping").textContent = money(totals.shippingFee);
      document.getElementById("checkout-discount").textContent = totals.discount ? "− " + money(totals.discount) : "0đ";
      document.getElementById("checkout-total").textContent = money(totals.total);
      submitButton.disabled = !checkoutReady || !isCartValid || isSubmitting || isApplyingVoucher;
      }
      voucherApplyButton.disabled = !isCartValid || isSubmitting || isApplyingVoucher;
      voucherApplyButton.textContent = isApplyingVoucher ? "ĐANG KIỂM TRA..." : "ÁP DỤNG";
      voucherInput.disabled = isApplyingVoucher || isSubmitting;
      voucherRemoveButton.disabled = isApplyingVoucher || isSubmitting;
      return totals;
    }

    function setVoucherMessage(text, isError) {
      voucherFeedback.textContent = text;
      voucherFeedback.classList.toggle("is-error", !!isError);
    }

    async function resolveBackendItems(selectionItems) {
      if (typeof apiRequest !== "function") {
        throw new Error("Không thể kết nối Backend để tạo đơn hàng.");
      }
      const products = await apiRequest("/api/products");
      if (!Array.isArray(products)) {
        throw new Error("Backend trả về danh sách sản phẩm không hợp lệ.");
      }

      return selectionItems.map(function (item) {
        function normalize(value) {
          return String(value || "").trim().toLocaleLowerCase();
        }
        const matches = products.filter(function (candidate) {
          return normalize(candidate.name) === normalize(item.name) &&
            normalize(candidate.artist) === normalize(item.artist) &&
            normalize(candidate.category) === normalize(item.category);
        });
        if (matches.length === 0) {
          throw new Error("Không tìm thấy sản phẩm trong Backend để tạo đơn.");
        }
        if (matches.length !== 1) {
          throw new Error("Không thể ánh xạ duy nhất sản phẩm trong giỏ hàng sang Backend.");
        }
        const variants = matches[0].variants;
        if (!Array.isArray(variants) || variants.length !== 1) {
          throw new Error("Không xác định được biến thể sản phẩm. Vui lòng chọn sản phẩm có một biến thể.");
        }
        const variant = variants[0];
        const variantId = Number(variant.id);
        if (!Number.isInteger(variantId) || variantId <= 0) {
          throw new Error("Backend trả về biến thể sản phẩm không hợp lệ.");
        }
        if (Number.isFinite(Number(variant.stock)) && Number(variant.stock) < item.quantity) {
          throw new Error("Sản phẩm \"" + item.name + "\" không đủ tồn kho.");
        }
        return { variantId: variantId, quantity: item.quantity };
      });
    }

    async function applyVoucher() {
      if (!isCartValid || isApplyingVoucher) return;
      const code = voucherInput.value.trim().toUpperCase();
      if (!code) {
        appliedCoupon = null;
        voucherRemoveButton.hidden = true;
        setVoucherMessage("Vui lòng nhập mã giảm giá.", true);
        renderTotals();
        return;
      }

      const selection = readItems();
      if (selection.invalid || !selection.items.length) {
        appliedCoupon = null;
        voucherRemoveButton.hidden = true;
        setVoucherMessage("Giỏ hàng không hợp lệ. Vui lòng kiểm tra lại sản phẩm.", true);
        renderTotals();
        return;
      }

      appliedCoupon = null;
      voucherRemoveButton.hidden = true;
      isApplyingVoucher = true;
      setVoucherMessage("Đang kiểm tra mã giảm giá...", false);
      renderTotals();

      const selectionKey = selectionSignature(selection.items);
      try {
        if (typeof apiRequest !== "function") {
          throw new Error("Không thể kết nối API kiểm tra mã giảm giá.");
        }

        const validationItems = await resolveBackendItems(selection.items);

        const result = await apiRequest("/api/coupons/validate", {
          method: "POST",
          auth: true,
          body: { couponCode: code, items: validationItems }
        });

        if (!result || result.valid !== true ||
            typeof result.couponCode !== "string" ||
            typeof result.message !== "string" ||
            !Number.isFinite(Number(result.subtotal)) ||
            !Number.isFinite(Number(result.discountAmount)) ||
            !Number.isFinite(Number(result.totalAmount)) ||
            Number(result.subtotal) < 0 ||
            Number(result.discountAmount) < 0 ||
            Number(result.totalAmount) < 0) {
          throw new Error("Backend trả về kết quả kiểm tra mã giảm giá không hợp lệ.");
        }

        const latest = readItems();
        if (latest.invalid || selectionSignature(latest.items) !== selectionKey) {
          throw new Error("Giỏ hàng đã thay đổi trong lúc kiểm tra. Vui lòng áp dụng lại mã.");
        }

        appliedCoupon = {
          code: result.couponCode,
          subtotal: Number(result.subtotal),
          discountAmount: Number(result.discountAmount),
          totalAmount: Number(result.totalAmount),
          selectionKey: selectionKey
        };
        voucherInput.value = result.couponCode;
        voucherRemoveButton.hidden = false;
        setVoucherMessage(result.message, false);
      } catch (error) {
        appliedCoupon = null;
        voucherRemoveButton.hidden = true;
        const errorMessage = error && typeof error.message === "string" ? error.message : "";
        setVoucherMessage(
          errorMessage.includes("Không kết nối được máy chủ")
            ? "Không thể kết nối Backend để kiểm tra mã. Vui lòng thử lại và kiểm tra mạng, Backend hoặc CORS."
            : errorMessage || "Không thể kiểm tra mã giảm giá lúc này. Vui lòng thử lại.",
          true
        );
      } finally {
        isApplyingVoucher = false;
        renderTotals();
      }
    }

    function prefillProfile() {
      // First restore saved form data from sessionStorage
      const savedFormData = loadFormData();
      if (savedFormData) {
        fieldNames.forEach(function (name) {
          if (savedFormData[name] && fieldMap[name]) {
            fieldMap[name].value = savedFormData[name];
          }
        });
      }

      // Then prefill from user profile (overrides saved data if user has profile info)
      if (typeof getCurrentUser !== "function") return;
      const user = getCurrentUser();
      if (!user) return;
      fieldMap.fullName.value = user.fullName || fieldMap.fullName.value;
      fieldMap.phone.value = user.phone || fieldMap.phone.value;
      fieldMap.email.value = user.email || fieldMap.email.value;
    }

    async function placeOrder() {
      if (!checkoutReady || isSubmitting || isApplyingVoucher || quoteBusy) return;
      if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
        if (typeof goToLogin === "function") goToLogin("checkout.html");
        return;
      }
      if (!isCartValid || readItems().invalid || readItems().items.length === 0) {
        showError("Giỏ hàng không hợp lệ hoặc trống. Vui lòng quay lại kiểm tra sản phẩm.");
        renderTotals();
        return;
      }
      if (!validateFields()) {
        showError("Vui lòng kiểm tra các trường có thông báo lỗi trước khi tiếp tục.");
        return;
      }
      const quote = ghnEnabled ? shippingQuote : null;
      if (ghnEnabled && (!hasShippingAddress() || !quote ||
          quote.key !== getShippingKey(readItems().items) || !Array.isArray(quote.items))) {
        showError("Vui lòng tính lại phí vận chuyển.");
        return;
      }
      clearError();
      isSubmitting = true;
      renderTotals();
      submitButton.textContent = "ĐANG KIỂM TRA...";
      try {
        const latest = readItems();
        if (latest.invalid || !latest.items.length) throw new Error("Giỏ hàng đã thay đổi hoặc có sản phẩm không hợp lệ.");
        const paymentMethod = form.elements.namedItem("paymentMethod").value;
        if (paymentMethod !== "cod" && paymentMethod !== "bank_transfer") throw new Error("Phương thức thanh toán không hợp lệ.");
        const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
        if (!user || !user.id) throw new Error("Không tìm thấy thông tin tài khoản. Vui lòng đăng nhập lại.");
        const orderRequest = {
          receiverName: valueOf("fullName"),
          receiverPhone: normalizedPhone(valueOf("phone")),
          shippingAddress: [valueOf("addressLine"), valueOf("ward"), valueOf("city")].filter(Boolean).join(", "),
          note: String(form.elements.namedItem("note").value || "").trim(),
          couponCode: appliedCoupon ? appliedCoupon.code : null
        };
        const serverItems = quote ? quote.items : await resolveBackendItems(latest.items);
        const currentSelection = readItems();
        if (currentSelection.invalid ||
            selectionSignature(currentSelection.items) !== selectionSignature(latest.items)) {
          throw new Error("Giỏ hàng đã thay đổi trong lúc xác nhận. Vui lòng thử lại.");
        }
        const requestKey = "owniverse_checkout_request_" + user.id;
        const body = Object.assign({}, orderRequest, { items: serverItems });
        if (quote) {
          if (!hasShippingAddress() || quote.key !== getShippingKey(currentSelection.items)) {
            throw new Error("Thông tin giao hàng đã thay đổi. Vui lòng tính lại phí.");
          }
          let checkoutRequestId = sessionStorage.getItem(requestKey);
          if (!checkoutRequestId) {
            checkoutRequestId = crypto.randomUUID();
            sessionStorage.setItem(requestKey, checkoutRequestId);
          }
          Object.assign(body, {
            shippingAddress: quote.fullAddress,
            paymentMethod: paymentMethod,
            checkoutRequestId: checkoutRequestId,
            expectedTotal: quote.totalAmount,
            expectedShippingFee: quote.shippingFee,
            shipping: {
              provinceId: Number(fieldMap.city.value),
              wardId: Number(fieldMap.ward.value),
              address: valueOf("addressLine"),
              couponCode: appliedCoupon ? appliedCoupon.code : null,
              items: serverItems
            }
          });
        }
        const order = await apiRequest("/api/orders", {
          method: "POST",
          auth: true,
          body: body
        });
        const orderId = Number(order && order.id);
        if (!Number.isInteger(orderId) || orderId <= 0) {
          throw new Error("Backend không trả về mã đơn hợp lệ. Vui lòng kiểm tra đơn hàng trong tài khoản.");
        }
        try {
          if (latest.source === "buy_now") {
            sessionStorage.removeItem(BUY_NOW_KEY);
          } else if (typeof getCart === "function" && typeof saveCart === "function") {
            const purchased = new Map(latest.items.map(item => [String(item.id), item.quantity]));
            saveCart(getCart().map(item => ({
              ...item,
              quantity: Math.max(0, item.quantity - (purchased.get(String(item.id)) || 0))
            })).filter(item => item.quantity > 0));
          }
          clearFormData();
          if (quote) sessionStorage.removeItem(requestKey);
        } catch (cleanupError) {
          console.warn("Đơn đã tạo nhưng chưa dọn được giỏ.", cleanupError);
        }
        const confirmation = new URL("order-confirmation.html", window.location.href);
        confirmation.searchParams.set("orderId", String(orderId));
        confirmation.searchParams.set("paymentMethod", paymentMethod);
        try {
          if (window.OwniverseConstellation &&
              typeof window.OwniverseConstellation.awardForOrder === "function") {
            const artistSlugs = [];
            (latest.items || []).forEach(function (item) {
              const slug = String(item.artist || "").trim().toLowerCase();
              if (slug && artistSlugs.indexOf(slug) < 0) artistSlugs.push(slug);
            });
            const awards = await window.OwniverseConstellation.awardForOrder(orderId, artistSlugs);
            if (Array.isArray(awards) && awards.length) {
              await window.OwniverseConstellation.play(awards);
            }
          }
        } catch (constellationError) {
          console.warn("Không cập nhật được chòm sao sau khi đặt hàng:", constellationError);
        }
        window.location.assign(confirmation.href);
      } catch (error) {
        showError((error.message || "Không thể tạo đơn hàng.") +
          " Hãy kiểm tra lịch sử đơn trước khi thử lại.");
        if (ghnEnabled && error.status === 409) {
          shippingQuote = null;
          lastAttemptKey = "";
        }
        isSubmitting = false;
        submitButton.textContent = "XÁC NHẬN ĐƠN HÀNG";
        renderTotals();
      }
    }

    // Use the backend's actual feature flag, never infer it from a GHN error.
    submitButton.disabled = true;
    try {
      const config = await apiRequest("/api/shipping/config");
      if (!config || typeof config.checkoutEnabled !== "boolean") {
        throw new Error("Cấu hình Shipping không hợp lệ.");
      }
      ghnEnabled = config.checkoutEnabled;
    } catch (error) {
      showError("Không tải được cấu hình thanh toán. Vui lòng tải lại trang.");
      return;
    }

    if (ghnEnabled) {
      // Main uses a province select and a free-text ward input.
      // Switch the ward to a GHN select only when the server enables GHN.
      const wardSelect = document.createElement("select");
      wardSelect.id = fieldMap.ward.id;
      wardSelect.name = "ward";
      wardSelect.required = true;
      wardSelect.disabled = true;
      wardSelect.add(new Option("Chọn Phường / Xã", ""));
      fieldMap.ward.replaceWith(wardSelect);
      fieldMap.ward = wardSelect;
      document.querySelectorAll("[data-ghn-only]").forEach(el => {
        el.hidden = false;
        el.style.removeProperty("display");
      });
    }

    prefillProfile();
    checkoutReady = true;
    if (ghnEnabled) {
      fieldMap.city.value = "";
      fieldMap.ward.value = "";
      fieldMap.city.addEventListener("change", loadGhnWards);
      fieldMap.ward.addEventListener("change", function () {
        shippingQuote = null;
        lastAttemptKey = "";
        renderTotals();
      });
      fieldMap.addressLine.addEventListener("input", function () {
        shippingQuote = null;
        lastAttemptKey = "";
        renderTotals();
      });
      shippingQuoteButton.addEventListener("click", calculateShipping);
      loadGhnProvinces();
    }
    renderTotals();

    fieldNames.forEach(function (name) {
      fieldMap[name].addEventListener("blur", function () { setFieldError(name, getFieldError(name)); });
      fieldMap[name].addEventListener("input", function () {
        if (fieldMap[name].getAttribute("aria-invalid") === "true") setFieldError(name, getFieldError(name));
        clearError();
        // Save form data on input
        const formData = {};
        fieldNames.forEach(function (fieldName) {
          formData[fieldName] = fieldMap[fieldName].value;
        });
        saveFormData(formData);
      });
    });

    voucherApplyButton.addEventListener("click", applyVoucher);
    voucherInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") { event.preventDefault(); applyVoucher(); }
    });
    voucherInput.addEventListener("input", function () {
      if (appliedCoupon && voucherInput.value.trim().toUpperCase() !== appliedCoupon.code) {
        appliedCoupon = null;
        voucherRemoveButton.hidden = true;
        setVoucherMessage("Mã giảm giá đã thay đổi. Vui lòng áp dụng lại.", true);
        renderTotals();
      }
    });
    voucherRemoveButton.addEventListener("click", function () {
      appliedCoupon = null;
      voucherInput.value = "";
      voucherRemoveButton.hidden = true;
      setVoucherMessage("Đã bỏ mã giảm giá.", false);
      renderTotals();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      placeOrder();
    });
    document.addEventListener("cart:change", function () { renderTotals(); });
    window.addEventListener("storage", function (event) {
      if (event.key === "owniverse_cart" || event.key === null) renderTotals();
    });
    window.addEventListener("pageshow", function (event) { if (event.persisted) renderTotals(); });
  });
})();