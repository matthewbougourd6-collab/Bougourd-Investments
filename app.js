{
// ================= config =================
const CFG = window.BI_CONFIG || {};
function previewStorage() {
  if (window.self === window.top) return;
  for (const key of ['localStorage','sessionStorage']) {
    try {
      const storage = window[key];
      storage.setItem('bi_probe','1'); storage.removeItem('bi_probe');
      return storage;
    } catch {}
  }
}
const frameStore = previewStorage();
const sb = window.supabase && CFG.supabaseUrl && CFG.supabaseAnonKey ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, ...(frameStore ? { storage: frameStore } : {}) } }) : null;
const authHash = /type=(invite|recovery|signup|magiclink)/.exec(location.hash || '');

// ================= helpers =================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const num = v => { if (v == null) return NaN; if (typeof v === 'number') return v; let s = String(v).trim(); if (!s || s === 'N/A' || s === '-') return NaN; const neg = /^\(.*\)$/.test(s) || s.includes('-'); s = s.replace(/[^0-9.]/g, ''); if (!s) return NaN; const n = parseFloat(s); return neg ? -n : n };
const pct = v => { const n = num(v); return String(v).includes('%') ? n / 100 : n };
const usd = (n, d = 2) => isFinite(n) ? (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const bigUsd = n => { const s = usd(n); const i = s.lastIndexOf('.'); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<span class="c">' + esc(s.slice(i)) + '</span>' };
const sgn = (n, d = 2) => isFinite(n) ? (n > 0 ? '+' : '') + usd(n, d) : '—';
const pc = (n, d = 2) => isFinite(n) ? (n > 0 ? '+' : '') + (n * 100).toFixed(d) + '%' : '—';
const cls = n => n > 0 ? 'up' : n < 0 ? 'dn' : '';
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const pdate = s => { s = String(s || '').trim(); let m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([A-Za-z]{3,})[\s-]+(\d{4})/); if (m && MON[m[2].slice(0, 3).toLowerCase()] != null) return new Date(+m[3], MON[m[2].slice(0, 3).toLowerCase()], +m[1]); m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], m[2] - 1, +m[3]); m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], m[2] - 1, +m[1]); return null };
const dfmt = d => d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)) } catch (e) { return null } };
const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600) };
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms) } };
// Drag-and-drop reordering that works with mouse, trackpad and touch.
function sortable(box, itemSel, onDone, handleSel) {
  if (!box || box._sortable) return; box._sortable = 1;
  box.addEventListener('pointerdown', e => {
    if (e.button) return;
    const h = e.target.closest(handleSel || itemSel); if (!h || !box.contains(h)) return;
    const it = h.closest(itemSel); if (!it || it.parentElement !== box) return;
    const touch = e.pointerType === 'touch', sx = e.clientX, sy = e.clientY; let lx = sx, ly = sy, started = false, ghost, dx, dy, timer;
    if (!touch) e.preventDefault();
    const kids = () => [...box.children].filter(c => c.matches(itemSel));
    const begin = () => {
      started = true; clearTimeout(timer); const r0 = it.getBoundingClientRect(); dx = sx - r0.left; dy = sy - r0.top;
      ghost = it.cloneNode(true); ghost.classList.add('drag-ghost'); Object.assign(ghost.style, { width: r0.width + 'px', height: r0.height + 'px', left: '0px', top: '0px', transform: `translate(${lx - dx}px,${ly - dy}px)` });
      document.body.appendChild(ghost); it.classList.add('sorting'); document.body.classList.add('is-sorting'); if (navigator.vibrate && touch) navigator.vibrate(15);
    };
    if (touch) timer = setTimeout(begin, handleSel ? 0 : 320);
    const block = ev => { if (started) ev.preventDefault() };
    const move = ev => {
      lx = ev.clientX; ly = ev.clientY;
      if (!started) { const d = Math.hypot(lx - sx, ly - sy); if (touch) { if (d > 8) end() } else if (d > 5) begin(); return }
      ghost.style.transform = `translate(${lx - dx}px,${ly - dy}px)`;
      const over = document.elementFromPoint(lx, ly)?.closest(itemSel);
      if (over && over !== it && over.parentElement === box) { const k = kids(); box.insertBefore(it, k.indexOf(over) > k.indexOf(it) ? over.nextSibling : over) }
      if (ly < 70) scrollBy(0, -12); else if (ly > innerHeight - 70) scrollBy(0, 12);
    };
    const end = () => {
      clearTimeout(timer); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); document.removeEventListener('touchmove', block);
      if (!started) return;
      ghost.remove(); it.classList.remove('sorting'); document.body.classList.remove('is-sorting');
      const stop = ev => { ev.preventDefault(); ev.stopPropagation() }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 50);
      onDone(kids().map(c => c.dataset.sid));
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); document.addEventListener('touchmove', block, { passive: false });
  });
}
function bindWorldDrag() {
  $$('[data-times]').forEach(b => sortable(b, '.tc', ids => { SET.timeOrder = ids.concat(SET.timeOrder.filter(k => !ids.includes(k))); saveSettings(); renderWorld() }));
  $$('[data-weather]').forEach(b => sortable(b, '.wxc', ids => { SET.wxOrder = ids.concat(SET.wxOrder.filter(k => !ids.includes(k))); saveSettings(); renderWorld() }));
  $$('.wrow').forEach(b => sortable(b, '.wgroup', ids => { SET.groupOrder = ids; saveSettings(); renderWorld() }, '.glabel'));
}
const HANDLE = '<span class="drag-h" title="Drag to move" aria-label="Drag to move"><svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor"><circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/><circle cx="3" cy="8" r="1.5"/><circle cx="9" cy="8" r="1.5"/><circle cx="3" cy="13" r="1.5"/><circle cx="9" cy="13" r="1.5"/></svg></span>';

// ================= logo =================
const LOGO = (h = 26) => `<svg height="${h}" viewBox="0 0 48 30" aria-label="MB" role="img"><defs><linearGradient id="lg${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--acc) 45%,#fff)"/><stop offset=".45" style="stop-color:var(--acc)"/><stop offset="1" style="stop-color:var(--acc2)"/></linearGradient></defs><text x="24" y="24" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-weight="700" font-size="29" letter-spacing="-1" fill="url(#lg${h})">MB</text><path d="M7 28.2h34" stroke="url(#lg${h})" stroke-width=".8"/></svg>`;
$('#brandPub').innerHTML = LOGO(30) + '<b>Bougourd Investments</b>';
$('#brandApp').innerHTML = LOGO(28) + '<b>Bougourd Investments</b>';

// ================= look: templates, fonts, settings =================
const TEMPLATES = {
  gold:     { name: 'Black & gold',   acc: '#e2c275', acc2: '#b8913f', ink: '#1a1205', dark: ['#050506', '#0b0b0d'], light: ['#f6f4ef', '#ffffff'] },
  midnight: { name: 'Midnight navy',  acc: '#d9b56a', acc2: '#a9853d', ink: '#1a1205', dark: ['#060a14', '#0c1322'], light: ['#f2f4f9', '#ffffff'] },
  emerald:  { name: 'Emerald',        acc: '#4fd1a1', acc2: '#2a9d74', ink: '#03140c', dark: ['#040807', '#09110e'], light: ['#f1f7f4', '#ffffff'] },
  sapphire: { name: 'Sapphire',       acc: '#7aa8ff', acc2: '#4a72d1', ink: '#050a18', dark: ['#05070d', '#0b1020'], light: ['#f3f6fc', '#ffffff'] },
  rose:     { name: 'Rose gold',      acc: '#f0b3a5', acc2: '#c97f6f', ink: '#1a0b07', dark: ['#0a0707', '#130d0c'], light: ['#fbf5f3', '#ffffff'] },
  mono:     { name: 'Monochrome',     acc: '#e9e9e6', acc2: '#9b9b97', ink: '#111111', dark: ['#060606', '#0e0e0e'], light: ['#f5f5f3', '#ffffff'] },
};
const FONTS = ['Geist', 'Inter', 'Manrope', 'DM Sans', 'Space Grotesk', 'IBM Plex Sans', 'Outfit', 'Playfair Display', 'Cormorant Garamond'];
const FIG = { s: 'clamp(30px,3.4vw,42px)', m: 'clamp(36px,4.4vw,54px)', l: 'clamp(44px,5.8vw,74px)' };
const KPI = { s: 'clamp(19px,1.8vw,23px)', m: 'clamp(21px,2.1vw,27px)', l: 'clamp(24px,2.5vw,33px)' };

