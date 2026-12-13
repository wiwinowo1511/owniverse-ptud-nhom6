document.addEventListener("DOMContentLoaded", async function () {
  const profileDialog = document.getElementById("profile-dialog");
  const passwordDialog = document.getElementById("password-dialog");
  const logoutDialog = document.getElementById("logout-dialog");
  const profileForm = document.getElementById("profile-form");
  const passwordForm = document.getElementById("change-password-form");
  const saveStatus = document.getElementById("profile-save-status");
  const passwordSaveStatus = document.getElementById("password-save-status");
  const passwordChangeStatus = document.getElementById("password-change-status");
  const passwordChangeButton = document.getElementById("password-change-open");
  const confirmLogoutButton = document.getElementById("confirm-logout");
  const navigationLinks = Array.from(
    document.querySelectorAll(".account-navigation-link[href^='#']")
  );

  if (
    !(profileDialog instanceof HTMLDialogElement) ||
    !(passwordDialog instanceof HTMLDialogElement) ||
    !(logoutDialog instanceof HTMLDialogElement) ||
    !(profileForm instanceof HTMLFormElement) ||
    !(passwordForm instanceof HTMLFormElement) ||
    !(saveStatus instanceof HTMLElement) ||
    !(passwordSaveStatus instanceof HTMLElement) ||
    !(passwordChangeStatus instanceof HTMLElement) ||
    !(passwordChangeButton instanceof HTMLButtonElement) ||
    !(confirmLogoutButton instanceof HTMLButtonElement)
  ) {
    console.error("Account page initialization failed: required account elements are missing.");
    return;
  }

  if (!isLoggedIn()) {
    goToLogin("account.html");
    return;
  }

  let currentUser;
  try {
    currentUser = await refreshCurrentUser();
  } catch (error) {
    goToLogin("account.html");
    return;
  }

  const profileFields = {
    name: document.getElementById("edit-name"),
    email: document.getElementById("edit-email"),
    phone: document.getElementById("edit-phone")
  };
  const profileElements = {
    name: document.getElementById("profile-name"),
    email: document.getElementById("profile-email"),
    personalName: document.getElementById("personal-name"),
    personalEmail: document.getElementById("personal-email"),
    personalPhone: document.getElementById("personal-phone"),
    addressName: document.getElementById("address-name"),
    addressPhone: document.getElementById("address-phone"),
    avatar: document.getElementById("account-avatar"),
    memberSince: document.getElementById("member-since")
  };
  let profile = {
    name: currentUser.fullName || "",
    email: currentUser.email || "",
    phone: currentUser.phone || ""
  };

  function showSaveStatus(message) {
    saveStatus.textContent = message;
    saveStatus.hidden = false;
  }

  function showPasswordSaveStatus(message) {
    passwordSaveStatus.textContent = message;
    passwordSaveStatus.hidden = false;
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "OV";
    return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toLocaleUpperCase("vi");
  }

  function renderProfile() {
    profileElements.name.textContent = profile.name;
    profileElements.email.textContent = profile.email;

    profileElements.personalName.textContent = profile.name;
    profileElements.personalEmail.textContent = profile.email;
    profileElements.personalPhone.textContent =
      profile.phone || "Chưa cập nhật";

    profileElements.avatar.textContent =
      getInitials(profile.name);

    profileElements.avatar.setAttribute(
      "aria-label",
      `Ảnh đại diện chữ cái ${getInitials(profile.name)}`
    );

    profileElements.memberSince.textContent =
      formatDate(currentUser.createdAt);
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "—"
      : new Intl.DateTimeFormat("vi-VN").format(date);
  }

  function renderOrders(data) {
    const orderCount = document.getElementById("account-order-count");
    const processingCount = document.getElementById("account-processing-count");
    const ordersBody = document.getElementById("account-orders-body");
    const emptyState = document.getElementById("account-orders-empty");
    orderCount.textContent = String(data.totalOrders || 0);
    processingCount.textContent = String(data.processingOrders || 0);
    ordersBody.replaceChildren();

    const recentOrders = Array.isArray(data.recentOrders)
      ? data.recentOrders
      : [];

    const tableWrap = document.querySelector(
      "#orders .account-table-wrap"
    );

    const hasOrders = recentOrders.length > 0;

    emptyState.hidden = hasOrders;

    if (tableWrap) {
      tableWrap.hidden = !hasOrders;
    }

    if (!hasOrders) return;

    const statusLabels = {
      Pending: "Chờ xác nhận",
      Confirmed: "Đã xác nhận",
      Processing: "Đang xử lý",
      Shipping: "Đang giao",
      Delivered: "Đã giao",
      Cancelled: "Đã hủy"
    };
    const money = new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0
    });

    recentOrders.forEach(function (order) {
      const row = document.createElement("tr");
      const orderCode = document.createElement("td");
      orderCode.dataset.label = "Mã đơn hàng";
      orderCode.textContent = order.orderCode || `#${order.orderId}`;

      const createdAt = document.createElement("td");
      createdAt.dataset.label = "Ngày đặt";
      createdAt.textContent = formatDate(order.createdAt);

      const total = document.createElement("td");
      total.dataset.label = "Tổng tiền";
      total.textContent = money.format(Number(order.totalAmount) || 0);

      const statusCell = document.createElement("td");
      statusCell.dataset.label = "Trạng thái";
      const status = document.createElement("span");
      status.className = "order-status";
      if (["Pending", "Confirmed", "Processing", "Shipping"].includes(order.orderStatus)) {
        status.classList.add("order-status--processing");
      }
      status.textContent = statusLabels[order.orderStatus] || order.orderStatus || "Không rõ";
      statusCell.appendChild(status);

      const detailCell = document.createElement("td");
      detailCell.dataset.label = "Chi tiết";

      const detailButton = document.createElement("button");
      detailButton.type = "button";
      detailButton.className = "account-order-detail-button";
      detailButton.dataset.accountOrderId = String(order.id ?? order.orderId);
      detailButton.textContent = "Chi tiết →";

      detailCell.appendChild(detailButton);

      row.append(orderCode, createdAt, total, statusCell, detailCell);
      ordersBody.appendChild(row);
    });
  }

  function renderOrdersError(error) {
    const body = document.getElementById("account-orders-body");
    const emptyState = document.getElementById("account-orders-empty");
    const orderCount = document.getElementById("account-order-count");
    const processingCount = document.getElementById("account-processing-count");

    if (orderCount) {
      orderCount.textContent = "—";
    }

    if (processingCount) {
      processingCount.textContent = "—";
    }

    if (emptyState) {
      emptyState.hidden = true;
    }

    if (!body) return;

    const tableWrap = body.closest(".account-table-wrap");

    if (tableWrap) {
      tableWrap.hidden = false;
    }

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.className = "account-load-error";
    cell.textContent = error.message || "Không thể tải danh sách đơn hàng.";

    row.appendChild(cell);
    body.appendChild(row);
  }

  function renderAddresses(items) {
    window.OwniverseAddresses.render(items);
  }

  function renderAddressesError(error) {
    const list = document.getElementById("account-address-list");
    const message = document.createElement("p");
    message.className = "account-load-error";
    message.setAttribute("role", "status");
    message.textContent = error.message || "Không thể tải địa chỉ.";
    list.replaceChildren(message);
  }

  function renderCommunities(items) {
    window.OwniverseCommunities.render(items);
  }

  function renderCommunitiesError(error) {
    const summary = document.getElementById("account-community-summary");
    const list = document.getElementById("account-community-list");
    const emptyState = document.getElementById("account-communities-empty");
    summary.textContent = error.message || "Không thể tải danh sách cộng đồng.";
    summary.classList.add("account-load-error");
    list.replaceChildren();
    emptyState.hidden = true;
  }

  async function refreshJoinedCommunities() {
    try {
      renderCommunities(await apiRequest("/api/users/me/communities", { auth: true }));
    } catch (error) {
      console.error("Could not refresh joined communities", error);
      if (!isLoggedIn()) {
        goToLogin("account.html");
        return;
      }
      renderCommunitiesError(error);
    }
  }

  window.addEventListener("owniverse:community-membership-updated", refreshJoinedCommunities);
  window.addEventListener("storage", function (event) {
    if (event.key === "owniverse_community_membership_updated") refreshJoinedCommunities();
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) refreshJoinedCommunities();
  });

  function openProfileDialog() {
    profileFields.name.value = profile.name;
    profileFields.email.value = profile.email;
    profileFields.phone.value = profile.phone;
    if (!saveStatus.hidden) saveStatus.hidden = true;
    profileDialog.showModal();
    profileFields.name.focus();
  }

  document.querySelectorAll("#edit-profile-open, [data-open-profile]").forEach(function (button) {
    button.addEventListener("click", openProfileDialog);
  });

  document.querySelectorAll("[data-close-profile]").forEach(function (button) {
    button.addEventListener("click", function () {
      profileDialog.close();
    });
  });

  profileDialog.addEventListener("click", function (event) {
    if (event.target === profileDialog) profileDialog.close();
  });

  profileForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;

    const nextProfile = {
      name: profileFields.name.value.trim(),
      email: profileFields.email.value.trim(),
      phone: profileFields.phone.value.trim()
    };

    if (!nextProfile.name || !nextProfile.email) {
      showSaveStatus("Vui lòng nhập họ tên và email hợp lệ.");
      return;
    }

    try {
      const updatedUser = await updateProfile({
        fullName: nextProfile.name,
        email: nextProfile.email,
        phone: nextProfile.phone
      });
      profile = {
        name: updatedUser.fullName,
        email: updatedUser.email,
        phone: updatedUser.phone
      };
      renderProfile();
      saveStatus.hidden = true;
      profileDialog.close();
    } catch (error) {
      showSaveStatus(error.message);
    }
  });

  document.querySelectorAll("[data-close-logout]").forEach(function (button) {
    button.addEventListener("click", function () {
      logoutDialog.close();
    });
  });

  logoutDialog.addEventListener("click", function (event) {
    if (event.target === logoutDialog) logoutDialog.close();
  });

  passwordChangeButton.addEventListener("click", function () {
    passwordForm.reset();
    passwordSaveStatus.hidden = true;
    passwordDialog.showModal();
    document.getElementById("current-password").focus();
  });

  document.querySelectorAll("[data-close-password]").forEach(function (button) {
    button.addEventListener("click", function () {
      passwordDialog.close();
    });
  });

  passwordDialog.addEventListener("click", function (event) {
    if (event.target === passwordDialog) passwordDialog.close();
  });

  passwordForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!passwordForm.reportValidity()) return;

    const oldPassword = document.getElementById("current-password").value;
    const newPassword = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    if (newPassword !== confirmPassword) {
      showPasswordSaveStatus("Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      await changePassword(oldPassword, newPassword);
      passwordForm.reset();
      passwordDialog.close();
      passwordChangeStatus.textContent = "Đổi mật khẩu thành công. Vui lòng đăng nhập lại.";
      passwordChangeStatus.hidden = false;
      window.setTimeout(function () {
        goToLogin();
      }, 1000);
    } catch (error) {
      showPasswordSaveStatus(error.message);
    }
  });

  confirmLogoutButton.addEventListener("click", function () {
    logout();
    window.location.href = HOME_PAGE;
  });

  /* ==========================================
     ACCOUNT - TAB NAVIGATION
     ========================================== */

  const accountTabIds = [
    "overview",
    "personal-info",
    "orders",
    "wishlist",
    "addresses",
    "security",
    "communities"
  ];

  function switchAccountTab(sectionId, updateUrl = true) {
    if (!accountTabIds.includes(sectionId)) {
      sectionId = "overview";
    }

    if (!document.getElementById(sectionId)) {
      sectionId = "overview";
    }

    // Các nội dung hiển thị trên trang tổng quan
    const visibleSections = sectionId === "overview"
      ? ["overview", "orders", "wishlist"]
      : [sectionId];

    // Ẩn hoặc hiện nội dung
    accountTabIds.forEach(function (id) {
      const section = document.getElementById(id);

      if (section) {
        section.hidden = !visibleSections.includes(id);
      }
    });

    // Xử lý khung chứa các thẻ thông tin
    const detailGrid = document.querySelector(
      ".account-detail-grid"
    );

    if (detailGrid) {
      detailGrid.hidden = !visibleSections.some(function (id) {
        const section = document.getElementById(id);

        return section && detailGrid.contains(section);
      });
    }

    // Cập nhật trạng thái Sidebar
    navigationLinks.forEach(function (link) {
      const id = link.getAttribute("href").slice(1);
      const isActive = id === sectionId;

      link.classList.toggle("is-active", isActive);

      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    // Lưu tab hiện tại trên URL
    if (updateUrl) {
      history.replaceState(null, "", "#" + sectionId);
    }

    // Cập nhật trạng thái giao diện
    const content = document.querySelector(".account-content");

    if (content) {
      content.dataset.activeTab = sectionId;
    }
  }

  navigationLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();

      const sectionId = link.getAttribute("href").slice(1);

      // Giữ nguyên chức năng đăng xuất
      if (sectionId === "sign-out") {
        logoutDialog.showModal();
        return;
      }

      switchAccountTab(sectionId);
    });
  });

  // Hỗ trợ các nút chuyển tab bên trong nội dung
  document.querySelectorAll("[data-account-tab]")
    .forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();

        switchAccountTab(
          button.dataset.accountTab
        );
      });
    });

  // Hỗ trợ truy cập trực tiếp bằng đường dẫn hash
  window.addEventListener("hashchange", function () {
    switchAccountTab(
      window.location.hash.slice(1),
      false
    );
  });

  // Tab mặc định khi mở trang
  switchAccountTab(
    window.location.hash.slice(1) || "overview",
    false
  );

  function loadAccountSection(path, renderSuccess, renderError) {
    apiRequest(path, { auth: true }).then(function (data) {
      if (!isLoggedIn()) {
        goToLogin("account.html");
        return;
      }
      renderSuccess(data);
    }).catch(function (error) {
      if (!isLoggedIn()) {
        goToLogin("account.html");
        return;
      }
      renderError(error);
    });
  }

  renderProfile();
  loadAccountSection("/api/users/me/orders", renderOrders, renderOrdersError);
  loadAccountSection("/api/users/me/addresses", renderAddresses, renderAddressesError);
  loadAccountSection("/api/users/me/communities", renderCommunities, renderCommunitiesError);
});

