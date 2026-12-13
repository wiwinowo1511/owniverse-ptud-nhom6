/* OWNIVERSE admin overview, product and category pages. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const API = {
    products: '/api/admin/products',
    categories: '/api/admin/categories',
    artists: '/api/admin/artists',
    orders: '/api/admin/orders',
    users: '/api/admin/users',
    promotions: '/api/admin/promotions'
  };
  const ownKeys = new Set(['dashboard', 'products', 'categories']);
  const otherKeys = ['artists', 'users', 'orders', 'promotions', 'news'];
  const allViews = [...ownKeys, ...otherKeys];
  const state = {
    products: [], categories: [], artists: [], orders: [], users: [], promotions: [],
    errors: {}, pPage: 1, cPage: 1, productMode: 'create', productId: null,
    deleteProductId: null, categoryMode: 'create', categoryId: null,
    deleteCategoryId: null, categorySlugEdited: false
  };
  const numberFormat = new Intl.NumberFormat('vi-VN');
  const statusProducts = { active: 'Đang bán', sold_out: 'Hết hàng', hidden: 'Đã ẩn' };
  const statusOrders = {
    pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', processing: 'Đang xử lý',
    shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy'
  };
  const removeDiacritic = value => String(value ?? '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const slugify = value => removeDiacritic(value).trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-$/g, '');
  const money = value => Number.isFinite(Number(value)) ? numberFormat.format(value) + 'đ' : '—';
  const productCode = id => 'SP-' + String(id).padStart(3, '0');
  const categoryCode = id => 'DM-' + String(id).padStart(2, '0');
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = String(text);
    if (className) node.className = className;
    return node;
  };

  function notify(message) {
    let toast = $('ow-onepage-toast');
    if (!toast) {
      toast = el('div');
      toast.id = 'ow-onepage-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('ow-toast-visible');
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove('ow-toast-visible'), 4000);
  }

  async function fetchList(path) {
    const rows = await apiRequest(path, { auth: true });
    if (!Array.isArray(rows)) throw new Error('Dữ liệu máy chủ trả về không đúng định dạng.');
    return rows;
  }

  async function loadData() {
    const resources = Object.entries(API);
    const results = await Promise.allSettled(resources.map(([, path]) => fetchList(path)));
    state.errors = {};
    results.forEach((result, index) => {
      const key = resources[index][0];
      if (result.status === 'fulfilled') state[key] = result.value;
      else {
        state[key] = [];
        state.errors[key] = result.reason?.message || 'Không tải được dữ liệu.';
      }
    });
    populateArtistOptions();
    renderProducts();
    renderCategories();
    updateDashboard();
    const failed = Object.entries(state.errors);
    if (failed.length) notify('Không tải được ' + failed.map(([key]) => resourceName(key)).join(', ') +
      ': ' + failed[0][1]);
    return failed.length === 0;
  }

  function resourceName(key) {
    return {
      products: 'sản phẩm', categories: 'danh mục', artists: 'nghệ sĩ',
      orders: 'đơn hàng', users: 'người dùng', promotions: 'khuyến mãi'
    }[key] || key;
  }

  function errorRow(columns, message) {
    const tr = el('tr');
    const cell = el('td', message, 'empty');
    cell.colSpan = columns;
    tr.appendChild(cell);
    return tr;
  }

  function pageButtons(target, total, page, size) {
    const count = Math.max(1, Math.ceil(total / size));
    const current = Math.min(page, count);
    target.replaceChildren();
    const add = (number, label) => {
      const button = el('button', label);
      button.type = 'button';
      button.dataset.page = String(number);
      button.disabled = number < 1 || number > count;
      if (number === current) button.setAttribute('aria-current', 'page');
      target.appendChild(button);
    };
    add(current - 1, '‹');
    for (let index = 1; index <= count; index++) add(index, String(index));
    add(current + 1, '›');
    return current;
  }

  function totalStock(product) {
    return Number(product.totalStock) || (product.variants || [])
      .reduce((total, variant) => total + (Number(variant.stock) || 0), 0);
  }

  function productStatus(product) {
    if (product.status === 'hidden') return 'hidden';
    return totalStock(product) === 0 ? 'sold_out' : 'active';
  }

  function categoryName(product) {
    return product.categoryName || state.categories.find(category => category.id === product.categoryId)?.name || '—';
  }

  function productSearchText(product) {
    return [productCode(product.id), product.name, product.artistName, categoryName(product)].join(' ');
  }

  function linkedArtists() {
    return state.artists.filter(artist => artist.userId !== null && artist.userId !== undefined);
  }

  function populateArtistOptions() {
    const artists = linkedArtists();
    const filter = $('ow-p-artist');
    const selectedFilter = filter.value;
    filter.replaceChildren(new Option('Nghệ sĩ: Tất cả', ''));
    artists.forEach(artist => filter.add(new Option(artist.name, String(artist.id))));
    filter.value = selectedFilter;

    const formSelect = $('ow-pf-artist');
    const selectedArtist = formSelect.value;
    formSelect.replaceChildren(new Option('Chọn nghệ sĩ', ''));
    artists.forEach(artist => formSelect.add(new Option(artist.name, String(artist.id))));
    formSelect.value = selectedArtist;
  }

  function populateCategoryOptions(selected) {
    const select = $('ow-pf-category');
    select.replaceChildren(new Option('Chọn danh mục', ''));
    state.categories.forEach(category => select.add(new Option(category.name, String(category.id))));
    if (selected !== undefined) select.value = String(selected);
  }

  function filteredProducts() {
    const query = removeDiacritic($('ow-p-search').value.trim());
    const artistId = $('ow-p-artist').value;
    const status = $('ow-p-status').value;
    return state.products.filter(product =>
      (!query || removeDiacritic(productSearchText(product)).includes(query)) &&
      (!artistId || String(product.artistId) === artistId) &&
      (!status || productStatus(product) === status)
    ).sort((a, b) => Number(a.id) - Number(b.id));
  }

  function renderProducts() {
    const items = filteredProducts();
    const size = 6;
    const pages = Math.max(1, Math.ceil(items.length / size));
    state.pPage = Math.min(state.pPage, pages);
    const shown = items.slice((state.pPage - 1) * size, state.pPage * size);
    const body = $('ow-p-rows');
    body.replaceChildren();

    if (state.errors.products) {
      body.appendChild(errorRow(8, 'Không thể tải sản phẩm: ' + state.errors.products));
    } else {
      shown.forEach(product => {
        const row = el('tr');
        [
          productCode(product.id), product.name, product.artistName || '—',
          categoryName(product), money(product.price), totalStock(product)
        ].forEach((value, index) => {
          const cell = el('td', value);
          if (index === 0) cell.classList.add('ow-code');
          row.appendChild(cell);
        });
        const statusCell = el('td');
        const status = productStatus(product);
        statusCell.appendChild(el('span', statusProducts[status], 'ow-status ' + status));
        row.appendChild(statusCell);
        row.appendChild(actionCell(product.id));
        body.appendChild(row);
      });
      if (!shown.length) body.appendChild(errorRow(8, 'Không có sản phẩm phù hợp.'));
    }
    $('ow-p-total').textContent = state.errors.products ? 'Dữ liệu chưa khả dụng' : 'Hiển thị ' + items.length + ' sản phẩm';
    $('ow-p-count').textContent = state.errors.products ? '' : (items.length
      ? `${(state.pPage - 1) * size + 1}–${(state.pPage - 1) * size + shown.length} / ${items.length} sản phẩm`
      : '0 sản phẩm');
    state.pPage = pageButtons($('ow-p-pages'), items.length, state.pPage, size);
    updateDashboard();
  }

  function actionCell(id) {
    const cell = el('td');
    cell.className = 'actions';
    [['view', 'Xem'], ['edit', 'Sửa'], ['delete', 'Xóa']].forEach(([action, label]) => {
      const button = el('button', label);
      button.type = 'button';
      button.dataset.action = action;
      button.dataset.id = String(id);
      if (action === 'delete') button.className = 'ow-danger-text';
      cell.appendChild(button);
    });
    return cell;
  }

  function filteredCategories() {
    const query = removeDiacritic($('ow-c-search').value.trim());
    return state.categories.filter(category =>
      !query || removeDiacritic([categoryCode(category.id), category.name, category.slug].join(' ')).includes(query)
    ).sort((a, b) => Number(a.id) - Number(b.id));
  }

  function productCount(category) {
    if (Number.isFinite(Number(category.productCount))) return Number(category.productCount);
    return state.products.filter(product => product.categoryId === category.id).length;
  }

  function renderCategories() {
    const all = filteredCategories();
    const size = 6;
    const pages = Math.max(1, Math.ceil(all.length / size));
    state.cPage = Math.min(state.cPage, pages);
    const shown = all.slice((state.cPage - 1) * size, state.cPage * size);
    const body = $('ow-c-rows');
    body.replaceChildren();

    if (state.errors.categories) {
      body.appendChild(errorRow(5, 'Không thể tải danh mục: ' + state.errors.categories));
    } else {
      shown.forEach(category => {
        const row = document.createElement('tr');
        [
          categoryCode(category.id), category.name, category.slug || '—', productCount(category)
        ].forEach((value, index) => {
          const cell = el('td', value);
          if (index === 0) cell.classList.add('ow-code');
          row.appendChild(cell);
        });
        row.appendChild(actionCell(category.id));
        body.appendChild(row);
      });
      if (!shown.length) body.appendChild(errorRow(5, 'Không có danh mục phù hợp.'));
    }
    $('ow-c-total').textContent = state.errors.categories ? 'Dữ liệu chưa khả dụng' : 'Hiển thị ' + all.length + ' danh mục';
    $('ow-c-count').textContent = state.errors.categories ? '' : (all.length
      ? `${(state.cPage - 1) * size + 1}–${(state.cPage - 1) * size + shown.length} / ${all.length} danh mục`
      : '0 danh mục');
    state.cPage = pageButtons($('ow-c-pages'), all.length, state.cPage, size);
    updateDashboard();
  }

  function dateInRange(value, days) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return false;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - days + 1);
    return date >= start && date <= new Date();
  }

  function drawStatusDonut(values) {
    const svg = $('ow-db-donut');
    if (!svg) return;
    svg.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    const colors = ['#FCD34D','#A78BFA','#93C5FD','#6EE7B7','#FDA4AF'];
    const total = values.reduce((sum, value) => sum + value, 0);
    let offset = 0;
    values.forEach((value, index) => {
      const fraction = total ? value / total : 0;
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx','21'); circle.setAttribute('cy','21'); circle.setAttribute('r','15.915');
      circle.setAttribute('fill','none'); circle.setAttribute('stroke',colors[index]);
      circle.setAttribute('stroke-width','4');
      circle.setAttribute('stroke-dasharray',`${fraction * 100} ${100 - fraction * 100}`);
      circle.setAttribute('stroke-dashoffset',String(-offset * 100));
      svg.appendChild(circle);
      offset += fraction;
    });
    const totalNode = $('ow-db-donut-total');
    if (totalNode) totalNode.textContent = numberFormat.format(total);
  }

  function renderArtistBars() {
    const container = $('ow-db-artist-bars');
    if (!container) return;
    const counts = state.artists.map(artist => ({
      name: String(artist.name || 'Nghệ sĩ'),
      count: state.products.filter(product => String(product.artistId) === String(artist.id)).length
    })).filter(item => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 3);
    container.replaceChildren();
    if (state.errors.products || !counts.length) {
      container.appendChild(el('div', state.errors.products ? 'Không thể tải dữ liệu sản phẩm.' : 'Chưa có dữ liệu sản phẩm theo nghệ sĩ.', 'ow-db-chart-placeholder'));
      return;
    }
    const max = Math.max(...counts.map(item => item.count), 1);
    counts.forEach(item => {
      const row = el('div');
      const head = el('div', undefined, 'ow-artist-bar-head');
      const name = item.name.toLowerCase();
      const image = name.includes('kairo') ? 'kairo.png' : name.includes('mira') ? 'mira.png' : name.includes('rhea') ? 'rhea.png' : null;
      if (image) {
        const img = el('img');
        img.src = 'images/artists/' + image;
        img.alt = item.name;
        head.appendChild(img);
      } else {
        head.appendChild(el('i', item.name.charAt(0).toUpperCase(), 'ow-artist-avatar'));
      }
      head.appendChild(el('b', item.name));
      head.appendChild(el('span', numberFormat.format(item.count) + ' sản phẩm'));
      const track = el('div', undefined, 'ow-artist-track');
      const fill = el('i');
      fill.style.width = (item.count / max * 100).toFixed(1) + '%';
      track.appendChild(fill);
      row.append(head, track);
      container.appendChild(row);
    });
  }

  function updateDashboard() {
    const days = Number($('ow-db-range').value) || 30;
    $('ow-db-chart-period').textContent = 'Trong ' + days + ' ngày gần nhất';
    const periodOrders = state.orders.filter(order => dateInRange(order.createdAt, days));
    $('ow-db-orders').textContent = state.errors.orders ? '—' : numberFormat.format(periodOrders.length);
    $('ow-db-users').textContent = state.errors.users ? '—' : numberFormat.format(state.users.length);
    $('ow-db-products').textContent = state.errors.products ? '—' : numberFormat.format(state.products.length);
    $('ow-db-order-total').textContent = state.errors.orders ? '—' : periodOrders.length + ' đơn';
    const counts = status => periodOrders.filter(order => String(order.status).toLowerCase() === status).length;
    $('ow-dbs-pending').textContent = state.errors.orders ? '—' : counts('pending');
    $('ow-dbs-processing').textContent = state.errors.orders ? '—' : counts('processing') + counts('confirmed');
    $('ow-dbs-shipping').textContent = state.errors.orders ? '—' : counts('shipping');
    $('ow-dbs-delivered').textContent = state.errors.orders ? '—' : counts('delivered');
    $('ow-dbs-cancelled').textContent = state.errors.orders ? '—' : counts('cancelled');
    const statusValues = [
      counts('pending'),
      counts('processing') + counts('confirmed'),
      counts('shipping'),
      counts('delivered'),
      counts('cancelled')
    ];
    drawStatusDonut(statusValues);
    const pendingCount = counts('pending');
    const navPending = $('ow-nav-pending');
    if (navPending) {
      navPending.hidden = pendingCount <= 0;
      navPending.textContent = String(pendingCount);
    }
    $('ow-db-low-stock').textContent = state.errors.products ? '—' :
      numberFormat.format(state.products.filter(product => productStatus(product) === 'sold_out' ||
        (product.status !== 'hidden' && totalStock(product) <= 5)).length);
    $('ow-db-pending').textContent = state.errors.orders ? '—' : numberFormat.format(counts('pending'));
    $('ow-db-vouchers').textContent = state.errors.promotions ? '—' : numberFormat.format(
      state.promotions.filter(promotion => String(promotion.status).toLowerCase() === 'running').length
    );
    $('ow-db-locked').textContent = state.errors.users ? '—' : numberFormat.format(
      state.users.filter(user => String(user.status).toLowerCase() === 'locked').length
    );

    const recent = $('ow-db-recent');
    recent.replaceChildren();
    if (state.errors.orders) recent.appendChild(errorRow(5, 'Không thể tải đơn hàng: ' + state.errors.orders));
    else {
      const latest = [...state.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
      if (!latest.length) recent.appendChild(errorRow(5, 'Chưa có đơn hàng.'));
      latest.forEach(order => {
        const row = document.createElement('tr');
        const codeCell = el('td', order.code || '—', 'ow-code');
        row.appendChild(codeCell);
        const customer = el('td');
        const customerWrap = el('div', undefined, 'ow-customer');
        const name = order.customer || '—';
        const avatar = el('i', name === '—' ? '?' : name.trim().charAt(0).toUpperCase());
        customerWrap.append(avatar, el('span', name));
        customer.appendChild(customerWrap);
        row.appendChild(customer);
        row.appendChild(el('td', new Date(order.createdAt).toLocaleDateString('vi-VN')));
        row.appendChild(el('td', money(order.total)));
        const statusCell = el('td');
        const status = String(order.status || '').toLowerCase();
        const statusClass = status === 'pending' ? 'pending' : status === 'shipping' ? 'shipping' :
          status === 'delivered' ? 'done' : status === 'cancelled' ? 'cancel' : 'pending';
        statusCell.appendChild(el('span', statusOrders[status] || order.status || '—', 'ow-status-pill ' + statusClass));
        row.appendChild(statusCell);
        recent.appendChild(row);
      });
    }
    renderArtistBars();
    // Biểu đồ và KPI doanh thu được cập nhật bởi admin-charts.js từ /api/admin/stats/dashboard.
  }

  function selectedProduct() {
    return state.products.find(product => String(product.id) === String(state.productId));
  }

  function setProductVariants(product) {
    const select = $('ow-pf-variant');
    select.replaceChildren();
    if (!product) {
      select.add(new Option('Biến thể mặc định', ''));
      select.disabled = true;
      $('ow-pf-stock').value = '';
      return;
    }
    const variants = product.variants || [];
    variants.forEach(variant => {
      const label = [variant.name || 'Biến thể', variant.sku].filter(Boolean).join(' · ');
      select.add(new Option(label, String(variant.id)));
    });
    select.disabled = variants.length < 2;
    if (variants.length) {
      select.value = String(variants[0].id);
      $('ow-pf-stock').value = variants[0].stock;
    } else $('ow-pf-stock').value = 0;
  }

  function setProductFormDisabled(disabled) {
    $('ow-p-form').querySelectorAll('input:not([readonly]),select,textarea')
      .forEach(field => { field.disabled = disabled; });
  }

  function openProduct(mode, id) {
    const product = id === null ? null : state.products.find(row => String(row.id) === String(id));
    if (id !== null && !product) return notify('Không tìm thấy sản phẩm.');
    if (state.errors.products) return notify('Chưa tải được dữ liệu sản phẩm để tiếp tục.');
    if (mode !== 'view' && state.errors.artists)
      return notify('Chưa tải được dữ liệu nghệ sĩ để nhập sản phẩm.');
    if (mode === 'create' && !linkedArtists().length)
      return notify('Hãy liên kết tài khoản cho ít nhất một nghệ sĩ trước khi tạo sản phẩm.');
    if (mode !== 'view' && state.errors.categories)
      return notify('Chưa tải được dữ liệu danh mục để nhập sản phẩm.');
    if (mode !== 'view' && !state.categories.length)
      return notify('Cần tải được danh mục trước khi nhập sản phẩm.');
    if (mode !== 'view' && product && !linkedArtists().some(artist => artist.id === product.artistId))
      return notify('Không thể sửa sản phẩm vì nghệ sĩ chưa liên kết tài khoản.');

    state.productMode = mode;
    state.productId = product?.id ?? null;
    $('ow-p-list').hidden = true;
    $('ow-p-editor').hidden = false;
    $('ow-p-form-error').hidden = true;
    $('ow-p-form-title').textContent = mode === 'create' ? 'THÊM SẢN PHẨM' :
      mode === 'view' ? 'CHI TIẾT SẢN PHẨM' : 'CHỈNH SỬA SẢN PHẨM';
    populateCategoryOptions(product?.categoryId ?? '');
    populateArtistOptions();
    $('ow-pf-code').value = product ? productCode(product.id) : 'Tự động cấp';
    $('ow-pf-name').value = product?.name || '';
    $('ow-pf-artist').value = product ? String(product.artistId) : '';
    $('ow-pf-category').value = product ? String(product.categoryId) : '';
    $('ow-pf-price').value = product?.price ?? '';
    $('ow-pf-description').value = product?.description || '';
    $('ow-pf-image').value = product?.image || '';
    $('ow-pf-status').value = product?.status === 'hidden' ? 'hidden' : 'active';
    setProductVariants(product);
    $('ow-p-save').hidden = mode === 'view';
    setProductFormDisabled(mode === 'view');
    imagePreview();
    $('ow-p-editor').scrollIntoView({ block: 'start' });
  }

  function showProductList() {
    $('ow-p-editor').hidden = true;
    $('ow-p-list').hidden = false;
    $('ow-p-form-error').hidden = true;
    state.productId = null;
    renderProducts();
  }

  function safeImageUrl(value) {
    if (!value || /^(?:javascript|data|vbscript|file):/i.test(value) || /^\/\//.test(value)) return '';
    try {
      const url = new URL(value, location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function imagePreview() {
    const box = $('ow-p-image-preview');
    box.replaceChildren();
    const url = safeImageUrl($('ow-pf-image').value.trim());
    if (!url) {
      box.textContent = '+ ẢNH SẢN PHẨM';
      return;
    }
    const image = el('img');
    image.src = url;
    image.alt = 'Xem trước ảnh sản phẩm';
    image.onerror = () => {
      box.replaceChildren();
      box.textContent = 'Không tải được ảnh';
    };
    box.appendChild(image);
  }

  async function submitProduct(event) {
    event.preventDefault();
    if (state.productMode === 'view') return;
    const form = $('ow-p-form');
    const submit = $('ow-p-save');
    const error = $('ow-p-form-error');
    const artistId = Number($('ow-pf-artist').value);
    const categoryId = Number($('ow-pf-category').value);
    const price = Number($('ow-pf-price').value);
    const stock = Number($('ow-pf-stock').value);
    const name = $('ow-pf-name').value.trim();
    const problems = [];
    if (name.length < 2) problems.push('Tên sản phẩm phải có ít nhất 2 ký tự.');
    if (!linkedArtists().some(artist => artist.id === artistId))
      problems.push('Chọn nghệ sĩ đã liên kết tài khoản hợp lệ.');
    if (!state.categories.some(category => category.id === categoryId)) problems.push('Vui lòng chọn danh mục hợp lệ.');
    if ($('ow-pf-price').value === '' || !Number.isSafeInteger(price) || price <= 0 || price > 2147483647)
      problems.push('Giá bán phải là số nguyên từ 1 đến 2.147.483.647.');
    if ($('ow-pf-stock').value === '' || !Number.isSafeInteger(stock) || stock < 0 || stock > 2147483647)
      problems.push('Tồn kho phải là số nguyên từ 0 đến 2.147.483.647.');
    const current = selectedProduct();
    if (current && !(current.variants || []).some(variant =>
      String(variant.id) === $('ow-pf-variant').value))
      problems.push('Sản phẩm chưa có biến thể tồn kho hợp lệ để cập nhật.');
    if (problems.length) {
      error.hidden = false;
      error.textContent = problems[0];
      return;
    }

    const body = {
      name, artistId, categoryId, price,
      description: $('ow-pf-description').value.trim(),
      image: $('ow-pf-image').value.trim(),
      status: $('ow-pf-status').value
    };
    error.hidden = true;
    submit.disabled = true;
    let productSaved = false;
    try {
      if (state.productMode === 'create') {
        await apiRequest(API.products, {
          method: 'POST', auth: true,
          body: { ...body, variants: [{ name: 'Mặc định', stock }] }
        });
      } else {
        await apiRequest(API.products + '/' + current.id, { method: 'PUT', auth: true, body });
        productSaved = true;
        const variantId = $('ow-pf-variant').value;
        const variant = current.variants.find(item => String(item.id) === variantId);
        if (variant && Number(variant.stock) !== stock) {
          await apiRequest(`${API.products}/${current.id}/variants/${variant.id}`, {
            method: 'PUT', auth: true, body: { stock }
          });
        }
      }
      const loaded = await loadData();
      showProductList();
      notify(loaded ? 'Đã lưu sản phẩm.' : 'Đã lưu sản phẩm. Bấm ↻ để tải lại dữ liệu chưa đồng bộ.');
    } catch (requestError) {
      error.hidden = false;
      error.textContent = productSaved
        ? 'Thông tin sản phẩm đã được lưu nhưng tồn kho chưa được xác nhận: ' + requestError.message
        : requestError.message || 'Không thể lưu sản phẩm.';
      if (productSaved) await loadData();
    } finally {
      submit.disabled = false;
      if (!form.isConnected) return;
    }
  }

  function openProductDelete(id) {
    const product = state.products.find(row => String(row.id) === String(id));
    if (!product) return;
    state.deleteProductId = product.id;
    $('ow-p-delete-target').replaceChildren(
      el('strong', productCode(product.id) + ' · ' + product.name),
      el('span', 'Nghệ sĩ: ' + (product.artistName || '—') + ' · Danh mục: ' +
        categoryName(product) + ' · Giá: ' + money(product.price))
    );
    $('ow-p-delete').showModal();
  }

  async function deleteProduct() {
    const id = state.deleteProductId;
    if (id === null) return;
    const button = $('ow-p-delete-confirm');
    button.disabled = true;
    try {
      await apiRequest(API.products + '/' + id, { method: 'DELETE', auth: true });
      $('ow-p-delete').close();
      state.deleteProductId = null;
      const loaded = await loadData();
      notify(loaded ? 'Đã xóa sản phẩm.' : 'Đã xóa sản phẩm. Bấm ↻ để tải lại dữ liệu chưa đồng bộ.');
    } catch (error) {
      notify(error.message || 'Không thể xóa sản phẩm.');
    } finally {
      button.disabled = false;
    }
  }

  function openCategory(mode, id) {
    const category = id === null ? null : state.categories.find(row => String(row.id) === String(id));
    if (id !== null && !category) return;
    if (state.errors.categories) return notify('Chưa tải được dữ liệu danh mục để tiếp tục.');
    state.categoryMode = mode;
    state.categoryId = category?.id ?? null;
    state.categorySlugEdited = false;
    $('ow-c-form-error').hidden = true;
    $('ow-c-modal-title').textContent = mode === 'create' ? 'THÊM DANH MỤC' :
      mode === 'view' ? 'CHI TIẾT DANH MỤC' : 'CHỈNH SỬA DANH MỤC';
    $('ow-cf-code').value = category ? categoryCode(category.id) : 'Tự động cấp';
    $('ow-cf-name').value = category?.name || '';
    $('ow-cf-slug').value = category?.slug || '';
    $('ow-cf-name').readOnly = mode === 'view';
    $('ow-cf-slug').readOnly = mode === 'view';
    $('ow-c-save').hidden = mode === 'view';
    $('ow-c-editor').showModal();
  }

  async function submitCategory(event) {
    event.preventDefault();
    if (state.categoryMode === 'view') return;
    const name = $('ow-cf-name').value.trim();
    const slug = $('ow-cf-slug').value.trim().toLowerCase();
    let message = '';
    if (name.length < 2 || name.length > 80) message = 'Tên danh mục phải từ 2 đến 80 ký tự.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60)
      message = 'Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang.';
    else if (state.categories.some(category =>
      String(category.id) !== String(state.categoryId) &&
      (removeDiacritic(category.name) === removeDiacritic(name) || category.slug === slug)))
      message = 'Tên hoặc đường dẫn danh mục đã tồn tại.';
    if (message) {
      $('ow-c-form-error').textContent = message;
      $('ow-c-form-error').hidden = false;
      return;
    }

    const button = $('ow-c-save');
    button.disabled = true;
    $('ow-c-form-error').hidden = true;
    try {
      const body = { name, slug };
      if (state.categoryMode === 'create') {
        await apiRequest(API.categories, { method: 'POST', auth: true, body });
      } else {
        await apiRequest(API.categories + '/' + state.categoryId, { method: 'PUT', auth: true, body });
      }
      $('ow-c-editor').close();
      const loaded = await loadData();
      notify(loaded ? 'Đã lưu danh mục.' : 'Đã lưu danh mục. Bấm ↻ để tải lại dữ liệu chưa đồng bộ.');
    } catch (error) {
      $('ow-c-form-error').textContent = error.message || 'Không thể lưu danh mục.';
      $('ow-c-form-error').hidden = false;
    } finally {
      button.disabled = false;
    }
  }

  function openCategoryDelete(id) {
    const category = state.categories.find(row => String(row.id) === String(id));
    if (!category) return;
    const count = productCount(category);
    state.deleteCategoryId = category.id;
    $('ow-c-delete-target').replaceChildren(
      el('strong', categoryCode(category.id) + ' · ' + category.name),
      el('span', 'Số sản phẩm liên kết: ' + count)
    );
    $('ow-c-delete-warning').textContent = count > 0
      ? 'Danh mục còn sản phẩm. Hãy chuyển sản phẩm sang danh mục khác trước khi xóa.'
      : '';
    $('ow-c-delete-confirm').disabled = count > 0;
    $('ow-c-delete').showModal();
  }

  async function deleteCategory() {
    const id = state.deleteCategoryId;
    const category = state.categories.find(item => String(item.id) === String(id));
    if (!category || productCount(category) > 0) return;
    const button = $('ow-c-delete-confirm');
    button.disabled = true;
    try {
      await apiRequest(API.categories + '/' + id, { method: 'DELETE', auth: true });
      $('ow-c-delete').close();
      state.deleteCategoryId = null;
      const loaded = await loadData();
      notify(loaded ? 'Đã xóa danh mục.' : 'Đã xóa danh mục. Bấm ↻ để tải lại dữ liệu chưa đồng bộ.');
    } catch (error) {
      notify(error.message || 'Không thể xóa danh mục.');
    } finally {
      button.disabled = false;
    }
  }

  function hideOpenDialogs() {
    ['ow-p-delete', 'ow-c-editor', 'ow-c-delete'].forEach(id => {
      const dialog = $(id);
      if (dialog.open) dialog.close();
    });
  }

  function currentRoute() {
    const hash = location.hash.slice(1).toLowerCase().trim();
    return hash === 'overview' ? 'dashboard' : hash || 'dashboard';
  }

  function sync() {
    const requestedRoute = currentRoute();
    const route = allViews.includes(requestedRoute) ? requestedRoute : 'artists';
    const ours = ownKeys.has(route);
    allViews.forEach(view => {
      const section = $('view-' + view);
      if (section) section.hidden = route !== view;
    });
    hideOpenDialogs();
    if (!ours) return;
    const breadcrumbNames = { dashboard: 'TỔNG QUAN', products: 'SẢN PHẨM', categories: 'DANH MỤC' };
    const breadcrumb = $('ow-breadcrumb-name');
    if (breadcrumb) breadcrumb.textContent = breadcrumbNames[route];
    document.querySelectorAll('.sidebar a[data-view]').forEach(link => {
      const active = link.dataset.view === route;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      if (ownKeys.has(link.dataset.view)) link.removeAttribute('data-soon');
    });
    const search = $('quick-search');
    if (search) search.value = route === 'products' ? $('ow-p-search').value :
      route === 'categories' ? $('ow-c-search').value : '';
    if (route === 'dashboard') updateDashboard();
    if (route === 'products') renderProducts();
    if (route === 'categories') renderCategories();
  }

  function bind() {
    const rangeSegment = $('ow-db-range-segment');
    if (rangeSegment) {
      rangeSegment.addEventListener('click', event => {
        const button = event.target.closest('[data-range]');
        if (!button) return;
        const range = button.dataset.range;
        $('ow-db-range').value = range;
        rangeSegment.querySelectorAll('[data-range]').forEach(item => item.classList.toggle('is-active', item === button));
        updateDashboard();
      });
    }
    const quickSearch = $('quick-search');
    if (quickSearch) {
      document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'k') {
          event.preventDefault();
          quickSearch.focus();
          quickSearch.select();
        }
      });
    }
    $('ow-refresh-data').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await loadData();
        sync();
      } finally {
        button.disabled = false;
      }
    });
    $('ow-db-range').addEventListener('change', updateDashboard);
    $('ow-p-search').addEventListener('input', () => { state.pPage = 1; renderProducts(); });
    $('ow-p-artist').addEventListener('change', () => { state.pPage = 1; renderProducts(); });
    $('ow-p-status').addEventListener('change', () => { state.pPage = 1; renderProducts(); });
    $('ow-p-pages').addEventListener('click', event => {
      const button = event.target.closest('button[data-page]');
      if (!button || button.disabled) return;
      state.pPage = Number(button.dataset.page);
      renderProducts();
    });
    $('ow-p-rows').addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      if (button.dataset.action === 'delete') openProductDelete(button.dataset.id);
      else openProduct(button.dataset.action, button.dataset.id);
    });
    $('ow-p-add').addEventListener('click', () => openProduct('create', null));
    $('ow-p-back').addEventListener('click', showProductList);
    $('ow-p-cancel').addEventListener('click', showProductList);
    $('ow-p-form').addEventListener('submit', submitProduct);
    $('ow-pf-image').addEventListener('input', imagePreview);
    $('ow-pf-variant').addEventListener('change', () => {
      const product = selectedProduct();
      const variant = product?.variants?.find(item => String(item.id) === $('ow-pf-variant').value);
      if (variant) $('ow-pf-stock').value = variant.stock;
    });
    $('ow-p-delete-confirm').addEventListener('click', deleteProduct);

    $('ow-c-search').addEventListener('input', () => { state.cPage = 1; renderCategories(); });
    $('ow-c-pages').addEventListener('click', event => {
      const button = event.target.closest('button[data-page]');
      if (!button || button.disabled) return;
      state.cPage = Number(button.dataset.page);
      renderCategories();
    });
    $('ow-c-rows').addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      if (button.dataset.action === 'delete') openCategoryDelete(button.dataset.id);
      else openCategory(button.dataset.action, button.dataset.id);
    });
    $('ow-c-add').addEventListener('click', () => openCategory('create', null));
    $('ow-cf-name').addEventListener('input', () => {
      if (state.categoryMode === 'create' && !state.categorySlugEdited)
        $('ow-cf-slug').value = slugify($('ow-cf-name').value);
    });
    $('ow-cf-slug').addEventListener('input', () => { state.categorySlugEdited = true; });
    $('ow-c-form').addEventListener('submit', submitCategory);
    $('ow-c-delete-confirm').addEventListener('click', deleteCategory);
    document.querySelectorAll('[data-ow-close]').forEach(button => {
      button.addEventListener('click', () => $(button.dataset.owClose).close());
    });
    document.querySelectorAll('#view-products dialog,#view-categories dialog').forEach(dialog => {
      dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    });

    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[data-view], a[href^="#"]');
      if (!link) return;
      let route = link.dataset?.view || '';
      if (!ownKeys.has(route)) route = (link.getAttribute('href') || '').replace(/^#/, '').toLowerCase();
      if (!ownKeys.has(route)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (location.hash !== '#' + route) location.hash = route;
      else sync();
    }, true);

    document.addEventListener('input', event => {
      if (event.target?.id !== 'quick-search' || !ownKeys.has(currentRoute())) return;
      event.stopImmediatePropagation();
      const input = $(currentRoute() === 'products' ? 'ow-p-search' :
        currentRoute() === 'categories' ? 'ow-c-search' : '');
      if (input) {
        input.value = event.target.value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, true);
    window.addEventListener('hashchange', () => {
      if (currentRoute() !== 'products') showProductList();
      sync();
    });
  }

  async function boot() {
    if (!['view-dashboard', 'view-products', 'view-categories', 'view-artists', 'view-users'].every(id => $(id))) return;
    bind();
    renderProducts();
    renderCategories();
    sync();
    if (!getStoredToken()) return;
    await loadData();
    sync();
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
