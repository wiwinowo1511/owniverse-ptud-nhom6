/* =========================================================
   OWNIVERSE – Chòm sao (CONSTELLATION)
   Điểm sao theo nghệ sĩ: mỗi nghệ sĩ có một chòm sao, đặt hàng
   thành công sẽ thắp sáng toàn bộ sao của nghệ sĩ trong đơn.

   Phụ thuộc (nạp trước file này):
   - js/data/constellations.js  -> window.OWNIVERSE_CONSTELLATIONS
       { slug: { name, fandom, sign, title, color,
                 stars: [[x,y], ...]   (viewBox 800x800, theo thứ tự thắp),
                 lines: [[1,2], ...]   (số thứ tự sao, bắt đầu từ 1),
                 names: [tên từng sao], rewards: [tên quà, ...],
                 sil: '<svg markup hình bóng>' } }
   - js/auth/auth.js            -> apiRequest(), API_BASE_URL, token "owniverse_token"
     (không có auth.js vẫn chạy: tự suy API base + token, lỗi thì dùng localStorage)

   API: window.OwniverseConstellation = {
     config, mount, mountAll, syncFromServer,
     awardForOrder, awardLocal, play, playAndGo, lit, reset
   }
   ========================================================= */

(function (global) {
    "use strict";

    var STARS_KEY = "owniverse_stars";      // { slug: [starIndex, ...] }
    var SOURCES_KEY = "owniverse_star_sources"; // { "order-{id}:{slug}": true }
    var TOKEN_KEY = "owniverse_token";

    var DEFAULT_VIEWBOX = "0 0 800 800";
    var REWARD_BADGES = ["🎴", "🏅", "🎧"]; // photocard, huy hiệu, bản demo
    var BG_STAR_COUNT = 44;

    var config = {
        starsKey: STARS_KEY,
        sourcesKey: SOURCES_KEY,
        tokenKey: TOKEN_KEY
    };

    var mountedWidgets = []; // [{ slug, el }] để syncFromServer render lại

    /* ---------- Dữ liệu tĩnh ---------- */

    function dataMap() {
        var all = global.OWNIVERSE_CONSTELLATIONS;
        return all && typeof all === "object" && !Array.isArray(all) ? all : {};
    }

    function normalizeSlug(value) {
        return String(value || "").trim().toLowerCase();
    }

    function normalizeSlugs(values) {
        var list = Array.isArray(values) ? values : [values];
        var seen = {};
        var result = [];
        list.forEach(function (value) {
            var slug = normalizeSlug(value);
            if (slug && !seen[slug]) {
                seen[slug] = true;
                result.push(slug);
            }
        });
        return result;
    }

    /**
     * Chuẩn hoá một chòm sao về dạng nội bộ:
     *   { slug, name, fandom, sign, title, color, viewBox, sil,
     *     stars: [{ index, x, y, name, description }],
     *     lines: [[from, to], ...],
     *     rewards: [{ requiredStars, name, badge, description }] }
     * Nhận cả dạng dữ liệu tĩnh mới (stars = [x,y], names, rewards = chuỗi)
     * lẫn dạng object (stars = {index,x,y,...}, rewards = {requiredStars,...}) từ backend.
     */
    function normalizeDef(slug, raw) {
        if (!raw || typeof raw !== "object") return null;
        var names = Array.isArray(raw.names) ? raw.names : [];

        var stars = (Array.isArray(raw.stars) ? raw.stars : []).map(function (star, position) {
            if (Array.isArray(star)) {
                return {
                    index: position + 1,
                    x: Number(star[0]),
                    y: Number(star[1]),
                    name: names[position] || "",
                    description: ""
                };
            }
            var item = star && typeof star === "object" ? star : {};
            return {
                index: Number(item.index) || position + 1,
                x: Number(item.x),
                y: Number(item.y),
                name: item.name || names[position] || "",
                description: item.description || ""
            };
        });
        if (!stars.length) return null;

        var total = stars.length;
        var rawRewards = Array.isArray(raw.rewards) ? raw.rewards : [];
        var rewards = rawRewards.map(function (reward, position) {
            if (reward && typeof reward === "object") return reward;
            // Quà dạng chuỗi: chia đều mốc theo số sao (vd 6 sao -> 2/4/6 sao)
            return {
                requiredStars: Math.max(1, Math.ceil(total * (position + 1) / rawRewards.length)),
                name: String(reward),
                badge: REWARD_BADGES[position] || "🎁",
                description: ""
            };
        });

        return {
            slug: normalizeSlug(slug),
            name: raw.name || normalizeSlug(slug).toUpperCase(),
            fandom: raw.fandom || "",
            sign: raw.sign || "",
            title: raw.title || "",
            color: raw.color || "#38bdf8",
            viewBox: raw.viewBox || DEFAULT_VIEWBOX,
            sil: typeof raw.sil === "string" ? raw.sil : "",
            stars: stars,
            lines: Array.isArray(raw.lines) ? raw.lines : [],
            rewards: rewards
        };
    }

    function getConstellation(slug) {
        var normalized = normalizeSlug(slug);
        var all = dataMap();
        return normalizeDef(normalized, all[normalized]);
    }

    function sortedStars(def) {
        var stars = def && Array.isArray(def.stars) ? def.stars.slice() : [];
        stars.sort(function (a, b) { return Number(a.index) - Number(b.index); });
        return stars;
    }

    /* ---------- Lưu trữ cục bộ ---------- */

    function readJSON(key) {
        try {
            var parsed = JSON.parse(global.localStorage.getItem(key) || "{}");
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function writeJSON(key, value) {
        try {
            global.localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* bỏ qua khi storage không khả dụng */ }
    }

    function lit(slug) {
        var normalized = normalizeSlug(slug);
        var stored = readJSON(config.starsKey)[normalized];
        if (!Array.isArray(stored)) return [];
        return stored
            .map(function (value) { return Number(value); })
            .filter(function (value) { return Number.isInteger(value) && value > 0; })
            .sort(function (a, b) { return a - b; });
    }

    function mergeLit(slug, indices) {
        var normalized = normalizeSlug(slug);
        var map = readJSON(config.starsKey);
        var merged = {};
        lit(normalized).forEach(function (index) { merged[index] = true; });
        (Array.isArray(indices) ? indices : []).forEach(function (index) {
            var value = Number(index);
            if (Number.isInteger(value) && value > 0) merged[value] = true;
        });
        map[normalized] = Object.keys(merged).map(Number).sort(function (a, b) { return a - b; });
        writeJSON(config.starsKey, map);
        return lit(normalized);
    }

    function replaceLit(slug, indices) {
        var normalized = normalizeSlug(slug);
        var map = readJSON(config.starsKey);
        var cleaned = (Array.isArray(indices) ? indices : [])
            .map(function (value) { return Number(value); })
            .filter(function (value) { return Number.isInteger(value) && value > 0; });
        map[normalized] = cleaned
            .filter(function (value, position) { return cleaned.indexOf(value) === position; })
            .sort(function (a, b) { return a - b; });
        writeJSON(config.starsKey, map);
        return lit(normalized);
    }

    function reset(slug) {
        if (slug) {
            var normalized = normalizeSlug(slug);
            var map = readJSON(config.starsKey);
            delete map[normalized];
            writeJSON(config.starsKey, map);
            return lit(normalized);
        }
        try { global.localStorage.removeItem(config.starsKey); } catch (e) { /* noop */ }
        try { global.localStorage.removeItem(config.sourcesKey); } catch (e) { /* noop */ }
        return {};
    }

    /* ---------- API base + token + request ---------- */

    function apiBase() {
        if (global.OWNIVERSE_API_BASE) {
            return String(global.OWNIVERSE_API_BASE).replace(/\/$/, "");
        }
        try {
            // API_BASE_URL là const toàn cục khai báo ở js/auth/auth.js (cùng lexical scope).
            if (typeof API_BASE_URL === "string" && API_BASE_URL) {
                return API_BASE_URL.replace(/\/$/, "");
            }
        } catch (e) { /* auth.js chưa nạp: rơi xuống các nguồn dưới */ }
        var meta = global.document && global.document.querySelector('meta[name="owniverse-api-base"]');
        if (meta && meta.content && meta.content.trim()) {
            return meta.content.trim().replace(/\/$/, "");
        }
        try {
            var stored = global.localStorage.getItem("owniverse_api_base");
            if (stored) return stored.replace(/\/$/, "");
        } catch (e) { /* noop */ }
        var location = global.location;
        if (location && (location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
            return location.protocol + "//" + location.hostname + ":3000";
        }
        return "https://owniverse-api.onrender.com";
    }

    function token() {
        try {
            return global.localStorage.getItem(config.tokenKey)
                || global.sessionStorage.getItem(config.tokenKey)
                || "";
        } catch (e) {
            return "";
        }
    }

    function request(path, options) {
        var opts = options || {};
        if (typeof global.apiRequest === "function") {
            var forwarded = { method: opts.method || "GET", auth: true };
            if (opts.body !== undefined) forwarded.body = opts.body;
            return global.apiRequest(path, forwarded);
        }
        var headers = {};
        if (opts.body !== undefined) headers["Content-Type"] = "application/json";
        var currentToken = token();
        if (currentToken) headers.Authorization = "Bearer " + currentToken;
        return global.fetch(apiBase() + path, {
            method: opts.method || "GET",
            headers: headers,
            body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
        }).then(function (res) {
            return res.json().catch(function () { return null; }).then(function (data) {
                if (!res.ok) {
                    throw new Error((data && data.message) || ("HTTP " + res.status));
                }
                return data;
            });
        });
    }

    /* ---------- Dựng widget ---------- */

    function escapeHtml(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
        });
    }

    // Sao 8 cánh, bán kính ~34 đơn vị (hệ toạ độ viewBox 800x800)
    function sparklePath() {
        return "M0,-34 L7.6,-7.6 L34,0 L7.6,7.6 L0,34 L-7.6,7.6 L-34,0 L-7.6,-7.6 Z";
    }

    function starTitle(star, isLit) {
        var name = star.name || ("Sao " + star.index);
        return name
            + (star.description ? " — " + star.description : "")
            + (isLit ? " (Đã thắp)" : " (Chưa thắp)");
    }

    function viewBoxSize(viewBox) {
        var parts = String(viewBox || DEFAULT_VIEWBOX).trim().split(/[\s,]+/).map(Number);
        return {
            w: parts[2] > 0 ? parts[2] : 800,
            h: parts[3] > 0 ? parts[3] : 800
        };
    }

    // Bộ sinh số ngẫu nhiên cố định theo slug: mỗi chòm sao luôn có cùng bầu trời sao nền
    function seededRandom(text) {
        var seed = 0;
        for (var i = 0; i < text.length; i++) {
            seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
        }
        return function () {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }

    function backgroundStarsMarkup(slug, viewBox) {
        var size = viewBoxSize(viewBox);
        var rand = seededRandom(slug || "owniverse");
        var markup = "";
        for (var i = 0; i < BG_STAR_COUNT; i++) {
            markup += '<circle class="owc-bg-star" cx="' + Math.round(rand() * size.w)
                + '" cy="' + Math.round(rand() * size.h)
                + '" r="' + (1 + rand() * 1.8).toFixed(1)
                + '" style="--t:' + Math.floor(rand() * 10) + '"/>';
        }
        return markup;
    }

    function linePairs(def, stars) {
        if (Array.isArray(def.lines) && def.lines.length) return def.lines;
        var pairs = [];
        for (var i = 0; i + 1 < stars.length; i++) {
            pairs.push([stars[i].index, stars[i + 1].index]);
        }
        return pairs;
    }

    function setProgress(widget, litCount, total) {
        var progress = widget.querySelector(".owc-progress");
        if (progress) progress.textContent = "Đã thắp " + litCount + "/" + total + " sao";
        var bar = widget.querySelector(".owc-bar > span");
        if (bar) bar.style.width = (total ? Math.round((litCount / total) * 100) : 0) + "%";
    }

    /**
     * options.compact = true: bỏ danh sách tên sao + danh sách quà (dùng trong overlay).
     */
    function buildConstellationElement(def, litIndices, unlockedStars, options) {
        var opts = options || {};
        var slug = normalizeSlug(def.slug || "");
        var stars = sortedStars(def);
        var byIndex = {};
        stars.forEach(function (star) { byIndex[Number(star.index)] = star; });

        var litSet = {};
        (litIndices || []).forEach(function (index) { litSet[Number(index)] = true; });
        var unlockedSet = {};
        (unlockedStars || []).forEach(function (value) { unlockedSet[Number(value)] = true; });

        var litCount = stars.filter(function (star) { return litSet[Number(star.index)]; }).length;
        var color = def.color || "#38bdf8";
        var viewBox = def.viewBox || DEFAULT_VIEWBOX;
        var widget = global.document.createElement("div");
        widget.className = "ow-constellation";
        widget.dataset.slug = slug;
        widget.style.setProperty("--owc-color", color);

        var lines = linePairs(def, stars).map(function (pair) {
            var a = byIndex[Number(pair[0])];
            var b = byIndex[Number(pair[1])];
            if (!a || !b) return "";
            var bothLit = litSet[Number(a.index)] && litSet[Number(b.index)];
            return '<line class="owc-line' + (bothLit ? " is-lit" : "") + '" data-from="' + a.index
                + '" data-to="' + b.index + '" x1="' + a.x + '" y1="' + a.y
                + '" x2="' + b.x + '" y2="' + b.y + '"/>';
        }).join("");

        var starShapes = stars.map(function (star) {
            var isLit = !!litSet[Number(star.index)];
            return '<g class="owc-star' + (isLit ? " is-lit" : "") + '" data-star-index="' + star.index
                + '" transform="translate(' + star.x + ',' + star.y + ')">'
                + "<title>" + escapeHtml(starTitle(star, isLit)) + "</title>"
                + '<circle class="owc-star-halo" r="30"/>'
                + '<path class="owc-star-sparkle" d="' + sparklePath() + '"/>'
                + '<circle class="owc-star-dot" r="9"/>'
                + "</g>";
        }).join("");

        var starList = "";
        if (!opts.compact) {
            starList = '<ul class="owc-list">' + stars.map(function (star) {
                var isLit = !!litSet[Number(star.index)];
                return '<li class="' + (isLit ? "is-lit" : "") + '" data-star-index="' + star.index + '">'
                    + escapeHtml(star.name || ("Sao " + star.index)) + "</li>";
            }).join("") + "</ul>";
        }

        var rewardItems = "";
        if (!opts.compact) {
            var rewards = Array.isArray(def.rewards) ? def.rewards.slice() : [];
            rewards.sort(function (a, b) { return Number(a.requiredStars) - Number(b.requiredStars); });
            rewardItems = rewards.map(function (reward) {
                var required = Number(reward.requiredStars);
                var unlocked = unlockedSet[required] || litCount >= required;
                return '<li class="owc-reward' + (unlocked ? " is-unlocked" : "") + '">'
                    + '<span class="owc-reward-badge" aria-hidden="true">' + escapeHtml(reward.badge || "★") + "</span>"
                    + '<span class="owc-reward-main"><strong>' + escapeHtml(reward.name || "Phần quà")
                    + "</strong><small>" + escapeHtml(reward.description || "") + "</small></span>"
                    + '<span class="owc-reward-state">' + (unlocked ? "Đã mở khóa" : ("Cần " + required + " sao")) + "</span>"
                    + "</li>";
            }).join("");
        }

        var percent = stars.length ? Math.round((litCount / stars.length) * 100) : 0;
        var displayName = def.name || slug.toUpperCase();
        widget.innerHTML =
            '<div class="owc-head">'
            + '<h3 class="owc-title"><span class="owc-title-star" aria-hidden="true">✦</span> Chòm sao '
            + escapeHtml(displayName) + "</h3>"
            + (def.title ? '<span class="owc-subtitle">' + escapeHtml(def.title) + "</span>" : "")
            + '<span class="owc-progress">Đã thắp ' + litCount + "/" + stars.length + " sao</span>"
            + "</div>"
            + '<div class="owc-bar" aria-hidden="true"><span style="width:' + percent + '%"></span></div>'
            + '<svg class="owc-svg" viewBox="' + escapeHtml(viewBox) + '" role="img" aria-label="Chòm sao '
            + escapeHtml(displayName) + '">'
            + backgroundStarsMarkup(slug, viewBox)
            + (def.sil ? '<g class="owc-sil">' + def.sil + "</g>" : "")
            + lines + starShapes
            + "</svg>"
            + starList
            + (rewardItems ? '<ul class="owc-rewards">' + rewardItems + "</ul>" : "");

        return widget;
    }

    function rememberMount(slug, el) {
        for (var i = 0; i < mountedWidgets.length; i++) {
            if (mountedWidgets[i].slug === slug && mountedWidgets[i].el === el) return;
        }
        mountedWidgets.push({ slug: slug, el: el });
    }

    function renderInto(slug, target, def, unlockedStars) {
        var showedDef = def || getConstellation(slug);
        if (!showedDef) return null;
        var widget = buildConstellationElement(showedDef, lit(slug), unlockedStars || []);
        target.replaceChildren(widget);
        rememberMount(normalizeSlug(slug), target);
        return widget;
    }

    // Chỉ dùng khi không có dữ liệu tĩnh cho slug này (hình học ưu tiên lấy từ constellations.js)
    function backendDefFromResponse(slug, data) {
        if (!data || !Array.isArray(data.stars) || !data.stars.length) return null;
        return normalizeDef(normalizeSlug(data.slug || slug), data);
    }

    function refreshFromServer(slug, target) {
        return request("/api/constellations/" + encodeURIComponent(slug))
            .then(function (data) {
                var def = getConstellation(slug) || backendDefFromResponse(slug, data);
                if (!def) return null;
                var unlocked = (Array.isArray(data && data.rewards) ? data.rewards : [])
                    .filter(function (reward) { return reward && reward.unlocked; })
                    .map(function (reward) { return Number(reward.requiredStars); });
                if (token() && data && Array.isArray(data.lit)) {
                    replaceLit(slug, data.lit);
                }
                return renderInto(slug, target, def, unlocked);
            })
            .catch(function () { return null; });
    }

    /* ---------- mount / mountAll / sync ---------- */

    function mount(slugOrTarget, targetOrSlug) {
        var slug = "";
        var target = null;
        [slugOrTarget, targetOrSlug].forEach(function (value) {
            if (typeof value === "string") slug = normalizeSlug(value);
            else if (value && typeof value === "object") target = value;
        });

        if (!target) {
            target = global.document.getElementById("constellation")
                || global.document.getElementById("my-constellations");
        }
        if (!target) return null;
        if (!slug) {
            slug = normalizeSlug(target.dataset && target.dataset.constellation);
        }
        if (!slug) return null;

        var widget = renderInto(slug, target, null, []);
        if (!widget) {
            // Chưa có dữ liệu local: thử lấy định nghĩa từ backend, không có thì ẩn khung.
            target.replaceChildren();
            refreshFromServer(slug, target).then(function (rendered) {
                if (!rendered && "hidden" in target) target.hidden = true;
            });
            return target;
        }
        if ("hidden" in target) target.hidden = false;
        refreshFromServer(slug, target);
        return widget;
    }

    function mountAll(container) {
        var root = container && typeof container === "object"
            ? container
            : global.document.getElementById("my-constellations");
        if (!root || typeof root.querySelectorAll !== "function") return [];

        var spots = root.querySelectorAll("[data-constellation]");
        if (spots && spots.length) {
            var mounted = [];
            spots.forEach(function (spot) {
                var widget = mount(normalizeSlug(spot.dataset.constellation), spot);
                if (widget) mounted.push(widget);
            });
            return mounted;
        }

        if (!container && !global.document.getElementById("my-constellations")) return [];

        var created = [];
        Object.keys(dataMap()).forEach(function (slug) {
            var box = global.document.createElement("div");
            root.appendChild(box);
            var widget = mount(slug, box);
            created.push(widget || box);
        });
        return created;
    }

    function syncFromServer() {
        if (!token()) return Promise.resolve(null);
        return request("/api/constellations/me").then(function (data) {
            var map = data && data.constellations && typeof data.constellations === "object"
                ? data.constellations
                : {};
            Object.keys(map).forEach(function (slug) {
                var entry = map[slug] || {};
                replaceLit(slug, Array.isArray(entry.lit) ? entry.lit : []);
            });
            mountedWidgets.slice().forEach(function (entry) {
                renderInto(entry.slug, entry.el, null, []);
            });
            return map;
        });
    }

    /* ---------- Thắp sao khi đặt hàng ---------- */

    function rewardCrossings(def, beforeCount, afterCount) {
        var rewards = def && Array.isArray(def.rewards) ? def.rewards : [];
        return rewards
            .filter(function (reward) {
                var required = Number(reward.requiredStars);
                return beforeCount < required && afterCount >= required;
            })
            .map(function (reward) { return Number(reward.requiredStars); });
    }

    function awardLocal(orderId, artistSlugs) {
        var id = Number(orderId);
        if (!Number.isInteger(id) || id <= 0) return [];
        var sources = readJSON(config.sourcesKey);
        var awards = [];

        normalizeSlugs(artistSlugs).forEach(function (slug) {
            var def = getConstellation(slug);
            if (!def) return;
            var stars = sortedStars(def);
            var sourceKey = "order-" + id + ":" + slug;
            var before = lit(slug);
            if (sources[sourceKey]) {
                awards.push({
                    slug: slug, newlyLit: [], lit: before,
                    totalStars: stars.length, rewardsUnlocked: []
                });
                return;
            }
            sources[sourceKey] = true;
            var beforeSet = {};
            before.forEach(function (index) { beforeSet[index] = true; });
            var allIndices = stars.map(function (star) { return Number(star.index); });
            var newlyLit = allIndices.filter(function (index) { return !beforeSet[index]; });
            var after = mergeLit(slug, allIndices);
            awards.push({
                slug: slug,
                newlyLit: newlyLit,
                lit: after,
                totalStars: stars.length,
                rewardsUnlocked: rewardCrossings(def, before.length, after.length)
            });
        });

        writeJSON(config.sourcesKey, sources);
        return awards;
    }

    function awardForOrder(orderId, artistSlugs) {
        var id = Number(orderId);
        if (!Number.isInteger(id) || id <= 0) return Promise.resolve([]);

        if (!token()) {
            return Promise.resolve(awardLocal(id, artistSlugs));
        }

        return request("/api/orders/" + id + "/stars", {
            method: "POST",
            body: { artistSlugs: normalizeSlugs(artistSlugs) }
        }).then(function (data) {
            var awards = data && Array.isArray(data.awards) ? data.awards : [];
            var sources = readJSON(config.sourcesKey);
            var normalized = awards.map(function (award) {
                var slug = normalizeSlug(award && award.slug);
                var allLit = award && Array.isArray(award.lit) ? award.lit : lit(slug);
                if (slug) {
                    mergeLit(slug, allLit);
                    sources["order-" + id + ":" + slug] = true;
                }
                return {
                    slug: slug,
                    newlyLit: award && Array.isArray(award.newlyLit) ? award.newlyLit : [],
                    lit: allLit,
                    totalStars: award && Number(award.totalStars) ? Number(award.totalStars) : 0,
                    rewardsUnlocked: award && Array.isArray(award.rewardsUnlocked) ? award.rewardsUnlocked : []
                };
            }).filter(function (award) { return !!award.slug; });
            writeJSON(config.sourcesKey, sources);
            return normalized;
        }).catch(function () {
            return awardLocal(id, artistSlugs);
        });
    }

    /* ---------- Hiệu ứng thắp sao (overlay) ---------- */

    // Sao chổi bay tới ngôi sao mới (hoạt ảnh nằm trong CSS: .owc-comet)
    function addComet(widget, star) {
        var svg = widget.querySelector(".owc-svg");
        if (!svg || !star) return;
        svg.insertAdjacentHTML("beforeend",
            '<g transform="translate(' + star.x + ',' + star.y + ')">'
            + '<g class="owc-comet" style="--fx:-300px;--fy:-300px">'
            + '<path d="M0 0L-90 -90"/><circle r="7"/></g></g>');
    }

    // Vòng sóng lan ra khi sao bùng sáng (hoạt ảnh nằm trong CSS: .owc-ring)
    function addRing(widget, star) {
        var svg = widget.querySelector(".owc-svg");
        if (!svg || !star) return;
        svg.insertAdjacentHTML("beforeend",
            '<circle class="owc-ring" cx="' + star.x + '" cy="' + star.y + '" r="10"/>');
    }

    function fireStar(entry) {
        var widget = entry.widget;
        var index = Number(entry.star.index);
        var starEl = widget.querySelector('.owc-star[data-star-index="' + index + '"]');
        if (!starEl) return;
        starEl.classList.add("is-lit", "is-firing");
        entry.state.lit[index] = true;

        // Đường nối nào đã đủ 2 đầu sáng thì vẽ ra (is-firing cần pathLength="1")
        widget.querySelectorAll('.owc-line[data-from="' + index + '"], .owc-line[data-to="' + index + '"]')
            .forEach(function (line) {
                var from = Number(line.getAttribute("data-from"));
                var to = Number(line.getAttribute("data-to"));
                if (entry.state.lit[from] && entry.state.lit[to] && !line.classList.contains("is-lit")) {
                    line.setAttribute("pathLength", "1");
                    line.classList.add("is-lit", "is-firing");
                }
            });

        addRing(widget, entry.star);
        setProgress(widget, Object.keys(entry.state.lit).length, entry.total);
    }

    function play(awards) {
        var list = (Array.isArray(awards) ? awards : []).filter(function (award) {
            return award && award.slug && getConstellation(award.slug);
        });
        if (!list.length) return Promise.resolve();

        return new Promise(function (resolve) {
            var overlay = global.document.createElement("div");
            overlay.className = "owc-overlay";
            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");
            overlay.setAttribute("aria-label", "Thắp sáng chòm sao");

            var card = global.document.createElement("div");
            card.className = "owc-overlay-card";

            var title = global.document.createElement("h2");
            title.className = "owc-overlay-title";
            title.textContent = "✨ Thắp sáng chòm sao!";
            var sub = global.document.createElement("p");
            sub.className = "owc-overlay-sub";
            sub.textContent = "Đặt hàng thành công — các vì sao của bạn đang được thắp sáng.";
            card.appendChild(title);
            card.appendChild(sub);

            var summary = global.document.createElement("ul");
            summary.className = "owc-overlay-summary";

            var firingPlan = []; // [{ widget, star, state, total }] theo thứ tự thắp
            list.forEach(function (award) {
                var def = getConstellation(award.slug);
                var stars = sortedStars(def);

                var newlySet = {};
                (award.newlyLit || []).forEach(function (index) { newlySet[Number(index)] = true; });
                var newStars = stars.filter(function (star) { return newlySet[Number(star.index)]; });

                // Dựng widget ở trạng thái TRƯỚC khi thắp, rồi thắp dần từng sao
                var state = { lit: {} };
                lit(award.slug).forEach(function (index) {
                    if (!newlySet[index]) state.lit[index] = true;
                });
                var widget = buildConstellationElement(def, Object.keys(state.lit), [], { compact: true });
                card.appendChild(widget);

                if (newStars.length) addComet(widget, newStars[0]);

                newStars.forEach(function (star) {
                    var item = global.document.createElement("li");
                    item.textContent = "✦ Đã thắp sao " + (star.name || ("Sao " + star.index))
                        + " — chòm sao " + (def.name || award.slug);
                    summary.appendChild(item);
                    firingPlan.push({ widget: widget, star: star, state: state, total: stars.length });
                });

                (award.rewardsUnlocked || []).forEach(function (required) {
                    var reward = (def.rewards || []).find(function (entry) {
                        return Number(entry.requiredStars) === Number(required);
                    });
                    var item = global.document.createElement("li");
                    item.className = "owc-sum-reward";
                    item.textContent = "🎁 Mở khóa quà: " + (reward ? reward.name : ("Cần " + required + " sao"));
                    summary.appendChild(item);
                });
            });

            if (!summary.children.length) {
                var done = global.document.createElement("li");
                done.textContent = "Chòm sao của bạn đã sáng rực từ trước đó rồi!";
                summary.appendChild(done);
            }
            card.appendChild(summary);

            var skip = global.document.createElement("button");
            skip.type = "button";
            skip.className = "owc-skip";
            skip.textContent = "Tiếp tục →";
            card.appendChild(skip);
            overlay.appendChild(card);
            global.document.body.appendChild(overlay);

            var timers = [];
            var finished = false;
            function finish() {
                if (finished) return;
                finished = true;
                timers.forEach(global.clearTimeout);
                global.document.removeEventListener("keydown", onKey);
                overlay.classList.add("is-out");
                global.setTimeout(function () {
                    overlay.remove();
                    resolve();
                }, 350);
            }
            function onKey(event) {
                if (event.key === "Escape") finish();
            }
            skip.addEventListener("click", finish);
            global.document.addEventListener("keydown", onKey);

            if (!firingPlan.length) {
                timers.push(global.setTimeout(finish, 1400));
                return;
            }

            // Sao chổi hạ cánh ~2s, sau đó các sao bùng sáng lần lượt
            var startMs = 2000;
            var stepMs = Math.max(140, Math.min(380, Math.floor(3000 / firingPlan.length)));
            firingPlan.forEach(function (entry, position) {
                timers.push(global.setTimeout(function () {
                    fireStar(entry);
                }, startMs + position * stepMs));
            });
            timers.push(global.setTimeout(finish, startMs + firingPlan.length * stepMs + 2200));
        });
    }

    function playAndGo(awards, url) {
        return play(awards)
            .catch(function () { /* vẫn điều hướng dù hiệu ứng lỗi */ })
            .then(function () {
                if (url) global.location.assign(url);
            });
    }

    /* ---------- Export ---------- */

    var api = {
        config: config,
        mount: mount,
        mountAll: mountAll,
        syncFromServer: syncFromServer,
        awardForOrder: awardForOrder,
        awardLocal: awardLocal,
        play: play,
        playAndGo: playAndGo,
        lit: lit,
        reset: reset
    };

    global.OwniverseConstellation = api;
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
})(typeof window !== "undefined" ? window : globalThis);