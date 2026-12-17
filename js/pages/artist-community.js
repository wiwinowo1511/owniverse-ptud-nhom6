const COMMUNITY_ARTISTS = {
  "1": {
    name: "KAIRO",
    fandom: "KALEO",
    genre: "Pop / R&B / Dance-pop",
    members: 12500,
    cover: "images/banners/Kairo-banner.png",
    avatar: "images/artists/Kairo-01.png",
    description: "Cộng đồng người hâm mộ chính thức của KAIRO",
    artistDescription: "KAIRO theo đuổi Pop, R&B và Dance-pop hiện đại với hình tượng trẻ trung, tinh nghịch và nguồn năng lượng tích cực.",
    fanNotices: ["Lịch hoạt động của nghệ sĩ", "Thông tin sự kiện fan", "Cập nhật mới từ Owniverse"],
    communityRules: "1. Tôn trọng tất cả thành viên trong cộng đồng\n2. Không chia sẻ nội dung vi phạm bản quyền\n3. Không spam, quảng cáo hoặc tự quảng cáo\n4. Tôn trọng quyền riêng tư của nghệ sĩ và thành viên khác\n5. Giữ gìn văn hóa thảo luận văn minh, xây dựng\n6. Tuân thủ quy định của Owniverse và pháp luật Việt Nam\n7. Báo cáo vi phạm cho quản trị viên qua mục Thông báo",
    fanPosts: [
      { author: "Thành viên KALEO", time: "2 giờ trước", text: "Mọi người đã nghe ca khúc mới của KAIRO chưa? Cùng chia sẻ cảm nhận và khoảnh khắc yêu thích nhé!", image: "images/event/kairo-streaming-party.png", likes: 24, comments: 6 },
      { author: "Thành viên KALEO", time: "5 giờ trước", text: "Cùng chuẩn bị playlist và tiếp thêm thật nhiều năng lượng cho dự án streaming của KALEO nào!", image: "images/event/kairo-shiny-paradise-fan-meeting.png", likes: 18, comments: 3 }
    ],
    pinnedNotice: "Lịch phát hành, thông tin sự kiện hoặc thông báo quan trọng từ nghệ sĩ.",
    officialNotices: ["Thông báo mới nhất", "Lịch hoạt động", "Sự kiện và phát hành"],
    artistPosts: [
      { time: "2 giờ trước", text: "Chào KALEO! Cảm ơn mọi người đã luôn đồng hành. Hẹn gặp các bạn trong những hoạt động sắp tới nhé!", image: "images/event/kairo-streaming-party.png", likes: 2400, comments: 128 },
      { time: "Hôm qua", text: "BLUEPRINT đã có mặt rồi! Mình rất mong được nghe cảm nhận của mọi người về sản phẩm lần này.", image: "images/event/kairo-blueprint-showcase.png", likes: 1860, comments: 94 },
      { time: "3 ngày trước", text: "Hẹn gặp KALEO tại Shiny Paradise Fan Meeting. Chuẩn bị thật nhiều năng lượng nhé!", image: "images/event/kairo-shiny-paradise-fan-meeting.png", likes: 3120, comments: 206 }
    ],
    artistMedia: ["images/event/kairo-blueprint-showcase.png", "images/event/kairo-shiny-paradise-fan-meeting.png"],
    products: [
      { id: 1, name: "Áo thun Signature - Kairo", price: 450000, image: "images/products/Kairo-ao-thun-01.jpg", categories: ["ao", "bo-suu-tap"] },
      { id: 4, name: "Hoodie Signature - Kairo", price: 900000, image: "images/products/Kairo-Hoodie-01.jpg", categories: ["ao", "bo-suu-tap"] },
      { id: 7, name: "Túi tote Signature - Kairo", price: 250000, image: "images/products/Kairo-tui-tote-01.png", categories: ["phu-kien", "bo-suu-tap"] },
      { id: 9, name: "Single Album First Light - Kairo", price: 350000, image: "images/products/Kairo-debut-album-01.png", categories: ["album"] },
      { id: 16, name: "Lightstick Official Kairo Ver 1", price: 1050000, image: "images/products/Kairo-lightstick-01.png", categories: ["phu-kien"] },
      { id: 21, name: "Dây đeo thẻ Lanyard Kairo Tour", price: 120000, image: "images/products/Kairo-lanyard-01.png", categories: ["phu-kien"] }
    ]
  },
  "2": {
    name: "MIRA",
    fandom: "MIEL",
    genre: "V-Pop / Dance-pop",
    members: 9800,
    cover: "images/banners/Mira-banner.png",
    avatar: "images/artists/Mira-01.png",
    description: "Cộng đồng người hâm mộ chính thức của MIRA",
    artistDescription: "MIRA mang đến màu sắc V-Pop và Dance-pop trẻ trung, ngọt ngào cùng nguồn năng lượng tích cực.",
    fanNotices: ["Lịch hoạt động của MIRA", "Thông tin sự kiện dành cho MIEL", "Tin tức mới từ Owniverse"],
    communityRules: "1. Tôn trọng tất cả thành viên trong cộng đồng\n2. Không chia sẻ nội dung vi phạm bản quyền\n3. Không spam, quảng cáo hoặc tự quảng cáo\n4. Tôn trọng quyền riêng tư của nghệ sĩ và thành viên khác\n5. Giữ gìn văn hóa thảo luận văn minh, xây dựng\n6. Tuân thủ quy định của Owniverse và pháp luật Việt Nam\n7. Báo cáo vi phạm cho quản trị viên qua mục Thông báo",
    fanPosts: [
      { author: "Thành viên MIEL", time: "1 giờ trước", text: "Giai điệu mới của MIRA nghe thật đáng yêu! Mọi người thích đoạn nào nhất?", image: "images/event/mira-streaming-party.png", likes: 31, comments: 8 },
      { author: "Thành viên MIEL", time: "4 giờ trước", text: "Cùng gửi thật nhiều tình yêu đến MIRA và tham gia dự án streaming của MIEL nhé!", image: "images/event/mira-beyond-the-stars.png", likes: 22, comments: 5 }
    ],
    pinnedNotice: "Cập nhật lịch trình, dự án âm nhạc và những thông báo mới nhất từ MIRA.",
    officialNotices: ["Thông báo từ MIRA", "Lịch hoạt động", "Sự kiện và phát hành"],
    artistPosts: [
      { time: "1 giờ trước", text: "Xin chào MIEL! Cảm ơn mọi người vì đã luôn ở bên MIRA. Gửi mọi người thật nhiều yêu thương!", image: "images/event/mira-streaming-party.png", likes: 2800, comments: 164 },
      { time: "Hôm qua", text: "Beyond the Stars luôn là một hành trình đặc biệt. Mọi người hãy chia sẻ ca khúc yêu thích nhé!", image: "images/event/mira-beyond-the-stars.png", likes: 2140, comments: 112 },
      { time: "3 ngày trước", text: "MIRA rất mong được gặp MIEL trong chương tiếp theo. Hẹn gặp mọi người thật sớm!", image: "images/event/mira-the-next-chapter.png", likes: 3650, comments: 241 }
    ],
    artistMedia: ["images/event/mira-beyond-the-stars.png", "images/event/mira-the-next-chapter.png"],
    products: [
      { id: 3, name: "Sticker họa tiết - Mira", price: 80000, image: "images/products/Mira-Sticker-01.jpg", categories: ["phu-kien"] },
      { id: 6, name: "Móc khóa Acrylic - Mira", price: 100000, image: "images/products/Mira-moc-khoa-01.jpg", categories: ["phu-kien"] },
      { id: 8, name: "Album Beyond the Star - Mira", price: 499000, image: "images/products/mira-album-01.png", categories: ["album"] },
      { id: 12, name: "Debut Single First Bloom - Mira", price: 350000, image: "images/products/Mira-debut-album-01.png", categories: ["album"] },
      { id: 17, name: "Lightstick Official Mira Star Wand", price: 980000, image: "images/products/Mira-lightstick-01.png", categories: ["phu-kien"] },
      { id: 26, name: "Pin cài áo Kim Loại Mira Badge", price: 90000, image: "images/products/Mira-pin-cai-01.png", categories: ["phu-kien"] }
    ]
  },
  "3": {
    name: "RHEA",
    fandom: "VANTA",
    genre: "Dark Pop / Hip-hop / Alternative R&B",
    members: 11200,
    cover: "images/banners/Rhea-banner.png",
    avatar: "images/artists/Rhea-01.png",
    description: "Cộng đồng người hâm mộ chính thức của RHEA",
    artistDescription: "RHEA theo đuổi Dark Pop, Hip-hop và Alternative R&B với hình tượng mạnh mẽ, sắc sảo và cá tính.",
    fanNotices: ["Lịch trình và hoạt động của RHEA", "Thông tin sự kiện dành cho VANTA", "Cập nhật từ Owniverse"],
    communityRules: "1. Tôn trọng tất cả thành viên trong cộng đồng\n2. Không chia sẻ nội dung vi phạm bản quyền\n3. Không spam, quảng cáo hoặc tự quảng cáo\n4. Tôn trọng quyền riêng tư của nghệ sĩ và thành viên khác\n5. Giữ gìn văn hóa thảo luận văn minh, xây dựng\n6. Tuân thủ quy định của Owniverse và pháp luật Việt Nam\n7. Báo cáo vi phạm cho quản trị viên qua mục Thông báo",
    fanPosts: [
      { author: "Thành viên VANTA", time: "2 giờ trước", text: "ECLIPSE đang được bật liên tục! Mọi người cùng chia sẻ khoảnh khắc yêu thích nhé.", image: "images/event/rhea-eclipse-comback-streaming-project.png", likes: 42, comments: 11 },
      { author: "Thành viên VANTA", time: "6 giờ trước", text: "Concept mới của RHEA quá cuốn. VANTA đã sẵn sàng cho showcase chưa?", image: "images/event/rhea-eclipse-showcase.png", likes: 35, comments: 9 }
    ],
    pinnedNotice: "Theo dõi các lịch trình, dự án âm nhạc và thông báo chính thức của RHEA.",
    officialNotices: ["Thông báo chính thức", "Lịch hoạt động", "Sự kiện và phát hành"],
    artistPosts: [
      { time: "2 giờ trước", text: "Chào VANTA! ECLIPSE là một dự án rất đặc biệt với mình. Cảm ơn mọi người đã luôn lắng nghe.", image: "images/event/rhea-eclipse-comback-streaming-project.png", likes: 4200, comments: 318 },
      { time: "Hôm qua", text: "Hẹn gặp VANTA tại showcase sắp tới. Cùng khám phá thế giới của ECLIPSE nhé.", image: "images/event/rhea-eclipse-showcase.png", likes: 3380, comments: 225 },
      { time: "3 ngày trước", text: "Cảm ơn vì đã cùng mình bước ra OUT OF FRAME. Mình luôn trân trọng từng khoảnh khắc bên VANTA.", image: "images/event/rhea-out-of-frame.png", likes: 3970, comments: 284 }
    ],
    artistMedia: ["images/event/rhea-eclipse-showcase.png", "images/event/rhea-out-of-frame.png"],
    products: [
      { id: 2, name: "Album After Dark - Rhea", price: 549000, image: "images/products/rhea-album-01.png", categories: ["album"] },
      { id: 5, name: "Áo thun Vanta Club", price: 600000, image: "images/products/rhea-ao-thun-01.png", categories: ["ao", "bo-suu-tap"] },
      { id: 14, name: "1st Mini Album OUT OF FRAME - Rhea", price: 520000, image: "images/products/Rhea-mini-album-01.png", categories: ["album"] },
      { id: 15, name: "Special Album ECLIPSE - Rhea", price: 520000, image: "images/products/Rhea-special-album-01.png", categories: ["album"] },
      { id: 18, name: "Lightstick Official Rhea Eclipse Torch", price: 1020000, image: "images/products/Rhea-lightstick-01.png", categories: ["phu-kien"] },
      { id: 27, name: "Túi đeo chéo Mini Crossbody Rhea", price: 380000, image: "images/products/Rhea-tui-deo-cheo-01.png", categories: ["phu-kien", "bo-suu-tap"] }
    ]
  }
};

