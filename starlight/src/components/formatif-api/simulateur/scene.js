/* Simulateur Café : plan du café, vue client (téléphone), vue employé (tablette) et journal,
   montés dans un élément racine. mount(root) renvoie la fonction de démontage. */
import { buildScenario, PEOPLE, ROLES, STATUS, money, clock } from './scenario.js';

const NS = 'http://www.w3.org/2000/svg';
const MS_PER_SEC = 180; // durée réelle d'une seconde simulée, à 1× : le service dure un peu moins de 6 minutes
const PACE = 0.05; // vitesse de marche, en unités du plan par milliseconde, à 1×

const MARKUP = `<div class="app">
 <div class="top">
  <div class="brand">
   <svg width="34" height="34" viewBox="0 0 38 38" aria-hidden="true"><rect x="1" y="1" width="36" height="36" rx="10" fill="var(--accent)"/><path d="M9 17h17v5a8.5 8.5 0 0 1-17 0z" fill="var(--accent-ink)"/><path d="M26 18h2.5a3 3 0 0 1 0 6H25" stroke="var(--accent-ink)" stroke-width="2" fill="none"/><path d="M14 8c-2 3 2 4 0 7M20 8c-2 3 2 4 0 7" stroke="var(--accent-ink)" stroke-width="2" fill="none" stroke-linecap="round"/></svg>
   <div><strong class="brand-title">Simulateur Café</strong><small>Le Café du Cégep Belle-Rive, de 11 h 30 à midi</small></div>
  </div>
  <button class="btn" id="fullBtn" type="button" aria-pressed="false">Agrandir</button>
 </div>
 <div class="scene-wrap" id="sceneWrap" tabindex="0"><svg id="scene" viewBox="0 0 640 318" role="img" aria-label="Plan du café vu du dessus"></svg></div>
  <div class="transport">
   <button class="btn primary" id="play" type="button">▶ Lecture</button>
   <span class="clock" id="clock"></span>
   <div class="seg" id="speeds" role="group" aria-label="Vitesse"><button type="button" data-s="1" class="on">1×</button><button type="button" data-s="2">2×</button><button type="button" data-s="4">4×</button></div>
   <button class="btn" id="prevEv" type="button" aria-label="Étape précédente">‹ Étape</button>
   <button class="btn" id="nextEv" type="button" aria-label="Étape suivante">Étape ›</button>
   <div class="timeline"><div class="marks" id="marks"></div><input type="range" id="tl" min="0" max="100" value="0" step="1" aria-label="Temps"></div>
   <label class="tog"><input type="checkbox" id="pauseRef" checked> Pause aux refus</label>
  </div>
  <div class="now" id="now" aria-live="polite"></div>
  <section class="panel p-tablet">
   <div class="panel-h"><span>Vue employé</span><small>la tablette du bar, partagée par Karim, Lucie et Amira</small></div>
   <div id="tablet"></div>
  </section>
  <section class="panel p-phone">
   <div class="panel-h"><span>Vue client</span><small>l'application, sur le téléphone de</small><span class="follow" id="follow" role="group" aria-label="Client suivi"></span></div>
   <div id="phone"></div>
  </section>
  <section class="panel p-journal">
   <div class="panel-h"><span>Journal</span><span class="follow" id="filters" role="group" aria-label="Filtrer le journal"></span></div>
   <ol class="journal" id="journal"></ol>
  </section>
</div>`;

