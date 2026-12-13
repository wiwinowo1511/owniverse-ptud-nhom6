/* OWNIVERSE | Shared quick account menu. Load after auth.js. */
(function () {
    'use strict';
    if (window.__owniverseQuickAccountMenu) return;
    window.__owniverseQuickAccountMenu = true;
    const root = new URL('../../', document.currentScript.src);
    const icons = {
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
        bag: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
        heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
        pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        users: '<circle cx="9" cy="8" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6M22 21v-2a7 7 0 0 0-4-6"/>',
        shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m9 12 2 2 4-4"/>',
        logout: '<path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>'
    };
    function init() {
        if (typeof isLoggedIn !== 'function' || typeof getCurrentUser !== 'function') return;
        const avatars = [...document.querySelectorAll('.site-header__account, .admin-avatar')];
        if (!avatars.length) return;
        const style = document.createElement('link');
        style.rel = 'stylesheet'; style.href = new URL('css/common/account-menu.css', root).href;
        document.head.append(style);
        const popup = document.createElement('div');
        popup.className = 'ow-quick-menu'; popup.id = 'ow-quick-account-menu'; popup.hidden = true;
        popup.innerHTML = '<div class="ow-quick-menu__card"><div class="ow-quick-menu__head"><span class="ow-quick-menu__initial"></span><div><strong class="ow-quick-menu__name"></strong><span class="ow-quick-menu__email"></span></div><span class="ow-quick-menu__role"></span></div><nav class="ow-quick-menu__links" aria-label="Thao tác tài khoản"></nav></div>';
        document.body.append(popup);
        const links = popup.querySelector('nav');
        let active = null, timer, busy = false;
        function item(label, icon, href) {
            const el = document.createElement(href ? 'a' : 'button');
            el.className = 'ow-quick-menu__item';
            if (href) el.href = new URL(href, root).href; else el.type = 'button';
            el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[icon] + '</svg><span></span>';
            el.querySelector('span').textContent = label;
            if (href) {
                const arrow = document.createElement('span'); arrow.className = 'ow-quick-menu__arrow'; arrow.textContent = '›'; arrow.setAttribute('aria-hidden', 'true'); el.append(arrow);
                el.addEventListener('click', function (e) {
                    const target = new URL(el.href);
                    if (target.pathname === location.pathname && target.hash && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault(); location.hash = target.hash; location.reload();
                    }
                });
            }
            links.append(el); return el;
        }
        function render() {
            const demo = typeof window.isArtistDemoSession === 'function' && window.isArtistDemoSession();
            const user = isLoggedIn() ? getCurrentUser() : null;
            const role = demo ? 'artist' : String(user?.role || '').toLowerCase();
            const name = user?.fullName || (demo ? 'Nghệ sĩ demo' : 'Chào bạn!');
            popup.querySelector('.ow-quick-menu__name').textContent = name;
            popup.querySelector('.ow-quick-menu__email').textContent = user?.email || '';
            popup.querySelector('.ow-quick-menu__initial').textContent = name.trim().split(/\s+/).filter(Boolean).slice(-2).map(s => s[0]).join('').toUpperCase() || 'OW';
            popup.querySelector('.ow-quick-menu__role').textContent = role === 'admin' ? 'OWNIVERSE ADMIN' : role === 'artist' ? 'OWNIVERSE ARTIST' : user ? 'OWNIVERSE MEMBER' : 'WELCOME TO OWNIVERSE';
            links.replaceChildren();
            if (!user && !demo) {
                item('Đăng nhập', 'user', 'login.html'); item('Đăng ký', 'user', 'register.html'); return;
            }
            if (role === 'admin') {
                [
                    ['Tổng quan quản trị', 'shield', 'dashboard'],
                    ['Sản phẩm', 'bag', 'products'],
                    ['Danh mục', 'pin', 'categories'],
                    ['Nghệ sĩ', 'users', 'artists'],
                    ['Người dùng', 'users', 'users'],
                    ['Đơn hàng', 'bag', 'orders'],
                    ['Khuyến mãi', 'heart', 'promotions'],
                    ['Tin tức', 'pin', 'news']
                ].forEach(([label, icon, view]) => item(label, icon, 'admin.html#' + view));
            }
            else if (role === 'artist') item('Tài khoản nghệ sĩ', 'user', 'artist-panel/dashboard.html');
            else if (role === 'customer') {
                [['Tài khoản của tôi', 'user', 'overview'], ['Đơn hàng của tôi', 'bag', 'orders'], ['Sản phẩm yêu thích', 'heart', 'wishlist'], ['Sổ địa chỉ', 'pin', 'addresses'], ['Cộng đồng của tôi', 'users', 'communities'], ['Bảo mật tài khoản', 'shield', 'security']].forEach(([label, icon, tab]) => item(label, icon, 'account.html#' + tab));
            }
            // Preserve the existing demo-session logout flow rather than guessing its storage keys.
            if (demo) return;
            const exit = item('Đăng xuất', 'logout'); exit.classList.add('ow-quick-menu__logout');
            if (role === 'admin') {
                exit.dataset.logout = '';
                return;
            }
            exit.addEventListener('click', async function () {
                if (busy) return;
                const confirmed = await new Promise((resolve) => {
                    const overlay = document.createElement('div');
                    overlay.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);z-index:9999;';
                    const box = document.createElement('div');
                    box.style.cssText = 'background:#fff;border-radius:12px;padding:24px 28px;max-width:360px;width:90%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.2);';
                    box.innerHTML = '<p style="margin:0 0 18px;font-size:16px;color:#000;">Bạn có chắc muốn đăng xuất khỏi Owniverse?</p>';
                    const yes = document.createElement('button'); yes.textContent='Đăng xuất'; yes.style.cssText='margin-right:8px;padding:8px 16px;border:none;border-radius:8px;background:#e53935;color:#fff;cursor:pointer;';
                    const no = document.createElement('button'); no.textContent='Hủy'; no.style.cssText='padding:8px 16px;border:1px solid #ccc;border-radius:8px;background:#fff;color:#000;cursor:pointer;';
                    box.append(yes,no); overlay.append(box); document.body.append(overlay);
                    yes.onclick=()=>{overlay.remove();resolve(true);};
                    no.onclick=()=>{overlay.remove();resolve(false);};
                });
                if (!confirmed) return;
                busy = true; exit.disabled = true;
                try {
                    if (typeof logoutAndWait === 'function') await logoutAndWait();
                    else if (typeof logout === 'function') logout();
                    location.href = new URL('login.html', root).href;
                } catch (err) { busy = false; exit.disabled = false; window.alert(err.message || 'Không thể đăng xuất.'); }
            });
        }
        function isAdminSession() {
            const user = isLoggedIn() ? getCurrentUser() : null;
            return String(user?.role || '').toLowerCase() === 'admin';
        }
        function position() {
            if (!active || popup.hidden) return;
            const r = active.getBoundingClientRect();
            if (r.bottom < 0 || r.top > innerHeight) { close(); return; }
            popup.style.top = Math.max(8, r.bottom) + 'px';
            popup.style.left = Math.max(12, Math.min(innerWidth - popup.offsetWidth - 12, r.right - popup.offsetWidth)) + 'px';
            popup.style.setProperty('--ow-menu-height', Math.max(80, innerHeight - Math.max(8, r.bottom) - 22) + 'px');
        }
        function open(avatar) {
            clearTimeout(timer);
            if (active === avatar && !popup.hidden) return;
            if (active) active.setAttribute('aria-expanded', 'false');
            active = avatar; render(); popup.hidden = false;
            avatar.setAttribute('aria-expanded', 'true'); position();
        }
        function close() {
            clearTimeout(timer); if (busy) return;
            popup.hidden = true; if (active) active.setAttribute('aria-expanded', 'false'); active = null;
        }
        function scheduleClose() { clearTimeout(timer); timer = setTimeout(() => { if (!popup.matches(':hover') && !active?.matches(':hover') && !popup.contains(document.activeElement)) close(); }, 220); }
        avatars.forEach(avatar => {
            avatar.setAttribute('aria-controls', popup.id); avatar.setAttribute('aria-expanded', 'false');
            avatar.addEventListener('pointerenter', e => {
                if (e.pointerType === 'mouse') open(avatar);
            });
            avatar.addEventListener('pointerleave', scheduleClose);
            // Capture before auth.js's normal click redirect; existing link stays intact as fallback.
            avatar.addEventListener('click', e => {
                e.preventDefault(); e.stopImmediatePropagation();
                if (isAdminSession()) {
                    if (matchMedia('(hover: hover) and (pointer: fine)').matches) open(avatar);
                    else if (active === avatar && !popup.hidden) close();
                    else open(avatar);
                    if (e.detail === 0 && !popup.hidden) links.querySelector('a,button')?.focus();
                    return;
                }
                if (active === avatar && !popup.hidden && (e.detail === 0 || !matchMedia('(hover: hover) and (pointer: fine)').matches)) close();
                else { open(avatar); if (e.detail === 0) links.querySelector('a,button')?.focus(); }
            }, true);
            avatar.addEventListener('keydown', e => {
                if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey && active === avatar && !popup.hidden)) { e.preventDefault(); open(avatar); links.querySelector('a,button')?.focus(); }
            });
        });
        popup.addEventListener('pointerenter', () => clearTimeout(timer));
        popup.addEventListener('pointerleave', scheduleClose);
        popup.addEventListener('focusout', () => setTimeout(() => { if (!popup.contains(document.activeElement) && !avatars.includes(document.activeElement)) close(); }, 0));
        document.addEventListener('pointerdown', e => { if (!popup.contains(e.target) && !avatars.some(a => a.contains(e.target))) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !popup.hidden) { const previous = active; close(); previous?.focus(); } });
        window.addEventListener('resize', position); window.addEventListener('scroll', position, { passive: true });
        window.addEventListener('storage', () => { if (!popup.hidden && !busy) render(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