function communityApiField(item, field) {
  if (!item || typeof item !== "object") {
    return undefined;
  }

  const key = Object.keys(item).find(
    key => key.toLowerCase() === field.toLowerCase()
  );

  return key === undefined ? undefined : item[key];
}

function normalizeCommunityText(value) {
  return String(value || "")
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function formatCommunityPrice(value) {
  return new Intl.NumberFormat("vi-VN").format(value) + "đ";
}

function createProductCard(product) {
  const article = document.createElement("article");
  article.className = "community-product-card";

  const imageLink = document.createElement("a");
  imageLink.className = "community-product-image-link";
  imageLink.href = "product-detail.html?id=" + encodeURIComponent(product.id);
  imageLink.setAttribute("aria-label", "Xem chi tiết " + product.name);

  const image = document.createElement("img");
  image.className = "community-product-image";
  image.src = product.image;
  image.alt = product.name;
  image.loading = "lazy";
  image.addEventListener("error", function () {
    if (product.fallbackImage && image.src !== new URL(product.fallbackImage, document.baseURI).href) {
      image.src = product.fallbackImage;
      return;
    }
    image.hidden = true;
  });
  imageLink.appendChild(image);

  const title = document.createElement("h3");
  title.className = "community-product-title";
  title.textContent = product.name;

  const price = document.createElement("p");
  price.className = "community-product-price";
  price.textContent = formatCommunityPrice(product.price);

  const meta = document.createElement("div");
  meta.className = "community-product-meta";
  const stock = document.createElement("span");
  stock.className = "community-product-stock";
  stock.textContent = Number.isFinite(product.stock)
    ? (product.stock > 0 ? "Còn hàng" : "Hết hàng")
    : "Chưa rõ tồn kho";

  const details = document.createElement("a");
  details.className = "community-product-details";
  details.href = imageLink.href;
  details.textContent = "Xem chi tiết";
  details.setAttribute("aria-label", "Xem chi tiết sản phẩm " + product.name);
  meta.append(stock, details);

  article.append(imageLink, title, price, meta);
  return article;
}

function initCommunityTabs() {
  const tabs = Array.from(document.querySelectorAll(".community-tab"));
  const panels = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute("aria-controls"));
  });

  function activateTab(tab, moveFocus) {
    tabs.forEach(function (item) {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      item.classList.toggle("is-active", selected);
      const panel = document.getElementById(item.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab, false);
    });

    tab.addEventListener("keydown", function (event) {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      activateTab(tabs[nextIndex], true);
    });
  });

  const activeTab = tabs.find(function (tab) {
    return tab.getAttribute("aria-selected") === "true";
  });
  if (activeTab) activateTab(activeTab, false);
}

