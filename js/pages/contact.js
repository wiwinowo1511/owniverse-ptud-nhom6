(() => {
    const form = document.getElementById("contact-form");
    const result = document.getElementById("contact-result");
    const button = form.querySelector(".contact-submit");
    const fields = ["name", "email", "subject", "message"].map(id => document.getElementById("contact-" + id));
    const initial = [...button.childNodes];
    let requestId, lastPayload;
    const display = (title, text, state) => {
        const heading = document.createElement("strong");
        heading.textContent = title;
        result.dataset.state = state;
        result.replaceChildren(heading, document.createTextNode(text));
        result.focus();
    };
    if (typeof apiRequest !== "function" || !window.crypto?.randomUUID) {
        display("Biểu mẫu chưa sẵn sàng", "Hãy mở trang bằng HTTPS hoặc localhost, hoặc gửi email cho bộ phận hỗ trợ.", "error");
        return;
    }
    button.disabled = false;
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (button.disabled) return;
        const empty = fields.find(field => !field.value.trim());
        if (empty) {
            display("Thiếu thông tin", "Vui lòng điền đầy đủ các trường.", "error");
            empty.focus();
            return;
        }
        const [fullName,email,subject,message] = fields.map(field => field.value.trim());
        const payload = {fullName,email,subject,message};
        const signature = JSON.stringify(payload);
        if (signature !== lastPayload) requestId = crypto.randomUUID();
        lastPayload = signature;
        form.setAttribute("aria-busy","true");
        button.disabled = true;
        button.textContent = "Đang gửi…";
        fields.forEach(field => field.readOnly = true);
        try {
            const data = await apiRequest("/api/contact", {
                method:"POST", body:{...payload,requestId}, signal:AbortSignal.timeout(25000)
            });
            if (!data?.ticketCode) throw new Error();
            form.reset();
            requestId = lastPayload = null;
            display("Đã tiếp nhận · " + data.ticketCode,
                "Hãy lưu mã yêu cầu và chờ phản hồi qua email. Nếu chưa thấy thư xác nhận, bạn kiểm tra thêm thư mục Spam nhé.", "success");
        } catch (error) {
            const detail = error.status === 429 ? "Bạn vừa gửi yêu cầu. Vui lòng chờ trước khi thử lại."
                : error.status === 400 ? error.message
                : "Hãy thử lại với cùng nội dung hoặc liên hệ trực tiếp qua email hỗ trợ.";
            display("Chưa xác nhận được yêu cầu", detail, "error");
        } finally {
            fields.forEach(field => field.readOnly = false);
            form.removeAttribute("aria-busy");
            button.replaceChildren(...initial);
            button.disabled = false;
        }
    });
})();
