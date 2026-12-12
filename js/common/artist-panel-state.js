(function () {
  "use strict";

  if (!window.matchMedia("(min-width: 701px)").matches) return;

  try {
    if (localStorage.getItem("owniverse_artist_sidebar_state_v1") === "open") {
      document.documentElement.classList.add("artist-sidebar-open");
    }
  } catch (error) {
    // Keep the sidebar collapsed when browser storage is unavailable.
  }
})();
