/* =========================================================
   OWNIVERSE – auth.js (lõi xác thực, GỌI API BACKEND .NET)
   Khóa lưu trữ trong trình duyệt:
   - owniverse_current_user : thông tin người dùng đang đăng nhập
   - owniverse_token        : token do backend cấp khi đăng nhập

   Lưu ý: register / login / updateProfile / changePassword
   giờ là hàm BẤT ĐỒNG BỘ (async) nên khi gọi phải có "await".
   ========================================================= */

const CURRENT_USER_KEY = "owniverse_current_user";
const TOKEN_KEY = "owniverse_token";
const HOME_PAGE = "index.html";
const LOGIN_PAGE = "login.html";
const LAST_ACTIVITY_KEY = "owniverse_last_activity";
const SESSION_IDLE_TIMEOUT_MS = 90 * 60 * 1000;
let idleLogoutTimer = null;
let lastActivitySavedAt = 0;

// Frontend deploy and local preview can run on a different origin from .NET API.
// Set window.OWNIVERSE_API_BASE before auth.js to override the API URL.
const API_BASE_URL = (() => {
    if (Object.prototype.hasOwnProperty.call(window, "OWNIVERSE_API_BASE")) {
        return String(window.OWNIVERSE_API_BASE || "").replace(/\/$/, "");
    }
    const { hostname, protocol } = window.location;
    const isLocalHost = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalHost) return `${protocol}//${hostname}:3000`;
    const configured = localStorage.getItem("owniverse_api_base");
    if (configured) return configured.replace(/\/$/, "");
    const meta = document.querySelector('meta[name="owniverse-api-base"]');
    if (meta && meta.content.trim()) return meta.content.trim().replace(/\/$/, "");
    return "https://owniverse-api.onrender.com";
})();

/* ---------- Tiện ích ---------- */
function readJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch (e) {
        return fallback;
    }
}

function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
}

/* ---------- Gọi API (dùng chung cho cả web, kể cả các trang khác) ----------
   apiRequest("/api/products")                          -> GET, không cần đăng nhập
   apiRequest("/api/users/me", { auth: true })          -> GET, có gửi token
   apiRequest("/api/x", { method: "POST", body: {...}, auth: true })
   Lỗi sẽ được throw ra với đúng thông báo từ backend (error.message). */
async function apiRequest(path, { method = "GET", body, auth = false, signal } = {}) {
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    const headers = isFormData ? {} : { "Content-Type": "application/json" };
    if (auth) {
        const token = getStoredToken();
        if (token) headers.Authorization = "Bearer " + token;
    }

    let res;
    try {
        res = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers,
            body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
            signal
        });
    } catch (e) {
        if (e.name === "AbortError") throw e;
        throw new Error("Không kết nối được máy chủ. Hãy kiểm tra backend đã chạy chưa.");
    }

    let data = null;
    try {
        data = await res.json();
    } catch (e) {
        /* phản hồi không có nội dung JSON */
    }

    if (!res.ok) {
        // Token hết hạn / server đã khởi động lại -> xóa phiên cũ
        if (res.status === 401 && auth) {
            clearSession();
            throw new Error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
        }
        const error = new Error((data && data.message) || "Có lỗi xảy ra, vui lòng thử lại");
        error.status = res.status;
        error.code = data?.code;
        throw error;
    }
    return data;
}

async function uploadArtistImage(file) {
    const formData = new FormData();
    formData.append("file", file);
    const uploaded = await apiRequest("/api/uploads/images", {
        method: "POST",
        body: formData,
        auth: true
    });
    if (!uploaded || typeof uploaded.url !== "string" || !uploaded.url) {
        throw new Error("Máy chủ không trả về đường dẫn ảnh hợp lệ.");
    }
    return {
        ...uploaded,
        url: new URL(uploaded.url, API_BASE_URL || window.location.origin).href
    };
}

/* ---------- Phiên đăng nhập ---------- */
function getStoredToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

function isRememberedSession() {
    return !!localStorage.getItem(TOKEN_KEY);
}

function storeSession(token, remember) {
    const persistent = remember ? localStorage : sessionStorage;
    const ephemeral = remember ? sessionStorage : localStorage;
    ephemeral.removeItem(TOKEN_KEY);
    persistent.setItem(TOKEN_KEY, token);
}

function getCurrentUser() {
    const persistedUser = readJSON(CURRENT_USER_KEY, null);
    if (persistedUser) return persistedUser;

    try {
        return JSON.parse(sessionStorage.getItem(CURRENT_USER_KEY) || "null");
    } catch {
        return null;
    }
}

// Backend không bao giờ trả mật khẩu, nhưng vẫn loại bỏ cho chắc
function setCurrentUser(user) {
    const { password, ...safeUser } = user;
    const storage = sessionStorage.getItem(TOKEN_KEY) ? sessionStorage : localStorage;
    (storage === sessionStorage ? localStorage : sessionStorage).removeItem(CURRENT_USER_KEY);
    storage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
}

