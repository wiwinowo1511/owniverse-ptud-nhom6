/* ==========================================================
   OWNIVERSE - Gợi ý nghệ sĩ để theo dõi (Suggested Artists)
   Nghệ sĩ được chọn từ sản phẩm người dùng đã mua / có trong giỏ /
   đã xem (xem recommendations.js), kèm lý do gợi ý và nút theo dõi.
   Thẻ dùng css/common/artist-suggest.css; lưới và khung do từng trang
   tự định nghĩa.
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

  const FALLBACK_HANDLES = {
    kairo: "@kairo.official"
  };

  function loggedIn() {
    return typeof isLoggedIn === "function" && isLoggedIn();
  }

  // Chỉ tài khoản khách hàng mới theo dõi được; artist/admin không cần mục này.
  function canFollow() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const role = String((user && user.role) || "").toLowerCase();
    return role !== "artist" && role !== "admin";
  }

  function createArtistCardHtml(entry) {
    const artist = entry.artist;
    const id = escapeText(artist.id);
    const name = escapeText(artist.name || "Nghệ sĩ");
    const handle = escapeText(artist.handle || FALLBACK_HANDLES[String(artist.slug || "").toLowerCase()] || "");
    const genre = escapeText(artist.genre || "");
    const avatar = escapeText(encodeURI(artist.avatar || artist.cover || ""));
    const profileKey = encodeURIComponent(artist.slug || artist.id);
    const profileUrl = "artist-detail.html?artist=" + profileKey;

    return `
    <article class="suggested-artist-card" data-artist-id="${id}">
      <a class="suggested-artist__thumb" href="${profileUrl}" aria-label="Xem hồ sơ ${name}">
        ${avatar ? `<img src="${avatar}" alt="${name}" loading="lazy">` : `<div class="suggested-artist__placeholder">${escapeText((artist.name || "N").charAt(0))}</div>`}
      </a>
      <div class="suggested-artist__body">
        <h3 class="suggested-artist__name">${name}</h3>
        ${handle ? `<p class="suggested-artist__handle">${handle.startsWith("@") ? handle : "@" + handle}</p>` : ""}
        ${genre ? `<p class="suggested-artist__genre">${genre}</p>` : ""}
        <p class="suggested-artist__reason">${escapeText(entry.reason)}</p>
        <div class="suggested-artist__actions">
          <a href="${profileUrl}" class="btn btn--secondary suggested-artist__view">Xem hồ sơ</a>
          <button type="button" class="btn btn--primary suggested-artist__follow" data-follow-artist-id="${id}" aria-pressed="false">Theo dõi</button>
        </div>
      </div>
    </article>`;
  }

  function wireFollowButtons(container, onFollowed) {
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
          if (typeof onFollowed === "function") onFollowed(artistId, !wasFollowing);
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
   * Vẽ gợi ý nghệ sĩ vào container (lưới do trang quy định).
   * options: { limit, extraProducts, excludeIds, section }
   *  section: phần tử khung của trang, sẽ bị ẩn nếu không có gợi ý nào
   *           (hoặc tài khoản là artist/admin).
   * Trả về số thẻ đã vẽ, -1 nếu mục bị ẩn do vai trò tài khoản.
   */
  async function renderSuggestedArtists(container, options) {
    options = options || {};
    if (!container) return 0;
    const section = options.section || null;

    if (!canFollow()) {
      if (section) section.hidden = true;
      return -1;
    }
    if (!window.OwniverseReco) return 0;

    try {
      const entries = await OwniverseReco.recommendArtists({
        limit: options.limit || 3,
        extraProducts: options.extraProducts,
        excludeIds: options.excludeIds
      });
      container.innerHTML = entries.map(createArtistCardHtml).join("");
      wireFollowButtons(container);
      if (section) section.hidden = entries.length === 0 && !options.keepWhenEmpty;
      return entries.length;
    } catch (error) {
      console.error("Suggested artists error:", error);
      container.innerHTML = "";
      if (section && !options.keepWhenEmpty) section.hidden = true;
      return 0;
    }
  }

  window.OwniverseSuggestedArtists = {
    render: renderSuggestedArtists
  };
})();
