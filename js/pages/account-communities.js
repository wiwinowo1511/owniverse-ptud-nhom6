
/* =====================================================
   OWNIVERSE - MY COMMUNITIES
   ===================================================== */

(function () {

    let pendingCommunity = null;
    let busy = false;
    let initialized = false;

    const icons = {
        calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',

        check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',

        arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',

        leave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M14 3h7v18h-7"/></svg>'
    };

    function get(id) {
        return document.getElementById(id);
    }

    function create(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;
    }

    function formatDate(value) {

        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return new Intl.DateTimeFormat(
            "vi-VN"
        ).format(date);
    }

    function safeImageUrl(value) {

        if (!value || typeof value !== "string") {
            return null;
        }

        try {

            const url = new URL(
                value,
                document.baseURI
            );

            if (
                url.protocol !== "http:" &&
                url.protocol !== "https:"
            ) {
                return null;
            }

            return url.href;

        } catch {
            return null;
        }
    }

    function withIcon(node, icon, text) {

        node.innerHTML = icon;

        node.appendChild(
            create("span", "", text)
        );

        return node;
    }

    /* =============================================
       TẢI ẢNH VÀ THÔNG TIN CỘNG ĐỒNG
       ============================================= */


    async function loadCommunityMedia(
        communityId,
        avatar,
        cover,
        count
    ) {
        // Đọc trường dữ liệu không phân biệt hoa thường
        function field(data, name) {
            const key = Object.keys(data || {}).find(
                key => key.toLowerCase() === name.toLowerCase()
            );

            return key === undefined ? undefined : data[key];
        }

        // Bộ ảnh dự phòng của từng nghệ sĩ
        const fallbackImages = {
            1: {
                avatar: "images/artists/Kairo-01.png",
                cover: "images/banners/Kairo-banner.png"
            },
            2: {
                avatar: "images/artists/Mira-01.png",
                cover: "images/banners/Mira-banner.png"
            },
            3: {
                avatar: "images/artists/Rhea-01.png",
                cover: "images/banners/Rhea-banner.png"
            }
        };

        // Tải ảnh và tự chuyển sang ảnh dự phòng nếu lỗi
        function renderImage(container, sources) {
            const urls = [...new Set(
                sources.map(safeImageUrl).filter(Boolean)
            )];

            let index = 0;

            function tryNextImage() {
                if (index >= urls.length) return;

                const image = document.createElement("img");

                image.alt = "";

                image.onload = function () {
                    if (container.isConnected) {
                        container.replaceChildren(image);
                    }
                };

                image.onerror = tryNextImage;

                image.src = urls[index++];
            }

            tryNextImage();
        }

        const artistId = Number(avatar.dataset.artistId);

        const fallback = fallbackImages[artistId] || {};

        let data = {};

        try {
            data = await apiRequest(
                `/api/communities/${communityId}`,
                { auth: true }
            );

        } catch (error) {
            console.warn(
                "Không thể tải chi tiết cộng đồng:",
                error.message
            );
        }

        if (!avatar.isConnected) return;

        // Hiển thị avatar
        renderImage(avatar, [
            field(data, "avatar"),
            field(data, "avatarUrl"),
            fallback.avatar
        ]);

        // Hiển thị ảnh bìa
        renderImage(cover, [
            field(data, "cover"),
            field(data, "coverUrl"),
            fallback.cover,
            fallback.avatar
        ]);

        // Hiển thị số thành viên thực tế
        const rawCount = field(data, "memberCount");
        const memberCount = Number(rawCount);

        if (
            rawCount != null &&
            Number.isFinite(memberCount) &&
            memberCount >= 0
        ) {
            count.textContent =
                memberCount.toLocaleString("vi-VN") +
                " thành viên";

            count.hidden = false;
        }
    }

    /* =============================================
       HIỂN THỊ DANH SÁCH
       ============================================= */

    function render(items) {

        if (!Array.isArray(items)) {
            throw new Error(
                "Dữ liệu cộng đồng không hợp lệ."
            );
        }

        const list = get("account-community-list");
        const summary = get("account-community-summary");
        const count = get("account-community-count");
        const empty = get("account-communities-empty");

        if (!list || !summary || !empty) return;

        list.replaceChildren();

        if (count) {
            count.textContent = String(items.length);
        }

        summary.textContent =
            `Cộng đồng đã tham gia: ${items.length}`;

        summary.classList.remove("account-load-error");

        summary.hidden = items.length === 0;

        empty.hidden = items.length > 0;

        items.forEach(item => {

            const communityId = Number(
                item.communityId ?? item.CommunityId
            );

            const artistId = Number(
                item.artistId ?? item.ArtistId
            );

            const artistName =
                item.artistName ??
                item.ArtistName ??
                "Nghệ sĩ";

            const communityName =
                item.name ??
                item.Name ??
                `${artistName} Community`;

            if (
                !Number.isSafeInteger(communityId) ||
                communityId <= 0 ||
                !Number.isSafeInteger(artistId) ||
                artistId <= 0
            ) {
                return;
            }

            const card = create(
                "article",
                "my-community-card"
            );

            // Ảnh bìa mặc định nếu chưa có ảnh từ DB

            const cover = create(
                "div",
                "my-community-cover"
            );

            cover.appendChild(
                create("span", "", artistName)
            );

            // Phần nội dung

            const body = create(
                "div",
                "my-community-body"
            );

            const avatar = create(
                "div",
                "my-community-avatar",
                artistName.charAt(0).toUpperCase()
            );
            
            avatar.dataset.artistId = String(artistId);

            const header = create(
                "div",
                "my-community-card-header"
            );

            const info = create(
                "div",
                "my-community-info"
            );

            const badge = withIcon(
                create("span", "my-community-member"),
                icons.check,
                "Thành viên"
            );

            info.append(
                create(
                    "h3",
                    "",
                    communityName
                ),
                create(
                    "p",
                    "",
                    `Nghệ sĩ: ${artistName}`
                ),
                badge
            );

            header.append(avatar, info);

            const joined = withIcon(
                create("div", "my-community-joined"),
                icons.calendar,
                "Tham gia: " +
                formatDate(
                    item.joinedAt ?? item.JoinedAt
                )
            );

            const memberCount = create(
                "p",
                "my-community-count"
            );

            memberCount.hidden = true;

            const actions = create(
                "div",
                "my-community-actions"
            );

            // Truy cập bằng ArtistID

            const visit = withIcon(
                create("a", "my-community-visit"),
                icons.arrow,
                "Vào cộng đồng"
            );

            visit.href =
                `artist-community.html?id=${artistId}`;

            // Rời cộng đồng bằng CommunityID

            const leave = withIcon(
                create("button", "my-community-leave"),
                icons.leave,
                "Rời cộng đồng"
            );

            leave.type = "button";

            leave.addEventListener("click", () => {

                if (busy) return;

                openLeaveDialog({
                    id: communityId,
                    name: communityName
                });
            });

            actions.append(visit, leave);

            body.append(
                header,
                joined,
                memberCount,
                actions
            );

            card.append(cover, body);

            list.appendChild(card);

            loadCommunityMedia(
                communityId,
                avatar,
                cover,
                memberCount
            );
        });
    }

    /* =============================================
       POPUP RỜI CỘNG ĐỒNG
       ============================================= */

    function openLeaveDialog(community) {

        if (busy) return;

        pendingCommunity = community;

        get("community-leave-message").textContent =
            `Bạn có chắc chắn muốn rời cộng đồng ${community.name}? ` +
            "Bạn sẽ cần tham gia lại để tiếp tục đăng bài với tư cách thành viên.";

        const status = get("community-leave-status");

        status.hidden = true;
        status.textContent = "";

        get("community-leave-dialog").showModal();
    }

    function setBusy(value) {

        busy = value;

        get("community-leave-confirm").disabled = value;

        get("community-leave-cancel").disabled = value;

        document
            .querySelectorAll(".my-community-leave")
            .forEach(button => {
                button.disabled = value;
            });
    }

    /* =============================================
       GỌI API RỜI CỘNG ĐỒNG
       ============================================= */

    async function leaveCommunity() {

        if (busy || !pendingCommunity) return;

        const community = pendingCommunity;

        const status = get("community-leave-status");

        setBusy(true);

        status.hidden = false;

        status.classList.remove("is-error");

        status.textContent =
            "Đang xử lý yêu cầu…";

        try {

            await apiRequest(
                `/api/communities/${community.id}/leave`,
                {
                    method: "DELETE",
                    auth: true
                }
            );

        } catch (error) {

            if (!isLoggedIn()) {

                goToLogin("account.html");

                return;
            }

            status.textContent =
                error.message ||
                "Không thể rời cộng đồng.";

            status.classList.add("is-error");

            setBusy(false);

            return;
        }

        pendingCommunity = null;

        get("community-leave-dialog").close();

        // Cập nhật các trang khác đang mở

        try {

            localStorage.setItem(
                "owniverse_community_membership_updated",
                String(Date.now())
            );

        } catch (error) {

            console.warn(error);
        }

        // Tải lại danh sách và số lượng cộng đồng

        try {

            const items = await apiRequest(
                "/api/users/me/communities",
                { auth: true }
            );

            render(items);

            if (typeof showToast === "function") {

                showToast(
                    `Đã rời cộng đồng ${community.name}`
                );
            }

        } catch (error) {

            if (!isLoggedIn()) {

                goToLogin("account.html");

                return;
            }

            const summary =
                get("account-community-summary");

            summary.hidden = false;

            summary.textContent =
                "Đã gửi yêu cầu rời cộng đồng. " +
                "Vui lòng tải lại trang để cập nhật danh sách.";

        } finally {

            setBusy(false);
        }
    }

    /* =============================================
       KHỞI TẠO
       ============================================= */

    function init() {

        if (initialized) return;

        initialized = true;

        const dialog = get("community-leave-dialog");

        if (!dialog) return;

        get("community-leave-cancel")
            .addEventListener("click", () => {

                if (busy) return;

                pendingCommunity = null;

                dialog.close();
            });

        get("community-leave-confirm")
            .addEventListener(
                "click",
                leaveCommunity
            );

        dialog.addEventListener(
            "cancel",
            event => {

                if (busy) {

                    event.preventDefault();

                } else {

                    pendingCommunity = null;
                }
            }
        );
    }

    window.OwniverseCommunities = {
        render
    };

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );

    } else {

        init();
    }

})();