let communityMembershipState = { communityId: null, artistId: null, isMember: false, memberCount: 0 };
let isFanCustomer = false;
let communityCurrentUserId = null;

function canFanInteract() {
  return isFanCustomer &&
    communityMembershipState.isMember;
}

async function loadFanPermission() {
  isFanCustomer = false;
  communityCurrentUserId = null;

  try {
    if (!isLoggedIn()) return;

    const user = await apiRequest(
      "/api/auth/me",
      { auth: true }
    );

    const role =
      user?.role ??
      user?.Role ??
      user?.user?.role;

    isFanCustomer =
      String(role || "").toLowerCase() === "customer";
    if (isFanCustomer) {
      const userId = Number(communityApiField(user, "id"));
      communityCurrentUserId = Number.isSafeInteger(userId) && userId > 0
        ? userId
        : null;
    }

  } catch (error) {
    console.warn(
      "Không thể xác định quyền Fan:",
      error.message
    );
  } finally {
    updateCommunityInteractionAccess();
  }
}

function updateCommunityInteractionAccess() {

  const allowed = canFanInteract();

  document.querySelectorAll(".post-like-button")
    .forEach(function (button) {
      button.disabled = !allowed;
    });

  document.querySelectorAll(".post-comment-form")
    .forEach(function (form) {
      form.hidden = !allowed;
    });

  const composer = document.getElementById(
    "fan-composer"
  );

  if (composer) {
    composer.hidden = !allowed;
  }
}

function mapApiCommunityPost(row, artist, isOfficial) {
  const field = function (key) { return row[key] ?? row[key.charAt(0).toUpperCase() + key.slice(1)]; };
  const media = field("media");
  const firstMedia = Array.isArray(media) ? media[0] : null;
  const mediaField = function (key) { return firstMedia && (firstMedia[key] ?? firstMedia[key.charAt(0).toUpperCase() + key.slice(1)]); };
  return {
    apiPostId: field("postId"),
    authorId: Number(field("authorId")) || null,
    author: field("authorName") || "Thành viên " + artist.fandom,
    time: field("createdAt") ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(field("createdAt"))) : "",
    text: field("content") || "",
    image: mediaField("mediaUrl") || "",
    mediaType: String(mediaField("mediaType") || "").toLowerCase(),
    media: Array.isArray(media) ? media.map(function (item) {
      return {
        mediaType: item.mediaType ?? item.MediaType,
        mediaUrl: item.mediaUrl ?? item.MediaUrl
      };
    }) : [],
    likes: Number(field("likeCount")) || 0,
    comments: Number(field("commentCount")) || 0,
    likedByMe: Boolean(field("likedByMe")),
    isOfficial: isOfficial
  };
}

