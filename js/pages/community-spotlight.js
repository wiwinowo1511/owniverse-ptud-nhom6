/* =====================================================
   OWNIVERSE - COMMUNITY SPOTLIGHT
   - Popup "Người dùng sôi nổi của tuần" (bục top 1-2-3)
   - Theme theo nghệ sĩ (data-artist), dải chữ chạy,
     hiện dần khi cuộn, thanh tiến độ
   Nạp sau artist-community.js và dùng apiRequest từ auth.js.
   ===================================================== */

(function () {
  "use strict";

  /* ---------- CẤU HÌNH ---------- */

  const CONFIG = {
    autoOpen: true,         // tự mở popup khi vào trang
    openDelay: 500,         // ms chờ trước khi mở
    oncePerSession: false,  // true: mỗi tab trình duyệt chỉ hiện 1 lần cho mỗi cộng đồng
  };

  // id nghệ sĩ khớp với ?id= trên URL (artist-community.html?id=1)
  const ARTISTS = {
    1: { key: "kairo", name: "KAIRO", hue: 262 },
    2: { key: "mira", name: "MIRA", hue: 330 },
    3: { key: "rhea", name: "RHEA", hue: 172 }
  };

  const FALLBACK_ARTIST = { key: "default", name: "OWNIVERSE", hue: 262 };

  const reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let main = null;
  let progressBar = null;
  let artist = null;
  let leaders = [];
  let spotlightStatus = "loading";
  let spotlightError = "";
  let dialog = null;
  let countToken = 0;

  /* ---------- TIỆN ÍCH ---------- */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function fmt(n) {
    return Number(n).toLocaleString("vi-VN");
  }

  function two(n) {
    return String(n).padStart(2, "0");
  }

  // Khoảng thời gian của "tuần này": thứ Hai đến Chủ nhật
  function weekLabel(now) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offset = (d.getDay() + 6) % 7; // thứ Hai = 0
    const start = new Date(d);
    start.setDate(d.getDate() - offset);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const a = two(start.getDate()) + "/" + two(start.getMonth() + 1);
    const b = two(end.getDate()) + "/" + two(end.getMonth() + 1) + "/" + end.getFullYear();
    return a + " – " + b;
  }

  // Avatar mặc định: hình người trên nền gradient, tạo bằng SVG (không cần file ảnh)
  function avatarUrl(hue, rank) {
    const h1 = (hue + (rank - 1) * 22) % 360;
    const h2 = (h1 + 44) % 360;
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
      "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>" +
      "<stop offset='0' stop-color='hsl(" + h1 + " 82% 74%)'/>" +
      "<stop offset='1' stop-color='hsl(" + h2 + " 68% 50%)'/>" +
      "</linearGradient></defs>" +
      "<rect width='100' height='100' fill='url(#g)'/>" +
      "<circle cx='50' cy='38' r='17' fill='rgba(255,255,255,.92)'/>" +
      "<path d='M15 100c2-25 17-37 35-37s33 12 35 37z' fill='rgba(255,255,255,.92)'/>" +
      "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  /* ---------- XÁC ĐỊNH NGHỆ SĨ ---------- */

  function getArtistId() {
    const params = new URLSearchParams(window.location.search);
    const value = Number(params.get("id") || params.get("artistId"));
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  function resolveArtist() {
    return new Promise(resolve => {
      const id = getArtistId();

      if (id && ARTISTS[id]) {
        resolve(Object.assign({ id }, ARTISTS[id]));
        return;
      }

      const nameEl = document.getElementById("community-name") ||
        document.querySelector("[data-community-name]");

      function fromText() {
        const text = ((nameEl && nameEl.textContent) || "").trim();

        if (!text || /^đang tải/i.test(text) || /^cộng đồng nghệ sĩ$/i.test(text)) return null;

        const match = text.match(/kairo|mira|rhea/i);

        if (match) {
          const found = Object.values(ARTISTS)
            .find(item => item.name === match[0].toUpperCase());
          if (found) return found;
        }

        const word = text.replace(/community|cộng đồng/ig, "")
          .trim().split(/\s+/)[0];

        return Object.assign({}, FALLBACK_ARTIST, {
          name: (word || FALLBACK_ARTIST.name).toUpperCase()
        });
      }

      const now = fromText();

      if (now) {
        resolve(now);
        return;
      }

      if (!nameEl) {
        resolve(FALLBACK_ARTIST);
        return;
      }

      let timer = 0;

      const observer = new MutationObserver(() => {
        const found = fromText();
        if (!found) return;
        observer.disconnect();
        clearTimeout(timer);
        resolve(found);
      });

      observer.observe(nameEl, {
        childList: true,
        characterData: true,
        subtree: true
      });

      timer = setTimeout(() => {
        observer.disconnect();
        resolve(FALLBACK_ARTIST);
      }, 4000);
    });
  }

  /* ---------- DỮ LIỆU BẢNG XẾP HẠNG ---------- */

  function normalizeLeaders(list) {
    if (!Array.isArray(list)) return [];

    return list
      .map((item, index) => ({
        rank: Number(item.rank) || index + 1,
        userId: Number(item.userId ?? item.id) || null,
        name: String(item.name || item.displayName || item.fullName || "Thành viên"),
        points: Number(item.points ?? item.score) || 0,
        posts: Number(item.posts) || 0,
        comments: Number(item.comments) || 0,
        avatar: typeof item.avatar === "string" ? item.avatar : null
      }))
      .sort((x, y) => x.rank - y.rank)
      .slice(0, 3)
      .map((item, index) => Object.assign(item, { rank: index + 1 }));
  }

  /* ---------- POPUP ---------- */

  const ICON_CLOSE =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  const ICON_TROPHY =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/></svg>';

  const ICON_CROWN =
    '<svg class="ov-crown" viewBox="0 0 48 36" aria-hidden="true"><path d="M4 29 8 9l10 10 6-14 6 14L40 9l4 20Z" fill="currentColor"/><rect x="4" y="31" width="40" height="4" rx="2" fill="currentColor"/></svg>';

  function buildDialog() {
    const node = document.createElement("dialog");

    node.className = "ov-spot";
    node.dataset.artist = artist.key;
    node.setAttribute("aria-labelledby", "ov-spot-title");
    node.setAttribute("aria-describedby", "ov-spot-sub");

    node.innerHTML =
      '<div class="ov-card">' +
        '<div class="ov-confetti" aria-hidden="true"></div>' +
        '<button class="ov-close" type="button" aria-label="Đóng bảng xếp hạng">' + ICON_CLOSE + "</button>" +
        '<p class="ov-eyebrow"><span class="ov-eq" aria-hidden="true"><i></i><i></i><i></i></span>TOP FAN TUẦN NÀY</p>' +
        '<h2 class="ov-title" id="ov-spot-title">Người dùng sôi nổi của tuần</h2>' +
        '<p class="ov-sub" id="ov-spot-sub"></p>' +
        '<ol class="ov-podium"></ol>' +
        '<p class="ov-rule">Điểm tuần này: 10 điểm mỗi bài đăng và 2 điểm mỗi bình luận.</p>' +
        '<button class="ov-cta" type="button">Vào cộng đồng</button>' +
      "</div>";

    node.querySelector(".ov-close").addEventListener("click", close);
    node.querySelector(".ov-cta").addEventListener("click", () => {
      close();
      const fanTab = document.getElementById("tab-fan") ||
        document.querySelector('[data-community-tab="Fan"]');
      if (fanTab) {
        fanTab.click();
        fanTab.focus();
        fanTab.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    });

    // Bấm ra ngoài thẻ (vào lớp nền) thì đóng
    node.addEventListener("click", event => {
      if (event.target === node) close();
    });

    node.addEventListener("close", () => {
      countToken++;
      document.documentElement.classList.remove("ov-lock");
    });

    document.body.appendChild(node);

    return node;
  }

  function renderPodium() {
    const list = dialog.querySelector(".ov-podium");

    dialog.querySelector(".ov-sub").textContent =
      artist.name + " Community · " + weekLabel(new Date());

    list.replaceChildren();
    list.classList.toggle("ov-podium--empty", spotlightStatus !== "loaded");

    if (spotlightStatus === "loading") {
      list.appendChild(el("li", "ov-empty", "Đang tải bảng xếp hạng…"));
      return;
    }

    if (spotlightStatus === "error") {
      list.appendChild(el("li", "ov-empty", spotlightError || "Không thể tải bảng xếp hạng."));
      return;
    }

    if (leaders.length === 0) {
      list.appendChild(el("li", "ov-empty", "Tuần này chưa có hoạt động để xếp hạng."));
      return;
    }

    leaders.forEach(person => {
      const item = el("li", "ov-slot");
      item.dataset.rank = String(person.rank);

      const info = el("div", "ov-person");

      const wrap = el("div", "ov-avatar-wrap");

      if (person.rank === 1) {
        wrap.insertAdjacentHTML("beforeend", ICON_CROWN);
      }

      const avatar = el("img", "ov-avatar");
      avatar.alt = "";
      avatar.width = 96;
      avatar.height = 96;
      avatar.src = person.avatar || avatarUrl(artist.hue, person.rank);
      avatar.addEventListener("error", () => {
        avatar.src = avatarUrl(artist.hue, person.rank);
      }, { once: true });

      wrap.append(avatar, el("span", "ov-medal", String(person.rank)));

      const score = el("span", "ov-score");
      const value = el("b");
      value.setAttribute("aria-hidden", "true");
      value.dataset.count = String(person.points);
      value.textContent = fmt(person.points);

      score.append(
        value,
        el("span", "ov-sr", fmt(person.points)),
        document.createTextNode(" điểm")
      );

      info.append(
        wrap,
        el("strong", "ov-name", person.name),
        score
      );

      if (person.posts || person.comments) {
        info.append(
          el("span", "ov-meta", person.posts + " bài · " + person.comments + " bình luận")
        );
      }

      const step = el("div", "ov-step", String(person.rank));
      step.setAttribute("aria-hidden", "true");

      item.setAttribute("aria-label", "Hạng " + person.rank);
      item.append(info, step);
      list.appendChild(item);
    });
  }

  // Số điểm chạy từ 0 lên giá trị thật, bắt đầu khi bục của từng hạng đã mọc
  function runCounters() {
    const token = ++countToken;
    const delays = { 1: 1100, 2: 850, 3: 600 };

    dialog.querySelectorAll(".ov-slot").forEach(slot => {
      const target = slot.querySelector("[data-count]");
      const to = Number(target.dataset.count);

      if (reduceMotion) {
        target.textContent = fmt(to);
        return;
      }

      target.textContent = fmt(0);

      setTimeout(() => {
        if (token !== countToken) return;

        const t0 = performance.now();
        const duration = 1000;

        (function tick(now) {
          if (token !== countToken) return;

          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 3);

          target.textContent = fmt(Math.round(to * eased));

          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      }, delays[slot.dataset.rank] || 600);
    });
  }

  function launchConfetti() {
    const box = dialog.querySelector(".ov-confetti");

    box.replaceChildren();

    if (reduceMotion) return;

    const colors = ["#F7D57A", "#A78BFA", "#FFFFFF", "#F49AC1", "#5ED0C0", "#E5DBFF"];

    for (let i = 0; i < 34; i++) {
      const piece = document.createElement("i");

      piece.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
      piece.style.setProperty("--dx", (Math.random() * 120 - 60).toFixed(0) + "px");
      piece.style.setProperty("--c", colors[i % colors.length]);
      piece.style.setProperty("--d", (1.0 + Math.random() * 0.9).toFixed(2) + "s");
      piece.style.setProperty("--t", (2.2 + Math.random() * 1.6).toFixed(2) + "s");

      box.appendChild(piece);
    }
  }

  function open() {
    if (!dialog || dialog.open) return;

    if (document.querySelector(".community-not-found")) return;

    renderPodium();

    document.documentElement.classList.add("ov-lock");

    try {
      dialog.showModal();
    } catch (error) {
      dialog.setAttribute("open", "");
    }

    if (spotlightStatus === "loaded") {
      launchConfetti();
      runCounters();
    }

    try {
      sessionStorage.setItem("ov_spot_seen_" + artist.key, "1");
    } catch (error) {
      /* bỏ qua nếu trình duyệt chặn storage */
    }
  }

  function close() {
    if (!dialog || !dialog.open) return;

    try {
      dialog.close();
    } catch (error) {
      dialog.removeAttribute("open");
      document.documentElement.classList.remove("ov-lock");
    }
  }

  function shouldAutoOpen() {
    if (!CONFIG.autoOpen) return false;
    if (!CONFIG.oncePerSession) return true;

    try {
      return !sessionStorage.getItem("ov_spot_seen_" + artist.key);
    } catch (error) {
      return true;
    }
  }

  function injectTrigger() {
    const host = document.querySelector(".community-profile-info") ||
      document.querySelector(".artist-community-summary-copy");

    if (!host || host.querySelector(".ov-spot-trigger")) return;

    const button = el("button", "ov-spot-trigger");

    button.type = "button";
    button.innerHTML = ICON_TROPHY;
    button.appendChild(el("span", "", "Top tuần này"));
    button.addEventListener("click", open);

    const triggerHost = host.querySelector("[data-spotlight-trigger]");
    const count = host.querySelector(".community-member-count, [data-community-member-count]");

    if (triggerHost) {
      triggerHost.append(button);
    } else if (count) {
      count.after(button);
    } else {
      host.appendChild(button);
    }
  }

  /* ---------- THEME, DẢI CHỮ, TIẾN ĐỘ, HIỆN DẦN ---------- */

  function applyTheme() {
    main.dataset.artist = artist.key;
    if (progressBar) progressBar.dataset.artist = artist.key;
  }

  function injectMarquee() {
    const tabs = main.querySelector(".community-tabs");

    if (!tabs || main.querySelector(".ov-marquee")) return;

    const words = [
      artist.name + " COMMUNITY",
      "ARTISTS × FANS × FOREVER",
      "OFFICIAL MERCH",
      artist.name + " FANDOM",
      "OWNIVERSE"
    ];

    function half() {
      const wrap = el("div", "ov-marquee__half");

      for (let i = 0; i < 3; i++) {
        words.forEach(word => wrap.appendChild(el("span", "ov-marquee__item", word)));
      }

      return wrap;
    }

    const track = el("div", "ov-marquee__track");

    track.append(half(), half());

    const strip = el("div", "ov-marquee");

    strip.setAttribute("aria-hidden", "true");
    strip.appendChild(track);

    tabs.before(strip);
  }

  function initProgress() {
    const bar = el("div", "ov-progress");
    progressBar = bar;
    const fill = document.createElement("i");

    bar.setAttribute("aria-hidden", "true");
    bar.appendChild(fill);
    document.body.appendChild(bar);

    let queued = false;

    function update() {
      queued = false;

      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

      bar.style.setProperty("--p", p.toFixed(4));
    }

    window.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });

    window.addEventListener("resize", update, { passive: true });

    update();
  }

  // Phần tử nằm dưới màn hình (hoặc đang ẩn trong tab khác) sẽ hiện dần khi tới nơi.
  // Phần tử đã thấy sẵn thì giữ nguyên, tránh nhấp nháy mỗi lần danh sách vẽ lại.
  function initReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    const selector = [
      ".community-post",
      ".community-product-card",
      ".shop-product-grid > article",
      ".community-sidebar-card",
      ".pinned-notice-card"
    ].join(",");

    const seen = new WeakSet();

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        const node = entry.target;

        io.unobserve(node);
        node.classList.add("is-in");

        // Gỡ class để không đè lên hiệu ứng hover của thẻ
        setTimeout(() => node.classList.remove("ov-reveal", "is-in"), 1400);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });

    function tag() {
      let index = 0;

      main.querySelectorAll(selector).forEach(node => {
        if (seen.has(node)) return;

        seen.add(node);

        const hidden = node.offsetParent === null;
        const below = node.getBoundingClientRect().top > window.innerHeight * 0.95;

        if (!hidden && !below) return;

        node.style.setProperty("--ov-d", Math.min(index++, 6) * 0.07 + "s");
        node.classList.add("ov-reveal");
        io.observe(node);
      });
    }

    tag();

    new MutationObserver(tag).observe(main, { childList: true, subtree: true });
  }

  function waitForCommunityId() {
    const currentId = Number(main.dataset.communityId);
    if (Number.isSafeInteger(currentId) && currentId > 0) return Promise.resolve(currentId);
    if (main.dataset.communityLoaded === "true") return Promise.resolve(null);

    return new Promise(resolve => {
      const finish = event => {
        clearTimeout(timeout);
        main.removeEventListener("community:loaded", finish);
        const id = Number(event.detail && event.detail.communityId);
        resolve(Number.isSafeInteger(id) && id > 0 ? id : null);
      };
      const timeout = setTimeout(() => {
        main.removeEventListener("community:loaded", finish);
        resolve(null);
      }, 10000);
      main.addEventListener("community:loaded", finish, { once: true });
    });
  }

  async function loadSpotlight() {
    const communityId = await waitForCommunityId();
    if (!communityId) {
      throw new Error("Không xác định được cộng đồng để tải bảng xếp hạng.");
    }
    if (typeof window.apiRequest !== "function") {
      throw new Error("Không tìm thấy hàm kết nối API.");
    }

    const rows = await window.apiRequest(
      "/api/communities/" + encodeURIComponent(communityId) + "/spotlight?limit=3"
    );
    if (!Array.isArray(rows)) {
      throw new Error("API bảng xếp hạng trả về dữ liệu không hợp lệ.");
    }

    leaders = normalizeLeaders(rows);
    spotlightStatus = "loaded";
  }

  /* ---------- KHỞI TẠO ---------- */

  function init() {
    main = document.querySelector(".artist-community-page, .artist-community-content");

    if (!main) return;

    initProgress();
    initReveal();

    resolveArtist().then(found => {
      artist = found;

      applyTheme();
      injectMarquee();

      dialog = buildDialog();

      injectTrigger();

      loadSpotlight()
        .catch(error => {
          spotlightStatus = "error";
          spotlightError = error.status === 404
            ? "Backend đang chạy chưa có API bảng xếp hạng. Hãy khởi động lại backend để nạp endpoint mới."
            : error.message || "Không thể tải bảng xếp hạng.";
          console.error("Không thể tải bảng xếp hạng cộng đồng:", error);
        })
        .finally(() => {
          if (dialog.open) {
            renderPodium();
            if (spotlightStatus === "loaded") {
              launchConfetti();
              runCounters();
            }
          }
          if (shouldAutoOpen()) setTimeout(open, CONFIG.openDelay);
        });

      if (dialog.open) {
        renderPodium();
      }
    });
  }

  /*
   * API cho nhóm backend / trang khác:
   *   OwniverseSpotlight.open();
   *   OwniverseSpotlight.close();
   *   OwniverseSpotlight.setLeaders([
   *     { rank: 1, name: "...", points: 1280, posts: 31, comments: 104, avatar: "https://..." },
   *     { rank: 2, ... }, { rank: 3, ... }
   *   ]);
   */
  window.OwniverseSpotlight = {
    open,
    close,
    setLeaders(list) {
      const next = normalizeLeaders(list);

      leaders = next;
      spotlightStatus = "loaded";
      spotlightError = "";

      if (dialog && dialog.open) {
        renderPodium();
        runCounters();
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
