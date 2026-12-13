/* adv-index.js: intro bay qua ba chòm sao (canvas 2D) và "Bầu trời của bạn" */
(function () {
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const LINE = "#c4b5fd";

  /* Tọa độ lấy theo ảnh mẫu 12 cung (đơn vị pixel trên ảnh).
     p: danh sách sao, e: đường nối, big: sao sáng chính */
  const ARTISTS = [
    { name: "KAIRO", tint: "#6366f1", at: [-900, 100, 1400], big: [1, 10, 12], // Bọ Cạp: 13 sao
      p: [[701,335],[738,353],[741,383],[704,372],[682,388],[677,422],[670,475],[676,501],[654,532],[629,537],[609,531],[605,505],[633,494]],
      e: [[0,3],[1,3],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12]] },
    { name: "MIRA", tint: "#d946ef", at: [900, -100, 2800], big: [0, 1, 4, 5], // Song Tử: 10 sao
      p: [[513,114],[491,137],[548,127],[505,151],[585,172],[531,197],[602,202],[590,230],[531,232],[575,266]],
      e: [[0,2],[1,3],[2,3],[2,4],[4,6],[3,5],[5,7],[5,8],[8,9]] },
    { name: "RHEA", tint: "#a855f7", at: [-200, 150, 4200], big: [0, 6], flare: 6, // Sư Tử: 9 sao
      p: [[923,135],[973,127],[955,186],[1078,205],[1099,178],[1135,194],[1181,235],[1127,225],[1091,247]],
      e: [[0,1],[0,2],[1,3],[2,8],[3,4],[4,5],[5,6],[6,7],[7,8],[8,3],[7,5]] }
  ];

  /* Quầng sáng nhẹ, vẽ sẵn một lần */
  const glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  const gg = glow.getContext("2d");
  const rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(165,170,252,.7)");
  rg.addColorStop(.35, "rgba(168,85,247,.25)");
  rg.addColorStop(1, "rgba(168,85,247,0)");
  gg.fillStyle = rg;
  gg.fillRect(0, 0, 64, 64);

  const canvas = (w, h = w) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  function poly(g, pts, fill) {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  /* Dáng sao 4 cánh cong như bản đầu, chất sáng mới; vẽ sẵn một lần */
  const SPRITE = canvas(256);
  (function (g) {
    g.translate(128, 128);
    const radial = (R, stops) => {
      const x = g.createRadialGradient(0, 0, 0, 0, 0, R);
      stops.forEach((c) => x.addColorStop(c[0], c[1]));
      return x;
    };
    const shape = (R, w, fill) => {
      const c = R * w;
      g.beginPath();
      g.moveTo(0, -R);
      g.quadraticCurveTo(c, -c, R, 0);
      g.quadraticCurveTo(c, c, 0, R);
      g.quadraticCurveTo(-c, c, -R, 0);
      g.quadraticCurveTo(-c, -c, 0, -R);
      g.fillStyle = fill;
      g.fill();
    };
    g.fillStyle = radial(128, [[0, "rgba(255,255,255,.6)"], [.14, "rgba(196,181,253,.4)"], [.45, "rgba(129,140,248,.12)"], [1, "rgba(129,140,248,0)"]]);
    g.fillRect(-128, -128, 256, 256);
    shape(124, .025, radial(124, [[0, "#fff"], [1, "rgba(147,197,253,0)"]])); // tia mảnh
    g.rotate(Math.PI / 4);
    shape(58, .06, radial(58, [[0, "#fff"], [1, "rgba(216,180,254,0)"]])); // tia chéo
    g.rotate(-Math.PI / 4);
    g.shadowColor = "#a78bfa";
    g.shadowBlur = 18;
    shape(96, .16, radial(96, [[0, "#fff"], [.3, "#fff"], [.6, "#e4dcff"], [1, "#93c5fd"]]));
    g.shadowBlur = 0;
    g.fillStyle = radial(30, [[0, "#fff"], [.5, "rgba(255,255,255,.85)"], [1, "rgba(255,255,255,0)"]]);
    g.fillRect(-30, -30, 60, 60);
  })(SPRITE.getContext("2d"));

  function star(g, x, y, r, big, flare, alpha) {
    const mode = g.globalCompositeOperation, size = r * 256 / 96;
    g.globalCompositeOperation = "source-over";
    if (big) {
      g.globalAlpha = alpha * .5;
      g.drawImage(glow, x - r * 2, y - r * 2, r * 4, r * 4);
    }
    g.globalAlpha = alpha;
    g.drawImage(SPRITE, x - size / 2, y - size / 2, size, size);
    if (flare) { // ngôi sao tia mảnh ở đuôi Sư Tử
      g.strokeStyle = "#e9d5ff";
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 1; i < 8; i += 2) {
        const a = i * Math.PI / 4;
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
      }
      g.stroke();
    }
    g.globalCompositeOperation = mode;
  }

  /* Tinh vân: nhiễu fractal xoáy, nền xanh chàm chuyển tím */
  function makeNebula(vw, vh) {
    const w = 360, h = Math.round(clamp(w * vh / vw, 180, 780)), c = canvas(w, h), g = c.getContext("2d");
    const img = g.createImageData(w, h);
    const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
    const noise = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
      const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
      const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
      return a + (b - a) * v;
    };
    const fbm = (x, y) => {
      let sum = 0, amp = .5;
      for (let o = 0; o < 5; o++, amp *= .5, x *= 2.03, y *= 2.03) sum += amp * noise(x, y);
      return sum;
    };
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const unit = Math.max(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - w * .66) / unit, dy = (y - h * .56) / unit, d = Math.hypot(dx, dy);
      const a = 2.6 * Math.exp(-d * 3.5), px = (dx * Math.cos(a) - dy * Math.sin(a)) * 4, py = (dx * Math.sin(a) + dy * Math.cos(a)) * 4;
      const q = fbm(px + 3, py + 7), n = fbm(px + q * 2.4, py - q * 2.4), m = ease((n - .36) / .36);
      let col = mix([3, 2, 40], [10, 30, 110], y / h);
      col = mix(col, [70, 36, 140], m * .85);
      col = mix(col, [160, 80, 200], ease((n - .55) / .25) * .7);
      col = mix(col, [236, 184, 250], Math.exp(-d * 7) * m * .8);
      col = mix(col, [6, 3, 34], ease((fbm(px * 2 + 11, py * 2) - .52) / .2) * .5);
      const k = (y * w + x) * 4;
      img.data.set([col[0], col[1], col[2], 255], k);
    }
    g.putImageData(img, 0, 0);
    c.vw = vw;
    return c;
  }

  function initIntro() {
    const track = $(".sky-intro");
    if (!track) return;
    const root = document.documentElement;
    const cards = [...document.querySelectorAll(".sky-card")];
    cards[0].classList.add("sky-welcome");
    cards[0].innerHTML = `
      <svg class="sky-mark" viewBox="0 0 64 48" fill="none" aria-hidden="true">
        <defs><linearGradient id="sky-logo-fill" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#bfdbfe"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#d8b4fe"/>
        </linearGradient></defs>
        <g transform="rotate(-22 32 24)">
          <ellipse cx="32" cy="24" rx="26" ry="9" stroke="#A78BFA" stroke-width="1.8"/>
          <circle r="1.1" fill="#fff"><animateMotion dur="7s" repeatCount="indefinite" path="M6 24a26 9 0 1 0 52 0a26 9 0 1 0-52 0"/></circle>
        </g>
        <path d="M32 4C33.8 16.5 37.5 20.2 50 22C37.5 23.8 33.8 27.5 32 40C30.2 27.5 26.5 23.8 14 22C26.5 20.2 30.2 16.5 32 4Z" fill="url(#sky-logo-fill)"/>
      </svg>
      <p class="sky-hello">Chào mừng bạn đến với</p>
      <h2 class="sky-word" aria-label="Owniverse">OWNI<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2 3H18L10 18L2 3Z" stroke="#A78BFA" stroke-width="3" stroke-linejoin="round"/></svg>ERSE</h2>
      <p class="sky-tag">ARTISTS × FANS × FOREVER</p>
      <p>Mỗi nghệ sĩ là một chòm sao, mỗi fan là một vì sao.</p>`;
    root.classList.add("sky-ready");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("sky-static");
      $(".sky-skip").hidden = true;
      return;
    }
    const stage = $(".sky-stage"), cv = $(".sky-canvas"), g = cv.getContext("2d");
    root.classList.add("sky-on", "sky-immersive");

    ARTISTS.forEach((a) => {
      const xs = a.p.map((q) => q[0]), ys = a.p.map((q) => q[1]);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
      const k = 380 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      a.world = a.p.map((q, i) => [a.at[0] + (q[0] - mx) * k, a.at[1] + (q[1] - my) * k, a.at[2] + Math.sin(i * 12.9) * 12]);
    });

    const FOCUS = [[.19, .41], [.49, .63], [.71, .87]];
    const KEYS = [[0,0,0,-500],[.1,0,0,150],[.2,-900,100,750],[.4,-900,100,750],[.5,900,-100,2150],[.62,900,-100,2150],[.72,-200,150,3550],[.86,-200,150,3550],[1,-200,150,5600]];
    const camera = (p) => {
      for (let i = 1; i < KEYS.length; i++) {
        if (p > KEYS[i][0]) continue;
        const a = KEYS[i - 1], b = KEYS[i], t = ease((p - a[0]) / (b[0] - a[0]));
        return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * t);
      }
      return KEYS[KEYS.length - 1].slice(1);
    };
    const DUST = Array.from({ length: innerWidth < 700 ? 450 : 900 }, () => [(Math.random() - .5) * 4400, (Math.random() - .5) * 2800, -600 + Math.random() * 7100, Math.random() * 6.28]);
    const COLORS = ["#ffffff", "#d8b4fe", "#f0abfc", "#a5b4fc"];
    /* tinh vân: [x, y, bán kính, màu] theo tỉ lệ màn hình */
    const CLOUDS = [[.18,.25,.55,"124,58,237"],[.85,.35,.5,"217,70,239"],[.55,.9,.6,"79,70,229"],[.4,.5,.35,"168,85,247"]];
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, trail = [];
    let lastZ = -500, meteor = null, nextMeteor = 0;
    stage.addEventListener("pointermove", (e) => {
      const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      mouse.x = x / W - .5; mouse.y = y / H - .5;
      trail.push({ x, y, vx: (Math.random() - .5) * 40, vy: Math.random() * 30, life: 1 });
      if (trail.length > 50) trail.shift();
    });

    let W, H, f, bg, top = 0, target = 0, cur = 0, running = false, visible = true, last = 0;

    function read() {
      const range = track.offsetHeight - stage.offsetHeight;
      target = clamp(-track.getBoundingClientRect().top / range, 0, 1);
      root.classList.toggle("sky-immersive", target < .97);
    }
    function resize() {
      const header = $(".site-header");
      top = header ? header.offsetHeight : 0;
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      f = Math.min(H * .85, W * 1.15);
      if (!bg || Math.abs(bg.vw - W) > 60) bg = makeNebula(W, H);
      read();
    }

    function frame(now) {
      if (!visible) { running = false; return; }
      const dt = clamp((now - last) / 1000, 0, .05);
      last = now;
      cur += (target - cur) * Math.min(1, dt * 4.5);
      mouse.sx += (mouse.x - mouse.sx) * .05;
      mouse.sy += (mouse.y - mouse.sy) * .05;
      let [cx, cy, cz] = camera(cur);
      cx += mouse.sx * 90; cy += mouse.sy * 60;
      const warp = clamp((cz - lastZ) * 4, -260, 260); // bay càng nhanh, sao càng kéo vệt
      lastZ = cz;
      const project = (w, back = 0) => {
        const d = w[2] - cz + back;
        if (d < 40) return null;
        const k = f / d;
        return [W / 2 + (w[0] - cx) * k, H * .42 + (w[1] - cy) * k, k];
      };
      const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };

      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      const zoom = 1.12 + cur * .3;
      g.drawImage(bg, W * (1 - zoom) / 2 - mouse.sx * 40, H * (1 - zoom) / 2 - mouse.sy * 30, W * zoom, H * zoom);
      g.globalCompositeOperation = "lighter";

      DUST.forEach((s, i) => {
        const q = project(s);
        if (!q) return;
        const twinkle = .65 + .35 * Math.sin(now / 600 + s[3] * 3);
        const r = clamp(q[2] * 1.7, .6, 2.8);
        g.globalAlpha = clamp(1 - (s[2] - cz) / 4500, .1, .85) * twinkle;
        g.fillStyle = g.strokeStyle = COLORS[i % 4];
        const tail = Math.abs(warp) > 8 && project(s, Math.abs(warp));
        if (tail) { g.lineWidth = r; line(q[0], q[1], tail[0], tail[1]); }
        dot(q[0], q[1], r);
        if (i % 17 === 0) { // hạt lấp lánh hình chữ thập
          const L = r * 5 * twinkle;
          g.lineWidth = .7;
          line(q[0] - L, q[1], q[0] + L, q[1]);
          line(q[0], q[1] - L, q[0], q[1] + L);
        }
      });

      ARTISTS.forEach((a, i) => {
        const focus = ease((cur - FOCUS[i][0] + .01) / .03) * (1 - ease((cur - FOCUS[i][1] - .01) / .03));
        const drawn = clamp((cur - FOCUS[i][0] + .05) / .09, 0, 1) * a.e.length;
        const center = project(a.at);
        if (center) {
          const R = 420 * center[2];
          const n = g.createRadialGradient(center[0], center[1], 0, center[0], center[1], R);
          n.addColorStop(0, a.tint);
          n.addColorStop(1, "transparent");
          g.globalAlpha = .1 + .18 * focus;
          g.fillStyle = n;
          g.fillRect(center[0] - R, center[1] - R, R * 2, R * 2);
        }
        a.e.forEach((e, j) => {
          const t = clamp(drawn - j, 0, 1);
          const p1 = project(a.world[e[0]]), p2 = project(a.world[e[1]]);
          if (!t || !p1 || !p2) return;
          const x = p1[0] + (p2[0] - p1[0]) * t, y = p1[1] + (p2[1] - p1[1]) * t;
          g.strokeStyle = a.tint; g.lineWidth = 7; g.globalAlpha = .12 + .25 * focus;
          line(p1[0], p1[1], x, y);
          g.strokeStyle = LINE; g.lineWidth = 1.4; g.globalAlpha = .4 + .5 * focus;
          line(p1[0], p1[1], x, y);
          if (focus > .1) { // đốm sáng chạy dọc đường nối
            const u = (now / 1800 + j * .23) % 1;
            g.globalAlpha = focus * Math.sin(u * Math.PI);
            g.drawImage(glow, p1[0] + (x - p1[0]) * u - 9, p1[1] + (y - p1[1]) * u - 9, 18, 18);
          }
        });
        a.world.forEach((w, j) => {
          const q = project(w);
          if (!q) return;
          const big = a.big.includes(j);
          const pulse = 1 + (big ? .12 : .07) * Math.sin(now / 700 + j * 1.7);
          const r = clamp((big ? 18 : 9) * q[2], 2.5, big ? 32 : 16) * pulse;
          star(g, q[0], q[1], r, big, a.flare === j, 1);
        });
        cards[i + 1].style.opacity = focus;
        cards[i + 1].style.transform = "translate(-50%," + (1 - focus) * 30 + "px)";
      });

      if (now > nextMeteor) { // sao băng
        if (nextMeteor) meteor = { x: W * (.3 + Math.random() * .7), y: H * Math.random() * .35, t: 0 };
        nextMeteor = now + 2200 + Math.random() * 3000;
      }
      if (meteor && (meteor.t += dt) < 1) {
        const x = meteor.x - meteor.t * W * .45, y = meteor.y + meteor.t * H * .3;
        const tail = g.createLinearGradient(x, y, x + 130, y - 70);
        tail.addColorStop(0, "#fff");
        tail.addColorStop(1, "transparent");
        g.strokeStyle = tail; g.lineWidth = 2; g.globalAlpha = Math.sin(meteor.t * Math.PI);
        line(x, y, x + 130, y - 70);
      }

      for (const p of trail) { // bụi sao theo con trỏ
        if ((p.life -= dt * 1.3) <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = p.life;
        const size = 6 + 16 * p.life;
        g.drawImage(glow, p.x - size / 2, p.y - size / 2, size, size);
      }
      g.globalCompositeOperation = "source-over";

      const intro = 1 - ease(cur / .08);
      cards[0].style.opacity = intro;
      cards[0].style.transform = "translate(-50%," + (intro - 1) * 40 + "px)";
      $(".sky-hint").style.opacity = 1 - ease(cur / .03);
      $(".sky-bar").style.transform = "scaleX(" + cur + ")";
      $(".sky-dawn").style.opacity = ease((cur - .9) / .1);
      $(".sky-skip").hidden = cur > .93;
      requestAnimationFrame(frame);
    }
    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }

    resize();
    cur = target;
    addEventListener("resize", resize);
    addEventListener("scroll", read, { passive: true });
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) start(); }).observe(stage);
    start();

    $(".sky-skip").addEventListener("click", () => {
      const y = $(".index-hero").getBoundingClientRect().top + scrollY - top;
      scrollTo({ top: y, behavior: "instant" });
    });

    function goToHash() { // index.html#artist-kairo | #artist-mira | #artist-rhea
      const m = location.hash.match(/^#artist-(kairo|mira|rhea)$/);
      if (!m) return;
      const i = ARTISTS.findIndex((a) => a.name.toLowerCase() === m[1]);
      const range = track.offsetHeight - stage.offsetHeight;
      scrollTo({ top: track.offsetTop + (FOCUS[i][0] + .08) * range, behavior: "instant" });
    }
    addEventListener("hashchange", goToHash);
    goToHash();
  }

  function initPersonalSky() {
    const input = $("#sky-name"), select = $("#sky-artist"), cv = $("#sky-personal");
    if (!cv) return;
    const g = cv.getContext("2d");
    const seeded = (s) => {
      let h = 2166136261;
      for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^= h >>> 16) >>> 0) / 4294967296;
      };
    };
    function draw() {
      const name = input.value.trim() || "Bạn", artist = ARTISTS[select.value];
      const rnd = seeded(name.toLowerCase() + artist.name), w = cv.width, h = cv.height;
      g.globalAlpha = 1;
      g.fillStyle = "#16073a";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#d8b4fe";
      for (let i = 0; i < 90; i++) {
        g.globalAlpha = .15 + rnd() * .4;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      const pts = Array.from({ length: 8 }, () => [60 + rnd() * (w - 120), 50 + rnd() * (h - 140)]).sort((a, b) => a[0] - b[0]);
      g.globalAlpha = .8;
      g.strokeStyle = LINE;
      g.lineWidth = 2;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
      pts.forEach((p, i) => star(g, p[0], p[1], i % 3 === 0 ? 20 : 11, i % 3 === 0, false, 1));
      g.globalAlpha = 1;
      const ink = g.createLinearGradient(28, 0, 300, 0);
      ["#93c5fd", "#ffffff", "#c084fc"].forEach((c, i) => ink.addColorStop(i / 2, c));
      g.fillStyle = ink;
      g.font = "700 26px Montserrat, sans-serif";
      g.fillText(name + " x " + artist.name, 28, h - 26);
    }
    input.addEventListener("input", draw);
    select.addEventListener("change", draw);
    draw();
  }

  initIntro();
  initPersonalSky();
})();