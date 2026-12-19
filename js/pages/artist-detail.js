/* =====================================================
   ARTIST DETAIL - OWNIVERSE
   Dữ liệu nghệ sĩ giờ được lấy từ API backend:
   GET /api/artists/{slug}   (ví dụ /api/artists/kairo)
   Cần nạp js/auth/auth.js trước file này (để dùng apiRequest).
   ===================================================== */

/* =====================================================
   1. HÀM HỖ TRỢ
   ===================================================== */
/* Cập nhật nội dung văn bản */

function setText(elementId, value) {
    const element = document.getElementById(elementId);
    if (element && value !== undefined && value !== null) {
        element.textContent = value;
    }
}

function safeArtistLink(value) {
    const reference = String(value || "").trim();
    if (!reference || reference === "#") return "";
    if (/^https:\/\//i.test(reference)) {
        try {
            return new URL(reference).protocol === "https:" ? reference : "";
        } catch (error) {
            return "";
        }
    }
    if (/^(\/\/|[a-z][a-z0-9+.-]*:)/i.test(reference)) return "";
    try {
        const url = new URL(reference, window.location.href);
        return url.origin === window.location.origin ? reference : "";
    } catch (error) {
        return "";
    }
}

function safeSocialLink(value) {
    const reference = String(value || "").trim();
    if (!reference) return "";
    try {
        return new URL(reference).protocol === "https:" ? reference : "";
    } catch (error) {
        return "";
    }
}
/* Cập nhật hình ảnh */

function setImage(elementId, imagePath, altText) {
    const element = document.getElementById(elementId);
    if (!element || !imagePath) return;
    element.src = imagePath;
    element.alt = altText || "";
}
/* Cập nhật liên kết */

function setLink(elementId, url) {
    const element = document.getElementById(elementId);
    if (!element) return;
    const safeUrl = safeArtistLink(url);
    if (safeUrl) {
        // Có đường dẫn: cho phép bấm
        element.href = safeUrl;
        element.removeAttribute("aria-disabled");
        element.style.pointerEvents = "auto";
        element.style.opacity = "1";
    } else {
        // Chưa có đường dẫn: vẫn hiển thị icon
        element.removeAttribute("href");
        element.setAttribute("aria-disabled", "true");
        element.style.pointerEvents = "none";
        element.style.opacity = "0.5";
    }
    // Luôn hiển thị icon
    element.hidden = false;
}
/* Cập nhật liên kết mạng xã hội */

function setSocialLink(elementId, url) {
    const element = document.getElementById(elementId);
    if (!element) return;
    // Luôn hiển thị icon
    element.hidden = false;
    const safeUrl = safeSocialLink(url);
    if (safeUrl) {
        // Có đường dẫn chính thức
        element.href = safeUrl;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        element.removeAttribute("aria-disabled");
        element.removeAttribute("tabindex");
    } else {
        // Chưa có đường dẫn: vẫn hiển thị và có thể focus
        element.removeAttribute("href");
        element.removeAttribute("target");
        element.setAttribute("aria-disabled", "true");
        element.setAttribute("tabindex", "0");
    }
}

/* =====================================================
   2. HIỂN THỊ DẤU ẤN NGHỆ THUẬT
   ===================================================== */

function renderArtistTimeline(information) {
    const container = document.getElementById("artist-information");
    if (!container) return;
    container.replaceChildren();
    // Trường hợp dữ liệu là đoạn văn bản
    if (typeof information === "string") {
        const paragraph = document.createElement("p");
        paragraph.className = "artist-timeline-text";
        paragraph.textContent = information;
        container.appendChild(paragraph);
        return;
    }
    // Trường hợp không có dữ liệu
    if (!Array.isArray(information) || information.length === 0) {
        const message = document.createElement("p");
        message.className = "artist-timeline-text";
        message.textContent =
            "Những dấu mốc nghệ thuật của nghệ sĩ sẽ được cập nhật trong thời gian tới.";
        container.appendChild(message);
        return;
    }
    // Tạo timeline
    const timeline = document.createElement("div");
    timeline.className = "artist-timeline-list";
    information.forEach(item => {
        const event = document.createElement("article");
        event.className = "artist-timeline-item";
        const marker = document.createElement("span");
        marker.className = "artist-timeline-marker";
        marker.setAttribute("aria-hidden", "true");
        const content = document.createElement("div");
        content.className = "artist-timeline-content";
        const year = document.createElement("span");
        year.className = "artist-timeline-year";
        year.textContent = item.year || "";
        const title = document.createElement("h3");
        title.className = "artist-timeline-title";
        title.textContent = item.title || "";
        const description = document.createElement("p");
        description.className = "artist-timeline-description";
        description.textContent = item.description || "";
        content.append(year, title, description);
        event.append(marker, content);
        timeline.appendChild(event);
    });
    container.appendChild(timeline);
}

