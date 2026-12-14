// js/auth/register.js
const registerForm = document.querySelector("#registerForm");

function setRegisterError(fieldId, message = "") {
    const input = document.querySelector(`#${fieldId}`);
    const error = document.querySelector(`#${fieldId}-error`);
    if (!input || !error) return;
    error.textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
}

function syncRegisterFieldState(input) {
    input?.closest(".form-group")?.classList.toggle("has-value", !!input.value);
}

function syncAllRegisterFieldStates() {
    registerForm?.querySelectorAll("input").forEach(syncRegisterFieldState);
}

registerForm?.querySelectorAll("input").forEach((input) => {
    syncRegisterFieldState(input);
    input.addEventListener("input", () => {
        setRegisterError(input.id);
        syncRegisterFieldState(input);
    });
});

window.addEventListener("load", syncAllRegisterFieldStates);
setTimeout(syncAllRegisterFieldStates, 300);
setTimeout(syncAllRegisterFieldStates, 1200);

registerForm?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const submitButton = registerForm.querySelector('[type="submit"]');
    if (submitButton?.disabled) return;

    const username = document.querySelector("#username").value.trim();
    const fullName = document.querySelector("#fullName").value.trim();
    const email = document.querySelector("#email").value.trim();
    const phone = document.querySelector("#phone").value.trim();
    const password = document.querySelector("#password").value;
    const confirmPassword = document.querySelector("#confirmPassword").value;

    ["username", "fullName", "email", "phone", "password", "confirmPassword"].forEach((id) => setRegisterError(id));

    const errors = [
        ["username", username.length < 3 ? "Tên tài khoản cần có ít nhất 3 ký tự." : username.length > 50 || !/^[A-Za-z0-9._-]+$/.test(username) ? "Tên tài khoản chỉ gồm 3–50 ký tự: chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang." : ""],
        ["fullName", fullName.length < 3 ? "Họ tên cần có ít nhất 3 ký tự." : ""],
        ["email", !email ? "Vui lòng nhập email." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Email chưa đúng định dạng." : ""],
        ["phone", !/^(03|05|07|08|09)\d{8}$/.test(phone) ? "Số điện thoại chưa đúng định dạng." : ""],
        ["password", password.length < 8 ? "Mật khẩu cần có ít nhất 8 ký tự." : ""],
        ["confirmPassword", password !== confirmPassword ? "Mật khẩu xác nhận không khớp." : ""]
    ];
    const firstError = errors.find(([, message]) => message);
    if (firstError) {
        const [fieldId, message] = firstError;
        setRegisterError(fieldId, message);
        document.querySelector(`#${fieldId}`).focus();
        return;
    }

    const submitButtonLabel = submitButton?.textContent.trim();
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.dataset.loading = "true";
        submitButton.textContent = "Đang đăng ký...";
        submitButton.setAttribute("aria-busy", "true");
    }
    registerForm.setAttribute("aria-busy", "true");

    try {
        const result = await register({ fullName, email, phone, password, username }, true);
        if (result.requiresVerification) {
            openEmailVerification(email, result.emailSent);
            return;
        }
        // Giữ lại redirect (nếu khách bị chuyển tới từ trang cần đăng nhập)
        const redirect = new URLSearchParams(window.location.search).get("redirect");
        window.location.href = safeRedirectTarget(redirect)
            ? `login.html?redirect=${encodeURIComponent(redirect)}`
            : "login.html";

    } catch (error) {
        setRegisterError("email", error.message || "Không thể tạo tài khoản. Vui lòng thử lại.");
        document.querySelector("#email").focus();
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            delete submitButton.dataset.loading;
            submitButton.textContent = submitButtonLabel;
            submitButton.removeAttribute("aria-busy");
        }
        registerForm.removeAttribute("aria-busy");
    }
});
