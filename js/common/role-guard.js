function requireRole(role, loginPage) {
    const currentUser = getCurrentUser();
    const requiredRole = String(role || "").toLowerCase();
    const signInPage = loginPage || LOGIN_PAGE;

    if (!isLoggedIn() || !currentUser) {
        const path = window.location.pathname;
        const page = path.split("/").filter(Boolean).pop() || "index.html";
        const redirectPath = path.includes("/artist-panel/") ? "artist-panel/" + page : page;
        goToLogin(redirectPath + window.location.search, signInPage);
        return false;
    }

    if (String(currentUser.role || "").toLowerCase() !== requiredRole) {
        showAppMessage("Tài khoản của bạn không có quyền truy cập trang này.", { type: "error", title: "Không đủ quyền" })
            .then(function () {
                const homePage = window.location.pathname.includes("/artist-panel/")
                    ? "../index.html"
                    : "index.html";
                window.location.href = new URL(homePage, window.location.href).href;
            });
        return false;
    }

    return true;
}