/* =====================================================
   3. HIỂN THỊ HOẠT ĐỘNG ĐANG VÀ SẮP DIỄN RA
   ===================================================== */

function renderActivities(activities, artistId) {
    const container = document.getElementById("artist-activities");
    if (!container) return;
    container.replaceChildren();
    // Chưa có dữ liệu hoạt động
    if (!Array.isArray(activities) || activities.length === 0) {
        const message = document.createElement("p");
        message.className = "artist-activities-empty";
        message.textContent =
            "Các hoạt động mới nhất và lịch trình sắp tới của nghệ sĩ sẽ được cập nhật tại đây.";
        container.appendChild(message);
        return;
    }
    // Tạo từng thẻ hoạt động
    activities.forEach((activity, index) => {
        const card = document.createElement("article");
        card.className = "artist-activity-card";
        card.id = "artist-event-" + artistId + "-" + index;
        // Hình ảnh
        const imageWrap = document.createElement("div");
        imageWrap.className = "artist-activity-image-wrap";
        const image = document.createElement("img");
        image.className = "artist-activity-image";
        image.src = activity.image || "";
        image.alt = activity.title || "Hoạt động của nghệ sĩ";
        image.loading = "lazy";
        imageWrap.appendChild(image);
        // Nội dung
        const content = document.createElement("div");
        content.className = "artist-activity-content";
        // Trạng thái
        const status = document.createElement("span");
        status.className = "artist-activity-status";
        const statusConfig = {
            ongoing: {
                label: "ĐANG DIỄN RA",
                className: "is-ongoing"
            },
            upcoming: {
                label: "SẮP DIỄN RA",
                className: "is-upcoming"
            },
            ended: {
                label: "ĐÃ KẾT THÚC",
                className: "is-ended"
            }
        };
        const currentStatus =
            statusConfig[activity.status] || statusConfig.upcoming;
        status.textContent = currentStatus.label;
        status.classList.add(currentStatus.className);
        // Loại hoạt động và thời gian
        const meta = document.createElement("div");
        meta.className = "artist-activity-meta";
        const type = document.createElement("span");
        type.textContent = activity.type || "Hoạt động";
        const separator = document.createElement("span");
        separator.textContent = "•";
        separator.setAttribute("aria-hidden", "true");
        const date = document.createElement("span");
        date.textContent = activity.date || "Thời gian cập nhật sau";
        meta.append(type, separator, date);
        // Tiêu đề
        const title = document.createElement("h3");
        title.className = "artist-activity-title";
        title.textContent = activity.title || "Hoạt động mới";
        // Mô tả
        const description = document.createElement("p");
        description.className = "artist-activity-description";
        description.textContent = activity.description || "";
        content.append(status, meta, title, description);
        // Liên kết xem chi tiết (chỉ tạo khi có URL)
        const safeLink = safeArtistLink(activity.link);
        if (safeLink) {
            const link = document.createElement("a");
            link.className = "artist-activity-link";
            link.href = safeLink;
            link.textContent = "XEM CHI TIẾT ↗";
            content.appendChild(link);
        }
        card.append(imageWrap, content);
        container.appendChild(card);
    });
}

/* =====================================================
   4. HIỂN THỊ VIDEO ÂM NHẠC
   ===================================================== */

