(function () {
  "use strict";

  let artist = null;

  function valueOf(object, key) {
    if (!object || typeof object !== "object") return undefined;
    const actualKey = Object.keys(object).find(function (item) {
      return item.toLowerCase() === key.toLowerCase();
    });
    return actualKey ? object[actualKey] : undefined;
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).filter(Boolean).slice(-2)
      .map(function (part) { return part.charAt(0); }).join("").toLocaleUpperCase("vi") || "OV";
  }

  function safeUrl(value, allowLocal) {
    const input = String(value || "").trim();
    if (!input || input.startsWith("//")) return "";
    try {
      const url = new URL(input, new URL("../", window.location.href));
      if (url.username || url.password) return "";
      if (url.protocol === "https:" || (allowLocal && url.origin === window.location.origin)) {
        return url.href;
      }
    } catch (error) {
      return "";
    }
    return "";
  }

  function setStatus(message, isError, isSuccess) {
    const status = document.querySelector("[data-profile-status]");
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
    status.classList.toggle("is-success", Boolean(isSuccess));
  }

  function setFormStatus(message, isError, isSuccess) {
    const status = document.querySelector("[data-profile-form-status]");
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
    status.classList.toggle("is-success", Boolean(isSuccess));
  }

  function setProfileImage(image, fallback, source, alt) {
    const url = safeUrl(source, true);
    if (!url) {
      image.hidden = true;
      fallback.hidden = false;
      return;
    }
    image.src = url;
    image.alt = alt;
    image.hidden = false;
    fallback.hidden = true;
    image.onerror = function () {
      image.hidden = true;
      fallback.hidden = false;
    };
  }

  function dateLabel(value) {
    const input = String(value || "").trim();
    if (!input) return "Chưa cập nhật";
    const match = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return input;
    return match[3] + "/" + match[2] + "/" + match[1];
  }

  function defaultFacebookUrl(profile) {
    const slug = String(valueOf(profile, "slug") || "").trim().toLowerCase();
    const links = {
      kairo: "https://www.facebook.com/cortis.bighit",
      rhea: "https://www.facebook.com/BLACKPINKOFFICIAL"
    };
    return links[slug] || "";
  }

  function renderSocials(social, profile) {
    const container = document.querySelector("[data-profile-socials]");
    const empty = document.querySelector("[data-profile-social-empty]");
    container.replaceChildren();
    const links = [
      { key: "facebook", label: "Facebook", icon: "f" },
      { key: "instagram", label: "Instagram", icon: "◎" },
      { key: "youtube", label: "YouTube", icon: "▶" },
      { key: "tiktok", label: "TikTok", icon: "♪" }
    ].map(function (item) {
      const source = valueOf(social, item.key) || (item.key === "facebook" ? defaultFacebookUrl(profile) : "");
      return Object.assign(item, { url: safeUrl(source, false) });
    }).filter(function (item) { return item.url; });

    links.forEach(function (item) {
      const link = document.createElement("a");
      link.className = "artist-profile-social-link";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const icon = document.createElement("span");
      icon.className = "artist-profile-social-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = item.icon;
      const label = document.createElement("span");
      label.textContent = item.label;
      link.append(icon, label);
      container.appendChild(link);
    });
    empty.hidden = links.length > 0;
  }

  function gallerySources(profile) {
    const photos = valueOf(profile, "photos");
    if (Array.isArray(photos) && photos.length) {
      return photos.map(function (photo) { return String(photo || "").trim(); }).filter(Boolean);
    }
    const photo = String(valueOf(profile, "photo") || "").trim();
    return photo ? [photo] : [];
  }

  function renderGallery(profile) {
    const container = document.querySelector("[data-profile-gallery]");
    const empty = document.querySelector("[data-profile-gallery-empty]");
    const photos = gallerySources(profile);
    container.replaceChildren();
    photos.forEach(function (source, index) {
      const url = safeUrl(source, true);
      if (!url) return;
      const tile = document.createElement("div");
      tile.className = "artist-profile-gallery-item";
      const image = document.createElement("img");
      image.src = url;
      image.alt = "Hình ảnh nghệ sĩ " + (index + 1);
      image.loading = "lazy";
      image.onerror = function () { tile.remove(); };
      tile.appendChild(image);
      container.appendChild(tile);
    });
    empty.hidden = container.childElementCount > 0;
  }

  function renderProfile(profile) {
    artist = profile;
    const name = String(valueOf(profile, "name") || "Nghệ sĩ");
    const avatarFallback = document.querySelector("[data-profile-avatar-fallback]");
    avatarFallback.textContent = initials(name);
    document.querySelector("[data-profile-name]").textContent = name;
    document.querySelector("[data-profile-genre]").textContent =
      String(valueOf(profile, "genre") || "Chưa cập nhật thể loại");
    document.querySelector("[data-profile-real-name]").textContent =
      String(valueOf(profile, "realName") || "").trim() || "Chưa cập nhật";
    document.querySelector("[data-profile-birth-date]").textContent =
      dateLabel(valueOf(profile, "birthDate"));
    document.querySelector("[data-profile-debut-date]").textContent =
      dateLabel(valueOf(profile, "debutDate"));
    document.querySelector("[data-profile-hometown]").textContent =
      String(valueOf(profile, "hometown") || "").trim() || "Chưa cập nhật";
    document.querySelector("[data-profile-bio]").textContent =
      String(valueOf(profile, "description") || valueOf(profile, "summary") || "").trim()
        || "Chưa có nội dung giới thiệu.";
    setProfileImage(
      document.querySelector("[data-profile-avatar]"),
      avatarFallback,
      valueOf(profile, "avatar"),
      "Ảnh đại diện " + name
    );
    setProfileImage(
      document.querySelector("[data-profile-cover]"),
      document.querySelector("[data-profile-cover-fallback]"),
      valueOf(profile, "cover"),
      "Ảnh bìa " + name
    );
    renderSocials(valueOf(profile, "social"), profile);
    renderGallery(profile);
    document.querySelectorAll("[data-artist-name]").forEach(function (element) {
      element.textContent = name;
    });
    document.querySelectorAll("[data-artist-initials]").forEach(function (element) {
      element.textContent = initials(name);
    });
  }

  function setImagePreview(image, value) {
    const url = safeUrl(value, true);
    if (!url) {
      image.hidden = true;
      image.removeAttribute("src");
      return;
    }
    image.src = url;
    image.hidden = false;
    image.onerror = function () { image.hidden = true; };
  }

  function renderGalleryFields(photos) {
    const container = document.querySelector("[data-gallery-fields]");
    container.replaceChildren();
    photos.slice(0, 12).forEach(function (source) {
      const row = document.createElement("div");
      row.className = "artist-profile-gallery-field";
      const preview = document.createElement("img");
      preview.alt = "Xem trước ảnh thư viện";
      setImagePreview(preview, source);
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 500;
      input.autocomplete = "off";
      input.placeholder = "images/artists/anh.png hoặc https://...";
      input.value = source;
      input.setAttribute("aria-label", "Đường dẫn ảnh thư viện");
      input.addEventListener("input", function () { setImagePreview(preview, input.value); });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "artist-profile-gallery-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Xóa ảnh khỏi thư viện");
      remove.addEventListener("click", function () {
        row.remove();
      });
      row.append(preview, input, remove);
      container.appendChild(row);
    });
  }

  function populateForm(profile) {
    const form = document.querySelector("[data-profile-form]");
    form.elements.name.value = valueOf(profile, "name") || "";
    form.elements.realName.value = valueOf(profile, "realName") || "";
    form.elements.birthDate.value = valueOf(profile, "birthDate") || "";
    form.elements.genre.value = valueOf(profile, "genre") || "";
    form.elements.debutDate.value = valueOf(profile, "debutDate") || "";
    form.elements.hometown.value = valueOf(profile, "hometown") || "";
    form.elements.description.value = valueOf(profile, "description") || valueOf(profile, "summary") || "";
    form.elements.avatar.value = valueOf(profile, "avatar") || "";
    form.elements.cover.value = valueOf(profile, "cover") || "";
    const social = valueOf(profile, "social") || {};
    form.elements.facebook.value = valueOf(social, "facebook") || defaultFacebookUrl(profile);
    form.elements.instagram.value = valueOf(social, "instagram") || "";
    form.elements.youtube.value = valueOf(social, "youtube") || "";
    form.elements.tiktok.value = valueOf(social, "tiktok") || "";
    setImagePreview(document.querySelector("[data-avatar-preview]"), form.elements.avatar.value);
    setImagePreview(document.querySelector("[data-cover-preview]"), form.elements.cover.value);
    renderGalleryFields(gallerySources(profile));
  }

  function showEditor(show) {
    document.querySelector("[data-profile-view]").hidden = show;
    document.querySelector("[data-profile-editor]").hidden = !show;
    document.querySelector("[data-profile-fields]").disabled = !show;
    if (show) {
      populateForm(artist);
      setFormStatus("", false, false);
      document.querySelector("[data-profile-editor]").scrollIntoView({ behavior: "smooth", block: "start" });
      document.querySelector("[name='name']").focus({ preventScroll: true });
    }
  }

  function validImageReference(value) {
    const input = String(value || "").trim();
    return !input || Boolean(safeUrl(input, true));
  }

  function validSocialReference(value) {
    const input = String(value || "").trim();
    if (!input) return true;
    const url = safeUrl(input, false);
    return Boolean(url && new URL(url).protocol === "https:");
  }

  function readFormPayload() {
    const form = document.querySelector("[data-profile-form]");
    const galleryInputs = Array.from(document.querySelectorAll("[data-gallery-fields] input"));
    const photos = galleryInputs.map(function (input) { return input.value.trim(); }).filter(Boolean);
    if (photos.length > 12) throw new Error("Thư viện ảnh chỉ được phép có tối đa 12 ảnh.");
    const imageReferences = [form.elements.avatar.value, form.elements.cover.value].concat(photos);
    if (imageReferences.some(function (value) { return !validImageReference(value); })) {
      throw new Error("Đường dẫn ảnh phải thuộc website này hoặc bắt đầu bằng HTTPS.");
    }
    const socialReferences = [
      form.elements.facebook.value,
      form.elements.instagram.value,
      form.elements.youtube.value,
      form.elements.tiktok.value
    ];
    if (socialReferences.some(function (value) { return !validSocialReference(value); })) {
      throw new Error("Liên kết mạng xã hội cần là URL HTTPS hợp lệ.");
    }
    const name = form.elements.name.value.trim();
    if (!name) throw new Error("Vui lòng nhập nghệ danh.");
    const description = form.elements.description.value.trim();
    return {
      name: name,
      realName: form.elements.realName.value.trim(),
      birthDate: form.elements.birthDate.value,
      genre: form.elements.genre.value.trim(),
      debutDate: form.elements.debutDate.value,
      hometown: form.elements.hometown.value.trim(),
      description: description,
      summary: description,
      avatar: form.elements.avatar.value.trim(),
      cover: form.elements.cover.value.trim(),
      photo: photos[0] || "",
      photos: photos,
      social: {
        facebook: form.elements.facebook.value.trim(),
        instagram: form.elements.instagram.value.trim(),
        youtube: form.elements.youtube.value.trim(),
        tiktok: form.elements.tiktok.value.trim()
      }
    };
  }

  async function loadProfileStats(artistId) {
    const memberCount = document.querySelector("[data-profile-community-count]");
    const postCount = document.querySelector("[data-profile-post-count]");
    try {
      const communities = await apiRequest("/api/communities", { auth: true });
      if (!Array.isArray(communities)) throw new Error("Dữ liệu cộng đồng không hợp lệ.");
      const community = communities.find(function (item) {
        return Number(valueOf(item, "artistId")) === artistId;
      });
      if (!community) throw new Error("Chưa tìm thấy cộng đồng của nghệ sĩ.");
      const communityId = valueOf(community, "id");
      const [members, posts] = await Promise.all([
        apiRequest("/api/communities/" + encodeURIComponent(communityId) + "/members", { auth: true }),
        apiRequest("/api/communities/" + encodeURIComponent(communityId) + "/posts?section=Artist", { auth: true })
      ]);
      if (!Array.isArray(members) || !Array.isArray(posts)) {
        throw new Error("Dữ liệu thống kê cộng đồng không hợp lệ.");
      }
      memberCount.textContent = new Intl.NumberFormat("vi-VN").format(members.length);
      postCount.textContent = new Intl.NumberFormat("vi-VN").format(posts.length);
    } catch (error) {
      memberCount.textContent = "—";
      postCount.textContent = "—";
      setStatus("Hồ sơ đã tải, nhưng không thể tải thống kê cộng đồng: " +
        (error.message || "lỗi không xác định."), true);
    }
  }

  async function loadProfile() {
    if (typeof apiRequest !== "function") throw new Error("Không khởi tạo được kết nối API.");
    const result = await apiRequest("/api/artists/me", { auth: true });
    if (!result || typeof result !== "object") throw new Error("Dữ liệu hồ sơ nghệ sĩ không hợp lệ.");
    renderProfile(result);
    document.querySelector("[data-profile-view]").hidden = false;
    document.querySelector("[data-profile-edit]").disabled = false;
    setStatus("", false);
    await loadProfileStats(Number(valueOf(result, "id")));
  }

  async function saveProfile(event) {
    event.preventDefault();
    const saveButton = document.querySelector("[data-profile-save]");
    saveButton.disabled = true;
    setFormStatus("Đang lưu thay đổi...", false, false);
    try {
      const payload = readFormPayload();
      const updated = await apiRequest("/api/artists/me", {
        method: "PUT",
        body: payload,
        auth: true
      });
      if (!updated || typeof updated !== "object") throw new Error("Máy chủ trả về hồ sơ không hợp lệ.");
      renderProfile(updated);
      showEditor(false);
      setStatus("Hồ sơ đã được cập nhật.", false, true);
    } catch (error) {
      setFormStatus(error.message || "Không thể lưu hồ sơ. Vui lòng thử lại.", true, false);
    } finally {
      saveButton.disabled = false;
    }
  }

  function init() {
    const form = document.querySelector("[data-profile-form]");
    document.querySelector("[data-profile-edit]").addEventListener("click", function () { showEditor(true); });
    document.querySelector("[data-profile-cancel]").addEventListener("click", function () { showEditor(false); });
    document.querySelector("[data-add-gallery-image]").addEventListener("click", function () {
      const container = document.querySelector("[data-gallery-fields]");
      if (container.querySelectorAll("input").length >= 12) {
        setFormStatus("Thư viện ảnh chỉ được phép có tối đa 12 ảnh.", true, false);
        return;
      }
      const current = Array.from(container.querySelectorAll("input")).map(function (input) { return input.value; });
      current.push("");
      renderGalleryFields(current);
      container.lastElementChild.querySelector("input").focus();
    });
    form.elements.avatar.addEventListener("input", function () {
      setImagePreview(document.querySelector("[data-avatar-preview]"), form.elements.avatar.value);
    });
    form.elements.cover.addEventListener("input", function () {
      setImagePreview(document.querySelector("[data-cover-preview]"), form.elements.cover.value);
    });
    form.addEventListener("submit", saveProfile);
    loadProfile().catch(function (error) {
      setStatus(error.message || "Không thể tải hồ sơ nghệ sĩ.", true);
      document.querySelector("[data-profile-edit]").disabled = true;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
