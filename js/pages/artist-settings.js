(function () {
  "use strict";

  let account = null;
  let saveInProgress = false;

  function valueOf(object, key) {
    if (!object || typeof object !== "object") return "";
    const actualKey = Object.keys(object).find(function (item) {
      return item.toLowerCase() === key.toLowerCase();
    });
    return actualKey ? object[actualKey] : "";
  }

  function setStatus(selector, message, isError, isSuccess) {
    const status = document.querySelector(selector);
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
    status.classList.toggle("is-success", Boolean(isSuccess));
  }

  function fallbackUsername(user) {
    const username = String(valueOf(user, "username") || "").trim();
    return username || "Chưa thiết lập";
  }

  function usernameValue(user) {
    return String(valueOf(user, "username") || "").trim();
  }

  function renderAccount(user) {
    account = user;
    const username = fallbackUsername(user);
    const email = String(valueOf(user, "email") || "");
    const phone = String(valueOf(user, "phone") || "").trim();
    document.querySelector("[data-setting-username]").textContent = username;
    document.querySelector("[data-setting-email]").textContent = email || "Chưa cập nhật";
    document.querySelector("[data-setting-phone]").textContent = phone || "Chưa cập nhật";
    document.querySelectorAll("[data-artist-name]").forEach(function (element) {
      element.textContent = String(valueOf(user, "fullName") || valueOf(user, "name") || "Nghệ sĩ");
    });
    const name = String(valueOf(user, "fullName") || valueOf(user, "name") || "");
    const initials = name.trim().split(/\s+/).filter(Boolean).slice(-2)
      .map(function (part) { return part.charAt(0); }).join("").toLocaleUpperCase("vi") || "OV";
    document.querySelectorAll("[data-artist-initials]").forEach(function (element) {
      element.textContent = initials;
    });
    const form = document.querySelector("[data-settings-form]");
    form.elements.username.value = usernameValue(user);
    form.elements.email.value = email;
    form.elements.phone.value = phone;
    document.querySelector("[data-settings-edit]").disabled = false;
  }

  function showEditor(show) {
    document.querySelector("[data-settings-view]").hidden = show;
    document.querySelector("[data-settings-editor]").hidden = !show;
    document.querySelector("[data-settings-fields]").disabled = !show;
    if (show) {
      const form = document.querySelector("[data-settings-form]");
      form.reset();
      form.elements.username.value = usernameValue(account);
      form.elements.email.value = String(valueOf(account, "email") || "");
      form.elements.phone.value = String(valueOf(account, "phone") || "");
      setStatus("[data-settings-form-status]", "", false, false);
      document.querySelector("[data-password-warning]").hidden = true;
      document.querySelector("[data-settings-editor]").scrollIntoView({ behavior: "smooth", block: "start" });
      form.elements.email.focus({ preventScroll: true });
    }
  }

  function validateForm(form) {
    const email = form.elements.email.value.trim();
    const phone = form.elements.phone.value.trim();
    const username = form.elements.username.value.trim();
    const oldPassword = form.elements.oldPassword.value;
    const newPassword = form.elements.newPassword.value;
    const confirmPassword = form.elements.confirmPassword.value;
    const hasPasswordInput = Boolean(oldPassword || newPassword || confirmPassword);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Vui lòng nhập địa chỉ email hợp lệ.");
    }
    if (email.length > 255) throw new Error("Email không được vượt quá 255 ký tự.");
    if (phone.length > 20) throw new Error("Số điện thoại không được vượt quá 20 ký tự.");
    if (username.length < 3 || username.length > 50 || !/^[A-Za-z0-9._-]+$/.test(username)) {
      throw new Error("Tên đăng nhập cần có 3–50 ký tự gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.");
    }
    if (hasPasswordInput) {
      if (!oldPassword || !newPassword || !confirmPassword) {
        throw new Error("Để đổi mật khẩu, vui lòng điền đủ cả ba ô mật khẩu.");
      }
      if (newPassword.length < 8) throw new Error("Mật khẩu mới cần có ít nhất 8 ký tự.");
      if (newPassword !== confirmPassword) throw new Error("Mật khẩu nhập lại không khớp.");
      if (newPassword === oldPassword) throw new Error("Mật khẩu mới phải khác mật khẩu hiện tại.");
    }
    return { username: username, email: email, phone: phone, hasPasswordInput: hasPasswordInput };
  }

  async function saveSettings(event) {
    event.preventDefault();
    if (saveInProgress) return;

    const form = document.querySelector("[data-settings-form]");
    const saveButton = document.querySelector("[data-settings-save]");
    let accountUpdated = false;
    let passwordChanged = false;
    saveInProgress = true;
    saveButton.disabled = true;
    setStatus("[data-settings-form-status]", "Đang lưu thay đổi...", false, false);

    try {
      const values = validateForm(form);
      const updated = await updateProfile({
        fullName: String(valueOf(account, "fullName") || ""),
        username: values.username,
        email: values.email,
        phone: values.phone
      });
      accountUpdated = true;
      renderAccount(updated);

      if (values.hasPasswordInput) {
        try {
          await changePassword(form.elements.oldPassword.value, form.elements.newPassword.value);
        } catch (error) {
          const message = error.message || "Không thể đổi mật khẩu.";
          setStatus(
            "[data-settings-form-status]",
            "Thông tin tài khoản đã được lưu, nhưng mật khẩu chưa đổi: " + message,
            true,
            false
          );
          return;
        }

        passwordChanged = true;
        setStatus("[data-settings-form-status]", "Đổi mật khẩu thành công. Đang chuyển đến đăng nhập...", false, true);
        window.setTimeout(function () { window.location.replace("login.html"); }, 1600);
        return;
      }

      showEditor(false);
      setStatus("[data-settings-status]", "Thông tin tài khoản đã được cập nhật.", false, true);
    } catch (error) {
      const prefix = accountUpdated ? "Thông tin tài khoản đã được lưu. " : "";
      setStatus(
        "[data-settings-form-status]",
        prefix + (error.message || "Không thể lưu thay đổi. Vui lòng thử lại."),
        true,
        false
      );
    } finally {
      saveInProgress = false;
      saveButton.disabled = passwordChanged;
    }
  }

  async function loadSettings() {
    if (typeof apiRequest !== "function") throw new Error("Không khởi tạo được kết nối API.");
    const user = await apiRequest("/api/users/me", { auth: true });
    if (!user || typeof user !== "object") throw new Error("Dữ liệu tài khoản không hợp lệ.");
    renderAccount(user);
    document.querySelector("[data-settings-view]").hidden = false;
    setStatus("[data-settings-status]", "", false, false);
  }

  function init() {
    document.querySelector("[data-settings-edit]").addEventListener("click", function () { showEditor(true); });
    document.querySelector("[data-settings-cancel]").addEventListener("click", function () { showEditor(false); });
    document.querySelector("[data-settings-form]").addEventListener("submit", saveSettings);
    ["oldPassword", "newPassword", "confirmPassword"].forEach(function (name) {
      document.querySelector("[name='" + name + "']").addEventListener("input", function () {
        const hasPasswordInput = Array.from(
          document.querySelectorAll("[name='oldPassword'], [name='newPassword'], [name='confirmPassword']")
        ).some(function (input) { return input.value.length > 0; });
        document.querySelector("[data-password-warning]").hidden = !hasPasswordInput;
      });
    });
    loadSettings().catch(function (error) {
      setStatus("[data-settings-status]", error.message || "Không thể tải thông tin tài khoản.", true, false);
      document.querySelector("[data-settings-edit]").disabled = true;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