/* ---------- géométrie du plan ---------- */
const TABLES = [[200, 170], [310, 170], [420, 170], [200, 245], [310, 245], [420, 245]];
const heading = (dx, dy) => (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = regarde vers le haut du plan
const SEATS = TABLES.flatMap(([cx, cy]) => [90, 210, 330].map((a) => {
  const q = (a * Math.PI) / 180, x = cx + 27 * Math.cos(q), y = cy + 27 * Math.sin(q);
  return [x, y, heading(cx - x, cy - y)];
}));
const SPOTS = {
  'S:tab': [176, 50, 0], 'S:bar1': [212, 50, 0], 'S:bar2': [276, 50, 0], 'S:idle1': [212, 60, 180], 'S:idle2': [276, 60, 180],
  'S:pick': [92, 60, 180], 'S:shelf1': [124, 60, 180], 'S:shelf2': [150, 60, 180], 'S:cash': [490, 60, 180], 'S:vitrine': [386, 62, 180],
  pick: [92, 121, 0], cash: [490, 121, 0], wait0: [50, 152, 60], exit: [560, 336, 180],
};
const DOOR = [560, 336];
const pointOf = (loc) => (!loc || loc === 'out' ? null : loc.startsWith('seat') ? SEATS[+loc.slice(4)] : SPOTS[loc] || null);
function along(pts, f) {
  let L = 0;
  const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  if (!L) return pts[pts.length - 1];
  let d = f * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const u = seg[i] ? d / seg[i] : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}

/* ---------- déplacements : grille de navigation qui contourne les comptoirs et les tables ---------- */
const NAV = (() => {
  const C = 4, W = 160, H = 86, M = 5;
  const OB = [[30, 16, 546, 36], [36, 76, 540, 100], ...TABLES.map(([x, y]) => [x - 19, y - 19, x + 19, y + 19])];
  const blocked = (x, y) => {
    const room = x >= 20 + M && x <= 620 - M && y >= 10 + M && y <= 290 - M;
    const door = x >= 532 + M && x <= 588 - M && y > 280;
    if (!(room || door)) return true;
    return OB.some((r) => x > r[0] - M && x < r[2] + M && y > r[1] - M && y < r[3] + M);
  };
  const g = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = blocked(i * C + C / 2, j * C + C / 2) ? 1 : 0;
  const cell = (x, y) => [Math.max(0, Math.min(W - 1, Math.floor(x / C))), Math.max(0, Math.min(H - 1, Math.floor(y / C)))];
  const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !g[j * W + i];
  const snap = (i, j) => {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && free(i + di, j + dj)) return [i + di, j + dj];
    }
    return [i, j];
  };
  const ctr = (i, j) => [i * C + C / 2, j * C + C / 2];
  const los = (a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let k = 1; k < n; k++) { const [i, j] = cell(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); if (g[j * W + i]) return false; }
    return true;
  };
  const cache = new Map();
  function path(a, b) {
    if (los(a, b)) return [a, b];
    const [si, sj] = snap(...cell(...a)), [ti, tj] = snap(...cell(...b));
    const key = si + ',' + sj + '>' + ti + ',' + tj;
    let mid = cache.get(key);
    if (!mid) {
      const n = W * H, gs = new Float32Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
      const s = sj * W + si, t = tj * W + ti;
      gs[s] = 0;
      const heap = [[0, s]];
      const push = (f, v) => { heap.push([f, v]); let k = heap.length - 1; while (k > 0) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
      const pop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, rr = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } }
        return top;
      };
      while (heap.length) {
        const [, u] = pop();
        if (closed[u]) continue;
        closed[u] = 1;
        if (u === t) break;
        const ui = u % W, uj = (u - ui) / W;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const vi = ui + di, vj = uj + dj;
          if (!free(vi, vj)) continue;
          if (di && dj && (!free(ui + di, uj) || !free(ui, uj + dj))) continue;
          const v = vj * W + vi, c = gs[u] + (di && dj ? 1.414 : 1);
          if (c < gs[v]) { gs[v] = c; prev[v] = u; push(c + Math.hypot(ti - vi, tj - vj), v); }
        }
      }
      mid = [];
      if (prev[t] >= 0 || t === s) { let u = t; while (u >= 0) { mid.unshift(ctr(u % W, (u - (u % W)) / W)); if (u === s) break; u = prev[u]; } }
      cache.set(key, mid);
    }
    const pts = [a, ...mid, b], out = [pts[0]];
    let k = 0;
    while (k < pts.length - 1) { let far = k + 1; for (let m = pts.length - 1; m > k + 1; m--) if (los(pts[k], pts[m])) { far = m; break; } out.push(pts[far]); k = far; }
    return out;
  }
  return { path };
})();

/* ---------- palettes des personnages ---------- */
const SKIN = ['#F3D0B1', '#E2B48C', '#C68E63', '#9C6A45', '#6F4630'];
const HAIR = ['#2A1C14', '#4A3222', '#6E4A2A', '#9B6B35', '#D2AE72', '#161616', '#7C2E25', '#A7ABB0'];
const CLOTH = ['#4F6FA8', '#B8574B', '#5E9468', '#8A64A6', '#C99A3A', '#3F8690', '#A3526F', '#6F747C', '#CF7A3C', '#3C7F62', '#34495E', '#D9D2C3'];
const SCARF = ['#2F5D8A', '#7A4A8C', '#2E7D6B', '#B0566B', '#444B55'];
const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const STEPS = ['received', 'preparing', 'ready', 'picked_up'];
const STEP_LABEL = { received: 'Reçue', preparing: 'En préparation', ready: 'Prête', picked_up: 'Remise' };

