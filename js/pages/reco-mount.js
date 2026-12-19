/* ==========================================================
   OWNIVERSE - Gắn các khối gợi ý vào từng trang
   Mỗi khối được khai báo bằng thuộc tính data-reco trên dải cuộn:
     for-you          Trang chủ / danh sách sản phẩm: gợi ý theo gu
     viewed           Sản phẩm đã xem gần đây (trang chủ, chi tiết SP)
     related          Trang chi tiết sản phẩm: cùng nghệ sĩ / cùng loại
     cart             Giỏ hàng: mua thêm để miễn phí vận chuyển
     after-order      Sau khi đặt hàng: tiếp tục khám phá
     suggested-artists  Trang chủ: nghệ sĩ nên theo dõi
   Riêng "similar-artists" (trang chi tiết nghệ sĩ) được gọi bằng
   OwniverseRecoMount.similarArtists(artistId) sau khi hồ sơ nghệ sĩ tải xong.
   ========================================================== */
(function () {
  "use strict";

  var FALLBACK_FREE_SHIPPING = 1000000;

  function $(selector) { return document.querySelector(selector); }
  function rail(name) { return document.querySelector('[data-reco="' + name + '"]'); }
  function shellOf(el) { return el ? el.closest(".reco") : null; }
  function setText(shell, selector, text) {
    var el = shell && shell.querySelector(selector);
    if (el && text != null) el.textContent = text;
  }
  function money(value) {
    return typeof formatPrice === "function" ? formatPrice(value) : value + "đ";
  }
  function whenPromotionsReady(fn) {
    if (typeof productPromotionsReady !== "undefined" && productPromotionsReady && productPromotionsReady.then) {
      productPromotionsReady.then(fn).catch(function () {});
    }
  }
  function currentProductFromUrl() {
    if (typeof getProductById !== "function") return null;
    var id = new URLSearchParams(window.location.search).get("id");
    return id === null ? null : getProductById(id.trim());
  }

  /* ----- Dành riêng cho bạn ----- */
  function mountForYou() {
    var el = rail("for-you");
    if (!el || !window.OwniverseReco) return;
    var shell = shellOf(el);
    if (shell) shell.hidden = false;
    OwniverseReco.showSkeleton(el, 4);

    function paint() {
      Promise.all([
        OwniverseReco.loadSignals(),
        OwniverseReco.recommend({ limit: 8, excludeViewed: true })
      ]).then(function (results) {
        var signals = results[0];
        var personalized = signals.followedNames.size > 0 || signals.viewedIds.size > 0;
        var logged = typeof isLoggedIn === "function" && isLoggedIn();
        if (personalized) {
          setText(shell, ".reco__title", "Dành riêng cho bạn");
          setText(shell, ".reco__sub", signals.followedNames.size > 0
            ? "Chọn lọc từ nghệ sĩ bạn theo dõi và những sản phẩm bạn đã xem."
            : "Gợi ý theo những sản phẩm bạn đã xem. Theo dõi nghệ sĩ để chính xác hơn.");
        } else {
          setText(shell, ".reco__title", "Có thể bạn sẽ thích");
          setText(shell, ".reco__sub", logged
            ? "Theo dõi nghệ sĩ và xem thêm sản phẩm để chúng mình hiểu gu của bạn hơn."
            : "Đăng nhập và theo dõi nghệ sĩ để nhận gợi ý dành riêng cho bạn.");
        }
        OwniverseReco.renderRail(el, results[1]);
      });
    }
    paint();
    whenPromotionsReady(paint);
  }

  /* ----- Đã xem gần đây ----- */
  function mountViewed() {
    var el = rail("viewed");
    if (!el || !window.OwniverseRecentlyViewed) return;
    var shell = shellOf(el);
    var current = currentProductFromUrl();
    var onHome = !!(shell && shell.querySelector("[data-reco-empty]"));
    OwniverseRecentlyViewed.render({
      grid: el,
      empty: shell && shell.querySelector("[data-reco-empty]"),
      clearButton: shell && shell.querySelector("[data-reco-clear]"),
      excludeId: current ? current.id : null,
      keepWhenEmpty: onHome            // trang chủ luôn hiện, kèm thông báo rỗng
    });
  }

  /* ----- Trang chi tiết sản phẩm ----- */
  function mountRelated() {
    var el = rail("related");
    if (!el || !window.OwniverseReco) return;
    var current = currentProductFromUrl();
    if (!current) return;
    var shell = shellOf(el);
    if (shell) shell.hidden = false;
    OwniverseReco.showSkeleton(el, 4);

    function paint() {
      OwniverseReco.recommend({ context: current, limit: 8, perArtist: 5 }).then(function (entries) {
        OwniverseReco.renderRail(el, entries);
      });
    }
    paint();
    whenPromotionsReady(paint);
  }

  /* ----- Giỏ hàng: gợi ý để đủ miễn phí vận chuyển ----- */
  function mountCart() {
    var el = rail("cart");
    if (!el || !window.OwniverseReco) return;
    var shell = shellOf(el);
    var timer = null;

    function paint() {
      var threshold = Number(window.OwniverseFreeShippingThreshold) || FALLBACK_FREE_SHIPPING;
      var cart = typeof getCart === "function" ? getCart() : [];
      var subtotal = typeof getCartTotal === "function" ? Number(getCartTotal()) || 0 : 0;
      var remaining = Math.max(0, threshold + 1 - subtotal);
      var empty = cart.length === 0;

      // Sản phẩm đắt nhất trong giỏ làm "ngữ cảnh" (cùng nghệ sĩ/loại được cộng điểm)
      var context = null;
      cart.forEach(function (item) {
        var product = getProductById(item.id);
        if (product && (!context || product.price > context.price)) context = product;
      });

      if (empty) {
        setText(shell, ".reco__eyebrow", "Gợi ý cho bạn");
        setText(shell, ".reco__title", "Bắt đầu với những món này");
        setText(shell, ".reco__sub", "Merchandise được yêu thích từ các nghệ sĩ bạn quan tâm.");
      } else if (remaining > 0) {
        setText(shell, ".reco__eyebrow", "Gần miễn phí vận chuyển");
        setText(shell, ".reco__title", "Thêm một món để được freeship");
        setText(shell, ".reco__sub", "Bạn còn thiếu " + money(remaining) + ". Những món dưới đây giúp bạn đạt mốc miễn phí vận chuyển.");
      } else {
        setText(shell, ".reco__eyebrow", "Mua kèm");
        setText(shell, ".reco__title", "Hoàn thiện bộ sưu tập của bạn");
        setText(shell, ".reco__sub", "Giỏ hàng đã đủ điều kiện miễn phí vận chuyển. Thêm vài món hợp gu nhé.");
      }

      OwniverseReco.recommend({
        context: context,
        limit: 8,
        perArtist: 4,
        boost: function (product) {
          if (empty || remaining <= 0) return null;
          if (product.price >= remaining) return { score: 8, reason: "Thêm món này là freeship" };
          if (product.price >= remaining / 2) return { score: 1, reason: "Gần đủ freeship" };
          return null;
        }
      }).then(function (entries) {
        OwniverseReco.renderRail(el, entries);
      });
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(paint, 120);   // gom nhiều lần đổi giỏ liên tiếp
    }

    if (shell) shell.hidden = false;
    OwniverseReco.showSkeleton(el, 4);
    paint();
    document.addEventListener("cart:change", schedule);
    window.addEventListener("storage", function (event) {
      if (event.key === "owniverse_cart" || event.key === null) schedule();
    });
    whenPromotionsReady(paint);
  }

  /* ----- Sau khi đặt hàng ----- */
  function mountAfterOrder() {
    var el = rail("after-order");
    if (!el || !window.OwniverseReco) return;
    var shell = shellOf(el);
    if (shell) shell.hidden = false;
    OwniverseReco.showSkeleton(el, 4);
    OwniverseReco.recommend({ limit: 8 }).then(function (entries) {
      OwniverseReco.renderRail(el, entries);
    });
  }

  /* ----- Nghệ sĩ nên theo dõi (trang chủ) ----- */
  function mountSuggestedArtists() {
    var grid = rail("suggested-artists");
    if (!grid || !window.OwniverseSuggestedArtists) return;
    var empty = document.querySelector("[data-reco-empty-artists]");
    OwniverseSuggestedArtists.render(grid, { limit: 4 }).then(function (count) {
      if (empty) empty.hidden = count !== 0;
    });
  }

  /* ----- Nghệ sĩ tương tự (trang chi tiết nghệ sĩ) ----- */
  function similarArtists(artistId) {
    var grid = rail("similar-artists");
    if (!grid || !window.OwniverseSuggestedArtists || artistId == null) return;
    var shell = shellOf(grid);
    if (shell) shell.hidden = false;
    OwniverseSuggestedArtists.render(grid, { like: artistId, limit: 4, hideWhenEmpty: true });
  }

  function init() {
    mountForYou();
    mountViewed();
    mountRelated();
    mountCart();
    mountAfterOrder();
    mountSuggestedArtists();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.OwniverseRecoMount = { similarArtists: similarArtists };
})();
