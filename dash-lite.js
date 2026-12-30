// Small stand-in for the Claude dashboard runtime, so app.js runs unchanged on a plain web page.
// Data: the Web_Feed tab of the copy spreadsheet, published to the web as CSV (it follows the original file).
const FEED_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWghloF07NoG96MaobXZipKDTel9GfQpWo4sa_TPpqqfekY80pSWUWmpd4AdW49jVbPC5dBtxe9ysO/pub?gid=601401066&single=true&output=csv';
const dash = (() => {
  const DEFAULTS = {client: '', ctype: '', dmonth: '', group: '', team: ''};
  const calcs = {}, draws = {}, listeners = [];
  let loader, params = {...DEFAULTS};
  let results = {orders: {status: 'loading', data: null}};
  const redraw = (name) => {
    for (const [n, fn] of Object.entries(draws)) {
      if (name && n !== name) continue;
      document.querySelectorAll(`[data-draw="${n}"]`).forEach((el) => { try { fn(el); } catch (e) { console.error(n, e); } });
    }
  };
  const run = () => {
    for (const [id, c] of Object.entries(calcs)) {
      const ins = c.inputs.map((i) => results[i] || {status: 'error', data: null});
      const bad = ins.find((r) => r.status !== 'ok');
      try { results[id] = bad ? {status: bad.status, data: null} : {status: 'ok', data: c.fn(...ins.map((r) => r.data))}; }
      catch (e) { console.error(id, e); results[id] = {status: 'error', data: null}; }
    }
    // Listeners first: they unhide sections, and a chart drawn while hidden measures zero width.
    listeners.forEach((f) => f());
    redraw();
  };
  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => redraw(), 150); });
  return {
    colors: ['var(--series-1)', 'var(--series-2)'],
    loader: (id, o) => { loader = o; },
    calc: (id, o) => { calcs[id] = o; },
    draw: (name, fn) => { if (fn) draws[name] = fn; else redraw(name); },
    data: (id) => results[id] || {status: 'loading', data: null},
    params: () => params,
    setParams: (p) => { params = {...params, ...p}; run(); },
    resetParams: () => { params = {...DEFAULTS}; run(); },
    onData: (fn) => { listeners.push(fn); },
    start: async () => {
      run();
      try {
        const res = await fetch(FEED_URL, {cache: 'no-store'});
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const out = loader.fn({answer: await res.text(), items: []});
        results.orders = {status: 'ok', data: out.data || out};
      } catch (e) { console.error(e); results.orders = {status: 'error', data: null}; }
      run();
    },
  };
})();
