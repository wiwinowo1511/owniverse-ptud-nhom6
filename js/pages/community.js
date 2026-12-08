(function () {
  function field(row, name) {
    if (!row || typeof row !== "object") {
      return undefined;
    }

    const key = Object.keys(row).find(
      key => key.toLowerCase() === name.toLowerCase()
    );

    return key === undefined ? undefined : row[key];
  }

  const page = document.querySelector(".community-page");
  if (!page) return;

  const joinedSection = page.querySelector(".community-section[aria-labelledby='my-communities-title']");
  const discoverGrid = page.querySelector(".discover-grid");
  const joinedTemplate = joinedSection && joinedSection.querySelector(".joined-community");
  const emptyHint = joinedSection && joinedSection.querySelector(".community-empty-hint");
  const search = page.querySelector("#community-search");
  if (!joinedSection || !discoverGrid || !joinedTemplate || !emptyHint || !search) return;

  const originalJoinedCard = joinedTemplate.cloneNode(true);
  const discoverTemplates = new Map();
  Array.from(discoverGrid.querySelectorAll(".discover-card")).forEach(function (card) {
    const link = card.querySelector("a[href*='artist-community.html?id=']");
    const match = link && link.href.match(/[?&]id=(\d+)/);
    if (match) discoverTemplates.set(Number(match[1]), card.cloneNode(true));
  });
  const joinedDetails = {
    1: {
      name: originalJoinedCard.querySelector(".community-name-line h3").textContent,
      fandom: originalJoinedCard.querySelector(".community-name-line span").textContent,
      genre: originalJoinedCard.querySelector(".joined-community__info > p").textContent,
      image: originalJoinedCard.querySelector(".joined-community__avatar img").getAttribute("src")
    }
  };
  discoverTemplates.forEach(function (template, artistId) {
    joinedDetails[artistId] = {
      name: template.querySelector(".discover-card__title h3").textContent,
      fandom: template.querySelector(".discover-card__title span").textContent,
      genre: template.querySelector(".discover-card__details > p").textContent,
      image: template.querySelector(".discover-card__cover img").getAttribute("src")
    };
  });
  Object.assign(joinedDetails, {
    1: {
      name: "KAIRO",
      fandom: "KALEO",
      genre: "Pop / R&B / Dance-pop",
      image: "images/artists/Kairo-01.png",
      cover: "images/banners/Kairo-banner.png"
    },
    2: {
      name: "MIRA",
      fandom: "MIEL",
      genre: "V-Pop / Dance-pop",
      image: "images/artists/Mira-01.png",
      cover: "images/banners/Mira-banner.png"
    },
    3: {
      name: "RHEA",
      fandom: "VANTA",
      genre: "Dark Pop / Hip-hop / Alternative R&B",
      image: "images/artists/Rhea-01.png",
      cover: "images/banners/Rhea-banner.png"
    }
  });

  let communities = [];
  let joined = [];

  function communityLink(artistId) {
    return "artist-community.html?id=" + encodeURIComponent(artistId);
  }

  function displayInfo(community) {
    const artistId = Number(field(community, "artistId"));
    const known = joinedDetails[artistId] || {};

    const rawCount = field(community, "memberCount");
    const parsedCount = Number(rawCount);

    return {
      artistId,

      communityId: Number(
        field(community, "id") ??
        field(community, "communityId")
      ),

      name: known.name ||
        field(community, "artistName") ||
        field(community, "name") ||
        "Cộng đồng",

      fandom: known.fandom || "Fan Community",

      genre: known.genre ||
        field(community, "description") ||
        "",

      image: field(community, "avatar") ||
        known.image || "",

      cover: field(community, "cover") ||
        known.cover ||
        known.image || "",

      memberCount: Number.isFinite(parsedCount)
        ? Math.max(0, parsedCount)
        : 0
    };
  }

  function renderJoinedCard(community) {
    const info = displayInfo(community);
    const card = originalJoinedCard.cloneNode(true);
    const avatar = card.querySelector(".joined-community__avatar");
    const image = card.querySelector(".joined-community__avatar img");
    const links = card.querySelectorAll("a");
    const title = card.querySelector(".community-name-line h3");
    const label = card.querySelector(".community-name-line span");
    const description = card.querySelector(".joined-community__info > p");
    const badge = card.querySelector(".joined-badge");
    avatar.href = communityLink(info.artistId);
    avatar.setAttribute("aria-label", "Xem cộng đồng " + info.name);
    if (image && info.image) {
      image.src = info.image;
      image.alt = "Ảnh đại diện cộng đồng " + info.name;
    } else if (image) {
      image.alt = "Ảnh đại diện cộng đồng " + info.name;
    }
    title.textContent = info.name;
    label.textContent = info.fandom;
    description.textContent = info.genre;
    badge.hidden = false;
    if (links[1]) links[1].href = communityLink(info.artistId);
    return card;
  }


  function renderKairoDiscover(community) {

    const info = displayInfo(community);

    const card = document.createElement("article");
    card.className = "discover-card";
    card.dataset.artistId = String(info.artistId);

    // COVER

    const cover = document.createElement("a");

    cover.className = "discover-card__cover";

    cover.href = communityLink(info.artistId);

    cover.setAttribute(
      "aria-label",
      "Khám phá cộng đồng " + info.name
    );

    const image = document.createElement("img");

    image.alt = "Ảnh bìa cộng đồng " + info.name;
    image.loading = "lazy";

    const sources = [...new Set([
      info.cover,
      joinedDetails[info.artistId]?.cover,
      info.image
    ].filter(Boolean))];

    let imageIndex = 0;

    function loadNextImage() {
      if (imageIndex >= sources.length) {
        image.hidden = true;
        return;
      }

      image.src = sources[imageIndex++];
    }

    image.addEventListener("error", loadNextImage);

    loadNextImage();

    cover.appendChild(image);

    const coverLabel = document.createElement("span");

    coverLabel.className = "discover-card__cover-label";

    coverLabel.textContent = info.fandom + " COMMUNITY";

    cover.appendChild(coverLabel);

    // INFORMATION

    const details = document.createElement("div");

    details.className = "discover-card__details";

    const identity = document.createElement("div");

    identity.className = "discover-card__identity";

    const avatar = document.createElement("img");

    avatar.className = "discover-card__avatar";

    avatar.alt = "";

    avatar.loading = "lazy";

    avatar.onerror = function () {
      this.style.display = "none";
    };

    if (info.image) {
      avatar.src = info.image;
    } else {
      avatar.hidden = true;
    }

    const title = document.createElement("div");

    title.className = "discover-card__title";

    const heading = document.createElement("h3");

    heading.textContent = info.name;

    const fandom = document.createElement("span");

    fandom.textContent = info.fandom;

    title.append(heading, fandom);

    identity.append(avatar, title);

    const genre = document.createElement("p");

    genre.textContent = info.genre;

    // MEMBER COUNT

    const members = document.createElement("div");

    members.className = "discover-card__members";

    members.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="9" cy="7" r="4"/>
            <path d="M2 21v-2a7 7 0 0 1 14 0v2"/>
            <path d="M17 4a4 4 0 0 1 0 8"/>
            <path d="M22 21v-2a7 7 0 0 0-4-6"/>
        </svg>
    `;

    members.appendChild(
      document.createTextNode(
        new Intl.NumberFormat("vi-VN").format(
          info.memberCount
        ) + " thành viên"
      )
    );

    // DISCOVER BUTTON
    const link = document.createElement("a");
    link.className = "discover-card__join";
    link.href = communityLink(info.artistId);

    link.textContent = "Khám phá cộng đồng";

    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    link.appendChild(arrow);

    details.append(identity, genre, members, link);

    card.append(cover, details);
    return card;
  }

  function renderDiscoverCard(community) {
    return renderKairoDiscover(community);
  }

  function render() {
    const keyword = search.value.trim().toLocaleLowerCase("vi");
    const matches = function (community) {
      const info = displayInfo(community);
      return !keyword || [info.name, info.fandom, info.genre, community.name]
        .some(value => String(value || "").toLocaleLowerCase("vi").includes(keyword));
    };
    const joinedIds = new Set(joined.map(item => Number(field(item, "artistId"))));
    const joinedCards = joined.filter(matches).map(renderJoinedCard);
    const discoverCards = communities
      .filter(item => !joinedIds.has(Number(field(item, "artistId"))) && matches(item))
      .map(renderDiscoverCard);
    joinedTemplate.remove();
    joinedSection.querySelectorAll(".joined-community").forEach(card => card.remove());
    joinedSection.insertBefore(joinedCards[0] || document.createDocumentFragment(), emptyHint);
    joinedCards.slice(1).forEach(card => emptyHint.before(card));
    emptyHint.hidden = false;
    emptyHint.textContent = joined.length
      ? "Muốn kết nối thêm? Khám phá các cộng đồng được gợi ý bên dưới!"
      : "Bạn chưa tham gia cộng đồng nào. Hãy khám phá các cộng đồng bên dưới!";
    discoverGrid.replaceChildren(...discoverCards);
  }

  async function load() {

    const [communityRows, joinedRows] =
      await Promise.all([
        apiRequest("/api/communities", {
          auth: true
        }),

        apiRequest("/api/users/me/communities", {
          auth: true
        })
      ]);

    if (!Array.isArray(communityRows)) {
      throw new Error(
        "Dữ liệu danh sách cộng đồng không hợp lệ."
      );
    }

    if (!Array.isArray(joinedRows)) {
      throw new Error(
        "Dữ liệu cộng đồng đã tham gia không hợp lệ."
      );
    }

    communities = communityRows.filter(item => {

      const artistId = Number(
        field(item, "artistId")
      );

      const valid =
        Number.isSafeInteger(artistId) &&
        artistId > 0;

      if (!valid) {
        console.error(
          "ArtistID không hợp lệ:",
          item
        );
      }

      return valid;
    });

    const joinedIds = new Set(
      joinedRows.map(row =>
        Number(field(row, "artistId"))
      )
    );

    joined = communities.filter(item =>
      joinedIds.has(
        Number(field(item, "artistId"))
      )
    );

    render();
  }

  search.addEventListener("input", render);
  const form = page.querySelector(".community-search");
  if (form) form.addEventListener("submit", event => { event.preventDefault(); render(); });
  window.addEventListener("storage", event => {
    if (event.key === "owniverse_community_membership_updated") load().catch(console.error);
  });
  window.addEventListener("owniverse:community-membership-updated", () => load().catch(console.error));
  window.addEventListener("pageshow", event => { if (event.persisted) load().catch(console.error); });
  joinedTemplate.hidden = true;
  emptyHint.textContent = "Đang tải cộng đồng…";
  load().catch(error => {
    joinedTemplate.remove();
    emptyHint.hidden = false;
    emptyHint.textContent = error.message || "Không thể tải danh sách cộng đồng.";
  });
})();
