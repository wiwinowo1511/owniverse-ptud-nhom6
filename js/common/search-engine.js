/* Owniverse — bộ xử lý tìm kiếm dùng chung cho Live Search và Products. */
(() => {
  'use strict';
  const normalize = value => String(value ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
  const words = value => normalize(value).split(/\s+/).filter(Boolean);
  const amountPattern = '(\\d+(?:[.,]\\d+)*(?:\\s*(?:trieu|nghin|ngan|vnd|tr|k|d))?)';
  function amount(raw) {
    const m = raw.trim().match(/^(\d+(?:[.,]\d+)*)(?:\s*(trieu|nghin|ngan|vnd|tr|k|d))?$/);
    if (!m) return null;
    const unit = m[2] || '';
    let n = m[1];
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(n)) n = n.replace(/[.,]/g, '');
    else n = n.replace(',', '.');
    const scale = /^(trieu|tr)$/.test(unit) ? 1000000 : /^(nghin|ngan|k)$/.test(unit) ? 1000 : 1;
    const value = Number(n) * scale;
    if (!Number.isSafeInteger(value) || value < 0 || (!unit && value < 1000)) return null;
    return value;
  }
  function parse(raw) {
    const source = normalize(raw).replace(/\s+/g, ' ');
    let query = source, min = null, max = null, minInclusive = true, maxInclusive = true;
    const range = new RegExp('(?:^|\\s)tu\\s+' + amountPattern + '\\s+den\\s+' + amountPattern + '(?=\\s|$)');
    const limit = new RegExp('(?:^|\\s)(duoi|tren|toi da|it nhat)\\s+' + amountPattern + '(?=\\s|$)');
    let m = query.match(range);
    if (m) {
      const a = amount(m[1]), b = amount(m[2]);
      if (a !== null && b !== null && a <= b) { min = a; max = b; query = query.replace(m[0], ' '); }
    } else if ((m = query.match(limit))) {
      const value = amount(m[2]);
      if (value !== null) {
        if (m[1] === 'duoi' || m[1] === 'toi da') { max = value; maxInclusive = m[1] !== 'duoi'; }
        else { min = value; minInclusive = m[1] !== 'tren'; }
        query = query.replace(m[0], ' ');
      }
    }
    query = query.trim().replace(/\s+/g, ' ');
    return { query, min, max, minInclusive, maxInclusive, hasPrice: min !== null || max !== null };
  }
  const productText = p => `${p?.name || ''} ${p?.artist || ''} ${String(p?.category || '').replace(/-/g, ' ')}`;
  const matchText = (text, query) => words(query).every(word => normalize(text).includes(word));
  function matchesProduct(product, raw) {
    const q = typeof raw === 'string' ? parse(raw) : raw;
    if (!product || !q || !matchText(productText(product), q.query)) return false;
    if (!q.hasPrice) return true;
    if (product.price == null || product.price === '') return false;
    const price = Number(product.price);
    if (!Number.isFinite(price)) return false;
    if (q.min !== null && (q.minInclusive ? price < q.min : price <= q.min)) return false;
    if (q.max !== null && (q.maxInclusive ? price > q.max : price >= q.max)) return false;
    return true;
  }
  // Optimal string alignment: hỗ trợ đổi vị trí hai ký tự liền nhau.
  function distance(a, b) {
    const d = Array.from({length: a.length + 1}, (_, i) => [i]);
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1] === b[j-1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }
  function suggest(raw, products, artists = []) {
    const q = parse(raw);
    if (!q.query || q.query.length > 120 || products.some(p => matchesProduct(p,q))) return null;
    const texts = products.map(productText).concat(artists.map(a => `${a?.name || ''} ${a?.slug || ''}`));
    const vocab = [...new Set(texts.flatMap(t => normalize(t).match(/[a-z0-9]+/g) || []))].filter(t => t.length >= 4 && t.length <= 32);
    const originals = words(q.query);
    let changed = false;
    const corrected = originals.map(word => {
      if (!/^[a-z]{4,32}$/.test(word) || texts.some(t => normalize(t).includes(word))) return word;
      const candidates = vocab.map(v => [v, distance(word,v)]).filter(([,d]) => d <= (word.length >= 7 ? 2 : 1)).sort((a,b) => a[1]-b[1] || a[0].localeCompare(b[0]));
      if (!candidates.length || (candidates.length > 1 && candidates[0][1] === candidates[1][1])) return word;
      changed = true; return candidates[0][0];
    });
    if (!changed) return null;
    // Giữ nguyên điều kiện giá, chỉ sửa từ khóa.
    let candidate = normalize(raw);
    originals.forEach((word,i) => { if (word !== corrected[i]) candidate = candidate.replace(new RegExp('(^|\\s)' + word + '(?=\\s|$)'), '$1' + corrected[i]); });
    const parsed = parse(candidate);
    return products.some(p => matchesProduct(p,parsed)) || (!parsed.hasPrice && artists.some(a => matchText(`${a?.name || ''} ${a?.slug || ''}`,parsed.query))) ? candidate : null;
  }
  window.OwniverseSearch = Object.freeze({ normalize, parse, matchText, matchesProduct, suggest });
})();