async function loadCommunityFeed(section, artist, list) {
  if (!list || !communityMembershipState.communityId) return [];
  const rows = await apiRequest("/api/communities/" + encodeURIComponent(communityMembershipState.communityId) + "/posts?section=" + encodeURIComponent(section) + "&limit=20&offset=0", { auth: true });
  if (!Array.isArray(rows)) throw new Error("Du lieu bai viet khong hop le.");
  const mapped = rows.map(row => mapApiCommunityPost(row, artist, section === "Artist"));
  list.replaceChildren();
  mapped.forEach(post => list.appendChild(createCommunityPost(post, artist, section === "Artist")));
  return mapped;
}

function initCommunityJoin(artist, state) {
  const button = document.getElementById("community-join");
  const count = document.getElementById("community-member-count");
  if (!button || !count) return;

  function render() {
    button.disabled = !state.communityId;
    button.setAttribute("aria-pressed", String(state.isMember));
    button.classList.toggle("is-joined", state.isMember);
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = state.isMember ? "✓" : "+";
    button.replaceChildren(icon, document.createTextNode(state.isMember ? " Đã tham gia" : " Tham gia cộng đồng"));
    const formattedCount =
      new Intl.NumberFormat("vi-VN")
        .format(state.memberCount);

    count.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="7" r="4"/>
        <path d="M2 21v-2a7 7 0 0 1 14 0v2"/>
        <path d="M17 4a4 4 0 0 1 0 8"/>
        <path d="M22 21v-2a7 7 0 0 0-4-6"/>
    </svg>
`;

    count.appendChild(
      document.createTextNode(
        formattedCount + " thành viên"
      )
    );

    const about = document.getElementById(
      "fan-community-about"
    );

    if (about) {
      about.textContent = artist.communityRules + "\n—\n" +
        formattedCount + " thành viên đang cùng đồng hành với " +
        artist.fandom + ".";
    }
    communityMembershipState = state;
    updateCommunityInteractionAccess();
  }

  async function refreshFromSql() {
    const [allCommunities, joinedCommunities] = await Promise.all([
      apiRequest("/api/communities", { auth: true }),
      apiRequest("/api/users/me/communities", { auth: true })
    ]);
    const row = (Array.isArray(allCommunities) ? allCommunities : [])
      .find(item => Number(communityApiField(item, "id")) === Number(state.communityId));
    const joined = Array.isArray(joinedCommunities) && joinedCommunities
      .some(item => Number(communityApiField(item, "communityId")) === Number(state.communityId));
    if (row) state.memberCount = Number(communityApiField(row, "memberCount")) || 0;
    state.isMember = joined;
    render();
  }

  button.addEventListener("click", async function () {
    button.disabled = true;
    try {
      await apiRequest("/api/communities/" + state.communityId + (state.isMember ? "/leave" : "/join"), {
        method: state.isMember ? "DELETE" : "POST",
        auth: true
      });
      await refreshFromSql();
      window.localStorage.setItem("owniverse_community_membership_updated", String(Date.now()));
      window.dispatchEvent(new Event("owniverse:community-membership-updated"));
    } catch (error) {
      window.alert(error.message || "Không thể cập nhật trạng thái tham gia.");
    } finally {
      button.disabled = !state.communityId;
    }
  });
  window.addEventListener("storage", function (event) {
    if (event.key === "owniverse_community_membership_updated") refreshFromSql().catch(console.error);
  });
  render();
}

async function initCommunityShop(artist, artistId) {
  const grid = document.getElementById("shop-product-grid");
  const input = document.getElementById("product-search");
  const form = document.getElementById("shop-search-form");
  const sort = document.getElementById("shop-sort");
  const count = document.getElementById("shop-results-count");
  const empty = document.getElementById("shop-empty-state");
  const chips = Array.from(document.querySelectorAll(".category-chip"));
  if (!grid || !input || !form || !sort || !count || !empty) return;

  let activeCategory = "all";
  let allProducts = [];
  let loadFailed = false;
  count.textContent = "Đang tải sản phẩm…";
  try {
    const products = await apiRequest("/api/products?artistId=" + encodeURIComponent(artistId));
    if (!Array.isArray(products)) throw new Error("Dữ liệu danh mục không hợp lệ");
    allProducts = products.map(function (product) {
      const categories = Array.isArray(product.categories) ? product.categories : [];
      const category = product.categorySlug || product.categoryName || product.category || "";
      const tags = [...categories, category].map(function (value) {
        return normalizeCommunityText(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      });
      // Keep existing presentation tags when the catalog contains the same named item.
      const known = artist.products.find(function (item) {
        return normalizeCommunityText(item.name) === normalizeCommunityText(product.name);
      });
      if (known) tags.push(...known.categories);
      if (tags.some(tag => /^(ao|ao-thun|hoodie|clothing|apparel)/.test(tag))) tags.push("ao");
      if (tags.some(tag => /^(phu-kien|accessor|lightstick|tui|moc-khoa|sticker|pin-cai)/.test(tag))) tags.push("phu-kien");
      if (tags.some(tag => /^(album|dia|cd|music)/.test(tag))) tags.push("album");
      const apiCatalogId = Number(
        communityApiField(product, "catalogId") ??
        communityApiField(product, "catalogID") ??
        0
      );
      const catalogProduct = getProductById(apiCatalogId) ||
        PRODUCTS.find(function (item) {
          return normalizeCommunityText(item.name) === normalizeCommunityText(product.name);
        });
      const catalogId = catalogProduct?.id ?? known?.id ?? apiCatalogId;
      const catalogImage = catalogProduct?.image || known?.image || "";
      const apiImage = product.image || "";
      return {
        id: catalogId,
        name: catalogProduct?.name || known?.name || product.name,
        price: Number(product.price),
        image: catalogImage || apiImage,
        fallbackImage: catalogImage && apiImage !== catalogImage ? apiImage : "",
        stock: product.stock == null ? NaN : Number(product.stock),
        categories: [...new Set(tags)]
      };
    }).filter(function (product) {
      return Number.isInteger(product.id) && product.id > 0 && product.name && Number.isFinite(product.price);
    });
  } catch (error) {
    console.error("Không thể tải sản phẩm cộng đồng:", error);
    loadFailed = true;
  }

  function render() {
    const query = normalizeCommunityText(input.value);
    let products = allProducts.filter(function (product) {
      const matchesQuery = normalizeCommunityText(product.name).includes(query);
      const matchesCategory = activeCategory === "all" || product.categories.includes(activeCategory);
      return matchesQuery && matchesCategory;
    });

    if (sort.value === "price-low") products.sort(function (a, b) { return a.price - b.price; });
    else if (sort.value === "price-high") products.sort(function (a, b) { return b.price - a.price; });
    else if (sort.value === "name") products.sort(function (a, b) { return a.name.localeCompare(b.name, "vi"); });

    grid.replaceChildren.apply(grid, products.map(createProductCard));
    count.textContent = loadFailed ? "Không thể tải sản phẩm" : "Hiển thị " + products.length + " sản phẩm";
    empty.hidden = products.length > 0;
    if (loadFailed) empty.textContent = "Không thể tải danh mục sản phẩm. Vui lòng tải lại trang.";
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeCategory = chip.dataset.category || "all";
      chips.forEach(function (item) {
        const selected = item === chip;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      render();
    });
  });

  input.addEventListener("input", render);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    render();
  });
  sort.addEventListener("change", render);
  render();
}

const COMMUNITY_POST_ICONS = {
  heart: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7
            l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1
            L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>
        </svg>`,

  comment: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5
            H4l1.8-4.5A8.5 8.5 0 1 1 21 11.5Z"/>
        </svg>`,

  share: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="18" cy="5" r="3"/>
            <circle cx="6" cy="12" r="3"/>
            <circle cx="18" cy="19" r="3"/>
            <path d="m8.7 10.5 6.6-4
                     M8.7 13.5l6.6 4"/>
        </svg>`
};

function renderPostAction(button, iconName, label, count) {

  button.innerHTML = COMMUNITY_POST_ICONS[iconName];

  const iconOnly = iconName === "heart" || iconName === "comment";
  button.setAttribute(
    "aria-label",
    label + (Number.isFinite(count) ? " (" + count.toLocaleString("vi-VN") + ")" : "")
  );

  if (!iconOnly) {
    const text = document.createElement("span");
    text.className = "post-action-label";
    text.textContent = label;
    button.appendChild(text);
  }

  if (Number.isFinite(count)) {

    const counter = document.createElement("span");

    counter.className = "post-action-count";

    counter.textContent =
      "(" + count.toLocaleString("vi-VN") + ")";

    button.appendChild(counter);
  }
}

function openCommunityImage(src, alt) {
  let dialog = document.querySelector(".community-image-viewer");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.className = "community-image-viewer";
    dialog.setAttribute("aria-label", "Xem ảnh bài viết");

    const closeButton = document.createElement("button");
    closeButton.className = "community-image-viewer__close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Đóng ảnh");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", function () {
      dialog.close();
    });

    const image = document.createElement("img");
    image.className = "community-image-viewer__image";

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.append(closeButton, image);
    document.body.appendChild(dialog);
  }

  const image = dialog.querySelector(".community-image-viewer__image");
  image.src = src;
  image.alt = alt;
  if (!dialog.open) dialog.showModal();
}