const PAGES = [
  ['overview', 'Overview', 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z'],
  ['manage', 'Manage fund', 'M12 5v14M5 12h14', 'mgr'],
  ['requests', 'Requests', 'M4 4h16v12H5.2L4 17.2zM8 9h8M8 12h5', 'mgr'],
  ['holdings', 'Total investment holdings', 'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4'],
  ['performance', 'YOY vs S&P & Nasdaq', 'M3 17l5-5 4 3 8-8M15 7h5v5'],
  ['planning','Wealth planner','M3 20h18M5 16l5-6 4 3 6-9','mgr'],
  ['monthly', 'Monthly returns', 'M4 20V10M10 20V4M16 20v-8M22 20H2'],
  ['order-book', 'Order book', 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h3'],
  ['weight', 'Total portfolio weight', 'M12 3a9 9 0 1 0 9 9h-9z M14 2.5V10h7.5A8 8 0 0 0 14 2.5z'],
  ['betting-fund', 'Betting fund', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18'],
  ['bet-tracker', 'Bet tracker', 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9'],
  ['trading', 'Trading portfolio', 'M7 3v18M7 7h-2v8h2M17 3v18M17 9h-2v4h2M12 6v12M12 10h-2v4h2'],
  ['trade-history', 'Trade history log', 'M12 8v4l3 2M3.5 12a8.5 8.5 0 1 0 2.5-6M3 3v4h4'],
  ['market-clock', 'Market clock', 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
  ['settings', 'Settings', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  ['support', 'Contact us', 'M4 6h16v12H4zM4 7l8 6 8-6'],
];
const PAGE_IDS = PAGES.map(p => p[0]);
const WIDGETS = [
  ['total', 'Total holdings', 12], ['chart', 'Portfolio value chart', 12], ['funds', 'Fund cards', 12],
  ['quick', 'Quick actions (manager)', 6, 'mgr'], ['reqs', 'Pending requests (manager)', 6, 'mgr'],
  ['movers', "Today's movers", 6], ['bench', 'Against the market', 6], ['weightw', 'Portfolio weight', 6], ['recent', 'Recent orders', 6],
];
const DEFAULTS = () => ({
  mode: 'dark', template: 'gold', accent: '', fontBody: 'Geist', fontHead: 'Geist', scale: 100, figure: 'm', density: 'comfortable', sidebar: 'full',
  view: 'manager', start: 'overview',
  pages: PAGES.map(p => ({ id: p[0], name: '', hidden: false })),
  widgets: WIDGETS.map(w => ({ id: w[0], size: w[2], hidden: false })),
  timeOrder: ['here', 'Dubai', 'London', 'Guernsey', 'Bangkok', 'New York'], wxOrder: ['here', 'Dubai', 'London', 'Guernsey', 'Bangkok', 'New York'],
  hideTime: ['Guernsey'], hideWx: [], v: 3, charts: {}, layouts: {}, groupOrder: ['times', 'weather'], custom: [],
});
let SET = DEFAULTS();

function normalise(s) {
  const d = DEFAULTS(); const old = s && !(s.v >= 3); s = Object.assign(d, s || {});
  if (old) { s.hideTime = [...new Set([...(s.hideTime || []), 'Guernsey'])]; s.v = 3 }
  const pids = new Set(s.pages.map(p => p.id)); PAGES.forEach(p => { if (!pids.has(p[0])) s.pages.push({ id: p[0], name: '', hidden: false }) });
  s.pages = s.pages.filter(p => PAGE_IDS.includes(p.id));
  const wids = new Set(s.widgets.map(w => w.id)); WIDGETS.forEach(w => { if (!wids.has(w[0])) s.widgets.push({ id: w[0], size: w[2], hidden: false }) });
  s.widgets = s.widgets.filter(w => WIDGETS.some(x => x[0] === w.id));
  s.custom = (s.custom || []).filter(c => c && c.n && c.tz);
  ['timeOrder', 'wxOrder'].forEach(k => { const all = d[k].concat(s.custom.map(c => c.n)); s[k] = [...new Set(s[k])].filter(x => all.includes(x)).concat(all.filter(x => !s[k].includes(x))) });
  return s;
}
function fontLink(list) {
  const fam = [...new Set(['Geist', 'Cormorant Garamond', ...list])].map(f => 'family=' + f.replace(/ /g, '+') + (f === 'Cormorant Garamond' ? ':wght@500;600;700' : ':wght@300;400;500;600')).join('&');
  const href = `https://fonts.googleapis.com/css2?${fam}&family=Geist+Mono:wght@400;500&display=swap`;
  if ($('#fontsheet').getAttribute('href') !== href) $('#fontsheet').setAttribute('href', href);
}
function applyLook(s = SET) {
  const t = TEMPLATES[s.template] || TEMPLATES.gold, light = s.mode === 'light';
  const acc = s.accent || t.acc;
  const vars = {
    '--acc': acc, '--acc2': s.accent ? `color-mix(in srgb, ${s.accent} 70%, #000)` : t.acc2, '--acc-ink': t.ink,
    '--bg': (light ? t.light : t.dark)[0], '--bg2': (light ? t.light : t.dark)[1],
    '--fs': (16 * (s.scale || 100) / 100).toFixed(2) + 'px', '--big': FIG[s.figure] || FIG.m, '--kpi': KPI[s.figure] || KPI.m,
    '--f-body': `"${s.fontBody}",Inter,system-ui,sans-serif`, '--f-head': `"${s.fontHead}",Inter,system-ui,sans-serif`,
    '--pad': s.density === 'compact' ? '14px' : '20px', '--gap': s.density === 'compact' ? '10px' : '16px', '--r': s.density === 'compact' ? '14px' : '18px',
  };
  for (const k in vars) document.documentElement.style.setProperty(k, vars[k]);
  document.documentElement.dataset.mode = light ? 'light' : 'dark';
  $('#app').classList.toggle('icons', s.sidebar === 'icons');
  fontLink([s.fontBody, s.fontHead]);
  $$('[data-theme-toggle]').forEach(b => { b.setAttribute('aria-checked', light ? 'false' : 'true'); b.innerHTML = '<span class="ts-ico sun"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></span><span class="ts-ico moon"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></span><span class="knob"></span>' });
  store('bi_look', { vars, mode: s.mode });
}
const saveRemote = debounce(async () => {
  if (!sb || !S.inv) return;
  await sb.from('user_settings').upsert({ user_id: S.inv.id, settings: SET, updated_at: new Date().toISOString() });
}, 800);
function saveSettings() {
  ['timeOrder', 'wxOrder', 'hideTime', 'hideWx'].forEach(k => { if (Array.isArray(SET[k])) SET[k] = [...new Set(SET[k])] });
  store('bi_settings_last', SET);
  if (S.inv) store('bi_settings_' + S.inv.id, SET);
  applyLook(); saveRemote();
}
SET = normalise(store('bi_settings_last'));
const pageName = id => { const p = SET.pages.find(x => x.id === id); return (p && p.name) || (PAGES.find(x => x[0] === id) || [])[1] || id };
applyLook();

// ================= places, clocks, weather =================
const PLACES = [
  { n: 'Dubai', tz: 'Asia/Dubai', lat: 25.2048, lon: 55.2708, bbc: '292223' },
  { n: 'London', tz: 'Europe/London', lat: 51.5072, lon: -0.1276, bbc: '2643743' },
  { n: 'Guernsey', tz: 'Europe/Guernsey', lat: 49.4598, lon: -2.5353, bbc: '3042287' },
  { n: 'Bangkok', tz: 'Asia/Bangkok', lat: 13.7563, lon: 100.5018, bbc: '1609350' },
  { n: 'New York', tz: 'America/New_York', lat: 40.7128, lon: -74.006, bbc: '5128581' },
];
let HERE = store('bi_here2'); // {n, tz, lat, lon, bbc, at}
if (HERE && HERE.v !== 2 && HERE.n) geoId(HERE.n, HERE.lat, HERE.lon).then(id => { if (id) { HERE.bbc = id; HERE.v = 2; store('bi_here2', HERE); renderWorld() } });
const WX = {}; // name -> {t, c, day}
const ALL = () => PLACES.concat((SET && SET.custom) || []);
const bbcUrl = p => p.bbc ? 'https://www.bbc.com/weather/' + p.bbc : 'https://www.bbc.com/weather/search?s=' + encodeURIComponent(p.n);
// BBC Weather pages use GeoNames place ids. Find the nearest named place to a point.
async function geoId(name, lat, lon) {
  try { const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&name=' + encodeURIComponent(name)); const g = (await r.json()).results || [];
    if (!g.length) return ''; const d = x => isFinite(lat) ? Math.hypot(x.latitude - lat, x.longitude - lon) : 0; g.sort((a, b) => d(a) - d(b)); return isFinite(lat) && d(g[0]) > 1 ? '' : String(g[0].id) } catch (e) { return '' }
}
const WMO = c => c == 0 ? 'Clear' : c <= 2 ? 'Partly cloudy' : c == 3 ? 'Overcast' : c < 50 ? 'Fog' : c < 58 ? 'Drizzle' : c < 68 ? 'Rain' : c < 78 ? 'Snow' : c < 83 ? 'Showers' : c < 87 ? 'Snow showers' : 'Thunderstorm';
const WXI = (c, night, s = 24) => {
  const sun = night ? '<path d="M15.5 4.5a7 7 0 1 0 4 12.6A8 8 0 0 1 15.5 4.5z" fill="#e8dcb8"/>' : '<circle cx="12" cy="10" r="4.6" fill="#f4c95d"/><g stroke="#f4c95d" stroke-width="1.6" stroke-linecap="round"><path d="M12 1.8v2M12 16.2v2M3.8 10h2M18.2 10h2M6.2 4.2l1.4 1.4M16.4 14.4l1.4 1.4M6.2 15.8l1.4-1.4M16.4 5.6l1.4-1.4"/></g>';
  const cl = (x, y, k, f) => `<path transform="translate(${x} ${y}) scale(${k})" d="M6 16h11a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 6.2 8.6 3.8 3.8 0 0 0 6 16z" fill="${f}"/>`;
  const drops = col => `<g stroke="${col}" stroke-width="1.6" stroke-linecap="round"><path d="M8 19.5l-1 2.5M12.5 19.5l-1 2.5M17 19.5l-1 2.5"/></g>`;
  let g;
  if (c == null || c < 0) g = `<g opacity=".5"><g transform="translate(-3 -3) scale(.85)">${sun}</g>${cl(2, 4, 1, '#9aa2a7')}</g>`;
  else if (c == 0) g = sun; else if (c <= 2) g = `<g transform="translate(-3 -3) scale(.85)">${sun}</g>` + cl(2, 4, 1, '#e6e9eb');
  else if (c == 3) g = cl(-2, 0, .75, '#8a9297') + cl(1, 3, 1, '#cfd4d7');
  else if (c < 50) g = cl(0, 0, 1, '#b5bcc0') + '<g stroke="#8a9297" stroke-width="1.5" stroke-linecap="round"><path d="M4 19h16M6 22h12"/></g>';
  else if (c < 68 || (c >= 80 && c < 83)) g = cl(0, -1, 1, '#c4cacd') + drops('#7fc3ff');
  else if (c < 87) g = cl(0, -1, 1, '#d9dee0') + '<g fill="#fff"><circle cx="8" cy="20.5" r="1.2"/><circle cx="12.5" cy="21.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/></g>';
  else g = cl(0, -2, 1, '#9aa2a7') + '<path d="M13 15l-3 5h3l-2 4 5-6h-3l2-3z" fill="#f4c95d"/>';
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${g}</svg>`;
};
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const placesList = () => {
  const list = ALL().map(p => ({ ...p }));
  if (HERE) { const m = ALL().find(p => same(p.n, HERE.n)); if (m) HERE.n = m.n }
  if (HERE && !list.some(p => p.n === HERE.n || (Math.abs(p.lat - HERE.lat) < .3 && Math.abs(p.lon - HERE.lon) < .3))) list.unshift({ ...HERE, here: true });
  else if (HERE) list.forEach(p => { if (p.n === HERE.n || (Math.abs(p.lat - HERE.lat) < .3 && Math.abs(p.lon - HERE.lon) < .3)) p.here = true });
  return list;
};
async function loadWeather() {
  const list = placesList();
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + list.map(p => p.lat).join(',') + '&longitude=' + list.map(p => p.lon).join(',') + '&current=temperature_2m,weather_code,is_day&timezone=auto');
    if (r.ok) {
      const j = await r.json(); const arr = Array.isArray(j) ? j : [j];
      arr.forEach((x, i) => { WX[list[i].n] = { t: x.current.temperature_2m, c: x.current.weather_code, day: x.current.is_day === 1 }; if (list[i].here && x.timezone && HERE) { HERE.tz = x.timezone; store('bi_here2', HERE) } });
      renderWorld(); return;
    }
  } catch (e) { }
  if (sb) { const { data } = await sb.from('weather').select('city,temp_c,code,is_day'); (data || []).forEach(w => { if (w.temp_c != null && !WX[w.city]) WX[w.city] = { t: +w.temp_c, c: w.code, day: w.is_day } }); renderWorld() }
}
async function locate(ask) {
  if (HERE && Date.now() - (HERE.at || 0) < 6 * 3600e3 && !ask) return;
  const fallback = async () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dubai'; const name = tz.split('/').pop().replace(/_/g, ' ');
    try { const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(name)); const g = (await r.json()).results?.[0]; if (g) { HERE = { n: g.name, tz, lat: g.latitude, lon: g.longitude, bbc: g.id ? String(g.id) : '', at: Date.now(), approx: true }; store('bi_here2', HERE); loadWeather() } } catch (e) { }
  };
  if (!navigator.geolocation || !ask) return HERE ? null : fallback();
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude: lat, longitude: lon } = pos.coords;
    let n = 'Your location', bbc = '';
    try {
      const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
      const j = await r.json(); n = j.city || j.locality || j.principalSubdivision || n;
      const geo = (j.localityInfo?.administrative || []).concat(j.localityInfo?.informative || []).filter(x => x.geonameId).pop();
      const cityGeo = (j.localityInfo?.administrative || []).find(x => x.name === j.city && x.geonameId);
      bbc = String((cityGeo || geo || {}).geonameId || '');
    } catch (e) { }
    bbc = (await geoId(n, lat, lon)) || bbc;
    HERE = { n, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lat, lon, bbc, at: Date.now(), v: 2 }; store('bi_here2', HERE); loadWeather();
  }, fallback, { timeout: 8000, maximumAge: 3600e3 });
}

// ================= market hours =================
const HOL = new Set(['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24']);
const EARLY = new Set(['2026-12-24', '2027-11-26']);
const parts = (t, tz) => { const o = {}; for (const p of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t))) o[p.type] = p.value; return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second } };
const z2u = (y, m, d, h, mi, tz) => { const want = Date.UTC(y, m - 1, d, h, mi); let t = want; for (let i = 0; i < 3; i++) { const p = parts(t, tz); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) } return t };
const sess = (y, m, d) => { const k = `${y}-${pad(m)}-${pad(d)}`; const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); if (wd == 0 || wd == 6 || HOL.has(k)) return null; const e = EARLY.has(k); return { open: z2u(y, m, d, 9, 30, 'America/New_York'), close: z2u(y, m, d, e ? 13 : 16, 0, 'America/New_York'), pre: z2u(y, m, d, 4, 0, 'America/New_York'), early: e } };
const market = now => { const p = parts(now, 'America/New_York'); const b = Date.UTC(p.y, p.m - 1, p.d); for (let i = 0; i < 12; i++) { const x = new Date(b + i * 864e5); const s = sess(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); if (!s) continue; if (now < s.open) return { open: false, next: s.open, s, phase: now >= s.pre && i == 0 ? 'Pre-market' : 'Closed' }; if (now < s.close) return { open: true, next: s.close, s, phase: 'Open' } } return { open: false, next: now, s: null, phase: 'Closed' } };
const dur = ms => { let t = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(t / 86400); t %= 86400; const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (d ? d + 'd ' : '') + pad(h) + ':' + pad(m) + ':' + pad(s) };
const tfmt = (t, tz, o = {}) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, o)).format(new Date(t));

const orderedPlaces = key => { const list = placesList(); const here = list.find(p => p.here); const ord = SET[key] || []; const hidden = SET[key === 'timeOrder' ? 'hideTime' : 'hideWx'] || [];
  const byKey = k => k === 'here' ? (here && !ALL().some(p => p.n === here.n) ? here : null) : list.find(p => p.n === k);
  const seen = new Set();
  return [...new Set(ord)].map(byKey).filter(Boolean).filter(p => { const n = p.n.trim().toLowerCase(); if (seen.has(n)) return false; seen.add(n); return true }).filter(p => !hidden.includes(ALL().some(x => x.n === p.n) ? p.n : 'here')) };
const hereSeparate = () => placesList().some(p => p.here && !ALL().some(x => x.n === p.n));
const hereCity = () => (placesList().find(p => p.here && ALL().some(x => x.n === p.n)) || {}).n;
const placeKey = p => ALL().some(x => x.n === p.n) ? p.n : 'here';
function renderWorld() {
  if (document.body.classList.contains('is-sorting')) return;
  const now = Date.now(), mk = market(now);
  const times = orderedPlaces('timeOrder').map(p => `<div class="tc${p.here ? ' here' : ''}" data-sid="${placeKey(p)}" title="${esc(p.n)} local time">${(k => `<button class="chip-x" data-hide="${k}" data-hk="hideTime" aria-label="Remove ${esc(p.n)}" title="Remove">×</button>`)(placeKey(p))}<small>${p.here ? '<i class="pin"></i>' : ''}${esc(p.n)}</small><b>${tfmt(now, p.tz)}</b></div>`).join('');
  const wx = orderedPlaces('wxOrder').map(p => { const w = WX[p.n]; const night = w ? !w.day : (() => { const h = parts(now, p.tz).h; return h < 6 || h >= 18 })();
    return `<a class="wxc${p.here ? ' here' : ''}" data-sid="${placeKey(p)}" draggable="false" href="${esc(bbcUrl(p))}" target="_blank" rel="noopener" title="${esc(p.n)}${w ? ' · ' + WMO(w.c) : ''} · BBC forecast">${(k => `<button class="chip-x" data-hide="${k}" data-hk="hideWx" aria-label="Remove ${esc(p.n)}" title="Remove">×</button>`)(placeKey(p))}${WXI(w ? w.c : -1, night, 22)}<span><b>${w && isFinite(w.t) ? Math.round(w.t) + '°' : '–°'}</b><small>${esc(p.n)}</small></span></a>` }).join('');
  $$('.wrow').forEach(r => {
    const order = SET.groupOrder || ['times','weather'];
    order.forEach((k,i) => {
      const el = r.querySelector('[data-sid="' + k + '"]');
      if (el && r.children[i] !== el) r.insertBefore(el,r.children[i] || null);
    });
  });
  for (const [selector, html] of [['[data-times]',times],['[data-weather]',wx]]) {
    $$(selector).forEach(el => {
      if (el._lastMarkup !== html) {
        el.innerHTML = html;
        el._lastMarkup = html;
      }
    });
  }
  const pr = mk.open && mk.s ? (now - mk.s.open) / (mk.s.close - mk.s.open) : 0;
  const mkHTML = `<span class="mk-dot${mk.open ? ' on' : ''}"></span><span class="mk-t"><small>${mk.open ? 'NYSE open · closes in' : mk.phase === 'Pre-market' ? 'Pre-market · opens in' : 'NYSE closed · opens in'}</small><b>${dur(mk.next - now)}</b></span>${mk.open ? `<span class="mk-bar"><i style="width:${(pr * 100).toFixed(1)}%"></i></span>` : ''}`;
  $$('[data-market]').forEach(e => { e.innerHTML = mkHTML; e.setAttribute('href', authed ? '#market-clock' : '#home') });
}

// ================= state =================
const S = { main: {}, feed: {}, bet: {}, trd: {}, err: {}, inv: null, q: {}, reqs: [], writes: [], syms: [] };
let authed = false, chans = [], qPoll = 0, lastQ = 0, cur = '';
const isMgr = () => S.inv && S.inv.role === 'Owner' && SET.view === 'manager';

// ================= charts =================
const CHART_STYLES = [['area', 'Area'], ['line', 'Line'], ['smooth', 'Smooth'], ['glow', 'Neon glow'], ['steps', 'Stepped'], ['bars', 'Bars'], ['dots', 'Dots']];
const chartSel = key => `<select class="chs" data-chs="${key}" aria-label="Chart style">${CHART_STYLES.map(([v, l]) => `<option value="${v}"${(SET.charts[key] || 'area') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
const smoothPath = P => { if (P.length < 3) return P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(''); let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]; d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}` } return d };
function lineChart(el, series, o = {}) {
  if (!el) return;
  const style = (o.key && SET.charts[o.key]) || 'area';
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const all = series.flatMap(s => s.pts); if (all.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Not enough data yet</text>`; return }
    const L = W < 520 ? 44 : 58, R = 12, T = 14, B = 26;
    const x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x));
    let y0 = Math.min(...all.map(p => p.y)), y1 = Math.max(...all.map(p => p.y)); const pv = (y1 - y0) * .08 || Math.abs(y1) * .05 || 1; y0 -= pv; y1 += pv;
    const X = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - R), Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    const step = (() => { const r = (y1 - y0) / 4, m = Math.pow(10, Math.floor(Math.log10(r))); return [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= r) })();
    const fy = o.fy || (v => Math.abs(v) >= 1000 ? '$' + (v / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'k' : usd(v, 0));
    let g = ''; for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--ln)" stroke-dasharray="2 5"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fy(v)}</text>`;
    const nT = W < 520 ? 3 : 6; for (let i = 0; i <= nT; i++) { const t = x0 + (x1 - x0) * i / nT; g += `<text x="${X(t)}" y="${H - 6}" text-anchor="${i == 0 ? 'start' : i == nT ? 'end' : 'middle'}">${new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</text>` }
    let p = `<defs><linearGradient id="g${el.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity="${style === 'glow' ? .32 : .22}"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient><filter id="f${el.id}" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    series.forEach((s, i) => {
      const P = s.pts.map(q => [X(q.x), Y(q.y)]), base = H - B, col = s.c || 'var(--acc)';
      let d;
      if (style === 'smooth') d = smoothPath(P);
      else if (style === 'steps') d = P.map((q, j) => j ? `H${q[0].toFixed(1)}V${q[1].toFixed(1)}` : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');
      else d = P.map((q, j) => (j ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
      if (style === 'bars') { const bw = Math.max(1, (W - L - R) / P.length * .7); p += P.map((q, j) => `<rect x="${(q[0] - bw / 2).toFixed(1)}" y="${q[1].toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, base - q[1]).toFixed(1)}" rx="${Math.min(2, bw / 2)}" fill="${j === P.length - 1 ? col : `url(#g${el.id})`}" stroke="${col}" stroke-opacity=".35" stroke-width=".5"/>`).join(''); return }
      if (style === 'dots') { p += P.map((q, j) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${j === P.length - 1 ? 3.5 : 1.8}" fill="${col}" opacity="${(.35 + .65 * j / P.length).toFixed(2)}"/>`).join(''); return }
      if (i == 0 && style !== 'line') p += `<path d="${d}L${P.at(-1)[0]} ${base}L${P[0][0]} ${base}Z" fill="url(#g${el.id})"/>`;
      p += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${style === 'glow' ? 2.2 : i == 0 ? 1.8 : 1.3}" stroke-linejoin="round" stroke-linecap="round"${style === 'glow' ? ` filter="url(#f${el.id})"` : ''}/>`;
      if (i == 0) p += `<circle cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="3.5" fill="${col}"/>`;
    });
    svg.innerHTML = g + p + `<line id="cx" y1="${T}" y2="${H - B}" stroke="var(--mu)" stroke-dasharray="3 4" visibility="hidden"/><circle id="cd" r="5" fill="var(--bg)" stroke="var(--acc)" stroke-width="2" visibility="hidden"/><rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent"/>`;
    const pts = series[0].pts;
    svg.onpointermove = e => {
      const r = svg.getBoundingClientRect(), mx = e.clientX - r.left; let k = 0, b = 1e18; pts.forEach((q, j) => { const dd = Math.abs(X(q.x) - mx); if (dd < b) { b = dd; k = j } }); const q = pts[k];
      const cx = svg.querySelector('#cx'), cd = svg.querySelector('#cd'); cx.setAttribute('x1', X(q.x)); cx.setAttribute('x2', X(q.x)); cx.setAttribute('visibility', 'visible'); cd.setAttribute('cx', X(q.x)); cd.setAttribute('cy', Y(q.y)); cd.setAttribute('visibility', 'visible');
      tip.style.display = 'block'; tip.textContent = dfmt(new Date(q.x)) + '  ·  ' + (o.ft || (v => usd(v)))(q.y); const tw = tip.offsetWidth; tip.style.left = Math.min(Math.max(0, X(q.x) - tw / 2), W - tw) + 'px'; tip.style.top = '0px';
    };
    svg.onpointerleave = () => { tip.style.display = 'none'; svg.querySelectorAll('#cx,#cd').forEach(n => n.setAttribute('visibility', 'hidden')) };
  };
  new ResizeObserver(draw).observe(svg); draw();
}
function donut(el, items) {
  if (!el) return [];
  const svg = el.querySelector('svg'); const pal = ['var(--acc)', 'var(--acc2)', '#9fd8ff', '#5c9fd6', '#c9c3ff', '#7fd8b0', '#7a7f85', '#e2e6e8'];
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; const r = Math.min(W, H) / 2 - 6, ir = r * .64, cx = W / 2, cy = H / 2; let a = -Math.PI / 2, h = ''; const tot = items.reduce((s, i) => s + i.v, 0) || 1;
    items.forEach((it, i) => { const f = it.v / tot, a2 = a + f * Math.PI * 2 - 0.0001, lg = f > .5 ? 1 : 0; const P = (rr, aa) => (cx + rr * Math.cos(aa)).toFixed(2) + ' ' + (cy + rr * Math.sin(aa)).toFixed(2); h += `<path d="M${P(r, a)}A${r} ${r} 0 ${lg} 1 ${P(r, a2)}L${P(ir, a2)}A${ir} ${ir} 0 ${lg} 0 ${P(ir, a)}Z" fill="${pal[i % pal.length]}" stroke="var(--bg)" stroke-width="3"><title>${esc(it.n)} ${(f * 100).toFixed(2)}%</title></path>`; a += f * Math.PI * 2 });
    h += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" style="font:300 ${Math.max(24, Math.min(34, r * .24)).toFixed(0)}px var(--f-head);fill:var(--ink);letter-spacing:-.03em">${usd(tot, 0)}</text><text x="${cx}" y="${cy + 24}" text-anchor="middle">${items.length} holdings</text>`; svg.innerHTML = h;
  };
  new ResizeObserver(draw).observe(svg); draw(); return pal;
}
const figHTML = (id, c = '') => `<div class="fig ${c}" id="${id}"><svg></svg><div class="tip"></div></div>`;

// ================= derived data =================
const rows = (a, from = 1) => (a || []).slice(from).filter(r => r && r.some(c => String(c).trim() !== ''));
function quotes() { const m = {}; Object.values(S.q).forEach(q => { m[q.name] = { p: +q.price, ch: +q.change, cp: +q.change_pct, pc: +q.prev_close, t: q.quote_time, ty: q.kind, tk: q.symbol } }); return m }
// The sheet's own valuation is the official figure. A holding moves away from it only
// when its live quote belongs to a trading session after the sheet's "Last valuation" date.
const valDate = () => { const r = rows(S.main.weight).find(r => /last valuation/i.test(r[0])); const d = r && pdate(r[1]); return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '' };
const nyDate = t => { if (!t) return ''; const p = parts(Date.parse(t), 'America/New_York'); return `${p.y}-${pad(p.m)}-${pad(p.d)}` };
function holdings() {
  const q = quotes(), avg = {}, vd = valDate(); rows(S.main.avg).forEach(r => { avg[r[0]] = { p: num(r[3]) || num(r[1]), sh: num(r[4]) || num(r[2]) } });
  return rows(S.main.weight).filter(r => isFinite(num(r[3])) && !/total|last/i.test(r[0])).map(r => {
    const sh = num(r[3]), sv = num(r[2]), qq = q[r[0]] || {}; const a = avg[r[0]] || {};
    const live = isFinite(qq.ch) && isFinite(sv) && vd && nyDate(qq.t) > vd;
    const val = isFinite(sv) ? sv + (live ? qq.ch * sh : 0) : sh * qq.p;
    const px = isFinite(qq.p) ? qq.p : sv / sh;
    return { n: r[0], sh, sheetVal: sv, px, ch: qq.ch, cp: qq.cp, day: isFinite(qq.ch) ? qq.ch * sh : NaN, live, val, avg: a.p, cost: a.p * sh, pl: val - a.p * sh, tk: qq.tk || '' };
  });
}
function dashVal(label) { for (const r of S.main.dash || []) for (let i = 0; i < r.length - 1; i++) if (String(r[i]).trim() == label) return r[i + 1]; return '' }
function mainTotals() {
  const h = holdings(); const sheetStocks = h.reduce((s, x) => s + (isFinite(x.sheetVal) ? x.sheetVal : 0), 0); const sheetTot = num(dashVal('Current Portfolio Value'));
  const cash = isFinite(sheetTot) && sheetTot - sheetStocks > 0.005 ? sheetTot - sheetStocks : 0; const stocks = h.reduce((s, x) => s + x.val, 0);
  const live = h.some(x => x.live);
  // Intraday: live move since the last close. Otherwise: the sheet's own latest daily P/L.
  const day = live ? h.reduce((s, x) => s + (isFinite(x.day) ? x.day : 0), 0) : num(dashVal('Latest Daily P/L'));
  const total = stocks + cash;
  return { h, stocks, cash, total, day, dayPct: isFinite(day) ? day / (total - day || 1) : NaN, sheetTot, live, vd: valDate() };
}
function feedAge(quotes, now, open) {
  const items = Object.values(quotes || {});
  if (!items.length) return 'Prices unavailable';
  const age = key => {
    const times = items.map(q => Date.parse(q[key]));
    if (times.some(t => !Number.isFinite(t) || t > now + 60000)) return '?';
    const s = Math.max(0, Math.floor((now - Math.min(...times))/1000));
    return s < 60 ? s+'s' : s < 3600 ? Math.floor(s/60)+'m' : Math.floor(s/3600)+'h';
  };
  return (open ? 'Oldest trade ' : 'Closed · oldest trade ') + age('quote_time') + ' · sync ' + age('updated_at');
}
function returnGaps(records) {
  const gaps = [];
  for (let i=1; i<records.length; i++) {
    const r=records[i], prev=records[i-1];
    if (!r || !prev || !r[0] || !prev[0]) continue;
    const before=num(prev[4]), close=num(r[4]), gain=num(r[1]);
    const flow=String(r[3] ?? '').trim().toUpperCase();
    if (flow && flow !== 'N/A' && num(flow)!==0) continue;
    if ([before,close,gain].every(Number.isFinite) && Math.abs(close-before-gain)>0.011) gaps.push(r[0]);
  }
  return gaps;
}
function continuityNotice() {
  const gaps = returnGaps(S.main.returns || []);
  return gaps.length ? '<div class="warn" role="status">Review '+gaps.length+' balance movement(s) without a recorded cash flow. First date: '+esc(String(gaps[0]))+'</div>' : '';
}
function returnsSeries() { return rows(S.main.returns).map(r => ({ x: +pdate(r[0]), y: num(r[4]), d: r[0] })).filter(p => p.x && isFinite(p.y)) }
function fund(daily) { const pts = rows(daily).map(r => ({ x: +pdate(r[0]), y: num(r[3]), r: num(r[1]), rp: pct(r[2]) })).filter(p => p.x && isFinite(p.y)); const start = pts[0]?.y, last = pts.at(-1)?.y; return { pts, start, last, ret: last - start, retp: start ? (last - start) / start : NaN } }
const otherFunds = () => { const b = fund(S.bet.daily).last, t = fund(S.trd.daily).last; return (isFinite(b) ? b : 0) + (isFinite(t) ? t : 0) };
const dayLabel = () => mainTotals().live ? 'today' : 'last session';
function orders() { return rows(S.main.orders).map(r => ({ d: pdate(r[0]), ds: r[0], ty: r[1], st: r[2], px: num(r[3]), q: num(r[4]), amt: num(r[5]) })) }
function bets() { return rows(S.bet.bets).map((r, i) => ({ row: i + 2, d: pdate(r[0]) || r[0], ev: r[1], odds: num(r[2]), stake: num(r[3]), ret: num(r[4]), tot: num(r[5]), fx: r[6] || '', pick: r[7] || '', st: r[8] || '', res: r[9] || '' })) }

// live figure
let shown = 0, target = 0;
function tween() { const d = target - shown; shown = Math.abs(d) < .005 ? target : shown + d * .18; $$('[data-live]').forEach(n => { const v = n.dataset.live === 'all' ? shown + otherFunds() : shown; n.classList.contains('big') ? n.innerHTML = bigUsd(v) : n.textContent = usd(v) }); if (shown != target) requestAnimationFrame(tween) }
function updateLive() { const t = mainTotals().total; if (!isFinite(t) || !t) return; if (!shown) shown = t; target = t; requestAnimationFrame(tween) }

// ================= views =================
const V = {};
(function planner(){
const drafts = new WeakMap();
function planHistory(){
  const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dubai'});
  const current=+date.slice(0,4)*12+Number(date.slice(5,7))-1;
  const months=new Map();
  for(const m of monthRows()){
    const name=m.m.toLowerCase();
    const year=name.match(/\d{4}/)?.[0];
    const month=MON[name.match(/[a-z]{3}/)?.[0]]??(Number(name.replace(/\d{4}/,'').match(/\d+/)?.[0])-1);
    const id=year*12+month;
    if(id>=current-12&&id<current&&month>=0&&month<12) months.set(id,months.has(id)?null:m);
  }
  const valid=[...months.values()].filter(x=>x&&Math.abs(x.s+x.dep+x.pl-x.e)<0.1);
  const count=valid.length, sum=k=>valid.reduce((s,x)=>s+x[k],0);
  return {count,paid:sum('dep'),gain:sum('pl'),avg:sum('dep')/count,rate:count===12&&valid.every(x=>x.rp>=-1)?100*(valid.reduce((s,x)=>s*(1+x.rp),1)-1):NaN};
}
function simulate(start,dep,rate,goal,fi){
  const growth=(1+rate/100)**(1/12), points=[];
  let v=start, milestone=start>=goal?0:null, reached=start>=fi?0:null;
  for(let i=1;i<=240;i++){
    v=v*growth+dep;
    if(milestone===null&&v>=goal) milestone=i;
    if(reached===null&&v>=fi) reached=i;
    if([12,36,60,120,240].includes(i)) points.push([i/12,dep*i,v-start-dep*i,v]);
  }
  return {milestone,reached,points};
}
V.planning=()=>{
  if(!isMgr()) return '<div class="pn">Available in owner manager view only.</div>';
  const h=planHistory(), t=mainTotals(), values=drafts.get(S.inv)||{};
  const field=(key,label,value=NaN,min=0,max=1e12)=>`<label class="field"><span class="lbl">${label}</span><input class="inp" type="number" name="${key}" step="any" min="${min}" max="${max}" value="${esc(values[key]??(Number.isFinite(value)?Number(value.toFixed(2)):''))}"></label>`;
  const pos=t.h.filter(x=>Number.isFinite(x.pl)&&x.avg>0&&x.sh>0).sort((a,b)=>Math.abs(b.pl)-Math.abs(a.pl));
  return `${errBox(['main.dash','main.weight','main.avg'])}
  <div class="ph"><div><h1>Wealth planner</h1><div class="sub">USD · Main portfolio · Sheet value ${usd(t.sheetTot)} · ${esc(t.vd||'Valuation date unavailable')}</div></div></div>
  <form id="planForm" autocomplete="off">
    <section class="pn"><h3>Deposits &amp; gains</h3>
      <p class="mu">${h.count} of the last 12 completed calendar months reconcile to within 10 cents. ${h.count?`Net deposits ${sgn(h.paid)} · Investment P/L ${sgn(h.gain)}.`:'Enter monthly deposits manually.'} ${Number.isFinite(h.rate)?`Compounded return ${pc(h.rate/100)}.`:'Enter your annual return assumption. A historical default needs all 12 months.'}</p>
      <div class="form">${field('base','Invested balance',t.sheetTot)}${field('dep','Monthly net deposit',h.avg,-1e12)}${field('rate','Annual return %',h.rate,-100,100)}${field('other','Other assets less debts',0,-1e12)}${field('goal','Net worth milestone')}${field('draw','Annual withdrawal %',NaN,0.01,100)}${field('shock','Immediate fall %',20,0,100)}${field('alt','Alternative annual %',0,-100,100)}</div>
      <p class="mu">Monthly deposits default to the mean of reconciled months. Use only your share. Include outside balances once, including cash, in other assets. Edits last until reload or sign-out. <button class="btn sm" type="button" id="planReset">Reset to sheet</button></p>
    </section>
    <div id="planResult"></div>
    <section class="pn" style="margin-top:16px"><h3>Cash flow &amp; subscriptions</h3>
      <div class="form">${field('cash','Available cash')}${field('income','Monthly take-home')}${field('cost','Monthly costs excluding below')}${field('extra','Extra bill next month',0)}</div>
      <p class="mu">Enter one recurring cost per line. Use monthly or annual and yes or no for active use. Annual charges are spread over 12 months. Exclude investment deposits.</p>
      <textarea class="inp" style="height:92px;width:100%" name="list" aria-label="Recurring costs" placeholder="Service name | 120 | annual | no">${esc(values.list)}</textarea>
      <div id="planCash"></div>
    </section>
  </form>
  <section class="pn" style="margin-top:16px"><h3>Open positions · Unrealised contribution</h3>
  <p class="mu">Latest value less average cost for ${pos.length} of ${t.h.length} holdings. Excludes closed trades and distributions. Separate from calendar P/L.</p>
  ${pos.map(x=>`<div class="row"><span>${esc(x.n)}</span><b class="${cls(x.pl)}">${sgn(x.pl)}</b></div>`).join('')}</section>`;
};
V.planning.mount=()=>{
  const f=$('#planForm');
  if(!isMgr()||!f) return;
  $('#planReset').onclick=()=>{drafts.delete(S.inv);render()};
  function calc(e){
    const data=Object.fromEntries(new FormData(f));
    if(e) drafts.set(S.inv,data);
    const [base,dep,rate,other,goal,draw,shock,alt,cash,income,cost,extra]='base dep rate other goal draw shock alt cash income cost extra'.split(' ').map(k=>data[k]!==''&&f.elements[k].validity.valid?Number(data[k]):NaN);
    const items=new Map();
    let total=0,bad=0;
    for(const line of data.list.split('\n').filter(l=>l.trim())){
      const parts=line.toLowerCase().split('|').map(x=>x.trim()),[name,val,period,use]=parts;
      if(parts.length>4||!name||!/^\d+(\.\d{1,2})?$/.test(val)||!(+val>0&&+val<1e12)||!['monthly','annual'].includes(period)||(use&&!['yes','no'].includes(use))){bad++;continue}
      const x=items.get(name)||{name,count:0,value:0,unused:0};
      const amount=+val/(period==='annual'?12:1);
      x.count++; x.value+=amount; total+=amount;
      if(use==='no') x.unused+=amount;
      items.set(name,x);
    }
    const monthly=cost+total,free=income-monthly-dep;
    const target=monthly>0&&!bad?monthly*1200/draw:NaN;
    const row=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`;
    $('#planCash').innerHTML=[...items.values()].sort((a,b)=>b.value-a.value).map(x=>row(esc(x.name)+(x.count>1?' · check overlap ×'+x.count:'')+(x.unused?' · unused '+usd(x.unused):''),usd(x.value)+'/mo')).join('')
      +row('Monthly equivalent',usd(total))
      +(bad?`<p class="warn">Correct ${bad} unrecognised line(s).</p>`:'')
      +(!bad&&[free,cash,extra].every(Number.isFinite)?row('Regular surplus after deposits',sgn(free))+[1,3,6,12].map(n=>row('Cash after '+n+' mo',usd(cash+n*free-extra))).join('')
      +(cash+Math.min(free,12*free)-extra<0?'<p class="warn">Cash shortfall within 12 months.</p>':'')
      :'<p class="mu">Fill in cash, income, spending, bill and deposit to project cash.</p>');
    const box=$('#planResult');
    if(![base,dep,rate,other,shock,alt].every(Number.isFinite)||!f.checkValidity()){
      box.innerHTML='<p class="mu">Check input ranges and enter balance, deposit and return.</p>';return;
    }
    const path=simulate(base,dep,rate,goal-other,target);
    const stress=simulate(base*(1-shock/100),dep,rate);
    const compare=simulate(base,dep,alt);
    const when=n=>n===null?'Beyond 20 years':n===0?'Reached':n+' months';
    const labels=['Years','New deposits','Gains','Net worth','After shock','Alternative less base'];
    box.innerHTML=`<section class="pn" style="margin-top:16px"><h3>Net worth scenarios</h3>
      <div class="scroll"><table class="stack"><thead><tr>${labels.map(l=>'<th>'+l+'</th>').join('')}</tr></thead>
      <tbody>${path.points.map(([y,d,g,v],i)=>'<tr>'+[y,usd(d,0),sgn(g,0),usd(v+other,0),usd(stress.points[i][3]+other,0),sgn(compare.points[i][3]-v,0)].map((v,k)=>'<td data-l="'+labels[k]+'">'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
      ${Number.isFinite(goal)?row('First milestone crossing',when(path.milestone)):''}
      ${Number.isFinite(target)?row('Invested capital to cover costs',usd(target))+row('First crossing at assumed rate',when(path.reached)):'<p class="mu">Enter a withdrawal rate and monthly costs below to estimate financial independence.</p>'}
      <p class="mu">Illustrations only. Fixed end-of-month deposits and monthly compounding. Other net assets stay flat. The shock affects invested capital once at the outset. Negative balances imply unfunded withdrawals. Cash projections are separate. Costs stay flat. No allowance for inflation, charges or tax. Reaching a target does not guarantee sustainable income.</p></section>`;
  }
  f.oninput=calc;f.onsubmit=e=>e.preventDefault();calc();
};
})();
// TradingView symbol for a Yahoo ticker.
const TV_MAP = { '^GSPC': 'SP:SPX', '^IXIC': 'NASDAQ:IXIC', '^NDX': 'NASDAQ:NDX', '^DJI': 'DJ:DJI', '^VIX': 'CBOE:VIX', '^FTSE': 'FTSE:UKX', 'QQQ': 'NASDAQ:QQQ', 'SPY': 'AMEX:SPY' };
const tvSym = t => { t = String(t || '').trim().toUpperCase(); if (!t) return ''; if (TV_MAP[t]) return TV_MAP[t];
  const cr = t.match(/^([A-Z0-9]+)-(USD|USDT|GBP|EUR)$/); if (cr) return 'COINBASE:' + cr[1] + cr[2];
  const fx = t.match(/^([A-Z]{6})=X$/); if (fx) return 'FX:' + fx[1];
  const sfx = { '.L': 'LSE', '.DE': 'XETR', '.PA': 'EURONEXT', '.AS': 'EURONEXT', '.TO': 'TSX', '.HK': 'HKEX', '.T': 'TSE', '.AX': 'ASX' }; for (const k in sfx) if (t.endsWith(k)) return sfx[k] + ':' + t.slice(0, -k.length).replace(/^0+(?=\d)/, '');
  return t.replace(/^\^/, '') };
const tvUrl = t => { const s = tvSym(t); return s ? 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(s) : '' };
const tapeHTML = () => {
  const q = quotes(), items = Object.entries(q).filter(([, v]) => isFinite(v.p)); if (!items.length) return '';
  const m = mainTotals(), hm = {}; m.h.forEach(x => hm[x.n] = x);
  const ap = pct(dashVal('All-Time Return'));
  const port = `<a class="tk tk-port" href="#holdings" title="Your investment portfolio"><b>Portfolio</b><span>${usd(m.total)}</span><span class="${cls(m.day)}">${pc(m.dayPct)} ${m.live ? 'today' : 'last session'}</span>${isFinite(ap) ? `<span class="${cls(ap)}">${pc(ap)} all time</span>` : ''}</a>`;
  const one = port + items.map(([n, v]) => { const h = hm[n], u = tvUrl(v.tk); const ret = h && h.cost > 0 ? h.pl / h.cost : NaN;
    const mine = h && isFinite(h.val) ? `<span class="tk-mine">${usd(h.val, 0)}${isFinite(ret) ? ` <i class="${cls(ret)}">${pc(ret)}</i>` : ''}</span>` : '';
    return `<${u ? `a href="${u}" target="_blank" rel="noopener" title="Open ${esc(n)} in TradingView"` : 'div'} class="tk"><b>${esc(n)}</b><span>${usd(v.p)}</span><span class="${cls(v.cp)}">${pc(v.cp)}</span>${mine}</${u ? 'a' : 'div'}>` }).join('');
  return `<div class="tape" style="border:1px solid var(--ln);border-radius:14px;margin-bottom:20px"><div>${one}</div><div aria-hidden="true">${one}</div></div>` };
const errBox = keys => { const k = keys.find(k => S.err[k]); return k ? `<div class="warn">${esc(S.err[k].msg)}</div>` : '' };
const loading = k => S.main[k] === undefined;
let range = 'ALL';
function rangePts(p) { if (range == 'ALL' || !p.length) return p; const d = new Date(p.at(-1).x); if (range == 'YTD') d.setMonth(0, 1); else d.setMonth(d.getMonth() - (range == '1M' ? 1 : range == '3M' ? 3 : 6)); return p.filter(q => q.x >= +d) }
const fundCard = (href, title, f) => `<a class="pn kpi" href="#${href}"><div class="k">${title}</div><div class="v">${usd(isFinite(f.last) ? f.last : 0)}</div><div class="d ${cls(f.ret)}">${f.pts.length > 1 ? `${sgn(f.ret)} (${pc(f.retp)}) since ${dfmt(new Date(f.pts[0].x))}` : '<span class="mu">Not funded yet</span>'}</div></a>`;
function moversHTML(h) { if (!h.length) return `<div class="empty">${loading('weight') ? 'Loading holdings…' : 'No holdings found'}</div>`; const s = [...h].sort((a, b) => (b.cp || 0) - (a.cp || 0)); const mx = Math.max(...s.map(x => Math.abs(x.cp || 0)), .0001); return s.map(x => `<div class="brow"><span>${esc(x.n)} <span class="mu mono" style="font-size:12px">${usd(x.px)}</span></span><div style="display:flex;justify-content:${x.cp < 0 ? 'flex-end' : 'flex-start'}"><div class="bar" style="width:${Math.abs(x.cp || 0) / mx * 100}%;${x.cp < 0 ? 'background:var(--dn)' : ''}"></div></div><span class="num ${cls(x.cp)}">${pc(x.cp)}</span></div>`).join('') }
function benchRows() { const out = []; const d = S.main.dash || []; const i = d.findIndex(r => r[0] == 'Benchmark'); if (i < 0) return out; for (let k = i + 1; k < i + 6; k++) { const r = d[k] || []; if (!r[0]) break; out.push({ n: r[0], ytd: pct(r[1]), vs: pct(r[2]), life: pct(r[3]), lvs: pct(r[4]) }) } return out }
function benchBars() { const b = benchRows(); if (!b.length) return `<div class="empty">${loading('dash') ? 'Loading…' : 'No benchmark data'}</div>`; const mx = Math.max(...b.map(x => Math.abs(x.ytd)), .0001); return b.map(x => `<div class="brow"><span>${esc(x.n)}</span><div><div class="bar" style="width:${Math.abs(x.ytd) / mx * 100}%;${x.n == 'Portfolio' ? '' : 'background:var(--mu);opacity:.5'}"></div></div><span class="num ${cls(x.ytd)}">${pc(x.ytd)}</span></div>`).join('') }

// ---- overview widgets ----
const W = {
  total: () => { const m = mainTotals(), mk = market(Date.now()); const at = num(dashVal('All-Time Profit / Loss')), ap = pct(dashVal('All-Time Return')); return `<div class="pn"><div class="lbl">Total holdings, all funds</div><div class="big" data-live="all" style="margin:8px 0 10px">${bigUsd(m.total + otherFunds())}</div><div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px"><span class="num ${cls(m.day)}">${sgn(m.day)} (${pc(m.dayPct)}) ${dayLabel()}</span><span class="num ${cls(at)}">${sgn(at)} (${pc(ap)}) all time</span><span class="mu" style="display:inline-flex;align-items:center;gap:6px"><span class="dot${mk.open ? ' on' : ''}"></span><span id="liveAge">${feedAge(S.q, Date.now(), mk.open)}</span></span></div></div>` },
  chart: () => `<div class="pn"><h3>Investment portfolio value <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${chartSel('overview')}<span class="seg" id="rng">${['1M', '3M', '6M', 'YTD', 'ALL'].map(r => `<button data-r="${r}" class="${r == range ? 'on' : ''}">${r == 'ALL' ? 'All' : r}</button>`).join('')}</span></span></h3>${figHTML('ovFig')}</div>`,
  funds: () => { const m = mainTotals(); return `<div class="grid" style="--gap:var(--gap)"><a class="pn kpi s4" href="#holdings"><div class="k">Investment portfolio (live)</div><div class="v" data-live="main">${usd(m.total)}</div><div class="d ${cls(m.day)}">${sgn(m.day)} ${dayLabel()}</div></a><div class="s4">${fundCard('betting-fund', 'Betting fund', fund(S.bet.daily))}</div><div class="s4">${fundCard('trading', 'Trading portfolio', fund(S.trd.daily))}</div></div>` },
  quick: () => `<div class="pn"><h3>Quick actions <small>Writes to your Google Sheets</small></h3><div style="display:flex;flex-wrap:wrap;gap:8px"><a class="btn pri sm" href="#manage" data-tab="order">New order</a><a class="btn sm" href="#manage" data-tab="trade">New trade</a><a class="btn sm" href="#manage" data-tab="bet">New bet</a><a class="btn sm" href="#manage" data-tab="cash">Deposit / withdraw</a><a class="btn sm" href="#manage" data-tab="watch">Add a stock</a></div><p class="note">${syncNote()}</p></div>`,
  reqs: () => { const p = S.reqs.filter(r => r.status === 'Pending'); return `<div class="pn"><h3>Pending requests <small><a href="#requests">All requests</a></small></h3>${p.length ? p.slice(0, 4).map(r => `<div class="brow" style="grid-template-columns:1fr auto auto"><span>${esc(r.type)} · ${esc(r.investors?.name || '')}</span><span class="num">${usd(+r.amount)}</span><a class="btn sm" href="#requests">Review</a></div>`).join('') : '<div class="empty">No pending requests</div>'}</div>` },
  movers: () => `<div class="pn"><h3>Price moves, ${dayLabel()} <small><a href="#holdings">All holdings</a></small></h3>${moversHTML(mainTotals().h)}</div>`,
  bench: () => `<div class="pn"><h3>Against the market <small>YTD</small></h3>${benchBars()}</div>`,
  weightw: () => `<div class="pn"><h3>Portfolio weight <small><a href="#weight">Details</a></small></h3>${mainTotals().h.sort((a, b) => b.val - a.val).map(x => `<div class="brow"><span>${esc(x.n)}</span><div><div class="bar" style="width:${(x.val / (mainTotals().total || 1) * 100).toFixed(1)}%"></div></div><span class="num">${(x.val / (mainTotals().total || 1) * 100).toFixed(1)}%</span></div>`).join('') || '<div class="empty">Loading…</div>'}</div>`,
  recent: () => { const o = orders().slice(-6).reverse(); return `<div class="pn"><h3>Recent orders <small><a href="#order-book">Order book</a></small></h3>${o.map(x => `<div class="brow" style="grid-template-columns:90px 1fr auto"><span class="mu" style="font-size:12.5px">${x.d ? dfmt(x.d) : esc(x.ds)}</span><span>${esc(x.ty)} · ${esc(x.st)}</span><span class="num">${usd(x.amt)}</span></div>`).join('') || '<div class="empty">No orders yet</div>'}</div>` },
};
let editing = false;
V.overview = () => {
  const ws = SET.widgets.filter(w => !w.hidden && W[w.id] && (!(WIDGETS.find(x => x[0] === w.id) || [])[3] || isMgr()));
  return `${errBox(['main.weight', 'feed.quotes'])}${tapeHTML()}
  <div class="ph"><div><h1>${esc(pageName('overview'))}</h1><div class="sub">${S.synced ? 'Sheets synced ' + new Date(S.synced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''}</div></div><button class="btn sm" id="editLayout">${editing ? 'Done' : 'Customise layout'}</button></div>
  ${editing ? `<div class="edit-banner">Hold the dots on a widget and drag it to a new place. Use Half or Full to resize, Hide to remove. Hidden widgets come back in Settings.<button class="btn sm" id="resetLayout">Reset layout</button></div>` : ''}
  <div class="grid ${editing ? 'editing' : ''}" id="wgrid">${ws.map(w => `<div class="w s${w.size === 6 ? 6 : 12}" data-sid="${w.id}"><div class="wbar">${HANDLE}<button data-wsize="${w.id}">${w.size === 6 ? 'Full' : 'Half'}</button><button data-whide="${w.id}">Hide</button></div>${W[w.id]()}</div>`).join('')}</div>`;
};
V.overview.mount = () => {
  const p = returnsSeries(), m = mainTotals(); if (p.length && m.total) p.push({ x: Date.now(), y: m.total }); lineChart($('#ovFig'), [{ pts: rangePts(p) }], { key: 'overview' });
  if (editing) sortable($('#wgrid'), '.w', ids => { SET.widgets.sort((a, b) => (ids.indexOf(a.id) + 1 || 999) - (ids.indexOf(b.id) + 1 || 999)); saveSettings() }, '.drag-h');
};

V.holdings = () => {
  const m = mainTotals(), upl = m.h.reduce((s, x) => s + (isFinite(x.pl) ? x.pl : 0), 0);
  return `${errBox(['main.weight', 'feed.quotes'])}<div class="ph"><div><h1>${esc(pageName('holdings'))}</h1><div class="big" style="margin-top:12px" data-live="main">${bigUsd(m.total)}</div><div class="num ${cls(m.day)}" style="margin-top:8px;font-size:14px">${sgn(m.day)} (${pc(m.dayPct)}) ${dayLabel()}</div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${isMgr() ? '<a class="btn pri" href="#manage" data-tab="order">New order</a><a class="btn" href="#manage" data-tab="cash">Deposit / withdraw</a>' : '<button class="btn pri" data-dw="Deposit">Deposit</button><button class="btn" data-dw="Withdrawal">Withdraw</button>'}</div></div>
  <div class="grid">
  <div class="pn kpi s3"><div class="k">Stocks</div><div class="v">${usd(m.stocks)}</div><div class="d mu">${m.h.length} positions</div></div>
  <div class="pn kpi s3"><div class="k">USD cash</div><div class="v">${usd(m.cash)}</div><div class="d mu">Uninvested</div></div>
  <div class="pn kpi s3"><div class="k">Net deposits</div><div class="v">${usd(num(dashVal('Total Deposits / Withdrawals')))}</div><div class="d mu">All time</div></div>
  <div class="pn kpi s3"><div class="k">Unrealised gain</div><div class="v ${cls(upl)}">${sgn(upl)}</div><div class="d mu">Against average buy prices</div></div>
  <div class="pn s12"><h3>Portfolio value ${chartSel('holdings')}</h3>${figHTML('hFig')}</div>
  <div class="pn s12"><h3>Holdings <small>Live prices</small></h3><div class="scroll"><table class="stack"><thead><tr><th>Holding</th><th class="r">Shares</th><th class="r">Price</th><th class="r">${dayLabel() === 'today' ? 'Today' : 'Last session'}</th><th class="r">Day P/L</th><th class="r">Value</th><th class="r">Avg buy</th><th class="r">Unrealised</th><th class="r">Weight</th></tr></thead><tbody>
  ${m.h.map(x => `<tr><td data-l="Holding"><b>${esc(x.n)}</b> <span class="mu" style="font-size:11.5px">${esc(x.tk)}</span></td><td class="r" data-l="Shares">${x.sh.toFixed(4)}</td><td class="r" data-l="Price">${usd(x.px)}</td><td class="r ${cls(x.cp)}" data-l="Change">${pc(x.cp)}</td><td class="r ${cls(x.day)}" data-l="Day P/L">${sgn(x.day)}</td><td class="r" data-l="Value">${usd(x.val)}</td><td class="r" data-l="Avg buy">${usd(x.avg)}</td><td class="r ${cls(x.pl)}" data-l="Unrealised">${sgn(x.pl)}</td><td class="r" data-l="Weight">${(x.val / m.total * 100).toFixed(2)}%</td></tr>`).join('')}
  <tr><td data-l="Total"><b>Stocks total</b></td><td></td><td></td><td></td><td class="r ${cls(m.day)}" data-l="Day P/L"><b>${sgn(m.day)}</b></td><td class="r" data-l="Value"><b>${usd(m.stocks)}</b></td><td></td><td class="r ${cls(upl)}" data-l="Unrealised">${sgn(upl)}</td><td class="r">${(m.stocks / m.total * 100 || 0).toFixed(2)}%</td></tr>
  <tr><td data-l="Cash"><b>USD</b></td><td></td><td></td><td></td><td></td><td class="r" data-l="Value"><b>${usd(m.cash)}</b></td><td></td><td></td><td class="r">${(m.cash / m.total * 100 || 0).toFixed(2)}%</td></tr></tbody></table></div>
  <p class="note">Shares come from Total Portfolio Weight in your sheet; prices are live. The sheet values were last updated ${esc((rows(S.main.weight).find(r => /last valuation/i.test(r[0])) || [])[1] || '—')}.</p></div></div>`;
};
V.holdings.mount = () => { const p = returnsSeries(), m = mainTotals(); if (p.length && m.total) p.push({ x: Date.now(), y: m.total }); lineChart($('#hFig'), [{ pts: p }], { key: 'holdings' }) };

V.performance = () => {
  const b = benchRows(), p = b.find(x => x.n == 'Portfolio'), g = k => dashVal(k), q = quotes(), m = mainTotals();
  const ahead = p && b.length > 1 ? b.slice(1).every(x => p.ytd >= x.ytd) : null;
  const it = [{ n: 'Portfolio', v: m.dayPct }].concat(Object.entries(q).filter(([, v]) => v.ty == 'Benchmark').map(([n, v]) => ({ n, v: v.cp, px: v.p }))); const mx = Math.max(...it.map(x => Math.abs(x.v || 0)), .0001);
  return `${errBox(['main.dash','main.returns'])}${continuityNotice()}<div class="ph"><div><h1>${esc(pageName('performance'))}</h1><div class="sub">${ahead === null ? '' : ahead ? 'The portfolio is ahead of both benchmarks this year.' : 'The portfolio trails ' + b.filter(x => x.n != 'Portfolio' && x.ytd > p.ytd).map(x => x.n).join(' and ') + ' this year.'}</div></div></div>
  <div class="grid"><div class="pn s8"><h3>YTD return</h3>${benchBars()}<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Benchmark</th><th class="r">YTD</th><th class="r">Gap to portfolio</th><th class="r">Lifespan</th><th class="r">Lifespan gap</th></tr></thead><tbody>${b.map(x => `<tr><td>${esc(x.n)}</td><td class="r ${cls(x.ytd)}">${pc(x.ytd)}</td><td class="r">${pc(x.vs)}</td><td class="r ${cls(x.life)}">${pc(x.life)}</td><td class="r">${pc(x.lvs)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="pn s4"><h3>Contribution-adjusted</h3>${['Net Contributions', 'Investment Gain', 'Gain on Contributions', 'Current Drawdown', 'Maximum Drawdown', 'Best Day', 'Worst Day', 'Latest Daily P/L'].map(k => `<div class="brow" style="grid-template-columns:1fr auto"><span class="mu">${k}</span><span class="num">${esc(g(k) || '—')}</span></div>`).join('')}</div>
  <div class="pn s12"><h3>${dayLabel() === 'today' ? 'Today' : 'Last session'} vs the indices <small>Live</small></h3>${it.map(x => `<div class="brow"><span>${esc(x.n)}${x.px ? ` <span class="mu mono" style="font-size:12px">${x.px.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>` : ''}</span><div style="display:flex;justify-content:${x.v < 0 ? 'flex-end' : 'flex-start'}"><div class="bar" style="width:${Math.abs(x.v || 0) / mx * 100}%;${x.n == 'Portfolio' ? (x.v < 0 ? 'background:var(--dn)' : '') : 'background:var(--mu);opacity:.5'}"></div></div><span class="num ${cls(x.v)}">${pc(x.v)}</span></div>`).join('')}</div></div>`;
};

function monthRows() { const d = S.main.dash || []; const i = d.findIndex(r => r[0] == 'Month'); if (i < 0) return []; const o = []; for (let k = i + 1; k < d.length; k++) { const r = d[k] || []; if (!/\d{4}/.test(r[0] || '')) break; o.push({ m: r[0], s: num(r[1]), e: num(r[2]), dep: num(r[3]), pl: num(r[4]), rp: pct(r[5]), best: num(r[6]), worst: num(r[7]) }) } return o }
V.monthly = () => {
  const r = monthRows(); const mx = Math.max(...r.map(x => Math.abs(x.rp)), .0001); const up = r.filter(x => x.rp > 0).length; const tot = r.reduce((s, x) => s + (x.pl || 0), 0);
  return `${errBox(['main.dash','main.returns'])}${continuityNotice()}<div class="ph"><div><h1>${esc(pageName('monthly'))}</h1><div class="sub">${r.length ? `${up} of ${r.length} months were positive.` : ''}</div></div></div>
  <div class="grid"><div class="pn kpi s3"><div class="k">Investment P/L, all months</div><div class="v ${cls(tot)}">${sgn(tot)}</div></div><div class="pn kpi s3"><div class="k">Best month</div><div class="v up">${r.length ? pc(Math.max(...r.map(x => x.rp))) : '—'}</div></div><div class="pn kpi s3"><div class="k">Worst month</div><div class="v dn">${r.length ? pc(Math.min(...r.map(x => x.rp))) : '—'}</div></div><div class="pn kpi s3"><div class="k">Net deposits</div><div class="v">${usd(r.reduce((s, x) => s + (x.dep || 0), 0))}</div></div>
  <div class="pn s12"><h3>Return by month</h3>${r.map(x => `<div class="brow" style="grid-template-columns:minmax(110px,150px) minmax(0,1fr) minmax(0,1fr) 70px"><span>${esc(x.m)}</span><div style="display:flex;justify-content:flex-end">${x.rp < 0 ? `<div class="bar" style="width:${-x.rp / mx * 100}%;background:var(--dn)"></div>` : ''}</div><div>${x.rp > 0 ? `<div class="bar" style="width:${x.rp / mx * 100}%"></div>` : ''}</div><span class="num ${cls(x.rp)}" style="text-align:right">${pc(x.rp)}</span></div>`).join('') || '<div class="empty">Loading…</div>'}</div>
  <div class="pn s12"><div class="scroll"><table class="stack"><thead><tr><th>Month</th><th class="r">Start</th><th class="r">End</th><th class="r">Net deposits</th><th class="r">Investment P/L</th><th class="r">Return</th><th class="r">Best day</th><th class="r">Worst day</th></tr></thead><tbody>${r.map(x => `<tr><td data-l="Month">${esc(x.m)}</td><td class="r" data-l="Start">${usd(x.s)}</td><td class="r" data-l="End">${usd(x.e)}</td><td class="r" data-l="Deposits">${sgn(x.dep)}</td><td class="r ${cls(x.pl)}" data-l="P/L">${sgn(x.pl)}</td><td class="r ${cls(x.rp)}" data-l="Return">${pc(x.rp)}</td><td class="r up" data-l="Best day">${sgn(x.best)}</td><td class="r dn" data-l="Worst day">${sgn(x.worst)}</td></tr>`).join('')}</tbody></table></div></div></div>`;
};

function fundView(id, key, sheetName, link, linkName) {
  const f = fund(S[key].daily);
  return `<div class="ph"><div><h1>${esc(pageName(id))}</h1><div class="big" style="margin-top:12px">${bigUsd(isFinite(f.last) ? f.last : 0)}</div><div class="num ${cls(f.ret)}" style="margin-top:8px;font-size:14px">${f.pts.length > 1 ? `${sgn(f.ret)} (${pc(f.retp)}) since ${dfmt(new Date(f.pts[0].x))}` : '<span class="mu">Not funded yet</span>'}</div></div><div style="display:flex;gap:8px">${isMgr() ? `<a class="btn pri" href="#manage" data-tab="${key === 'bet' ? 'bet' : 'trade'}">New ${key === 'bet' ? 'bet' : 'trade'}</a>` : ''}<a class="btn" href="#${link}">${linkName}</a></div></div>
  <div class="grid"><div class="pn kpi s3"><div class="k">Starting fund</div><div class="v">${usd(f.start)}</div></div><div class="pn kpi s3"><div class="k">Days logged</div><div class="v">${Math.max(0, f.pts.length - 1)}</div></div><div class="pn kpi s3"><div class="k">Best day</div><div class="v up">${f.pts.length > 1 ? sgn(Math.max(...f.pts.slice(1).map(p => p.r))) : '—'}</div></div><div class="pn kpi s3"><div class="k">Worst day</div><div class="v dn">${f.pts.length > 1 ? sgn(Math.min(...f.pts.slice(1).map(p => p.r))) : '—'}</div></div>
  <div class="pn s12"><h3>Fund total ${chartSel(key)}</h3>${figHTML(key + 'Fig')}</div>
  <div class="pn s12"><h3>Daily returns</h3><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th class="r">Daily return</th><th class="r">Daily return %</th><th class="r">Fund total</th></tr></thead><tbody>${f.pts.length ? [...f.pts].reverse().map(p => `<tr><td data-l="Date">${dfmt(new Date(p.x))}</td><td class="r ${cls(p.r)}" data-l="Return">${isFinite(p.r) ? sgn(p.r) : '—'}</td><td class="r ${cls(p.rp)}" data-l="Return %">${isFinite(p.rp) ? pc(p.rp) : '—'}</td><td class="r" data-l="Total">${usd(p.y)}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No days logged yet</td></tr>'}</tbody></table></div></div></div>`;
}
V['betting-fund'] = () => fundView('betting-fund', 'bet', 'Betting Fund', 'bet-tracker', pageName('bet-tracker')); V['betting-fund'].mount = () => lineChart($('#betFig'), [{ pts: fund(S.bet.daily).pts }], { key: 'bet' });
V.trading = () => fundView('trading', 'trd', 'Trading Portfolio', 'trade-history', pageName('trade-history')); V.trading.mount = () => lineChart($('#trdFig'), [{ pts: fund(S.trd.daily).pts }], { key: 'trd' });

V['bet-tracker'] = () => {
  const b = bets(), settled = b.filter(x => isFinite(x.ret)), wins = settled.filter(x => x.ret > 0).length, st = b.reduce((s, x) => s + (x.stake || 0), 0), pl = settled.reduce((s, x) => s + x.ret, 0);
  return `${errBox(['bet.bets'])}<div class="ph"><h1>${esc(pageName('bet-tracker'))}</h1>${isMgr() ? '<a class="btn pri" href="#manage" data-tab="bet">New bet</a>' : ''}</div><div class="grid">
  <div class="pn kpi s3"><div class="k">Bets placed</div><div class="v">${b.length}</div><div class="d mu">${settled.length} settled</div></div><div class="pn kpi s3"><div class="k">Win rate</div><div class="v">${settled.length ? (wins / settled.length * 100).toFixed(1) + '%' : '—'}</div></div><div class="pn kpi s3"><div class="k">Total staked</div><div class="v">${usd(st)}</div></div><div class="pn kpi s3"><div class="k">Profit / loss</div><div class="v ${cls(pl)}">${sgn(pl)}</div><div class="d mu">ROI ${st ? pc(pl / st) : '—'}</div></div>
  <div class="pn s12"><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Event / selection</th><th>Pick</th><th class="r">Odds</th><th class="r">Stake</th><th class="r">Return</th><th>Result</th><th class="r">Fund total</th>${isMgr() ? '<th></th>' : ''}</tr></thead><tbody>
  ${b.length ? [...b].reverse().map(x => `<tr><td data-l="Date">${x.d instanceof Date ? dfmt(x.d) : esc(x.d)}</td><td data-l="Selection">${esc(x.ev)}</td><td data-l="Pick">${esc(x.pick || '—')}</td><td class="r" data-l="Odds">${isFinite(x.odds) ? x.odds.toFixed(2) : '—'}</td><td class="r" data-l="Stake">${usd(x.stake)}</td><td class="r ${cls(x.ret)}" data-l="Return">${isFinite(x.ret) ? sgn(x.ret) : '<span class="pill acc">Open</span>'}</td><td data-l="Result">${esc(x.res || (x.fx ? 'Auto-settles' : ''))}</td><td class="r" data-l="Total">${usd(x.tot)}</td>${isMgr() ? `<td>${!isFinite(x.ret) ? `<div style="display:flex;gap:4px"><button class="btn sm" data-settle="${x.row}" data-res="Won">Won</button><button class="btn sm" data-settle="${x.row}" data-res="Lost">Lost</button><button class="btn sm" data-settle="${x.row}" data-res="Void">Void</button></div>` : ''}</td>` : ''}</tr>`).join('') : `<tr><td colspan="9" class="empty">No bets logged yet</td></tr>`}</tbody></table></div>
  <p class="note">Bets linked to a fixture settle themselves within 15 minutes of the final whistle (picks: Home, Draw, Away, Over/Under goals, both teams to score).</p></div></div>`;
};

V['trade-history'] = () => {
  const t = rows(S.trd.trades).map(r => ({ d: pdate(r[0]) || r[0], tk: r[1], side: r[2], en: num(r[3]), ex: num(r[4]), q: num(r[5]), sz: num(r[6]), ret: num(r[7]), tot: num(r[8]) }));
  const cl = t.filter(x => isFinite(x.ret)), w = cl.filter(x => x.ret > 0).length, pl = cl.reduce((s, x) => s + x.ret, 0);
  return `${errBox(['trd.trades'])}<div class="ph"><h1>${esc(pageName('trade-history'))}</h1>${isMgr() ? '<a class="btn pri" href="#manage" data-tab="trade">New trade</a>' : ''}</div><div class="grid">
  <div class="pn kpi s3"><div class="k">Trades</div><div class="v">${t.length}</div><div class="d mu">${t.length - cl.length} open</div></div><div class="pn kpi s3"><div class="k">Win rate</div><div class="v">${cl.length ? (w / cl.length * 100).toFixed(1) + '%' : '—'}</div></div><div class="pn kpi s3"><div class="k">Realised P/L</div><div class="v ${cls(pl)}">${sgn(pl)}</div></div><div class="pn kpi s3"><div class="k">Average trade</div><div class="v ${cls(pl)}">${cl.length ? sgn(pl / cl.length) : '—'}</div></div>
  <div class="pn s12"><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Ticker</th><th>Side</th><th class="r">Entry</th><th class="r">Exit</th><th class="r">Qty</th><th class="r">Size</th><th class="r">Return</th><th class="r">Fund total</th></tr></thead><tbody>
  ${t.length ? [...t].reverse().map(x => `<tr><td data-l="Date">${x.d instanceof Date ? dfmt(x.d) : esc(x.d)}</td><td data-l="Ticker"><b>${esc(x.tk)}</b></td><td data-l="Side">${esc(x.side)}</td><td class="r" data-l="Entry">${usd(x.en)}</td><td class="r" data-l="Exit">${isFinite(x.ex) ? usd(x.ex) : 'Open'}</td><td class="r" data-l="Qty">${isFinite(x.q) ? x.q : '—'}</td><td class="r" data-l="Size">${usd(x.sz)}</td><td class="r ${cls(x.ret)}" data-l="Return">${isFinite(x.ret) ? sgn(x.ret) : '—'}</td><td class="r" data-l="Total">${usd(x.tot)}</td></tr>`).join('') : '<tr><td colspan="9" class="empty">No trades logged yet</td></tr>'}</tbody></table></div></div></div>`;
};

let obStock = 'All', obType = 'All';
V['order-book'] = () => {
  const o = orders(), stocks = [...new Set(o.map(x => x.st))].sort(), types = [...new Set(o.map(x => x.ty))];
  const f = o.filter(x => (obStock == 'All' || x.st == obStock) && (obType == 'All' || x.ty == obType));
  const byType = types.map(t => ({ t, n: f.filter(x => x.ty === t).length, amt: f.filter(x => x.ty === t).reduce((s, x) => s + (x.amt || 0), 0) })).filter(x => x.n);
  const buy = f.filter(x => !/sell/i.test(x.ty)).reduce((s, x) => s + (x.amt || 0), 0), sell = f.filter(x => /sell/i.test(x.ty)).reduce((s, x) => s + Math.abs(x.amt || 0), 0);
  return `${errBox(['main.orders'])}<div class="ph"><h1>${esc(pageName('order-book'))}</h1>${isMgr() ? '<a class="btn pri" href="#manage" data-tab="order">New order</a>' : ''}</div>
  <div class="pn" style="margin-bottom:var(--gap)"><div class="filters"><div class="field"><label for="obS">Holding</label><select class="inp" id="obS"><option value="All">All holdings</option>${stocks.map(s => `<option${s == obStock ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div><div class="field"><label for="obT">Order type</label><select class="inp" id="obT"><option value="All">All order types</option>${types.map(s => `<option${s == obType ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>${obStock !== 'All' || obType !== 'All' ? '<button class="btn sm" id="obClear">Clear filters</button>' : ''}</div></div>
  <div class="grid"><div class="pn kpi s3"><div class="k">Orders shown</div><div class="v">${f.length}</div><div class="d mu">of ${o.length}</div></div><div class="pn kpi s3"><div class="k">Bought</div><div class="v">${usd(buy)}</div></div><div class="pn kpi s3"><div class="k">Sold</div><div class="v">${usd(sell)}</div></div><div class="pn kpi s3"><div class="k">Net invested</div><div class="v">${usd(buy - sell)}</div></div>
  <div class="pn s12"><h3>By order type</h3>${byType.map(x => `<div class="brow" style="grid-template-columns:minmax(110px,160px) 1fr auto"><span>${esc(x.t)}</span><span class="mu">${x.n} orders</span><span class="num">${usd(x.amt)}</span></div>`).join('')}</div>
  <div class="pn s12"><div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Order type</th><th>Holding</th><th class="r">Price filled</th><th class="r">Shares</th><th class="r">Amount</th></tr></thead><tbody>
  ${f.length ? [...f].reverse().map(x => `<tr><td data-l="Date">${x.d ? dfmt(x.d) : esc(x.ds)}</td><td data-l="Type"><span class="pill ${/sell/i.test(x.ty) ? 'bad' : 'ok'}">${esc(x.ty)}</span></td><td data-l="Holding"><b>${esc(x.st)}</b></td><td class="r" data-l="Price">${usd(x.px)}</td><td class="r" data-l="Shares">${isFinite(x.q) ? x.q.toFixed(4) : '—'}</td><td class="r" data-l="Amount">${usd(x.amt)}</td></tr>`).join('') : `<tr><td colspan="6" class="empty">${loading('orders') ? 'Loading…' : 'No orders match'}</td></tr>`}</tbody></table></div></div></div>`;
};

V.weight = () => { const m = mainTotals(); const it = m.h.map(x => ({ n: x.n, v: x.val })).sort((a, b) => b.v - a.v); if (m.cash > 0) it.push({ n: 'USD cash', v: m.cash }); const top = it[0]; return `${errBox(['main.weight'])}<div class="ph"><div><h1>${esc(pageName('weight'))}</h1><div class="sub">${top ? `${esc(top.n)} is ${(top.v / m.total * 100).toFixed(1)}% of the portfolio.` : ''}</div></div></div><div class="grid"><div class="pn s6"><div class="fig" id="wFig"><svg></svg></div></div><div class="pn s6"><h3>Weights <small>At live prices</small></h3><div id="wLeg"></div></div></div>` };
V.weight.mount = () => { const m = mainTotals(); const it = m.h.map(x => ({ n: x.n, v: x.val })).sort((a, b) => b.v - a.v); if (m.cash > 0) it.push({ n: 'USD cash', v: m.cash }); const pal = donut($('#wFig'), it); $('#wLeg').innerHTML = it.map((x, i) => `<div class="brow" style="grid-template-columns:minmax(110px,150px) minmax(0,1fr) auto"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${pal[i % pal.length]};margin-right:8px"></i>${esc(x.n)}</span><div><div class="bar" style="width:${x.v / (it[0].v || 1) * 100}%;background:${pal[i % pal.length]}"></div></div><span class="wamt"><b>${(x.v / m.total * 100).toFixed(2)}%</b><small>${usd(x.v, 0)}</small></span></div>`).join('') };

V['market-clock'] = () => `<div class="ph"><h1>${esc(pageName('market-clock'))}</h1></div><div class="grid"><div class="pn s6" id="mc"></div><div class="pn s6"><h3>Upcoming NYSE sessions</h3><div id="mcList"></div><p class="note">Regular hours 9:30 to 16:00 New York time, with holidays and early closes built in.</p></div></div>`;
function tickClock() {
  const el = $('#mc'); if (!el) return; const now = Date.now(), mk = market(now), here = HERE || PLACES[0]; let pr = 0; if (mk.open) pr = (now - mk.s.open) / (mk.s.close - mk.s.open);
  el.innerHTML = `<div style="display:flex;align-items:center;gap:8px;font-size:13.5px"><span class="dot${mk.open ? ' on' : ''}"></span>${mk.open ? 'The market is open' : mk.phase == 'Pre-market' ? 'Pre-market trading' : 'The market is closed'}${mk.s && mk.s.early ? ' · early close today' : ''}</div>
  <div class="lbl" style="margin-top:16px">${mk.open ? 'Closes in' : 'Opens in'}</div><div class="clk" style="margin-top:4px">${dur(mk.next - now)}</div>
  ${mk.open ? `<div class="prog"><i style="width:${(pr * 100).toFixed(2)}%"></i></div><div class="mu" style="font-size:12.5px;display:flex;justify-content:space-between"><span>9:30</span><span>${(pr * 100).toFixed(0)}% of the session</span><span>${mk.s.early ? '13:00' : '16:00'}</span></div>` : ''}
  <p class="mu" style="margin:14px 0 0;font-size:13px">${mk.open ? 'Close' : 'Next open'}: ${tfmt(mk.next, 'America/New_York', { weekday: 'short' })} New York · ${tfmt(mk.next, 'Asia/Dubai', { weekday: 'short' })} Dubai${here && here.tz !== 'Asia/Dubai' ? ` · ${tfmt(mk.next, here.tz, { weekday: 'short' })} ${esc(here.n)}` : ''}</p>`;
  const L = $('#mcList'); if (L && !L.dataset.d) { L.dataset.d = 1; const p = parts(now, 'America/New_York'); let o = '', n = 0; for (let i = 0; i < 14 && n < 6; i++) { const x = new Date(Date.UTC(p.y, p.m - 1, p.d) + i * 864e5); const s = sess(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); if (!s || s.close < now) continue; n++; o += `<div class="brow" style="grid-template-columns:1fr auto auto;font-size:13px"><span>${tfmt(s.open, 'America/New_York', { weekday: 'short', day: 'numeric', month: 'short', hour: undefined, minute: undefined })}${s.early ? ' <span class="pill">Early close</span>' : ''}</span><span class="num">${tfmt(s.open, 'America/New_York')}–${tfmt(s.close, 'America/New_York')} NY</span><span class="num mu">${tfmt(s.open, 'Asia/Dubai')}–${tfmt(s.close, 'Asia/Dubai')} Dubai</span></div>` } L.innerHTML = o }
}

V.support = () => `<div class="ph"><h1>${esc(pageName('support'))}</h1></div><div class="grid"><div class="pn s6"><p class="mu" style="margin-top:0">Questions about your account, deposits or withdrawals:</p><p style="font-size:16px;margin:6px 0 14px"><a href="mailto:info@bougourdinvestments.com">info@bougourdinvestments.com</a></p><button class="btn sm" data-copy="info@bougourdinvestments.com">Copy email address</button></div>
<div class="pn s6"><h3>Move money</h3><p class="mu" style="margin-top:0;font-size:14px">Send a deposit or withdrawal request.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-dw="Deposit">Deposit</button><button class="btn" data-dw="Withdrawal">Withdraw</button></div></div></div>`;

// ---- manager: manage fund ----
let mTab = 'order', fixtures = [], fxSel = null, stockRes = [];
function syncNote() { const w = S.writes[0]; return w ? `Last change: ${esc(w.action)} · <span class="pill ${w.status === 'applied' ? 'ok' : w.status === 'failed' ? 'bad' : 'acc'}">${w.status === 'applied' ? 'In Google Sheets' : w.status === 'failed' ? 'Failed' : 'Waiting'}</span>` : 'Every change is written to your Google Sheets and synced back.' }
const stockPicker = (id, val = '') => `<div class="pick"><input class="inp" id="${id}" value="${esc(val)}" placeholder="Search any stock, ETF or crypto" autocomplete="off"><div class="pick-list" id="${id}List" hidden></div></div>`;
V.manage = () => {
  if (!isMgr()) return `<div class="ph"><h1>Manage fund</h1></div><div class="pn">Switch to Manager in the top bar to make changes.</div>`;
  const tabs = [['order', 'Order'], ['trade', 'Trade'], ['bet', 'Bet'], ['cash', 'Deposit / withdraw'], ['watch', 'Stocks'], ['log', 'Sync log']];
  const known = S.syms.map(s => `<option value="${esc(s.name)}">${esc(s.symbol)}</option>`).join('');
  let body = '';
  if (mTab === 'order') body = `<form class="form" id="fOrder" data-kind="order">
    <div class="field"><label>Type</label><div class="seg" id="oType"><button type="button" class="on" data-v="Buy">Buy</button><button type="button" data-v="Sell">Sell</button></div></div>
    <div class="field full"><label for="oStock">Stock</label>${stockPicker('oStock')}</div>
    <div class="field"><label for="oPrice">Price filled (USD)</label><input class="inp" id="oPrice" inputmode="decimal" required></div>
    <div class="field"><label for="oMode">Enter</label><select class="inp" id="oMode"><option value="usd">Amount in USD</option><option value="sh">Number of shares</option></select></div>
    <div class="field"><label for="oQty" id="oQtyL">Amount (USD)</label><input class="inp" id="oQty" inputmode="decimal" required></div>
    <div class="field"><label for="oDate">Date</label><input class="inp" id="oDate" type="date" value="${today()}"></div>
    <div class="full mu" id="oCalc" style="font-size:13px"></div>
    <div class="full"><button class="btn pri" type="submit">Add order to Order Book</button></div></form>`;
  if (mTab === 'trade') body = `<form class="form" id="fTrade" data-kind="trade">
    <div class="field"><label>Side</label><div class="seg" id="tSide"><button type="button" class="on" data-v="Long">Long</button><button type="button" data-v="Short">Short</button></div></div>
    <div class="field full"><label for="tTicker">Ticker</label>${stockPicker('tTicker')}</div>
    <div class="field"><label for="tEntry">Entry price</label><input class="inp" id="tEntry" inputmode="decimal" required></div>
    <div class="field"><label for="tExit">Exit price (leave blank if open)</label><input class="inp" id="tExit" inputmode="decimal"></div>
    <div class="field"><label for="tQty">Quantity</label><input class="inp" id="tQty" inputmode="decimal" required></div>
    <div class="field"><label for="tDate">Date</label><input class="inp" id="tDate" type="date" value="${today()}"></div>
    <div class="full"><button class="btn pri" type="submit">Add trade to Trade History</button></div></form>`;
  if (mTab === 'bet') body = `<form class="form" id="fBet" data-kind="bet">
    <div class="field full"><label for="bFind">Find the fixture (e.g. Arsenal vs Chelsea)</label><div style="display:flex;gap:8px"><input class="inp" id="bFind" placeholder="Home team vs Away team"><button class="btn" type="button" id="bFindGo">Search</button></div><div id="bFx" style="margin-top:8px"></div></div>
    <div class="field full"><label for="bEvent">Event / selection</label><input class="inp" id="bEvent" required value="${esc(fxSel ? fxSel.name : '')}"></div>
    <div class="field"><label for="bPick">Pick</label><select class="inp" id="bPick">${['Home', 'Draw', 'Away', 'Over 1.5', 'Over 2.5', 'Over 3.5', 'Under 2.5', 'Under 3.5', 'BTTS Yes', 'BTTS No', 'Other'].map(x => `<option>${x}</option>`).join('')}</select></div>
    <div class="field"><label for="bOdds">Decimal odds</label><input class="inp" id="bOdds" inputmode="decimal" required></div>
    <div class="field"><label for="bStake">Stake (USD)</label><input class="inp" id="bStake" inputmode="decimal" required></div>
    <div class="field"><label for="bDate">Date</label><input class="inp" id="bDate" type="date" value="${fxSel && fxSel.date ? esc(fxSel.date) : today()}"></div>
    <div class="full mu" style="font-size:13px">${fxSel ? `Linked to fixture ${esc(fxSel.id)} (${esc(fxSel.league || '')}). It settles itself when the result is in.` : 'Link a fixture to settle automatically, or settle by hand from the Bet tracker.'}</div>
    <div class="full"><button class="btn pri" type="submit">Add bet to Bet Tracker</button></div></form>`;
  if (mTab === 'cash') body = `<form class="form" id="fCash" data-kind="cash">
    <div class="field"><label>Type</label><div class="seg" id="cType"><button type="button" class="on" data-v="Deposit">Deposit</button><button type="button" data-v="Withdrawal">Withdrawal</button></div></div>
    <div class="field"><label for="cAmt">Amount (USD)</label><input class="inp" id="cAmt" inputmode="decimal" required></div>
    <div class="field"><label for="cDate">Date</label><input class="inp" id="cDate" type="date" value="${today()}"></div>
    <div class="full mu" style="font-size:13px">Recorded in the Deposit Or Withdrawal column of Portfolio Returns, on this date's row (or the next trading day).</div>
    <div class="full"><button class="btn pri" type="submit">Record in Portfolio Returns</button></div></form>`;
  if (mTab === 'watch') body = `<div class="form"><div class="field full"><label for="wStock">Add any stock, ETF or crypto to track its live price</label>${stockPicker('wStock')}</div></div>
    <div class="scroll" style="margin-top:16px"><table><thead><tr><th>Name</th><th>Symbol</th><th>Type</th><th class="r">Price</th><th class="r">Change</th></tr></thead><tbody>${S.syms.map(s => { const q = S.q[s.symbol] || {}; return `<tr><td>${esc(s.name)}</td><td class="mono">${esc(s.symbol)}</td><td><span class="pill">${esc(s.kind)}</span></td><td class="r">${usd(+q.price)}</td><td class="r ${cls(+q.change_pct)}">${pc(+q.change_pct)}</td></tr>` }).join('')}</tbody></table></div>`;
  if (mTab === 'log') body = `<div class="scroll"><table><thead><tr><th>When</th><th>Change</th><th>Details</th><th>Status</th><th>Result</th></tr></thead><tbody>${S.writes.map(w => `<tr><td class="mono" style="font-size:12px">${new Date(w.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(w.action)}</td><td style="font-size:12.5px">${esc(Object.entries(w.payload || {}).filter(([k]) => k !== 'sheet_id').map(([k, v]) => k + ': ' + v).join(', '))}</td><td><span class="pill ${w.status === 'applied' ? 'ok' : w.status === 'failed' ? 'bad' : 'acc'}">${esc(w.status)}</span></td><td style="font-size:12.5px">${esc(w.message || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No changes yet</td></tr>'}</tbody></table></div>`;
  return `<div class="ph"><div><h1>${esc(pageName('manage'))}</h1><div class="sub">Changes go straight into your Google Sheets, then sync back here.</div></div></div>
  <div class="pn"><div class="tabs">${tabs.map(([k, l]) => `<button data-mtab="${k}" class="${k === mTab ? 'on' : ''}">${l}</button>`).join('')}</div>${body}<p class="msg" id="mMsg"></p></div>`;
};
V.manage.mount = () => {
  $$('.seg[id] button').forEach(b => b.addEventListener('click', () => { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)) }));
  const oMode = $('#oMode'); if (oMode) { const upd = () => { $('#oQtyL').textContent = oMode.value === 'usd' ? 'Amount (USD)' : 'Number of shares'; const p = num($('#oPrice').value), q = num($('#oQty').value); $('#oCalc').textContent = p > 0 && q > 0 ? (oMode.value === 'usd' ? `= ${(q / p).toFixed(8)} shares` : `= ${usd(p * q)}`) : '' }; ['#oMode', '#oPrice', '#oQty'].forEach(s => $(s).addEventListener('input', upd)) }
  ['oStock', 'tTicker', 'wStock'].forEach(id => { const el = $('#' + id); if (el) bindPicker(el) });
  const go = $('#bFindGo'); if (go) { const run = async () => { const q = $('#bFind').value.trim(); if (!q) return; $('#bFx').innerHTML = '<span class="mu">Searching…</span>'; const r = await admin({ action: 'search_fixture', q }); fixtures = r.results || []; $('#bFx').innerHTML = fixtures.length ? fixtures.map((f, i) => `<button type="button" class="btn sm" style="margin:0 6px 6px 0" data-fx="${i}">${esc(f.name)} · ${esc(f.date || '')}${f.score ? ' · ' + esc(f.score) : ''}</button>`).join('') : '<span class="mu">No fixtures found. Try the full team names.</span>' }; go.addEventListener('click', run); $('#bFind').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run() } }) }
};
async function admin(body) {
  if (!sb) return { error: 'Not connected' };
  const { data, error } = await sb.functions.invoke('admin', { body });
  if (error) { let m = error.message; try { const j = await error.context.json(); m = j.error || m } catch (e) { } return { error: m } }
  return data || {};
}
function bindPicker(el) {
  const list = $('#' + el.id + 'List');
  const show = items => { list.hidden = !items.length; list.innerHTML = items.map((x, i) => `<button type="button" data-pi="${i}"><span><b>${esc(x.name)}</b> <small>${esc(x.symbol)}</small></span><small>${esc(x.exchange || x.kind || '')}${x.known ? ' · tracked' : ''}</small></button>`).join('') };
  const local = q => S.syms.filter(s => !q || s.name.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)).map(s => ({ ...s, known: true }));
  let items = [];
  const search = debounce(async q => { const r = await admin({ action: 'search_stock', q }); const ext = (r.results || []).filter(x => !S.syms.some(s => s.symbol === x.symbol)); items = local(q.toLowerCase()).concat(ext); show(items) }, 300);
  el.addEventListener('focus', () => { items = local(el.value.toLowerCase()); show(items) });
  el.addEventListener('input', () => { el.dataset.symbol = ''; items = local(el.value.toLowerCase()); show(items); if (el.value.trim().length > 1) search(el.value.trim()) });
  el.addEventListener('blur', () => setTimeout(() => list.hidden = true, 200));
  list.addEventListener('mousedown', async e => {
    const b = e.target.closest('[data-pi]'); if (!b) return; e.preventDefault(); const x = items[+b.dataset.pi]; list.hidden = true;
    el.value = x.name; el.dataset.symbol = x.symbol;
    let price = S.q[x.symbol] ? +S.q[x.symbol].price : NaN;
    if (!x.known) { const r = await admin({ action: 'add_symbol', symbol: x.symbol, name: x.name, kind: el.id === 'wStock' ? 'Watch' : 'Holding' }); if (r.error) return toast(r.error); if (r.quote) price = r.quote.price; await loadSyms(); toast(`${x.name} is now tracked with live prices`) }
    const pf = el.id === 'oStock' ? $('#oPrice') : el.id === 'tTicker' ? $('#tEntry') : null; if (pf && isFinite(price) && !pf.value) { pf.value = price.toFixed(2); pf.dispatchEvent(new Event('input')) }
    if (el.id === 'wStock') render();
  });
}
async function submitWrite(kind, data, btn) {
  const msg = $('#mMsg'); btn.disabled = true; msg.className = 'msg'; msg.textContent = 'Writing to Google Sheets…';
  const r = await admin({ action: 'write', kind, data }); btn.disabled = false;
  if (r.error) { msg.className = 'msg err'; msg.textContent = r.error; return false }
  msg.className = r.applied ? 'msg ok' : 'msg';
  msg.textContent = r.applied ? `Saved to Google Sheets (${r.message}). The site updates in a few seconds.` : `Saved. ${r.message || 'It will be written to Google Sheets within 5 minutes.'}`;
  loadWrites(); return true;
}

V.requests = () => {
  if (!isMgr()) return `<div class="ph"><h1>Requests</h1></div><div class="pn">Switch to Manager to review requests.</div>`;
  return `<div class="ph"><div><h1>${esc(pageName('requests'))}</h1><div class="sub">Deposit and withdrawal requests from investors.</div></div></div><div class="pn"><div class="scroll"><table class="stack"><thead><tr><th>Submitted</th><th>Investor</th><th>Type</th><th class="r">Amount</th><th>Note</th><th>Status</th><th></th></tr></thead><tbody>
  ${S.reqs.map(r => `<tr><td data-l="Submitted" class="mono" style="font-size:12px">${new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td data-l="Investor">${esc(r.investors?.name || '')}</td><td data-l="Type">${esc(r.type)}</td><td class="r" data-l="Amount">${usd(+r.amount)}</td><td data-l="Note">${esc(r.note || '')}</td><td data-l="Status"><span class="pill ${r.status === 'Confirmed' ? 'ok' : r.status === 'Rejected' ? 'bad' : 'acc'}">${esc(r.status)}</span></td><td>${r.status === 'Pending' ? `<div style="display:flex;gap:4px"><button class="btn pri sm" data-rq="${r.id}" data-ok="1">Approve and record</button><button class="btn sm" data-rq="${r.id}" data-ok="0">Reject</button></div>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No requests yet</td></tr>'}</tbody></table></div>
  <p class="note">Approving records the amount in your Portfolio Returns sheet for today.</p></div>`;
};

// ---- settings ----
let sTab = 'look';
V.settings = () => {
  const s = SET, tabs = [['look', 'Appearance'], ['pages', 'Pages'], ['widgets', 'Dashboard'], ['world', 'Clocks and weather'], ['account', 'Account']];
  let body = '';
  if (sTab === 'look') body = `<div class="grid"><div class="s8" style="display:grid;gap:18px">
    <div class="field"><span class="lbl">Mode</span><div class="seg" data-set="mode">${[['dark', 'Dark'], ['light', 'Light']].map(([v, l]) => `<button data-v="${v}" class="${s.mode === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">Template</span><div class="swatches">${Object.entries(TEMPLATES).map(([k, t]) => `<button class="sw${s.template === k ? ' on' : ''}" data-tpl="${k}"><i><b style="background:${t.dark[0]}"></b><b style="background:${t.acc}"></b><b style="background:${t.light[0]}"></b></i><span>${t.name}</span></button>`).join('')}</div></div>
    <div class="form"><div class="field"><label for="sAcc">Accent colour</label><div style="display:flex;gap:8px;align-items:center"><input type="color" id="sAcc" value="${esc(s.accent || (TEMPLATES[s.template] || TEMPLATES.gold).acc)}" style="width:44px;height:40px;border:0;background:none;padding:0"><button class="btn sm" id="sAccReset">Use template colour</button></div></div>
    <div class="field"><label for="sFB">Text font</label><select class="inp" id="sFB">${FONTS.slice(0, 7).map(f => `<option${s.fontBody === f ? ' selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="field"><label for="sFH">Headings and figures font</label><select class="inp" id="sFH">${FONTS.map(f => `<option${s.fontHead === f ? ' selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="field"><label for="sScale">Text size: <span id="sScaleV">${s.scale}%</span></label><input type="range" id="sScale" min="85" max="120" step="5" value="${s.scale}"></div>
    <div class="field"><span class="lbl">Total figures</span><div class="seg" data-set="figure">${[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']].map(([v, l]) => `<button data-v="${v}" class="${s.figure === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">Density</span><div class="seg" data-set="density">${[['comfortable', 'Comfortable'], ['compact', 'Compact']].map(([v, l]) => `<button data-v="${v}" class="${s.density === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">Menu</span><div class="seg" data-set="sidebar">${[['full', 'Icons and names'], ['icons', 'Icons only']].map(([v, l]) => `<button data-v="${v}" class="${s.sidebar === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="field"><label for="sStart">Open on</label><select class="inp" id="sStart">${s.pages.filter(p => !p.hidden).map(p => `<option value="${p.id}"${s.start === p.id ? ' selected' : ''}>${esc(pageName(p.id))}</option>`).join('')}</select></div></div>
    <div><button class="btn sm" id="sReset">Reset all settings</button></div></div>
    <div class="s4"><div class="lbl" style="margin-bottom:8px">Preview</div><div class="preview"><div class="lbl">Total holdings</div><div class="big" style="margin:6px 0">${bigUsd(mainTotals().total + otherFunds() || 41250.55)}</div><div class="up" style="font-size:13px">+$312.40 (+0.76%) today</div><div class="pn" style="margin-top:14px"><h3>Holdings</h3><div class="brow"><span>Apple</span><div><div class="bar" style="width:70%"></div></div><span class="num">31%</span></div><div class="brow"><span>QQQ</span><div><div class="bar" style="width:52%"></div></div><span class="num">23%</span></div></div><div style="display:flex;gap:8px;margin-top:14px"><span class="btn pri sm">Primary</span><span class="btn sm">Secondary</span></div></div></div></div>`;
  if (sTab === 'pages') body = `<p class="mu" style="margin-top:0;font-size:14px">Hold the dots and drag to reorder. Rename or hide pages too. This only changes your own log-in.</p><div class="stack-list" id="pList">${s.pages.map(p => { const def = PAGES.find(x => x[0] === p.id); return `<div data-sid="${p.id}">${HANDLE}<input class="inp" data-pname="${p.id}" value="${esc(p.name)}" placeholder="${esc(def[1])}" style="flex:1"><label class="chk"><input type="checkbox" data-phide="${p.id}"${p.hidden ? '' : ' checked'}${['overview', 'settings'].includes(p.id) ? ' disabled' : ''}> Show</label>${def[3] ? '<span class="pill">Manager</span>' : ''}</div>` }).join('')}</div>`;
  if (sTab === 'widgets') body = `<p class="mu" style="margin-top:0;font-size:14px">Hold the dots and drag to reorder the widgets on your Overview. You can also drag them on the Overview itself with Customise layout.</p><div class="stack-list" id="wList">${s.widgets.map(w => { const def = WIDGETS.find(x => x[0] === w.id); return `<div data-sid="${w.id}">${HANDLE}<span style="flex:1">${esc(def[1])}</span><div class="seg"><button data-wsz="${w.id}" data-v="6" class="${w.size === 6 ? 'on' : ''}">Half</button><button data-wsz="${w.id}" data-v="12" class="${w.size !== 6 ? 'on' : ''}">Full</button></div><label class="chk"><input type="checkbox" data-wshow="${w.id}"${w.hidden ? '' : ' checked'}> Show</label></div>` }).join('')}</div>`;
  if (sTab === 'world') { const hc = hereCity(); const isC = k => (s.custom || []).some(c => c.n === k); const nm = k => (k === 'here' ? `Your location${HERE ? ' (' + esc(HERE.n) + ')' : ''}` : esc(k) + (k === hc ? ' <span class="pill">Your location</span>' : '')) + (isC(k) ? ` <button class="linkbtn" data-delloc="${esc(k)}" title="Delete this location">Delete</button>` : ''); const list = (key, hide, attr) => `<div class="stack-list" id="${key}List">${s[key].filter(k => k !== 'here' || hereSeparate()).map(k => `<div data-sid="${k}">${HANDLE}<span style="flex:1">${nm(k)}</span><label class="chk"><input type="checkbox" ${attr}="${k}"${s[hide].includes(k) ? '' : ' checked'}> Show</label></div>`).join('')}</div>`;
    body = `<div class="addloc"><span class="lbl">Add a location</span><div class="addloc-row"><input class="inp" id="locQ" placeholder="Search for a city, for example Paris or Singapore" autocomplete="off"><div class="pick-list" id="locRes" hidden></div></div><p class="mu" style="margin:6px 0 0;font-size:13px">New locations are added to both the times and the weather. Untick either one if you only want it in one place.</p></div>
    <div class="grid"><div class="s6"><h3 style="font-size:15px;margin-bottom:6px">Times</h3><p class="mu" style="margin-top:0;font-size:13.5px">Drag to set the order of the clocks.</p>${list('timeOrder', 'hideTime', 'data-tshow')}</div><div class="s6"><h3 style="font-size:15px;margin-bottom:6px">Weather</h3><p class="mu" style="margin-top:0;font-size:13.5px">Drag to set the order of the weather. Dubai is always available.</p>${list('wxOrder', 'hideWx', 'data-xshow')}</div></div>` }
  if (sTab === 'account') body = `<div class="form"><div class="field"><span class="lbl">Signed in as</span><div>${esc(S.inv?.email || '')}</div></div><div class="field"><span class="lbl">Role</span><div>${esc(S.inv?.role || '')}</div></div>${S.inv?.role === 'Owner' ? `<div class="field full"><span class="lbl">Database backup</span><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start"><button class="btn sm" id="sBackup">Download a backup now</button><span class="mu" style="font-size:13px">A full copy of the website's database: investors, settings, requests, website changes and the synced sheet data. Passwords are never included. Your Google Sheets are backed up separately by the bridge.</span></div></div>` : ''}<div class="field full"><span class="lbl">Password</span><div><button class="btn sm" id="sPw">Email me a password reset link</button></div></div><div class="field full"><span class="lbl">Your location</span><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>${esc(HERE ? HERE.n : 'Not detected')}</span><button class="btn sm" id="sLoc">Detect my location again</button></div></div></div>`;
  return `<div class="ph"><div><h1>${esc(pageName('settings'))}</h1><div class="sub">Saved to your log-in and applied on every device.</div></div></div><div class="pn"><div class="tabs">${tabs.map(([k, l]) => `<button data-stab="${k}" class="${k === sTab ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
};
V.settings.mount = () => {
  $$('.seg[data-set] button').forEach(b => b.addEventListener('click', () => { SET[b.parentElement.dataset.set] = b.dataset.v; saveSettings(); render() }));
  const on = (s, ev, f) => { const el = $(s); if (el) el.addEventListener(ev, f) };
  on('#sAcc', 'input', e => { SET.accent = e.target.value; saveSettings() });
  on('#sAccReset', 'click', () => { SET.accent = ''; saveSettings(); render() });
  on('#sFB', 'change', e => { SET.fontBody = e.target.value; saveSettings() });
  on('#sFH', 'change', e => { SET.fontHead = e.target.value; saveSettings() });
  on('#sScale', 'input', e => { SET.scale = +e.target.value; $('#sScaleV').textContent = SET.scale + '%'; saveSettings() });
  on('#sStart', 'change', e => { SET.start = e.target.value; saveSettings() });
  on('#sReset', 'click', () => { const v = SET.view; SET = DEFAULTS(); SET.view = v; saveSettings(); buildNav(); render(); toast('Settings reset') });
  on('#sBackup', 'click', async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Preparing backup…';
    try { const r = await admin({ action: 'backup' }); if (!r || r.error) throw new Error(r?.error || 'No reply');
      const name = `bougourd-investments-backup-${today()}.json`, url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast(`Backup downloaded: ${Object.values(r.counts || {}).reduce((x, y) => x + y, 0)} records`) } catch (err) { toast('Backup failed: ' + err.message) }
    b.disabled = false; b.textContent = 'Download a backup now' });
  on('#sPw', 'click', async () => { const { error } = await sb.auth.resetPasswordForEmail(S.inv.email, { redirectTo: location.origin + location.pathname }); toast(error ? error.message : 'Reset link sent to ' + S.inv.email) });
  on('#sLoc', 'click', () => { HERE = null; store('bi_here2', null); locate(true); toast('Detecting your location…') });
  $$('[data-pname]').forEach(i => i.addEventListener('change', () => { SET.pages.find(p => p.id === i.dataset.pname).name = i.value.trim(); saveSettings(); buildNav() }));
  sortable($('#pList'), '[data-sid]', ids => { SET.pages.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); saveSettings(); buildNav() }, '.drag-h');
  sortable($('#wList'), '[data-sid]', ids => { SET.widgets.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); saveSettings() }, '.drag-h');
  let LOCRES = [];
  on('#locQ', 'input', debounce(async e => { const q = e.target.value.trim(), box = $('#locRes'); if (q.length < 2) { box.hidden = true; return }
    try { const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=' + encodeURIComponent(q)); LOCRES = (await r.json()).results || [] } catch (err) { LOCRES = [] }
    box.hidden = false; box.innerHTML = LOCRES.length ? LOCRES.map((g, i) => `<button type="button" data-addloc="${i}"><b>${esc(g.name)}</b><span class="mu">${esc([g.admin1, g.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<div class="mu" style="padding:10px 12px">No places found</div>' }, 300));
  on('#locRes', 'click', e => { const b = e.target.closest('[data-addloc]'); if (!b) return; const g = LOCRES[+b.dataset.addloc]; if (!g) return;
    let n = g.name; if (ALL().some(p => same(p.n, n))) n = `${g.name}, ${g.country_code || g.country || ''}`.trim();
    if (ALL().some(p => same(p.n, n)) || n === 'here') { toast(`${g.name} is already on your list`); return }
    SET.custom.push({ n, tz: g.timezone, lat: g.latitude, lon: g.longitude, bbc: String(g.id || ''), custom: true });
    SET.timeOrder.push(n); SET.wxOrder.push(n); saveSettings(); loadWeather(); renderWorld(); render(); toast(`${n} added to your times and weather`) });
  sortable($('#timeOrderList'), '[data-sid]', ids => { SET.timeOrder = ids.concat(SET.timeOrder.filter(k => !ids.includes(k))); saveSettings(); renderWorld() }, '.drag-h');
  sortable($('#wxOrderList'), '[data-sid]', ids => { SET.wxOrder = ids.concat(SET.wxOrder.filter(k => !ids.includes(k))); saveSettings(); renderWorld() }, '.drag-h');
};

// ================= nav and routing =================
function buildNav() {
  const owner = S.inv && S.inv.role === 'Owner';
  $('#nav').innerHTML = SET.pages.filter(p => !p.hidden).filter(p => { const d = PAGES.find(x => x[0] === p.id); return d && (!d[3] || (owner && SET.view === 'manager')) }).map(p => { const d = PAGES.find(x => x[0] === p.id); return `<a class="navl" href="#${p.id}" title="${esc(pageName(p.id))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d[2]}"/></svg><span>${esc(pageName(p.id))}</span></a>` }).join('');
  $('#modeSw').hidden = !owner;
  // Phone tab bar: the first four pages in your menu order, plus the full menu.
  const vis = $$('#nav .navl').slice(0, 4);
  $('#tabbar').innerHTML = vis.map(a => `<a class="tab" href="${a.getAttribute('href')}">${a.querySelector('svg').outerHTML}<span>${esc(a.textContent.trim())}</span></a>`).join('') + `<button class="tab" id="tabMore" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span></button>`;
  $$('#modeSw button').forEach(b => b.classList.toggle('on', b.dataset.mode === SET.view));
  markNav();
}
function markNav() { const r = (location.hash || '').slice(1); $$('.navl,.tab').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + r)) }
const PUB = ['home', 'about', 'contact', 'login', 'reset'];
const embedded = window.self !== window.top;
let pendingView;
function route() {
  document.getElementById('restoring')?.remove();
  if (embedded && !location.hash && !authed) history.replaceState(null,'','#login');
  let r = (location.hash || '#home').slice(1); if (!PUB.includes(r) && !V[r]) r = authed ? (SET.start || 'overview') : 'home';
  if (V[r] && !authed) { pendingView = r; try { sessionStorage.setItem('bi_next', r) } catch {} r = 'login'; history.replaceState(null, '', '#login') }
  const isApp = !!V[r];
  $('#pub').classList.toggle('show', !isApp); $('#app').classList.toggle('show', isApp); $('#app').classList.remove('drawer');
  $$('[data-page]').forEach(p => p.hidden = p.dataset.page != r);
  $$('.phead nav a').forEach(a => a.classList.toggle('on', a.dataset.r == r));
  $('#pubLogin').textContent = authed ? 'Open dashboard' : 'Log in'; $('#pubLogin').setAttribute('href', authed ? '#' + (SET.start || 'overview') : '#login');
  if (isApp) { render(); window.scrollTo(0, 0) } else { cur = r; if (r === 'home' && !embedded) startHero(); if (r === 'login') prepLogin() }
  markNav();
}
let editPage = '';
function pageLayout(r) {
  if (['overview', 'settings', 'manage'].includes(r)) return;
  const g = $('#view .grid'); if (!g) return;
  const kids = [...g.children]; kids.forEach((c, i) => c.dataset.sid = 'k' + i);
  const ord = SET.layouts[r]; if (ord) { ord.forEach(id => { const c = kids.find(k => k.dataset.sid === id); if (c) g.appendChild(c) }); kids.filter(k => !ord.includes(k.dataset.sid)).forEach(k => g.appendChild(k)) }
  const ph = $('#view .ph'); if (ph) { const b = document.createElement('button'); b.className = 'btn sm'; b.id = 'editPage'; b.textContent = editPage === r ? 'Done' : 'Customise layout'; ph.appendChild(b) }
  if (editPage === r) { g.classList.add('editing'); kids.forEach(k => k.insertAdjacentHTML('afterbegin', `<div class="wbar">${HANDLE}</div>`)); g.insertAdjacentHTML('beforebegin', '<div class="edit-banner">Hold the dots on any section and drag it to a new place. <button class="btn sm" id="resetPage">Reset this page</button></div>'); sortable(g, '[data-sid]', ids => { SET.layouts[r] = ids; saveSettings() }, '.drag-h') }
}
function render() { const r = (location.hash || '').slice(1); if (!V[r] || !authed) return; if (cur !== r) { editing = false; editPage = '' } cur = r; $('#view').innerHTML = V[r](); V[r].mount && V[r].mount(); pageLayout(r); if (r == 'market-clock') tickClock(); updateLive(); markNav() }
let rT = 0; function rerender() { clearTimeout(rT); rT = setTimeout(() => { const a = document.activeElement; if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && $('#view').contains(a)) return; if (editing || editPage) return; render() }, 150) }
addEventListener('hashchange', route);

// ================= data =================
const KEYS = ['main.dash', 'main.returns', 'main.weight', 'main.avg', 'main.orders', 'bet.daily', 'bet.bets', 'trd.daily', 'trd.trades'];
function applySheet(r) { const [g, k] = String(r.key).split('.'); if (S[g]) { S[g][k] = Array.isArray(r.rows) ? r.rows : []; delete S.err[r.key] } }
async function loadQuotes() { const { data, error } = await sb.from('quotes').select('*'); if (error) { S.err['feed.quotes'] = { msg: 'Live prices couldn\'t load: ' + error.message }; return } S.q = {}; (data || []).forEach(x => S.q[x.symbol] = x); delete S.err['feed.quotes']; lastQ = Math.max(...Object.values(S.q).map(q => Date.parse(q.updated_at) || 0), 0) || Date.now(); updateLive() }
async function loadSyms() { const { data } = await sb.from('symbols').select('*').order('kind').order('name'); S.syms = data || [] }
async function loadReqs() { const { data } = await sb.from('requests').select('*, investors(name,email)').order('id', { ascending: false }).limit(100); S.reqs = data || [] }
async function loadWrites() { if (S.inv?.role !== 'Owner') return; const { data } = await sb.from('sheet_writes').select('*').order('id', { ascending: false }).limit(40); S.writes = data || []; if (cur === 'manage' && mTab === 'log') render() }
function stopData() { chans.forEach(c => sb.removeChannel(c)); chans = []; clearInterval(qPoll) }
async function startData() {
  stopData();
  const { data, error } = await sb.from('sheet_data').select('key,rows,updated_at').eq('investor_id', S.inv.id);
  if (error) KEYS.forEach(k => S.err[k] = { msg: 'Your portfolio data couldn\'t load: ' + error.message });
  (data || []).forEach(applySheet); KEYS.forEach(k => { const [g, kk] = k.split('.'); if (S[g][kk] === undefined) S[g][kk] = [] });
  S.synced = (data || []).map(r => r.updated_at).sort().pop() || '';
  await Promise.all([loadQuotes(), loadSyms(), loadReqs(), loadWrites()]);
  chans.push(sb.channel('live-' + S.inv.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quotes' }, p => { if (p.new && p.new.symbol) { S.q[p.new.symbol] = p.new; lastQ = Date.now(); updateLive(); if (cur !== 'overview') rerender() } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sheet_data', filter: 'investor_id=eq.' + S.inv.id }, p => { if (p.new && p.new.key) { applySheet(p.new); S.synced = p.new.updated_at; rerender() } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sheet_writes' }, () => loadWrites())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => loadReqs().then(rerender))
    .subscribe());
  qPoll = setInterval(() => { if (!document.hidden && Date.now()-lastQ >= 15000) loadQuotes() }, 15000);
}

// ================= auth =================
async function prepLogin() { $('#whoBox').textContent = sb ? '' : 'This site isn\'t connected to its database yet (config.js).' }
async function enter(session, silent) {
  const msg = $('#loginMsg');
  const { data: inv, error } = await sb.from('investors').select('id,name,email,role').eq('id', session.user.id).maybeSingle();
  if (error || !inv) { if (!silent) { msg.className = 'msg err'; msg.textContent = error ? error.message : 'No portfolio is linked to this account yet. Contact info@bougourdinvestments.com.' } return }
  S.inv = inv; authed = true; if (!HERE || !HERE.lat || HERE.approx) locate(true);
  const local = store('bi_settings_' + inv.id);
  const { data: us } = await sb.from('user_settings').select('settings').eq('user_id', inv.id).maybeSingle();
  SET = normalise(us?.settings || local || { ...SET, view: inv.role === 'Owner' ? 'manager' : 'investor' });
  if (inv.role !== 'Owner') SET.view = 'investor';
  store('bi_settings_last', SET); applyLook();
  const hr = new Date().getHours(); $('#greetT').textContent = (hr < 12 ? 'Good morning, ' : hr < 18 ? 'Good afternoon, ' : 'Good evening, ') + inv.name.split(' ')[0]; const dn = new Date(); $('#calD').textContent = dn.getDate(); $('#calM').textContent = dn.toLocaleDateString('en-GB', { month: 'short' }); $('#calW').textContent = dn.toLocaleDateString('en-GB', { weekday: 'long' }); $('#calY').textContent = dn.getFullYear();
  $('#whoName').textContent = inv.name; $('#whoRole').textContent = inv.role === 'Owner' ? 'Fund owner' : 'Investor';
  buildNav();
  await startData();
  let next = pendingView || (location.hash === '#planning' && isMgr() ? 'planning' : null); pendingView = null;
  try { next ||= sessionStorage.getItem('bi_next'); sessionStorage.removeItem('bi_next') } catch {}
  history.replaceState(null,'','#' + (next && V[next] ? next : (SET.start || 'overview')));
  route();
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const msg = $('#loginMsg'); if (!sb) return; msg.className = 'msg'; msg.textContent = 'Signing in…'; $('#loginBtn').disabled = true;
  const { data, error } = await sb.auth.signInWithPassword({ email: $('#lgEmail').value.trim(), password: $('#lgPw').value }); $('#loginBtn').disabled = false;
  if (error) { msg.className = 'msg err'; msg.textContent = /invalid/i.test(error.message) ? 'That email and password don\'t match.' : error.message; return }
  msg.textContent = 'Opening your funds…'; await enter(data.session, false);
});
$('#forgot').addEventListener('click', async () => { const msg = $('#loginMsg'), em = $('#lgEmail').value.trim(); if (!sb) return; if (!em) { msg.className = 'msg err'; msg.textContent = 'Type your email above first.'; return } const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); msg.className = error ? 'msg err' : 'msg'; msg.textContent = error ? error.message : 'If that email has an account, a reset link is on its way.' });
$('#pwForm').addEventListener('submit', async e => { e.preventDefault(); const m = $('#pwMsg'), a = $('#pw1').value; if (a !== $('#pw2').value) { m.className = 'msg err'; m.textContent = 'The passwords don\'t match.'; return } const { error } = await sb.auth.updateUser({ password: a }); if (error) { m.className = 'msg err'; m.textContent = error.message; return } m.className = 'msg'; m.textContent = 'Password saved. Opening your funds…'; const { data: s } = await sb.auth.getSession(); if (s.session) enter(s.session, false) });
async function logout() { authed = false; stopData(); if (sb) await sb.auth.signOut(); Object.assign(S, { main: {}, bet: {}, trd: {}, feed: {}, err: {}, q: {}, inv: null, reqs: [], writes: [] }); shown = 0; location.hash = '#home'; route(); toast('Logged out') }

// ================= events =================
document.addEventListener('click', async e => {
  if ($('#app').classList.contains('drawer') && !e.target.closest('.side,#burger,#tabMore')) { $('#app').classList.remove('drawer'); if (!e.target.closest('a,button')) return }
  const dl = e.target.closest('[data-delloc]'); if (dl) { e.preventDefault(); const k = dl.dataset.delloc; SET.custom = SET.custom.filter(c => c.n !== k); ['timeOrder', 'wxOrder', 'hideTime', 'hideWx'].forEach(x => SET[x] = SET[x].filter(y => y !== k)); saveSettings(); renderWorld(); render(); toast(`${k} deleted`); return }
  const hx = e.target.closest('[data-hide]'); if (hx) { e.preventDefault(); e.stopPropagation(); const k = hx.dataset.hk, id = hx.dataset.hide; if (!SET[k].includes(id)) SET[k].push(id); saveSettings(); renderWorld(); toast(`${id === 'here' ? 'Your location' : id} removed. Bring it back in Settings, Clocks and weather.`); if (cur === 'settings') render(); return }
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.copy) { try { await navigator.clipboard.writeText(t.dataset.copy); toast('Email address copied') } catch (err) { toast(t.dataset.copy) } }
  if (t.hasAttribute('data-theme-toggle')) { SET.mode = SET.mode === 'light' ? 'dark' : 'light'; saveSettings(); if (cur && V[cur]) render(); if (cur === 'home' && !embedded) startHero() }
  if (t.closest('#whoBtn')) { const o = $('#who').classList.toggle('open'); $('#whoBtn').setAttribute('aria-expanded', o) } else if (!t.closest('#whoMenu')) $('#who')?.classList.remove('open');
  if (t.closest('#logout')) { $('#who').classList.remove('open'); logout() }
  if (t.closest('#whoSettings')) { $('#who').classList.remove('open'); location.hash = '#settings' }
  if (t.id === 'burger' || t.id === 'tabMore') $('#app').classList.toggle('drawer');
  if (t.closest('#modeSw') && t.dataset.mode) { SET.view = t.dataset.mode; saveSettings(); buildNav(); const r = (location.hash || '').slice(1); const d = PAGES.find(x => x[0] === r); if (d && d[3] && SET.view !== 'manager') location.hash = '#overview'; else render(); toast(SET.view === 'manager' ? 'Manager mode: you can add and edit' : 'Investor mode: the view your investors see') }
  if (t.closest('#rng') && t.dataset.r) { range = t.dataset.r; render() }
  if (t.dataset.tab) { mTab = t.dataset.tab; if (location.hash === '#manage') { e.preventDefault(); render() } }
  if (t.dataset.mtab) { mTab = t.dataset.mtab; render() }
  if (t.dataset.stab) { sTab = t.dataset.stab; render() }
  if (t.dataset.tpl) { SET.template = t.dataset.tpl; SET.accent = ''; saveSettings(); render() }
  if (t.dataset.wsz) { SET.widgets.find(w => w.id === t.dataset.wsz).size = +t.dataset.v; saveSettings(); render() }
  if (t.dataset.wsize) { const w = SET.widgets.find(w => w.id === t.dataset.wsize); w.size = w.size === 6 ? 12 : 6; saveSettings(); render() }
  if (t.dataset.whide) { SET.widgets.find(w => w.id === t.dataset.whide).hidden = true; saveSettings(); render() }
  if (t.id === 'editLayout') { editing = !editing; render() }
  if (t.id === 'resetLayout') { SET.widgets = DEFAULTS().widgets; saveSettings(); render() }
  if (t.id === 'editPage') { editPage = editPage === cur ? '' : cur; render() }
  if (t.id === 'resetPage') { delete SET.layouts[cur]; saveSettings(); render() }
  if (t.id === 'obClear') { obStock = obType = 'All'; render() }
  if (t.dataset.dw) openDW(t.dataset.dw);
  if (t.dataset.fx) { fxSel = fixtures[+t.dataset.fx]; const ev = $('#bEvent'); render(); if (fxSel) { $('#bEvent').value = fxSel.name; if (fxSel.date) $('#bDate').value = fxSel.date } }
  if (t.dataset.settle) {
    const b = bets().find(x => x.row === +t.dataset.settle); if (!b) return; const res = t.dataset.res;
    const ret = res === 'Won' ? Math.round(b.stake * (b.odds - 1) * 100) / 100 : res === 'Lost' ? -b.stake : 0;
    t.disabled = true; const r = await admin({ action: 'write', kind: 'settle_bet', data: { row: b.row, event: b.ev, status: res, ret, result: res === 'Void' ? 'Void' : '' } });
    toast(r.error ? r.error : `Marked ${res} (${sgn(ret)}) in Bet Tracker`); loadWrites();
  }
  if (t.dataset.rq) {
    const r = S.reqs.find(x => x.id == t.dataset.rq); if (!r) return; t.disabled = true;
    const out = t.dataset.ok === '1' ? await admin({ action: 'write', kind: 'cash', data: { type: r.type, amount: +r.amount, date: today(), request_id: r.id } }) : await admin({ action: 'request_status', id: r.id, status: 'Rejected' });
    toast(out.error ? out.error : t.dataset.ok === '1' ? 'Approved and recorded in Portfolio Returns' : 'Request rejected'); await loadReqs(); render();
  }
});
document.addEventListener('change', e => {
  if (e.target.id == 'obS') { obStock = e.target.value; render() } if (e.target.id == 'obT') { obType = e.target.value; render() }
  if (e.target.dataset.phide) { SET.pages.find(p => p.id === e.target.dataset.phide).hidden = !e.target.checked; saveSettings(); buildNav() }
  if (e.target.dataset.wshow) { SET.widgets.find(w => w.id === e.target.dataset.wshow).hidden = !e.target.checked; saveSettings() }
  if (e.target.dataset.tshow || e.target.dataset.xshow) { const k = e.target.dataset.tshow ? 'hideTime' : 'hideWx', id = e.target.dataset.tshow || e.target.dataset.xshow; SET[k] = SET[k].filter(x => x !== id); if (!e.target.checked) SET[k].push(id); saveSettings(); renderWorld() }
  if (e.target.dataset.chs) { SET.charts[e.target.dataset.chs] = e.target.value; saveSettings(); render() }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset || !f.dataset.kind) return; e.preventDefault(); const btn = f.querySelector('button[type=submit]'); const seg = id => (f.querySelector('#' + id + ' .on') || {}).dataset?.v;
  if (f.dataset.kind === 'order') { const price = num($('#oPrice').value), q = num($('#oQty').value); const shares = $('#oMode').value === 'usd' ? q / price : q; if (await submitWrite('order', { type: seg('oType'), stock: $('#oStock').value.trim(), price, shares: Math.round(shares * 1e8) / 1e8, date: $('#oDate').value }, btn)) f.reset() }
  if (f.dataset.kind === 'trade') { if (await submitWrite('trade', { side: seg('tSide'), ticker: $('#tTicker').dataset.symbol || $('#tTicker').value.trim(), entry: $('#tEntry').value, exit: $('#tExit').value, qty: $('#tQty').value, date: $('#tDate').value }, btn)) f.reset() }
  if (f.dataset.kind === 'bet') { if (await submitWrite('bet', { event: $('#bEvent').value.trim(), pick: $('#bPick').value === 'Other' ? '' : $('#bPick').value, odds: $('#bOdds').value, stake: $('#bStake').value, date: $('#bDate').value, fixture_id: fxSel ? fxSel.id : '' }, btn)) { fxSel = null; f.reset() } }
  if (f.dataset.kind === 'cash') { if (await submitWrite('cash', { type: seg('cType'), amount: $('#cAmt').value, date: $('#cDate').value }, btn)) f.reset() }
});
$('#cform').addEventListener('submit', e => { e.preventDefault(); const href = 'mailto:info@bougourdinvestments.com?subject=' + encodeURIComponent($('#cSub').value) + '&body=' + encodeURIComponent($('#cMsg').value + '\n\n' + $('#cName').value); location.href = href; $('#cMsgOut').textContent = 'If your email app didn\'t open, write to info@bougourdinvestments.com.' });

// deposit / withdraw requests (investor view)
let dwType = 'Deposit';
function openDW(t) { dwType = t; $('#dw').classList.add('show'); $$('#dw .seg button').forEach(b => b.classList.toggle('on', b.dataset.t == t)); $('#dwGo').textContent = 'Submit ' + t.toLowerCase(); $('#dwGo').disabled = false; $('#dwMsg').className = 'msg'; $('#dwMsg').textContent = 'Your request is logged and Bougourd Investments is emailed. Funds move once it\'s confirmed.'; setTimeout(() => $('#dwAmt').focus(), 30) }
$('#dw').addEventListener('click', e => { if (e.target.id == 'dw' || e.target.id == 'dwX') $('#dw').classList.remove('show'); const b = e.target.closest('button'); if (b && b.dataset.t) openDW(b.dataset.t); if (b && b.dataset.a) $('#dwAmt').value = Number(b.dataset.a).toLocaleString('en-US') });
addEventListener('keydown', e => { if (e.key == 'Escape') { $('#dw').classList.remove('show'); $('#app').classList.remove('drawer') } });
$('#dwForm').addEventListener('submit', async e => {
  e.preventDefault(); const amt = num($('#dwAmt').value), msg = $('#dwMsg');
  if (!(amt > 0)) { msg.className = 'msg err'; msg.textContent = 'Enter an amount above $0.'; return }
  $('#dwGo').disabled = true; msg.className = 'msg'; msg.textContent = 'Sending…';
  const { error } = await sb.from('requests').insert({ type: dwType, amount: Math.round(amt * 100) / 100, note: $('#dwNote').value.trim() || null });
  if (error) { $('#dwGo').disabled = false; msg.className = 'msg err'; msg.textContent = 'The request couldn\'t be saved (' + error.message + ').'; return }
  msg.className = 'msg ok'; msg.textContent = `${dwType} request for ${usd(amt)} sent. Bougourd Investments will confirm.`; $('#dwAmt').value = ''; $('#dwNote').value = ''; loadReqs();
});

// ================= public home: animated market scene =================
let heroRAF = 0, heroObserver;
function startHero() {
  const cv = $('#heroCanvas'); if (!cv) return; cancelAnimationFrame(heroRAF);
  const ctx = cv.getContext('2d'); const css = getComputedStyle(document.documentElement);
  const acc = css.getPropertyValue('--acc').trim() || '#e2c275', up = css.getPropertyValue('--up').trim(), dn = css.getPropertyValue('--dn').trim(), ln = document.documentElement.dataset.mode === 'light' ? 'rgba(20,18,12,.07)' : 'rgba(255,255,255,.05)';
  let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), mx = 0, my = 0;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) };
  heroObserver?.disconnect(); size(); heroObserver = new ResizeObserver(size); heroObserver.observe(cv);
  cv.parentElement.onpointermove = e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5 };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const candles = []; let price = 100; const CW = 14;
  const push = () => { const o = price, c = o + (rnd() - .47) * 3.2, h = Math.max(o, c) + rnd() * 1.6, l = Math.min(o, c) - rnd() * 1.6; price = c; candles.push({ o, c, h, l, v: .3 + rnd() * .7 }) };
  for (let i = 0; i < 260; i++) push();
  const line = []; let lv = .5; for (let i = 0; i < 400; i++) { lv += (rnd() - .48) * .03; lv = Math.min(.85, Math.max(.2, lv)); line.push(lv) }
  let off = 0, last = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = now => {
    const dt = Math.min(50, now - last); last = now; if (!reduce) off += dt * .018;
    if (off >= CW) { off -= CW; candles.shift(); push(); line.shift(); lv += (rnd() - .48) * .03; lv = Math.min(.85, Math.max(.2, lv)); line.push(lv) }
    ctx.clearRect(0, 0, W, H);
    const px = mx * 18, py = my * 12;
    ctx.strokeStyle = ln; ctx.lineWidth = 1; for (let x = (-off * .5 + px) % 60; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() } for (let y = (py % 60 + 60) % 60; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
    const n = Math.ceil(W / CW) + 2, vis = candles.slice(-n); const hi = Math.max(...vis.map(c => c.h)), lo = Math.min(...vis.map(c => c.l));
    const top = H * .22, bot = H * .78, Y = v => bot - (v - lo) / (hi - lo || 1) * (bot - top) + py;
    vis.forEach((c, i) => {
      const x = W - (vis.length - i) * CW - off + CW + px * .6, col = c.c >= c.o ? up : dn;
      ctx.globalAlpha = .16 + .5 * (i / vis.length); ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x, Y(c.h)); ctx.lineTo(x, Y(c.l)); ctx.stroke();
      const y1 = Y(Math.max(c.o, c.c)), y2 = Y(Math.min(c.o, c.c)); ctx.fillRect(x - 4, y1, 8, Math.max(1, y2 - y1));
      ctx.globalAlpha = .08 + .15 * (i / vis.length); ctx.fillRect(x - 4, H - c.v * 60, 8, c.v * 60);
    });
    ctx.globalAlpha = 1;
    const step = W / (line.length - 40); ctx.beginPath(); line.forEach((v, i) => { const x = i * step - off * (step / CW) + px, y = H * (1 - v) + py; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) });
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.shadowColor = acc; ctx.shadowBlur = 16; ctx.stroke(); ctx.shadowBlur = 0;
    const lx = (line.length - 41) * step - off * (step / CW) + px, ly = H * (1 - line[line.length - 41]) + py;
    ctx.fillStyle = acc; ctx.globalAlpha = .25 + .15 * Math.sin(now / 300); ctx.beginPath(); ctx.arc(lx, ly, 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, 7); ctx.fill();
    if (cur === 'home' && !reduce) heroRAF = requestAnimationFrame(frame);
  };
  heroRAF = requestAnimationFrame(frame);
}
async function loadPublicPrices() {
  if (!sb) return;
  const { data } = await sb.from('quotes').select('name,price,change,change_pct,kind,updated_at').eq('kind', 'Benchmark');
  const list = data || []; if (!list.length) { $('#liveCardRows').innerHTML = '<div class="row"><span class="mu">Prices unavailable right now</span></div>'; return }
  $('#liveCardRows').innerHTML = list.map(q => `<div class="row"><span>${esc(q.name)}</span><span class="mono">${(+q.price).toLocaleString('en-US', { maximumFractionDigits: 2 })} <span class="${cls(+q.change_pct)}">${pc(+q.change_pct)}</span></span></div>`).join('') + `<div class="row"><span class="mu">Updated</span><span class="mono mu">${new Date(Math.max(...list.map(q => Date.parse(q.updated_at)))).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span></div>`;
  const one = list.map(q => `<a class="tk" href="${tvUrl(q.symbol)}" target="_blank" rel="noopener" title="Open ${esc(q.name)} in TradingView"><b>${esc(q.name)}</b><span>${(+q.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}</span><span class="${cls(+q.change_pct)}">${pc(+q.change_pct)}</span></a>`).join('').repeat(4);
  $('#pubTape').innerHTML = `<div>${one}</div><div aria-hidden="true">${one}</div>`; $('#pubTape').hidden = false;
}

// ================= tick and boot =================
setInterval(() => { renderWorld(); if (cur == 'market-clock' && authed) tickClock(); const a = $('#liveAge'); if (a) a.textContent = feedAge(S.q, Date.now(), market(Date.now()).open); }, 1000);
renderWorld(); bindWorldDrag(); loadWeather(); locate(false); setInterval(() => { if (!document.hidden) loadWeather() }, 600000);
loadPublicPrices(); setInterval(() => { if (!document.hidden && !authed) loadPublicPrices() }, 60000);
if (embedded && $('#sessionHint')) {
  const hint = $('#sessionHint');
  hint.hidden = false;
  try {
    localStorage.setItem('bi_probe','1'); localStorage.removeItem('bi_probe');
  } catch {
    hint.textContent = 'Storage is blocked here. You may need to sign in again when you reopen this preview.';
  }

}
if (!sb) route();
else {
  sb.auth.onAuthStateChange((ev) => { if (ev == 'PASSWORD_RECOVERY') { location.hash = '#reset'; route() } if (ev == 'SIGNED_OUT' && authed) logout() });
  sb.auth.getSession().then(({ data }) => {
    if (authHash && data.session) { history.replaceState(null, '', '#reset'); route(); return }
    if (!data.session) return route();
    return enter(data.session, true).then(() => { if (!authed) route() });
  }).catch(() => {
    route();
    $('#loginMsg').textContent = 'Could not restore your session. Please reopen the preview or sign in again.';
  });
}
}
addEventListener('hashchange', () => document.getElementById('who')?.classList.remove('open'));

// iPhone and iPad pause pages in the background and close their live connection.
// When the page comes back, renew the sign-in and reload the figures.
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = Date.now(); return }
  if (!sb || !authed) return;
  const { data } = await sb.auth.getSession();
  if (!data.session) { const r = await sb.auth.refreshSession(); if (!r.data.session) return }
  if (Date.now() - hiddenAt > 30000) startData();
});
addEventListener('pageshow', e => { if (e.persisted && sb && authed) startData() });