function renderMusicVideos(videos) {
    const container = document.getElementById("artist-music-videos");
    if (!container) return;
    container.replaceChildren();
    if (!videos || videos.length === 0) {
        const message = document.createElement("p");
        message.className = "artist-detail-empty";
        message.textContent = "MV của nghệ sĩ sẽ sớm được cập nhật.";
        container.appendChild(message);
        return;
    }
    videos.forEach(video => {
        const card = document.createElement("a");
        card.className = "artist-music-video-card";
        card.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.setAttribute("aria-label", `Xem MV ${video.title} trên YouTube`);
        const thumbnail = document.createElement("div");
        thumbnail.className = "artist-music-video-thumbnail";
        const image = document.createElement("img");
        image.src = `https://img.youtube.com/vi/${encodeURIComponent(video.youtubeId)}/hqdefault.jpg`;
        image.alt = video.title || "Video âm nhạc của nghệ sĩ";
        image.loading = "lazy";
        const playIcon = document.createElement("span");
        playIcon.className = "artist-music-video-play";
        playIcon.textContent = "▶";
        thumbnail.append(image, playIcon);
        const info = document.createElement("div");
        info.className = "artist-music-video-info";
        const title = document.createElement("h3");
        title.textContent = video.title || "Video âm nhạc";
        const type = document.createElement("p");
        type.textContent = video.type || "Music Video";
        info.append(title, type);
        card.append(thumbnail, info);
        container.appendChild(card);
    });
}

/* =====================================================
   5. HIỂN THỊ MERCHANDISE TỪ BACKEND
   ===================================================== */

function renderProducts(products) {
    const container = document.getElementById("artist-product-list");
    const template = document.getElementById("product-card-template");
    if (!container || !template) return;
    container.replaceChildren();
    /* Chưa có sản phẩm */
    if (!products || products.length === 0) {
        const message = document.createElement("p");
        message.className = "artist-detail-empty";
        message.textContent =
            "Bộ sưu tập merchandise chính thức của nghệ sĩ sẽ sớm được cập nhật.";
        container.appendChild(message);
        return;
    }

    /* Tạo thẻ sản phẩm */
    products.forEach(product => {
        const card = template.content.cloneNode(true);
        const image = card.querySelector(".product-card__image");
        const imageLink = card.querySelector(".product-card__image-link");
        const name = card.querySelector(".product-card__title");
        const price = card.querySelector(".product-card__price");
        const detailLink = card.querySelector(".product-card__button");
        /* Hình ảnh */
        if (image) {
            image.src = product.image || "";
            image.alt = product.name || "Sản phẩm merchandise";
        }
        /* Tên sản phẩm */
        if (name) {
            name.textContent = product.name || "";
        }
        /* Giá */
        if (price) {
            price.textContent = formatPrice(product.price);
        }
        const productUrl = getProductDetailUrl(product.id);
        if (imageLink) {
            imageLink.href = productUrl;
        }
        if (detailLink) {
            detailLink.href = productUrl;
        }
        container.appendChild(card);
    });
}

async function loadArtistProducts(artist) {
    const container = document.getElementById("artist-product-list");
    if (!container) {
        console.error("Artist detail initialization failed: product list is missing.");
        return;
    }
    container.replaceChildren();
    const status = document.createElement("p");
    status.className = "artist-detail-empty";
    status.textContent = "Đang tải merchandise...";
    status.setAttribute("role", "status");
    container.appendChild(status);

    try {
        if (!Number.isInteger(Number(artist.id)) || Number(artist.id) < 1) {
            throw new Error("Không xác định được mã nghệ sĩ để tải merchandise.");
        }
        const products = await apiRequest(
            "/api/products?artistId=" + encodeURIComponent(artist.id)
        );
        if (!Array.isArray(products)) {
            throw new Error("Dữ liệu merchandise từ máy chủ không hợp lệ.");
        }
        renderProducts(products.map(product => ({
            ...product,
            artist: product.artist || artist.name
        })));
    } catch (error) {
        container.replaceChildren();
        const message = document.createElement("p");
        message.className = "artist-detail-empty";
        message.setAttribute("role", "alert");
        message.textContent = error.message || "Không thể tải merchandise của nghệ sĩ.";
        container.appendChild(message);
    }
}

/* =====================================================
   6. HIỂN THỊ THÔNG TIN NGHỆ SĨ
   ===================================================== */

