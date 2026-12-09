(function () {
  "use strict";

  const SAMPLE_ACTIVITIES = [
    { icon: "♥", text: "20 lượt thích mới cho bài viết gần đây", time: "5 phút trước" },
    { icon: "+", text: "Một thành viên mới tham gia cộng đồng", time: "18 phút trước" },
    { icon: "▱", text: "8 bình luận mới trên bài viết của bạn", time: "1 giờ trước" },
    { icon: "+", text: "12 thành viên mới tham gia cộng đồng", time: "3 giờ trước" },
    { icon: "♥", text: "45 lượt thích mới cho bài viết gần đây", time: "Hôm qua" }
  ];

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
      const url = new URL(path, window.location.href);
      if (url.protocol === "https:" || url.origin === window.location.origin) return url.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function demoPostsFor(name) {
    const key = String(name || "").trim().toUpperCase();
    const data = window.OWNIVERSE_COMMUNITY_DEMO && window.OWNIVERSE_COMMUNITY_DEMO[key];
    if (!data || !Array.isArray(data.artistPosts)) return [];
    return data.artistPosts.map(function (post, index) {
      return {
        postId: "demo-artist-" + key.toLowerCase() + "-" + index,
        section: "Artist",
        content: post.text,
        createdAt: new Date(Date.now() - index * 3600000).toISOString(),
        time: post.time,
        likeCount: post.likes,
        commentCount: post.comments,
        media: post.image ? [{ mediaType: post.mediaType || "Image", mediaUrl: post.image }] : [],
        isDemo: true
      };
    });
  }

  function setStatus(message, isError) {
    const status = document.querySelector("[data-dashboard-status]");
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

  function renderActivities() {
    const list = document.querySelector("[data-activity-list]");
    if (list) list.replaceChildren();
    // TODO: Replace sample rows with a backend activity/notification endpoint.
    if (list) SAMPLE_ACTIVITIES.forEach(function (activity) {
      const item = document.createElement("li");
      const icon = document.createElement("span");
      icon.className = "artist-panel-activity-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = activity.icon;
      const text = document.createElement("span");
      text.className = "artist-panel-activity-copy";
      text.textContent = activity.text;
      const time = document.createElement("time");
      time.className = "artist-panel-activity-time";
      time.textContent = activity.time;
      item.append(icon, text, time);
      list.appendChild(item);
    });
    const notificationCount = document.querySelector(
  "[data-notification-count]"
);

if (notificationCount) {
  notificationCount.textContent = SAMPLE_ACTIVITIES.length;
}
  }

  function renderUpcomingEvents(events) {
    const list = document.querySelector("[data-upcoming-events]");
    if (!list) return;
    list.replaceChildren();
    const activities = Array.isArray(events) ? events : [];
    activities.forEach(function (event) {
      const titleText = String(valueOf(event, "title") || valueOf(event, "name") || "").trim();
      if (!titleText) return;

      const card = document.createElement("article");
      card.className = "artist-panel-event-card";
      const poster = document.createElement("div");
      poster.className = "artist-panel-event-poster";
      const posterUrl = mediaUrl(
        valueOf(event, "image") || valueOf(event, "posterUrl") || valueOf(event, "imageUrl")
      );
      if (posterUrl) {
        const image = document.createElement("img");
        image.src = posterUrl;
        image.alt = "Poster " + titleText;
        image.loading = "lazy";
        poster.appendChild(image);
      } else {
        const placeholder = document.createElement("span");
        placeholder.textContent = "Chưa có poster";
        poster.appendChild(placeholder);
      }

      const title = document.createElement("h3");
      title.textContent = titleText;
      const eventType = String(valueOf(event, "type") || "").trim();
      if (eventType) {
        const type = document.createElement("span");
        type.className = "artist-panel-event-type";
        type.textContent = eventType;
        card.appendChild(type);
      }
      card.append(poster, title);
      const eventDate = valueOf(event, "date") || valueOf(event, "startDate");
      if (eventDate) {
        const date = document.createElement("time");
        date.dateTime = String(eventDate);
        date.textContent = String(eventDate);
        card.appendChild(date);
      }
      const descriptionText = String(valueOf(event, "description") || "").trim();
      if (descriptionText) {
        const description = document.createElement("p");
        description.className = "artist-panel-event-description";
        description.textContent = descriptionText;
        card.appendChild(description);
      }
      const status = String(valueOf(event, "status") || "").toLowerCase();
      const statusLabels = {
        ongoing: { label: "Đang diễn ra", className: "is-ongoing" },
        upcoming: { label: "Sắp diễn ra", className: "is-upcoming" },
        ended: { label: "Đã kết thúc", className: "is-ended" }
      };
      if (statusLabels[status]) {
        const statusLabel = document.createElement("span");
        statusLabel.className = "artist-panel-event-status " + statusLabels[status].className;
        statusLabel.textContent = statusLabels[status].label;
        card.appendChild(statusLabel);
      }
      list.appendChild(card);
    });
    const emptyState = document.querySelector("[data-events-empty]");
    if (emptyState) emptyState.hidden = list.childElementCount > 0;
  }

  function renderPost(post) {
    const card = document.createElement("article");
    card.className = "artist-panel-post-card";
    const mediaWrap = document.createElement("div");
    mediaWrap.className = "artist-panel-post-media";
    const media = Array.isArray(valueOf(post, "media")) ? valueOf(post, "media") : [];
    const firstMedia = media[0];
    const source = mediaUrl(valueOf(firstMedia, "mediaUrl") || valueOf(post, "image"));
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
    date.textContent = valueOf(post, "isDemo")
      ? String(valueOf(post, "time") || formatDate(valueOf(post, "createdAt")))
      : formatDate(valueOf(post, "createdAt"));
    const comments = document.createElement("span");
    comments.textContent = formatCount(valueOf(post, "commentCount")) + " bình luận";
    meta.append(date, comments);
    if (valueOf(post, "isDemo")) {
      const demoBadge = document.createElement("span");
      demoBadge.className = "artist-panel-demo-badge";
      demoBadge.textContent = "Bài mẫu";
      meta.appendChild(demoBadge);
    }
    card.append(mediaWrap, title, meta);
    return card;
  }

  async function loadDashboard() {
    if (typeof apiRequest !== "function") throw new Error("Không khởi tạo được kết nối API.");
    setStatus("Đang tải số liệu cộng đồng và bài viết...", false);
    const artist = await apiRequest("/api/artists/me", { auth: true });
    const name = String(valueOf(artist, "name") || artistName());
    renderIdentity(name);
    const eventsMore = document.querySelector("[data-events-more]");
    if (eventsMore) {
      const slug = String(valueOf(artist, "slug") || "").trim();
      if (slug) eventsMore.href = "artist-detail.html?artist=" + encodeURIComponent(slug);
    }
    renderUpcomingEvents(valueOf(artist, "activities"));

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
    let artistPosts = posts.filter(function (post) {
      return String(valueOf(post, "section") || "").toLowerCase() === "artist";
    }).sort(function (a, b) {
      return new Date(valueOf(b, "createdAt")) - new Date(valueOf(a, "createdAt"));
    });
    const postNote = document.querySelector("[data-posts-note]");
    const isDemoFeed = artistPosts.length === 0;
    if (isDemoFeed) artistPosts = demoPostsFor(name);

    const memberCount = document.querySelector("[data-member-count]");
    if (memberCount) memberCount.textContent = formatCount(valueOf(community, "memberCount"));
    const postCount = document.querySelector("[data-post-count]");
    if (postCount) postCount.textContent = formatCount(artistPosts.length);
    if (postNote) {
      postNote.hidden = !isDemoFeed || artistPosts.length === 0;
      postNote.textContent = "Cộng đồng chưa có bài nghệ sĩ lưu trên máy chủ. Đang hiển thị bài mẫu giống trang Cộng đồng.";
    }
    const postCountNote = document.querySelector("[data-post-count-note]");
    if (postCountNote) {
      postCountNote.textContent = isDemoFeed && artistPosts.length
        ? "Đang hiển thị bài mẫu; chưa lưu trên máy chủ"
        : "Bài viết nghệ sĩ đang hiển thị trong cộng đồng";
    }
    const postList = document.querySelector("[data-recent-posts]");
    if (postList) {
      postList.replaceChildren();
      artistPosts.slice(0, 3).forEach(function (post) { postList.appendChild(renderPost(post)); });
    }
    const postsEmpty = document.querySelector("[data-posts-empty]");
    if (postsEmpty) postsEmpty.hidden = artistPosts.length > 0;
    setStatus("", false);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const name = artistName();
    renderIdentity(name);
    renderActivities();

    loadDashboard().catch(function (error) {
      setStatus(error.message || "Không thể tải dữ liệu tổng quan.", true);
      document.querySelector("[data-member-count]").textContent = "—";
      document.querySelector("[data-post-count]").textContent = "—";
    });
  });

  window.addEventListener("artist-panel-search", function (event) {
    const target = new URL("artist-community-management.html", window.location.href);
    if (event.detail.query) target.searchParams.set("q", event.detail.query);
    window.location.assign(target.href);
  });
})();