function createCommunityPost(post, artist, isOfficial) {
  const article = document.createElement("article");
  article.className = "community-post" + (isOfficial ? " community-post--official" : "");

  const header = document.createElement("div");
  header.className = "community-post-header";
  const avatar = document.createElement("img");
  avatar.className = "feed-avatar";
  avatar.src = isOfficial ? artist.avatar : "images/avatar/default.jpg";
  avatar.alt = "";

  const authorBlock = document.createElement("div");
  authorBlock.className = "community-post-author";
  const authorLine = document.createElement("div");
  authorLine.className = "community-post-author-line";
  const author = document.createElement("strong");
  author.textContent = isOfficial ? artist.name : post.author;
  authorLine.appendChild(author);
  if (isOfficial) {
    const verified = document.createElement("span");
    verified.className = "verified-badge";
    verified.textContent = "✓ Tài khoản nghệ sĩ";
    authorLine.appendChild(verified);
  }
  const timestamp = document.createElement("span");
  timestamp.className = "community-post-time";
  timestamp.textContent = "· " + post.time;
  authorLine.appendChild(timestamp);
  authorBlock.appendChild(authorLine);
  header.append(avatar, authorBlock);

  if (!isOfficial && post.apiPostId && post.authorId === communityCurrentUserId) {
    const menu = document.createElement("details");
    menu.className = "community-post-owner-menu";
    const trigger = document.createElement("summary");
    trigger.textContent = "•••";
    trigger.setAttribute("aria-label", "Thao tác bài viết");
    const menuItems = document.createElement("div");
    menuItems.className = "community-post-owner-menu-items";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Chỉnh sửa";
    editButton.addEventListener("click", async function () {
      menu.open = false;
      const updatedContent = window.prompt("Chỉnh sửa nội dung bài viết:", post.text);
      if (updatedContent === null) return;
      const content = updatedContent.trim();
      if (content.length > 5000) {
        window.alert("Nội dung bài viết tối đa 5000 ký tự.");
        return;
      }
      if (!content && post.media.length === 0) {
        window.alert("Bài viết cần có nội dung hoặc hình ảnh.");
        return;
      }

      editButton.disabled = true;
      try {
        await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId), {
          method: "PUT",
          auth: true,
          body: { content: content, media: post.media }
        });
        post.text = content;
        body.textContent = content;
        body.hidden = !content;
      } catch (error) {
        window.alert(error.message || "Không thể cập nhật bài viết.");
      } finally {
        editButton.disabled = false;
      }
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Xóa bài viết";
    deleteButton.addEventListener("click", async function () {
      menu.open = false;
      if (!window.confirm("Bạn có chắc muốn xóa bài viết này?")) return;

      deleteButton.disabled = true;
      try {
        await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId), {
          method: "DELETE",
          auth: true
        });
        article.remove();
      } catch (error) {
        window.alert(error.message || "Không thể xóa bài viết.");
      } finally {
        deleteButton.disabled = false;
      }
    });

    menuItems.append(editButton, deleteButton);
    menu.append(trigger, menuItems);
    header.appendChild(menu);
  }

  const body = document.createElement("p");
  body.className = "community-post-text";
  body.textContent = post.text;
  article.append(header, body);

  if (post.image) {
    const isVideo = post.mediaType === "video";
    const media = document.createElement(isVideo ? "video" : "img");
    media.className = "community-post-media";
    media.src = post.image;
    if (isVideo) {
      media.controls = true;
      media.preload = "metadata";
      media.setAttribute("aria-label", "Video bài đăng của " + (isOfficial ? artist.name : post.author));
    } else {
      media.alt = "Hình ảnh bài đăng của " + (isOfficial ? artist.name : post.author);
      media.loading = "lazy";
      const imageTrigger = document.createElement("button");
      imageTrigger.className = "community-post-image-trigger";
      imageTrigger.type = "button";
      imageTrigger.setAttribute("aria-label", "Phóng to ảnh bài viết");
      imageTrigger.addEventListener("click", function () {
        openCommunityImage(media.currentSrc || media.src, media.alt);
      });
      imageTrigger.appendChild(media);
      article.appendChild(imageTrigger);
    }
    if (isVideo) article.appendChild(media);
  }

  const actions = document.createElement("div");
  actions.className = "community-post-actions";
  const likeButton = document.createElement("button");
  likeButton.className = "post-action post-like-button";
  likeButton.type = "button";
  likeButton.disabled = !canFanInteract() || Boolean(post.isDemo);
  likeButton.setAttribute("aria-pressed", String(Boolean(post.likedByMe)));
  likeButton.classList.toggle("is-liked", Boolean(post.likedByMe));
  let likes = Number(post.likes) || 0;
  renderPostAction(
    likeButton,
    "heart",
    post.likedByMe ? "Đã thích" : "Thích",
    likes
  );
  likeButton.addEventListener("click", async function () {
    if (!canFanInteract()) return;
    const liked = likeButton.getAttribute("aria-pressed") !== "true";
    if (!post.apiPostId || post.isDemo) return;
    likeButton.disabled = true;
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId) + "/like", {
        method: liked ? "POST" : "DELETE",
        auth: true
      });
      post.likedByMe = liked;
      likeButton.setAttribute("aria-pressed", String(liked));
      likeButton.classList.toggle("is-liked", liked);
      likes = Math.max(0, likes + (liked ? 1 : -1));
      renderPostAction(
        likeButton,
        "heart",
        liked ? "Đã thích" : "Thích",
        likes
      );
    } catch (error) {
      window.alert(error.message || "Không thể cập nhật lượt thích.");
    } finally {
      likeButton.disabled = !canFanInteract() || Boolean(post.isDemo);
    }
  });

  const commentButton = document.createElement("button");
  commentButton.className = "post-action";
  commentButton.type = "button";
  renderPostAction(
    commentButton,
    "comment",
    "Bình luận",
    Number(post.comments) || 0
  );
  const shareButton = document.createElement("button");
  shareButton.className = "post-action";
  shareButton.type = "button";
  renderPostAction(
    shareButton,
    "share",
    "Chia sẻ"
  );
  actions.append(likeButton, commentButton, shareButton);
  article.appendChild(actions);

  const commentsArea = document.createElement("div");
  commentsArea.className = "community-post-comments";
  commentsArea.hidden = true;
  const commentForm = document.createElement("form");
  commentForm.className = "post-comment-form";
  commentForm.hidden = !canFanInteract();
  const commentInput = document.createElement("label");
  commentInput.className = "visually-hidden";
  const inputId = "post-comment-" + Math.random().toString(36).slice(2, 10);
  commentInput.htmlFor = inputId;
  commentInput.textContent = "Viết bình luận";
  const commentField = document.createElement("input");
  commentField.id = inputId;
  commentField.type = "text";
  commentField.maxLength = 240;
  commentField.placeholder = "Viết bình luận...";
  commentField.required = true;
  const commentSubmit = document.createElement("button");
  commentSubmit.type = "submit";
  commentSubmit.textContent = "Gửi";
  commentForm.append(commentInput, commentField, commentSubmit);
  const commentsList = document.createElement("ul");
  commentsList.className = "post-comments-list";
  async function loadComments() {
    if (!post.apiPostId || post.isDemo) return;
    commentsList.replaceChildren();
    try {
      const comments = await apiRequest(
        "/api/posts/" + encodeURIComponent(post.apiPostId) + "/comments?limit=50&offset=0",
        { auth: true }
      );
      if (!Array.isArray(comments)) throw new Error("Dữ liệu bình luận không hợp lệ.");
      comments.forEach(function (comment) {
        const item = document.createElement("li");
        const name = document.createElement("strong");
        name.textContent = String(communityApiField(comment, "authorName") || "Thành viên");
        item.append(name, document.createTextNode(" " + String(communityApiField(comment, "content") || "")));
        commentsList.appendChild(item);
      });
      commentsList.dataset.loaded = "true";
      post.comments = comments.length;
      renderPostAction(
        commentButton,
        "comment",
        "Bình luận",
        comments.length
      );
      if (comments.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "Chưa có bình luận.";
        commentsList.appendChild(empty);
      }
    } catch (error) {
      const item = document.createElement("li");
      item.textContent = error.message || "Không thể tải bình luận.";
      commentsList.appendChild(item);
      commentsList.dataset.loaded = "";
    }
  }
  commentForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!canFanInteract()) return;
    const value = commentField.value.trim();
    if (!value || !post.apiPostId || post.isDemo) return;
    const submit = commentForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId) + "/comments", {
        method: "POST",
        auth: true,
        body: { content: value, parentCommentId: null }
      });
      commentField.value = "";
      await loadComments();
      commentField.focus();
    } catch (error) {
      window.alert(error.message || "Không thể gửi bình luận.");
    } finally {
      submit.disabled = false;
    }
  });
  commentsArea.append(commentForm, commentsList);
  article.appendChild(commentsArea);

  commentButton.addEventListener("click", function () {
    commentsArea.hidden = !commentsArea.hidden;
    if (!commentsArea.hidden) {
      commentField.focus();
      if (!commentsList.dataset.loaded) loadComments();
    }
  });

  let shareResetTimer;
  shareButton.addEventListener("click", async function () {
    const shareData = { title: artist.fandom + " Community", text: post.text, url: window.location.href };
    clearTimeout(shareResetTimer);
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        if (post.apiPostId) await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId) + "/share", { method: "POST", auth: true });
        renderPostAction(shareButton, "share", "Đã chia sẻ");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        if (post.apiPostId) await apiRequest("/api/posts/" + encodeURIComponent(post.apiPostId) + "/share", { method: "POST", auth: true });
        renderPostAction(shareButton, "share", "Đã sao chép liên kết");
      } else {
        renderPostAction(shareButton, "share", "Hãy sao chép liên kết trên thanh địa chỉ");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Không thể chia sẻ bài đăng:", error);
        renderPostAction(shareButton, "share", "Không thể chia sẻ lúc này");
      }
    } finally {
      shareResetTimer = window.setTimeout(function () {
        renderPostAction(shareButton, "share", "Chia sẻ");
      }, 2000);
    }
  });

  return article;
}

