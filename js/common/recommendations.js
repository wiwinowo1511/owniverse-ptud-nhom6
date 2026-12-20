/* ==========================================================
   OWNIVERSE - Lõi gợi ý dùng chung (sản phẩm + nghệ sĩ)
   Chỉ tính toán dữ liệu, KHÔNG vẽ giao diện: mỗi trang tự hiển thị
   bằng khung, thẻ và lưới riêng của trang đó (xem reco-mount.js).

   Tín hiệu: nghệ sĩ đang theo dõi, sản phẩm đã mua (lịch sử đơn),
   sản phẩm trong giỏ, sản phẩm đã xem gần đây, sản phẩm đang xem.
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

  var PURCHASED_CACHE_KEY = "owniverse_reco_purchased";
  var PURCHASED_CACHE_MS = 10 * 60 * 1000;

  /* ---------- tiện ích ---------- */
  function norm(value) { return String(value == null ? "" : value).trim().toLowerCase(); }
  function loggedIn() { return typeof isLoggedIn === "function" && isLoggedIn(); }
  function isCustomer() {
    var user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    return loggedIn() && norm(user && user.role) === "customer";
  }
  function catalog() { return typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) ? PRODUCTS : []; }
  function productByName(name) {
    var key = norm(name);
    if (!key) return null;
    var list = catalog();
    for (var i = 0; i < list.length; i++) if (norm(list[i].name) === key) return list[i];
    return null;
  }
  function timeAgo(timestamp) {
    var minutes = Math.max(0, Math.round((Date.now() - Number(timestamp || 0)) / 60000));
    if (!timestamp || minutes < 2) return "Vừa xem";
    if (minutes < 60) return minutes + " phút trước";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + " giờ trước";
    return Math.round(hours / 24) + " ngày trước";
  }
  function genreTokens(genre) {
    return String(genre || "").split("/").map(norm).filter(Boolean);
  }

  /* ---------- nạp dữ liệu (có nhớ tạm trong phiên trang) ---------- */
  var artistsPromise = null;
  function loadArtists() {
    if (typeof apiRequest !== "function") return Promise.resolve([]);
    if (!artistsPromise) {
      artistsPromise = apiRequest("/api/artists")
        .then(function (list) { return Array.isArray(list) ? list : []; })
        .catch(function () { return []; });
    }
    return artistsPromise;
  }

  var followedPromise = null;
  function loadFollowedIds() {
    if (!isCustomer() || typeof apiRequest !== "function") return Promise.resolve(new Set());
    if (!followedPromise) {
      followedPromise = apiRequest("/api/users/me/following", { auth: true })
        .then(function (ids) { return new Set((Array.isArray(ids) ? ids : []).map(Number)); })
        .catch(function () { return new Set(); });
    }
    return followedPromise;
  }

  // Tên sản phẩm trong các đơn chưa hủy của khách (nhớ 10 phút trong sessionStorage).
  var purchasedPromise = null;
  function loadPurchasedNames() {
    if (!isCustomer() || typeof apiRequest !== "function") return Promise.resolve([]);
    if (!purchasedPromise) {
      try {
        var cached = JSON.parse(sessionStorage.getItem(PURCHASED_CACHE_KEY) || "null");
        if (cached && Date.now() - cached.at < PURCHASED_CACHE_MS && Array.isArray(cached.names)) {
          purchasedPromise = Promise.resolve(cached.names);
        }
      } catch (error) { /* bỏ qua cache hỏng */ }
    }
    if (!purchasedPromise) {
      purchasedPromise = apiRequest("/api/orders", { auth: true }).then(function (orders) {
        var names = [];
        (Array.isArray(orders) ? orders : []).forEach(function (order) {
          var status = norm(order && order.status);
          if (status === "cancelled" || status === "canceled") return;
          ((order && order.items) || []).forEach(function (item) {
            if (item && item.productName) names.push(String(item.productName));
          });
        });
        try { sessionStorage.setItem(PURCHASED_CACHE_KEY, JSON.stringify({ at: Date.now(), names: names })); } catch (error) { /* bỏ qua */ }
        return names;
      }).catch(function () { return []; });
    }
    return purchasedPromise;
  }

  function recentEntries() {
    return window.OwniverseRecentlyViewed ? window.OwniverseRecentlyViewed.get() : [];
  }
  function cartProducts() {
    if (typeof getCart !== "function" || typeof getProductById !== "function") return [];
    return getCart().map(function (item) { return getProductById(item.id); }).filter(Boolean);
  }

  /* ---------- tín hiệu tổng hợp ---------- */
  function loadSignals() {
    return Promise.all([loadFollowedIds(), loadPurchasedNames(), loadArtists()]).then(function (results) {
      var followedIds = results[0];
      var purchasedProducts = results[1].map(productByName).filter(Boolean);
      var artists = results[2];

      var followedNames = new Set();
      artists.forEach(function (artist) {
        if (followedIds.has(Number(artist.id))) followedNames.add(norm(artist.name));
      });

      var viewed = [];
      var viewedIds = new Set();
      recentEntries().forEach(function (entry) {
        var product = typeof getProductById === "function" ? getProductById(entry.id) : null;
        if (!product) return;
        viewed.push(product);
        viewedIds.add(String(product.id));
      });

      return {
        artists: artists,
        followedIds: followedIds,
        followedNames: followedNames,
        purchased: purchasedProducts,
        purchasedIds: new Set(purchasedProducts.map(function (p) { return String(p.id); })),
        viewed: viewed,
        viewedIds: viewedIds,
        cart: cartProducts(),
        cartIds: new Set(cartProducts().map(function (p) { return String(p.id); }))
      };
    });
  }

  /* ---------- gợi ý sản phẩm ---------- */
  /**
   * options:
   *  context       : sản phẩm đang xem (cùng nghệ sĩ/loại được cộng điểm)
   *  exclude       : mảng id cần loại
   *  excludeViewed : loại sản phẩm đã xem gần đây
   *  limit         : số lượng tối đa (mặc định 6)
   *  perArtist     : tối đa mỗi nghệ sĩ (đa dạng hóa), mặc định 3
   *  boost         : function(product, signals) -> {score, reason}
   * Trả về [{product, reason, score}]
   */
  function recommendProducts(options) {
    options = options || {};
    return loadSignals().then(function (signals) {
      var limit = options.limit || 6;
      var perArtist = options.perArtist || 3;
      var excluded = new Set((options.exclude || []).map(String));
      signals.cartIds.forEach(function (id) { excluded.add(id); });
      if (options.context) excluded.add(String(options.context.id));
      if (options.excludeViewed) signals.viewedIds.forEach(function (id) { excluded.add(id); });

      var viewedArtists = {}, viewedCategories = {}, purchasedArtists = {};
      signals.viewed.forEach(function (product, index) {
        var weight = Math.max(1, 4 - Math.floor(index / 2));
        viewedArtists[norm(product.artist)] = (viewedArtists[norm(product.artist)] || 0) + weight;
        viewedCategories[product.category] = (viewedCategories[product.category] || 0) + weight;
      });
      signals.purchased.forEach(function (product) { purchasedArtists[norm(product.artist)] = true; });

      var scored = catalog().map(function (product, index) {
        var artist = norm(product.artist);
        var score = 0, reasons = [];
        function add(points, text) { score += points; reasons.push({ points: points, text: text }); }

        if (signals.followedNames.has(artist)) add(6, "Vì bạn theo dõi " + product.artist);
        if (purchasedArtists[artist]) add(5, "Bạn đã mua của " + product.artist);
        if (options.context) {
          if (norm(options.context.artist) === artist) add(7, "Cùng nghệ sĩ " + product.artist);
          if (options.context.category === product.category) {
            add(3, "Cùng loại · " + (CATEGORY_LABELS[product.category] || "Sản phẩm"));
          }
        }
        if (viewedArtists[artist]) add(Math.min(4, viewedArtists[artist]), "Hợp gu " + product.artist + " của bạn");
        if (viewedCategories[product.category]) add(Math.min(2, viewedCategories[product.category]), "Bạn hay xem " + (CATEGORY_LABELS[product.category] || "loại này"));
        if (typeof options.boost === "function") {
          var extra = options.boost(product, signals);
          if (extra && extra.score) add(extra.score, extra.reason);
        }
        if (product.discountPercent) add(1, "Đang giảm " + product.discountPercent + "%");

        reasons.sort(function (a, b) { return b.points - a.points; });
        return { product: product, index: index, score: score, reason: reasons.length ? reasons[0].text : "Được yêu thích" };
      }).filter(function (entry) { return !excluded.has(String(entry.product.id)); });

      scored.sort(function (a, b) { return b.score - a.score || a.index - b.index; });

      var counts = {}, picked = [], rest = [];
      scored.forEach(function (entry) {
        var key = norm(entry.product.artist);
        if ((counts[key] || 0) < perArtist) { counts[key] = (counts[key] || 0) + 1; picked.push(entry); }
        else rest.push(entry);
      });
      return weave(picked.concat(rest)).slice(0, limit).map(function (entry) {
        return { product: entry.product, reason: entry.reason, score: entry.score };
      });
    });
  }

  // Xen kẽ nghệ sĩ: tránh cùng một nghệ sĩ liền nhau khi có lựa chọn điểm gần bằng.
  function weave(entries) {
    var pool = entries.slice(), result = [];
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

  /* ---------- gợi ý nghệ sĩ để theo dõi ---------- */
  /**
   * Gợi ý nghệ sĩ từ sản phẩm người dùng đã mua / có trong giỏ / đã xem,
   * rồi bổ sung nghệ sĩ cùng thể loại với những nghệ sĩ họ quan tâm.
   * options:
   *  extraProducts : [{product, source}] tín hiệu thêm của trang (vd. sản phẩm vừa đặt, đang xem)
   *  excludeIds    : id nghệ sĩ cần loại (vd. nghệ sĩ của trang hiện tại)
   *  limit         : số lượng tối đa (mặc định 3)
   * Trả về [{artist, reason}] (không gồm nghệ sĩ đã theo dõi).
   */
  function recommendArtists(options) {
    options = options || {};
    return loadSignals().then(function (signals) {
      var limit = options.limit || 3;
      var excluded = new Set((options.excludeIds || []).map(Number));
      var byName = {};  // tên nghệ sĩ -> { points, reason, strongest }

      function bump(product, source) {
        var key = norm(product.artist);
        var table = {
          order:     { points: 12, text: "Bạn vừa đặt “" + product.name + "”" },
          purchased: { points: 10, text: "Bạn đã mua “" + product.name + "”" },
          context:   { points: 8,  text: "Bạn đang xem “" + product.name + "”" },
          cart:      { points: 6,  text: "“" + product.name + "” đang trong giỏ hàng" },
          viewed:    { points: 3,  text: "Bạn vừa xem “" + product.name + "”" }
        }[source];
        var entry = byName[key] || (byName[key] = { points: 0, strongest: 0, reason: "" });
        entry.points += table.points;
        if (table.points > entry.strongest) { entry.strongest = table.points; entry.reason = table.text; }
      }

      (options.extraProducts || []).forEach(function (item) { if (item && item.product) bump(item.product, item.source || "viewed"); });
      signals.purchased.forEach(function (p) { bump(p, "purchased"); });
      signals.cart.forEach(function (p) { bump(p, "cart"); });
      signals.viewed.forEach(function (p, i) { if (i < 6) bump(p, "viewed"); });

      var candidates = signals.artists.filter(function (artist) {
        return norm(artist.status || "active") === "active" &&
          !signals.followedIds.has(Number(artist.id)) && !excluded.has(Number(artist.id));
      });

      // Thể loại ưa thích: từ nghệ sĩ đang theo dõi và nghệ sĩ có tín hiệu mạnh nhất
      var tasteSources = signals.artists.filter(function (artist) {
        return signals.followedIds.has(Number(artist.id)) || (byName[norm(artist.name)] && byName[norm(artist.name)].points >= 6);
      });
      var taste = {};
      tasteSources.forEach(function (artist) {
        genreTokens(artist.genre).forEach(function (token) { taste[token] = (taste[token] || 0) + 1; });
      });

      var results = candidates.map(function (artist, index) {
        var signal = byName[norm(artist.name)];
        var overlap = genreTokens(artist.genre).reduce(function (sum, token) { return sum + (taste[token] || 0); }, 0);
        var reason = signal ? signal.reason : "";
        if (!reason) {
          var likeArtist = tasteSources.filter(function (source) {
            return genreTokens(source.genre).some(function (token) { return genreTokens(artist.genre).indexOf(token) !== -1; });
          })[0];
          reason = likeArtist ? "Cùng thể loại với " + likeArtist.name : "Nghệ sĩ nổi bật trên Owniverse";
        }
        return { artist: artist, index: index, score: (signal ? signal.points : 0) + overlap * 1.5, reason: reason };
      });

      results.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
      return results.slice(0, limit).map(function (entry) { return { artist: entry.artist, reason: entry.reason }; });
    });
  }

  window.OwniverseReco = {
    CATEGORY_LABELS: CATEGORY_LABELS,
    recommendProducts: recommendProducts,
    recommendArtists: recommendArtists,
    loadSignals: loadSignals,
    timeAgo: timeAgo,
    productByName: productByName
  };
})();
