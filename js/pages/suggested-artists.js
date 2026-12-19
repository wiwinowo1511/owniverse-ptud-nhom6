/* ==========================================================
   OWNIVERSE - Gợi ý nghệ sĩ để theo dõi (Suggested Artists)
   Gọi GET /api/artists/suggested (kèm token nếu đã đăng nhập để
   backend cá nhân hóa), render thẻ nghệ sĩ kèm nút follow.
   Bọc trong IIFE để không ghi đè escapeHtml/formatPrice của products.js.
   ========================================================== */
(function () {
  function escapeText(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function currentRole() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    return String((user && user.role) || "").toLowerCase();
  }

  function loggedIn() {
    return typeof isLoggedIn === "function" && isLoggedIn();
  }

  // Chỉ tài khoản khách hàng mới theo dõi được; artist/admin không cần mục này.
  function canFollow() {
    const role = currentRole();
    return role !== "artist" && role !== "admin";
  }

  async function loadFollowingIds() {
    if (typeof apiRequest !== "function" || !loggedIn()) return new Set();
    try {
      const ids = await apiRequest("/api/users/me/following", { auth: true });
      return new Set((Array.isArray(ids) ? ids : []).map(Number));
    } catch (error) {
      return new Set();
    }
  }

  function suggestedPath(options) {
    const params = [];
    if (options && options.like != null) params.push("like=" + encodeURIComponent(options.like));
    if (options && options.limit) params.push("limit=" + encodeURIComponent(options.limit));
    return "/api/artists/suggested" + (params.length ? "?" + params.join("&") : "");
  }

  async function fetchSuggested(options) {
    const path = suggestedPath(options);
    // Có token thì backend loại nghệ sĩ đã follow và ưu tiên cùng thể loại.
    if (loggedIn()) {
      try {
        return await apiRequest(path, { auth: true });
      } catch (error) {
        // Token hết hạn (apiRequest đã xóa phiên) -> quay về danh sách chung
        if (error && error.status && error.status !== 401) throw error;
      }
    }
    return apiRequest(path);
  }

  function createArtistCardHtml(artist, isFollowing) {
    const id = escapeText(artist.id);
    const name = escapeText(artist.name || "Nghệ sĩ");
    const handle = escapeText(artist.handle || "");
    const avatar = escapeText(encodeURI(artist.avatar || artist.cover || ""));
    const pressed = isFollowing ? "true" : "false";
    const label = isFollowing ? "Đã theo dõi" : "Theo dõi";
    const cls = isFollowing ? "is-following" : "";
    const profileKey = encodeURIComponent(artist.slug || artist.id);
    // Genre dạng "Pop / R&B / Dance-pop" -> tối đa 3 thẻ nhỏ
    const tags = String(artist.genre || "")
      .split("/")
      .map(function (tag) { return tag.trim(); })
      .filter(Boolean)
      .slice(0, 3)
      .map(function (tag) { return `<span class="suggested-artist__tag">${escapeText(tag)}</span>`; })
      .join("");

    return `
    <article class="suggested-artist-card" data-artist-id="${id}">
      <div class="suggested-artist__thumb">
        ${avatar ? `<img src="${avatar}" alt="${name}" loading="lazy">` : `<div class="suggested-artist__placeholder">${escapeText((artist.name || "N").charAt(0))}</div>`}
      </div>
      <div class="suggested-artist__identity">
        <h3 class="suggested-artist__name">${name}</h3>
        ${handle ? `<p class="suggested-artist__handle">${handle.startsWith("@") ? handle : "@" + handle}</p>` : ""}
      </div>
      <div class="suggested-artist__body">
        ${tags ? `<div class="suggested-artist__tags">${tags}</div>` : ""}
        <div class="suggested-artist__actions">
          <a href="artist-detail.html?artist=${profileKey}" class="btn btn--secondary suggested-artist__view">Xem hồ sơ</a>
          <button type="button" class="btn btn--primary suggested-artist__follow ${cls}" data-follow-artist-id="${id}" aria-pressed="${pressed}">${label}</button>
        </div>
      </div>
    </article>`;
  }

  function wireFollowButtons(container) {
    container.querySelectorAll("[data-follow-artist-id]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!loggedIn()) {
          if (typeof goToLogin === "function") goToLogin(window.location.pathname);
          return;
        }
        if (btn.disabled) return;

        const artistId = Number(btn.dataset.followArtistId);
        const wasFollowing = btn.classList.contains("is-following");
        btn.disabled = true;

        try {
          await apiRequest("/api/artists/" + artistId + "/follow", {
            method: wasFollowing ? "DELETE" : "POST",
            auth: true
          });
          btn.classList.toggle("is-following", !wasFollowing);
          btn.setAttribute("aria-pressed", String(!wasFollowing));
          btn.textContent = !wasFollowing ? "Đã theo dõi" : "Theo dõi";
          if (typeof showToast === "function") {
            showToast(!wasFollowing ? "Đã theo dõi nghệ sĩ" : "Đã bỏ theo dõi nghệ sĩ");
          }
        } catch (error) {
          console.error("Follow error:", error);
          if (typeof showToast === "function") {
            showToast(error.status === 403
              ? "Chỉ tài khoản khách hàng mới có thể theo dõi nghệ sĩ."
              : (error.message || "Không thể cập nhật trạng thái theo dõi."));
          }
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  /**
   * Render danh sách gợi ý vào container.
   * Trả về số thẻ đã render (0 nếu rỗng/lỗi) để trang chủ tự hiện thông báo rỗng;
   * trả về -1 nếu tài khoản là artist/admin (mục này bị ẩn).
   */
  async function renderSuggestedArtists(container, options) {
    if (!container) return 0;
    container.classList.add("reco-artists");

    if (!canFollow()) {
      const section = container.closest("section");
      if (section) section.style.display = "none";
      return -1;
    }

    container.innerHTML = '<p class="suggested-artist__loading">Đang tải gợi ý nghệ sĩ...</p>';
    const shell = container.closest(".reco");

    try {
      const [followingIds, suggested] = await Promise.all([loadFollowingIds(), fetchSuggested(options)]);
      const list = Array.isArray(suggested) ? suggested : [];

      container.innerHTML = list.map(function (artist) {
        return createArtistCardHtml(artist, followingIds.has(Number(artist.id)));
      }).join("");

      wireFollowButtons(container);
      if (shell) shell.hidden = list.length === 0 && !!(options && options.hideWhenEmpty);
      return list.length;
    } catch (error) {
      console.error("Suggested artists error:", error);
      container.innerHTML = "";
      if (shell && options && options.hideWhenEmpty) shell.hidden = true;
      return 0;
    }
  }

  window.OwniverseSuggestedArtists = {
    render: renderSuggestedArtists
  };
})();