/* ==========================================
   OWNIVERSE - ACCOUNT WISHLIST
   ========================================== */

async function renderAccountWishlist() {
  const container = document.getElementById(
    "account-wishlist-list"
  );

  const status = document.getElementById(
    "account-wishlist-status"
  );

  const count = document.getElementById(
    "account-wishlist-count"
  );

  const overviewCount = document.getElementById(
    "account-wishlist-stat-count"
  );

  const emptyState = document.getElementById(
    "account-wishlist-empty"
  );

  if (!container || !status || !count || !emptyState) return;
  if (!isLoggedIn()) return;

  emptyState.hidden = true;

  container.replaceChildren();
  status.hidden = false;
  status.textContent = "Đang tải sản phẩm yêu thích…";
  count.textContent = "—";
  if (overviewCount) overviewCount.textContent = "—";

  try {
    const ids = await OwniverseWishlist.getIds();

    count.textContent = ids.length;
    if (overviewCount) overviewCount.textContent = ids.length;

    if (ids.length === 0) {
      status.hidden = true;
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    const products = ids.map(getProductById);

    if (products.some(product => !product)) {
      throw new Error("Wishlist chứa sản phẩm không có trong catalog.");
    }

    status.hidden = true;

    products.forEach(product => {
      const productId = product.id;

      const card = document.createElement("article");
      card.className = "account-wishlist-item";

      const info = document.createElement("div");
      info.className = "account-wishlist-info";

      const name = document.createElement("h3");

      name.textContent = product.name;

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = name.textContent;
      image.loading = "lazy";
      image.addEventListener("error", () => {
        image.remove();
      });
      card.appendChild(image);

      const price = document.createElement("p");
      price.textContent =
        Number.isFinite(Number(product.price))
          ? new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND"
          }).format(Number(product.price))
          : "Xem giá tại trang sản phẩm";

      const actions = document.createElement("div");
      actions.className = "account-wishlist-actions";

      const link = document.createElement("a");
      link.className =
        "account-button account-button--outline";

      link.href = getProductDetailUrl(productId);

      link.textContent = "Xem sản phẩm";

      const removeButton =
        document.createElement("button");

      removeButton.type = "button";
      removeButton.className =
        "account-wishlist-remove";

      removeButton.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/>
    </svg>
`;

      removeButton.title = "Bỏ yêu thích";

      removeButton.setAttribute(
        "aria-label",
        "Bỏ yêu thích " + name.textContent
      );

      removeButton.addEventListener(
        "click",
        async () => {
          removeButton.disabled = true;

          try {
            await OwniverseWishlist.remove(
              productId
            );

            await renderAccountWishlist();

          } catch (error) {
            status.hidden = false;
            status.textContent =
              error.message ||
              "Không thể xóa sản phẩm.";

            removeButton.disabled = false;
          }
        }
      );

      actions.append(link, removeButton);

      if (product.artist) {
        const artist = document.createElement("span");
        artist.className = "account-wishlist-artist";
        artist.textContent = product.artist;
        info.appendChild(artist);
      }

      info.append(name, price);

      info.appendChild(actions);

      card.appendChild(info);
      container.appendChild(card);
    });

  } catch (error) {
    count.textContent = "—";
    if (overviewCount) overviewCount.textContent = "—";
    status.hidden = false;

    status.textContent =
      error.message ||
      "Không thể tải danh sách yêu thích.";
  }
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    renderAccountWishlist,
    { once: true }
  );
} else {
  renderAccountWishlist();
}


/* ==========================================
   OWNIVERSE - ORDER DETAIL
   ========================================== */

async function openAccountOrderDetail(orderId) {
  orderId = Number(orderId);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return;
  }

  if (!isLoggedIn()) {
    goToLogin("account.html");
    return;
  }

  const dialog = document.getElementById(
    "order-detail-dialog"
  );

  const content = document.getElementById(
    "order-detail-content"
  );

  if (!dialog || !content) return;

  const requestId = String(
    Number(dialog.dataset.requestId || 0) + 1
  );

  dialog.dataset.requestId = requestId;

  content.textContent =
    "Đang tải thông tin đơn hàng…";

  if (!dialog.open) {
    dialog.showModal();
  }

  try {
    const order = await apiRequest(
      `/api/orders/${orderId}`,
      { auth: true }
    );

    try {
      const paymentData = await apiRequest(
        `/api/orders/${orderId}/payment`,
        { auth: true }
      );

      order.payment = paymentData?.payment ?? null;

    } catch (error) {
      order.paymentLoadError = true;
    }

    // Tải thông tin vận chuyển GHN
    try {
      order.shippingTracking = await apiRequest(
        `/api/orders/${orderId}/tracking`,
        {
          auth: true
        }
      );

    } catch (error) {
      order.trackingLoadError = true;
    }

    if (dialog.dataset.requestId !== requestId) {
      return;
    }

    renderAccountOrderDetail(order);

  } catch (error) {
    if (dialog.dataset.requestId !== requestId) {
      return;
    }

    if (!isLoggedIn()) {
      goToLogin("account.html");
      return;
    }

    content.textContent =
      error.message ||
      "Không thể tải thông tin đơn hàng.";
  }
}

function ghnTrackingStatusLabel(status) {
  const key = String(status || "").toLowerCase();

  const labels = {
    ready_to_pick: "Chờ lấy hàng",
    picking: "Nhân viên GHN đang đến lấy hàng",
    money_collect_picking: "Đang thu tiền khi lấy hàng",
    picked: "GHN đã lấy hàng",
    storing: "Đang lưu tại kho GHN",
    sorting: "Đang phân loại hàng",
    transporting: "Đang vận chuyển",
    delivering: "Đang giao đến người nhận",
    money_collect_delivering: "Đang thu tiền giao hàng",
    delivered: "Giao hàng thành công",
    delivery_fail: "Giao hàng chưa thành công",
    waiting_to_return: "Chờ hoàn hàng",
    return: "Đã yêu cầu hoàn hàng",
    return_transporting: "Đang vận chuyển hoàn hàng",
    return_sorting: "Đang phân loại hàng hoàn",
    returning: "Đang hoàn hàng",
    return_fail: "Hoàn hàng chưa thành công",
    returned: "Đã hoàn hàng",
    cancel: "Vận đơn đã bị hủy",
    exception: "Đơn hàng gặp sự cố",
    damage: "Hàng hóa bị hư hỏng",
    lost: "Hàng hóa bị thất lạc",
    scrap: "Hàng hóa đã bị tiêu hủy",

    // Trạng thái nội bộ Owniverse
    preparing: "Đang chuẩn bị giao hàng",
    pickedup: "Đã lấy hàng",
    intransit: "Đang vận chuyển",
    failed: "Vận chuyển gặp sự cố"
  };

  return Object.prototype.hasOwnProperty.call(
    labels, key
  )
    ? labels[key]
    : (key || "Chưa xác định");
}

function formatTrackingTime(value) {
  if (!value) return "Chưa có thông tin";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Chưa có thông tin"
    : date.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh"
      });
}

function renderAccountOrderDetail(order) {
  const content = document.getElementById(
    "order-detail-content"
  );

  if (!content) return;

  content.replaceChildren();

  function element(tag, text, className) {
    const node = document.createElement(tag);

    if (text !== undefined) {
      node.textContent = text;
    }

    if (className) {
      node.className = className;
    }

    return node;
  }

  function money(value) {
    if (
      value === null ||
      value === undefined ||
      !Number.isFinite(Number(value))
    ) {
      return "—";
    }

    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND"
    }).format(Number(value));
  }

  const ICON_PATHS = {
    package: "M21 8 12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8",
    truck: "M2 6h12v10H2zM14 10h5l3 3v3h-8zM7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z",
    pin: "M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    note: "M4 6h16M4 12h16M4 18h10",
    card: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18",
    wallet: "M3 7a2 2 0 0 1 2-2h13v3H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z",
    clock: "M12 6v6l4 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
    x: "M6 6l12 12M18 6L6 18",
    cart: "M9 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM20 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"
  };

  function icon(name) {
    const svg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg"
    );
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "od-ic");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path"
    );
    path.setAttribute("d", ICON_PATHS[name] || "");
    svg.appendChild(path);

    return svg;
  }

  function starThumb() {
    const svg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg"
    );
    svg.setAttribute("viewBox", "0 0 64 48");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path"
    );
    path.setAttribute(
      "d",
      "M32 4C33.8 16.5 37.5 20.2 50 22C37.5 23.8 33.8 27.5 32 40C30.2 27.5 26.5 23.8 14 22C26.5 20.2 30.2 16.5 32 4Z"
    );
    svg.appendChild(path);

    return svg;
  }

  const COPY_SVG = '<svg class="c" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg class="t" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function copyButton(value, label) {
    const button = element("button", undefined, "od-cp");
    button.type = "button";
    button.title = label || "Sao chép";
    button.setAttribute("aria-label", label || "Sao chép");
    button.innerHTML = COPY_SVG;

    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(String(value));
      } catch {
        /* vẫn hiện trạng thái đã bấm */
      }

      button.classList.add("ok");
      window.setTimeout(() => button.classList.remove("ok"), 1500);
    });

    return button;
  }

  function cardWithTitle(iconName, title) {
    const card = element("section", undefined, "od-card");
    const heading = element("h3");
    heading.append(icon(iconName), element("span", title));
    card.appendChild(heading);
    return card;
  }

  function addRow(parent, label, value, extraClass) {
    const row = element(
      "div",
      undefined,
      "od-row" + (extraClass ? " " + extraClass : "")
    );

    row.append(
      element("span", label),
      element("span", value ?? "—")
    );

    parent.appendChild(row);
  }

  const status = String(
    order.status || ""
  ).toLowerCase();

  const cancelled = status === "cancelled" || status === "canceled";

  const paymentLabels = {
    pending: "Chờ thanh toán",
    paid: "Đã thanh toán",
    success: "Thanh toán thành công",
    completed: "Thanh toán hoàn tất",
    failed: "Thanh toán thất bại",
    cancelled: "Đã hủy thanh toán",
    refunded: "Đã hoàn tiền"
  };

  const paymentStatusKey = String(
    order.payment?.paymentStatus || ""
  ).toLowerCase();

  /* HERO: MÃ ĐƠN + CHIP + TỔNG */

  const hero = element("div", undefined, "od-hero");

  const heroLeft = element("div");
  heroLeft.appendChild(
    element("p", "MÃ ĐƠN HÀNG", "od-lbl")
  );

  const orderCode = order.code || `#${order.id}`;
  const codeLine = element("div", undefined, "od-code");
  codeLine.append(
    element("b", orderCode),
    copyButton(orderCode, "Sao chép mã đơn hàng")
  );
  heroLeft.appendChild(codeLine);

  const chips = element("div", undefined, "od-chips");

  const statusChip = element(
    "span",
    undefined,
    "od-chip" + (cancelled ? " bad" : "")
  );
  const statusDot = element("span", undefined, "d");
  statusChip.append(
    statusDot,
    element("span", order.statusLabel || order.status || "—")
  );
  chips.appendChild(statusChip);

  if (!order.paymentLoadError && order.payment) {
    const paidOk = ["paid", "success", "completed"].includes(paymentStatusKey);
    const paidBad = ["failed", "cancelled", "refunded"].includes(paymentStatusKey);
    const paymentChip = element(
      "span",
      undefined,
      "od-chip" + (paidOk ? " ok" : paidBad ? " bad" : "")
    );
    paymentChip.append(
      element("span", undefined, "d"),
      element(
        "span",
        paymentLabels[paymentStatusKey] ||
          order.payment.paymentStatus ||
          "Chưa xác định"
      )
    );
    chips.appendChild(paymentChip);
  }

  heroLeft.appendChild(chips);

  const orderDate = order.createdAt
    ? new Date(order.createdAt)
    : null;

  if (orderDate && !Number.isNaN(orderDate.getTime())) {
    heroLeft.appendChild(
      element(
        "span",
        "Đặt lúc " + orderDate.toLocaleString("vi-VN"),
        "od-date"
      )
    );
  }

  const heroTotal = element("div", undefined, "od-tot");
  heroTotal.appendChild(
    element("span", "Tổng thanh toán", "od-lbl")
  );
  const totalValue = element("b", money(order.totalAmount));
  heroTotal.appendChild(totalValue);

  hero.append(heroLeft, heroTotal);
  content.appendChild(hero);

  /* TIẾN TRÌNH TRẠNG THÁI */

  const progressCard = cardWithTitle(
    "package",
    "Trạng thái đơn hàng"
  );

  const progressList = element(
    "ol",
    undefined,
    "od-steps" + (cancelled ? " off" : "")
  );

  if (!cancelled) {
    const stages = [
      { key: "pending", label: "Đã đặt hàng" },
      { key: "confirmed", label: "Đã xác nhận" },
      { key: "processing", label: "Đang chuẩn bị hàng" },
      { key: "shipping", label: "Đang vận chuyển" },
      { key: "completed", label: "Hoàn thành" }
    ];

    const normalizedStatus =
      status === "delivered" ? "completed" : status;

    const currentIndex = stages.findIndex(
      (stage) => stage.key === normalizedStatus
    );

    if (currentIndex >= 0) {
      progressList.style.setProperty(
        "--od-p",
        String(currentIndex / (stages.length - 1))
      );

      stages.forEach((stage, index) => {
        const item = element("li");

        if (index < currentIndex) {
          item.className = "done";
        }

        if (index === currentIndex) {
          item.classList.add("cur");
          item.setAttribute("aria-current", "step");
        }

        item.append(
          element(
            "span",
            index < currentIndex ? "✓" : String(index + 1),
            "n"
          ),
          element("span", stage.label, "t")
        );

        progressList.appendChild(item);
      });
    } else {
      progressCard.appendChild(
        element(
          "p",
          order.statusLabel ||
            order.status ||
            "Chưa xác định trạng thái",
          "od-note od-note-neutral"
        )
      );
    }
  } else {
    ["Đã đặt hàng", "Đã xác nhận", "Chuẩn bị hàng", "Vận chuyển", "Hoàn thành"]
      .forEach((label, index) => {
        const item = element("li");
        item.append(
          element("span", String(index + 1), "n"),
          element("span", label, "t")
        );
        progressList.appendChild(item);
      });
  }

  progressCard.appendChild(progressList);

  if (cancelled) {
    progressCard.appendChild(
      element("p", "Đơn hàng đã được hủy.", "od-note")
    );
  }

  content.appendChild(progressCard);

  /* VẬN CHUYỂN GHN */

  const shippingCard = cardWithTitle("truck", "Vận chuyển");

  const shipment = order.shippingTracking;

  if (order.trackingLoadError) {
    const empty = element("div", undefined, "od-empty");
    empty.append(
      (() => {
        const box = element("div", undefined, "tr");
        box.appendChild(icon("clock"));
        return box;
      })(),
      element(
        "div",
        "Chưa tải được thông tin vận chuyển. " +
          "Vui lòng bấm Cập nhật trạng thái để thử lại."
      )
    );
    shippingCard.appendChild(empty);

  } else if (!shipment || !shipment.hasShipment) {
    const empty = element("div", undefined, "od-empty");
    empty.append(
      (() => {
        const box = element("div", undefined, "tr");
        box.appendChild(icon("clock"));
        return box;
      })(),
      element(
        "div",
        cancelled
          ? "Đơn đã hủy nên không có vận chuyển."
          : "Chưa có vận đơn. Mã vận đơn sẽ hiện ở đây ngay khi cửa hàng bàn giao cho đơn vị vận chuyển."
      )
    );
    shippingCard.appendChild(empty);

  } else {
    const live = element("div", undefined, "od-ship-live");

    const truckBox = element("div", undefined, "tr");
    truckBox.appendChild(icon("truck"));

    const liveInfo = element("div");
    liveInfo.appendChild(
      element(
        "b",
        shipment.carrier === "GHN"
          ? "Giao Hàng Nhanh (GHN)"
          : shipment.carrier || "Đơn vị vận chuyển"
      )
    );
    liveInfo.appendChild(
      element(
        "span",
        "Mã vận đơn: " +
          (shipment.trackingCode || "Chưa có") +
          " · " +
          ghnTrackingStatusLabel(
            shipment.providerStatus || shipment.shipmentStatus
          ),
        "od-lbl"
      )
    );

    live.append(truckBox, liveInfo);

    if (shipment.trackingCode) {
      const copyBtn = copyButton(
        shipment.trackingCode,
        "Sao chép mã vận đơn"
      );
      copyBtn.style.marginLeft = "auto";
      live.appendChild(copyBtn);
    }

    shippingCard.appendChild(live);

    addRow(
      shippingCard,
      "Thời gian giao dự kiến",
      formatTrackingTime(shipment.estimatedDeliveryAt)
    );

    if (shipment.source === "ghn") {
      addRow(
        shippingCard,
        "GHN cập nhật lần cuối",
        formatTrackingTime(shipment.providerUpdatedAt)
      );
    } else {
      addRow(
        shippingCard,
        "Lần đồng bộ gần nhất",
        formatTrackingTime(shipment.lastSyncedAt)
      );
    }

    const events = Array.isArray(shipment.events)
      ? shipment.events
      : [];

    if (events.length) {
      shippingCard.appendChild(
        element("p", "Lịch sử vận chuyển", "od-lbl")
      );

      const eventsList = element(
        "ol",
        undefined,
        "od-events"
      );

      events.forEach((event) => {
        const item = element("li");
        item.append(
          element(
            "strong",
            ghnTrackingStatusLabel(
              event.providerStatus || event.status
            )
          ),
          element(
            "small",
            formatTrackingTime(event.eventAt)
          )
        );
        eventsList.appendChild(item);
      });

      shippingCard.appendChild(eventsList);
    }
  }

  /* HAI CỘT: SẢN PHẨM/CHI PHÍ | NGƯỜI NHẬN/THANH TOÁN */

  const cols = element("div", undefined, "od-cols");
  const leftStack = element("div", undefined, "od-stack");
  const rightStack = element("div", undefined, "od-stack");
  rightStack.appendChild(shippingCard);

  const productsCard = cardWithTitle(
    "package",
    "Sản phẩm đã đặt"
  );

  const items = Array.isArray(order.items) ? order.items : [];

  if (items.length === 0) {
    productsCard.appendChild(
      element("p", "Chưa có dữ liệu sản phẩm.", "od-muted")
    );
  }

  items.forEach((item) => {
    const row = element("div", undefined, "od-item");

    const thumb = element("div", undefined, "od-thumb");
    thumb.appendChild(starThumb());

    const info = element("div");

    info.appendChild(
      element("div", item.productName || "Sản phẩm", "nm")
    );

    const variants = [
      item.size ? `Size: ${item.size}` : "",
      item.color ? `Màu: ${item.color}` : "",
      item.sku ? `SKU: ${item.sku}` : ""
    ].filter(Boolean);

    if (variants.length) {
      info.appendChild(
        element("div", variants.join(" · "), "sub")
      );
    }

    info.appendChild(
      element(
        "div",
        `${money(item.unitPrice)} × ${item.quantity || 1}`,
        "sub"
      )
    );

    row.append(
      thumb,
      info,
      element("div", money(item.lineTotal), "pr")
    );

    productsCard.appendChild(row);
  });

  leftStack.appendChild(productsCard);

  const costsCard = cardWithTitle("wallet", "Chi phí đơn hàng");

  addRow(costsCard, "Tạm tính", money(order.subtotal));

  const discountValue = Number(order.discountAmount) || 0;
  addRow(
    costsCard,
    "Giảm giá",
    discountValue > 0
      ? "-" + money(discountValue)
      : money(order.discountAmount),
    discountValue > 0 ? "disc" : ""
  );

  addRow(
    costsCard,
    "Phí vận chuyển",
    money(order.shippingFee)
  );

  const sum = element("div", undefined, "od-sum");
  sum.append(
    element("span", "Tổng thanh toán"),
    element("b", money(order.totalAmount))
  );
  costsCard.appendChild(sum);

  leftStack.appendChild(costsCard);

  const receiverCard = cardWithTitle(
    "user",
    "Thông tin nhận hàng"
  );

  const who = element("div", undefined, "od-who");

  [
    ["user", "Người nhận", order.receiverName],
    ["phone", "Số điện thoại", order.receiverPhone],
    ["pin", "Địa chỉ", order.shippingAddress]
  ].forEach(([iconName, label, value]) => {
    const line = element("div", undefined, "l");
    const body = element("div");
    body.append(
      element("small", label),
      element("span", value || "—")
    );
    line.append(icon(iconName), body);
    who.appendChild(line);
  });

  if (order.note) {
    const line = element("div", undefined, "l");
    const body = element("div");
    body.append(
      element("small", "Ghi chú"),
      element("span", order.note)
    );
    line.append(icon("note"), body);
    who.appendChild(line);
  }

  receiverCard.appendChild(who);
  rightStack.appendChild(receiverCard);

  const paymentCard = cardWithTitle("card", "Thanh toán");

  if (order.paymentLoadError) {
    paymentCard.appendChild(
      element(
        "p",
        "Không thể tải thông tin thanh toán.",
        "od-muted"
      )
    );

  } else if (order.payment) {
    addRow(
      paymentCard,
      "Phương thức",
      order.payment.methodName || "—"
    );

    addRow(
      paymentCard,
      "Trạng thái",
      paymentLabels[paymentStatusKey] ||
        order.payment.paymentStatus ||
        "Chưa xác định"
    );

    addRow(
      paymentCard,
      "Giá trị giao dịch",
      money(order.payment.amount)
    );

    if (order.payment.paidAt) {
      const paidDate = new Date(order.payment.paidAt);

      if (!Number.isNaN(paidDate.getTime())) {
        addRow(
          paymentCard,
          "Thời gian thanh toán",
          paidDate.toLocaleString("vi-VN")
        );
      }
    }

  } else {
    paymentCard.appendChild(
      element(
        "p",
        "Chưa có thông tin giao dịch thanh toán.",
        "od-muted"
      )
    );
  }

  rightStack.appendChild(paymentCard);

  cols.append(leftStack, rightStack);
  content.appendChild(cols);

  /* FOOTER: THAO TÁC THEO TRẠNG THÁI */

  const foot = element("div", undefined, "od-foot");
  const dialogEl = document.getElementById("order-detail-dialog");

  let hintText = "";

  if (order.trackingLoadError) {
    hintText = "Chưa tải được vận chuyển - hãy thử cập nhật lại.";
  } else if (shipment?.hasShipment) {
    hintText = shipment.source === "ghn"
      ? "Đã tra cứu trực tiếp từ GHN"
      : "Dữ liệu đã lưu, chưa cập nhật từ GHN";
  }

  const hintEl = element("span", hintText, "od-hint");
  foot.appendChild(hintEl);

  function actionButton(iconName, label, className, onClick) {
    const btn = element(
      "button",
      undefined,
      "od-btn" + (className ? " " + className : "")
    );
    btn.type = "button";
    btn.append(icon(iconName), element("span", label));
    btn.addEventListener("click", onClick);
    return btn;
  }

  function openCancelDialog() {
    const overlay = element("div", undefined, "od-ov");
    const box = element("div", undefined, "od-dlg");
    overlay.appendChild(box);

    const reasons = [
      "Đổi ý, không cần nữa",
      "Đặt nhầm sản phẩm hoặc số lượng",
      "Muốn đổi địa chỉ hoặc thông tin",
      "Tìm được giá tốt hơn",
      "Muốn áp dụng mã giảm giá",
      "Thanh toán gặp khó khăn",
      "Thời gian giao hàng quá lâu",
      "Lý do khác"
    ];

    let selectedReason = "";

    box.append(
      element("h3", "Yêu cầu hủy đơn?"),
      element(
        "p",
        "Chọn lý do hủy đơn. Yêu cầu sẽ được gửi tới shop để duyệt; đơn chỉ bị hủy sau khi shop xác nhận."
      )
    );

    const chipsBox = element("div", undefined, "od-chips2");

    const otherField = element("label", undefined, "od-fld");
    otherField.hidden = true;
    const otherTextarea = element("textarea");
    otherTextarea.rows = 2;
    otherTextarea.placeholder =
      "Cho shop biết thêm lý do (không bắt buộc)...";
    otherField.append(
      element("span", "Lý do khác"),
      otherTextarea
    );

    reasons.forEach((reason) => {
      const chip = element("button", reason, "od-rc");
      chip.type = "button";

      chip.addEventListener("click", () => {
        chipsBox
          .querySelectorAll(".od-rc")
          .forEach((node) =>
            node.classList.toggle("on", node === chip)
          );

        selectedReason = reason;
        otherField.hidden = reason !== "Lý do khác";
        confirmBtn.disabled = false;

        if (reason === "Lý do khác") {
          otherTextarea.focus();
        }
      });

      chipsBox.appendChild(chip);
    });

    box.appendChild(chipsBox);
    box.appendChild(otherField);

    const actions = element("div", undefined, "od-dact");

    const backBtn = element("button", "Quay lại", "od-btn");
    backBtn.type = "button";

    const confirmBtn = element(
      "button",
      "Gửi yêu cầu hủy",
      "od-btn dng"
    );
    confirmBtn.type = "button";
    confirmBtn.disabled = true;

    actions.append(backBtn, confirmBtn);
    box.appendChild(actions);

    function closeOverlay() {
      overlay.remove();
    }

    backBtn.addEventListener("click", closeOverlay);

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closeOverlay();
      }
    });

    confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      backBtn.disabled = true;

      const extra = otherTextarea.value.trim();
      const reason =
        selectedReason === "Lý do khác" && extra
          ? `${selectedReason}: ${extra}`
          : selectedReason;

      try {
        await apiRequest(`/api/orders/${order.id}/cancel`, {
          method: "POST",
          auth: true,
          body: { reason }
        });

        closeOverlay();

        await showAppMessage(
          "Đã gửi yêu cầu hủy đơn. Shop sẽ xem xét và xác nhận.",
          {
            type: "success",
            title: "Yêu cầu hủy đơn"
          }
        );

        openAccountOrderDetail(order.id);

      } catch (error) {
        confirmBtn.disabled = false;
        backBtn.disabled = false;

        await showAppMessage(
          error.message || "Không thể gửi yêu cầu hủy đơn.",
          { type: "error", title: "Hủy đơn thất bại" }
        );
      }
    });

    dialogEl.appendChild(overlay);
    chipsBox.querySelector(".od-rc")?.focus();
  }

  if (shipment?.hasShipment) {
    foot.appendChild(
      actionButton("truck", "Theo dõi vận đơn", "", () => {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

        shippingCard.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "center"
        });

        shippingCard.classList.remove("od-flash");
        void shippingCard.offsetWidth;
        shippingCard.classList.add("od-flash");
      })
    );
  }

  const paidOk = ["paid", "success", "completed"].includes(
    paymentStatusKey
  );

  const canCancelDirectly =
    !cancelled &&
    (status === "pending" || status === "confirmed") &&
    !paidOk &&
    !shipment?.hasShipment;

  const cancelRequested = Boolean(order.cancelRequestedAt);

  if (canCancelDirectly && cancelRequested) {
    hintEl.textContent =
      "Đã gửi yêu cầu hủy - đang chờ shop duyệt.";
  } else if (canCancelDirectly) {
    foot.appendChild(
      actionButton("x", "Hủy đơn", "out", openCancelDialog)
    );
  } else if (
    !cancelled &&
    paidOk &&
    (status === "pending" || status === "confirmed")
  ) {
    hintEl.textContent =
      "Đơn đã thanh toán - liên hệ shop để hoàn tiền.";
  }

  const isCompleted =
    status === "completed" || status === "delivered";

  if (isCompleted || cancelled) {
    foot.appendChild(
      actionButton("cart", "Mua lại", "pri", async () => {
        const buyable = items.filter(
          (item) =>
            Number(item.productId) > 0 &&
            Number(item.variantId) > 0
        );

        if (!buyable.length) {
          await showAppMessage(
            "Không thêm được sản phẩm vào giỏ. Vui lòng vào trang sản phẩm để mua lại.",
            { type: "error", title: "Mua lại thất bại" }
          );
          return;
        }

        let added = 0;

        for (const item of buyable) {
          try {
            await apiRequest("/api/cart/items", {
              method: "POST",
              auth: true,
              body: {
                productId: Number(item.productId),
                variantId: Number(item.variantId),
                quantity: Number(item.quantity) || 1
              }
            });
            added++;
          } catch {
            /* bỏ qua sản phẩm lỗi để thêm các sản phẩm còn lại */
          }
        }

        if (added > 0) {
          await showAppMessage(
            "Đã thêm sản phẩm vào giỏ hàng.",
            { type: "success", title: "Mua lại" }
          );
          window.location.href = "cart.html";
        } else {
          await showAppMessage(
            "Không thêm được sản phẩm vào giỏ (có thể đã hết hàng).",
            { type: "error", title: "Mua lại thất bại" }
          );
        }
      })
    );
  }

  const refresh = element(
    "button",
    undefined,
    "od-btn"
  );
  refresh.type = "button";
  refresh.append(
    icon("refresh"),
    element("span", "Cập nhật trạng thái")
  );
  refresh.addEventListener("click", () => {
    openAccountOrderDetail(order.id);
  });
  foot.appendChild(refresh);

  content.appendChild(foot);

  /* ĐẾM SỐ TỔNG TIỀN */

  const totalNumber = Number(order.totalAmount);
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (
    !prefersReduced &&
    Number.isFinite(totalNumber) &&
    totalNumber > 0
  ) {
    totalValue.textContent = money(0);
    const startedAt = performance.now();

    const tick = (now) => {
      const ratio = Math.min(1, (now - startedAt) / 1100);
      const eased = 1 - Math.pow(1 - ratio, 3);
      totalValue.textContent = money(
        Math.round(totalNumber * eased)
      );

      if (ratio < 1) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  }
}

/* ĐÓNG POPUP VÀ XỬ LÝ NÚT CHI TIẾT */

function initAccountOrderDetail() {
  const dialog = document.getElementById(
    "order-detail-dialog"
  );

  if (!dialog) return;

  [
    "order-detail-close",
    "order-detail-close-bottom"
  ].forEach(id => {
    document.getElementById(id)
      ?.addEventListener("click", () => {
        dialog.close();
      });
  });

  document.addEventListener("click", event => {

    const button = event.target.closest(
      "[data-account-order-id]"
    );

    if (!button) return;

    event.preventDefault();

    openAccountOrderDetail(
      button.dataset.accountOrderId
    );
  });
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initAccountOrderDetail,
    { once: true }
  );
} else {
  initAccountOrderDetail();
}
