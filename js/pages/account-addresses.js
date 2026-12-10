
/* =====================================================
   OWNIVERSE - CUSTOMER ADDRESS BOOK
   ===================================================== */

(function () {

    const endpoint = "/api/users/me/addresses";

    let pendingDeleteId = null;
    let busy = false;
    let initialized = false;

    const icons = {
        pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',

        edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16 4l4 4M4 20l4-1 13-13-4-4L4 15l-1 5Z"/></svg>',

        trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg>'
    };

    function get(id) {
        return document.getElementById(id);
    }

    function create(tag, className, text) {
        const node = document.createElement(tag);

        if (className) node.className = className;

        if (text !== undefined) {
            node.textContent = text;
        }

        return node;
    }

    function message(id, text, isError = false) {
        const target = get(id);

        if (!target) return;

        target.textContent = text || "";
        target.hidden = !text;

        target.classList.toggle("is-error", isError);
    }

    function handleError(error, statusId) {

        if (!isLoggedIn()) {
            goToLogin("account.html");
            return;
        }

        message(
            statusId,
            error.message || "Có lỗi xảy ra. Vui lòng thử lại.",
            true
        );
    }

    function setBusy(value) {

        busy = value;

        [
            "account-address-add",
            "address-save-button",
            "address-dialog-close",
            "address-dialog-cancel",
            "address-delete-confirm",
            "address-delete-cancel"
        ].forEach(id => {
            const button = get(id);

            if (button) button.disabled = value;
        });

        get("account-address-list")
            ?.querySelectorAll("button")
            .forEach(button => {
                button.disabled = value;
            });
    }

    function actionButton(text, icon, className, action) {

        const button = create("button", className);

        button.type = "button";

        if (icon) button.innerHTML = icon;

        button.append(
            create("span", "", text)
        );

        button.addEventListener("click", () => {
            if (!busy) action();
        });

        return button;
    }

    /* =================================================
       HIỂN THỊ DANH SÁCH ĐỊA CHỈ
       ================================================= */

    function render(items) {

        const list = get("account-address-list");

        if (!list) return;

        if (!Array.isArray(items)) {
            throw new Error("Dữ liệu địa chỉ không hợp lệ.");
        }

        list.replaceChildren();

        if (items.length === 0) {

            const empty = create(
                "div",
                "address-empty"
            );

            const icon = create(
                "div",
                "address-empty-icon"
            );

            icon.innerHTML = icons.pin;

            empty.append(
                icon,
                create(
                    "h3", "",
                    "Bạn chưa có địa chỉ nhận hàng"
                ),
                create(
                    "p", "",
                    "Lưu địa chỉ để thuận tiện hơn trong những lần mua sắm tiếp theo."
                ),
                actionButton(
                    "Thêm địa chỉ đầu tiên",
                    "",
                    "address-primary-button",
                    () => openEditor()
                )
            );

            list.appendChild(empty);

            return;
        }

        items.forEach(item => {

            const card = create(
                "article",
                "address-card"
            );

            card.classList.toggle(
                "is-default",
                Boolean(item.isDefault)
            );

            const header = create(
                "div",
                "address-card-header"
            );

            const icon = create(
                "div",
                "address-card-icon"
            );

            icon.innerHTML = icons.pin;

            const contact = create(
                "div",
                "address-card-contact"
            );

            contact.append(
                create(
                    "strong", "",
                    item.receiverName || ""
                ),
                create(
                    "span", "",
                    item.receiverPhone || ""
                )
            );

            header.append(icon, contact);

            if (item.isDefault) {

                header.appendChild(
                    create(
                        "span",
                        "address-default-badge",
                        "Mặc định"
                    )
                );
            }

            const fullAddress = [
                item.addressLine,
                item.ward,
                item.district,
                item.city
            ].filter(Boolean).join(", ");

            const address = create(
                "address",
                "address-card-text",
                fullAddress
            );

            const actions = create(
                "div",
                "address-card-actions"
            );

            actions.append(
                actionButton(
                    "Chỉnh sửa",
                    icons.edit,
                    "address-action-button",
                    () => openEditor(item)
                ),
                actionButton(
                    "Xóa",
                    icons.trash,
                    "address-action-button is-danger",
                    () => openDelete(item.addressId)
                )
            );

            if (!item.isDefault) {

                actions.appendChild(
                    actionButton(
                        "Đặt mặc định",
                        "",
                        "address-set-default",
                        () => setDefault(item.addressId)
                    )
                );
            }

            card.append(header, address, actions);

            list.appendChild(card);
        });
    }

    /* =================================================
       TẢI DANH SÁCH TỪ BACKEND
       ================================================= */

    async function refresh() {

        const items = await apiRequest(
            endpoint,
            { auth: true }
        );

        render(items);
    }

    /* =================================================
       POPUP THÊM VÀ CHỈNH SỬA
       ================================================= */

    function openEditor(item = null) {

        const dialog = get("address-dialog");
        const form = get("address-form");

        if (!dialog || !form || busy) return;

        form.reset();

        message("address-form-status", "");

        const fields = form.elements;

        fields.namedItem("addressId").value =
            item?.addressId ?? "";

        [
            "receiverName",
            "receiverPhone",
            "addressLine",
            "city",
            "ward",
            "district"
        ].forEach(name => {
            fields.namedItem(name).value =
                item?.[name] ?? "";
        });

        fields.namedItem("isDefault").checked =
            Boolean(item?.isDefault);

        // Địa chỉ đang mặc định chỉ có thể được thay thế
        // bằng một địa chỉ mặc định khác.
        fields.namedItem("isDefault").disabled =
            Boolean(item?.isDefault);

        get("address-dialog-title").textContent =
            item
                ? "Chỉnh sửa địa chỉ"
                : "Thêm địa chỉ mới";

        if (!dialog.open) dialog.showModal();
    }

    async function saveAddress(event) {

        event.preventDefault();

        if (busy) return;

        const form = get("address-form");
        const fields = form.elements;

        const value = name =>
            fields.namedItem(name).value.trim();

        const addressId = value("addressId");

        const body = {
            receiverName: value("receiverName"),
            receiverPhone: value("receiverPhone"),
            addressLine: value("addressLine"),
            city: value("city"),
            ward: value("ward") || null,
            district: value("district") || null,
            isDefault: fields.namedItem("isDefault").checked
        };

        if (
            !/^[0-9+()\-\s]{8,20}$/.test(body.receiverPhone) ||
            body.receiverPhone.replace(/\D/g, "").length < 8
        ) {
            message(
                "address-form-status",
                "Số điện thoại không hợp lệ.",
                true
            );
            return;
        }

        if (
            body.receiverName.length < 2 ||
            body.addressLine.length < 5 ||
            !body.city
        ) {
            message(
                "address-form-status",
                "Vui lòng nhập đầy đủ thông tin nhận hàng.",
                true
            );
            return;
        }

        setBusy(true);

        message(
            "address-form-status",
            "Đang lưu địa chỉ..."
        );

        try {

            await apiRequest(
                addressId
                    ? `${endpoint}/${encodeURIComponent(addressId)}`
                    : endpoint,
                {
                    method: addressId ? "PUT" : "POST",
                    auth: true,
                    body
                }
            );

        } catch (error) {

            handleError(error, "address-form-status");
            setBusy(false);
            return;
        }

        get("address-dialog").close();

        await afterMutation(
            addressId
                ? "Đã cập nhật địa chỉ nhận hàng."
                : "Đã thêm địa chỉ nhận hàng."
        );
    }

    /* =================================================
       XÓA ĐỊA CHỈ
       ================================================= */

    function openDelete(id) {

        if (busy) return;

        pendingDeleteId = Number(id);

        if (
            !Number.isSafeInteger(pendingDeleteId) ||
            pendingDeleteId <= 0
        ) {
            return;
        }

        message("address-delete-status", "");

        get("address-delete-dialog").showModal();
    }

    async function deleteAddress() {

        if (busy || !pendingDeleteId) return;

        setBusy(true);

        message(
            "address-delete-status",
            "Đang xóa địa chỉ..."
        );

        try {

            await apiRequest(
                `${endpoint}/${pendingDeleteId}`,
                {
                    method: "DELETE",
                    auth: true
                }
            );

        } catch (error) {

            handleError(error, "address-delete-status");
            setBusy(false);
            return;
        }

        pendingDeleteId = null;

        get("address-delete-dialog").close();

        await afterMutation(
            "Đã xóa địa chỉ nhận hàng."
        );
    }

    /* =================================================
       ĐẶT ĐỊA CHỈ MẶC ĐỊNH
       ================================================= */

    async function setDefault(id) {

        id = Number(id);

        if (
            busy ||
            !Number.isSafeInteger(id) ||
            id <= 0
        ) return;

        setBusy(true);

        message(
            "account-address-status",
            "Đang cập nhật địa chỉ mặc định..."
        );

        try {

            await apiRequest(
                `${endpoint}/${id}/default`,
                {
                    method: "PATCH",
                    auth: true
                }
            );

        } catch (error) {

            handleError(error, "account-address-status");
            setBusy(false);
            return;
        }

        await afterMutation(
            "Đã đặt địa chỉ nhận hàng mặc định"
        );
    }

    /* =================================================
       CẬP NHẬT SAU KHI THAO TÁC THÀNH CÔNG
       ================================================= */

    async function afterMutation(successMessage) {

        try {

            await refresh();

            message(
                "account-address-status",
                successMessage
            );

        } catch (error) {

            if (!isLoggedIn()) {
                goToLogin("account.html");
                return;
            }

            message(
                "account-address-status",
                successMessage +
                " Tuy nhiên, chưa tải lại được danh sách. Vui lòng tải lại trang.",
                true
            );

        } finally {

            setBusy(false);
        }
    }

    /* =================================================
       KHỞI TẠO CÁC SỰ KIỆN
       ================================================= */

    function init() {

        if (initialized) return;

        initialized = true;

        get("account-address-add")
            ?.addEventListener("click", () => openEditor());

        get("address-form")
            ?.addEventListener("submit", saveAddress);

        [
            "address-dialog-close",
            "address-dialog-cancel"
        ].forEach(id => {

            get(id)?.addEventListener("click", () => {
                if (!busy) get("address-dialog").close();
            });

        });

        get("address-delete-cancel")
            ?.addEventListener("click", () => {

                if (busy) return;

                pendingDeleteId = null;

                get("address-delete-dialog").close();
            });

        get("address-delete-confirm")
            ?.addEventListener("click", deleteAddress);

        [
            "address-dialog",
            "address-delete-dialog"
        ].forEach(id => {

            get(id)?.addEventListener("cancel", event => {
                if (busy) event.preventDefault();
            });

        });
    }

    window.OwniverseAddresses = {
        render,
        refresh
    };

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );

    } else {

        init();
    }

})();
