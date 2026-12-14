(() => {
    const key = "owniverse.otp";
    const email = sessionStorage.getItem(key);
    if (!email) { location.replace("login.html"); return; }
    const get = id => document.getElementById(id);
    const form = get("otpForm"), resend = get("resend"), note = get("notice");
    const boxes = [...form.querySelectorAll("input")];
    const submit = form.querySelector("button[type=submit]");
    const target = safeRedirectTarget(new URLSearchParams(location.search).get("redirect"));
    const dest = "login.html" + (target && !target.startsWith("//")
        ? "?redirect=" + encodeURIComponent(target) : "");
    get("back").href = dest;
    get("recipient").textContent = "Nhập 6 chữ số gửi đến " + email[0] + "***" + email.slice(email.lastIndexOf("@"));
    let start = Number(sessionStorage.getItem(key + ".time"));
    let failed = sessionStorage.getItem(key + ".failed") === "true";
    let busy = false;
    if (failed) note.textContent = "Chưa gửi được email. Hãy yêu cầu gửi lại mã.";
    function tick() {
        const age = start ? Math.max(0, Math.floor((Date.now()-start)/1000)) : 300;
        const wait = Math.max(0, 60-age), left = Math.max(0, 300-age);
        const pad = n => String(n).padStart(2, "0");
        get("clock").textContent = !start || failed ? "Mỗi mã có hiệu lực 5 phút."
            : left ? "Thời gian còn lại khoảng " + pad(Math.floor(left/60)) + ":" + pad(left%60)
            : "Nếu mã đã hết hạn, hãy yêu cầu mã mới.";
        resend.disabled = busy || wait > 0;
        resend.textContent = wait ? "Gửi lại sau " + wait + " giây" : "Gửi lại mã";
        submit.disabled = busy;
    }
    tick();
    const timer = setInterval(tick, 1000);
    function fill(i, text) {
        const digits = text.replace(/\D/g, "").slice(0,6);
        if (digits.length === 6) i = 0;
        boxes[i].value = "";
        [...digits].forEach((d,j) => { if (boxes[i+j]) boxes[i+j].value = d; });
        boxes[Math.min(5, i+digits.length)].focus();
    }
    boxes.forEach((box,i) => {
        box.onfocus = () => box.select();
        box.oninput = () => fill(i,box.value);
        box.onpaste = e => { e.preventDefault(); fill(i,e.clipboardData.getData("text")); };
        box.onkeydown = e => {
            if (e.key === "Backspace" && i && !box.value) {
                e.preventDefault(); boxes[i-1].value = ""; boxes[i-1].focus();
            }
        };
    });
    boxes[0].focus();
    async function request(again) {
        if (busy || (again && resend.disabled)) return;
        const otp = boxes.map(b => b.value).join("");
        if (!again && !/^\d{6}$/.test(otp)) {
            note.textContent = "Nhập đủ 6 chữ số.";
            boxes.find(b => !b.value)?.focus();
            return;
        }
        busy = true;
        tick();
        note.textContent = again ? "Đang yêu cầu mã mới…" : "Đang xác thực…";
        try {
            const data = await apiRequest(again ? "/api/auth/resend-otp" : "/api/auth/verify-email",
                {method:"POST", body:again ? {email} : {email,otp}});
            if (again) {
                start = Date.now();
                failed = false;
                sessionStorage.setItem(key+".time",String(start));
                sessionStorage.setItem(key+".failed","false");
                note.textContent = data.message;
                boxes.forEach(b => b.value = "");
                boxes[0].focus();
            } else {
                clearInterval(timer);
                [key,key+".time",key+".failed"].forEach(k => sessionStorage.removeItem(k));
                form.hidden = true;
                form.style.display = "none";
                get("recipient").textContent = "Xác thực thành công. Đang chuyển đến đăng nhập…";
                setTimeout(() => location.replace(dest), 1300);
            }
        } catch (err) {
            note.textContent = err.status === 429 ? "Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút." : err.message;
            if (!again) boxes[0].focus();
        } finally {
            busy = false; tick();
        }
    }
    form.onsubmit = e => { e.preventDefault(); return request(false); };
    resend.onclick = () => request(true);
})();
