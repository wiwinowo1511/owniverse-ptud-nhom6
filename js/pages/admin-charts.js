(() => {
  'use strict';

  const cache = new Map();
  const charts = new Map();
  const palette = ['#A78BFA', '#0B0B0F', '#CBD2DA', '#B42318', '#7C3AED', '#22C55E', '#F59E0B', '#3B82F6'];
  const statusColors = {
    pending: '#CBD2DA', confirmed: '#A78BFA', processing: '#7C3AED',
    shipping: '#3B82F6', delivered: '#22C55E', cancelled: '#B42318'
  };
  const money = value => Number(value || 0).toLocaleString('vi-VN') + 'đ';
  const number = value => Number(value || 0).toLocaleString('vi-VN');
  const compactMoney = value => {
    const amount = Number(value || 0);
    if (Math.abs(amount) >= 1000000) return (amount / 1000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';
    if (Math.abs(amount) >= 1000) return (amount / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' ngh';
    return amount.toLocaleString('vi-VN');
  };

  async function getStats(key, params = '') {
    const cacheKey = key + params;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const request = apiRequest(`/api/admin/stats/${key}${params}`, { auth: true });
    cache.set(cacheKey, request);
    try { return await request; }
    catch (error) { cache.delete(cacheKey); throw error; }
  }

  function clearCache(prefix) {
    [...cache.keys()].forEach(key => { if (!prefix || key.startsWith(prefix)) cache.delete(key); });
  }

  function destroyChart(id) {
    if (charts.has(id)) {
      charts.get(id).destroy();
      charts.delete(id);
    }
  }

  function chartContainer(id, title) {
    let panel = document.getElementById(id + '-panel');
    if (!panel) {
      panel = document.createElement('section');
      panel.className = 'panel';
      panel.id = id + '-panel';
      const head = document.createElement('div');
      head.className = 'panel_head';
      const h2 = document.createElement('h2');
      h2.textContent = title;
      head.appendChild(h2);
      panel.appendChild(head);
      const wrap = document.createElement('div');
      wrap.className = 'ow-chart-wrap';
      wrap.id = id;
      wrap.setAttribute('aria-live', 'polite');
      panel.appendChild(wrap);
    }
    return panel;
  }

  function ensureGrid(sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return null;
    let grid = section.querySelector(':scope > .ow-chart-grid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'ow-chart-grid';
      const heading = section.querySelector('.ow-pagehead');
      const toolbar = section.querySelector('.toolbar');
      if (toolbar) toolbar.before(grid);
      else if (heading) heading.after(grid);
      else section.prepend(grid);
    }
    return grid;
  }

  function setLoading(id) {
    destroyChart(id);
    const el = document.getElementById(id);
    if (!el) return;
    el.replaceChildren();
    const state = document.createElement('div');
    state.className = 'ow-chart-state';
    state.textContent = 'Đang tải dữ liệu...';
    el.appendChild(state);
  }

  function setState(id, message, isError = false) {
    destroyChart(id);
    const el = document.getElementById(id);
    if (!el) return;
    el.replaceChildren();
    const state = document.createElement('div');
    state.className = 'ow-chart-state' + (isError ? ' ow-chart-state--error' : '');
    state.textContent = message;
    el.appendChild(state);
  }

  function addSummary(panelId, text) {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    let summary = panel.querySelector('.ow-chart-summary');
    if (!summary) {
      summary = document.createElement('p');
      summary.className = 'ow-chart-summary';
      panel.appendChild(summary);
    }
    summary.textContent = text;
  }

  function draw(id, type, labels, datasets, options = {}) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    if (typeof Chart === 'undefined') {
      setState(id, 'Không thể tải thư viện biểu đồ.', true);
      return;
    }
    destroyChart(id);
    wrap.replaceChildren();
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', options.ariaLabel || labels.join(', '));
    wrap.appendChild(canvas);
    charts.set(id, new Chart(canvas, {
      type,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { labels: { color: '#0B0B0F', font: { family: 'Inter' } } },
          tooltip: { callbacks: options.tooltipCallbacks || {} }
        },
        ...options.chartOptions
      }
    }));
  }

  function drawPoints(id, title, panelId, points, type = 'bar', isMoney = false, horizontal = false) {
    const panel = chartContainer(panelId, title);
    const grid = panel.parentElement;
    if (!grid) return;
    if (!points || !points.length) {
      setState(id, 'Chưa có dữ liệu trong kỳ này');
      addSummary(panelId, 'Không có dữ liệu để tóm tắt.');
      return;
    }
    const labels = points.map(point => String(point.label || ''));
    const values = points.map(point => Number(point.value || 0));
    const dataset = {
      label: isMoney ? 'Doanh thu ghi nhận' : title,
      data: values,
      backgroundColor: type === 'doughnut' ? labels.map((_, i) => palette[i % palette.length]) : '#A78BFA',
      borderColor: type === 'line' ? '#A78BFA' : '#0B0B0F',
      borderWidth: type === 'doughnut' ? 0 : 1,
      fill: type === 'line',
      tension: 0.25
    };
    draw(id, type, labels, [dataset], {
      ariaLabel: title,
      tooltipCallbacks: isMoney ? { label: context => money(context.parsed.y ?? context.parsed) } : {},
      chartOptions: {
        indexAxis: horizontal ? 'y' : 'x',
        scales: type === 'doughnut' ? {} : {
          x: { ticks: { color: '#6B7280' } },
          y: { beginAtZero: true, ticks: {
            color: '#6B7280',
            callback: value => isMoney ? compactMoney(value) : number(value)
          } }
        }
      }
    });
    const max = Math.max(...values);
    const maxIndex = values.indexOf(max);
    addSummary(panelId, `Tổng: ${isMoney ? money(values.reduce((a, b) => a + b, 0)) : number(values.reduce((a, b) => a + b, 0))}; lớn nhất: ${labels[maxIndex] || '—'} (${isMoney ? money(max) : number(max)}).`);
  }

  function place(sectionId, panelId, title) {
    const grid = ensureGrid(sectionId);
    if (!grid) return null;
    const panel = chartContainer(panelId, title);
    if (panel.parentElement !== grid) grid.appendChild(panel);
    return panel;
  }

  async function renderDashboard() {
    const days = Number(document.getElementById('ow-db-range')?.value || 30);
    const grid = ensureGrid('view-dashboard');
    const existing = document.getElementById('ow-db-chart');
    if (existing) existing.classList.add('ow-chart-wrap');
    setLoading(existing ? 'ow-db-chart' : 'dashboard-revenue');
    try {
      const data = await getStats('dashboard', `?days=${days}`);
      const revenue = data.revenue || {};
      document.getElementById('ow-db-revenue').textContent = money(revenue.value);
      document.getElementById('ow-db-orders').textContent = number(data.orders?.value);
      document.getElementById('ow-db-users').textContent = number(data.users?.value);
      document.getElementById('ow-db-products').textContent = number(data.products?.value);
      ['revenue', 'orders', 'users', 'products'].forEach((key, index) => {
        const kpis = document.querySelectorAll('.ow-kpi');
        const item = kpis[index];
        if (!item) return;
        let small = item.querySelector('small');
        const change = Number(data[key]?.changePercent || 0);
        if (index === 0) small.textContent = 'Doanh thu ghi nhận khi xác nhận đơn (gồm COD)';
        else small.textContent = `${change >= 0 ? '+' : ''}${change.toLocaleString('vi-VN')}% so với kỳ trước`;
      });
      const trend = data.trend || [];
      if (!trend.length || trend.every(point => Number(point.value) === 0)) {
        setState('ow-db-chart', 'Chưa có dữ liệu trong kỳ này');
      } else {
        draw('ow-db-chart', 'line',
          trend.map(point => point.label),
          [{ label: 'Doanh thu ghi nhận', data: trend.map(point => Number(point.value)), borderColor: '#A78BFA', backgroundColor: 'rgba(167,139,250,.25)', fill: true, tension: 0.25 }],
          { ariaLabel: 'Doanh thu theo ngày',
            tooltipCallbacks: { label: context => money(context.parsed.y) },
            chartOptions: { scales: { x: { ticks: { color: '#6B7280' } }, y: { beginAtZero: true, ticks: { callback: compactMoney } } } } });
        addSummary('ow-db-chart', `Doanh thu ghi nhận khi xác nhận đơn (gồm cả COD), chưa gồm phí vận chuyển, chưa trừ voucher; là dữ liệu thử nghiệm.`);
        const total = trend.reduce((sum, point) => sum + Number(point.value || 0), 0);
        addSummary('ow-db-chart-panel', `Tổng: ${money(total)}.`);
      }
      place('view-dashboard', 'dashboard-status', 'Cơ cấu đơn theo trạng thái');
      const statuses = data.status || [];
      drawPoints('dashboard-status', 'Cơ cấu đơn theo trạng thái', 'dashboard-status-panel', statuses, 'doughnut');
      place('view-dashboard', 'dashboard-top-products', 'Top 5 sản phẩm bán chạy');
      const top = data.topProducts || [];
      drawPoints('dashboard-top-products', 'Top 5 sản phẩm bán chạy', 'dashboard-top-products-panel',
        top.map(item => ({ label: item.label, value: item.quantity })), 'bar', false, true);
      place('view-dashboard', 'dashboard-artists', 'Doanh thu theo nghệ sĩ');
      drawPoints('dashboard-artists', 'Doanh thu theo nghệ sĩ', 'dashboard-artists-panel',
        data.artistRevenue || [], 'bar', true);
    } catch (error) {
      setState('ow-db-chart', 'Không thể tải dữ liệu tổng quan.', true);
      ['dashboard-status', 'dashboard-top-products', 'dashboard-artists'].forEach(id => setState(id, 'Không thể tải dữ liệu.', true));
    }
  }

  async function renderOrders() {
    place('view-orders', 'orders-daily', 'Số đơn theo ngày');
    place('view-orders', 'orders-payment', 'Trạng thái thanh toán');
    place('view-orders', 'orders-payment-method', 'Phương thức thanh toán');
    place('view-orders', 'orders-shipping-method', 'Phương thức vận chuyển');
    ['orders-daily','orders-payment','orders-payment-method','orders-shipping-method'].forEach(setLoading);
    const days = Number(document.getElementById('ow-db-range')?.value || 30);
    try {
      const data = await getStats('orders', `?days=${days}`);
      const trend = data.trend || [];
      if (trend.length) {
        draw('orders-daily', 'bar', trend.map(p => p.label),
          [
            { label: 'Đã xác nhận trở đi', data: trend.map(p => Number(p.value || 0)), backgroundColor: '#A78BFA' },
            { label: 'Đã hủy', data: trend.map(p => Number(p.value2 || 0)), backgroundColor: '#B42318' }
          ], { ariaLabel: 'Số đơn theo ngày',
            chartOptions: { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } } });
        addSummary('orders-daily-panel', `Tổng đã xác nhận: ${number(trend.reduce((s,p)=>s+Number(p.value||0),0))}; tổng đã hủy: ${number(trend.reduce((s,p)=>s+Number(p.value2||0),0))}.`);
      } else setState('orders-daily','Chưa có dữ liệu trong kỳ này');
      drawPoints('orders-payment','Trạng thái thanh toán','orders-payment-panel',data.payment||[],'doughnut');
      drawPoints('orders-payment-method','Phương thức thanh toán','orders-payment-method-panel',data.paymentMethods||[],'bar');
      drawPoints('orders-shipping-method','Phương thức vận chuyển','orders-shipping-method-panel',data.shippingMethods||[],'bar');
    } catch (_) {
      ['orders-daily','orders-payment','orders-payment-method','orders-shipping-method'].forEach(id => setState(id,'Không thể tải dữ liệu.',true));
    }
  }

  async function renderProducts() {
    place('view-products','products-low-stock','Top 10 sản phẩm tồn kho thấp');
    place('view-products','products-status','Sản phẩm theo trạng thái');
    ['products-low-stock','products-status'].forEach(setLoading);
    try {
      const data = await getStats('products');
      drawPoints('products-low-stock','Top 10 sản phẩm tồn kho thấp','products-low-stock-panel',data.lowStock||[],'bar',false,true);
      drawPoints('products-status','Sản phẩm theo trạng thái','products-status-panel',data.status||[],'doughnut');
    } catch (_) { ['products-low-stock','products-status'].forEach(id => setState(id,'Không thể tải dữ liệu.',true)); }
  }

  async function renderCategories() {
    place('view-categories','categories-count','Số sản phẩm theo danh mục');
    place('view-categories','categories-revenue','Doanh thu theo danh mục');
    ['categories-count','categories-revenue'].forEach(setLoading);
    try {
      const data = await getStats('categories');
      drawPoints('categories-count','Số sản phẩm theo danh mục','categories-count-panel',data.counts||[],'bar');
      drawPoints('categories-revenue','Doanh thu theo danh mục','categories-revenue-panel',data.revenue||[],'doughnut',true);
    } catch (_) { ['categories-count','categories-revenue'].forEach(id => setState(id,'Không thể tải dữ liệu.',true)); }
  }

  async function renderArtists() {
    place('view-artists','artists-sales','Doanh thu và số lượng bán theo nghệ sĩ');
    place('view-artists','artists-community','Thành viên và bài đăng cộng đồng');
    ['artists-sales','artists-community'].forEach(setLoading);
    const days = Number(document.getElementById('ow-db-range')?.value || 30);
    try {
      const data = await getStats('artists',`?days=${days}`);
      const sales = data.sales || [];
      if (!sales.length) setState('artists-sales','Chưa có dữ liệu trong kỳ này');
      else {
        draw('artists-sales','bar',sales.map(p=>p.label),[
          { label:'Doanh thu',data:sales.map(p=>Number(p.revenue)),backgroundColor:'#A78BFA',yAxisID:'y'},
          { label:'Số lượng',data:sales.map(p=>Number(p.quantity)),backgroundColor:'#CBD2DA',yAxisID:'y1'}
        ],{ariaLabel:'Doanh thu và số lượng bán theo nghệ sĩ',tooltipCallbacks:{label:ctx=>ctx.datasetIndex===0?money(ctx.parsed.y):number(ctx.parsed.y)},chartOptions:{scales:{y:{beginAtZero:true,ticks:{callback:compactMoney}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false}}}}});
        addSummary('artists-sales-panel',`Tổng doanh thu: ${money(sales.reduce((s,p)=>s+Number(p.revenue||0),0))}; tổng số lượng: ${number(sales.reduce((s,p)=>s+Number(p.quantity||0),0))}.`);
      }
      const community = data.community || [];
      if (!community.length) setState('artists-community','Chưa có dữ liệu trong kỳ này');
      else draw('artists-community','bar',community.map(p=>p.label),[
        {label:'Thành viên',data:community.map(p=>Number(p.members)),backgroundColor:'#A78BFA'},
        {label:'Bài đăng',data:community.map(p=>Number(p.posts)),backgroundColor:'#CBD2DA'}
      ],{ariaLabel:'Thành viên và bài đăng cộng đồng theo nghệ sĩ'});
    } catch (_) { ['artists-sales','artists-community'].forEach(id=>setState(id,'Không thể tải dữ liệu.',true)); }
  }

  async function renderUsers() {
    place('view-users','users-registrations','Đăng ký mới theo ngày');
    place('view-users','users-roles','Vai trò tài khoản');
    place('view-users','users-status','Trạng thái tài khoản');
    place('view-users','users-buying','Khách đã mua / chưa mua');
    ['users-registrations','users-roles','users-status','users-buying'].forEach(setLoading);
    const days = Number(document.getElementById('ow-db-range')?.value || 30);
    try {
      const data = await getStats('users',`?days=${days}`);
      drawPoints('users-registrations','Đăng ký mới theo ngày','users-registrations-panel',data.registrations||[],'line');
      drawPoints('users-roles','Vai trò tài khoản','users-roles-panel',data.roles||[],'doughnut');
      drawPoints('users-status','Trạng thái tài khoản','users-status-panel',data.statuses||[],'doughnut');
      drawPoints('users-buying','Khách đã mua / chưa mua','users-buying-panel',data.buying||[],'doughnut');
    } catch (_) { ['users-registrations','users-roles','users-status','users-buying'].forEach(id=>setState(id,'Không thể tải dữ liệu.',true)); }
  }

  async function renderPromotions() {
    place('view-promotions','promotions-usage','Lượt dùng voucher so với giới hạn');
    place('view-promotions','promotions-discounts','Tổng tiền giảm theo voucher');
    ['promotions-usage','promotions-discounts'].forEach(setLoading);
    try {
      const data = await getStats('promotions');
      const usage = data.usage || [];
      if (!usage.length) setState('promotions-usage','Chưa có dữ liệu trong kỳ này');
      else draw('promotions-usage','bar',usage.map(p=>p.label),[
        {label:'Đã dùng',data:usage.map(p=>Number(p.used)),backgroundColor:'#A78BFA'},
        {label:'Giới hạn',data:usage.map(p=>p.limit == null?null:Number(p.limit)),backgroundColor:'#CBD2DA'}
      ],{ariaLabel:'Lượt dùng voucher so với giới hạn',chartOptions:{indexAxis:'y',scales:{x:{beginAtZero:true}}}});
      drawPoints('promotions-discounts','Tổng tiền giảm theo voucher','promotions-discounts-panel',data.discounts||[],'bar',true);
    } catch (_) { ['promotions-usage','promotions-discounts'].forEach(id=>setState(id,'Không thể tải dữ liệu.',true)); }
  }

  async function renderNews() {
    place('view-news','news-status','Bài viết theo trạng thái');
    place('view-news','news-categories','Bài viết theo danh mục');
    ['news-status','news-categories'].forEach(setLoading);
    try {
      const data = await getStats('news');
      drawPoints('news-status','Bài viết theo trạng thái','news-status-panel',data.status||[],'doughnut');
      drawPoints('news-categories','Bài viết theo danh mục','news-categories-panel',data.categories||[],'bar');
    } catch (_) { ['news-status','news-categories'].forEach(id=>setState(id,'Không thể tải dữ liệu.',true)); }
  }

  function currentRoute() {
    return (location.hash || '#dashboard').replace('#','').split('?')[0];
  }

  function renderCurrent(force = false) {
    const route = currentRoute();
    const actions = { dashboard: renderDashboard, orders: renderOrders, products: renderProducts,
      categories: renderCategories, artists: renderArtists, users: renderUsers,
      promotions: renderPromotions, news: renderNews };
    if (actions[route]) actions[route]();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('ow-db-range')?.addEventListener('change', () => {
      clearCache('dashboard'); clearCache('orders'); clearCache('artists'); clearCache('users');
      renderCurrent(true);
    });
    document.getElementById('ow-refresh-data')?.addEventListener('click', () => {
      cache.clear();
      renderCurrent(true);
    });
    window.addEventListener('hashchange', () => renderCurrent());
    renderCurrent();
  });

  window.adminCharts = {
    invalidate: key => clearCache(key),
    refresh: renderCurrent
  };
})();
