/* ==========================================================
   OWNIVERSE - Sản phẩm đã xem gần đây (Recently Viewed)
   Lưu trong localStorage, tối đa 8 sản phẩm, dedupe theo id,
   sản phẩm vừa xem sẽ được đưa lên đầu danh sách.
   ========================================================== */
const RECENTLY_VIEWED_KEY = "owniverse_recently_viewed";
const RECENTLY_VIEWED_MAX = 8;

function getRecentlyViewed() {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data.filter(function (item) {
      return item && item.id !== undefined && item.id !== null;
    });
  } catch (error) {
    return [];
  }
}

function saveRecentlyViewed(list) {
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(list));
  } catch (error) {
    console.warn("Không thể lưu lịch sử xem:", error);
  }
}

function addRecentlyViewed(product) {
  if (!product || product.id === undefined) return;
  let list = getRecentlyViewed();
  list = list.filter(function (item) { return String(item.id) !== String(product.id); });
  list.unshift({
    id: product.id,
    name: product.name || "",
    image: product.image || "",
    price: product.price || 0,
    artist: product.artist || "",
    category: product.category || "",
    viewedAt: Date.now()
  });
  if (list.length > RECENTLY_VIEWED_MAX) list.length = RECENTLY_VIEWED_MAX;
  saveRecentlyViewed(list);
}

function clearRecentlyViewed() {
  try { localStorage.removeItem(RECENTLY_VIEWED_KEY); } catch (error) {}
}

window.OwniverseRecentlyViewed = {
  add: addRecentlyViewed,
  get: getRecentlyViewed,
  clear: clearRecentlyViewed
};
