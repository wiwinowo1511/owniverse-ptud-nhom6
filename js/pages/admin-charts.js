(() => {
  'use strict';

  const cache = new Map();
  const charts = new Map();
  const palette = ['#A78BFA', '#F0ABFC', '#CBD2DA', '#FDA4AF', '#C4B5FD', '#6EE7B7', '#FCD34D', '#93C5FD'];
  const statusColors = {
    pending: '#CBD2DA', confirmed: '#A78BFA', processing: '#C4B5FD',
    shipping: '#93C5FD', delivered: '#6EE7B7', cancelled: '#FDA4AF'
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
    if (charts.has(id)) charts.delete(id);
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
    destroyChart(id);
    wrap.replaceChildren();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 720 280');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.ariaLabel || labels.join(', '));
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    title.textContent = options.ariaLabel || 'Biểu đồ dữ liệu';
    svg.appendChild(title);
    const tooltip = document.createElement('div');
    tooltip.className = 'ow-chart-tooltip';
    wrap.classList.add('ow-chart-wrap');
    wrap.appendChild(svg);
    wrap.appendChild(tooltip);
    const datasetValues = datasets.map(dataset =>
      (dataset.data || []).map(value => value == null ? null : Number(value)));
    const values = (datasetValues[0] || []).filter(v => Number.isFinite(v));
    if (!values.length) { setState(id, 'Chưa có dữ liệu trong kỳ này'); return; }
const validTrend = (data.trend || []).filter(p => Number(p.value) > 0);
if (!validTrend.length) { setState('ow-db-chart', 'Chưa có dữ liệu trong kỳ này'); }
else { draw('ow-db-chart', 'line', validTrend.map(p => p.label), ...); }
    if (type === 'doughnut') {
      let offset = 0;
      const total = values.reduce((sum, value) => sum + value, 0);
      const ns = 'http://www.w3.org/2000/svg';
      const defs = document.createElementNS(ns,'defs');
      svg.appendChild(defs);
      values.forEach((value, index) => {
        const circle = document.createElementNS(ns,'circle');
        const fraction = total ? value / total : 0;
        circle.setAttribute('cx','360'); circle.setAttribute('cy','140'); circle.setAttribute('r','82');
        circle.setAttribute('fill','none'); circle.setAttribute('stroke',palette[index % palette.length]);
        circle.setAttribute('stroke-width','22'); circle.setAttribute('stroke-dasharray',`${fraction * 515.22} 515.22`);
        circle.setAttribute('stroke-dashoffset',`${-offset * 515.22}`); circle.setAttribute('transform','rotate(-90 360 140)');
        svg.appendChild(circle); offset += fraction;
      });
      const text = document.createElementNS(ns,'text');
      text.setAttribute('x','360'); text.setAttribute('y','136'); text.setAttribute('text-anchor','middle');
      text.setAttribute('fill','#F3EEFF'); text.setAttribute('font','800 24px Montserrat'); text.textContent = number(total);
      svg.appendChild(text);
      return;
    }

    const left = 54, right = 18, top = 20, bottom = 38;
    const width = 720 - left - right, height = 280 - top - bottom;
    const secondaryAxis = datasets.some(dataset => dataset.yAxisID === 'y1') &&
      options.chartOptions?.scales?.y1;
    const primaryValues = datasetValues.flatMap((data, index) =>
      !secondaryAxis || datasets[index].yAxisID !== 'y1' ? data.filter(Number.isFinite) : []);
    const secondaryValues = secondaryAxis
      ? datasetValues.flatMap((data, index) =>
        datasets[index].yAxisID === 'y1' ? data.filter(Number.isFinite) : [])
      : [];
    const max = Math.max(...primaryValues, 1) * 1.12;
    const secondaryMax = Math.max(...secondaryValues, 1) * 1.12;
    for (let i = 0; i < 4; i++) {
      const y = top + height * i / 3;
      const grid = document.createElementNS('http://www.w3.org/2000/svg','line');
      grid.setAttribute('x1',left); grid.setAttribute('x2',720-right);
      grid.setAttribute('y1',y); grid.setAttribute('y2',y);
      grid.setAttribute('stroke','#CEBAFF'); grid.setAttribute('stroke-opacity','.12');
      grid.setAttribute('stroke-dasharray','4 6'); svg.appendChild(grid);
      const label = document.createElementNS('http://www.w3.org/2000/svg','text');
      label.setAttribute('x',left-10); label.setAttribute('y',y+4); label.setAttribute('text-anchor','end');
      label.setAttribute('fill','#C3B8E8'); label.setAttribute('font-size','11');
      label.textContent = compactMoney(max * (1-i/3)); svg.appendChild(label);
    }
    const slot = width / Math.max(labels.length, 1);
    const points = values.map((value, i) => [
      type === 'bar' ? left + slot * (i + 0.5) :
        left + (values.length === 1 ? width/2 : i/(values.length-1)*width),
      top + height - value/max*height
    ]);
    const datasetCount = Math.max(datasetValues.length, 1);
    const groupWidth = Math.min(slot * (datasetCount === 1 ? 0.58 : 0.78), 160);
    if (type === 'bar') {
      datasetValues.forEach((series, datasetIndex) => {
        const axisMax = secondaryAxis && datasets[datasetIndex].yAxisID === 'y1' ? secondaryMax : max;
        series.forEach((value, index) => {
          if (!Number.isFinite(value)) return;
          const bar = document.createElementNS('http://www.w3.org/2000/svg','rect');
          const barWidth = Math.max(2, groupWidth / datasetCount * 0.84);
          const center = left + slot * (index + 0.5) -
            groupWidth / 2 + groupWidth * (datasetIndex + 0.5) / datasetCount;
          const y = top + height - value / axisMax * height;
          const color = datasets[datasetIndex].backgroundColor;
          bar.setAttribute('x',center-barWidth/2); bar.setAttribute('y',y);
          bar.setAttribute('width',barWidth); bar.setAttribute('height',top+height-y);
          bar.setAttribute('rx','6');
          bar.setAttribute('fill',Array.isArray(color) ? color[index] : color || palette[datasetIndex % palette.length]);
          svg.appendChild(bar);
        });
      });
      if (secondaryAxis) {
        for (let i = 0; i < 4; i++) {
          const label = document.createElementNS('http://www.w3.org/2000/svg','text');
          label.setAttribute('x',720-right+10); label.setAttribute('y',top+height*i/3+4);
          label.setAttribute('text-anchor','end');
          label.setAttribute('fill','#C3B8E8'); label.setAttribute('font-size','11');
          label.textContent = number(secondaryMax * (1-i/3)); svg.appendChild(label);
        }
      }
    } else {
      let line = `M${points[0][0]},${points[0][1]}`;
      for (let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i],mid=(a[0]+b[0])/2;
        line += ` C${mid},${a[1]} ${mid},${b[1]} ${b[0]},${b[1]}`;
      }
      const defs=document.createElementNS('http://www.w3.org/2000/svg','defs');
      const grad=document.createElementNS('http://www.w3.org/2000/svg','linearGradient');
      grad.setAttribute('id','adminArea');grad.setAttribute('x1','0');grad.setAttribute('x2','0');grad.setAttribute('y1','0');grad.setAttribute('y2','1');
      grad.innerHTML='<stop offset="0" stop-color="#a855f7" stop-opacity=".55"/><stop offset="1" stop-color="#ec4899" stop-opacity="0"/>';
      defs.appendChild(grad);svg.appendChild(defs);
      const area=document.createElementNS('http://www.w3.org/2000/svg','path');
      area.setAttribute('d',`${line} L${points.at(-1)[0]},${top+height} L${points[0][0]},${top+height}Z`);
      area.setAttribute('fill','url(#adminArea)');svg.appendChild(area);
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',line);path.setAttribute('fill','none');path.setAttribute('stroke','url(#ln)');
      path.setAttribute('stroke','#F0ABFC');path.setAttribute('stroke-width','3');path.setAttribute('stroke-linecap','round');
      svg.appendChild(path);
      const length=path.getTotalLength();path.style.strokeDasharray=length;path.style.strokeDashoffset=length;
      requestAnimationFrame(()=>requestAnimationFrame(()=>path.style.strokeDashoffset='0'));
    }
    labels.forEach((label,i)=>{
      if(i%(labels.length>15?5:labels.length>7?2:1)!==0)return;
      const x=points[i][0];
      const text=document.createElementNS('http://www.w3.org/2000/svg','text');
      text.setAttribute('x',x);text.setAttribute('y',270);text.setAttribute('text-anchor','middle');text.setAttribute('fill','#C3B8E8');text.setAttribute('font-size','11');text.textContent=label;svg.appendChild(text);
    });
    function addTooltip(point, label, value, datasetIndex) {
      const hit=document.createElementNS('http://www.w3.org/2000/svg','circle');
      hit.setAttribute('cx',point[0]);hit.setAttribute('cy',point[1]);hit.setAttribute('r','10');hit.setAttribute('fill','transparent');
      hit.style.cursor='crosshair';
      hit.addEventListener('mouseenter',()=>{
        const heading = document.createElement('strong');
        heading.textContent = label;
        const formatted = options.tooltipCallbacks?.label?.({
          datasetIndex, parsed: { y: value }, raw: value
        }) ?? number(value);
        tooltip.replaceChildren(heading, document.createTextNode(formatted));
        tooltip.style.opacity='1';
        const rect=wrap.getBoundingClientRect();
        tooltip.style.left=(point[0]/720*rect.width)+'px';tooltip.style.top=(point[1]/280*rect.height)+'px';
      });
      hit.addEventListener('mouseleave',()=>tooltip.style.opacity='0');
      svg.appendChild(hit);
    }
    if (type === 'bar') {
      datasetValues.forEach((series, datasetIndex) => {
        const axisMax = secondaryAxis && datasets[datasetIndex].yAxisID === 'y1' ? secondaryMax : max;
        series.forEach((value, index) => {
          if (!Number.isFinite(value)) return;
          const center = left + slot * (index + 0.5) -
            groupWidth / 2 + groupWidth * (datasetIndex + 0.5) / datasetValues.length;
          addTooltip([center, top + height - value / axisMax * height], labels[index] || '', value, datasetIndex);
        });
      });
    } else {
      points.forEach((point, index) => addTooltip(point, labels[index] || '', values[index], 0));
    }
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
      borderColor: type === 'line' ? '#A78BFA' : '#C4B5FD',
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
          x: { ticks: { color: '#D3C9F0' } },
          y: { beginAtZero: true, ticks: {
            color: '#D3C9F0',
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
        if (!item.querySelector('.ow-kpi-icon')) {
          const icons = [
            '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
            '<path d="M6 2 3 6v14h18V6l-3-4zM3 6h18"/>',
            '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
            '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/>'
          ];
          const icon = document.createElement('span');
          icon.className = 'ow-kpi-icon';
          icon.setAttribute('aria-hidden','true');
          icon.innerHTML = `<svg viewBox="0 0 24 24">${icons[index]}</svg>`;
          item.prepend(icon);
        }
        let small = item.querySelector('small');
        const change = Number(data[key]?.changePercent || 0);
        if (index === 0) small.textContent = 'Doanh thu ghi nhận khi xác nhận đơn (gồm COD)';
        else small.textContent = 'Số liệu trong kỳ đã chọn';
        let delta = item.querySelector('.ow-delta');
        if (!delta) {
          delta = document.createElement('span');
          delta.className = 'ow-delta';
          item.appendChild(delta);
        }
        if (data[key]?.changePercent != null) {
          delta.textContent = `${change >= 0 ? '+' : ''}${change.toLocaleString('vi-VN')}%`;
          delta.className = 'ow-delta ' + (change >= 0 ? 'up' : 'down');
          delta.title = 'So với kỳ trước';
        } else {
          delta.remove();
        }
      });
      const trend = (data.trend || []).filter(p => Number.isFinite(p.value) && Number(p.value) > 0);
      if (!trend.length) {
        setState('ow-db-chart', 'Chưa có dữ liệu trong kỳ này');
      } else {
        draw('ow-db-chart', 'line',
          trend.map(point => point.label),
          [{ label: 'Doanh thu ghi nhận', data: trend.map(point => Number(point.value)), borderColor: '#A78BFA', backgroundColor: 'rgba(167,139,250,.25)', fill: true, tension: 0.25 }],
          { ariaLabel: 'Doanh thu theo ngày',
            tooltipCallbacks: { label: context => money(context.parsed.y) },
            chartOptions: { scales: { x: { ticks: { color: '#D3C9F0' } }, y: { beginAtZero: true, ticks: { callback: compactMoney } } } } });
        addSummary('ow-db-chart', `Doanh thu ghi nhận khi xác nhận đơn (gồm cả COD), chưa gồm phí vận chuyển, chưa trừ voucher; là dữ liệu thử nghiệm.`);
        const total = trend.reduce((sum, point) => sum + Number(point.value || 0), 0);
        addSummary('ow-db-chart-panel', `Tổng: ${money(total)}.`);
      }
      place('view-dashboard', 'dashboard-status', 'Cơ cấu đơn theo trạng thái');
      const statuses = (data.status || []).filter(s => Number.isFinite(s.value) && Number(s.value) > 0);
      drawPoints('dashboard-status', 'Cơ cấu đơn theo trạng thái', 'dashboard-status-panel', statuses, 'doughnut');
      place('view-dashboard', 'dashboard-top-products', 'Top 5 sản phẩm bán chạy');
      const top = (data.topProducts || []).filter(p => Number.isFinite(p.quantity) && Number(p.quantity) > 0);
      drawPoints('dashboard-top-products', 'Top 5 sản phẩm bán chạy', 'dashboard-top-products-panel',
        top.map(item => ({ label: item.label, value: item.quantity })), 'bar', false, true);
      place('view-dashboard', 'dashboard-artists', 'Doanh thu theo nghệ sĩ');
      const artistRev = (data.artistRevenue || []).filter(a => Number.isFinite(a.revenue) && Number(a.revenue) > 0);
      drawPoints('dashboard-artists', 'Doanh thu theo nghệ sĩ', 'dashboard-artists-panel',
        artistRev, 'bar', true);
    } catch (error) {
      console.error('Không thể tải dữ liệu tổng quan:', error);
      const message = error instanceof Error ? error.message : String(error);
      setState('ow-db-chart', `Không thể tải dữ liệu tổng quan: ${message}`, true);
      [
        ['dashboard-status', 'Cơ cấu đơn theo trạng thái'],
        ['dashboard-top-products', 'Top 5 sản phẩm bán chạy'],
        ['dashboard-artists', 'Doanh thu theo nghệ sĩ']
      ].forEach(([id, title]) => {
        place('view-dashboard', id, title);
        setState(id, `Không thể tải dữ liệu: ${message}`, true);
      });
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
