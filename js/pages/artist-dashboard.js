(function () {
  "use strict";

  function valueOf(object, key) {
    if (!object || typeof object !== "object") return undefined;
    const actualKey = Object.keys(object).find(function (item) {
      return item.toLowerCase() === key.toLowerCase();
    });
    return actualKey ? object[actualKey] : undefined;
  }

  function artistName() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    return String(valueOf(user, "fullName") || valueOf(user, "name") || "Nghệ sĩ");
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).filter(Boolean).slice(-2)
      .map(function (part) { return part.charAt(0); }).join("").toLocaleUpperCase("vi") || "OV";
  }

  function formatCount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? new Intl.NumberFormat("vi-VN").format(number) : "0";
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Gần đây"
      : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
  }

  function mediaUrl(value) {
    const path = String(value || "").trim();
    if (!path) return "";
    try {
      const url = new URL(path, new URL("../", window.location.href));
      if (url.protocol === "https:" || url.origin === window.location.origin) return url.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function setStatus(message, isError) {
    const status = document.querySelector("[data-dashboard-status]");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
  }

  function renderIdentity(name) {
    document.querySelectorAll("[data-artist-name]").forEach(function (element) {
      element.textContent = name;
    });
    document.querySelectorAll("[data-artist-initials]").forEach(function (element) {
      element.textContent = initials(name);
    });
  }

  function renderActivities(notifications, errorMessage) {
    const list = document.querySelector("[data-activity-list]");
    list.replaceChildren();
    const summary = document.querySelector("[data-activity-summary]");
    const unread = notifications.filter(function (row) { return !Boolean(valueOf(row, "isRead")); }).length;
    if (summary) summary.textContent = errorMessage || (unread ? unread + " thông báo chưa đọc" : (notifications.length ? "Tất cả thông báo đã đọc" : "Chưa có thông báo mới"));
    notifications.slice(0, 5).forEach(function (notification) {
      const item = document.createElement("li");
      if (!Boolean(valueOf(notification, "isRead"))) item.classList.add("is-unread");
      const link = document.createElement("a");
      link.className = "artist-panel-activity-link";
      link.href = valueOf(notification, "targetUrl") || "../noti.html";
      const icon = document.createElement("span");
      icon.className = "artist-panel-activity-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = valueOf(notification, "type") === "PostLike" ? "♥" : "•";
      const text = document.createElement("span");
      text.className = "artist-panel-activity-copy";
      text.textContent = valueOf(notification, "message") || valueOf(notification, "title") || "Thông báo";
      const time = document.createElement("time");
      time.className = "artist-panel-activity-time";
      time.textContent = formatDate(valueOf(notification, "createdAt"));
      link.append(icon, text, time);
      link.addEventListener("click", async function (event) {
        if (Boolean(valueOf(notification, "isRead"))) return;
        event.preventDefault();
        try {
          await apiRequest("/api/users/me/notifications/" + encodeURIComponent(valueOf(notification, "notificationId")) + "/read", { method: "PATCH", auth: true });
        } catch (error) { console.warn("Không cập nhật được thông báo:", error); }
        window.location.assign(link.href);
      });
      item.appendChild(link);
      list.appendChild(item);
    });
  }

  function renderPost(post) {
    const card = document.createElement("article");
    card.className = "artist-panel-post-card";
    const mediaWrap = document.createElement("div");
    mediaWrap.className = "artist-panel-post-media";
    const media = Array.isArray(valueOf(post, "media")) ? valueOf(post, "media") : [];
    const firstMedia = media[0];
    const source = mediaUrl(valueOf(firstMedia, "mediaUrl"));
    if (source) {
      const isVideo = String(valueOf(firstMedia, "mediaType") || "").toLowerCase() === "video";
      const preview = document.createElement(isVideo ? "video" : "img");
      preview.src = source;
      preview.alt = isVideo ? "Video bài viết" : "Ảnh bài viết";
      preview.loading = "lazy";
      if (isVideo) {
        preview.controls = true;
        preview.preload = "metadata";
      }
      mediaWrap.appendChild(preview);
    } else {
      const placeholder = document.createElement("span");
      placeholder.textContent = "Hình bài viết";
      mediaWrap.appendChild(placeholder);
    }

    const likes = document.createElement("span");
    likes.className = "artist-panel-like-badge";
    likes.textContent = "♥ " + formatCount(valueOf(post, "likeCount"));
    mediaWrap.appendChild(likes);

    const title = document.createElement("p");
    title.className = "artist-panel-post-title";
    title.textContent = String(valueOf(post, "content") || "").trim() || "Bài viết hình ảnh";
    const meta = document.createElement("div");
    meta.className = "artist-panel-post-meta";
    const date = document.createElement("time");
    date.textContent = formatDate(valueOf(post, "createdAt"));
    const comments = document.createElement("span");
    comments.textContent = formatCount(valueOf(post, "commentCount")) + " bình luận";
    meta.append(date, comments);
    card.append(mediaWrap, title, meta);
    return card;
  }

  async function loadDashboard() {
    if (typeof apiRequest !== "function") throw new Error("Không khởi tạo được kết nối API.");
    setStatus("Đang tải số liệu cộng đồng và bài viết...", false);
    const artist = await apiRequest("/api/artists/me", { auth: true });
    const name = String(valueOf(artist, "name") || artistName());
    renderIdentity(name);

    const communities = await apiRequest("/api/communities", { auth: true });
    if (!Array.isArray(communities)) throw new Error("Dữ liệu cộng đồng không hợp lệ.");
    const community = communities.find(function (item) {
      return Number(valueOf(item, "artistId")) === Number(valueOf(artist, "id"));
    });
    if (!community) throw new Error("Chưa tìm thấy cộng đồng được liên kết với tài khoản nghệ sĩ.");

    const communityId = valueOf(community, "id");
    const posts = await apiRequest(
      "/api/communities/" + encodeURIComponent(communityId) + "/posts?section=Artist",
      { auth: true }
    );
    if (!Array.isArray(posts)) throw new Error("Dữ liệu bài viết không hợp lệ.");
    const artistPosts = posts.filter(function (post) {
      return String(valueOf(post, "section") || "").toLowerCase() === "artist";
    }).sort(function (a, b) {
      return new Date(valueOf(b, "createdAt")) - new Date(valueOf(a, "createdAt"));
    });

    document.querySelector("[data-member-count]").textContent = formatCount(valueOf(community, "memberCount"));
    document.querySelector("[data-post-count]").textContent = formatCount(artistPosts.length);
    const postList = document.querySelector("[data-recent-posts]");
    postList.replaceChildren();
    artistPosts.slice(0, 3).forEach(function (post) { postList.appendChild(renderPost(post)); });
    document.querySelector("[data-posts-empty]").hidden = artistPosts.length > 0;
    const events = await apiRequest("/api/artists/me/events", { auth: true });
    renderEvents(Array.isArray(events) ? events : []);
    setStatus("", false);
  }

  function renderEvents(events) {
    const list = document.querySelector("[data-upcoming-events]");
    if (!list) return;
    list.replaceChildren();
    events.forEach(function (event) {
      const card = document.createElement("article");
      card.className = "artist-panel-event-card";
      const titleText = valueOf(event, "title") || "Hoạt động nghệ sĩ";
      const poster = document.createElement("div");
      poster.className = "artist-panel-event-poster";
      const source = mediaUrl(valueOf(event, "image"));
      if (source) {
        const image = document.createElement("img");
        image.src = source;
        image.alt = titleText;
        image.loading = "lazy";
        image.onerror = function () {
          const placeholder = document.createElement("span");
          placeholder.textContent = "Ảnh sự kiện";
          poster.replaceChildren(placeholder);
        };
        poster.appendChild(image);
      } else {
        const placeholder = document.createElement("span");
        placeholder.textContent = "Ảnh sự kiện";
        poster.appendChild(placeholder);
      }
      const title = document.createElement("h3");
      title.textContent = titleText;
      const date = document.createElement("time");
      date.textContent = valueOf(event, "date") || "Chưa cập nhật thời gian";
      const description = document.createElement("span");
      description.className = "artist-panel-event-description";
      description.textContent = valueOf(event, "description") || "";
      card.append(poster, title, date, description);
      list.appendChild(card);
    });
    const empty = document.querySelector("[data-events-empty]");
    if (empty) empty.hidden = events.length > 0;
  }

  document.addEventListener("DOMContentLoaded", function () {
    const name = artistName();
    renderIdentity(name);
    window.addEventListener("owniverse-notifications-updated", function (event) {
      const detail = event.detail || {};
      renderActivities(Array.isArray(detail.rows) ? detail.rows.slice(0, 10) : [], detail.errorMessage || "");
    });

    window.addEventListener("artist-panel-search", function (event) {
      const path = window.location.pathname.toLowerCase().includes("/artist-panel/")
        ? "community.html"
        : "artist-panel/community.html";
      const target = new URL(path, window.location.href);
      const query = String(event.detail?.query || "").trim();
      if (query) target.searchParams.set("q", query);
      window.location.assign(target.href);
    });

    loadDashboard().catch(function (error) {
      setStatus(error.message || "Không thể tải dữ liệu tổng quan.", true);
      document.querySelector("[data-member-count]").textContent = "—";
      document.querySelector("[data-post-count]").textContent = "—";
    });
  });
})();
