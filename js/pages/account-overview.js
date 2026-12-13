
/* =====================================================
   OWNIVERSE - ACCOUNT OVERVIEW
   ===================================================== */

(function () {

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

    function showMessage(container, message) {

        container.replaceChildren(
            create("p", "overview-muted", message)
        );
    }

    /* =============================================
       COMMUNITY PREVIEW
       ============================================= */

    function renderCommunityPreview() {

        const source = document.getElementById(
            "account-community-list"
        );

        const target = document.getElementById(
            "overview-community-preview"
        );

        if (!source || !target) return;

        const summary = document.getElementById(
            "account-community-summary"
        );

        if (summary?.classList.contains("account-load-error")) {

            showMessage(
                target,
                "Không thể tải cộng đồng."
            );

            return;
        }

        const cards = Array.from(
            source.querySelectorAll(".my-community-card")
        );

        const empty = document.getElementById(
            "account-communities-empty"
        );

        if (cards.length === 0) {

            showMessage(
                target,
                empty && !empty.hidden
                    ? "Bạn chưa tham gia cộng đồng nào."
                    : "Đang tải cộng đồng…"
            );

            return;
        }

        const fragment = document.createDocumentFragment();

        cards.slice(0, 3).forEach(function (card) {

            const item = create(
                "a",
                "overview-community-item"
            );

            const visit = card.querySelector(
                ".my-community-visit"
            );

            item.href = visit?.getAttribute("href") ||
                "community.html";

            const avatar = create(
                "div",
                "overview-community-avatar"
            );

            const sourceAvatar = card.querySelector(
                ".my-community-avatar"
            );

            const sourceImage = sourceAvatar?.querySelector("img");

            if (sourceImage) {

                const image = create("img");

                image.src = sourceImage.src;
                image.alt = "";

                avatar.appendChild(image);

            } else {

                avatar.textContent =
                    sourceAvatar?.textContent.trim() || "C";
            }

            const info = create(
                "div",
                "overview-community-info"
            );

            const name =
                card.querySelector("h3")?.textContent ||
                "Cộng đồng";

            info.append(
                create("strong", "", name),
                create("span", "", "Đã tham gia")
            );

            const arrow = create(
                "span",
                "overview-community-arrow",
                "→"
            );

            arrow.setAttribute("aria-hidden", "true");

            item.append(avatar, info, arrow);

            fragment.appendChild(item);

        });

        target.replaceChildren(fragment);
    }

    /* =============================================
       DEFAULT ADDRESS PREVIEW
       ============================================= */

    function renderAddressPreview() {

        const source = document.getElementById(
            "account-address-list"
        );

        const target = document.getElementById(
            "overview-address-preview"
        );

        if (!source || !target) return;

        if (source.querySelector(".account-load-error")) {

            showMessage(
                target,
                "Không thể tải địa chỉ nhận hàng."
            );

            return;
        }

        const defaultAddress = source.querySelector(
            ".address-card.is-default"
        );

        if (!defaultAddress) {

            const hasCards = source.querySelector(
                ".address-card"
            );

            const isEmpty = source.querySelector(
                ".address-empty"
            );

            showMessage(
                target,
                hasCards || isEmpty
                    ? "Bạn chưa thiết lập địa chỉ mặc định."
                    : "Đang tải địa chỉ…"
            );

            return;
        }

        const name = defaultAddress.querySelector(
            ".address-card-contact strong"
        )?.textContent;

        const phone = defaultAddress.querySelector(
            ".address-card-contact span"
        )?.textContent;

        const address = defaultAddress.querySelector(
            ".address-card-text"
        )?.textContent;

        const info = create(
            "div",
            "overview-address-info"
        );

        info.appendChild(
            create("span", "overview-default-label", "Mặc định")
        );

        if (name) {

            info.appendChild(
                create("strong", "", name)
            );
        }

        if (phone) {

            info.appendChild(
                create("p", "overview-muted", phone)
            );
        }

        if (address) {

            info.appendChild(
                create("p", "overview-address-text", address)
            );
        }

        target.replaceChildren(info);
    }

    /* =============================================
       AUTO UPDATE
       ============================================= */

    function init() {

        if (window.OwniverseConstellation && typeof window.OwniverseConstellation.mountAll === "function") {
            window.OwniverseConstellation.mountAll(document.getElementById("my-constellations"));
            if (typeof window.OwniverseConstellation.syncFromServer === "function") {
                window.OwniverseConstellation.syncFromServer().catch(function () {
                    /* Backend chưa khả dụng: giữ dữ liệu sao lưu trong trình duyệt */
                });
            }
        }

        renderCommunityPreview();
        renderAddressPreview();

        const communityList = document.getElementById(
            "account-community-list"
        );

        const communitySummary = document.getElementById(
            "account-community-summary"
        );

        const communityEmpty = document.getElementById(
            "account-communities-empty"
        );

        const addressList = document.getElementById(
            "account-address-list"
        );

        const communityObserver = new MutationObserver(
            renderCommunityPreview
        );

        [
            communityList,
            communitySummary,
            communityEmpty
        ].filter(Boolean).forEach(function (element) {

            communityObserver.observe(element, {

                childList: true,
                subtree: true,
                characterData: true,
                attributes: true

            });
        });

        if (addressList) {

            const addressObserver = new MutationObserver(
                renderAddressPreview
            );

            addressObserver.observe(addressList, {

                childList: true,
                subtree: true,
                characterData: true,
                attributes: true

            });
        }
    }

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
