/* ==========================================================
   OWNIVERSE - Sản phẩm đã xem gần đây (Recently Viewed)
   Lưu trong localStorage (key: owniverse_recently_viewed), tối đa 8 sản phẩm,
   dedupe theo id, sản phẩm vừa xem được đưa lên đầu danh sách.
   Chỉ lưu id + thời điểm xem; khi hiển thị sẽ tra lại PRODUCTS nên giá,
   ảnh, tên luôn là dữ liệu mới nhất (kể cả giá khuyến mãi).
   ========================================================== */
(function () {
  const KEY = "owniverse_recently_viewed";
  const MAX_ITEMS = 8;

  function getRecentlyViewed() {
    try {
      const raw = localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) return [];
      return data.filter(function (item) {
        return item && item.id !== undefined && item.id !== null;
      });
    } catch (error) {
      return [];
    }
  }

  function saveRecentlyViewed(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (error) {
      console.warn("Không thể lưu lịch sử xem:", error);
    }
  }

  function addRecentlyViewed(product) {
    if (!product || product.id === undefined || product.id === null) return;
    const list = getRecentlyViewed().filter(function (item) {
      return String(item.id) !== String(product.id);
    });
    list.unshift({ id: product.id, viewedAt: Date.now() });
    if (list.length > MAX_ITEMS) list.length = MAX_ITEMS;
    saveRecentlyViewed(list);
  }

  function clearRecentlyViewed() {
    try { localStorage.removeItem(KEY); } catch (error) { /* bỏ qua */ }
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Tra sản phẩm hiện hành theo id; bỏ qua id không còn trong danh mục (và id cần loại trừ).
  function resolveEntries(excludeId) {
    if (typeof getProductById !== "function") return [];
    return getRecentlyViewed()
      .map(function (item) { return { item: item, product: getProductById(item.id) }; })
      .filter(function (entry) {
        return entry.product && (excludeId == null || String(entry.product.id) !== String(excludeId));
      });
  }

  // Thẻ dự phòng khi chưa nạp recommendations.js
  function fallbackCardHtml(product) {
    const url = typeof getProductDetailUrl === "function"
      ? getProductDetailUrl(product.id)
      : "product-detail.html?id=" + encodeURIComponent(product.id);
    const name = esc(product.name);
    const img = product.image ? esc(encodeURI(product.image)) : "";
    const price = typeof formatPrice === "function" ? formatPrice(product.price || 0) : "";
    return '<article class="recently-viewed__card">' +
      '<a href="' + url + '" class="recently-viewed__thumb">' +
      (img ? '<img src="' + img + '" alt="' + name + '" loading="lazy">' : '<div class="recently-viewed__placeholder">?</div>') +
      '</a>' +
      '<div class="recently-viewed__body">' +
      '<a href="' + url + '" class="recently-viewed__title">' + name + '</a>' +
      '<p class="recently-viewed__artist">' + esc(product.artist) + '</p>' +
      '<p class="recently-viewed__price">' + price + '</p>' +
      '</div></article>';
  }

  /**
   * Hiển thị sản phẩm đã xem.
   * options: { grid, empty, clearButton, excludeId, keepWhenEmpty }
   * Có OwniverseReco -> dùng thẻ/dải cuộn dùng chung; không -> thẻ dự phòng.
   */
  function renderRecentlyViewed(options) {
    const grid = options && options.grid;
    if (!grid) return;
    const empty = options.empty;
    const clearButton = options.clearButton;

    function paint() {
      const entries = resolveEntries(options.excludeId);
      const hasItems = entries.length > 0;

      if (window.OwniverseReco) {
        window.OwniverseReco.renderRail(grid, entries.map(function (entry) {
          return { product: entry.product, reason: window.OwniverseReco.timeAgo(entry.item.viewedAt) };
        }), { keepWhenEmpty: options.keepWhenEmpty });
      } else {
        grid.style.display = hasItems ? "" : "none";
        grid.innerHTML = hasItems ? entries.map(function (entry) { return fallbackCardHtml(entry.product); }).join("") : "";
      }
      if (empty) empty.hidden = hasItems;
      if (clearButton) clearButton.style.display = hasItems ? "" : "none";
    }

    paint();
    // Giá khuyến mãi được nạp bất đồng bộ -> vẽ lại sau khi có
    if (typeof productPromotionsReady !== "undefined" && productPromotionsReady && productPromotionsReady.then) {
      productPromotionsReady.then(paint).catch(function () {});
    }

    if (clearButton && !clearButton.dataset.rvBound) {
      clearButton.dataset.rvBound = "1";
      clearButton.addEventListener("click", function () {
        clearRecentlyViewed();
        paint();
        if (typeof showToast === "function") showToast("Đã xóa lịch sử xem sản phẩm");
      });
    }
  }

  window.OwniverseRecentlyViewed = {
    add: addRecentlyViewed,
    get: getRecentlyViewed,
    clear: clearRecentlyViewed,
    render: renderRecentlyViewed
  };
})();
