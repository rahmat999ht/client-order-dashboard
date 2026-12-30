// ---------- helpers ----------
// LANG, MON (month names), t and tf (translation) come from i18n.js.
const LOCS = {
  id: d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['Rp', '']}),
  en: d3.formatLocale({decimal: '.', thousands: ',', grouping: [3], currency: ['', '']}),
};
const loc = () => LOCS[LANG] || LOCS.en; // Japanese writes numbers the way English does
const fmt = (v) => loc().format(',.0f')(v);
const fmt1 = (v) => loc().format(',.1f')(v);
const units = (v) => LANG === 'en' && v === 1 ? '1 unit' : tf('{0} unit', fmt(v));
const pct = (v) => (v == null || !isFinite(v)) ? '—' : (v > 0 ? '+' : '') + fmt1(v * 100) + '%';
const share = (v) => (v == null || !isFinite(v)) ? '—' : fmt1(v * 100) + '%';
const monthLabel = (m) => LANG === 'ja' ? `${m.slice(2, 4)}年${MON[+m.slice(5) - 1]}` : MON[+m.slice(5) - 1] + ' ' + m.slice(2, 4);
const dayMonth = (d) => LANG === 'ja' ? `${MON[+d.slice(5, 7) - 1]}${+d.slice(8)}日` : `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
const dateLabel = (d) => LANG === 'ja' ? `${d.slice(0, 4)}年${dayMonth(d)}` : `${dayMonth(d)} ${d.slice(0, 4)}`;
const MONTHS = [];
for (const y of [2025, 2026]) for (let m = 1; m <= 12; m++) MONTHS.push(`${y}-${String(m).padStart(2, '0')}`);
const PREV3 = ['2026-07', '2026-08', '2026-09'];
const LAST3 = ['2026-10', '2026-11', '2026-12'];
const total = (rows) => { let s = 0; for (const r of rows) s += +r.qty || 0; return s; };
const change = (a, b) => (a ? (b - a) / a : null);
// Page filters (team, group, client type) apply to every figure.
const applyFilters = (rows) => {
  const p = dash.params();
  return rows.filter((r) => (!p.team || r.team === p.team) && (!p.group || r.group === p.group) && (!p.ctype || r.client_type === p.ctype));
};
const clientStatus = (prev, last) => {
  if (!prev && !last) return 'Tidak aktif';
  if (!prev) return 'Baru/kembali';
  if (!last) return 'Berhenti';
  const c = (last - prev) / prev;
  if (c <= -0.6) return 'Turun tajam';
  if (c <= -0.3) return 'Turun';
  if (c >= 0.6) return 'Naik tajam';
  if (c >= 0.3) return 'Naik';
  return 'Stabil';
};
const STATUS_LOOK = {
  'Turun tajam': ['▼▼', 'cod-down'], 'Turun': ['▼', 'cod-warn'], 'Berhenti': ['✕', 'cod-down'],
  'Naik tajam': ['▲▲', 'cod-up'], 'Naik': ['▲', 'cod-up'], 'Baru/kembali': ['★', 'cod-up'],
  'Stabil': ['●', ''], 'Tidak aktif': ['–', ''],
};
window.COD = {fmt, pct, monthLabel};
// The running month: the month of the latest order while the calendar is still in it.
const partial = () => {
  const f = dash.data('feed');
  const d = f.status === 'ok' && f.data && f.data[0] ? f.data[0].last_date : '';
  const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  return d && d.slice(0, 7) === ym ? {month: d.slice(0, 7), upto: ' ' + tf('(s.d. {0})', dayMonth(d))} : {};
};

// ---------- loader: live order rows from the Web_Feed sheet ----------
dash.loader('orders', {
  description: 'Membaca CSV sheet Web_Feed (ekspor Google Drive), merapikan nama, mengelompokkan jenis proyek dan menggabungkan varian nama klien. Angka unit tidak diubah.',
  fn: ({answer, items}) => {
    // Drive sends the CSV as base64 or as text, in the answer or in a later piece: take the longest string.
    const found = [];
    const walk = (v) => { if (typeof v === 'string') found.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(answer); walk(items);
    let text = found.sort((a, b) => b.length - a.length)[0] || '';
    const isFeed = (s) => /^\uFEFF?date,code,client,type,qty,team,pic,ctype/.test(s);
    if (!isFeed(text)) {
      try { text = new TextDecoder('utf-8').decode(Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0))); } catch (e) { text = ''; }
    }
    if (!isFeed(text)) throw new Error('Sheet Web_Feed tidak terbaca dari Google Drive.');
    text = text.replace(/^\uFEFF/, '');

    // CSV with quoted cells (client names hold line breaks)
    const table = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch !== '"') cell += ch;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); table.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell || row.length) { row.push(cell); table.push(row); }

    const clean = (v) => v === '' ? '(kosong)'
      : v.replace(/\u3000/g, ' ').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ');
    // Grouping of project types is this dashboard's own assumption, not defined in the source file.
    const GROUPS = [
      ['Biaya Tambahan', (t) => t.startsWith('■') || t.toLowerCase().startsWith('adj fee')],
      ['CG', (t) => ['CG Exterior', 'CG Interior', '外観パース', '外観パノラマ', '内観パノラマCG'].includes(t)],
      ['Movie & Animasi', (t) => t.toLowerCase().includes('movie') || t.includes('動画') || t === 'Animation'],
      ['Homestaging', (t) => t.toLowerCase().includes('home stg') || t === 'Homestaging'],
      ['Pamflet', (t) => t.startsWith('パンフ')],
      ['Foto', (t) => ['写真撮影', 'Photo Shoot'].includes(t)],
      ['Solar', (t) => t === 'Solar'],
      ['Ilustrasi & Gambar', (t) => ['Illustrator', 'イラレ面図', '図面制作', '図面作成', 'Photoshop'].includes(t)],
      ['VR & 3D', (t) => ['VR Check', 'Spacely', 'Shapespark'].includes(t) || t.startsWith('3D Vista')],
    ];
    const group = (t) => (GROUPS.find(([, f]) => f(t)) || ['Lainnya'])[0];

    const rows = [];
    for (const r of table.slice(1)) {
      const [date, code, client, type, qty, team, pic, ctype] = r.concat(['', '', '', '', '', '', '', '']);
      if (!code && !client) continue;
      if (!/^202[56]-\d\d-\d\d$/.test(date)) continue;
      const t = clean(type);
      rows.push({id: rows.length + 1, month: date.slice(0, 7), date, client: '', client_raw: clean(client), type: t, group: group(t),
        team: clean(team), pic: clean(pic), client_type: clean(ctype), qty: +qty || 0, code: code.trim()});
    }
    if (!rows.length) throw new Error('Sambungan ke file asli terputus: sheet Web_Feed kosong atau berisi error.');

    // Spelling variants and divisions of one client are merged by their latin name (this dashboard's assumption);
    // the group takes the name of its largest member.
    const key = (n) => n.split(' / ')[0].toLowerCase().replace('【pg】', '').replace(/[^a-z0-9]/g, '') || n;
    const qtyBy = new Map();
    for (const r of rows) qtyBy.set(r.client_raw, (qtyBy.get(r.client_raw) || 0) + r.qty);
    const best = new Map();
    for (const [name, q] of qtyBy) { const k = key(name), b = best.get(k); if (!b || q > b[1]) best.set(k, [name, q]); }
    for (const r of rows) r.client = best.get(key(r.client_raw))[0];

    return {data: rows, columns: ['id', 'month', 'date', 'client', 'client_raw', 'type', 'group', 'team', 'pic', 'client_type', 'qty', 'code']};
  },
});


// ---------- calcs ----------
dash.calc('feed', {
  inputs: ['orders'], title: 'Order terakhir di data',
  description: 'Tanggal order paling baru di sheet History Order, tanpa filter halaman.',
  fn: (orders) => [{last_date: d3.max(orders, (r) => r.date) || null, rows: orders.length}],
});

dash.calc('kpi', {
  inputs: ['orders'], title: 'Ringkasan 2025 vs 2026',
  description: 'Total unit per tahun, perubahan, klien aktif, rata-rata per bulan dan bulan tertinggi, mengikuti filter halaman.',
  fn: (orders) => {
    const rows = applyFilters(orders);
    const y25 = rows.filter((r) => r.month < '2026'), y26 = rows.filter((r) => r.month >= '2026');
    const t25 = total(y25), t26 = total(y26);
    const byMonth = d3.rollups(y26, total, (r) => r.month).sort((a, b) => b[1] - a[1]);
    const byClient = d3.rollups(y26, total, (r) => r.client).sort((a, b) => b[1] - a[1]);
    return [{
      total_2025: t25, total_2026: t26, yoy_pct: change(t25, t26),
      clients_2025: new Set(y25.map((r) => r.client)).size, clients_2026: new Set(y26.map((r) => r.client)).size,
      avg_month_2025: Math.round(t25 / 12), avg_month_2026: Math.round(t26 / 12),
      peak_month: byMonth[0] ? monthLabel(byMonth[0][0]) : null, peak_qty: byMonth[0] ? byMonth[0][1] : null,
      top_client: byClient[0] ? byClient[0][0] : null, top_client_share: byClient[0] && t26 ? byClient[0][1] / t26 : null,
    }];
  },
});

dash.calc('monthly', {
  inputs: ['orders'], title: 'Order per bulan, 2025 vs 2026',
  description: 'Total unit per bulan kalender untuk tiap tahun, mengikuti filter halaman.',
  fn: (orders) => {
    const by = d3.rollup(applyFilters(orders), total, (r) => r.month);
    return MON.map((label, i) => {
      const mm = String(i + 1).padStart(2, '0');
      const a = by.get(`2025-${mm}`) || 0, b = by.get(`2026-${mm}`) || 0;
      return {month_num: i + 1, label, y2025: a, y2026: b, change_pct: change(a, b)};
    });
  },
});

dash.calc('groups', {
  inputs: ['orders'], title: 'Grup jenis proyek, 2025 vs 2026',
  description: 'Total unit per grup jenis proyek tiap tahun. Filter grup tidak dipakai di sini agar semua grup tetap terlihat.',
  fn: (orders) => {
    const p = dash.params();
    const rows = orders.filter((r) => (!p.team || r.team === p.team) && (!p.ctype || r.client_type === p.ctype));
    const t26 = total(rows.filter((r) => r.month >= '2026'));
    return d3.rollups(rows, (v) => ({
      y2025: total(v.filter((r) => r.month < '2026')), y2026: total(v.filter((r) => r.month >= '2026')),
    }), (r) => r.group)
      .map(([group, o]) => ({group, ...o, change_pct: change(o.y2025, o.y2026), share_2026: t26 ? o.y2026 / t26 : null}))
      .sort((a, b) => b.y2026 - a.y2026 || b.y2025 - a.y2025);
  },
});

dash.calc('types', {
  inputs: ['orders'], title: 'Jenis proyek, 2025 vs 2026',
  description: 'Total unit per jenis proyek (nama asli di sheet) tiap tahun, mengikuti filter halaman.',
  fn: (orders) => d3.rollups(applyFilters(orders), (v) => ({
    group: v[0].group, y2025: total(v.filter((r) => r.month < '2026')), y2026: total(v.filter((r) => r.month >= '2026')),
  }), (r) => r.type)
    .map(([type, o]) => ({type, ...o, change_pct: change(o.y2025, o.y2026)}))
    .sort((a, b) => b.y2026 - a.y2026 || b.y2025 - a.y2025),
});

dash.calc('clientTrend', {
  inputs: ['orders'], title: 'Order per klien per bulan',
  description: 'Unit per klien untuk tiap bulan 2025–2026, total per tahun, dan status Okt–Des 2026 dibanding Jul–Sep 2026.',
  fn: (orders) => d3.rollups(applyFilters(orders), (v) => {
    const by = d3.rollup(v, total, (r) => r.month);
    const team = d3.rollups(v, total, (r) => r.team).sort((a, b) => b[1] - a[1])[0][0];
    const grp = d3.rollups(v, total, (r) => r.group).sort((a, b) => b[1] - a[1])[0][0];
    const prev3 = d3.sum(PREV3, (m) => by.get(m) || 0), last3 = d3.sum(LAST3, (m) => by.get(m) || 0);
    const t25 = d3.sum(MONTHS.slice(0, 12), (m) => by.get(m) || 0), t26 = d3.sum(MONTHS.slice(12), (m) => by.get(m) || 0);
    const row = {team, top_group: grp, total_2025: t25, total_2026: t26, total: t25 + t26,
      yoy_pct: change(t25, t26), prev3, last3, trend_pct: change(prev3, last3), status: clientStatus(prev3, last3)};
    for (const m of MONTHS) row[m] = by.get(m) || 0;
    return row;
  }, (r) => r.client)
    .map(([client, o]) => ({client, ...o}))
    .sort((a, b) => b.total - a.total),
});

dash.calc('monthReport', {
  inputs: ['orders'], title: 'Laporan bulanan',
  description: 'Per bulan: total unit, perubahan vs bulan lalu dan tahun lalu, klien aktif, klien dan grup terbanyak.',
  fn: (orders) => {
    const groups = d3.group(applyFilters(orders), (r) => r.month);
    const tot = new Map(MONTHS.map((m) => [m, total(groups.get(m) || [])]));
    return MONTHS.map((m, i) => {
      const v = groups.get(m) || [];
      const topC = d3.rollups(v, total, (r) => r.client).sort((a, b) => b[1] - a[1])[0];
      const topG = d3.rollups(v, total, (r) => r.group).sort((a, b) => b[1] - a[1])[0];
      return {month: m, label: monthLabel(m), total: tot.get(m),
        mom_pct: i ? change(tot.get(MONTHS[i - 1]), tot.get(m)) : null,
        yoy_pct: i >= 12 ? change(tot.get(MONTHS[i - 12]), tot.get(m)) : null,
        clients: new Set(v.map((r) => r.client)).size,
        top_client: topC ? topC[0] : null, top_client_qty: topC ? topC[1] : null, top_group: topG ? topG[0] : null};
    }).reverse();
  },
});

dash.calc('clientMonthly', {
  inputs: ['orders'], title: 'Order klien terpilih per bulan',
  description: 'Unit per bulan 2025–2026 untuk klien yang dipilih, mengikuti filter halaman.',
  fn: (orders) => {
    const c = dash.params().client;
    if (!c) return [];
    const by = d3.rollup(applyFilters(orders).filter((r) => r.client === c), total, (r) => r.month);
    return MONTHS.map((m) => ({month: m, label: monthLabel(m), year: m.slice(0, 4), qty: by.get(m) || 0}));
  },
});

dash.calc('clientGroups', {
  inputs: ['orders'], title: 'Jenis proyek klien terpilih',
  description: 'Unit per jenis proyek tiap tahun untuk klien yang dipilih.',
  fn: (orders) => {
    const c = dash.params().client;
    if (!c) return [];
    return d3.rollups(applyFilters(orders).filter((r) => r.client === c), (v) => ({
      group: v[0].group, y2025: total(v.filter((r) => r.month < '2026')), y2026: total(v.filter((r) => r.month >= '2026')),
    }), (r) => r.type)
      .map(([type, o]) => ({type, ...o, change_pct: change(o.y2025, o.y2026)}))
      .sort((a, b) => b.y2026 - a.y2026 || b.y2025 - a.y2025);
  },
});

// ---------- small drawing helpers ----------
function statusText(st) {
  if (st === 'error') return t('Data gagal dimuat.');
  if (st === 'loading') return t('Memuat data…');
  return '—';
}
function msg(text) { const p = document.createElement('p'); p.className = 'cod-msg'; p.textContent = text; return p; }
function td(text, cls) { const c = document.createElement('td'); c.textContent = text; if (cls) c.className = cls; return c; }
function changeCell(v) {
  const c = td(pct(v), 'num');
  if (v != null && isFinite(v)) c.classList.add(v >= 0 ? 'cod-up' : 'cod-down');
  return c;
}
function makeTip(el) {
  const tip = document.createElement('div');
  tip.className = 'cod-tip'; tip.hidden = true;
  el.appendChild(tip);
  return {
    show(lines, x, y) {
      tip.replaceChildren(...lines.map(([t, muted]) => { const d = document.createElement('div'); d.textContent = t; if (muted) d.className = 'muted'; return d; }));
      tip.hidden = false;
      const w = tip.offsetWidth, h = tip.offsetHeight, W = el.clientWidth;
      tip.style.left = Math.max(0, Math.min(W - w, x + 12)) + 'px';
      tip.style.top = Math.max(0, y - h - 8) + 'px';
    },
    hide() { tip.hidden = true; },
  };
}
// Japanese characters are about twice as wide as latin ones.
const textWidth = (s) => [...String(s)].reduce((w, ch) => w + (ch > '\u2e7f' ? 13 : 7), 6);

// ---------- headline sentence & KPI tiles ----------
function kpiDraw(name, field, format, colorBySign) {
  dash.draw(name, (el) => {
    const k = dash.data('kpi');
    const v = k.status === 'ok' && k.data && k.data[0] ? k.data[0][field] : undefined;
    el.textContent = v == null ? '—' : format(v);
    if (colorBySign) { el.classList.toggle('cod-up', v > 0); el.classList.toggle('cod-down', v < 0); }
  });
}
kpiDraw('t-total26', 'total_2026', fmt);
kpiDraw('t-total25', 'total_2025', fmt);
kpiDraw('t-yoy', 'yoy_pct', (v) => share(Math.abs(v)));
kpiDraw('t-topclient', 'top_client', String);
kpiDraw('t-topshare', 'top_client_share', share);
kpiDraw('k-total26', 'total_2026', fmt);
kpiDraw('k-yoy', 'yoy_pct', pct, true);
kpiDraw('k-total25', 'total_2025', fmt);
kpiDraw('k-clients26', 'clients_2026', fmt);
kpiDraw('k-clients25', 'clients_2025', fmt);
kpiDraw('k-avg26', 'avg_month_2026', fmt);
kpiDraw('k-avg25', 'avg_month_2025', fmt);
kpiDraw('k-peak', 'peak_month', String);
kpiDraw('k-peakqty', 'peak_qty', fmt);
dash.draw('last-date', (el) => {
  const f = dash.data('feed');
  const d = f.status === 'ok' && f.data && f.data[0] ? f.data[0].last_date : null;
  el.textContent = d ? dateLabel(d) : '—';
});
dash.draw('t-dir', (el) => {
  const k = dash.data('kpi');
  const v = k.status === 'ok' && k.data && k.data[0] ? k.data[0].yoy_pct : null;
  el.textContent = v == null ? '—' : t(v >= 0 ? 'naik' : 'turun');
});

// ---------- filters ----------
function filterSelect(name, param, field, allLabel) {
  dash.draw(name, (sel) => {
    const d = dash.data('orders');
    const vals = d.status === 'ok' ? [...new Set(d.data.map((r) => r[field]))].filter((v) => v && v !== '(kosong)').sort() : [];
    sel.replaceChildren(new Option(t(allLabel), ''), ...vals.map((v) => new Option(t(v), v)));
    sel.value = dash.params()[param] || '';
    sel.onchange = () => dash.setParams({[param]: sel.value});
  });
}
filterSelect('f-team', 'team', 'team', 'Semua tim');
filterSelect('f-group', 'group', 'group', 'Semua jenis');
filterSelect('f-ctype', 'ctype', 'client_type', 'Semua tipe klien');
dash.draw('f-month', (sel) => {
  sel.replaceChildren(new Option(t('Semua bulan'), ''), ...MONTHS.slice().reverse().map((m) => new Option(monthLabel(m), m)));
  sel.value = dash.params().dmonth || '';
  sel.onchange = () => dash.setParams({dmonth: sel.value});
});
document.querySelectorAll('#reset-filters').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
document.querySelectorAll('#cd-clear').forEach((b) => b.addEventListener('click', () => dash.setParams({client: ''})));
document.querySelectorAll('[data-sw]').forEach((s) => { s.style.backgroundColor = dash.colors[+s.dataset.sw]; });
dash.onData(() => {
  const picked = !!dash.params().client;
  document.querySelectorAll('#cd-content').forEach((e) => { e.hidden = !picked; });
  document.querySelectorAll('#cd-hint').forEach((e) => { e.hidden = picked; });
});

// ---------- chart: monthly trend ----------
dash.draw('trend', (el) => {
  const d = dash.data('monthly');
  const run = partial();
  if (d.status !== 'ok' || !d.data) { el.replaceChildren(msg(statusText(d.status))); return; }
  const rows = d.data;
  const W = Math.max(280, el.clientWidth), H = 280;
  const ymax = d3.max(rows, (r) => Math.max(r.y2025, r.y2026)) || 1;
  const y = d3.scaleLinear().domain([0, ymax * 1.08]).nice().range([H - 28, 14]);
  const m = {t: 14, r: 44, b: 28, l: textWidth(fmt(y.domain()[1]))};
  const x = d3.scalePoint().domain(d3.range(1, 13)).range([m.l, W - m.r]).padding(0.4);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', t('Grafik garis total order per bulan, 2025 dibandingkan 2026'));
  svg.append('g').attr('class', 'cod-grid').selectAll('line').data(y.ticks(5)).join('line')
    .attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  svg.append('g').selectAll('text').data(y.ticks(5)).join('text')
    .attr('x', m.l - 6).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(fmt);
  const step = W < 460 ? 2 : 1;
  svg.append('g').selectAll('text').data(rows.filter((r, i) => i % step === 0)).join('text')
    .attr('x', (r) => x(r.month_num)).attr('y', H - 8).attr('text-anchor', 'middle').text((r) => r.label);
  svg.append('line').attr('class', 'cod-base').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0));
  const series = [{k: 'y2025', name: '2025', c: dash.colors[0]}, {k: 'y2026', name: '2026', c: dash.colors[1]}];
  const lastY = {};
  for (const s of series) {
    svg.append('path').datum(rows).attr('fill', 'none').style('stroke', s.c).attr('stroke-width', 2)
      .attr('d', d3.line().x((r) => x(r.month_num)).y((r) => y(r[s.k])));
    svg.append('g').selectAll('circle').data(rows).join('circle')
      .attr('cx', (r) => x(r.month_num)).attr('cy', (r) => y(r[s.k])).attr('r', 4)
      .style('fill', (r) => (s.k === 'y2026' && run.month === '2026-' + String(r.month_num).padStart(2, '0')) ? 'var(--color-panel)' : s.c)
      .style('stroke', s.c).attr('stroke-width', 2);
    lastY[s.k] = y(rows[11][s.k]);
  }
  // direct labels at the line ends, nudged apart when they collide
  let a = lastY.y2025, b = lastY.y2026;
  if (Math.abs(a - b) < 14) { const mid = (a + b) / 2; a = mid + (a >= b ? 7 : -7); b = mid + (b > a ? 7 : -7); }
  [[series[0], a], [series[1], b]].forEach(([s, yy]) => svg.append('text').attr('class', 'lbl-strong')
    .attr('x', x(12) + 8).attr('y', yy).attr('dy', '0.32em').text(s.name));
  const guide = svg.append('line').attr('class', 'cod-base').attr('y1', m.t).attr('y2', H - m.b).style('opacity', 0);
  el.replaceChildren(svg.node());
  const tip = makeTip(el);
  svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', W - m.l - m.r).attr('height', H - m.b)
    .attr('fill', 'transparent')
    .on('pointermove', (ev) => {
      const [px] = d3.pointer(ev);
      const r = rows.reduce((best, cur) => Math.abs(x(cur.month_num) - px) < Math.abs(x(best.month_num) - px) ? cur : best);
      guide.attr('x1', x(r.month_num)).attr('x2', x(r.month_num)).style('opacity', 1);
      tip.show([[r.label, true], [`2025: ${units(r.y2025)}`], [`2026: ${units(r.y2026)}${run.month === '2026-' + String(r.month_num).padStart(2, '0') ? run.upto : ''}`], [`${t('Perubahan')}: ${pct(r.change_pct)}`, true]],
        x(r.month_num), y(Math.max(r.y2025, r.y2026)));
    })
    .on('pointerleave', () => { guide.style('opacity', 0); tip.hide(); });
});

// ---------- chart: project groups ----------
dash.draw('groups', (el) => {
  const d = dash.data('groups');
  if (d.status !== 'ok' || !d.data) { el.replaceChildren(msg(statusText(d.status))); return; }
  const rows = d.data, picked = dash.params().group || '';
  if (!rows.length) { el.replaceChildren(msg(t('Tidak ada order untuk filter ini.'))); return; }
  const W = Math.max(280, el.clientWidth), lw = Math.min(150, d3.max(rows, (r) => textWidth(t(r.group))));
  const band = 34, H = rows.length * band + 8;
  const vmax = d3.max(rows, (r) => Math.max(r.y2025, r.y2026)) || 1;
  const x = d3.scaleLinear().domain([0, vmax]).range([lw, W - textWidth(fmt(vmax)) - 4]);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', t('Grafik batang jenis proyek, 2025 dibandingkan 2026'));
  const g = svg.selectAll('g').data(rows).join('g').attr('transform', (r, i) => `translate(0,${i * band + 4})`)
    .style('cursor', 'pointer').style('opacity', (r) => picked && picked !== r.group ? 0.35 : 1);
  g.append('text').attr('class', 'lbl-strong').attr('x', 0).attr('y', 13).attr('dy', '0.32em').text((r) => t(r.group));
  [['y2025', 0, dash.colors[0]], ['y2026', 1, dash.colors[1]]].forEach(([k, i, c]) => {
    g.append('rect').attr('x', lw).attr('y', 2 + i * 13).attr('height', 11).attr('rx', 2)
      .attr('width', (r) => Math.max(0, x(r[k]) - lw)).style('fill', c);
    g.append('text').attr('x', (r) => x(r[k]) + 4).attr('y', 8 + i * 13).attr('dy', '0.32em').text((r) => fmt(r[k]));
  });
  el.replaceChildren(svg.node());
  const tip = makeTip(el);
  g.append('rect').attr('x', 0).attr('y', 0).attr('width', W).attr('height', band - 4).attr('fill', 'transparent')
    .on('pointermove', (ev, r) => {
      const [px, py] = d3.pointer(ev, el);
      tip.show([[t(r.group), true], [`2025: ${units(r.y2025)}`], [`2026: ${units(r.y2026)} ${tf('({0} dari 2026)', share(r.share_2026))}`], [`${t('Perubahan')}: ${pct(r.change_pct)}`, true]], px, py);
    })
    .on('pointerleave', () => tip.hide())
    .on('click', (ev, r) => dash.setParams({group: picked === r.group ? '' : r.group}));
});

// ---------- table: project types ----------
dash.draw('types-body', (tb) => {
  const d = dash.data('types');
  if (d.status !== 'ok' || !d.data) { const tr = document.createElement('tr'); tr.appendChild(td(statusText(d.status))); tb.replaceChildren(tr); return; }
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.type);
    tr.append(td(r.type), td(t(r.group)), td(fmt(r.y2025), 'num'), td(fmt(r.y2026), 'num'), changeCell(r.change_pct));
    return tr;
  }));
});

// ---------- heatmap: clients x months ----------
let heatShown = 0, heatTotal = 0;
function heatRows() {
  const d = dash.data('clientTrend');
  if (d.status !== 'ok' || !d.data) return null;
  const q = (document.querySelector('#heat-search')?.value || '').trim().toLowerCase();
  const sort = document.querySelector('#heat-sort')?.value || 'total';
  const count = document.querySelector('#heat-count')?.value || '20';
  const status = document.querySelector('#heat-status')?.value || '';
  let rows = d.data.filter((r) => (!q || r.client.toLowerCase().includes(q)) && (!status || r.status === status));
  const nullsLast = (key, dir) => (a, b) => {
    const va = a[key], vb = b[key];
    if (va == null && vb == null) return b.total - a.total;
    if (va == null) return 1; if (vb == null) return -1;
    return dir * (va - vb) || b.total - a.total;
  };
  const sorters = {
    total: (a, b) => b.total - a.total, name: (a, b) => a.client.localeCompare(b.client),
    down: nullsLast('trend_pct', 1), up: nullsLast('trend_pct', -1),
    'yoy-down': nullsLast('yoy_pct', 1), 'yoy-up': nullsLast('yoy_pct', -1),
  };
  if (sort === 'down' || sort === 'up') rows = rows.filter((r) => r.prev3 > 0 || r.last3 > 0);
  rows = rows.slice().sort(sorters[sort] || sorters.total);
  heatTotal = rows.length;
  if (count !== 'all') rows = rows.slice(0, +count);
  heatShown = rows.length;
  return rows;
}
dash.draw('heat', (el) => {
  const rows = heatRows();
  const st = dash.data('clientTrend').status;
  if (!rows) { el.replaceChildren(msg(statusText(st))); return; }
  if (!rows.length) { el.replaceChildren(msg(t('Tidak ada klien yang cocok.'))); return; }
  const picked = dash.params().client || '';
  const table = document.createElement('table');
  table.className = 'cod-heat';
  table.dataset.source = 'clientTrend'; table.dataset.rowKey = 'client';
  const head = document.createElement('tr');
  const th = (text, field, cls) => { const h = document.createElement('th'); h.textContent = text; if (field) h.dataset.field = field; if (cls) h.className = cls; return h; };
  head.append(th(t('Klien'), 'client'), th(t('Tim'), 'team'), th(t('Total 2 th'), 'total', 'num'));
  MONTHS.forEach((m, i) => head.append(th(monthLabel(m).replace(' ', '\u00a0'), m, 'm' + (i % 12 === 0 ? ' yr' : ''))));
  head.append(th(t('3 bln terakhir'), 'trend_pct', 'num'), th(t('Status'), 'status'), th(t('vs 2025'), 'yoy_pct', 'num'));
  const thead = document.createElement('thead'); thead.appendChild(head);
  const tbody = document.createElement('tbody');
  const base = dash.colors[0];
  for (const r of rows) {
    const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.client);
    if (r.client === picked) tr.className = 'sel';
    const nameTd = document.createElement('td');
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cod-name'; btn.textContent = r.client; btn.title = r.client;
    btn.addEventListener('click', () => {
      dash.setParams({client: picked === r.client ? '' : r.client});
      document.querySelector('#client-detail')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
    nameTd.appendChild(btn);
    tr.append(nameTd, td(r.team), td(fmt(r.total), 'num'));
    const rowMax = d3.max(MONTHS, (m) => r[m]) || 1;
    MONTHS.forEach((m, i) => {
      const v = r[m], c = td(v ? fmt(v) : '·', 'cell' + (i % 12 === 0 ? ' yr' : ''));
      if (v) {
        const p = Math.round(14 + 76 * (v / rowMax));
        c.style.backgroundColor = `color-mix(in srgb, ${base} ${p}%, transparent)`;
        if (p > 58) c.style.color = '#fff';
      } else c.style.color = 'var(--color-fg-muted)';
      c.title = `${r.client} · ${monthLabel(m)}: ${units(v)}`;
      tr.appendChild(c);
    });
    tr.appendChild(changeCell(r.trend_pct));
    const [icon, cls] = STATUS_LOOK[r.status] || ['', ''];
    const sc = td(`${icon} ${t(r.status)}`); if (cls) sc.classList.add(cls);
    tr.append(sc, changeCell(r.yoy_pct));
    tbody.appendChild(tr);
  }
  table.append(thead, tbody);
  el.replaceChildren(table);
});
dash.draw('heat-count-note', (el) => {
  heatRows();
  el.textContent = dash.data('clientTrend').status === 'ok' ? tf('Menampilkan {0} dari {1} klien.', fmt(heatShown), fmt(heatTotal)) : '—';
});
['#heat-search', '#heat-sort', '#heat-count', '#heat-status'].forEach((sel) => document.querySelectorAll(sel).forEach((e) => {
  e.addEventListener(e.tagName === 'INPUT' ? 'input' : 'change', () => { dash.draw('heat'); dash.draw('heat-count-note'); });
}));

// ---------- selected client ----------
dash.draw('cd-name', (el) => { el.textContent = dash.params().client || '—'; });
dash.draw('cd-summary', (el) => {
  const c = dash.params().client, d = dash.data('clientTrend');
  const r = c && d.status === 'ok' ? d.data.find((x) => x.client === c) : null;
  el.textContent = r
    ? tf('Tim {0} · 2025: {1} · 2026: {2} ({3}) · Jul–Sep 2026: {4} → Okt–Des 2026: {5} · Status: {6}',
      r.team, units(r.total_2025), units(r.total_2026), pct(r.yoy_pct), fmt(r.prev3), fmt(r.last3), t(r.status))
    : (c ? t('Klien ini tidak punya order dengan filter yang sedang dipakai.') : '—');
});
dash.draw('cd-chart', (el) => {
  const d = dash.data('clientMonthly');
  if (d.status !== 'ok' || !d.data) { el.replaceChildren(msg(statusText(d.status))); return; }
  const rows = d.data;
  if (!rows.length) { el.replaceChildren(); return; }
  const W = Math.max(280, el.clientWidth), H = 240;
  const vmax = d3.max(rows, (r) => r.qty) || 1;
  const y = d3.scaleLinear().domain([0, vmax]).nice().range([H - 28, 18]);
  const ml = textWidth(fmt(y.domain()[1]));
  const x = d3.scaleBand().domain(rows.map((r) => r.month)).range([ml, W - 4]).paddingInner(0.2);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', tf('Grafik batang order per bulan untuk {0}', dash.params().client));
  svg.append('g').attr('class', 'cod-grid').selectAll('line').data(y.ticks(4)).join('line')
    .attr('x1', ml).attr('x2', W - 4).attr('y1', y).attr('y2', y);
  svg.append('g').selectAll('text').data(y.ticks(4)).join('text')
    .attr('x', ml - 6).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(fmt);
  const every = x.bandwidth() < 26 ? 3 : 1;
  svg.append('g').selectAll('text').data(rows.filter((r, i) => i % every === 0)).join('text')
    .attr('x', (r) => x(r.month) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text((r) => r.label);
  svg.append('g').selectAll('rect').data(rows).join('rect')
    .attr('x', (r) => x(r.month)).attr('width', x.bandwidth())
    .attr('y', (r) => y(r.qty)).attr('height', (r) => Math.max(0, y(0) - y(r.qty))).attr('rx', 2)
    .style('fill', (r) => r.year === '2025' ? dash.colors[0] : dash.colors[1]);
  if (x.bandwidth() >= 18) svg.append('g').selectAll('text').data(rows.filter((r) => r.qty)).join('text')
    .attr('x', (r) => x(r.month) + x.bandwidth() / 2).attr('y', (r) => y(r.qty) - 4).attr('text-anchor', 'middle').text((r) => fmt(r.qty));
  svg.append('line').attr('class', 'cod-base').attr('x1', ml).attr('x2', W - 4).attr('y1', y(0)).attr('y2', y(0));
  el.replaceChildren(svg.node());
  const tip = makeTip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect')
    .attr('x', (r) => x(r.month) - 1).attr('width', x.step()).attr('y', 0).attr('height', H - 28).attr('fill', 'transparent')
    .on('pointermove', (ev, r) => { const [px, py] = d3.pointer(ev, el); tip.show([[r.label, true], [units(r.qty)]], px, py); })
    .on('pointerleave', () => tip.hide());
});
dash.draw('cd-groups', (tb) => {
  const d = dash.data('clientGroups');
  if (d.status !== 'ok' || !d.data) { tb.replaceChildren(); return; }
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.type);
    tr.append(td(r.type), td(t(r.group)), td(fmt(r.y2025), 'num'), td(fmt(r.y2026), 'num'), changeCell(r.change_pct));
    return tr;
  }));
});

// ---------- monthly report ----------
dash.draw('report-body', (tb) => {
  const d = dash.data('monthReport');
  if (d.status !== 'ok' || !d.data) { const tr = document.createElement('tr'); tr.appendChild(td(statusText(d.status))); tb.replaceChildren(tr); return; }
  const run = partial();
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.month;
    tr.append(td(r.label + (r.month === run.month ? run.upto : '')), td(fmt(r.total), 'num'), changeCell(r.mom_pct), changeCell(r.yoy_pct),
      td(fmt(r.clients), 'num'), td(r.top_client || '—'), td(r.top_client_qty == null ? '—' : fmt(r.top_client_qty), 'num'), td(r.top_group ? t(r.top_group) : '—'));
    return tr;
  }));
});

// ---------- order detail ----------
const DETAIL_LIMIT = 300;
function detailRows() {
  const d = dash.data('orders');
  if (d.status !== 'ok') return null;
  const p = dash.params();
  return applyFilters(d.data).filter((r) => (!p.client || r.client === p.client) && (!p.dmonth || r.month === p.dmonth))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}
dash.draw('detail-body', (tb) => {
  const rows = detailRows();
  if (!rows) { const tr = document.createElement('tr'); tr.appendChild(td(statusText(dash.data('orders').status))); tb.replaceChildren(tr); return; }
  tb.replaceChildren(...rows.slice(0, DETAIL_LIMIT).map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = String(r.id);
    const date = LANG === 'ja' ? r.date.replace(/-/g, '/') : `${r.date.slice(8)} ${MON[+r.date.slice(5, 7) - 1]} ${r.date.slice(0, 4)}`;
    tr.append(td(date), td(r.code), td(r.client_raw), td(r.type), td(t(r.team)), td(t(r.pic)), td(t(r.client_type)), td(fmt(r.qty), 'num'));
    return tr;
  }));
});
dash.draw('detail-count', (el) => {
  const rows = detailRows();
  if (!rows) { el.textContent = '—'; return; }
  const p = dash.params();
  const scope = [p.client ? tf('klien {0}', p.client) : null, p.dmonth ? monthLabel(p.dmonth) : null].filter(Boolean).join(', ');
  el.textContent = tf('{0} baris, {1}{2}.', fmt(rows.length), units(total(rows)), scope ? ' · ' + scope : '') +
    (rows.length > DETAIL_LIMIT ? tf(' Ditampilkan {0} terbaru; pilih klien atau bulan untuk mempersempit.', fmt(DETAIL_LIMIT)) : '');
});
