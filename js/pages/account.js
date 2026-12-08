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

    const results = await Promise.allSettled(
      ids.map(id =>
        apiRequest(`/api/products/${id}`)
      )
    );

    status.hidden = true;

    results.forEach((result, index) => {
      const productId = ids[index];

      const product =
        result.status === "fulfilled"
          ? (result.value?.product || result.value)
          : null;

      const card = document.createElement("article");
      card.className = "account-wishlist-item";

      const info = document.createElement("div");
      info.className = "account-wishlist-info";

      const name = document.createElement("h3");

      name.textContent =
        product?.name ||
        product?.productName ||
        `Sản phẩm #${productId}`;

      if (product) {
        const imageUrl =
          product.imageUrl ||
          product.image ||
          product.thumbnailUrl ||
          product.images?.[0]?.imageUrl ||
          product.images?.[0]?.url ||
          "";

        if (typeof imageUrl === "string" && imageUrl) {
          const image = document.createElement("img");
          image.src = imageUrl;
          image.alt = name.textContent;
          image.loading = "lazy";

          image.addEventListener("error", () => {
            image.remove();
          });

          card.appendChild(image);
        }
      }

      const price = document.createElement("p");

      const amount =
        product?.price ??
        product?.basePrice ??
        null;

      price.textContent =
        amount !== null && Number.isFinite(Number(amount))
          ? new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND"
          }).format(Number(amount))
          : "Xem giá tại trang sản phẩm";

      const actions = document.createElement("div");
      actions.className = "account-wishlist-actions";

      const link = document.createElement("a");
      link.className =
        "account-button account-button--outline";

      link.href =
        `product-detail.html?id=${productId}`;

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

      if (product?.artist) {
        const artist = document.createElement("span");
        artist.className = "account-wishlist-artist";
        artist.textContent = product.artist;
        info.appendChild(artist);
      }

      info.append(name, price);

      if (!product) {
        const notice = document.createElement("p");

        notice.textContent =
          "Chưa tải được thông tin sản phẩm.";

        info.appendChild(notice);
      }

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

  function addRow(parent, label, value) {
    const row = element(
      "div",
      undefined,
      "order-detail-row"
    );

    row.append(
      element("span", label),
      element("strong", value ?? "—")
    );

    parent.appendChild(row);
  }

  function createSection(title) {
    const section = element(
      "section",
      undefined,
      "order-detail-section"
    );

    section.appendChild(
      element("h3", title)
    );

    content.appendChild(section);

    return section;
  }

  /* THÔNG TIN CHUNG */

  const header = element(
    "div",
    undefined,
    "order-detail-banner"
  );

  header.append(
    element("p", "MÃ ĐƠN HÀNG"),
    element("h3", order.code || `#${order.id}`),
    element(
      "span",
      order.statusLabel || order.status || "—",
      "order-detail-badge"
    )
  );

  content.appendChild(header);

  const orderDate = new Date(order.createdAt);

  if (
    order.createdAt &&
    !Number.isNaN(orderDate.getTime())
  ) {
    addRow(
      content,
      "Ngày đặt hàng",
      orderDate.toLocaleString("vi-VN")
    );
  }

  /* THEO DÕI TRẠNG THÁI */

  const tracking = createSection(
    "Theo dõi đơn hàng"
  );

  const status = String(
    order.status || ""
  ).toLowerCase();

  const stages = [
    {
      key: "pending",
      label: "Đã đặt hàng"
    },
    {
      key: "confirmed",
      label: "Đã xác nhận"
    },
    {
      key: "processing",
      label: "Đang chuẩn bị hàng"
    },
    {
      key: "shipping",
      label: "Đang vận chuyển"
    },
    {
      key: "completed",
      label: "Hoàn thành"
    }
  ];

  if (status === "cancelled" || status === "canceled") {

    tracking.appendChild(
      element(
        "p",
        "Đơn hàng đã được hủy.",
        "order-detail-cancelled"
      )
    );

  } else {

    const normalizedStatus =
      status === "delivered"
        ? "completed"
        : status;

    const currentIndex = stages.findIndex(
      stage => stage.key === normalizedStatus
    );

    if (currentIndex < 0) {

      tracking.appendChild(
        element(
          "p",
          order.statusLabel ||
          order.status ||
          "Chưa xác định trạng thái"
        )
      );

    } else {

      const timeline = element(
        "ol",
        undefined,
        "order-tracking"
      );

      stages.forEach((stage, index) => {

        const item = element(
          "li",
          undefined,
          "order-tracking-step"
        );

        if (index <= currentIndex) {
          item.classList.add("is-complete");
        }

        if (index === currentIndex) {
          item.classList.add("is-current");

          item.setAttribute(
            "aria-current",
            "step"
          );
        }

        const circle = element(
          "span",
          index < currentIndex
            ? "✓"
            : String(index + 1),
          "order-tracking-circle"
        );

        item.append(
          circle,
          element("span", stage.label)
        );

        timeline.appendChild(item);
      });

      tracking.appendChild(timeline);
    }
  }

  /* DANH SÁCH SẢN PHẨM */

  const products = createSection(
    "Sản phẩm đã đặt"
  );

  const items = Array.isArray(order.items)
    ? order.items
    : [];

  if (items.length === 0) {
    products.appendChild(
      element("p", "Chưa có dữ liệu sản phẩm.")
    );
  }

  items.forEach(item => {

    const card = element(
      "div",
      undefined,
      "order-detail-product"
    );

    const info = element("div");

    info.appendChild(
      element(
        "strong",
        item.productName || "Sản phẩm"
      )
    );

    const variants = [
      item.size ? `Size: ${item.size}` : "",
      item.color ? `Màu: ${item.color}` : "",
      item.sku ? `SKU: ${item.sku}` : ""
    ].filter(Boolean);

    if (variants.length) {
      info.appendChild(
        element("p", variants.join(" · "))
      );
    }

    info.appendChild(
      element(
        "p",
        `${money(item.unitPrice)} × ${item.quantity}`
      )
    );

    card.append(
      info,
      element(
        "strong",
        money(item.lineTotal)
      )
    );

    products.appendChild(card);
  });

  /* THÔNG TIN GIAO HÀNG */

  const shipping = createSection(
    "Thông tin nhận hàng"
  );

  addRow(
    shipping,
    "Người nhận",
    order.receiverName
  );

  addRow(
    shipping,
    "Số điện thoại",
    order.receiverPhone
  );

  addRow(
    shipping,
    "Địa chỉ",
    order.shippingAddress
  );

  if (order.note) {
    addRow(shipping, "Ghi chú", order.note);
  }

  /* THÔNG TIN THANH TOÁN */

  const paymentInfo = createSection(
    "Thông tin thanh toán"
  );

  const paymentLabels = {
    pending: "Chờ thanh toán",
    paid: "Đã thanh toán",
    success: "Thanh toán thành công",
    completed: "Thanh toán hoàn tất",
    failed: "Thanh toán thất bại",
    cancelled: "Đã hủy thanh toán",
    refunded: "Đã hoàn tiền"
  };

  if (order.paymentLoadError) {

    paymentInfo.appendChild(
      element(
        "p",
        "Không thể tải thông tin thanh toán."
      )
    );

  } else if (order.payment) {

    const paymentStatus = String(
      order.payment.paymentStatus || ""
    ).toLowerCase();

    addRow(
      paymentInfo,
      "Phương thức",
      order.payment.methodName || "—"
    );

    addRow(
      paymentInfo,
      "Trạng thái",
      paymentLabels[paymentStatus] ||
      order.payment.paymentStatus ||
      "Chưa xác định"
    );

    addRow(
      paymentInfo,
      "Giá trị giao dịch",
      money(order.payment.amount)
    );

    if (order.payment.paidAt) {

      const paidDate = new Date(
        order.payment.paidAt
      );

      if (!Number.isNaN(paidDate.getTime())) {
        addRow(
          paymentInfo,
          "Thời gian thanh toán",
          paidDate.toLocaleString("vi-VN")
        );
      }
    }

  } else {

    paymentInfo.appendChild(
      element(
        "p",
        "Chưa có thông tin giao dịch thanh toán."
      )
    );
  }

  /* CHI PHÍ ĐƠN HÀNG */

  const payment = createSection(
    "Chi phí đơn hàng"
  );

  addRow(
    payment,
    "Tạm tính",
    money(order.subtotal)
  );

  addRow(
    payment,
    "Giảm giá",
    money(order.discountAmount)
  );

  addRow(
    payment,
    "Phí vận chuyển",
    money(order.shippingFee)
  );

  const total = element(
    "div",
    undefined,
    "order-detail-total"
  );

  addRow(
    total,
    "Tổng thanh toán",
    money(order.totalAmount)
  );

  payment.appendChild(total);

  /* CẬP NHẬT TRẠNG THÁI */

  const refresh = element(
    "button",
    "Cập nhật trạng thái",
    "account-button account-button--outline"
  );

  refresh.type = "button";

  refresh.addEventListener("click", () => {
    openAccountOrderDetail(order.id);
  });

  content.appendChild(refresh);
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
