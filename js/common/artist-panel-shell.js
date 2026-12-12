(function () {
  "use strict";

  function valueOf(object, key) {
    if (!object || typeof object !== "object") return "";
    const actualKey = Object.keys(object).find(function (item) {
      return item.toLowerCase() === key.toLowerCase();
    });
    return actualKey ? object[actualKey] : "";
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).filter(Boolean).slice(-2)
      .map(function (part) { return part.charAt(0); }).join("").toLocaleUpperCase("vi") || "OV";
  }

  function init() {
    const page = document.querySelector(".artist-panel-page");
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const name = String(valueOf(user, "fullName") || valueOf(user, "name") || "Nghệ sĩ");
    document.querySelectorAll("[data-artist-name]").forEach(function (element) {
      element.textContent = name;
    });
    document.querySelectorAll("[data-artist-initials]").forEach(function (element) {
      element.textContent = initials(name);
    });
    const sidebarToggle = document.querySelector("[data-sidebar-toggle]");
    const sidebar = document.querySelector("#artist-panel-sidebar");
    const openIcon = sidebarToggle?.querySelector("[data-sidebar-toggle-open]");
    const closeIcon = sidebarToggle?.querySelector("[data-sidebar-toggle-close]");

    if (sidebarToggle && page && sidebar) {
      const sidebarStorageKey = "owniverse_artist_sidebar_state_v1";
      const mobileQuery = window.matchMedia("(max-width: 700px)");

      function setSidebar(open, persist) {
        page.classList.toggle("is-sidebar-open", open);
        document.documentElement.classList.toggle(
          "artist-sidebar-open",
          open && !mobileQuery.matches
        );

        sidebarToggle.setAttribute("aria-expanded", String(open));
        sidebarToggle.setAttribute(
          "aria-label",
          open ? "Đóng menu điều hướng" : "Mở menu điều hướng"
        );

        if (openIcon) openIcon.hidden = open;
        if (closeIcon) closeIcon.hidden = !open;
        if (persist && !mobileQuery.matches) {
          localStorage.setItem(sidebarStorageKey, open ? "open" : "closed");
        }
      }

      setSidebar(!mobileQuery.matches &&
        localStorage.getItem(sidebarStorageKey) === "open", false);

      sidebarToggle.addEventListener("click", function () {
        const isOpen = page.classList.contains("is-sidebar-open");
        setSidebar(!isOpen, true);
      });

      document.querySelectorAll(".artist-panel-nav a").forEach(function (link) {
        link.addEventListener("click", function () {
          if (mobileQuery.matches) setSidebar(false, false);
        });
      });

      document.addEventListener("keydown", function (event) {
        if (
          event.key === "Escape" &&
          page.classList.contains("is-sidebar-open")
        ) {
          setSidebar(false, true);
        }
      });

      page.addEventListener("click", function (event) {
        if (mobileQuery.matches &&
          page.classList.contains("is-sidebar-open") &&
          !sidebar.contains(event.target) &&
          !sidebarToggle.contains(event.target)
        ) {
          setSidebar(false, false);
        }
      });

      window.addEventListener("resize", function () {
        if (mobileQuery.matches) {
          setSidebar(false, false);
        } else {
          setSidebar(localStorage.getItem(sidebarStorageKey) === "open", false);
        }
      });
    }


    const notificationButton = document.querySelector("[data-notification-toggle]");
    const notificationPopover = document.querySelector("[data-notification-popover]");
    if (notificationButton && notificationPopover) {
      notificationButton.addEventListener("click", function () {
        const expanded = notificationButton.getAttribute("aria-expanded") !== "true";
        notificationButton.setAttribute("aria-expanded", String(expanded));
        notificationPopover.hidden = !expanded;
      });
      document.addEventListener("click", function (event) {
        if (!event.target.closest(".artist-panel-notification-wrap")) {
          notificationButton.setAttribute("aria-expanded", "false");
          notificationPopover.hidden = true;
        }
      });
    }

    const accountMenu = document.querySelector("[data-artist-account-menu]");
    if (accountMenu) {
      const accountSummary = accountMenu.querySelector("summary");
      accountMenu.addEventListener("toggle", function () {
        accountSummary.setAttribute("aria-expanded", String(accountMenu.open));
      });
      accountMenu.querySelectorAll("nav a").forEach(function (link) {
        if (new URL(link.href).pathname === window.location.pathname) {
          link.setAttribute("aria-current", "page");
        }
      });
      document.addEventListener("pointerdown", function (event) {
        if (accountMenu.open && !accountMenu.contains(event.target)) accountMenu.open = false;
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && accountMenu.open) {
          accountMenu.open = false;
          accountSummary.focus();
        }
      });
    }

    const searchForm = document.querySelector("[data-panel-search]");
    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const query = document.querySelector("#artist-panel-search-input").value.trim();
        window.dispatchEvent(new CustomEvent("artist-panel-search", { detail: { query: query } }));
      });
    }

    const logoutButtons = document.querySelectorAll("[data-artist-logout]");
    if (logoutButtons.length > 0) {
      const logoutDialog = document.createElement("dialog");
      logoutDialog.className = "artist-logout-dialog";
      logoutDialog.setAttribute("aria-labelledby", "artist-logout-dialog-message");
      logoutDialog.innerHTML =
        '<div class="artist-logout-dialog__content">' +
          '<p id="artist-logout-dialog-message">Bạn có chắc muốn đăng xuất khỏi Owniverse?</p>' +
          '<div class="artist-logout-dialog__actions">' +
            '<button class="artist-logout-dialog__cancel" type="button" data-artist-logout-cancel>Hủy</button>' +
            '<button class="artist-logout-dialog__confirm" type="button" data-artist-logout-confirm>Đăng xuất</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(logoutDialog);

      const cancelLogoutButton = logoutDialog.querySelector("[data-artist-logout-cancel]");
      const confirmLogoutButton = logoutDialog.querySelector("[data-artist-logout-confirm]");
      let logoutTrigger = null;

      cancelLogoutButton.addEventListener("click", function () {
        logoutDialog.close("cancel");
      });

      logoutDialog.addEventListener("click", function (event) {
        if (event.target === logoutDialog) logoutDialog.close("cancel");
      });

      logoutDialog.addEventListener("close", function () {
        if (logoutDialog.returnValue !== "logout") {
          if (logoutTrigger) {
            logoutTrigger.disabled = false;
            logoutTrigger.focus();
          }
        }
        logoutTrigger = null;
      });

      logoutButtons.forEach(function (logoutButton) {
        logoutButton.addEventListener("click", function () {
          logoutTrigger = logoutButton;
          logoutButton.disabled = true;
          logoutDialog.showModal();
          cancelLogoutButton.focus();
        });
      });

      confirmLogoutButton.addEventListener("click", async function () {
        confirmLogoutButton.disabled = true;
        try {
          await logoutAndWait();
          logoutDialog.close("logout");
          window.location.href = "../login.html";
        } catch (error) {
          confirmLogoutButton.disabled = false;
          logoutDialog.close("error");
          await showAppMessage(error.message || "Không thể đăng xuất.", { type: "error", title: "Đăng xuất" });
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
