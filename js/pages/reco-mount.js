/* ==========================================================
   OWNIVERSE - Gắn gợi ý vào từng trang
   Mỗi trang dùng KHUNG, TIÊU ĐỀ, THẺ và LƯỚI riêng của trang đó
   (lớp CSS có sẵn); file này chỉ chọn dữ liệu (recommendations.js)
   và sinh HTML đúng kiểu thẻ của trang. Khối được khai báo bằng
   thuộc tính data-reco trên phần tử chứa danh sách:

     home-for-you / home-artists      Trang chủ (lưới .home-featured-grid)
     pd-related / pd-viewed / pd-artists  Chi tiết sản phẩm
     cart                              Giỏ hàng (dòng .cart__item)
     order-products / order-artists    Xác nhận đơn hàng
     list-products                     Danh sách sản phẩm
     list-artists                      Danh sách nghệ sĩ
   Riêng trang chi tiết nghệ sĩ gọi OwniverseRecoMount.similarArtists(artist),
   trang xác nhận đơn gọi OwniverseRecoMount.afterOrder(order).
   ========================================================== */
(function () {
  "use strict";

  var FALLBACK_FREE_SHIPPING = 1000000;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function money(value) { return typeof formatPrice === "function" ? formatPrice(value) : value + "đ"; }
  function slot(name) { return document.querySelector('[data-reco="' + name + '"]'); }
  function sectionOf(el) { return el ? el.closest("[data-reco-section]") : null; }
  function show(section, visible) { if (section) section.hidden = !visible; }
  function setText(section, selector, text) {
    var el = section && section.querySelector(selector);
    if (el && text != null) el.textContent = text;
  }
  function detailUrl(product) { return getProductDetailUrl(product.id); }
  function imageSrc(product) { return esc(encodeURI(product.image || "")); }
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
  function ready() { return !!(window.OwniverseReco && typeof getProductById === "function"); }

  /* ---------- Kiểu thẻ theo từng trang ---------- */

  // Trang chủ: giống thẻ "Sản phẩm nổi bật" (home-products.js)
  function homeCard(entry) {
    var product = entry.product, name = esc(product.name), url = detailUrl(product);
    return '<article class="product-card" data-product-id="' + esc(product.id) + '">' +
      '<a href="' + url + '" aria-label="Xem chi tiết ' + name + '">' +
        '<img class="product-card__image" src="' + imageSrc(product) + '" alt="' + name + '" loading="lazy"></a>' +
      '<div class="product-card__body">' +
        '<h3 class="product-card__title">' + name + "</h3>" +
        '<p class="product-card__artist">Nghệ sĩ: ' + esc(product.artist) + "</p>" +
        '<p class="product-card__reason">' + esc(entry.reason) + "</p>" +
        '<p class="product-card__price">' + money(product.price) + "</p>" +
        '<a href="' + url + '" class="btn btn--secondary product-card__button">Xem chi tiết</a>' +
      "</div></article>";
  }

  // Chi tiết sản phẩm: giống thẻ "Sản phẩm liên quan" gốc
  function detailCard(entry) {
    var product = entry.product, name = esc(product.name);
    return '<article class="product-detail__related-card">' +
      '<div class="product-detail__related-thumb"><img src="' + imageSrc(product) + '" alt="' + name + '" loading="lazy"></div>' +
      '<h3 class="product-detail__related-name">' + name + "</h3>" +
      '<p class="product-detail__related-reason">' + esc(entry.reason) + "</p>" +
      '<p class="product-detail__related-price">' + money(product.price) + "</p>" +
      '<a href="' + detailUrl(product) + '" class="btn btn-secondary">Xem chi tiết</a>' +
    "</article>";
  }

  // Giỏ hàng: giống dòng sản phẩm .cart__item
  function cartRow(entry) {
    var product = entry.product, name = esc(product.name), url = detailUrl(product);
    var hasPromotion = Number(product.discountPercent) > 0 && Number(product.originalPrice) > Number(product.price);
    var price = hasPromotion
      ? '<del class="cart__item-price-original">' + money(product.originalPrice) + '</del><span class="cart__item-price-sale">' + money(product.price) + "</span>"
      : money(product.price);
    return '<li class="cart__item cart__suggest-item" data-product-id="' + esc(product.id) + '">' +
      '<a class="cart__item-media" href="' + url + '"><img class="cart__item-image" src="' + imageSrc(product) + '" alt="' + name + '" loading="lazy"></a>' +
      '<div class="cart__item-info">' +
        '<h3 class="cart__item-title"><a href="' + url + '">' + name + "</a></h3>" +
        '<p class="cart__item-artist">Nghệ sĩ: ' + esc(product.artist) + "</p>" +
        '<p class="cart__suggest-reason">' + esc(entry.reason) + "</p>" +
        '<p class="cart__item-price">' + price + "</p>" +
      "</div>" +
      '<button type="button" class="cart__btn cart__btn--outline cart__suggest-add" data-reco-add="' + esc(product.id) + '" aria-label="Thêm ' + name + ' vào giỏ hàng">Thêm vào giỏ</button>' +
    "</li>";
  }

  // Xác nhận đơn hàng: thẻ gọn trong khung .ow-confirm-card
  function orderCard(entry) {
    var product = entry.product, name = esc(product.name);
    return '<a class="ow-reco-card" href="' + detailUrl(product) + '" aria-label="Xem chi tiết ' + name + '">' +
      '<img src="' + imageSrc(product) + '" alt="' + name + '" loading="lazy">' +
      '<span class="ow-reco-card__body"><strong>' + name + "</strong>" +
      "<em>" + esc(entry.reason) + "</em><span>" + money(product.price) + "</span></span></a>";
  }

  // Danh sách sản phẩm: giống thẻ tĩnh trong .products-grid
  function listCard(entry) {
    var product = entry.product, name = esc(product.name);
    return '<li class="products-grid__item"><article class="product-card" data-product-id="' + esc(product.id) + '">' +
      '<div class="product-card__media"><img class="product-card__image" src="' + imageSrc(product) + '" alt="' + name + '" loading="lazy"></div>' +
      '<div class="product-card__body">' +
        '<h3 class="product-card__title">' + name + "</h3>" +
        '<p class="product-card__artist">Nghệ sĩ: ' + esc(product.artist) + "</p>" +
        '<p class="product-card__reason">' + esc(entry.reason) + "</p>" +
        '<p class="product-card__price">' + money(product.price) + "</p>" +
        '<a class="product-card__btn" href="' + detailUrl(product) + '">Xem chi tiết</a>' +
      "</div></article></li>";
  }

  /* Vẽ danh sách sản phẩm gợi ý vào container; ẩn khung nếu rỗng */
  function paintProducts(el, entries, cardFn) {
    var section = sectionOf(el);
    el.innerHTML = entries.map(cardFn).join("");
    show(section, entries.length > 0);
    return entries.length;
  }

  /* Gọi lại khi giá khuyến mãi tải xong để giá luôn mới nhất */
  function live(paint) {
    paint();
    whenPromotionsReady(paint);
  }

  /* ---------- Trang chủ ---------- */
  function mountHome() {
    var el = slot("home-for-you");
    if (el && ready()) {
      var section = sectionOf(el);
      live(function () {
        Promise.all([OwniverseReco.loadSignals(), OwniverseReco.recommendProducts({ limit: 6, excludeViewed: true })])
          .then(function (res) {
            var signals = res[0];
            var personalized = signals.followedNames.size > 0 || signals.viewed.length > 0 || signals.purchased.length > 0;
            setText(section, "h2", personalized ? "Dành riêng cho bạn" : "Có thể bạn sẽ thích");
            paintProducts(el, res[1], homeCard);
          });
      });
    }

    var viewed = document.getElementById("recently-viewed-grid");
    if (viewed && window.OwniverseRecentlyViewed) {
      OwniverseRecentlyViewed.render({
        grid: viewed,
        empty: document.getElementById("recently-viewed-empty"),
        clearButton: document.querySelector(".recently-viewed__clear")
      });
    }

    var artists = document.getElementById("suggested-artist-grid");
    if (artists && window.OwniverseSuggestedArtists) {
      var empty = document.getElementById("suggested-artists-empty");
      OwniverseSuggestedArtists.render(artists, { limit: 4, keepWhenEmpty: true }).then(function (count) {
        if (empty) empty.hidden = count !== 0;
      });
    }
  }

  /* ---------- Chi tiết sản phẩm ---------- */
  function mountProductDetail() {
    var related = slot("pd-related");
    var current = currentProductFromUrl();
    if (!related || !current || !ready()) return;

    live(function () {
      OwniverseReco.recommendProducts({ context: current, limit: 4, perArtist: 4 }).then(function (entries) {
        paintProducts(related, entries, detailCard);
      });
    });

    var viewedEl = slot("pd-viewed");
    if (viewedEl) {
      live(function () {
        var entries = OwniverseRecentlyViewed.get().map(function (item) {
          var product = getProductById(item.id);
          return product && String(product.id) !== String(current.id)
            ? { product: product, reason: OwniverseReco.timeAgo(item.viewedAt) } : null;
        }).filter(Boolean).slice(0, 4);
        paintProducts(viewedEl, entries, detailCard);
      });
    }

    var artistsEl = slot("pd-artists");
    if (artistsEl && window.OwniverseSuggestedArtists) {
      OwniverseSuggestedArtists.render(artistsEl, {
        limit: 4,
        section: sectionOf(artistsEl),
        extraProducts: [{ product: current, source: "context" }]
      });
    }
  }

  /* ---------- Giỏ hàng ---------- */
  function mountCart() {
    var el = slot("cart");
    if (!el || !ready()) return;
    var section = sectionOf(el);
    var timer = null;

    function paint() {
      var threshold = Number(window.OwniverseFreeShippingThreshold) || FALLBACK_FREE_SHIPPING;
      var cart = typeof getCart === "function" ? getCart() : [];
      var subtotal = typeof getCartTotal === "function" ? Number(getCartTotal()) || 0 : 0;
      var remaining = Math.max(0, threshold + 1 - subtotal);
      var empty = cart.length === 0;

      var context = null;   // món đắt nhất trong giỏ làm ngữ cảnh
      cart.forEach(function (item) {
        var product = getProductById(item.id);
        if (product && (!context || product.price > context.price)) context = product;
      });

      if (empty) {
        setText(section, ".cart__suggest-title", "Bắt đầu với những món này");
        setText(section, ".cart__suggest-note", "Merchandise được yêu thích từ các nghệ sĩ bạn quan tâm.");
      } else if (remaining > 0) {
        setText(section, ".cart__suggest-title", "Thêm một món để được freeship");
        setText(section, ".cart__suggest-note", "Bạn còn thiếu " + money(remaining) + " để được miễn phí vận chuyển.");
      } else {
        setText(section, ".cart__suggest-title", "Hoàn thiện bộ sưu tập của bạn");
        setText(section, ".cart__suggest-note", "Giỏ hàng đã đủ điều kiện miễn phí vận chuyển. Thêm vài món hợp gu nhé.");
      }

      OwniverseReco.recommendProducts({
        context: context, limit: 4, perArtist: 4,
        boost: function (product) {
          if (empty || remaining <= 0) return null;
          if (product.price >= remaining) return { score: 8, reason: "Thêm món này là freeship" };
          if (product.price >= remaining / 2) return { score: 1, reason: "Gần đủ freeship" };
          return null;
        }
      }).then(function (entries) { paintProducts(el, entries, cartRow); });
    }

    function schedule() { clearTimeout(timer); timer = setTimeout(paint, 120); }

    el.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-reco-add]");
      if (!btn || typeof addToCart !== "function") return;
      var id = btn.getAttribute("data-reco-add");
      var product = getProductById(id);
      if (addToCart(id, 1)) {
        document.dispatchEvent(new CustomEvent("reco:cart-added", { detail: { id: id } }));
        if (product && typeof showToast === "function") showToast("Đã thêm “" + product.name + "” vào giỏ hàng");
      }
    });

    live(paint);
    document.addEventListener("cart:change", schedule);
    window.addEventListener("storage", function (event) {
      if (event.key === "owniverse_cart" || event.key === null) schedule();
    });
  }

  /* ---------- Sau khi đặt hàng ---------- */
  var afterOrderDone = null;
  function afterOrder(order) {
    var productsEl = slot("order-products");
    var artistsEl = slot("order-artists");
    if (!ready() || (!productsEl && !artistsEl)) return;
    var items = order && Array.isArray(order.items) ? order.items : [];
    var key = String(order && order.id);
    if (afterOrderDone === key) return;
    afterOrderDone = key;

    var ordered = items.map(function (item) { return OwniverseReco.productByName(item.productName); }).filter(Boolean);

    if (artistsEl && window.OwniverseSuggestedArtists) {
      OwniverseSuggestedArtists.render(artistsEl, {
        limit: 3,
        section: sectionOf(artistsEl),
        extraProducts: ordered.map(function (product) { return { product: product, source: "order" }; })
      });
    }
    if (productsEl) {
      OwniverseReco.recommendProducts({ limit: 4, perArtist: 2, exclude: ordered.map(function (p) { return p.id; }) })
        .then(function (entries) { paintProducts(productsEl, entries, orderCard); });
    }
  }

  /* ---------- Danh sách sản phẩm / nghệ sĩ ---------- */
  function mountLists() {
    var products = slot("list-products");
    if (products && ready()) {
      live(function () {
        OwniverseReco.recommendProducts({ limit: 4, excludeViewed: false }).then(function (entries) {
          paintProducts(products, entries, listCard);
        });
      });
    }
    var artists = slot("list-artists");
    if (artists && window.OwniverseSuggestedArtists) {
      OwniverseSuggestedArtists.render(artists, { limit: 4, section: sectionOf(artists) });
    }
  }

  /* ---------- Chi tiết nghệ sĩ ---------- */
  function similarArtists(artist) {
    var el = slot("ad-artists");
    if (!el || !artist || !window.OwniverseSuggestedArtists) return;
    OwniverseSuggestedArtists.render(el, { limit: 4, section: sectionOf(el), excludeIds: [artist.id] });
  }

  function init() {
    mountHome();
    mountProductDetail();
    mountCart();
    mountLists();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.OwniverseRecoMount = { similarArtists: similarArtists, afterOrder: afterOrder };
})();