function appendCommunityList(list, items) {
  list.replaceChildren();
  items.forEach(function (item) {
    const entry = document.createElement("li");
    entry.textContent = item;
    list.appendChild(entry);
  });
}

function initFanCommunity(artist) {
  const postList = document.getElementById("fan-post-list");
  const composer = document.getElementById("fan-composer");
  const textInput = document.getElementById("fan-post-text");
  const fileInput = document.getElementById("fan-post-image");
  const preview = document.getElementById("fan-image-preview");
  const uploadName = document.getElementById("fan-upload-name");
  if (!postList || !composer || !textInput || !fileInput || !preview || !uploadName) return;

  document.getElementById("fan-composer-avatar").src = artist.avatar;
  document.getElementById("fan-composer-avatar").alt = "Ảnh đại diện cộng đồng " + artist.fandom;
  document.getElementById("fan-post-text").placeholder = "Bạn muốn chia sẻ điều gì với " + artist.fandom + "?";
  appendCommunityList(document.getElementById("fan-notice-list"), artist.fanNotices);
  postList.textContent = "Đang tải bài viết cộng đồng…";
  loadCommunityFeed("Fan", artist, postList).then(function (posts) {
    if (!posts.length) postList.textContent = "Chưa có bài viết cộng đồng.";
  }).catch(function () { postList.textContent = "Không thể tải bài viết cộng đồng."; });

  let imageUrl = "";
  let mediaType = "";
  function clearPreview() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = "";
    mediaType = "";
    preview.replaceChildren();
    preview.hidden = true;
    uploadName.textContent = "";
  }

  fileInput.addEventListener("change", function () {
    clearPreview();
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      fileInput.value = "";
      uploadName.textContent = "Hiện chỉ hỗ trợ tải hình ảnh lên.";
      return;
    }
    const isVideo = false;
    const maxFileSize = 5 * 1024 * 1024;
    if (file.size > maxFileSize) {
      fileInput.value = "";
      uploadName.textContent = "Ảnh cần có dung lượng tối đa 5 MB.";
      return;
    }
    imageUrl = URL.createObjectURL(file);
    mediaType = isVideo ? "video" : "image";
    const media = document.createElement(isVideo ? "video" : "img");
    media.src = imageUrl;
    if (isVideo) {
      media.controls = true;
      media.preload = "metadata";
      media.setAttribute("aria-label", "Video xem trước bài đăng");
    } else {
      media.alt = "Ảnh xem trước bài đăng";
    }
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "fan-preview-delete";
    deleteButton.setAttribute("aria-label", "Xóa ảnh/video đã chọn");
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", function () {
      clearPreview();
      fileInput.value = "";
    });
    preview.append(media, deleteButton);
    preview.hidden = false;
    uploadName.textContent = file.name;
  });

  composer.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!canFanInteract()) return;
    const text = textInput.value.trim();
    if (!text && !fileInput.files?.[0]) {
      uploadName.textContent = "Nhập nội dung hoặc đính kèm ảnh/video trước khi đăng.";
      textInput.focus();
      return;
    }
    const submit = composer.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      let media = [];
      const file = fileInput.files && fileInput.files[0];
      if (file) {
        const uploaded = await uploadArtistImage(file);
        media = [{ mediaType: "Image", mediaUrl: uploaded.url }];
      }
      await apiRequest("/api/communities/" + encodeURIComponent(communityMembershipState.communityId) + "/posts", {
        method: "POST", auth: true, body: { section: "Fan", content: text, media: media }
      });
      await loadCommunityFeed("Fan", artist, postList);
    } catch (error) {
      uploadName.textContent = error.message || "Không thể đăng bài.";
      return;
    } finally { submit.disabled = false; }
    textInput.value = "";
    fileInput.value = "";
    imageUrl = "";
    mediaType = "";
    preview.replaceChildren();
    preview.hidden = true;
    uploadName.textContent = "";
  });
}

