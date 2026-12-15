(function () {
  "use strict";

  /* ===== Cấu hình ===== */
  var API = "/api/users/me/notifications";
  var RECENT_LIMIT = 5;
  var LIST_LIMIT = 100;

  /* ===== Trạng thái ===== */
  var state = { rows: [], error: "" };
  var menu = null; // { root, trigger, dropdown, indicator, list }

  /* ===== Tiện ích dữ liệu ===== */
  // Đọc field không phân biệt hoa/thường (API có thể trả isRead hoặc IsRead)
  function pick(item, key) {
    if (!item || typeof item !== "object") return undefined;
    var name = Object.keys(item).find(function (k) {
      return k.toLowerCase() === key.toLowerCase();
    });
    return name ? item[name] : undefined;
  }

  // Trả về bản sao của row với trạng thái đã đọc mới (giữ đúng tên field API đang dùng)
  function withRead(row, value) {
    var copy = Object.assign({}, row);
    var name = Object.keys(copy).find(function (k) {
      return k.toLowerCase() === "isread";
    });
    copy[name || "isRead"] = value;
    return copy;
  }

  function isRead(row) {
    return Boolean(pick(row, "isRead"));
  }

  function unreadTotal() {
    return state.rows.filter(function (r) { return !isRead(r); }).length;
  }

  function canCallApi() {
    return typeof apiRequest === "function" &&
      (typeof isLoggedIn !== "function" || isLoggedIn());
  }

  function inArtistPanel() {
    return window.location.pathname.indexOf("/artist-panel/") !== -1;
  }

  function hrefOf(row) {
    var fallback = window.location.pathname.indexOf("/artist-panel/notifications.html") !== -1
      ? "notifications.html"
      : "noti.html";
    try {
      var url = new URL(String(pick(row, "targetUrl") || fallback), window.location.origin);
      // Chỉ cho điều hướng trong cùng origin
      return url.origin === window.location.origin
        ? url.href
        : new URL(fallback, window.location.href).href;
    } catch (e) {
      return fallback;
    }
  }

  /* ===== Gọi API ===== */
  async function load() {
    if (!canCallApi()) {
      state.rows = [];
      state.error = "Hãy đăng nhập để xem thông báo.";
      return render();
    }
    try {
      var result = await apiRequest(API + "?limit=" + LIST_LIMIT, { auth: true });
      state.rows = Array.isArray(result) ? result : [];
      state.error = "";
    } catch (e) {
      state.rows = [];
      state.error = (e && e.message) || "Không tải được thông báo.";
    }
    render();
  }

  // Đặt trạng thái đã đọc (true) hoặc chưa đọc (false) cho một thông báo
  async function setRead(id, value) {
    await apiRequest(API + "/" + encodeURIComponent(id) + (value ? "/read" : "/unread"), {
      method: "PATCH",
      auth: true
    });
    state.rows = state.rows.map(function (row) {
      return String(pick(row, "notificationId")) === String(id)
        ? withRead(row, value)
        : row;
    });
    render();
  }

  function markRead(id) {
    return setRead(id, true);
  }

  async function markAllRead() {
    await apiRequest(API + "/read-all", { method: "POST", auth: true });
    state.rows = state.rows.map(function (row) {
      return withRead(row, true);
    });
    render();
  }

  async function markAllUnread() {
    await apiRequest(API + "/unread-all", { method: "POST", auth: true });
    state.rows = state.rows.map(function (row) {
      return withRead(row, false);
    });
    render();
  }

  /* ===== Dựng phần tử ===== */
  function makeItem(row, compact) {
    var read = isRead(row);
    var id = pick(row, "notificationId");

    var li = document.createElement("li");
    li.className = "site-header__notification-item" + (read ? "" : " is-unread");

    var link = document.createElement("a");
    link.className = "site-header__notification-link";
    link.href = hrefOf(row);

    var title = document.createElement("strong");
    title.className = "site-header__notification-item-title";
    title.textContent = pick(row, "title") || "Thông báo";

    var message = document.createElement("p");
    message.className = "site-header__notification-item-message";
    message.textContent = pick(row, "message") || "";

    link.append(title, message);

    if (!compact && pick(row, "createdAt")) {
      var date = new Date(pick(row, "createdAt"));
      if (!Number.isNaN(date.getTime())) {
        var time = document.createElement("time");
        time.className = "site-header__notification-item-time";
        time.dateTime = date.toISOString();
        time.textContent = date.toLocaleString("vi-VN");
        link.appendChild(time);
      }
    }

    // Bấm vào thông báo chưa đọc: đánh dấu đã đọc rồi mới chuyển trang
    link.addEventListener("click", async function (event) {
      if (read || !id) return;
      event.preventDefault();
      try {
        await markRead(id);
      } catch (e) {
        console.warn("Không thể cập nhật thông báo đã đọc", e);
      }
      window.location.assign(link.href);
    });

    li.appendChild(link);

    // Trang đầy đủ: nút chuyển đổi đã đọc <-> chưa đọc cho từng thông báo.
    // Đặt ngoài thẻ <a> để không lồng phần tử tương tác.
    if (!compact && id) {
      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "notifications-item-read" + (read ? " is-read" : "");
      toggle.textContent = read ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc";
      toggle.addEventListener("click", async function () {
        toggle.disabled = true;
        try {
          await setRead(id, !read); // setRead tự render lại danh sách
        } catch (e) {
          toggle.disabled = false;
          toggle.textContent = "Không thành công, thử lại";
          console.warn("Không thể cập nhật trạng thái thông báo", e);
        }
      });
      li.appendChild(toggle);
    }

    return li;
  }

  function renderList(list, rows, compact) {
    if (!list) return;
    list.replaceChildren();
    if (!rows.length) {
      var empty = document.createElement("li");
      empty.className = "site-header__notification-empty";
      empty.textContent = state.error || "Không có thông báo";
      list.appendChild(empty);
      return;
    }
    rows.forEach(function (row) { list.appendChild(makeItem(row, compact)); });
  }

  // Tạo nút "Đánh dấu tất cả đã đọc" và "Đánh dấu tất cả chưa đọc" cho mỗi container, sau đó chỉ ẩn/hiện
  function ensureMarkAll(container, className, placeAfter) {
    var markAllReadBtn = container.querySelector("[data-notification-mark-all-read]");
    var markAllUnreadBtn = container.querySelector("[data-notification-mark-all-unread]");

    if (!markAllReadBtn) {
      markAllReadBtn = document.createElement("button");
      markAllReadBtn.type = "button";
      markAllReadBtn.className = className;
      markAllReadBtn.dataset.notificationMarkAllRead = "";
      markAllReadBtn.textContent = "Đánh dấu tất cả đã đọc";

      if (placeAfter) placeAfter.insertAdjacentElement("afterend", markAllReadBtn);
      else container.appendChild(markAllReadBtn);

      markAllReadBtn.addEventListener("click", async function () {
        markAllReadBtn.disabled = true;
        try {
          await markAllRead();
        } catch (e) {
          state.error = (e && e.message) || "Không thể cập nhật thông báo.";
          render();
        } finally {
          markAllReadBtn.disabled = false;
        }
      });
    }

    if (!markAllUnreadBtn) {
      markAllUnreadBtn = document.createElement("button");
      markAllUnreadBtn.type = "button";
      markAllUnreadBtn.className = className;
      markAllUnreadBtn.dataset.notificationMarkAllUnread = "";
      markAllUnreadBtn.textContent = "Đánh dấu tất cả chưa đọc";

      if (placeAfter) placeAfter.insertAdjacentElement("afterend", markAllUnreadBtn);
      else container.appendChild(markAllUnreadBtn);

      markAllUnreadBtn.addEventListener("click", async function () {
        markAllUnreadBtn.disabled = true;
        try {
          await markAllUnread();
        } catch (e) {
          state.error = (e && e.message) || "Không thể cập nhật thông báo.";
          render();
        } finally {
          markAllUnreadBtn.disabled = false;
        }
      });
    }

    var unreadCount = unreadTotal();
    var readCount = state.rows.length - unreadCount;
    markAllReadBtn.hidden = unreadCount === 0;
    markAllUnreadBtn.hidden = readCount === 0;
  }

  /* ===== Menu chuông trên header ===== */
  function setDropdown(open) {
    if (!menu) return;
    menu.dropdown.hidden = !open;
    menu.trigger.setAttribute("aria-expanded", String(open));
  }

  function ensureHeaderMenu() {
    if (menu) return menu;
    var actions = document.querySelector(".site-header__actions");
    var cartLink = actions && actions.querySelector('a[href="cart.html"]');
    if (!actions || !cartLink) return null;

    var root = document.createElement("div");
    root.className = "site-header__notification-menu";
    root.innerHTML =
      '<button class="site-header__notification-trigger" type="button" aria-label="Thông báo" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path>' +
        "</svg>" +
        '<span class="site-header__notification-indicator" hidden></span>' +
      "</button>" +
      '<section class="site-header__notification-dropdown" aria-label="Thông báo gần đây" hidden>' +
        '<div class="site-header__notification-heading"><h2>Thông báo</h2></div>' +
        '<ul class="site-header__notification-list" data-recent-notifications></ul>' +
        '<a class="site-header__notification-all" href="noti.html">Xem tất cả</a>' +
      "</section>";
    actions.insertBefore(root, cartLink);

    menu = {
      root: root,
      trigger: root.querySelector(".site-header__notification-trigger"),
      dropdown: root.querySelector(".site-header__notification-dropdown"),
      indicator: root.querySelector(".site-header__notification-indicator"),
      list: root.querySelector("[data-recent-notifications]")
    };

    menu.trigger.addEventListener("click", function (event) {
      event.stopPropagation();
      var willOpen = menu.dropdown.hidden;
      setDropdown(willOpen);
      if (willOpen) load(); // làm mới mỗi lần mở
    });
    document.addEventListener("click", function (event) {
      if (!menu.root.contains(event.target)) setDropdown(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setDropdown(false);
    });
    return menu;
  }

  /* ===== Render từng vùng ===== */
  function renderPage() {
    var page = document.querySelector(".notifications-page");
    renderList(document.querySelector("[data-notification-list]"), state.rows, false);
    // Đặt nút ngay sau tiêu đề để CSS grid đưa nó lên cùng hàng với h1
    if (page) {
      ensureMarkAll(page, "notifications-mark-all", page.querySelector(".notifications-title"));
    }
  }

  function renderArtistPopover() {
    var popover = document.querySelector("[data-notification-popover]");
    if (!popover) return;
    renderList(
      popover.querySelector("[data-artist-notification-list]"),
      state.rows.slice(0, RECENT_LIMIT),
      true
    );
    ensureMarkAll(popover, "artist-panel-notification-mark-all");
  }

  function renderHeaderMenu() {
    var parts = ensureHeaderMenu();
    if (!parts) return;
    parts.indicator.hidden = unreadTotal() === 0;
    renderList(parts.list, state.rows.slice(0, RECENT_LIMIT), true);
    ensureMarkAll(parts.dropdown, "site-header__notification-mark-all");
  }

  function renderBadges() {
    var count = unreadTotal();

    var toggle = document.querySelector("[data-notification-toggle]");
    if (toggle) {
      toggle.setAttribute("aria-label", count ? "Thông báo, " + count + " chưa đọc" : "Thông báo");
    }
    var badge = document.querySelector("[data-notification-count]");
    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }
    if (menu) {
      menu.trigger.setAttribute(
        "aria-label",
        count ? "Thông báo, " + count + " chưa đọc" : "Thông báo"
      );
    }
  }

  function render() {
    renderPage();
    renderArtistPopover();
    renderHeaderMenu();
    renderBadges();
    window.dispatchEvent(new CustomEvent("owniverse-notifications-updated", {
      detail: { rows: state.rows.slice(), errorMessage: state.error }
    }));
  }

  /* ===== Khởi tạo ===== */
  function init() {
    load();
    var toggle = document.querySelector("[data-notification-toggle]");
    if (toggle) toggle.addEventListener("click", load);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();