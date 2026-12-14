(() => {
    const form = document.querySelector("#forgotForm");
    if (!form) return;
    const params = new URLSearchParams(location.hash.slice(1));
    const reset = params.has("reset");
    const token = params.get("reset");
    if (reset) {
        history.replaceState(null, "", location.pathname);
        document.title = "Đặt lại mật khẩu | OWNIVERSE";
        document.querySelector(".auth-card__form h1").textContent = "Đặt lại mật khẩu";
        document.querySelector(".form-description").textContent =
            "Nhập mật khẩu mới từ 8 đến 256 ký tự. Sau khi lưu, hãy đăng nhập lại.";
        form.innerHTML = ["Mật khẩu mới", "Nhập lại mật khẩu mới"].map((label, index) =>
            `<div class="form-group">
                <div class="field-wrap">
                    <input id="newPassword${index}" type="password" autocomplete="new-password"
                        placeholder=" " required minlength="8" maxlength="256">
                    <label for="newPassword${index}">${label}</label>
                </div>
            </div>`).join("") + '<button type="submit">Lưu mật khẩu mới</button>';
        const retry = document.querySelector(".auth-create-btn");
        retry.textContent = "Yêu cầu liên kết mới";
        retry.href = "forgot-password.html";
    }
    const button = form.querySelector("button");
    const label = button.textContent.trim();
    for (const field of form.querySelectorAll("input")) {
        const sync = () => field.closest(".form-group").classList.toggle("has-value", !!field.value);
        field.addEventListener("input", sync);
        window.addEventListener("load", sync);
        sync();
    }
    async function notify(message, title, type) {
        if (typeof window.showAppMessage === "function")
            return window.showAppMessage(message, {title, type});
        window.alert(message);
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (button.disabled) return;
        let body;
        if (reset) {
            const password = document.getElementById("newPassword0").value;
            if (!/^[0-9a-f]{64}$/i.test(token || ""))
                return notify("Hãy yêu cầu liên kết mới.", "Liên kết không hợp lệ", "error");
            if (password.trim() === "" || password.length < 8 || password.length > 256)
                return notify("Dùng từ 8 đến 256 ký tự.", "Kiểm tra mật khẩu", "error");
            if (password !== document.getElementById("newPassword1").value)
                return notify("Hai mật khẩu chưa trùng nhau.", "Kiểm tra mật khẩu", "error");
            body = { token, newPassword: password };
        } else {
            body = { email: normalizeEmail(document.getElementById("email").value) };
        }
        button.disabled = true;
        button.textContent = reset ? "Đang lưu…" : "Đang gửi…";
        let cooldown = false;
        try {
            const data = await apiRequest(reset ? "/api/auth/reset-password" : "/api/auth/forgot-password",
                {method:"POST", body, signal:AbortSignal.timeout(30000)});
            if (reset) {
                form.reset();
                clearSession();
                await notify(data.message, "Đổi mật khẩu thành công", "success");
                location.replace("login.html");
            } else {
                cooldown = true;
                const end = Date.now() + 60000;
                const tick = () => {
                    const left = Math.ceil((end-Date.now())/1000);
                    button.textContent = left > 0 ? "Gửi lại sau " + left + " giây" : label;
                    if (left <= 0) { clearInterval(timer); button.disabled = false; }
                };
                const timer = setInterval(tick,1000);
                tick();
                await notify(data.message, "Đã tiếp nhận yêu cầu", "success");
            }
        } catch (error) {
            await notify(error.status === 429 ? "Hãy thử lại sau một phút." : error.message,
                reset ? "Chưa đổi được mật khẩu" : "Chưa gửi được yêu cầu", "error");
        } finally {
            if (!cooldown) { button.disabled = false; button.textContent = label; }
        }
    });
})();
