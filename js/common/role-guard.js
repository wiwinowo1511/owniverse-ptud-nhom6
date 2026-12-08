function requireRole(role, loginPage) {
    const currentUser = getCurrentUser();
    const requiredRole = String(role || "").toLowerCase();
    const signInPage = loginPage === "login.html" ? loginPage : "login.html";

    if (!isLoggedIn() || !currentUser) {
        const pathParts = window.location.pathname.split("/").filter(Boolean);
        const panelIndex = pathParts.lastIndexOf("artist-panel");
        const page = panelIndex >= 0
            ? pathParts.slice(panelIndex).join("/")
            : pathParts[pathParts.length - 1] || "index.html";
        goToLogin(page + window.location.search, signInPage);
        return false;
    }

    if (String(currentUser.role || "").toLowerCase() !== requiredRole) {
        showAppMessage("Tài khoản của bạn không có quyền truy cập trang này.", { type: "error", title: "Không đủ quyền" })
            .then(function () {
                window.location.href = window.location.pathname.includes("/artist-panel/")
                    ? "../index.html"
                    : "index.html";
            });
        return false;
    }

    return true;
}
