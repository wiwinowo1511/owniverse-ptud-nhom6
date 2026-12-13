/* =========================================================
   OWNIVERSE – Hiệu ứng bụi sao khi rê chuột (dùng cho mọi trang)
   ========================================================= */

(function () {
    if (window.__owniverseMouseTrailStarted) return;
    window.__owniverseMouseTrailStarted = true;

    // Intro đã có hiệu ứng bụi sao theo con trỏ riêng, không tạo luồng thừa.
    if (document.querySelector(".sky-intro")) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!document.body) return;

    // Lớp canvas phủ toàn màn hình, không chặn click
    const cv = document.body.appendChild(document.createElement("canvas"));
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
    cv.setAttribute("aria-hidden", "true");
    const g = cv.getContext("2d");
    const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
    addEventListener("resize", resize);
    resize();

    // Quầng sáng của một hạt bụi, vẽ sẵn một lần
    const glow = document.createElement("canvas");
    glow.width = glow.height = 64;
    const gg = glow.getContext("2d");
    const rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(165,170,252,.7)");
    rg.addColorStop(.35, "rgba(168,85,247,.25)");
    rg.addColorStop(1, "rgba(168,85,247,0)");
    gg.fillStyle = rg;
    gg.fillRect(0, 0, 64, 64);

    // Mỗi lần chuột di chuyển thì sinh một hạt
    const trail = [];
    addEventListener("pointermove", (e) => {
        trail.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 40, vy: Math.random() * 30, life: 1 });
        if (trail.length > 50) trail.shift();
    });

    let last = performance.now();
    function frame(now) {
        const dt = Math.min((now - last) / 1000, .05);
        last = now;
        g.clearRect(0, 0, cv.width, cv.height);
        g.globalCompositeOperation = "lighter"; // hạt chồng nhau thì sáng hơn
        for (const p of trail) {
            if ((p.life -= dt * 1.3) <= 0) continue;
            p.x += p.vx * dt;
            p.y += p.vy * dt; // rơi nhẹ xuống
            g.globalAlpha = p.life;
            const size = 6 + 16 * p.life; // nhỏ dần rồi tắt
            g.drawImage(glow, p.x - size / 2, p.y - size / 2, size, size);
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
