/* Owniverse — Live Search, bổ sung cho thanh tìm kiếm hiện có. */
(() => {
  "use strict";
  const scriptUrl = document.currentScript.src;
  const engineUrl = new URL("search-engine.js", scriptUrl).href;
  const catalogUrl = new URL("../pages/products.js", scriptUrl).href;
  const cssUrl = new URL("../../css/global-search-live.css", scriptUrl).href;
  const root = new URL("../../", scriptUrl);
  const recentKey = "owniverse_recent_search_v1";
  const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
  const normalize = value => String(value ?? "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();
  const matches = (text, query) => normalize(query).split(/\s+/).every(word => normalize(text).includes(word));
  const page = (file, key, value) => {
    const url = new URL(file, root);
    url.searchParams.set(key, value);
    return url.href;
  };
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  // Tô sáng từ khóa không dấu nhưng giữ nguyên chữ tiếng Việt gốc.
  function highlight(node, value, keyword) {
    const text = String(value ?? "");
    const tokens = [...new Set(normalize(keyword).split(/\s+/).filter(Boolean))];
    if (!tokens.length || !text) { node.textContent = text; return; }
    let folded = "";
    const offsets = [];
    for (const m of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
      const part = m[0].toLowerCase().normalize("NFD")
        .replace(/\p{M}/gu, "").replace(/đ/g, "d");
      folded += part;
      for (let i = 0; i < part.length; i++) offsets.push([m.index, m.index + m[0].length]);
    }
    const ranges = [];
    for (const token of tokens) {
      let start = 0, i;
      while ((i = folded.indexOf(token, start)) !== -1) {
        ranges.push([offsets[i][0], offsets[i + token.length - 1][1]]);
        start = i + token.length;
      }
    }
    ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push(r.slice());
    }
    node.replaceChildren();
    let cursor = 0;
    for (const [from, to] of merged) {
      node.append(document.createTextNode(text.slice(cursor, from)));
      node.append(el("mark", "ow-live-highlight", text.slice(from, to)));
      cursor = to;
    }
    node.append(document.createTextNode(text.slice(cursor)));
  }
  function readRecent() {
    try {
      const values = JSON.parse(localStorage.getItem(recentKey) || "[]");
      return Array.isArray(values) ? values.filter(v => typeof v === "string" && v.trim()).slice(0, 5) : [];
    } catch { return []; }
  }
  function remember(value) {
    const q = value.trim().slice(0, 120);
    if (!q) return;
    try { localStorage.setItem(recentKey, JSON.stringify([q, ...readRecent().filter(v => normalize(v) !== normalize(q))].slice(0, 5))); } catch { /* storage unavailable */ }
  }
  function clearRecent() {
    try { localStorage.removeItem(recentKey); } catch { /* storage unavailable */ }
  }
  function imageUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value, root);
      return url.protocol === "https:" || (url.protocol === "http:" && url.origin === location.origin) ? url.href : null;
    } catch { return null; }
  }
  function getProducts() {
    if (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) return Promise.resolve(PRODUCTS);
    if ([...document.scripts].some(s => s.src === catalogUrl)) return Promise.reject(new Error("Không đọc được danh mục sản phẩm."));
    // Chỉ nạp script danh mục có sẵn nếu trang hiện tại chưa nạp nó.
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = catalogUrl;
      script.onload = () => typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)
        ? resolve(PRODUCTS) : reject(new Error("Danh mục không khả dụng."));
      script.onerror = () => { script.remove(); reject(new Error("Không tải được danh mục.")); };
      document.head.append(script);
    });
  }
  async function getArtists() {
    if (typeof apiRequest !== "function") throw new Error("Thiếu API client.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const data = await apiRequest("/api/artists", { signal: controller.signal });
      if (!Array.isArray(data)) throw new Error("Danh sách nghệ sĩ không hợp lệ.");
      return data;
    } finally { clearTimeout(timeout); }
  }
  function init() {
    const panel = document.querySelector(".site-header .site-header__search-panel");
    const form = panel?.querySelector(".site-header__search-form");
    const input = form?.querySelector(".site-header__search-input");
    if (!panel || !form || !input || panel.dataset.owLiveSearch) return;
    panel.dataset.owLiveSearch = "1";
    const toggle = [...document.querySelectorAll(".site-header .site-header__search-toggle")]
      .find(b => b.getAttribute("aria-controls") === panel.id)
      || document.querySelector(".site-header .site-header__search-toggle");
    if (toggle) {
      toggle.setAttribute("aria-keyshortcuts", "Control+K Meta+K");
      document.addEventListener("keydown", event => {
        if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey ||
            !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
        const target = event.target;
        // Không chiếm phím tắt khi người dùng đang nhập thông tin ở form khác.
        if (target instanceof Element && target !== input &&
            (target.closest("input, textarea, select") || target.isContentEditable)) return;
        event.preventDefault();
        if (!isOpen()) toggle.click();
        if (isOpen()) input.focus();
      });
    }
    if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === cssUrl)) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = cssUrl;
      document.head.append(css);
    }
    const results = el("div", "ow-live-results");
    results.setAttribute("aria-label", "Gợi ý tìm kiếm");
    form.after(results);
    const status = el("p", "ow-live-status");
    status.setAttribute("role", "status");
    results.before(status);
    let products = [], artists = [];
    let productState = "idle", artistState = "idle";
    let timer = 0;
    let composing = false;
    const isOpen = () => !panel.hidden && getComputedStyle(panel).display !== "none";
    function load() {
      if (productState === "idle") {
        productState = "loading";
        getProducts().then(data => { products = data; productState = "ready"; }, () => { productState = "error"; }).finally(render);
      }
      if (artistState === "idle") {
        artistState = "loading";
        getArtists().then(data => { artists = data; artistState = "ready"; }, () => { artistState = "error"; }).finally(render);
      }
    }
    function heading(label) { results.append(el("h3", "ow-live-heading", label)); }
    function linkRow({ href, name, detail, image, price, artist, keyword }) {
      const a = el("a", "ow-live-row");
      a.href = href;
      const thumb = el("span", "ow-live-thumb" + (artist ? " ow-live-artist" : ""), artist ? String(name).charAt(0).toUpperCase() : "Ảnh");
      const src = imageUrl(image);
      if (src) {
        const img = el("img");
        img.alt = ""; img.loading = "lazy"; img.decoding = "async";
        img.addEventListener("error", () => img.remove(), { once: true });
        img.src = src; thumb.append(img);
      }
      const info = el("span", "ow-live-info");
      const title = el("strong", "ow-live-name");
      const meta = el("span", "ow-live-meta");
      highlight(title, name, keyword);
      highlight(meta, detail, keyword);
      info.append(title, meta);
      if (price !== null && price !== undefined && price !== "" && Number.isFinite(Number(price))) info.append(el("span", "ow-live-price", money.format(Number(price))));
      a.append(thumb, info, el("span", "ow-live-arrow", "›"));
      a.addEventListener("click", () => remember(input.value));
      return a;
    }
    function makeChips(values) {
      const chips = el("div", "ow-live-chips");
      for (const text of values) {
        const b = el("button", "ow-live-chip", text); b.type = "button";
        b.addEventListener("click", () => {
          input.value = text;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.focus();
        });
        chips.append(b);
      }
      return chips;
    }
    function render() {
      if (!isOpen() || composing) return;
      const q = input.value.trim();
      results.replaceChildren();
      status.textContent = "";
      if (!q) {
        const recent = readRecent();
        const top = el("div", "ow-live-top");
        top.append(el("h3", "ow-live-heading", "Tìm kiếm gần đây"));
        if (recent.length) {
          const clear = el("button", "ow-live-clear", "Xóa lịch sử"); clear.type = "button";
          clear.addEventListener("click", () => { clearRecent(); render(); input.focus(); });
          top.append(clear); results.append(top);
          results.append(makeChips(recent));
        }
        // Chỉ gợi ý từ khóa có kết quả trong danh mục, không giả định đây là xu hướng.
        const choices = ["Album", "Áo thun", "Hoodie", "Sticker", "Túi tote"];
        const names = products.map(p => p?.artist).concat(artists.map(a => a?.name));
        const suggestions = [];
        const seen = new Set();
        for (const value of [...choices, ...names]) {
          if (typeof value !== "string" || !value.trim() || seen.has(normalize(value))) continue;
          const exists = products.some(p => p?.name && (window.OwniverseSearch
            ? window.OwniverseSearch.matchesProduct(p, value)
            : matches(`${p.name} ${p.artist || ""}`, value)));
          if (exists) { seen.add(normalize(value)); suggestions.push(value); }
        }
        if (suggestions.length) {
          heading("Gợi ý khám phá");
          results.append(makeChips(suggestions.slice(0, 8)));
        }
        status.textContent = productState === "loading" || artistState === "loading"
          ? "Đang tải gợi ý…" : "Nhập tên sản phẩm hoặc nghệ sĩ để khám phá.";
        if (toggle) results.append(el("p", "ow-live-shortcut", "Mở nhanh: Ctrl + K / ⌘ + K · Esc để đóng"));
        return;
      }
      const engine = window.OwniverseSearch;
      const parsed = engine?.parse(q);
      const keyword = parsed?.query ?? q;
      const foundProducts = products.filter(p => p && p.id != null && p.name && (engine ? engine.matchesProduct(p, parsed) : matches(`${p.name} ${p.artist || ""}`, q)));
      const foundArtists = parsed?.hasPrice ? [] : artists.filter(a => a && a.slug && a.name && matches(`${a.name} ${a.slug}`, q));
      if (parsed?.hasPrice) {
        const labels = [];
        if (parsed.min !== null) labels.push((parsed.minInclusive ? "Từ " : "Trên ") + money.format(parsed.min));
        if (parsed.max !== null) labels.push((parsed.maxInclusive ? "Đến " : "Dưới ") + money.format(parsed.max));
        const note = el("p", "ow-live-price-filter", "Lọc theo giá: " + labels.join(" · "));
        results.append(note);
      }
      if (engine && productState === "ready" && !foundProducts.length && !foundArtists.length) {
        const suggestion = engine.suggest(q, products, artists);
        if (suggestion) {
          const fix = el("button", "ow-live-chip ow-live-correction", "Có phải bạn muốn tìm: " + suggestion + "?");
          fix.type = "button";
          fix.addEventListener("click", () => { input.value = suggestion; input.dispatchEvent(new Event("input", { bubbles: true })); input.focus(); });
          results.append(fix);
        }
      }
      if (foundProducts.length) {
        heading(`Sản phẩm (${foundProducts.length})`);
        for (const p of foundProducts.slice(0, 5)) results.append(linkRow({ href: page("product-detail.html", "id", p.id), name: p.name, detail: p.artist || "Sản phẩm", image: p.image || p.images?.[0], price: p.price, keyword }));
      }
      if (foundArtists.length) {
        heading(`Nghệ sĩ (${foundArtists.length})`);
        for (const a of foundArtists.slice(0, 3)) results.append(linkRow({ href: page("artist-detail.html", "artist", a.slug), name: a.name, detail: "Xem trang nghệ sĩ", image: a.photo || a.avatar, artist: true, keyword }));
      }
      const waiting = productState === "loading" || artistState === "loading";
      const failures = [productState === "error" ? "sản phẩm" : "", artistState === "error" ? "nghệ sĩ" : ""].filter(Boolean);
      if (waiting) status.textContent = "Đang tải gợi ý…";
      else if (failures.length) status.textContent = `Chưa tải được ${failures.join(" và ")}. Bạn vẫn có thể tìm bằng nút Tìm.`;
      else if (!foundProducts.length && !foundArtists.length) status.textContent = "Không tìm thấy kết quả phù hợp. Thử từ khóa khác nhé.";
      else status.textContent = `${foundProducts.length} sản phẩm · ${foundArtists.length} nghệ sĩ`;
      const all = el("a", "ow-live-all", "Xem tất cả kết quả sản phẩm");
      all.href = page("products.html", "q", q);
      all.addEventListener("click", () => remember(q)); results.append(all);
    }
    function refresh() { clearTimeout(timer); if (!isOpen()) return; load(); render(); }
    function onInput() { clearTimeout(timer); if (!composing) timer = setTimeout(refresh, 180); }
    input.addEventListener("input", onInput);
    input.addEventListener("compositionstart", () => { composing = true; clearTimeout(timer); });
    input.addEventListener("compositionend", () => { composing = false; onInput(); });
    input.addEventListener("focus", refresh);
    form.addEventListener("submit", () => remember(input.value));
    // Điều hướng các liên kết bằng Tab; phím xuống chuyển từ ô nhập tới gợi ý đầu tiên.
    input.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" && !composing && isOpen()) {
        const first = results.querySelector("a, button");
        if (first) { event.preventDefault(); first.focus(); }
      }
    });
    results.addEventListener("keydown", event => {
      if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
      const items = [...results.querySelectorAll("a, button")];
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      event.preventDefault();
      if (event.key === "ArrowUp" && i === 0) input.focus();
      else items[Math.max(0, Math.min(items.length - 1, i + (event.key === "ArrowDown" ? 1 : -1)))].focus();
    });
    new MutationObserver(() => { if (isOpen()) refresh(); else clearTimeout(timer); }).observe(panel, { attributes: true, attributeFilter: ["hidden", "class", "style"] });
    if (isOpen()) refresh();
  }
  function start() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
  }
  if (window.OwniverseSearch) start();
  else {
    const helper = document.createElement("script");
    helper.src = engineUrl;
    helper.onload = start;
    helper.onerror = start; // vẫn hỗ trợ tìm kiếm cơ bản nếu helper không tải được
    document.head.append(helper);
  }
})();