function clearSession() {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(CURRENT_USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    localStorage.removeItem("owniverse_cart");
    sessionStorage.removeItem("owniverse_cart");
    if (idleLogoutTimer !== null) {
        window.clearTimeout(idleLogoutTimer);
        idleLogoutTimer = null;
    }
    window.dispatchEvent(new CustomEvent("owniverse:logout"));
}

// Đã đăng nhập? (có người dùng và có token)
function isLoggedIn() {
    const hasUser = !!getCurrentUser();
    const hasToken = !!getStoredToken();
    if (hasUser !== hasToken) {
        clearSession(); // dữ liệu lệch nhau -> dọn sạch
        return false;
    }
    return hasUser;
}

// Giữ nguyên là hàm thường (không async) để các nơi gọi logout() không phải sửa
function logout() {
    const token = getStoredToken();
    clearSession();
    if (token) {
        // Báo cho backend hủy token (không cần chờ kết quả)
        fetch(`${API_BASE_URL}/api/auth/logout`, {
            method: "POST",
            headers: { Authorization: "Bearer " + token }
        }).catch(() => {});
    }
}

async function logoutAndWait() {
    const token = getStoredToken();
    if (token) {
        try {
            await fetch(`${API_BASE_URL}/api/auth/logout`, {
                method: "POST",
                headers: { Authorization: "Bearer " + token }
            });
        } catch (e) {
            // Clear the local session even if the server cannot be reached.
        }
    }
    clearSession();
    // Tự động về trang đăng nhập sau khi xóa phiên, không cần reload thủ công
    window.location.href = new URL(LOGIN_PAGE, window.location.origin + "/").href;
}

async function confirmOwniverseLogout(loginDestination = LOGIN_PAGE, confirmLogout = message => window.confirm(message)) {
    if (!await confirmLogout("Bạn có chắc chắn muốn đăng xuất khỏi tài khoản Owniverse?")) {
        return false;
    }
    await logoutAndWait();
    window.location.href = loginDestination;
    return true;
}

function stopIdleSessionMonitor() {
    if (idleLogoutTimer !== null) {
        window.clearTimeout(idleLogoutTimer);
        idleLogoutTimer = null;
    }
}

function isProtectedSessionPage() {
    const path = window.location.pathname.replace(/\\/g, "/");
    const page = path.split("/").pop() || HOME_PAGE;
    return page === "admin.html" || page === "account.html" ||
        page === "account-general.html" || page === "artist-account.html" ||
        page === "cart.html" || page === "checkout.html" ||
        path.includes("/artist-panel/");
}

function expireIdleSession() {
    if (!getStoredToken() || isRememberedSession()) return;
    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    const remaining = SESSION_IDLE_TIMEOUT_MS - (Date.now() - lastActivity);
    if (Number.isFinite(lastActivity) && remaining > 0) {
        idleLogoutTimer = window.setTimeout(expireIdleSession, remaining);
        return;
    }

    const page = window.location.pathname.split("/").pop() || HOME_PAGE;
    const redirect = page + window.location.search;
    logout();
    if (isProtectedSessionPage()) {
        const loginPath = window.location.pathname.includes("/artist-panel/")
            ? "../" + LOGIN_PAGE
            : LOGIN_PAGE;
        const loginUrl = new URL(loginPath, window.location.href);
        loginUrl.searchParams.set("reason", "idle");
        loginUrl.searchParams.set("redirect", redirect);
        window.location.replace(loginUrl.href);
        return;
    }
    if (typeof window.showAppMessage === "function") {
        window.showAppMessage("Phiên đăng nhập đã tự kết thúc sau 90 phút không hoạt động.", {
            type: "warning",
            title: "Phiên đăng nhập hết hạn"
        });
    }
}

function scheduleIdleSessionExpiry() {
    stopIdleSessionMonitor();
    if (!getStoredToken() || isRememberedSession()) return;
    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    if (!Number.isFinite(lastActivity) || lastActivity <= 0) {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        return scheduleIdleSessionExpiry();
    }
    idleLogoutTimer = window.setTimeout(
        expireIdleSession,
        Math.max(0, SESSION_IDLE_TIMEOUT_MS - (Date.now() - lastActivity))
    );
}

function recordSessionActivity() {
    if (!getStoredToken() || isRememberedSession()) return;
    const now = Date.now();
    if (now - lastActivitySavedAt >= 10000) {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        lastActivitySavedAt = now;
    }
    scheduleIdleSessionExpiry();
}

function initializeIdleSessionMonitor() {
    if (typeof document === "undefined") return;
    ["pointerdown", "keydown", "touchstart", "scroll"].forEach(function (eventName) {
        document.addEventListener(eventName, recordSessionActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") scheduleIdleSessionExpiry();
    });
    window.addEventListener("storage", function (event) {
        if (event.key === LAST_ACTIVITY_KEY) scheduleIdleSessionExpiry();
        if (event.key === TOKEN_KEY) {
            if (event.newValue) scheduleIdleSessionExpiry();
            else stopIdleSessionMonitor();
        }
    });
    scheduleIdleSessionExpiry();
}

window.confirmOwniverseLogout = confirmOwniverseLogout;
initializeIdleSessionMonitor();

/* ---------- Đăng ký ---------- */
async function register(userData, includeDetails = false) {
    const data = await apiRequest("/api/auth/register", {
        method: "POST",
        body: {
            fullName: userData.fullName,
            email: normalizeEmail(userData.email),
            phone: userData.phone,
            password: userData.password,
            username: userData.username
        }
    });
    return includeDetails ? data : data.user;
}

/* ---------- Đăng nhập ---------- */
async function login(email, password, remember = false) {
    const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: normalizeEmail(email), password }
    });

    localStorage.removeItem(LAST_ACTIVITY_KEY);
    storeSession(data.token, remember);
    setCurrentUser(data.user);
    return data.user;
}

