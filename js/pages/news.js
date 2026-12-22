/*
 * API contract:
 *   window.OWNIVERSE_API_BASE can override the API origin. Otherwise auth.js
 *   selects the configured meta value or its local/Render default.
 *   GET /api/news?category=<slug>&page=<n>&pageSize=6
 *     -> { items: [Article], page, pageSize, totalItems, totalPages }
 *   GET /api/news/{id} -> Article (404 when absent)
 *   GET /api/news/{id}/related?limit=3 -> Article[] or { items: Article[] }
 *   Article: id, slug, title, excerpt, thumbnailUrl, thumbnailAlt,
 *     publishedAt (ISO 8601), categorySlug, categoryName; detail additionally
 *     includes content, coverUrl, coverAlt, authorName, readingMinutes.
 *   content is plain text blocks separated by blank lines: "## heading" makes
 *   an h2, ![alt](url) makes an image, and other blocks become paragraphs.
 */

(function () {
    'use strict';

    const PAGE_SIZE = 6;
    const PAGE_URL = 'news.html';
    const BASE_TITLE = document.title;
    const TIME_ZONE = 'Asia/Ho_Chi_Minh';
    const $ = (id) => document.getElementById(id);

    const el = {
        listView: $('news-list-view'),
        detailView: $('news-detail-view'),
        crumbLink: $('news-crumb-link'),
        crumbDetail: $('news-crumb-detail'),
        crumbDetailText: $('news-crumb-detail-text'),
        categories: $('news-categories'),
        status: $('news-status'),
        promo: document.querySelector('.news-promo'),
        grid: $('news-grid'),
        empty: $('news-empty'),
        error: $('news-error'),
        retry: $('news-retry'),
        pagination: $('news-pagination'),
        back: $('news-back'),
        detailStatus: $('news-detail-status'),
        detailNotFound: $('news-detail-notfound'),
        notFoundBack: $('news-notfound-back'),
        detailError: $('news-detail-error'),
        detailRetry: $('news-detail-retry'),
        detailContent: $('news-detail-content'),
        detailTitle: $('news-detail-title'),
        detailMeta: $('news-detail-meta'),
        shareFacebook: $('news-share-facebook'),
        shareX: $('news-share-x'),
        shareCopy: $('news-share-copy'),
        shareStatus: $('news-share-status'),
        related: $('news-related'),
        relatedGrid: $('news-related-grid'),
        detailFigure: $('news-detail-figure'),
        detailImage: $('news-detail-image'),
        detailBody: $('news-detail-body')
    };

    const validCategories = new Set(
        Array.from(el.categories.querySelectorAll('[data-category]'))
            .map((link) => link.dataset.category)
    );

    let controller = null;
    let lastListState = { category: '', page: 1 };
    let shareUrl = '';
    let copyTimer = null;
    let updateReadingProgress = () => {};

    function h(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.entries(props || {}).forEach(([key, value]) => {
            if (value === null || value === undefined || value === false) return;
            if (key === 'class') node.className = value;
            else if (key === 'text') node.textContent = value;
            else node.setAttribute(key, value === true ? '' : value);
        });
        children.flat().forEach((child) => {
            if (child !== null && child !== undefined) node.append(child);
        });
        return node;
    }

    function safeUrl(value) {
        if (!value) return null;
        try {
            const url = new URL(value, document.baseURI);
            return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
        } catch (error) {
            return null;
        }
    }

    function formatDate(value) {
        if (!value) return '';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            timeZone: TIME_ZONE
        });
    }

    function formatBreadcrumbTitle(value) {
        return value
            .toLocaleLowerCase('vi-VN')
            .replace(/(^|\s)(\S)/g, (_, separator, character) =>
                separator + character.toLocaleUpperCase('vi-VN')
            );
    }

    function normalize(raw) {
        const article = raw || {};
        const readingMinutes = Number(article.readingMinutes);
        return {
            id: article.id === undefined || article.id === null ? '' : String(article.id),
            slug: String(article.slug || ''),
            title: String(article.title || ''),
            excerpt: String(article.excerpt || ''),
            content: String(article.content || ''),
            thumbnailUrl: article.thumbnailUrl || '',
            thumbnailAlt: String(article.thumbnailAlt || ''),
            publishedAt: article.publishedAt || '',
            categorySlug: String(article.categorySlug || ''),
            categoryName: String(article.categoryName || ''),
            coverUrl: article.coverUrl || '',
            coverAlt: String(article.coverAlt || ''),
            authorName: String(article.authorName || ''),
            readingMinutes: Number.isFinite(readingMinutes) && readingMinutes > 0
                ? readingMinutes
                : 0
        };
    }

    async function getJson(path, signal) {
        const result = await apiRequest(path, { signal });
        return result;
    }

    function isPlainClick(event) {
        return event.button === 0 && !event.metaKey && !event.ctrlKey &&
            !event.shiftKey && !event.altKey && !event.defaultPrevented;
    }

    function readState() {
        const params = new URLSearchParams(window.location.search);
        const rawId = (params.get('id') || '').trim();
        const rawCategory = params.get('category') || '';
        const rawPage = params.get('page') || '';
        const parsedPage = /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
        return {
            id: /^[1-9]\d*$/.test(rawId) ? rawId : '',
            hasInvalidId: rawId !== '' && !/^[1-9]\d*$/.test(rawId),
            category: validCategories.has(rawCategory) ? rawCategory : '',
            page: Number.isSafeInteger(parsedPage) ? parsedPage : 1
        };
    }

    function buildHref(state) {
        const params = new URLSearchParams();
        if (state.id) {
            params.set('id', state.id);
        } else {
            if (state.category) params.set('category', state.category);
            if (state.page > 1) params.set('page', String(state.page));
        }
        const query = params.toString();
        return PAGE_URL + (query ? '?' + query : '');
    }

    function navigate(state, options) {
        const href = buildHref(state);
        const historyState = state.id ? { newsListState: lastListState } : {};
        if (options && options.replace) history.replaceState(historyState, '', href);
        else history.pushState(historyState, '', href);
        render();
    }

    function showView(name) {
        const isDetail = name === 'detail';
        el.listView.hidden = isDetail;
        el.detailView.hidden = !isDetail;
        el.crumbDetail.hidden = !isDetail;
        if (isDetail) {
            el.crumbLink.removeAttribute('aria-current');
        } else {
            el.crumbLink.setAttribute('aria-current', 'page');
        }
        updateReadingProgress();
    }

    function setActiveCategory(category) {
        el.categories.querySelectorAll('[data-category]').forEach((link) => {
            const active = link.dataset.category === category;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
    }

    function setStatus(node, text) {
        node.textContent = text || '';
    }

    // Ảnh local theo slug: images/news/<Tên>-1.png (vd. kairo-... -> Kairo-1.png)
    function newsImage(slug) {
        const key = String(slug || '').split('-')[0];
        if (!key) return '';
        const name = key.charAt(0).toUpperCase() + key.slice(1);
        return 'images/news/' + name + '-1.png';
    }

    function createMedia(article) {
        const media = h('div', { class: 'news-card__media' });
        const apiUrl = safeUrl(article.thumbnailUrl);
        const localUrl = newsImage(article.slug);
        const imageUrl = apiUrl || localUrl;
        if (!imageUrl) {
            media.classList.add('is-empty');
            return media;
        }

        const image = h('img', {
            src: imageUrl,
            // Ảnh local chỉ mang tính trang trí (tiêu đề đã nằm ngay cạnh).
            alt: apiUrl ? article.thumbnailAlt : '',
            loading: 'lazy',
            decoding: 'async'
        });
        image.addEventListener('error', () => {
            if (apiUrl && localUrl && image.getAttribute('src') !== localUrl) {
                image.src = localUrl;          // thử ảnh local trước khi bỏ cuộc
                return;
            }
            image.remove();
            media.classList.add('is-empty');
        });
        media.append(image);
        return media;
    }

    function createCard(article) {
        const dateText = formatDate(article.publishedAt);
        const link = h('a', {
            href: buildHref({ id: article.id }),
            'data-id': article.id,
            text: article.title
        });
        return h('li', { class: 'news-grid__item' },
            h('article', { class: 'news-card' },
                createMedia(article),
                h('div', { class: 'news-card__body' },
                    article.categoryName
                        ? h('p', { class: 'news-card__category', text: article.categoryName })
                        : null,
                    dateText
                        ? h('time', {
                            class: 'news-card__date',
                            datetime: article.publishedAt,
                            text: dateText
                        })
                        : null,
                    h('h3', { class: 'news-card__title' }, link),
                    h('p', { class: 'news-card__excerpt', text: article.excerpt }),
                    h('span', { class: 'news-card__cta', 'aria-hidden': 'true', text: 'Đọc bài viết →' })
                )
            )
        );
    }

    function createRelatedCard(article) {
        const link = h('a', {
            href: buildHref({ id: article.id }),
            'data-id': article.id,
            text: article.title
        });
        return h('li', { class: 'news-grid__item' },
            h('article', { class: 'news-card' },
                createMedia(article),
                h('div', { class: 'news-card__body' },
                    h('h3', { class: 'news-card__title' }, link),
                    h('span', { class: 'news-card__more news-card__cta', 'aria-hidden': 'true', text: 'Xem bài viết →' })
                )
            )
        );
    }

    function compareArticleIdsDescending(left, right) {
        const leftId = left.id.replace(/^0+(?=\d)/, '');
        const rightId = right.id.replace(/^0+(?=\d)/, '');
        if (leftId.length !== rightId.length) return rightId.length - leftId.length;
        return rightId.localeCompare(leftId);
    }

    function compareArticlesNewestFirst(left, right) {
        const leftDate = Date.parse(left.publishedAt) || 0;
        const rightDate = Date.parse(right.publishedAt) || 0;
        return rightDate - leftDate || compareArticleIdsDescending(left, right);
    }

    function pageSequence(current, total) {
        const pages = Array.from(new Set([1, total, current - 1, current, current + 1]))
            .filter((page) => page >= 1 && page <= total)
            .sort((a, b) => a - b);
        const sequence = [];
        let previous = 0;
        pages.forEach((page) => {
            if (page - previous > 1) sequence.push('gap');
            sequence.push(page);
            previous = page;
        });
        return sequence;
    }

    function renderPagination(current, total, category) {
        el.pagination.replaceChildren();
        if (total <= 1) {
            el.pagination.hidden = true;
            return;
        }

        const list = h('ul', { class: 'news-pagination__list' });
        const addPageLink = (label, page, attributes) => {
            list.append(h('li', null,
                h('a', Object.assign({
                    class: 'news-pagination__item',
                    href: buildHref({ category, page }),
                    'data-page': page,
                    text: label
                }, attributes || {}))
            ));
        };
        const addDisabled = (label) => list.append(h('li', null,
            h('span', { class: 'news-pagination__item', 'aria-disabled': 'true', text: label })
        ));

        if (current > 1) addPageLink('Trước', current - 1, { rel: 'prev' });
        else addDisabled('Trước');

        pageSequence(current, total).forEach((page) => {
            if (page === 'gap') {
                list.append(h('li', null,
                    h('span', {
                        class: 'news-pagination__item news-pagination__gap',
                        text: '…'
                    })
                ));
            } else if (page === current) {
                list.append(h('li', null,
                    h('span', {
                        class: 'news-pagination__item',
                        'aria-current': 'page',
                        text: String(page)
                    })
                ));
            } else {
                addPageLink(String(page), page, { 'aria-label': 'Trang ' + page });
            }
        });

        if (current < total) addPageLink('Sau', current + 1, { rel: 'next' });
        else addDisabled('Sau');

        el.pagination.append(list);
        el.pagination.hidden = false;
    }

    function resetListUi() {
        el.grid.replaceChildren();
        el.empty.hidden = true;
        el.error.hidden = true;
        el.pagination.hidden = true;
        el.pagination.replaceChildren();
    }

    async function showList(state, signal) {
        showView('list');
        setActiveCategory(state.category);
        document.title = BASE_TITLE;
        lastListState = { category: state.category, page: state.page };
        resetListUi();
        el.promo.hidden = true;
        el.grid.setAttribute('aria-busy', 'true');
        setStatus(el.status, 'Đang tải bài viết…');

        const params = new URLSearchParams({
            page: String(state.page),
            pageSize: String(PAGE_SIZE)
        });
        if (state.category) params.set('category', state.category);

        try {
            const data = await getJson('/api/news?' + params.toString(), signal);
            if (!data || !Array.isArray(data.items)) throw new Error('Phản hồi danh sách tin tức không hợp lệ.');

            const items = data.items.map(normalize)
                .filter((article) => article.id && article.title)
                .sort(compareArticlesNewestFirst);
            const totalItems = Math.max(0, Number(data.totalItems) || 0);
            const reportedPages = Number(data.totalPages);
            const totalPages = Number.isSafeInteger(reportedPages) && reportedPages >= 0
                ? Math.max(1, reportedPages)
                : Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

            if (state.page > totalPages) {
                navigate({ category: state.category, page: totalPages }, { replace: true });
                return;
            }

            el.grid.removeAttribute('aria-busy');
            if (items.length === 0) {
                setStatus(el.status, '');
                el.empty.hidden = false;
                el.promo.hidden = false;
                return;
            }

            items.forEach((article) => el.grid.append(createCard(article)));
            renderPagination(state.page, totalPages, state.category);
            setStatus(el.status, '');
            el.promo.hidden = false;
        } catch (error) {
            if (error.name === 'AbortError') return;
            el.grid.removeAttribute('aria-busy');
            setStatus(el.status, '');
            el.error.hidden = false;
            console.error('Không thể tải danh sách tin tức:', error);
        }
    }

    function resetDetailUi() {
        el.detailNotFound.hidden = true;
        el.detailError.hidden = true;
        el.detailContent.hidden = true;
        el.detailBody.replaceChildren();
        el.detailFigure.hidden = true;
        el.detailImage.removeAttribute('src');
        el.detailImage.onerror = null;
        el.related.hidden = true;
        el.relatedGrid.replaceChildren();
        setStatus(el.shareStatus, '');
        shareUrl = '';
    }

    function renderContent(text) {
        String(text || '')
            .replace(/\r\n/g, '\n')
            .split(/\n{2,}/)
            .map((block) => block.trim())
            .filter(Boolean)
            .forEach((block) => {
                const heading = block.match(/^##\s+([^\n]+)$/);
                if (heading) {
                    el.detailBody.append(h('h2', { text: heading[1].trim() }));
                    return;
                }

                const image = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
                if (image) {
                    const source = safeUrl(image[2]);
                    if (!source) return;
                    const imageNode = h('img', {
                        src: source,
                        alt: image[1],
                        loading: 'lazy',
                        decoding: 'async'
                    });
                    const figure = h('figure', { class: 'news-detail__inline-figure' }, imageNode);
                    imageNode.addEventListener('error', () => figure.remove(), { once: true });
                    el.detailBody.append(figure);
                    return;
                }

                el.detailBody.append(h('p', { text: block }));
            });
    }

    function renderMeta(article) {
        const values = [];
        if (article.categoryName) {
            values.push(h('span', { class: 'news-detail__category', text: article.categoryName }));
        }
        const dateText = formatDate(article.publishedAt);
        if (dateText) {
            values.push(h('span', null,
                document.createTextNode('Ngày đăng: '),
                h('time', { datetime: article.publishedAt, text: dateText })
            ));
        }
        if (article.authorName) {
            values.push(h('span', { text: 'Tác giả: ' + article.authorName }));
        }
        if (article.readingMinutes) {
            values.push(h('span', { text: article.readingMinutes + ' phút đọc' }));
        }

        el.detailMeta.replaceChildren();
        values.forEach((value, index) => {
            if (index > 0) {
                el.detailMeta.append(h('span', {
                    class: 'news-detail__meta-separator',
                    'aria-hidden': 'true',
                    text: '•'
                }));
            }
            el.detailMeta.append(value);
        });
    }

    function setupShare(article) {
        shareUrl = new URL(buildHref({ id: article.id }), document.baseURI).href;
        const encodedUrl = encodeURIComponent(shareUrl);
        el.shareFacebook.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl;
        el.shareX.href = 'https://x.com/intent/post?url=' + encodedUrl +
            '&text=' + encodeURIComponent(article.title);
    }

    async function copyShareLink() {
        const text = shareUrl || window.location.href;
        let copied = false;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                copied = true;
            }
        } catch (error) {
            copied = false;
        }

        if (!copied) {
            const field = h('textarea', {
                readonly: '',
                'aria-hidden': 'true',
                tabindex: '-1'
            });
            field.style.position = 'fixed';
            field.style.opacity = '0';
            field.value = text;
            document.body.append(field);
            field.select();
            try {
                copied = document.execCommand('copy');
            } catch (error) {
                copied = false;
            }
            field.remove();
        }

        setStatus(el.shareStatus, copied
            ? 'Đã sao chép liên kết.'
            : 'Không thể sao chép. Hãy sao chép địa chỉ trên thanh trình duyệt.');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => setStatus(el.shareStatus, ''), 3000);
    }

    function renderDetail(article) {
        el.crumbDetailText.textContent = formatBreadcrumbTitle(article.title);
        el.crumbDetail.hidden = false;
        el.detailTitle.textContent = article.title;
        renderMeta(article);

        const localCoverUrl = newsImage(article.slug);
        const coverUrl = safeUrl(article.coverUrl) || safeUrl(article.thumbnailUrl) || localCoverUrl;
        if (coverUrl) {
            el.detailImage.alt = article.coverAlt || article.thumbnailAlt;
            el.detailImage.onerror = () => {
                if (localCoverUrl && el.detailImage.getAttribute('src') !== localCoverUrl) {
                    el.detailImage.src = localCoverUrl;   // ảnh API lỗi: thử ảnh local trước khi ẩn khung
                    return;
                }
                el.detailFigure.hidden = true;
            };
            el.detailImage.src = coverUrl;
            el.detailFigure.hidden = false;
        }

        setupShare(article);
        renderContent(article.content);
        document.title = article.title + ' | Owniverse';
        el.detailContent.hidden = false;
        updateReadingProgress();
    }

    async function loadRelated(id, signal) {
        try {
            const data = await getJson(
                '/api/news/' + encodeURIComponent(id) + '/related?limit=3',
                signal
            );
            const related = Array.isArray(data) ? data : (data && data.items) || [];
            const articles = related.map(normalize)
                .filter((article) => article.id && article.title)
                .slice(0, 3);
            if (signal.aborted || articles.length === 0) return;
            articles.forEach((article) => el.relatedGrid.append(createRelatedCard(article)));
            el.related.hidden = false;
            updateReadingProgress();
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Không thể tải tin tức liên quan:', error);
            }
        }
    }

    async function showDetail(id, signal) {
        showView('detail');
        el.crumbDetail.hidden = true;
        resetDetailUi();
        el.back.href = buildHref(lastListState);
        el.notFoundBack.href = buildHref(lastListState);
        document.title = BASE_TITLE;
        setStatus(el.detailStatus, 'Đang tải bài viết…');

        try {
            const data = await getJson('/api/news/' + encodeURIComponent(id), signal);
            const article = normalize(data);
            if (!article.title) {
                const error = new Error('Không tìm thấy bài viết.');
                error.status = 404;
                throw error;
            }

            setStatus(el.detailStatus, '');
            renderDetail(article);
            loadRelated(article.id || id, signal);
        } catch (error) {
            if (error.name === 'AbortError') return;
            setStatus(el.detailStatus, '');
            if (error.status === 404) {
                el.detailNotFound.hidden = false;
            } else {
                el.detailError.hidden = false;
                console.error('Không thể tải bài viết:', error);
            }
        }
    }

    async function render() {
        if (controller) controller.abort();
        controller = new AbortController();
        const signal = controller.signal;
        const state = readState();

        if (state.hasInvalidId) {
            navigate({ category: state.category, page: state.page }, { replace: true });
            return;
        }

        if (state.id) {
            const savedListState = history.state && history.state.newsListState;
            if (savedListState &&
                validCategories.has(savedListState.category) &&
                Number.isSafeInteger(savedListState.page) &&
                savedListState.page > 0) {
                lastListState = savedListState;
            }
            await showDetail(state.id, signal);
        } else {
            const params = new URLSearchParams(window.location.search);
            const canonicalUrl = buildHref(state);
            if (params.get('category') !== state.category ||
                (state.page === 1 && params.has('page')) ||
                (state.page > 1 && params.get('page') !== String(state.page))) {
                history.replaceState(history.state, '', canonicalUrl);
            }
            await showList(state, signal);
        }
    }

    function scrollToCategories() {
        const top = el.categories.getBoundingClientRect().top + window.scrollY - 16;
        window.scrollTo(0, Math.max(0, top));
    }

    function bindEvents() {
        el.categories.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-category]');
            if (!link || !isPlainClick(event)) return;
            event.preventDefault();
            navigate({ category: link.dataset.category, page: 1 });
        });

        el.grid.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-id]');
            if (!link || !isPlainClick(event)) return;
            event.preventDefault();
            navigate({ id: link.dataset.id });
            window.scrollTo(0, 0);
        });

        el.pagination.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-page]');
            if (!link || !isPlainClick(event)) return;
            event.preventDefault();
            navigate({
                category: readState().category,
                page: Number(link.dataset.page)
            });
            scrollToCategories();
        });

        el.back.addEventListener('click', (event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            navigate(lastListState);
        });

        el.notFoundBack.addEventListener('click', (event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            navigate(lastListState);
        });

        el.crumbLink.addEventListener('click', (event) => {
            if (!readState().id || !isPlainClick(event)) return;
            event.preventDefault();
            navigate(lastListState);
        });

        el.shareCopy.addEventListener('click', copyShareLink);
        el.retry.addEventListener('click', render);
        el.detailRetry.addEventListener('click', render);

        el.relatedGrid.addEventListener('click', (event) => {
            const link = event.target.closest('a[data-id]');
            if (!link || !isPlainClick(event)) return;
            event.preventDefault();
            navigate({ id: link.dataset.id });
            window.scrollTo(0, 0);
        });

        window.addEventListener('popstate', render);
    }

    // Thanh tiến độ đọc: chỉ hiển thị khi đang xem chi tiết bài viết.
    function setupReadingProgress() {
        const bar = h('div', { class: 'news-progress', 'aria-hidden': 'true' });
        document.body.append(bar);
        updateReadingProgress = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const inDetail = !el.detailView.hidden && !el.detailContent.hidden;
            const ratio = inDetail && max > 0
                ? Math.min(1, Math.max(0, window.scrollY / max))
                : 0;
            bar.style.transform = 'scaleX(' + ratio + ')';
        };
        window.addEventListener('scroll', updateReadingProgress, { passive: true });
        window.addEventListener('resize', updateReadingProgress);
    }

    async function includePartial(hostId, file) {
        const host = $(hostId);
        if (!host) return;
        try {
            const response = await fetch(file);
            if (!response.ok) throw new Error('HTTP ' + response.status + ' while loading ' + file);
            host.innerHTML = await response.text();
        } catch (error) {
            console.error('Không thể tải giao diện dùng chung ' + file + ':', error);
        }
    }

    async function init() {
        await includePartial('header-placeholder', 'chuanHeader.html');
        if (typeof ensureCartBadge === 'function') ensureCartBadge();
        includePartial('footer-placeholder', 'chuanFooter.html');
        bindEvents();
        setupReadingProgress();
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();