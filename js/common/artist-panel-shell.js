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
    if (sidebarToggle) {
      sidebarToggle.addEventListener("click", function () {
        const expanded = sidebarToggle.getAttribute("aria-expanded") !== "true";
        sidebarToggle.setAttribute("aria-expanded", String(expanded));
        sidebarToggle.setAttribute("aria-label", expanded ? "Đóng menu" : "Mở menu");
        page.classList.toggle("is-nav-open", expanded);
      });

      document.querySelectorAll(".artist-panel-nav a").forEach(function (link) {
        link.addEventListener("click", function () {
          page.classList.remove("is-nav-open");
          sidebarToggle.setAttribute("aria-expanded", "false");
          sidebarToggle.setAttribute("aria-label", "Mở menu");
        });
      });

      page.addEventListener("click", function (event) {
        if (page.classList.contains("is-nav-open") && event.target === page) {
          page.classList.remove("is-nav-open");
          sidebarToggle.setAttribute("aria-expanded", "false");
          sidebarToggle.setAttribute("aria-label", "Mở menu");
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

    const searchForm = document.querySelector("[data-panel-search]");
    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const query = document.querySelector("#artist-panel-search-input").value.trim();
        window.dispatchEvent(new CustomEvent("artist-panel-search", { detail: { query: query } }));
      });
    }

    const logoutButton = document.querySelector("[data-artist-logout]");
    if (logoutButton) {
      logoutButton.addEventListener("click", async function () {
        logoutButton.disabled = true;
        try {
          const loggedOut = await window.confirmOwniverseLogout("../login.html");
          if (!loggedOut) logoutButton.disabled = false;
        } catch (error) {
          logoutButton.disabled = false;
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