// Confirm the local token against SQL-backed user state before rendering account pages.
async function refreshCurrentUser() {
    const data = await apiRequest("/api/auth/me", { auth: true });
    const user = data && data.user ? data.user : data;
    if (!user || !user.id) throw new Error("Không đọc được thông tin tài khoản");
    setCurrentUser(user);
    return user;
}

/* ---------- Cập nhật hồ sơ ---------- */
async function updateProfile({ fullName, username, email, phone }) {
    const current = getCurrentUser();
    if (!current) throw new Error("Bạn chưa đăng nhập");

    const normalizedEmail = normalizeEmail(email ?? current.email);
    if (!normalizedEmail) throw new Error("Email không hợp lệ");

    const body = {
        fullName: String(fullName || "").trim(),
        email: normalizedEmail,
        phone: String(phone || "").trim()
    };
    if (username !== undefined) body.username = String(username || "").trim();

    const data = await apiRequest("/api/users/me", {
        method: "PUT",
        auth: true,
        body
    });

    setCurrentUser(data.user);
    return data.user;
}

/* ---------- Đổi mật khẩu ---------- */
async function changePassword(oldPassword, newPassword) {
    if (!getCurrentUser()) throw new Error("Bạn chưa đăng nhập");

    if (newPassword.length < 8) {
        throw new Error("Mật khẩu mới tối thiểu 8 ký tự");
    }
    if (newPassword === oldPassword) {
        throw new Error("Mật khẩu mới phải khác mật khẩu cũ");
    }

    await apiRequest("/api/users/me/password", {
        method: "PUT",
        auth: true,
        body: { oldPassword, newPassword }
    });
    // Backend revokes active tokens after a password change.
    clearSession();
}

/* ---------- Chuyển hướng ---------- */
// Chỉ cho phép chuyển về trang nội bộ (tránh open redirect)
function safeRedirectTarget(target) {
    return /^[A-Za-z0-9_\-\/]+\.html(\?[^\s]*)?$/.test(target || "")
        ? target
        : null;
}

function goToLogin(redirectTo, loginPage) {
    const target = safeRedirectTarget(redirectTo);
    const destination = loginPage || LOGIN_PAGE;
    const destinationUrl = new URL(destination, window.location.href).href;
    window.location.href = target
        ? `${destinationUrl}?redirect=${encodeURIComponent(target)}`
        : destinationUrl;
}

// Icon tài khoản dùng hai luồng: đã đăng nhập -> trang tài khoản,
// chưa đăng nhập -> trang đăng nhập. Không hiển thị cảnh báo chuyển hướng.
function initAccountAvatarLink() {
    document.querySelectorAll(".site-header__account").forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            if (typeof window.isArtistDemoSession === "function" && window.isArtistDemoSession()) {
                window.location.href = "artist-panel/dashboard.html";
            } else if (isLoggedIn()) {
                const user = getCurrentUser();
                window.location.href = String(user && user.role).toLowerCase() === "admin"
                    ? "admin.html"
                    : String(user && user.role).toLowerCase() === "artist"
                        ? "artist-panel/dashboard.html"
                        : "account.html";
            } else {
                goToLogin("account.html");
            }
        });
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAccountAvatarLink, { once: true });
} else {
    initAccountAvatarLink();
}

// Dùng ở đầu các trang cần đăng nhập (account.html, ...)
function requireLogin() {
    if (isLoggedIn()) return true;
    const page = window.location.pathname.split("/").pop() || HOME_PAGE;
    goToLogin(page + window.location.search);
    return false;
}

function openEmailVerification(email, sent = null) {
    const normalized = normalizeEmail(email);
    const key = 'owniverse.otp';
    if (sent !== null || sessionStorage.getItem(key) !== normalized) {
        sessionStorage.setItem(key + '.time', String(sent === null ? 0 : Date.now()));
        sessionStorage.setItem(key + '.failed', String(sent === false));
    }
    sessionStorage.setItem(key, normalized);
    const target = safeRedirectTarget(new URLSearchParams(location.search).get('redirect'));
    location.href = 'verify-email.html' + (target && !target.startsWith('//')
        ? '?redirect=' + encodeURIComponent(target) : '');
}
