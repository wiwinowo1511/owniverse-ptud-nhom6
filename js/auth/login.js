const loginForm = document.querySelector("#loginForm");

if (loginForm) {
  const emailInput = loginForm.querySelector("#email");
  const passwordInput = loginForm.querySelector("#password");
  const emailError = loginForm.querySelector("#email-error");
  const passwordError = loginForm.querySelector("#password-error");
  const submitButton = loginForm.querySelector('[type="submit"]');
  const submitButtonLabel = submitButton?.textContent.trim();
  const requiredRole = (document.body.dataset.loginRole || "").toLowerCase();

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (submitButton && submitButton.disabled) return;

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const invalidEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    emailError.textContent = invalidEmail ? "Vui lòng nhập email hợp lệ." : "";
    passwordError.textContent = password ? "" : "Vui lòng nhập mật khẩu.";
    emailInput.setAttribute("aria-invalid", String(invalidEmail));
    passwordInput.setAttribute("aria-invalid", String(!password));

    if (invalidEmail || !password) {
      (invalidEmail ? emailInput : passwordInput).focus();
      return;
    }

    if (submitButton) submitButton.disabled = true;
    if (submitButton) {
      submitButton.dataset.loading = "true";
      submitButton.textContent = "Đang đăng nhập...";
      submitButton.setAttribute("aria-busy", "true");
    }
    loginForm.setAttribute("aria-busy", "true");

    try {
      const user = await login(email, password);
      const role = String(user.role || "").toLowerCase();

      if (requiredRole && role !== requiredRole) {
        logout();
        await showAppMessage("Trang này chỉ dành cho tài khoản nghệ sĩ đã được cấp quyền.", {
          type: "error",
          title: "Tài khoản chưa được phân quyền nghệ sĩ"
        });
        return;
      }

      const redirect = new URLSearchParams(window.location.search).get("redirect");
      const requestedPage = safeRedirectTarget(redirect);
      const defaultPage = role === "admin"
        ? "admin.html#dashboard"
        : role === "artist"
          ? "artist-panel/dashboard.html"
          : "account.html";
      const requestedPath = String(requestedPage || "").split(/[?#]/, 1)[0].replace(/^\/+/, "").toLowerCase();
      const isArtistPanelPage = requestedPath.startsWith("artist-panel/");
      const isAdminPage = requestedPath === "admin.html";
      const isCustomerAccountPage = ["account.html", "account-general.html", "checkout.html"].includes(requestedPath);
      const redirectMatchesRole = role === "artist"
        ? isArtistPanelPage || (!isAdminPage && !isCustomerAccountPage)
        : role === "admin"
          ? isAdminPage || (!isArtistPanelPage && !isCustomerAccountPage)
          : !isArtistPanelPage && !isAdminPage;
      const destination = role === "admin" ? defaultPage : requestedPage && redirectMatchesRole ? requestedPage : defaultPage;
      window.location.href = destination;
    } catch (error) {
      await showAppMessage(error.message, { type: "error", title: "Đăng nhập không thành công" });
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        delete submitButton.dataset.loading;
        submitButton.textContent = submitButtonLabel;
        submitButton.removeAttribute("aria-busy");
      }
      loginForm.removeAttribute("aria-busy");
    }
  });

  if (new URLSearchParams(window.location.search).get("reason") === "idle") {
    showAppMessage("Phiên đăng nhập đã tự kết thúc sau 90 phút không hoạt động. Vui lòng đăng nhập lại.", {
      type: "warning",
      title: "Phiên đăng nhập hết hạn"
    });
  }
}
