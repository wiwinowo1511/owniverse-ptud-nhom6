(() => {
    "use strict";

    function initGlobalSearch() {
        const header = document.querySelector(".site-header");

        if (!header) return;

        // Giữ nguyên tìm kiếm hiện tại của trang sản phẩm.
        if (document.querySelector(".products-grid")) return;

        // Không tạo thêm panel nếu trang đã có thanh tìm kiếm.
        if (header.querySelector(".site-header__search-panel")) return;

        const oldLink = header.querySelector(
            '.site-header__actions a[href="#artist-search"]'
        );

        if (!oldLink) return;

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className =
            "site-header__action site-header__search-toggle";

        toggle.id = "global-search-toggle";
        toggle.setAttribute("aria-label", "Tìm kiếm sản phẩm");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", "global-search-panel");

        // Giữ lại icon tìm kiếm của header cũ.
        toggle.innerHTML = oldLink.innerHTML;
        oldLink.replaceWith(toggle);

        const panel = document.createElement("div");

        panel.id = "global-search-panel";
        panel.className = "site-header__search-panel";
        panel.hidden = true;

        panel.innerHTML = `
            <div class="container">
                <form class="site-header__search-form"
                      action="products.html"
                      method="get"
                      role="search">

                    <input
                        class="site-header__search-input"
                        type="search"
                        name="q"
                        placeholder="Tìm sản phẩm, nghệ sĩ..."
                        aria-label="Nhập từ khóa tìm kiếm"
                        autocomplete="off"
                        required
                    >

                    <button
                        class="site-header__search-submit"
                        type="submit">
                        Tìm
                    </button>

                    <button
                        class="site-header__search-close"
                        type="button"
                        aria-label="Đóng tìm kiếm">
                        &times;
                    </button>
                </form>
            </div>
        `;

        header.appendChild(panel);

        const input = panel.querySelector("input");
        const closeButton = panel.querySelector(
            ".site-header__search-close"
        );

        function openSearch() {
            panel.hidden = false;
            toggle.setAttribute("aria-expanded", "true");
            input.focus();
        }

        function closeSearch() {
            panel.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
            toggle.focus();
        }

        toggle.addEventListener("click", () => {
            if (panel.hidden) {
                openSearch();
            } else {
                closeSearch();
            }
        });

        closeButton.addEventListener("click", closeSearch);

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !panel.hidden) {
                closeSearch();
            }
        });

        // Hỗ trợ nút tìm kiếm cũ ở footer.
        document.querySelectorAll(".site-footer a").forEach(link => {
            const handler = link.getAttribute("onclick") || "";

            if (handler.includes("site-header__search-toggle")) {
                link.removeAttribute("onclick");

                link.addEventListener("click", event => {
                    event.preventDefault();
                    window.scrollTo(0, 0);
                    openSearch();
                });
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initGlobalSearch
        );
    } else {
        initGlobalSearch();
    }
})();

// Kết nối chức năng Live Search nâng cao
(() => {
    const script = document.createElement("script");

    script.src = new URL(
        "live-search.js",
        document.currentScript.src
    ).href;

    document.head.appendChild(script);
})();
