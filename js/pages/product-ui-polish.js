/* Nạp SAU products.js */
document.addEventListener("DOMContentLoaded", () => {
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const artistImg = (name) => new URL("images/artists/" + name.toLowerCase() + ".png", document.baseURI).href;

  // Ảnh đại diện cho gợi ý nghệ sĩ trong khung tìm kiếm
  const header = document.querySelector(".site-header");
  if (header) {
    new MutationObserver(() => {
      $$(".ow-live-chip:not(.ow-chip-artist)", header).forEach((chip) => {
        const name = chip.textContent.trim();
        if (!/^(kairo|mira|rhea)$/i.test(name)) return;
        chip.classList.add("ow-chip-artist");
        chip.style.setProperty("--avatar", 'url("' + artistImg(name) + '")');
      });
    }).observe(header, { childList: true, subtree: true });
  }

  const grid = document.querySelector(".products-grid");
  if (!grid) return;

  // Nền mờ sau ảnh sản phẩm
  const paint = () => $$(".product-card__image", grid).forEach((img) =>
    img.parentElement.style.setProperty("--cover", 'url("' + img.src + '")'));
  new MutationObserver(paint).observe(grid, { childList: true });
  paint();

  // Khối ngoài cùng chỉ chứa đúng một ô tích
  const rowOf = (el) => {
    while (el.parentElement && el.parentElement.querySelectorAll("input").length === 1) el = el.parentElement;
    return el;
  };
  const byValue = (v) => document.querySelector('input[name="category"][value="' + v + '"]');

  // Danh mục con thu gọn
  const GROUPS = {
    "ao": ["ao-thun", "ao-khoac"],
    "quan": ["quan-dai", "quan-short"],
    "phu-kien": ["day-deo", "moc-khoa", "card", "photocard", "phone-case", "pin-cai", "sticker"],
    "tui": ["tui-tote", "tui-deo-cheo"]
  };
  Object.entries(GROUPS).forEach(([parent, children]) => {
    const input = byValue(parent);
    const rows = children.map(byValue).filter(Boolean).map(rowOf);
    if (!input || !rows.length) return;
    const row = rowOf(input), head = document.createElement("div"), btn = document.createElement("button");
    head.className = "up-head";
    btn.type = "button";
    btn.className = "up-toggle";
    btn.textContent = "▾";
    btn.setAttribute("aria-label", "Mở hoặc thu gọn danh mục con");
    row.before(head);
    head.append(row, btn);
    const set = (open) => {
      btn.setAttribute("aria-expanded", open);
      rows.forEach((r) => r.classList.toggle("up-hidden", !open));
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    set(rows.some((r) => r.querySelector("input:checked")));
  });

  // Nghệ sĩ dạng nút tròn
  const artists = $$('input[name="artist"]');
  const rows = artists.map(rowOf);
  artists.forEach((input) => {
    const label = input.closest("label");
    if (!label) return;
    const img = new Image();
    img.src = artistImg(input.value);
    img.alt = "";
    label.classList.add("up-artist");
    label.prepend(img);
  });
  if (rows.length && artists[0].closest("label") && rows.every((r) => r.parentElement === rows[0].parentElement)) {
    rows[0].parentElement.classList.add("up-artists");
  }

  // Thẻ bộ lọc đang chọn
  const form = document.querySelector(".products-filter_form");
  if (!form) return;
  const chips = document.createElement("div");
  chips.className = "up-chips";
  grid.before(chips);
  form.addEventListener("submit", () => {
    chips.replaceChildren(...$$("input:checked", form).map((input) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = (input.closest("label")?.textContent.trim() || input.value) + " ×";
      b.addEventListener("click", () => { input.checked = false; form.requestSubmit(); });
      return b;
    }));
  });
});