export function mount(root) {
  root.innerHTML = MARKUP;
  const $ = (s) => root.querySelector(s);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SIM = buildScenario();
  const STEPS_EV = SIM.events.map((e, i) => ({ ...e, k: i + 1 })).filter((e) => !e.silent); // k : indice de l'instantané après l'étape
  const APP_USERS = Object.keys(PEOPLE).filter((k) => PEOPLE[k].kind === 'client' && PEOPLE[k].type !== 'counter');
  let alive = true, visible = true, raf = 0, lastFrame = 0;
  let tau = 0, playing = false, speed = 1, SNAP = true, lastK = -1, lastSig = '', FOLLOW = 'auto', FILTER = 'all';
  const G = { nodes: {} };

  /* ---------- plan : dessin statique ---------- */
  const text = (g, x, y, str, o = {}) => { const t = el('text', { x, y, 'text-anchor': o.anchor || 'middle', style: `font-size:${o.size || 6.5}px;font-weight:${o.weight || 800};letter-spacing:${o.ls || '.04em'}`, fill: o.fill || 'var(--muted)' }, g); t.textContent = str; return t; };
  function drawStatic() {
    const svg = $('#scene');
    const defs = el('defs', {}, svg);
    const pat = el('pattern', { id: 'planks', width: 64, height: 24, patternUnits: 'userSpaceOnUse' }, defs);
    el('rect', { width: 64, height: 24, fill: 'var(--floor)' }, pat);
    el('path', { d: 'M0 12H64M0 24H64M22 0V12M54 12V24', fill: 'none', stroke: 'var(--tile)', 'stroke-width': 1 }, pat);
    const chk = el('pattern', { id: 'tiles', width: 14, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
    el('rect', { width: 14, height: 14, fill: 'var(--floor2)' }, chk);
    el('path', { d: 'M14 0H0V14', fill: 'none', stroke: 'var(--tile)', 'stroke-width': 1 }, chk);
    el('rect', { x: 0, y: 0, width: 640, height: 318, fill: 'var(--panel)' }, svg);
    el('rect', { x: 20, y: 10, width: 600, height: 280, fill: 'url(#planks)' }, svg);
    el('rect', { x: 20, y: 10, width: 600, height: 90, fill: 'url(#tiles)' }, svg);
    el('rect', { x: 536, y: 264, width: 48, height: 22, rx: 3, fill: 'var(--wall)', opacity: 0.35 }, svg);
    const wall = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: 'var(--wall)', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    wall(20, 10, 620, 10); wall(20, 10, 20, 290); wall(620, 10, 620, 290); wall(20, 290, 532, 290); wall(588, 290, 620, 290);
    [[60, 150], [190, 300], [340, 450]].forEach(([a, b]) => el('line', { x1: a, y1: 290, x2: b, y2: 290, stroke: '#9CC7DE', 'stroke-width': 2.2 }, svg));
    el('path', { d: 'M532 290a28 28 0 0 1 28 -28', fill: 'none', stroke: 'var(--wall)', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, svg);
    text(svg, 560, 305, 'ENTRÉE', { size: 6 });
    const plant = (x, y) => { el('circle', { cx: x, cy: y, r: 9, fill: '#8A5A3B' }, svg); [[0, -5], [5, 2], [-5, 2], [0, 1]].forEach(([dx, dy], i) => el('circle', { cx: x + dx, cy: y + dy, r: 5.5, fill: i % 2 ? '#4E9A63' : '#3F8453' }, svg)); };
    plant(36, 272); plant(604, 120); plant(604, 236);
    // comptoir arrière : tablette du bar, machines, évier, tasses, four
    el('rect', { x: 30, y: 16, width: 516, height: 20, rx: 3, fill: '#8C6A4A', stroke: 'var(--wall)' }, svg);
    el('rect', { x: 31, y: 17, width: 514, height: 5, rx: 2, fill: '#D5DADE', opacity: 0.7 }, svg);
    [198, 262].forEach((x) => { el('rect', { x, y: 18, width: 30, height: 16, rx: 3, fill: '#B9C2C8', stroke: '#6E7880' }, svg); el('circle', { cx: x + 8, cy: 29, r: 2.6, fill: '#3B4248' }, svg); el('circle', { cx: x + 22, cy: 29, r: 2.6, fill: '#3B4248' }, svg); el('rect', { x: x + 4, y: 20, width: 22, height: 4, rx: 1, fill: '#3B4248' }, svg); });
    el('rect', { x: 318, y: 19, width: 26, height: 14, rx: 3, fill: '#AEB8BF' }, svg); el('rect', { x: 322, y: 22, width: 18, height: 8, rx: 2, fill: '#7F8D97' }, svg);
    for (let i = 0; i < 6; i++) el('circle', { cx: 366 + (i % 3) * 8, cy: 23 + Math.floor(i / 3) * 7, r: 3, fill: '#FFFFFF', stroke: '#B9AFA0', 'stroke-width': 0.6 }, svg);
    el('rect', { x: 400, y: 19, width: 30, height: 14, rx: 2, fill: '#6B4A32' }, svg); text(svg, 415, 28.6, 'four', { size: 4.6, fill: '#F4E3D6', ls: '0' });
    // comptoir de service : ramassage, bar, vitrine, caisse
    el('rect', { x: 36, y: 76, width: 504, height: 24, rx: 4, fill: '#B8895C', stroke: 'var(--wall)' }, svg);
    el('rect', { x: 37, y: 77, width: 502, height: 6, rx: 2.5, fill: '#E8D7BF', opacity: 0.8 }, svg);
    [158, 334, 440].forEach((x) => el('line', { x1: x, y1: 78, x2: x, y2: 98, stroke: 'var(--wall)', 'stroke-width': 0.8 }, svg));
    el('rect', { x: 338, y: 79, width: 98, height: 18, rx: 3, fill: '#EAF4F8', stroke: '#8FB3C4', 'stroke-width': 1 }, svg);
    el('rect', { x: 462, y: 81, width: 26, height: 14, rx: 2, fill: '#3B4248' }, svg); el('rect', { x: 465, y: 83, width: 20, height: 8, rx: 1, fill: '#9FE0B8' }, svg);
    el('rect', { x: 496, y: 84, width: 9, height: 12, rx: 1.5, fill: '#2E3A44' }, svg);
    text(svg, 96, 108.5, 'RAMASSAGE'); text(svg, 246, 108.5, 'BAR'); text(svg, 386, 108.5, 'VITRINE'); text(svg, 490, 108.5, 'CAISSE');
    // tables et chaises
    SEATS.forEach(([x, y, a]) => { const c = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})` }, svg); el('rect', { x: -8, y: -7, width: 16, height: 15, rx: 4, fill: '#C9A27E', stroke: '#9C7A58', 'stroke-width': 0.8 }, c); el('rect', { x: -8, y: 5, width: 16, height: 4, rx: 2, fill: '#9C7A58' }, c); });
    TABLES.forEach(([x, y]) => { el('circle', { cx: x + 1, cy: y + 1.5, r: 19, fill: '#000', opacity: 0.1 }, svg); el('circle', { cx: x, cy: y, r: 18, fill: '#E9D9BF', stroke: '#B79B78' }, svg); el('rect', { x: x - 4, y: y - 4, width: 8, height: 8, rx: 1, fill: '#FFFFFF', stroke: '#2E3A44', 'stroke-width': 0.6 }, svg); el('path', { d: `M${x - 2} ${y - 2}h1.6v1.6h-1.6zM${x + 0.6} ${y - 2}h1.6v1.6h-1.6zM${x - 2} ${y + 0.6}h1.6v1.6h-1.6zM${x + 1} ${y + 1}h1v1h-1z`, fill: '#2E3A44' }, svg); });
    text(svg, 100, 282, 'un code QR par table ouvre le menu', { size: 5.2, ls: '0', weight: 700 });
    G.dyn = el('g', {}, svg);
    G.people = el('g', {}, svg);
  }
  function drawDynamic(S) {
    const g = G.dyn;
    g.innerHTML = '';
    // tablette du bar : numéros des commandes à faire et en cours
    el('rect', { x: 158, y: 17, width: 34, height: 18, rx: 2, fill: '#14181C', stroke: '#3B4248' }, g);
    const open = S.orders.filter((o) => o.status === 'received' || o.status === 'preparing');
    open.slice(0, 6).forEach((o, k) => { el('text', { x: 160.5 + (k % 3) * 10.5, y: 24.5 + Math.floor(k / 3) * 7, style: 'font-size:5px;font-weight:800', fill: o.status === 'preparing' ? '#F2B640' : '#F4F6F8' }, g).textContent = o.id; });
    // vitrine
    [['croissant', '#D49A45'], ['muffin', '#6B4630'], ['sandwich', '#E8D2A8']].forEach(([key, c], col) => {
      const n = Math.max(0, S.menu.find((m) => m.key === key).stock || 0);
      for (let u = 0; u < Math.min(6, n); u++) el('rect', { x: 346 + col * 30 + (u % 3) * 7.4, y: 82 + Math.floor(u / 3) * 6.4, width: 6, height: 4.6, rx: 1.6, fill: c, stroke: 'rgba(0,0,0,.2)', 'stroke-width': 0.4 }, g);
    });
    // tablette de ramassage : une commande prête = un sac numéroté
    S.orders.filter((o) => o.status === 'ready').slice(0, 4).forEach((o, k) => {
      const x = 44 + k * 27;
      el('rect', { x, y: 80, width: 23, height: 9, rx: 2, fill: '#F4E9D8', stroke: '#B79B78', 'stroke-width': 0.6 }, g);
      el('text', { x: x + 11.5, y: 86.8, 'text-anchor': 'middle', style: 'font-size:5.8px;font-weight:800', fill: '#3B2A1E' }, g).textContent = o.id;
    });
  }

  /* ---------- personnages vus du dessus ---------- */
  function figure(key) {
    const p = PEOPLE[key];
    const g = el('g', { class: 'person', 'data-id': key }, G.people);
    if (p.kind === 'client' && p.type !== 'counter') g.addEventListener('click', () => { FOLLOW = key; lastSig = ''; });
    el('ellipse', { cx: 1, cy: 2, rx: 10, ry: 8, fill: '#000', opacity: 0.14 }, g);
    g._halo = el('circle', { cx: 0, cy: 0, r: 13.5, fill: 'none', stroke: 'var(--hl)', 'stroke-width': 2.2, opacity: 0 }, g);
    const b = (g._body = el('g', {}, g));
    const skin = SKIN[p.skin], hair = HAIR[p.hair], staff = p.kind === 'staff';
    const cloth = staff ? '#2F3A36' : CLOTH[p.cloth], scarf = SCARF[p.scarf ?? 0];
    g._feet = [el('ellipse', { cx: -3.2, cy: -3, rx: 2.1, ry: 3.2, fill: '#2B2B2E' }, b), el('ellipse', { cx: 3.2, cy: -3, rx: 2.1, ry: 3.2, fill: '#2B2B2E' }, b)];
    if (p.pack != null) el('rect', { x: -5, y: 2, width: 10, height: 7, rx: 3, fill: shade(CLOTH[p.pack], 0.8), stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.5 }, b);
    if (p.style === 'long') el('ellipse', { cx: 0, cy: 3.6, rx: 5, ry: 4.6, fill: hair }, b);
    if (p.style === 'scarf') el('ellipse', { cx: 0, cy: 3, rx: 6, ry: 4.6, fill: scarf }, b);
    [-1, 1].forEach((s) => el('ellipse', { cx: s * 8.3, cy: -0.6, rx: 2.5, ry: 4.3, fill: shade(cloth, 0.86), transform: `rotate(${s * -12} ${s * 8.3} -0.6)` }, b));
    g._hands = [-1, 1].map((s) => el('circle', { cx: s * 7.4, cy: -4.6, r: 1.8, fill: skin, stroke: 'rgba(0,0,0,.18)', 'stroke-width': 0.4 }, b));
    el('ellipse', { cx: 0, cy: 0.5, rx: 8.6, ry: 5.8, fill: cloth, stroke: shade(cloth, 0.7), 'stroke-width': 0.7 }, b);
    if (staff) { el('path', { d: 'M-4.6 -3.4Q0 -7 4.6 -3.4L3.4 -0.4Q0 -2 -3.4 -0.4Z', fill: '#3F7D5C' }, b); el('path', { d: 'M-3.4 -0.6L-2 4.8M3.4 -0.6L2 4.8', stroke: '#3F7D5C', 'stroke-width': 1.3, fill: 'none' }, b); }
    if (p.style !== 'scarf') [-1, 1].forEach((s) => el('circle', { cx: s * 4.7, cy: -1.3, r: 1.1, fill: skin }, b));
    el('circle', { cx: 0, cy: -1.3, r: 4.8, fill: skin, stroke: 'rgba(0,0,0,.2)', 'stroke-width': 0.5 }, b);
    if (p.style === 'buzz') el('circle', { cx: 0, cy: -0.9, r: 4.3, fill: hair, opacity: 0.45 }, b);
    else if (p.style === 'scarf') el('path', { d: 'M-5 -2.2A5 5 0 1 0 5 -2.2Q0 -4.6 -5 -2.2Z', fill: scarf }, b);
    else if (p.style === 'cap') { el('circle', { cx: 0, cy: -1.1, r: 4.9, fill: '#3F7D5C' }, b); el('path', { d: 'M-3.8 -4.4Q0 -9.2 3.8 -4.4Q0 -5.6 -3.8 -4.4Z', fill: '#2F5E45' }, b); }
    else el('path', { d: 'M-4.9 -2.6A5 5 0 1 0 4.9 -2.6Q0 -5.2 -4.9 -2.6Z', fill: hair }, b);
    if (p.style === 'bun') el('circle', { cx: 0, cy: 3.8, r: 2.5, fill: hair }, b);
    if (p.style === 'tail') el('ellipse', { cx: 0, cy: 5, rx: 1.7, ry: 3.6, fill: hair }, b);
    if (p.style !== 'cap') el('circle', { cx: 0, cy: -5.9, r: 0.9, fill: shade(skin, 0.9) }, b);
    g._phone = el('rect', { x: 4.4, y: -9.2, width: 3.2, height: 5.2, rx: 0.8, fill: '#1F2428', stroke: '#7FB6D6', 'stroke-width': 0.5 }, b);
    g._tray = el('g', {}, b);
    el('rect', { x: -7, y: -14.5, width: 14, height: 8, rx: 1.6, fill: '#E9E2D6', stroke: '#B9AFA0', 'stroke-width': 0.5 }, g._tray);
    el('circle', { cx: -2.6, cy: -10.5, r: 2.4, fill: '#FFFFFF', stroke: '#6B4A32', 'stroke-width': 1.2 }, g._tray);
    el('rect', { x: 1.6, y: -12.6, width: 4, height: 4, rx: 0.8, fill: '#D49A45' }, g._tray);
    const lab = el('text', { x: 0, y: -13.5, 'text-anchor': 'middle', class: staff ? 'role' : 'tag' }, g);
    lab.textContent = p.name;
    g._ang = 0;
    G.nodes[key] = g;
    return g;
  }

  /* ---------- état courant ---------- */
  const kAt = (t) => { let k = 0; while (k < SIM.events.length && SIM.events[k].t <= t) k++; return k; };
  const stepAt = (k) => { let cur = null; for (const e of STEPS_EV) { if (e.k <= k) cur = e; else break; } return cur; };
  const followed = (k) => {
    if (FOLLOW !== 'auto') return FOLLOW;
    let who = 'maya';
    for (const e of STEPS_EV) { if (e.k > k) break; if (e.role === 'customer' && APP_USERS.includes(e.who)) who = e.who; }
    return who;
  };

  /* ---------- vue client : l'application ---------- */
  function phoneHTML(S, key, cur) {
    const ph = S.phone[key], name = PEOPLE[key].name, live = cur && cur.who === key;
    const tapped = (what) => (live && ph && ph.tap === what ? ' tapped' : '');
    let body = '';
    if (!ph) body = `<p class="dv-empty">${esc(name)} n'a pas encore ouvert l'application.</p>`;
    else if (ph.screen === 'login') {
      body = `<h4>Connexion</h4><div class="ph-field">${esc(name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''))}@exemple.ca</div><div class="ph-field">••••••••</div><div class="ph-btn primary${tapped('login')}">Se connecter</div><p class="ph-ok">Session ouverte.</p>`;
    } else if (ph.screen === 'menu') {
      const list = (kind) => ph.seen.filter((m) => m.kind === kind).map((m) => `<li class="${m.available ? '' : 'off'}"><span>${esc(m.name)}</span><b>${m.available ? money(m.price) : 'épuisé'}</b><i>+</i></li>`).join('');
      body = `<p class="ph-note">Menu chargé à ${clock(ph.seenAt)} · ${ph.logged ? 'session ouverte' : 'sans session'}</p><h4>Boissons</h4><ul class="ph-list">${list('drink')}</ul><h4>À manger</h4><ul class="ph-list">${list('food')}</ul>${ph.logged ? '' : '<p class="ph-note">Il faut ouvrir une session pour commander.</p>'}`;
    } else if (ph.screen === 'cart') {
      const total = ph.cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
      body = `<h4>Votre panier</h4><ul class="ph-list">${ph.cart.map((l) => `<li><span>${l.qty > 1 ? l.qty + ' × ' : ''}${esc(l.name)}</span><b>${money(l.unitPrice * l.qty)}</b></li>`).join('')}<li class="total"><span>Total</span><b>${money(total)}</b></li></ul><p class="ph-note">Ramassage : dès que possible</p><div class="ph-btn primary${tapped('order')}">Commander</div>`;
    } else {
      const o = S.orders.find((x) => x.id === ph.orderId), idx = STEPS.indexOf(o.status);
      const track = o.status === 'cancelled' ? '<p class="ph-cancel">Commande annulée</p>' : `<ol class="ph-steps">${STEPS.map((s, i) => `<li class="${i <= idx ? 'done' : ''}${i === idx ? ' cur' : ''}">${STEP_LABEL[s]}</li>`).join('')}</ol>`;
      body = `<h4>Commande ${o.id}</h4>${live && ph.tap === 'order' ? '<p class="ph-ok">Commande envoyée.</p>' : ''}${track}<div class="ph-code"><span>Code de ramassage</span><b>${o.code}</b></div><ul class="ph-list">${o.lines.map((l) => `<li><span>${l.qty > 1 ? l.qty + ' × ' : ''}${esc(l.name)}</span><b>${money(l.unitPrice * l.qty)}</b></li>`).join('')}<li class="total"><span>Total</span><b>${money(o.total)}</b></li></ul><p class="ph-note">Ramassage : ${o.pickup ? 'à ' + o.pickup : 'dès que possible'}</p><div class="ph-row"><div class="ph-btn${tapped('refresh')}">Actualiser</div><div class="ph-btn${o.status === 'received' || tapped('cancel') ? '' : ' disabled'}${tapped('cancel')}">Annuler</div></div>`;
    }
    if (ph && ph.error) body += `<p class="dv-error" role="alert">${esc(ph.error)}</p>`;
    return `<div class="device phone"><div class="dv-top"><span>${clock(tau)}</span><span class="dv-app">Café Belle-Rive</span></div><div class="dv-body">${body}</div></div>`;
  }

  /* ---------- vue employé : la tablette du bar ---------- */
  function tabletHTML(S, cur) {
    const T = S.tablet, live = cur && cur.role === 'employee', f = (live && T.focus) || {};
    let body = '';
    if (T.tab === 'orders') {
      const card = (o) => {
        const act = { received: 'Prendre', preparing: 'Prête', ready: 'Remettre' }[o.status];
        const hot = f.order === o.id;
        return `<div class="card${hot ? ' focus' : ''}"><div class="c-h"><b>${o.id}</b><span>${esc(o.name)}</span>${o.source === 'counter' ? '<em>comptoir</em>' : ''}${o.pickup ? `<em>pour ${o.pickup}</em>` : ''}</div><div class="c-l">${o.lines.map((l) => `${l.qty > 1 ? l.qty + ' × ' : ''}${esc(l.name)}`).join(', ')}</div><div class="c-f">${o.by ? `<span class="by">${esc(o.by)}</span>` : '<span></span>'}<span class="c-btn">${act}</span></div></div>`;
      };
      const col = (st, title) => { const list = S.orders.filter((o) => o.status === st); return `<div class="col"><h4>${title} <small>${list.length}</small></h4>${list.map(card).join('') || '<p class="dv-empty">Aucune</p>'}</div>`; };
      const done = S.orders.filter((o) => o.status === 'picked_up').length, gone = S.orders.filter((o) => o.status === 'cancelled').length;
      body = `<div class="board">${col('received', 'À faire')}${col('preparing', 'En cours')}${col('ready', 'Prêtes')}</div><p class="tb-foot">Remises : ${done} · Annulées : ${gone}</p>`;
    } else {
      const form = live && T.form ? `<div class="tb-form"><b>Nouvel article</b><span class="ph-field">${esc(T.form.name)}</span><span class="ph-field">${esc(T.form.kind)}</span><span class="ph-field">${esc(T.form.price)} $</span><span class="c-btn tapped">Ajouter</span></div>` : '';
      body = `${form}<table class="tb-menu"><thead><tr><th>Article</th><th>Prix</th><th>Au menu</th><th>Disponible</th></tr></thead><tbody>${S.menu.map((m) => `<tr class="${f.item === m.key ? 'focus' : ''}${m.onMenu ? '' : ' out'}"><td>${esc(m.name)}</td><td>${money(m.price)}</td><td><span class="sw${m.onMenu ? ' on' : ''}${f.item === m.key && f.action === 'remove' ? ' tapped' : ''}"></span></td><td><span class="sw${m.available ? ' on' : ''}${f.item === m.key && f.action === 'toggle' ? ' tapped' : ''}"></span>${m.available ? '' : ' <em>épuisé</em>'}</td></tr>`).join('')}</tbody></table>`;
    }
    let over = '';
    const M = live && T.modal;
    if (M && M.kind === 'pickup') over = `<div class="tb-modal${M.ok ? '' : ' bad'}"><b>Remettre la commande ${M.order}</b><span>Client : ${esc(M.name)}</span><span>Code saisi : <code>${M.typed}</code></span><strong>${M.ok ? 'Code accepté : commande remise.' : 'Refusé : ce code n\'est pas celui de la commande.'}</strong></div>`;
    if (M && M.kind === 'counter') over = `<div class="tb-modal"><b>Commande au comptoir</b><span>${esc(M.name)} · ${esc(M.lines)} · ${money(M.total)}</span><strong>Commande ${M.order} créée, coupon imprimé.</strong></div>`;
    if (M && M.kind === 'login') over = `<div class="tb-modal"><b>Ouverture des sessions</b><span>${M.names.map(esc).join(', ')}</span><strong>Trois comptes d'employé, un par personne.</strong></div>`;
    if (live && T.toast) over = `<div class="tb-modal${T.toast.ok ? '' : ' bad'}"><strong>${esc(T.toast.text)}</strong></div>`;
    const tabs = `<span class="tabs"><b class="${T.tab === 'orders' ? 'on' : ''}">Commandes</b><b class="${T.tab === 'menu' ? 'on' : ''}">Menu</b></span>`;
    return `<div class="device tablet"><div class="dv-top"><span class="dv-app">Tablette du bar</span>${tabs}<span class="dv-user">${T.user ? 'Session : ' + esc(T.user) : 'Aucune session'}</span></div><div class="dv-body">${body}${over}</div></div>`;
  }

  const shown = {};
  const put = (sel, html) => { if (shown[sel] !== html) { shown[sel] = html; $(sel).innerHTML = html; } };
  function renderViews(k) {
    const S = SIM.snaps[k], cur = stepAt(k), who = followed(k);
    const sig = k + '|' + who + '|' + FILTER + '|' + FOLLOW + '|' + clock(tau);
    if (sig === lastSig) return;
    lastSig = sig;
    put('#phone', phoneHTML(S, who, cur));
    put('#tablet', tabletHTML(S, cur));
    put('#follow', [['auto', 'Auto'], ...APP_USERS.map((u) => [u, PEOPLE[u].name])].map(([u, l]) => `<button type="button" class="fchip${FOLLOW === u ? ' on' : ''}${FOLLOW === 'auto' && u === who ? ' cur' : ''}" data-follow="${u}">${esc(l)}</button>`).join(''));
    put('#filters', [['all', 'Tout'], ['customer', 'Client'], ['employee', 'Employé'], ['refus', 'Refus']].map(([u, l]) => `<button type="button" class="fchip${FILTER === u ? ' on' : ''}" data-filter="${u}">${l}</button>`).join(''));
    $('#now').className = 'now' + (cur && !cur.ok ? ' refus' : '');
    put('#now', cur ? `<time>${cur.clock}</time><span class="rtag r-${cur.role}">${ROLES[cur.role]}</span><span>${esc(cur.text)}</span>` : '<span>Le service commence à 11 h 30.</span>');
    const list = STEPS_EV.filter((e) => e.k <= k && (FILTER === 'all' || (FILTER === 'refus' ? !e.ok : e.role === FILTER))).reverse();
    put('#journal', list.map((e) => `<li class="${e.ok ? '' : 'refus'}${cur && e.k === cur.k ? ' cur' : ''}" data-k="${e.k}" tabindex="0"><time>${e.clock}</time><span class="rtag r-${e.role}">${ROLES[e.role]}</span><span class="jt">${esc(e.text)}</span></li>`).join('') || '<li class="empty">Rien pour le moment.</li>');
  }

  /* ---------- rendu ---------- */
  function render() {
    const k = kAt(tau), S = SIM.snaps[k], now = performance.now(), cur = stepAt(k), who = followed(k);
    if (k !== lastK) { lastK = k; drawDynamic(S); }
    for (const key of Object.keys(PEOPLE)) {
      const p = PEOPLE[key], loc = S.loc[key], tgt = pointOf(loc);
      let node = G.nodes[key];
      if (!tgt && !node) continue;
      if (!node) node = figure(key);
      if (!tgt) { node._vis = false; node.style.display = 'none'; continue; }
      if (!node._vis || SNAP) {
        const first = !node._vis;
        node._vis = true; node._gone = false; node.style.display = '';
        if (first && !SNAP && p.kind === 'client') { node._pos = DOOR.slice(); node._goal = node._pos; node._ang = 0; }
        else { node._pos = [tgt[0], tgt[1]]; node._goal = node._pos; node._anim = null; node._ang = tgt[2]; }
      }
      if (Math.hypot(tgt[0] - node._goal[0], tgt[1] - node._goal[1]) > 0.5) {
        const pts = NAV.path(node._pos, [tgt[0], tgt[1]]);
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        node._anim = { pts, t0: now, dur: Math.max(350 / speed, len / (PACE * speed)) };
        node._goal = [tgt[0], tgt[1]];
      }
      let want = tgt[2], walking = false;
      if (node._anim) {
        const f = (now - node._anim.t0) / node._anim.dur;
        if (f >= 1) { node._pos = node._goal; node._anim = null; }
        else {
          const e = f < 0.1 ? (f * f) / 0.2 : f > 0.9 ? 1 - ((1 - f) * (1 - f)) / 0.2 : 0.05 + (f - 0.1) * (0.9 / 0.8);
          const q = along(node._anim.pts, e);
          want = Math.hypot(q[0] - node._pos[0], q[1] - node._pos[1]) > 0.02 ? heading(q[0] - node._pos[0], q[1] - node._pos[1]) : node._ang;
          node._pos = q; walking = true;
        }
      }
      if (loc === 'exit' && !node._anim) { node.style.display = 'none'; continue; }
      const d = ((want - node._ang + 540) % 360) - 180;
      node._ang += Math.abs(d) < 1 ? d : d * 0.18;
      const ph = walking ? Math.sin((now - node._anim.t0) / (150 / Math.sqrt(speed))) : 0;
      node.setAttribute('transform', `translate(${node._pos[0].toFixed(1)} ${node._pos[1].toFixed(1)})`);
      node._body.setAttribute('transform', `rotate(${node._ang.toFixed(1)}) scale(1.08)`);
      node._feet[0].setAttribute('cy', (-3 - ph * 3.2).toFixed(2));
      node._feet[1].setAttribute('cy', (-3 + ph * 3.2).toFixed(2));
      const carry = !!S.carry[key], seated = loc.startsWith('seat');
      const phone = p.kind === 'client' && !!S.phone[key] && !carry && !walking;
      node._tray.style.display = carry ? '' : 'none';
      node._phone.style.display = phone ? '' : 'none';
      node._hands[0].setAttribute('cx', carry ? -4 : -7.4); node._hands[1].setAttribute('cx', carry ? 4 : phone ? 5.6 : 7.4);
      node._hands[0].setAttribute('cy', carry ? -7.4 : -4.6 + ph * 1.4); node._hands[1].setAttribute('cy', carry ? -7.4 : phone ? -6 : -4.6 - ph * 1.4);
      const acting = cur && cur.who === key, sel = key === who && (seated || loc === 'pick');
      node._halo.setAttribute('opacity', acting ? 0.55 + 0.45 * Math.sin(now / 220) : sel ? 0.5 : 0);
      node._halo.setAttribute('stroke', acting && !cur.ok ? 'var(--warn)' : 'var(--hl)');
    }
    SNAP = false;
    renderViews(k);
    $('#clock').textContent = clock(tau);
    if (document.activeElement !== $('#tl')) $('#tl').value = Math.round(tau);
  }

  /* ---------- lecture ---------- */
  function setPlaying(v) {
    playing = v;
    $('#play').textContent = v ? '❚❚ Pause' : '▶ Lecture';
    if (v) { lastFrame = performance.now(); if (tau >= SIM.end) { tau = 0; SNAP = true; } }
  }
  function loop(now) {
    if (!alive) return;
    if (playing && visible) {
      const before = kAt(tau);
      tau = Math.min(SIM.end, tau + (Math.max(0, Math.min(250, now - lastFrame)) * speed) / MS_PER_SEC);
      const hit = SIM.events.slice(before, kAt(tau)).find((e) => !e.silent && !e.ok);
      if (hit && $('#pauseRef').checked) { tau = hit.t; setPlaying(false); }
      if (tau >= SIM.end) setPlaying(false);
    }
    lastFrame = now;
    if (visible) render();
    raf = requestAnimationFrame(loop);
  }
  let lastStepAt = 0;
  const jump = (t, snap = true) => { tau = Math.max(0, Math.min(SIM.end, t)); if (snap) SNAP = true; lastSig = ''; };
  const stepTo = (dir) => {
    const k = kAt(tau), cur = stepAt(k);
    const next = dir > 0 ? STEPS_EV.find((e) => e.t > tau) : [...STEPS_EV].reverse().find((e) => e.t < (cur ? cur.t : 0));
    setPlaying(false);
    /* en avançant vite d'étape en étape, on place les personnes directement, sans les faire marcher */
    const fast = performance.now() - lastStepAt < 1200;
    lastStepAt = performance.now();
    if (next) jump(next.t, dir < 0 || fast); else if (dir < 0) jump(0);
  };

  drawStatic();
  $('#tl').max = SIM.end;
  $('#marks').innerHTML = STEPS_EV.filter((e) => !e.ok).map((e) => `<i style="left:${((e.t / SIM.end) * 100).toFixed(2)}%" title="${esc(e.clock + ' · ' + e.text)}"></i>`).join('');
  $('#play').onclick = () => setPlaying(!playing);
  $('#speeds').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; speed = +b.dataset.s; $('#speeds').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
  $('#tl').oninput = (e) => { setPlaying(false); jump(+e.target.value); };
  $('#nextEv').onclick = () => stepTo(1);
  $('#prevEv').onclick = () => stepTo(-1);
  root.addEventListener('click', (e) => {
    const fo = e.target.closest('[data-follow]'), fi = e.target.closest('[data-filter]'), li = e.target.closest('.journal li[data-k]');
    if (fo) { FOLLOW = fo.dataset.follow; lastSig = ''; }
    if (fi) { FILTER = fi.dataset.filter; lastSig = ''; }
    if (li) { setPlaying(false); jump(SIM.events[+li.dataset.k - 1].t); }
  });
  /* agrandissement : plein écran natif, sinon recouvrement de la page */
  const fullBtn = $('#fullBtn');
  function setMax(v) { root.classList.toggle('is-max', v); fullBtn.textContent = v ? 'Réduire' : 'Agrandir'; fullBtn.setAttribute('aria-pressed', String(v)); }
  const onFs = () => setMax(document.fullscreenElement === root);
  fullBtn.onclick = () => {
    if (document.fullscreenElement === root) { document.exitFullscreen(); return; }
    if (root.classList.contains('is-max')) { setMax(false); return; }
    if (root.requestFullscreen) root.requestFullscreen().catch(() => setMax(true)); else setMax(true);
  };
  document.addEventListener('fullscreenchange', onFs);
  /* clavier : seulement quand le focus est dans le composant */
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('is-max') && !document.fullscreenElement) { setMax(false); return; }
    if (e.target.closest('input,select,textarea')) return;
    if (e.key === 'Enter' && e.target.closest('.journal li[data-k]')) { e.target.click(); return; }
    if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); setPlaying(!playing); }
    if (e.key === 'ArrowRight') stepTo(1);
    if (e.key === 'ArrowLeft') stepTo(-1);
  });
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) lastFrame = performance.now(); }) : null;
  if (io) io.observe(root);
  raf = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(raf); document.removeEventListener('fullscreenchange', onFs); if (io) io.disconnect(); root.classList.remove('is-max'); root.innerHTML = ''; };
}