function renderArtist(artist) {
    /* Tiêu đề trình duyệt */
    document.title = `${artist.name} | Owniverse`;
    /* Breadcrumb */
    setText("artist-breadcrumb-name", artist.name);
    /* Thông tin cơ bản */
    setText("artist-name", artist.name);
    setText("artist-handle", artist.handle);
    setText("artist-genre", artist.genre);
    /* Giới thiệu ngắn */
    setText("artist-description", artist.description);
    /* Dấu ấn nghệ thuật */
    renderArtistTimeline(artist.information);
    /* Hoạt động đang diễn ra và sắp diễn ra */
    renderActivities(artist.activities, artist.id);
    /* Video âm nhạc */
    renderMusicVideos(artist.musicVideos);
    /* Ảnh bìa */
    setImage("artist-cover", artist.cover, `Ảnh bìa nghệ sĩ ${artist.name}`);
    /* Ảnh đại diện */
    setImage("artist-avatar", artist.avatar, `Ảnh đại diện nghệ sĩ ${artist.name}`);
    /* Liên kết cộng đồng */
    setLink("artist-community-link", artist.communityLink);
    /* Mạng xã hội */
    const social = artist.social || {};
    setSocialLink("artist-facebook", social.facebook);
    setSocialLink("artist-youtube", social.youtube);
    setSocialLink("artist-instagram", social.instagram);
    setSocialLink("artist-tiktok", social.tiktok);
    /* Banner quảng bá */
    const promotion = artist.promotion || {};
    setText("artist-promotion-title", promotion.title);
    setText("artist-promotion-description", promotion.description);
    setImage(
        "artist-promotion-image",
        promotion.image,
        `Merchandise chính thức của ${artist.name}`
    );
    setLink("artist-promotion-link", promotion.link);
    /* Release và Merchandise */
    loadArtistProducts(artist);

    /* Theo dõi nghệ sĩ */
    currentArtistId = artist.id;
    if (typeof initFollowArtist === "function") {
        initFollowArtist(artist);
    }

    /* Nghệ sĩ tương tự (cùng thể loại) */
    if (window.OwniverseRecoMount) {
        window.OwniverseRecoMount.similarArtists(artist.id);
    }
}

/* =====================================================
   7. THEO DÕI NGHỆ SĨ (FOLLOW ARTIST)
   ===================================================== */

let currentArtistId = null;
let isFollowing = false;
let followStateLoaded = false;

function renderFollowButton() {
    const btn = document.getElementById("artist-follow-btn");
    const label = document.querySelector(".artist-detail-follow-label");
    if (!btn) return;
    // Khách chưa đăng nhập vẫn bấm được (sẽ được chuyển tới trang đăng nhập);
    // chỉ khóa nút khi chưa tải xong trạng thái hoặc chưa biết nghệ sĩ nào.
    btn.disabled = !(followStateLoaded && currentArtistId);
    btn.classList.toggle("is-following", isFollowing);
    btn.setAttribute("aria-pressed", String(isFollowing));
    if (label) label.textContent = isFollowing ? "Đã theo dõi" : "Theo dõi";

    // Theo dõi = tham gia cộng đồng nên đổi nhãn nút cộng đồng cho khớp
    const communityLink = document.getElementById("artist-community-link");
    if (communityLink) {
        communityLink.textContent = isFollowing ? "VÀO CỘNG ĐỒNG" : "+ THAM GIA CỘNG ĐỒNG";
    }
}

async function loadFollowState() {
    if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
        followStateLoaded = true;
        renderFollowButton();
        return;
    }
    try {
        const ids = await apiRequest("/api/users/me/following", { auth: true });
        const followingIds = new Set((Array.isArray(ids) ? ids : []).map(Number));
        isFollowing = currentArtistId != null && followingIds.has(currentArtistId);
    } catch (error) {
        console.warn("Không tải được trạng thái theo dõi:", error);
    }
    followStateLoaded = true;
    renderFollowButton();
}