function initArtistCommunityFeed(artist) {
  const postList = document.getElementById("artist-post-list");
  const loadMore = document.getElementById("load-more-artist-posts");
  if (!postList || !loadMore) return;

  document.getElementById("artist-posts-title").textContent = "BÀI ĐĂNG TỪ " + artist.name;
  document.getElementById("artist-posts-description").textContent = "Những cập nhật và nội dung được đăng bởi " + artist.name + " hoặc tài khoản chính thức.";
  document.getElementById("artist-pinned-notice").textContent = artist.pinnedNotice;
  appendCommunityList(document.getElementById("artist-notice-list"), artist.officialNotices);

  postList.textContent = "Đang tải bài viết nghệ sĩ…";
  loadCommunityFeed("Artist", artist, postList).then(function (posts) {
    if (!posts.length) postList.textContent = "Nghệ sĩ chưa đăng bài viết nào.";
    loadMore.hidden = true;
  }).catch(function () { postList.textContent = "Không thể tải bài viết nghệ sĩ."; loadMore.hidden = true; });

  const mediaGrid = document.getElementById("artist-media-grid");
  artist.artistMedia.forEach(function (src, index) {
    const link = document.createElement("a");
    link.className = "artist-media-item";
    link.href = src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "Mở hình ảnh " + (index + 1) + " của " + artist.name);
    const image = document.createElement("img");
    image.src = src;
    image.alt = "Khoảnh khắc của " + artist.name;
    image.loading = "lazy";
    link.appendChild(image);
    mediaGrid.appendChild(link);
  });
}

