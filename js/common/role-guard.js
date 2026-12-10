function requireRole(role, loginPage) {
    const currentUser = getCurrentUser();
    const requiredRole = String(role || "").toLowerCase();
    const signInPage = loginPage === "login.html" ? loginPage : "login.html";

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
                window.location.href = "index.html";
            });
        return false;
    }

    return true;
}
