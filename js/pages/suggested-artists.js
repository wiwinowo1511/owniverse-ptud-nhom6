/* ==========================================================
   OWNIVERSE - Gợi ý nghệ sĩ để theo dõi (Suggested Artists)
   Gọi GET /api/artists/suggested, render thẻ nghệ sĩ kèm nút follow.
   ========================================================== */

async function loadFollowingIds() {
  if (typeof apiRequest !== "function" || typeof isLoggedIn !== "function" || !isLoggedIn()) return new Set();
  try {
    const ids = await apiRequest("/api/users/me/following", { auth: true });
    return new Set((Array.isArray(ids) ? ids : []).map(Number));
  } catch (error) {
    return new Set();
  }
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPrice(price) {
  return new Intl.NumberFormat("vi-VN").format(price) + "đ";
}

function createArtistCardHtml(artist, isFollowing) {
  const id = escapeHtml(artist.id);
  const name = escapeHtml(artist.name || "Nghệ sĩ");
  const handle = escapeHtml(artist.handle || "");
  const genre = escapeHtml(artist.genre || "");
  const avatar = escapeHtml(encodeURI(artist.avatar || artist.cover || ""));
  const pressed = isFollowing ? "true" : "false";
  const label = isFollowing ? "Đã theo dõi" : "Theo dõi";
  const cls = isFollowing ? "is-following" : "";

  return `
    <article class="suggested-artist-card" data-artist-id="${id}">
      <div class="suggested-artist__thumb">
        ${avatar ? `<img src="${avatar}" alt="${name}" loading="lazy">` : `<div class="suggested-artist__placeholder">${(name || "N").charAt(0)}</div>`}
      </div>
      <div class="suggested-artist__body">
        <h3 class="suggested-artist__name">${name}</h3>
        ${handle ? `<p class="suggested-artist__handle">@${handle}</p>` : ""}
        ${genre ? `<p class="suggested-artist__genre">${genre}</p>` : ""}
        <div class="suggested-artist__actions">
          <a href="artist-detail.html?artist=${encodeURIComponent(artist.slug || id)}" class="btn btn--secondary suggested-artist__view">Xem hồ sơ</a>
          <button type="button" class="btn btn--primary suggested-artist__follow ${cls}" data-follow-artist-id="${id}" aria-pressed="${pressed}">
            ${label}
          </button>
        </div>
      </div>
    </article>
  `;
}

async function renderSuggestedArtists(container) {
  if (!container) return;
  container.innerHTML = '<p class="suggested-artist__loading">Đang tải gợi ý nghệ sĩ...</p>';

  const followingIds = await loadFollowingIds();

  try {
    const suggested = await apiRequest("/api/artists/suggested");
    const list = Array.isArray(suggested) ? suggested : [];

    if (list.length === 0) {
      container.innerHTML = '<p class="suggested-artist__empty">Hiện chưa có gợi ý nghệ sĩ phù hợp.</p>';
      return;
    }

    container.innerHTML = list.map(function (artist) {
      return createArtistCardHtml(artist, followingIds.has(Number(artist.id)));
    }).join("");

    wireFollowButtons(container);
  } catch (error) {
    container.innerHTML = '<p class="suggested-artist__empty">Không tải được gợi ý nghệ sĩ.</p>';
    console.error("Suggested artists error:", error);
  }
}

function wireFollowButtons(container) {
  container.querySelectorAll("[data-follow-artist-id]").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
        if (typeof goToLogin === "function") goToLogin(window.location.pathname);
        return;
      }
      if (btn.disabled) return;

      const artistId = Number(btn.dataset.followArtistId);
      btn.disabled = true;

      const isFollowing = btn.classList.contains("is-following");
      const method = isFollowing ? "DELETE" : "POST";

      try {
        await apiRequest("/api/artists/" + artistId + "/follow", { method: method, auth: true });

        btn.classList.toggle("is-following", !isFollowing);
        btn.setAttribute("aria-pressed", String(!isFollowing));
        btn.textContent = !isFollowing ? "Đã theo dõi" : "Theo dõi";

        if (typeof showToast === "function") {
          showToast(!isFollowing ? "Đã theo dõi nghệ sĩ" : "Đã bỏ theo dõi nghệ sĩ");
        }
      } catch (error) {
        console.error("Follow error:", error);
        if (typeof showToast === "function") {
          showToast(error.message || "Không thể cập nhật trạng thái theo dõi.");
        }
      } finally {
        btn.disabled = false;
      }
    });
  });
}

window.OwniverseSuggestedArtists = {
  render: renderSuggestedArtists
};