async function toggleFollowArtist() {
    if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
        const slug = document.querySelector('[name="artist-slug"]')?.value || "";
        if (typeof goToLogin === "function") goToLogin("artist-detail.html?artist=" + encodeURIComponent(slug));
        return;
    }
    if (!currentArtistId) return;

    const btn = document.getElementById("artist-follow-btn");
    if (btn.disabled) return;
    btn.disabled = true;

    const method = isFollowing ? "DELETE" : "POST";
    try {
        await apiRequest("/api/artists/" + currentArtistId + "/follow", { method: method, auth: true });
        isFollowing = !isFollowing;

        if (typeof showToast === "function") {
            showToast(isFollowing ? "Đã theo dõi nghệ sĩ" : "Đã bỏ theo dõi nghệ sĩ");
        }
    } catch (error) {
        console.error("Follow error:", error);
        if (error.status === 403 && typeof showAppMessage === "function") {
            showAppMessage("Chỉ tài khoản khách hàng mới có thể theo dõi nghệ sĩ.", { type: "warning" });
        } else if (typeof showToast === "function") {
            showToast(error.message || "Không thể cập nhật trạng thái theo dõi.");
        }
    } finally {
        renderFollowButton();
    }
}

function initFollowArtist(artist) {
    const btn = document.getElementById("artist-follow-btn");
    if (!btn) return;

    // Chỉ tài khoản khách hàng được follow: ẩn nút với artist và admin (backend trả 403)
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const role = String((currentUser && currentUser.role) || "").toLowerCase();
    if (role === "artist" || role === "admin") {
        btn.hidden = true;
        return;
    }

    btn.hidden = false;
    renderFollowButton();

    if (typeof isLoggedIn === "function" && isLoggedIn()) {
        loadFollowState();
    } else {
        followStateLoaded = true;
        renderFollowButton();
    }

    btn.onclick = toggleFollowArtist;
}


function showArtistError(message) {
    document.title = "Không tìm thấy nghệ sĩ | Owniverse";
    const main = document.querySelector(".artist-detail-page");
    if (!main) return;
    main.innerHTML = `
        <section class="artist-detail-intro container">
            <h1 class="artist-detail-page-title">
                KHÔNG TÌM THẤY NGHỆ SĨ
            </h1>
            <p class="artist-detail-page-desc" id="artist-error-message"></p>
            <a href="artist.html" class="back-to-artists">
                ← Quay lại danh sách nghệ sĩ
            </a>
        </section>
    `;
    const errorMessage = document.getElementById("artist-error-message");
    if (errorMessage) errorMessage.textContent = message;
}

/* =====================================================
   8. XỬ LÝ THAM SỐ URL VÀ GỌI API
   ===================================================== */

async function initArtistDetail() {
    const params = new URLSearchParams(window.location.search);
    const artistSlug = params.get("artist");
    if (!artistSlug) {
        showArtistError("Đường dẫn không hợp lệ.");
        return;
    }
    let artist;
    try {
        if (artistSlug.toLowerCase() === "kairo" && typeof window.isArtistDemoSession === "function" && window.isArtistDemoSession()) {
            artist = window.getArtistDemoProfile();
        } else {
            artist = await apiRequest("/api/artists/" + encodeURIComponent(artistSlug));
        }
    } catch (error) {
        if (artistSlug.toLowerCase() === "kairo" && typeof window.getArtistDemoProfile === "function") {
            artist = window.getArtistDemoProfile();
        } else {
            // 404 -> "Không tìm thấy nghệ sĩ"; backend chưa chạy -> "Không kết nối được máy chủ..."
            showArtistError(error.message);
            return;
        }
    }
    /* Hiển thị hồ sơ nghệ sĩ */
    renderArtist(artist);
    const eventId = params.get("event");
    if (eventId && artist.id) {
        try {
            await apiRequest("/api/artists/" + encodeURIComponent(artist.id) + "/events/" + encodeURIComponent(eventId));
            const eventCard = document.getElementById("artist-event-" + eventId);
            if (eventCard) {
                eventCard.scrollIntoView({ behavior: "smooth", block: "center" });
                eventCard.classList.add("is-event-target");
                window.setTimeout(() => eventCard.classList.remove("is-event-target"), 2500);
            }
        } catch (error) {
            showArtistError(error.message || "Không tìm thấy sự kiện.");
        }
    }
}

/* =====================================================
   9. KHỞI CHẠY
   ===================================================== */
document.addEventListener("DOMContentLoaded", initArtistDetail);
