/* ==========================================================
   OWNIVERSE - Công cụ gợi ý dùng chung (Recommendations)
   Nguồn tín hiệu: nghệ sĩ đang theo dõi, sản phẩm đã xem gần đây,
   giỏ hàng, và sản phẩm/ngữ cảnh của trang hiện tại.
   Cần: products.js (PRODUCTS), tùy chọn: auth.js, cart-store.js,
        recently-viewed.js.
   ========================================================== */
(function () {
  "use strict";

  var CATEGORY_LABELS = {
    "ao-thun": "Áo thun", "ao-khoac": "Áo hoodie", "quan-dai": "Quần dài",
    "quan-short": "Quần short", "day-deo": "Dây đeo", "moc-khoa": "Móc khóa",
    "card": "Card", "photocard": "Photocard", "phone-case": "Phone case",
    "pin-cai": "Pin cài", "sticker": "Sticker", "tui-tote": "Túi tote",
    "tui-deo-cheo": "Túi đeo chéo", "album": "Album", "lightstick": "Lightstick"
  };

  /* ---------- tiện ích ---------- */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function norm(value) { return String(value == null ? "" : value).trim().toLowerCase(); }
  function loggedIn() { return typeof isLoggedIn === "function" && isLoggedIn(); }
  function role() {
    var user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    return norm(user && user.role);
  }
  function money(price) {
    return typeof formatPrice === "function"
      ? formatPrice(price)
      : new Intl.NumberFormat("vi-VN").format(price) + "đ";
  }
  function catalog() { return typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) ? PRODUCTS : []; }
  function productUrl(id) {
    return typeof getProductDetailUrl === "function"
      ? getProductDetailUrl(id) : "product-detail.html?id=" + encodeURIComponent(id);
  }
  function timeAgo(timestamp) {
    var minutes = Math.max(0, Math.round((Date.now() - Number(timestamp || 0)) / 60000));
    if (!timestamp || minutes < 2) return "Vừa xem";
    if (minutes < 60) return minutes + " phút trước";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + " giờ trước";
    return Math.round(hours / 24) + " ngày trước";
  }

  /* ---------- tín hiệu người dùng ---------- */
  var followedNamesPromise = null;

  // Tên nghệ sĩ (viết thường) mà tài khoản khách hàng đang theo dõi.
  function loadFollowedArtistNames() {
    if (!loggedIn() || role() !== "customer" || typeof apiRequest !== "function") {
      return Promise.resolve(new Set());
    }
    if (!followedNamesPromise) {
      followedNamesPromise = Promise.all([
        apiRequest("/api/users/me/following", { auth: true }),
        apiRequest("/api/artists")
      ]).then(function (results) {
        var ids = new Set((Array.isArray(results[0]) ? results[0] : []).map(Number));
        var names = new Set();
        (Array.isArray(results[1]) ? results[1] : []).forEach(function (artist) {
          if (ids.has(Number(artist.id))) names.add(norm(artist.name));
        });
        return names;
      }).catch(function () { return new Set(); });
    }
    return followedNamesPromise;
  }

  function recentEntries() {
    return window.OwniverseRecentlyViewed ? window.OwniverseRecentlyViewed.get() : [];
  }

  function cartIds() {
    if (typeof getCart !== "function") return new Set();
    return new Set(getCart().map(function (item) { return String(item.id); }));
  }

  function loadSignals() {
    return loadFollowedArtistNames().then(function (followedNames) {
      var viewedArtists = {};
      var viewedCategories = {};
      var viewedIds = new Set();
      recentEntries().forEach(function (entry, index) {
        var product = typeof getProductById === "function" ? getProductById(entry.id) : null;
        if (!product) return;
        viewedIds.add(String(product.id));
        var weight = Math.max(1, 4 - Math.floor(index / 2)); // xem càng gần đây càng nặng
        viewedArtists[norm(product.artist)] = (viewedArtists[norm(product.artist)] || 0) + weight;
        viewedCategories[product.category] = (viewedCategories[product.category] || 0) + weight;
      });
      return {
        followedNames: followedNames,
        viewedArtists: viewedArtists,
        viewedCategories: viewedCategories,
        viewedIds: viewedIds,
        cartIds: cartIds()
      };
    });
  }

  /* ---------- chấm điểm ---------- */
  /**
   * options:
   *  context   : sản phẩm đang xem (cùng nghệ sĩ/loại được cộng điểm)
   *  exclude   : mảng id cần loại
   *  excludeViewed : loại sản phẩm đã xem gần đây
   *  limit     : số lượng tối đa
   *  perArtist : tối đa mỗi nghệ sĩ (đa dạng hóa), mặc định 3
   *  boost     : function(product, signals) -> {score, reason} cộng điểm tùy trang
   */
  function recommend(options) {
    options = options || {};
    return loadSignals().then(function (signals) {
      var limit = options.limit || 6;
      var perArtist = options.perArtist || 3;
      var excluded = new Set((options.exclude || []).map(String));
      signals.cartIds.forEach(function (id) { excluded.add(id); });
      if (options.context) excluded.add(String(options.context.id));
      if (options.excludeViewed) signals.viewedIds.forEach(function (id) { excluded.add(id); });

      var scored = catalog().map(function (product, index) {
        var artist = norm(product.artist);
        var score = 0;
        var reasons = [];

        function add(points, text) { score += points; reasons.push({ points: points, text: text }); }

        if (signals.followedNames.has(artist)) add(6, "Vì bạn theo dõi " + product.artist);
        if (options.context) {
          if (norm(options.context.artist) === artist) add(7, "Cùng nghệ sĩ " + product.artist);
          if (options.context.category === product.category) {
            add(3, "Cùng loại · " + (CATEGORY_LABELS[product.category] || "Sản phẩm"));
          }
        }
        if (signals.viewedArtists[artist]) add(Math.min(4, signals.viewedArtists[artist]), "Hợp gu " + product.artist + " của bạn");
        if (signals.viewedCategories[product.category]) add(Math.min(2, signals.viewedCategories[product.category]), "Bạn hay xem " + (CATEGORY_LABELS[product.category] || "loại này"));
        if (typeof options.boost === "function") {
          var extra = options.boost(product, signals);
          if (extra && extra.score) add(extra.score, extra.reason);
        }
        if (product.discountPercent) add(1, "Đang giảm " + product.discountPercent + "%");

        reasons.sort(function (a, b) { return b.points - a.points; });
        return {
          product: product,
          index: index,
          score: score,
          reason: reasons.length ? reasons[0].text : "Được yêu thích"
        };
      }).filter(function (entry) { return !excluded.has(String(entry.product.id)); });

      // điểm cao trước; đồng điểm giữ thứ tự danh mục
      scored.sort(function (a, b) { return b.score - a.score || a.index - b.index; });

      // đa dạng hóa: không để một nghệ sĩ chiếm hết hàng gợi ý
      var counts = {};
      var picked = [];
      var rest = [];
      scored.forEach(function (entry) {
        var key = norm(entry.product.artist);
        if ((counts[key] || 0) < perArtist) {
          counts[key] = (counts[key] || 0) + 1;
          picked.push(entry);
        } else {
          rest.push(entry);
        }
      });
      return weave(picked.concat(rest)).slice(0, limit).map(function (entry) {
        return { product: entry.product, reason: entry.reason, score: entry.score };
      });
    });
  }

  // Xen kẽ nghệ sĩ: ưu tiên mục điểm cao, nhưng tránh cùng một nghệ sĩ liền nhau
  // khi có lựa chọn khác điểm gần bằng (chênh tối đa 2 điểm).
  function weave(entries) {
    var pool = entries.slice();
    var result = [];
    while (pool.length) {
      var best = pool[0].score;
      var lastArtist = result.length ? norm(result[result.length - 1].product.artist) : "";
      var pickIndex = 0;
      for (var i = 0; i < pool.length; i++) {
        if (pool[i].score < best - 2) break;
        if (norm(pool[i].product.artist) !== lastArtist) { pickIndex = i; break; }
      }
      result.push(pool.splice(pickIndex, 1)[0]);
    }
    return result;
  }

  /* ---------- hiển thị ---------- */
  function cardHtml(entry, options) {
    var product = entry.product;
    var name = esc(product.name);
    var url = productUrl(product.id);
    var img = product.image ? esc(encodeURI(product.image)) : "";
    var chip = options && options.chip ? options.chip(entry) : entry.reason;
    var badge = entry.badge ? '<span class="reco-card__badge">' + esc(entry.badge) + "</span>" : "";
    var original = product.originalPrice && product.originalPrice > product.price
      ? '<del class="reco-card__old">' + money(product.originalPrice) + "</del>" : "";
    var canAdd = !options || options.quickAdd !== false;
    return '<article class="reco-card" data-product-id="' + esc(product.id) + '">' +
      '<a class="reco-card__media" href="' + url + '" aria-label="Xem chi tiết ' + name + '">' +
        (img ? '<img src="' + img + '" alt="' + name + '" loading="lazy">' : "") +
        (chip ? '<span class="reco-card__chip">' + esc(chip) + "</span>" : "") +
        badge +
      "</a>" +
      '<div class="reco-card__body">' +
        '<p class="reco-card__artist">' + esc(product.artist) + "</p>" +
        '<h3 class="reco-card__title"><a href="' + url + '">' + name + "</a></h3>" +
        '<div class="reco-card__foot">' +
          '<p class="reco-card__price"><strong>' + money(product.price) + "</strong>" + original + "</p>" +
          (canAdd ? '<button type="button" class="reco-card__add" data-reco-add="' + esc(product.id) + '" aria-label="Thêm ' + name + ' vào giỏ hàng">+</button>' : "") +
        "</div>" +
      "</div></article>";
  }

  function skeletonHtml(count) {
    var html = "";
    for (var i = 0; i < count; i++) {
      html += '<div class="reco-card reco-card--skeleton" aria-hidden="true"><div class="reco-card__media"></div>' +
        '<div class="reco-card__body"><span></span><span></span><span></span></div></div>';
    }
    return html;
  }

  /** Hiển thị trạng thái đang tải trong khối gợi ý. */
  function showSkeleton(container, count) {
    if (!container) return;
    container.classList.add("reco-rail");
    container.setAttribute("aria-busy", "true");
    container.innerHTML = skeletonHtml(count || 4);
  }

  function wireRail(rail) {
    if (rail.dataset.recoWired) return;
    rail.dataset.recoWired = "1";

    rail.addEventListener("click", function (event) {
      var addBtn = event.target.closest("[data-reco-add]");
      if (!addBtn) return;
      event.preventDefault();
      if (typeof addToCart !== "function") return;
      var id = addBtn.getAttribute("data-reco-add");
      var product = typeof getProductById === "function" ? getProductById(id) : null;
      if (addToCart(id, 1)) {
        document.dispatchEvent(new CustomEvent("reco:cart-added", { detail: { id: id } }));
        if (product && typeof showToast === "function") {
          showToast("Đã thêm “" + product.name + "” vào giỏ hàng");
        }
      }
    });

    var shell = rail.closest(".reco");
    if (!shell) return;
    var prev = shell.querySelector("[data-reco-prev]");
    var next = shell.querySelector("[data-reco-next]");
    function step() { return Math.max(240, Math.round(rail.clientWidth * 0.85)); }
    function sync() {
      var max = rail.scrollWidth - rail.clientWidth - 4;
      if (prev) prev.disabled = rail.scrollLeft <= 4;
      if (next) next.disabled = rail.scrollLeft >= max;
      var overflow = max > 0;
      if (prev) prev.hidden = !overflow;
      if (next) next.hidden = !overflow;
    }
    if (prev) prev.addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: "smooth" }); });
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    rail._recoSync = sync;
  }

  /**
   * Vẽ danh sách sản phẩm gợi ý vào container (phần tử .reco-rail).
   * Trả về số thẻ đã vẽ. Nếu rỗng sẽ ẩn cả khối .reco bao quanh.
   */
  function renderRail(container, entries, options) {
    if (!container) return 0;
    container.classList.add("reco-rail");
    container.removeAttribute("aria-busy");
    var shell = container.closest(".reco");
    var keep = !!(options && options.keepWhenEmpty);
    if (!entries || entries.length === 0) {
      container.innerHTML = "";
      // keepWhenEmpty: giữ khối hiển thị để trang tự hiện thông báo rỗng
      if (shell) shell.hidden = !keep;
      return 0;
    }
    if (shell) shell.hidden = false;
    container.innerHTML = entries.map(function (entry) { return cardHtml(entry, options); }).join("");
    wireRail(container);
    if (container._recoSync) requestAnimationFrame(container._recoSync);
    return entries.length;
  }

  window.OwniverseReco = {
    CATEGORY_LABELS: CATEGORY_LABELS,
    recommend: recommend,
    renderRail: renderRail,
    showSkeleton: showSkeleton,
    cardHtml: cardHtml,
    timeAgo: timeAgo,
    loadSignals: loadSignals
  };
})();
