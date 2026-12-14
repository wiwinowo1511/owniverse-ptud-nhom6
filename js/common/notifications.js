(function () {
  "use strict";
  let rows = [];
  let errorMessage = "";

  function value(item, key) {
    if (!item || typeof item !== "object") return undefined;
    const actual = Object.keys(item).find(function (name) { return name.toLowerCase() === key.toLowerCase(); });
    return actual ? item[actual] : undefined;
  }

  async function load() {
    if (typeof apiRequest !== "function" || !isLoggedIn()) {
      rows = [];
      errorMessage = "Hãy đăng nhập để xem thông báo.";
      render();
      return;
    }
    try {
      const result = await apiRequest("/api/users/me/notifications?limit=100", { auth: true });
      rows = Array.isArray(result) ? result : [];
      errorMessage = "";
    } catch (error) {
      rows = [];
      errorMessage = error.message || "Không tải được thông báo.";
    }
    render();
  }

  function hrefOf(notification) {
    const path = String(value(notification, "targetUrl") || "");
    const artistNotifications = window.location.pathname.includes("/artist-panel/notifications.html");
    try {
      const fallback = artistNotifications ? "notifications.html" : "noti.html";
      const url = new URL(path || fallback, window.location.origin);
      return url.origin === window.location.origin ? url.href : new URL(fallback, window.location.href).href;
    } catch (error) {
      return artistNotifications ? "notifications.html" : "noti.html";
    }
  }

  function makeItem(notification, compact) {
    const item = document.createElement("li");
    item.className = "site-header__notification-item";
    const isRead = Boolean(value(notification, "isRead"));
    if (!isRead) item.classList.add("is-unread");
    const link = document.createElement("a");
    link.className = "site-header__notification-link";
    link.href = hrefOf(notification);
    const title = document.createElement("strong");
    title.className = "site-header__notification-item-title";
    title.textContent = value(notification, "title") || "Thông báo";
    const message = document.createElement("p");
    message.className = "site-header__notification-item-message";
    message.textContent = value(notification, "message") || "";
    link.append(title, message);
    if (!compact && value(notification, "createdAt")) {
      const date = new Date(value(notification, "createdAt"));
      if (!Number.isNaN(date.getTime())) {
        const time = document.createElement("time");
        time.dateTime = date.toISOString();
        time.textContent = date.toLocaleString("vi-VN");
        link.appendChild(time);
      }
    }
    link.addEventListener("click", async function (event) {
      const id = value(notification, "notificationId");
      if (isRead || !id) return;
      event.preventDefault();
      try {
        await apiRequest("/api/users/me/notifications/" + encodeURIComponent(id) + "/read", { method: "PATCH", auth: true });
        rows = rows.map(function (row) {
          return String(value(row, "notificationId")) === String(id)
            ? Object.assign({}, row, { isRead: true })
            : row;
        });
        render();
      } catch (error) { console.warn("Không thể cập nhật thông báo đã đọc", error); }
      window.location.assign(link.href);
    });
    item.appendChild(link);
    return item;
  }

  function renderList(list, items, compact) {
    if (!list) return;
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "site-header__notification-empty";
      empty.textContent = errorMessage || "Không có thông báo";
      list.appendChild(empty);
      return;
    }
    items.forEach(function (row) { list.appendChild(makeItem(row, compact)); });
  }

  function markAllButton(container, className) {
    let button = container.querySelector("[data-notification-mark-all]");
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.dataset.notificationMarkAll = "";
      button.className = className;
      button.textContent = "Đánh dấu tất cả đã đọc";
      container.appendChild(button);
      button.addEventListener("click", async function () {
        button.disabled = true;
        try {
          await apiRequest("/api/users/me/notifications/read-all", { method: "POST", auth: true });
          rows = rows.map(function (row) { return Object.assign({}, row, { isRead: true }); });
          render();
        } catch (error) {
          errorMessage = error.message || "Không thể cập nhật thông báo.";
          render();
        } finally { button.disabled = false; }
      });
    }
    button.hidden = !rows.some(function (row) { return !Boolean(value(row, "isRead")); });
  }

  function render() {
    const pageList = document.querySelector("[data-notification-list]");
    renderList(pageList, rows, false);
    const page = document.querySelector(".notifications-page");
    if (page) markAllButton(page, "notifications-mark-all");

    const popover = document.querySelector("[data-notification-popover]");
    if (popover) {
      renderList(popover.querySelector("[data-artist-notification-list]"), rows.slice(0, 5), true);
      markAllButton(popover, "artist-panel-notification-mark-all");
    }
    const unreadCount = rows.filter(function (row) { return !Boolean(value(row, "isRead")); }).length;
    const trigger = document.querySelector("[data-notification-toggle]");
    if (trigger) trigger.setAttribute("aria-label", unreadCount ? "Thông báo, " + unreadCount + " chưa đọc" : "Thông báo");
    const badge = document.querySelector("[data-notification-count]");
    if (badge) {
      badge.textContent = String(unreadCount);
      badge.hidden = unreadCount === 0;
    }

    const actions = document.querySelector(".site-header__actions");
    const cartLink = actions && actions.querySelector('a[href="cart.html"]');
    if (actions && cartLink) {
      let menu = actions.querySelector(".site-header__notification-menu");
      if (!menu) {
        menu = document.createElement("div");
        menu.className = "site-header__notification-menu";
        menu.innerHTML = '<button class="site-header__notification-trigger" type="button" aria-label="Thông báo" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path></svg><span class="site-header__notification-indicator" hidden></span></button><section class="site-header__notification-dropdown" aria-label="Thông báo gần đây" hidden><div class="site-header__notification-heading"><h2>Thông báo</h2></div><ul class="site-header__notification-list" data-recent-notifications></ul><a class="site-header__notification-all" href="noti.html">Xem tất cả</a></section>';
        actions.insertBefore(menu, cartLink);
        const button = menu.querySelector(".site-header__notification-trigger");
        const dropdown = menu.querySelector(".site-header__notification-dropdown");
        button.addEventListener("click", function () { dropdown.hidden = !dropdown.hidden; });
        document.addEventListener("click", function (event) { if (!menu.contains(event.target)) dropdown.hidden = true; });
      }
      const button = menu.querySelector(".site-header__notification-trigger");
      const indicator = button.querySelector(".site-header__notification-indicator");
      const dropdown = menu.querySelector(".site-header__notification-dropdown");
      indicator.hidden = unreadCount === 0;
      renderList(dropdown.querySelector("[data-recent-notifications]"), rows.slice(0, 5), true);
      markAllButton(dropdown, "site-header__notification-mark-all");
    }
    window.dispatchEvent(new CustomEvent("owniverse-notifications-updated", {
      detail: { rows: rows.slice(), errorMessage: errorMessage }
    }));
  }

  function init() {
    load();
    const trigger = document.querySelector("[data-notification-toggle]");
    if (trigger) trigger.addEventListener("click", load);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
