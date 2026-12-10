/* OWNIVERSE – Galaxy background
 * Chỉ vẽ trang trí: không đọc/ghi form, không chặn sự kiện, không tạo biến toàn cục.
 */
(() => {
  'use strict';
  const scene = document.querySelector('.ow-galaxy-scene');
  if (!scene) return;

  const space = scene.querySelector('[data-galaxy-space]');
  const starsCv = scene.querySelector('.ow-galaxy-stars');
  const planetCv = scene.querySelector('.ow-planet');
  const sparkCv = scene.querySelector('.ow-planet-sparkles');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- Sao lấp lánh, sao 4/8 cánh, sao băng ---------- */
  const sx = starsCv ? starsCv.getContext('2d') : null;
  const tints = ['255,255,255', '226,210,255', '205,225,255', '255,215,248', '255,214,170'];
  let stars = [], sw = 0, sh = 0, meteor = null;

  function sizeStars() {
    if (!sx) return;
    const d = dpr();
    sw = starsCv.offsetWidth; sh = starsCv.offsetHeight;
    starsCv.width = sw * d; starsCv.height = sh * d;
    sx.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.min(1700, Math.round(sw * sh / 1800)) }, () => {
      const k = Math.random();
      return {
        x: Math.random() * sw, y: Math.random() * sh, r: Math.random() * 1.5 + 0.3,
        p: Math.random() * 6.28, v: Math.random() * 0.045 + 0.008,
        big: k < 0.045, hero: k < 0.007, c: tints[(Math.random() * tints.length) | 0]
      };
    });
  }

  function flare(X, Y, L, a, col, hero) {
    const gr = sx.createRadialGradient(X, Y, 0, X, Y, L * (hero ? 0.8 : 0.5));
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    sx.fillStyle = gr; sx.fillRect(X - L, Y - L, L * 2, L * 2);
    const dirs = hero ? [[1, 0], [0, 1], [0.5, 0.5], [0.5, -0.5]] : [[1, 0], [0, 1]];
    for (const [dx, dy] of dirs) {
      const lg = sx.createLinearGradient(X - dx * L, Y - dy * L, X + dx * L, Y + dy * L);
      lg.addColorStop(0, `rgba(${col},0)`); lg.addColorStop(0.5, `rgba(255,255,255,${a})`); lg.addColorStop(1, `rgba(${col},0)`);
      sx.strokeStyle = lg; sx.lineWidth = 1.2;
      sx.beginPath(); sx.moveTo(X - dx * L, Y - dy * L); sx.lineTo(X + dx * L, Y + dy * L); sx.stroke();
    }
    sx.fillStyle = `rgba(255,255,255,${a})`;
    sx.beginPath(); sx.arc(X, Y, hero ? 2.4 : 1.5, 0, 6.28); sx.fill();
  }

  function drawStars() {
    if (!sx) return;
    sx.clearRect(0, 0, sw, sh);
    sx.globalCompositeOperation = 'lighter';
    for (const t of stars) {
      t.p += t.v;
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t.p));
      if (t.hero) flare(t.x, t.y, 22 + 30 * a, a, t.c, true);
      else if (t.big) flare(t.x, t.y, 12 + 20 * a, a, t.c);
      else { sx.fillStyle = `rgba(${t.c},${a})`; sx.beginPath(); sx.arc(t.x, t.y, t.r, 0, 6.28); sx.fill(); }
    }
    if (!still && !meteor && Math.random() < 0.008) meteor = { x: sw * (0.35 + Math.random() * 0.5), y: sh * (0.2 + Math.random() * 0.3), l: 0 };
    if (meteor) {
      const m = meteor; m.l += 0.025;
      const X = m.x - m.l * 260, Y = m.y + m.l * 130, lg = sx.createLinearGradient(X, Y, X + 160, Y - 80);
      lg.addColorStop(0, `rgba(255,255,255,${1 - m.l})`); lg.addColorStop(1, 'rgba(200,170,255,0)');
      sx.strokeStyle = lg; sx.lineWidth = 1.6;
      sx.beginPath(); sx.moveTo(X, Y); sx.lineTo(X + 160, Y - 80); sx.stroke();
      if (m.l >= 1) meteor = null;
    }
    sx.globalCompositeOperation = 'source-over';
  }

  /* ---------- Vành đai + bụi sáng quanh hành tinh ---------- */
  const px = sparkCv ? sparkCv.getContext('2d') : null;
  let dust = [], pw = 0;

  function sizeSpark() {
    if (!px) return;
    const d = dpr();
    pw = sparkCv.offsetWidth;
    sparkCv.width = sparkCv.height = pw * d;
    px.setTransform(d, 0, 0, d, 0, 0);
    dust = Array.from({ length: 170 }, () => ({
      a: Math.random() * 6.28, r: 0.24 + Math.random() * 0.2,
      v: (Math.random() * 0.002 + 0.0006) * (Math.random() < 0.5 ? -1 : 1),
      p: Math.random() * 6.28, z: Math.random() * 1.6 + 0.4, t: Math.random() * 0.35
    }));
  }

  // Nửa sau của vành bị hành tinh che, nửa trước vắt ngang qua hành tinh
  const RINGS = [[1.5, 0.16, 1.1], [1.58, 0.3, 0.7], [1.66, 0.22, 0.6], [1.75, 0.38, 1], [1.84, 0.16, 0.6], [1.94, 0.1, 0.5]];
  function drawRings(front) {
    const C = pw / 2, r = pw / 4.8, tilt = -0.2;
    px.save();
    if (!front) {
      px.beginPath(); px.rect(0, 0, pw, pw); px.arc(C, C, r * 1.01, 0, 6.2832);
      px.clip('evenodd');
    }
    for (const [k, a, lw] of RINGS) {
      px.strokeStyle = `rgba(225,215,255,${front ? a * 0.8 : a})`; px.lineWidth = lw;
      px.beginPath();
      px.ellipse(C, C, r * k, r * k * 0.2, tilt, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      px.stroke();
    }
    px.restore();
  }

  function drawSpark() {
    if (!px) return;
    px.clearRect(0, 0, pw, pw);
    drawRings(false); drawRings(true);
    px.globalCompositeOperation = 'lighter';
    const C = pw / 2;
    for (const q of dust) {
      q.a += q.v; q.p += 0.05;
      const al = Math.max(0, Math.sin(q.p)) ** 3, R = q.z * 4;
      const X = C + Math.cos(q.a) * q.r * pw, Y = C + Math.sin(q.a) * q.r * pw * (0.55 + q.t);
      const gr = px.createRadialGradient(X, Y, 0, X, Y, R);
      gr.addColorStop(0, `rgba(255,245,255,${al})`); gr.addColorStop(1, 'rgba(190,150,255,0)');
      px.fillStyle = gr; px.fillRect(X - R, Y - R, R * 2, R * 2);
    }
    px.globalCompositeOperation = 'source-over';
  }

  /* ---------- Hành tinh khí: dải mây, vệt trắng, cơn bão ---------- */
  const pc = planetCv ? planetCv.getContext('2d') : null;
  const TW = 1024, TH = 512;
  let td = null;

  function buildTexture() {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dark = [46, 26, 140], mid = [98, 74, 228], light = [172, 154, 255];
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const wrap = f => { for (const dx of [-TW, 0, TW]) f(dx); };

    // 1. Dải màu theo vĩ độ, tối dần về hai cực
    for (let y = 0; y < TH; y++) {
      const lat = y / TH;
      const t = Math.min(1, Math.max(0, 0.5 + 0.32 * Math.sin(lat * Math.PI * 7 + Math.sin(lat * 11) * 1.4)
        + 0.14 * Math.sin(lat * Math.PI * 23 + 1.3) + (R() - 0.5) * 0.12));
      const col = t < 0.5 ? mix(dark, mid, t * 2) : mix(mid, light, (t - 0.5) * 2);
      const pole = 1 - 0.4 * Math.pow(Math.abs(lat - 0.5) * 2, 2.5);
      g.fillStyle = `rgb(${(col[0] * pole) | 0},${(col[1] * pole) | 0},${(col[2] * pole) | 0})`;
      g.fillRect(0, y, TW, 1);
    }
    // 2. Dòng khí kéo dài theo chiều ngang
    g.filter = 'blur(6px)';
    for (let i = 0; i < 140; i++) {
      const x = R() * TW, y = TH * (0.1 + R() * 0.8), r = 5 + R() * 12, stretch = 5 + R() * 10;
      const col = R() < 0.5 ? `rgba(200,185,255,${0.15 + R() * 0.25})` : `rgba(40,20,130,${0.15 + R() * 0.3})`;
      wrap(dx => {
        g.save(); g.translate(x + dx, y); g.scale(stretch, 1);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
      });
    }
    // 3. Vệt mây trắng mảnh, hơi lượn
    for (const [blur, n, aMax] of [[3, 60, 0.35], [1, 70, 0.6]]) {
      g.filter = `blur(${blur}px)`;
      for (let i = 0; i < n; i++) {
        const x = R() * TW, y = TH * (0.18 + R() * 0.64), L = 60 + R() * 260, amp = (R() - 0.5) * 14;
        const lw = 0.6 + R() * 2.2, a = 0.12 + R() * aMax;
        wrap(dx => {
          g.strokeStyle = `rgba(242,236,255,${a})`; g.lineWidth = lw;
          g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + L / 2, y + amp, x + dx + L, y + amp * 0.3); g.stroke();
        });
      }
    }
    // 4. Cơn bão tối với vệt trắng uốn quanh
    const bx = TW * 0.32, by = TH * 0.6;
    g.filter = 'blur(4px)';
    g.fillStyle = 'rgba(22,10,80,.85)'; g.beginPath(); g.ellipse(bx, by, 22, 11, 0, 0, 6.2832); g.fill();
    g.filter = 'blur(1.5px)';
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = `rgba(245,240,255,${0.5 - k * 0.06})`; g.lineWidth = 2.2 - k * 0.25;
      g.beginPath(); g.ellipse(bx + 8 + k * 10, by + 10 + k * 2, 34 + k * 16, 6 + k * 1.5, -0.08, 0.2, 2.9); g.stroke();
    }
    g.filter = 'none';
    td = g.getImageData(0, 0, TW, TH).data;
  }

  let S = 0, img, od, O, U, V, SH, RIM, AL, lastRot = -1;

  function sizePlanet() {
    if (!pc) return;
    // Canvas vuông theo kích thước thật trên màn hình → không méo
    S = Math.max(64, Math.min(600, Math.round(planetCv.offsetWidth * dpr())));
    planetCv.width = planetCv.height = S;
    img = pc.createImageData(S, S); od = img.data;
    const o = [], u = [], v = [], sh2 = [], rim = [], al = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const nx = ((x + 0.5) / S) * 2 - 1, ny = ((y + 0.5) / S) * 2 - 1, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const nz = Math.sqrt(1 - d);
      const lit = Math.max(0, -0.52 * nx - 0.42 * ny + 0.74 * nz); // ánh sáng từ trên-trái
      o.push((y * S + x) * 4);
      u.push((Math.atan2(nx, nz) / 6.2832 + 0.5) * TW);
      v.push(Math.min(TH - 1, ((Math.asin(ny) / 3.1416 + 0.5) * TH) | 0));
      sh2.push(0.38 + 0.85 * lit);
      rim.push(Math.min(1, Math.pow(1 - nz, 2.6) * 1.5) * (0.35 + 0.65 * Math.max(0, -0.7 * nx - 0.7 * ny + 0.3)));
      al.push(Math.min(1, (1 - Math.sqrt(d)) * S * 0.5) * 255);
    }
    O = Int32Array.from(o); U = Float32Array.from(u); V = Int32Array.from(v);
    SH = Float32Array.from(sh2); RIM = Float32Array.from(rim); AL = Float32Array.from(al);
    lastRot = -1;
  }

  function drawPlanet(rot) {
    if (!pc || !td || !O || Math.abs(rot - lastRot) < 0.05) return;
    lastRot = rot;
    for (let i = 0; i < O.length; i++) {
      let u = (U[i] + rot) % TW; if (u < 0) u += TW;
      const ti = (V[i] * TW + (u | 0)) * 4, o = O[i], k = SH[i], m = RIM[i];
      od[o] = td[ti] * k * (1 - m) + 215 * m;
      od[o + 1] = td[ti + 1] * k * (1 - m) + 205 * m;
      od[o + 2] = td[ti + 2] * k * (1 - m) + 255 * m;
      od[o + 3] = AL[i];
    }
    pc.putImageData(img, 0, 0);
  }

  /* ---------- Chuyển động theo scroll (passive, không chặn cuộn) ---------- */
  let target = window.scrollY, cur = target, raf = 0;
  const t0 = performance.now();

  function frame(now) {
    cur += (target - cur) * 0.08;
    scene.style.setProperty('--ow-rot', `${(cur * 0.03).toFixed(3)}deg`);
    scene.style.setProperty('--ow-rise', `${(-Math.min(cur * 0.08, 110)).toFixed(1)}px`);
    drawPlanet(cur * 0.5 + (now - t0) * 0.008);
    drawStars(); drawSpark();
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && !still) raf = requestAnimationFrame(frame); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const renderStill = () => { lastRot = -1; drawPlanet(0); drawStars(); drawSpark(); };

  window.addEventListener('scroll', () => { target = window.scrollY; }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { sizeStars(); sizeSpark(); sizePlanet(); if (still) renderStill(); }, 150);
  });

  try {
    buildTexture(); sizeStars(); sizeSpark(); sizePlanet();
    still ? renderStill() : start();
  } catch (err) {
    console.warn('[galaxy-background] bỏ qua hiệu ứng nền:', err);
  }
  if (space) space.style.willChange = still ? 'auto' : 'transform';
})();