async function initArtistCommunity() {
  const requestedId = new URLSearchParams(window.location.search).get("id");
  if (!requestedId) {
    window.location.replace("community.html");
    return;
  }
  let artist = COMMUNITY_ARTISTS[requestedId];
  const main = document.querySelector(".artist-community-page");

  if (!artist) {
    document.title = "Không tìm thấy cộng đồng | OWNIVERSE";
    if (main) {
      main.innerHTML = '<section class="community-not-found" role="alert"><h1>Không tìm thấy cộng đồng</h1><p>Đường dẫn không hợp lệ. Hãy chọn một cộng đồng nghệ sĩ để tiếp tục.</p><a href="community.html">Quay lại cộng đồng</a></section>';
    }
    return;
  }


  if (typeof apiRequest === "function") {
    try {
      const savedProfile = await apiRequest(
        "/api/artists/" + encodeURIComponent(requestedId)
      );

      artist = Object.assign({}, artist, {
        description: typeof savedProfile.description === "string"
          ? savedProfile.description
          : artist.description,
        avatar: savedProfile.avatar || artist.avatar,
        cover: savedProfile.cover || artist.cover
      });
    } catch (error) {
      console.error("Unable to load artist profile", error);
    }
  }

  const membership = {
    communityId: null,
    artistId: Number(requestedId),
    isMember: false,
    memberCount: 0
  };

  try {
    const allCommunities = await apiRequest("/api/communities");
    let joinedCommunities = [];
    try {
      joinedCommunities = await apiRequest("/api/users/me/communities", { auth: true });
    } catch (error) {
      console.warn("Không thể tải danh sách cộng đồng đã tham gia:", error);
    }

    const community = (Array.isArray(allCommunities) ? allCommunities : [])
      .find(item =>
        Number(communityApiField(item, "artistId")) === Number(requestedId)
      );

    if (community) {
      membership.communityId = communityApiField(community, "id");
      if (main) main.dataset.communityId = String(membership.communityId);
      membership.memberCount =
        Number(communityApiField(community, "memberCount")) || 0;
      artist.avatar = artist.avatar || communityApiField(community, "avatar");
      artist.cover = communityApiField(community, "cover") || artist.cover;
      artist.description = communityApiField(community, "description") || artist.description;

      membership.isMember = Array.isArray(joinedCommunities)
        && joinedCommunities.some(item =>
          Number(communityApiField(item, "communityId")) ===
          Number(communityApiField(community, "id"))
        );
    }
  } catch (error) {
    console.error("Unable to load SQL community membership", error);
  } finally {
    if (main) {
      main.dataset.communityLoaded = "true";
      main.dispatchEvent(new CustomEvent("community:loaded", {
        detail: { communityId: membership.communityId }
      }));
    }
  }


  const artistSlug = artist.name.toLocaleLowerCase("vi");
  document.title = artist.fandom + " Community | OWNIVERSE";

  document.getElementById("community-cover-image").src = artist.cover;
  document.getElementById("community-cover-image").alt = "Ảnh bìa cộng đồng " + artist.fandom;

  const bannerContainer = document.querySelector(".community-cover");

  if (bannerContainer && artist.cover) {
    bannerContainer.style.setProperty(
      "--community-banner",
      `url("${new URL(artist.cover, document.baseURI).href}")`
    );
  }

  document.getElementById("community-avatar").src = artist.avatar;
  document.getElementById("community-avatar").alt = "Ảnh đại diện " + artist.name;
  document.getElementById("community-name").textContent = artist.fandom + " COMMUNITY";
  document.getElementById("community-description").textContent = artist.description;
  document.getElementById("artist-profile-link").href = "artist-detail.html?artist=" + encodeURIComponent(artistSlug);
  document.getElementById("shop-title").textContent = "SHOP " + artist.name;
  document.getElementById("shop-description").textContent = "Khám phá merchandise chính thức thuộc về " + artist.name + ".";
  document.querySelector(".shop-all-link").href = "products.html?q=" + encodeURIComponent(artist.name);

  initCommunityTabs();
  initCommunityJoin(artist, membership);
  const shopPromise = initCommunityShop(artist, requestedId);
  await loadFanPermission();
  initFanCommunity(artist);
  initArtistCommunityFeed(artist);
  updateCommunityInteractionAccess();
  await shopPromise;
}

document.addEventListener("DOMContentLoaded", function () { initArtistCommunity().catch(console.error); });
