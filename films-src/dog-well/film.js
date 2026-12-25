// الراجل والكلب العطشان — one picture-book page, read right to left in time, left to right in space
import { layer, clear, line, fill, dab, ellipse, handCircle, smooth, CAM, BOIL, W, H, sx, sy } from './crayon.js';
import { group, clearGroup, part, tube, erase } from './rig.js';
import { clamp, lerp, hash, mulberry, track, ss, eio, eo } from '/core/lib.js';

export const DUR = 46;
const K = {
  ink: '#3a2c55', yellow: '#f5c63c', orange: '#ec8a3c', ochre: '#e7b867', sand: '#efc98a', brown: '#7a4b31',
  red: '#c9553c', green: '#4f9a5a', peach: '#f2c49f', sky: '#6fb2e0', pink: '#ee8ea4', grey: '#9c938a', white: '#fbfaf4',
};
const WASH = [0.42, 0.62, 0.86];          // transmitted colour of a light blue watercolour
const G = 1360;                           // ground line (world y)
const WELL = 1560, DOGX = 2240;
const pr = (t, a, b) => clamp((t - a) / (b - a));

// ——— captions (Arabic, written right to left) ———
export const SUBS = [
  { t0: 5.0, t1: 9.4, text: 'راجل كان ماشي في الحر… وكان عطشان قوي' },
  { t0: 9.7, t1: 13.4, text: 'لقى بير، فنزل وشرب' },
  { t0: 14.4, t1: 18.6, text: 'ولما طلع، لقى كلب عطشان بيلحس التراب' },
  { t0: 18.8, t1: 23.2, text: 'فقلع جزمته، ونزل البير تاني، وملاها مية' },
  { t0: 23.4, t1: 27.5, text: 'وطلع، وسقى الكلب لحد ما شبع' },
  { t0: 31.2, t1: 35.2, text: 'فربنا شكر له… وغفر له' },
];

// ——— camera [x, y, scale]; full page = 0.6 ———
const camT = track([
  [0, [1600, 900, 0.6]], [4.4, [1600, 900, 0.6]], [5.6, [760, 1060, 1.15]], [8.6, [1180, 1060, 1.15]],
  [9.8, [1520, 1080, 1.1]], [13.0, [1520, 1080, 1.1]], [14.2, [2280, 1160, 1.3]], [18.2, [2280, 1160, 1.3]],
  [19.4, [1700, 1090, 0.95]], [23.0, [1700, 1090, 0.95]], [24.2, [2050, 1130, 1.15]], [27.2, [2050, 1130, 1.15]],
  [28.4, [1600, 900, 0.6]], [35.2, [1600, 900, 0.6]], [36.6, [2400, 1365, 1.25]], [43.6, [2400, 1365, 1.25]], [45.4, [1600, 900, 0.6]],
]);

// ——— man state ———
function manState(t) {
  const s = { x: 520, y: G, s: 1.15, pose: 'stand', walk: 0, down: 0, shoe: false, bare: false, water: 0, draw: pr(t, 3.6, 4.6), sweat: t > 5 && t < 10 };
  if (t < 4.8) return s;
  if (t < 9.6) { const u = pr(t, 4.8, 9.6); s.x = lerp(520, WELL - 250, u); s.pose = 'walk'; s.walk = Math.floor(t * 4) % 2; return s; }
  s.x = WELL - 250;
  // first time down (10.0–12.2), up by 13.0
  if (t < 13.2) { s.down = pr(t, 10.0, 10.9) - pr(t, 12.2, 13.0); s.x = lerp(WELL - 250, WELL, ss(clamp(s.down * 2.5))); s.pose = s.down > 0.05 ? 'arms' : 'stand'; s.happy = t > 12.6; return s; }
  // looks at the dog
  if (t < 19.0) { s.pose = 'stand'; s.look = 1; return s; }
  // shoe off 19.2–20.1 (bending), then down 20.4–21.2, up 22.4–23.2
  if (t < 20.2) { s.pose = t > 19.3 ? 'bend' : 'stand'; s.bare = t > 19.8; s.shoe = t > 19.8; return s; }
  s.bare = true; s.shoe = true;
  if (t < 23.3) { s.down = pr(t, 20.4, 21.2) - pr(t, 22.4, 23.2); s.x = lerp(WELL - 250, WELL, ss(clamp(s.down * 2.5))); s.pose = 'hold'; s.water = t > 21.8 ? 1 : 0; return s; }
  s.water = 1;
  if (t < 24.7) { const u = pr(t, 23.4, 24.7); s.x = lerp(WELL - 250, DOGX - 300, u); s.pose = 'walkhold'; s.walk = Math.floor(t * 4) % 2; return s; }
  s.x = DOGX - 300;
  if (t < 26.8) { s.pose = 'pour'; s.pour = pr(t, 24.9, 25.3) * (1 - pr(t, 26.4, 26.8)); s.water = 1 - pr(t, 25.2, 26.5); return s; }
  s.pose = 'hold'; s.water = 0; s.happy = true; return s;
}
function dogState(t) {
  const d = { x: DOGX, y: G, s: 1.05, draw: pr(t, 13.4, 14.4), mode: 'thirsty', tongue: 1, tail: 0 };
  if (t < 25.3) { d.mode = t > 14.6 ? 'lick' : 'thirsty'; d.lick = Math.floor(t * 3) % 2; return d; }
  if (t < 26.8) { d.mode = 'drink'; d.lick = Math.floor(t * 5) % 2; return d; }
  d.mode = 'happy'; d.tail = Math.floor(t * 6) % 2; return d;
}

// ——— layers ———
const BG = { f: layer(), l: layer() }, HEARTS = group(), MAN = group(), FRONT = group(), DOG = group(), FX = layer(), WL = layer(), SUBK = layer(), SUBT = layer();

// ——— Arabic crayon text: word chunks (keeps letters joined), jitter per word, revealed right to left ———
function arText(L, str, x, y, o = {}) {
  const g = L.g, st = BOIL.step, seed = o.seed ?? 7, ba = BOIL.amp * (o.boil ?? 1);
  const size = o.size ?? 56;
  g.save(); g.font = `${o.weight ?? 700} ${size}px "${o.font ?? 'Baloo Bhaijaan 2'}"`; g.textBaseline = 'alphabetic'; g.direction = 'rtl';
  const words = str.split(' '); const sp = g.measureText(' ').width; const ws_ = words.map(w => g.measureText(w).width);
  const tw = ws_.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const reveal = o.reveal ?? 1; let budget = reveal * tw;
  let cx = (o.align === 'right' ? x : x + tw / 2);   // start at the right edge
  g.fillStyle = o.col || K.ink; g.textAlign = 'right';
  words.forEach((wd, i) => {
    const w = ws_[i]; if (budget <= 0) return;
    const show = Math.min(1, budget / w); budget -= w + sp;
    const jx = (hash(seed + i * 3.3 + st * 1.1) - .5) * 1.6 * ba, jy = (hash(seed + i * 7.1 + st * 2.3) - .5) * 1.6 * ba;
    const rot = (hash(seed + i * 1.9) - .5) * 0.05 + (hash(seed + i + st * .7) - .5) * 0.015 * ba;
    g.save(); g.translate(cx + jx, y + jy); g.rotate(rot);
    if (show < 1) { g.beginPath(); g.rect(-w * show, -size * 1.4, w * show + 4, size * 2.2); g.clip(); }
    g.globalAlpha = o.p ?? 1; g.fillText(wd, 0, 0);
    if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = o.col || K.ink; g.globalAlpha = (o.p ?? 1) * 0.6; g.strokeText(wd, 0, 0); }
    g.restore();
    cx -= w + sp;
  });
  g.restore(); return tw;
}

// ——— the page ———
const HEART_LIST = []; { const R = mulberry(77); for (let n = 0; HEART_LIST.length < 34 && n < 3000; n++) {
  const x = 120 + R() * 2960, y = 120 + R() * 900, r = 26 + R() * 34;
  if (x > 300 && x < 1500 && y < 420) continue;          // title
  if (Math.hypot(x - 460, y - 470) < 230) continue;      // sun
  if (HEART_LIST.some(h => Math.hypot(h.x - x, h.y - y) < 150)) continue;
  HEART_LIST.push({ x, y, r, rot: (R() - .5) * 0.6, seed: 300 + n }); } }
const heartPoly = (x, y, r, rot = 0) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); const c = Math.cos(rot), s = Math.sin(rot); pts.push([x + (hx * c - hy * s) * r / 16, y + (hx * s + hy * c) * r / 16]); } return pts; };

function drawWorld(t) {
  const F = BG.f, L = BG.l;
  // sun
  const sl = pr(t, 0.3, 1.2), sf = pr(t, 2.2, 3.2);
  line(L, handCircle(460, 470, 120, 3, 0.1), { col: K.orange, w: 8, seed: 11, draw: sl });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2; line(L, [[460 + Math.cos(a) * 160, 470 + Math.sin(a) * 160], [460 + Math.cos(a) * 225, 470 + Math.sin(a) * 225]], { col: K.orange, w: 7, seed: 20 + i, draw: pr(t, 0.9 + i * 0.05, 1.3 + i * 0.05) }); }
  fill(F, handCircle(460, 470, 118, 3, 0), { col: K.yellow, p: 0.95, seed: 12, draw: sf });
  // heat lines
  if (t > 4) for (let i = 0; i < 3; i++) { const x0 = 760 + i * 120; line(L, smooth([[x0, 700], [x0 + 20, 660], [x0 - 10, 620], [x0 + 15, 580]], 6, false), { col: K.orange, w: 4, p: 0.6, seed: 40 + i, draw: pr(t, 4 + i * 0.2, 4.6 + i * 0.2) }); }
  // dunes far + ground line
  const gl = pr(t, 1.0, 2.0);
  const dune1 = smooth([[-100, 1150], [500, 1060], [1100, 1140], [1800, 1050], [2500, 1130], [3300, 1060]], 10, false);
  line(L, dune1, { col: K.brown, w: 6, p: 0.7, seed: 50, draw: gl });
  const ground = smooth([[-100, G + 10], [800, G - 10], [1600, G + 8], [2400, G - 6], [3300, G + 6]], 10, false);
  line(L, ground, { col: K.brown, w: 7, seed: 51, draw: pr(t, 1.4, 2.4) });
  fill(F, [...dune1, [3300, 1800], [-100, 1800]], { col: K.ochre, p: 0.55, gap: 13, seed: 52, draw: pr(t, 2.6, 3.8) });
  fill(F, [...ground, [3300, 1800], [-100, 1800]], { col: K.sand, p: 0.85, gap: 11, seed: 53, draw: pr(t, 3.0, 4.2), cross: true, crossP: 0.4 });
  // pebbles / tufts
  [[300, 1480], [1150, 1560], [2650, 1470], [2950, 1620], [900, 1700]].forEach(([x, y], i) => line(L, ellipse(x, y, 22, 9, 16), { col: K.brown, w: 4, p: 0.7, seed: 60 + i, draw: pr(t, 3.4, 4.0) }));
  // title
  if (t > 1.1) arText(L, 'الراجل والكلب العطشان', sx(900), sy(300), { size: 120 * CAM.s, reveal: pr(t, 1.1, 3.3), seed: 5, stroke: 2 });
  // the hadith on the sand
  if (t > 36.4) {
    arText(L, 'قال النبي ﷺ:', sx(2500), sy(1470), { size: 64 * CAM.s, reveal: pr(t, 36.4, 37.2), seed: 71, font: 'Baloo Bhaijaan 2' });
    arText(L, '«فِي كُلِّ كَبِدٍ رَطْبَةٍ أَجْرٌ»', sx(2500), sy(1590), { size: 92 * CAM.s, reveal: pr(t, 37.3, 39.0), seed: 72, font: 'Amiri', col: K.red, stroke: 1.5 });
    arText(L, 'رواه البخاري ومسلم', sx(2500), sy(1690), { size: 52 * CAM.s, reveal: pr(t, 39.2, 39.9), seed: 73 });
  }
}

function drawWellBack(t) {
  const L = BG.l, F = BG.f, d = pr(t, 8.6, 9.6); if (d <= 0) return;
  // posts, crossbar, rope
  line(L, [[WELL - 140, G - 160], [WELL - 140, G - 430]], { col: K.brown, w: 9, seed: 81, draw: d });
  line(L, [[WELL + 140, G - 160], [WELL + 140, G - 430]], { col: K.brown, w: 9, seed: 82, draw: d });
  line(L, [[WELL - 170, G - 425], [WELL + 170, G - 435]], { col: K.brown, w: 10, seed: 83, draw: pr(t, 9.0, 9.6) });
  line(L, [[WELL + 30, G - 430], [WELL + 30, G - 230]], { col: K.brown, w: 4, p: 0.7, seed: 84, draw: pr(t, 9.2, 9.6) });
  // hole (dark water far below)
  fill(F, ellipse(WELL, G - 165, 135, 32, 32), { col: K.ink, p: 0.75, gap: 7, seed: 85, draw: pr(t, 9.2, 9.8) });
}
function drawWellFront(C, t) {
  const d = pr(t, 8.6, 9.6); if (d <= 0) return;
  const fr = ellipse(WELL, G - 168, 160, 36, 24, 0, Math.PI);          // front half of the rim, right → left
  const shape = [...fr, [WELL - 165, G + 4], [WELL + 165, G + 4]];
  part(C, shape, { col: K.grey, p: 0.85, gap: 10, w: 10, seed: 91, draw: pr(t, 9.3, 9.9) }, null);
  line(C.l, ellipse(WELL, G - 168, 160, 36, 24, Math.PI, 2 * Math.PI), { col: K.ink, w: 7, seed: 90, draw: d });
  line(C.l, fr, { col: K.ink, w: 8, seed: 92, draw: d });
  line(C.l, [[WELL - 160, G - 168], [WELL - 165, G + 4]], { col: K.ink, w: 8, seed: 93, draw: d });
  line(C.l, [[WELL + 160, G - 168], [WELL + 165, G + 4]], { col: K.ink, w: 8, seed: 94, draw: d });
  // stones
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = WELL - 150 + c * 80 + (r % 2) * 40, y = G - 110 + r * 52; if (x > WELL + 150) continue; line(C.l, ellipse(x + 30, y, 34, 18, 14), { col: K.ink, w: 4, p: 0.6, seed: 100 + r * 9 + c, draw: pr(t, 9.4, 9.9) }); }
}

// ——— the man (faceless) ———
function man(C, m, t) {
  if (m.draw <= 0) return;
  const k = m.s, X = m.x, Y = m.y + m.down * 360;
  const P = (x, y) => [X + x * k, Y + y * k];
  const dl = m.draw, lw = { col: K.ink, w: 7, seed: 0, draw: dl };
  const L = (pts, sd, w = 7) => line(C.l, pts, { ...lw, seed: sd, w });
  // legs + feet
  let lf = [-14, -4], rf = [16, -4];
  if (m.pose.startsWith('walk')) { lf = m.walk ? [-34, -4] : [6, -6]; rf = m.walk ? [30, -6] : [-12, -4]; }
  const legL = tube([P(-14, -95), P(lf[0], lf[1] - 10)], 22 * k), legR = tube([P(14, -95), P(rf[0], rf[1] - 10)], 22 * k);
  part(C, legL, { col: K.peach, p: 0.7, gap: 8, w: 9, seed: 201, draw: dl }, { ...lw, seed: 202 });
  part(C, legR, { col: K.peach, p: 0.7, gap: 8, w: 9, seed: 203, draw: dl }, { ...lw, seed: 204 });
  const foot = (f, sd, bare) => part(C, ellipse(...P(f[0] + 8, f[1] - 4), 22 * k, 11 * k, 16), { col: bare ? K.peach : K.brown, p: 0.9, gap: 6, w: 8, seed: sd, draw: dl }, { ...lw, seed: sd + 1 });
  foot(lf, 205, false); foot(rf, 207, m.bare);
  // robe
  const bendY = m.pose === 'bend' ? 18 : 0;
  const robe = [P(-44, -215 + bendY), P(44, -215 + bendY), P(66, -82), P(36, -74), P(0, -80), P(-36, -74), P(-66, -82)];
  part(C, robe, { col: K.green, p: 0.9, gap: 9, w: 10, seed: 210, draw: dl, cross: true, crossP: 0.4 }, { ...lw, seed: 211 });
  line(C.l, [P(-50, -112), P(50, -112)], { col: K.ink, w: 4, p: 0.5, seed: 212, draw: dl });   // belt
  // head (no face): skin + head-cloth
  const hx = m.pose === 'bend' ? 22 : (m.look ? 6 : 0), hy = -258 + bendY * 1.6;
  part(C, handCircle(...P(hx, hy), 42 * k, 9, 0.05), { col: K.peach, p: 0.7, gap: 7, w: 9, seed: 220, draw: dl }, { ...lw, seed: 221 });
  const cap = [...ellipse(...P(hx, hy - 8), 47 * k, 40 * k, 20, Math.PI * 1.0, Math.PI * 2.0), P(hx + 50, hy + 4), P(hx + 58, hy + 50), P(hx + 30, hy + 30), P(hx + 40, hy - 10), P(hx - 40, hy - 12)];
  part(C, cap, { col: K.white, p: 1, gap: 6, w: 9, seed: 222, draw: dl }, { ...lw, seed: 223, w: 6 });
  line(C.l, smooth([P(hx - 40, hy - 26), P(hx, hy - 36), P(hx + 40, hy - 26)], 5, false), { col: K.ink, w: 8, p: 0.95, seed: 224, draw: dl });
  // arms
  const sh = [P(-38, -200 + bendY), P(38, -200 + bendY)];
  let hl = P(-58, -110), hr = P(58, -110);
  if (m.pose === 'arms') { hl = P(-70, -300); hr = P(70, -300); }
  if (m.pose.startsWith('walk')) { hl = m.walk ? P(-62, -120) : P(-30, -112); hr = m.walk ? P(34, -112) : P(64, -122); }
  if (m.pose === 'bend') { hl = P(-10, -60); hr = P(26, -40); }
  if (m.pose === 'hold' || m.pose === 'walkhold') { hr = P(80, -150); hl = P(-56, -110); if (m.down > 0.05) { hl = P(-70, -300); } }
  if (m.pose === 'pour') { hr = P(118, -150 + 20 * m.pour); hl = P(70, -160); }
  if (m.pose === 'walkhold') hl = m.walk ? P(-62, -120) : P(-30, -112);
  [[sh[0], hl, 230], [sh[1], hr, 234]].forEach(([a, b, sd]) => {
    const mid = [(a[0] + b[0]) / 2 + (b[0] > a[0] ? 6 : -6) * k, (a[1] + b[1]) / 2 + 8 * k];
    part(C, tube([a, mid, b], 26 * k, 22 * k), { col: K.green, p: 0.9, gap: 8, w: 9, seed: sd, draw: dl }, { ...lw, seed: sd + 1 });
    part(C, handCircle(b[0], b[1], 14 * k, sd, 0.05, 18), { col: K.peach, p: 0.8, gap: 5, w: 7, seed: sd + 2, draw: dl }, { ...lw, seed: sd + 3, w: 5 });
  });
  // the shoe in the right hand
  if (m.shoe && m.pose !== 'bend') {
    const [bx, by] = hr; const tilt = m.pose === 'pour' ? -0.9 * m.pour : 0;
    const shoe = xfm([[-16, -10], [16, -10], [18, 30], [44, 34], [46, 52], [-18, 52]], bx, by, k, tilt);
    part(C, shoe, { col: K.brown, p: 0.95, gap: 6, w: 8, seed: 240 }, { ...lw, seed: 241, w: 6 });
    if (m.water > 0.05) part(C, xfm([[-14, -8], [14, -8], [14, -2], [-14, -2]], bx, by, k, tilt), { col: K.sky, p: 1, gap: 4, w: 6, seed: 242 }, null);
    if (m.pose === 'pour' && m.pour > 0.5 && m.water > 0.02) {   // stream of water
      const [ox, oy] = xfm([[-16, -6]], bx, by, k, tilt)[0];
      for (let j = 0; j < 3; j++) line(FX, smooth([[ox - j * 4, oy], [ox - 18 - j * 3, oy + 60], [ox - 22 - j * 2, G - 30]], 6, false), { col: K.sky, w: 7 - j * 2, p: 0.9, seed: 250 + j + BOIL.step });
    }
  }
  if (m.shoe && m.pose === 'bend') part(C, xfm([[-16, -10], [16, -10], [18, 30], [44, 34], [46, 52], [-18, 52]], hr[0], hr[1] - 20 * k, k, 0.3), { col: K.brown, p: 0.95, gap: 6, w: 8, seed: 240 }, { ...lw, seed: 241, w: 6 });
  // sweat drops
  if (m.sweat && m.down < 0.05) for (let j = 0; j < 2; j++) { const ph = (t * 1.3 + j * 0.5) % 1; const [dx, dy] = P(hx + (j ? 54 : -54), hy - 10 + ph * 50); fill(FX, drop(dx, dy, 10 * k), { col: K.sky, p: 1 - ph * 0.6, gap: 3, w: 5, seed: 260 + j }); }
  // happy marks after drinking
  if (m.happy && m.down < 0.05) for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (j - 1) * 0.6; const [cx, cy] = P(hx, hy); line(FX, [[cx + Math.cos(a) * 70 * k, cy + Math.sin(a) * 70 * k], [cx + Math.cos(a) * 95 * k, cy + Math.sin(a) * 95 * k]], { col: K.orange, w: 6, seed: 270 + j }); }
}
const xfm = (pts, x, y, k, r) => pts.map(([px, py]) => { const c = Math.cos(r), s = Math.sin(r); return [x + (px * c - py * s) * k, y + (px * s + py * c) * k]; });
const drop = (x, y, r) => [...ellipse(x, y, r, r, 14, 0, Math.PI), [x, y - r * 2.2]];

// ——— the dog (faces left, toward the man) ———
function dog(C, d, t) {
  if (d.draw <= 0) return;
  const k = d.s, X = d.x, Y = d.y, dl = d.draw;
  const P = (x, y) => [X + x * k, Y + y * k];
  const lw = { col: K.ink, w: 7, draw: dl };
  const low = d.mode === 'lick' || d.mode === 'drink';
  // tail
  const tw = d.mode === 'happy' ? (d.tail ? -30 : 20) : 10;
  line(C.l, smooth([P(78, -96), P(110, -130 + (d.mode === 'happy' ? -20 : 10)), P(124 + tw, -170 + (d.mode === 'happy' ? -10 : 40))], 6, false), { ...lw, seed: 301, w: 9 });
  // back legs, body, front legs
  [[50, 312], [70, 314]].forEach(([x, sd]) => part(C, tube([P(x, -70), P(x + 4, -2)], 20 * k), { col: K.ochre, p: 0.85, gap: 7, w: 8, seed: sd, draw: dl }, { ...lw, seed: sd + 1 }));
  part(C, ellipse(...P(10, -88), 92 * k, 42 * k, 28), { col: K.ochre, p: 0.9, gap: 9, w: 10, seed: 320, draw: dl, cross: true, crossP: 0.35 }, { ...lw, seed: 321 });
  dab(C.f, ...P(30, -100), 22 * k, { col: K.brown, p: 0.7, seed: 322 });
  [[-52, 330], [-34, 332]].forEach(([x, sd]) => part(C, tube([P(x, -70), P(x - 2, -2)], 20 * k), { col: K.ochre, p: 0.85, gap: 7, w: 8, seed: sd, draw: dl }, { ...lw, seed: sd + 1 }));
  // head
  const hy = low ? -54 + (d.lick ? 6 : 0) : -132, hx = low ? -112 : -96;
  part(C, tube([P(-60, -110), P(hx + 20, hy + 10)], 34 * k), { col: K.ochre, p: 0.85, gap: 8, w: 9, seed: 340, draw: dl }, null);
  part(C, handCircle(...P(hx, hy), 38 * k, 4, 0.05), { col: K.ochre, p: 0.9, gap: 8, w: 9, seed: 341, draw: dl }, { ...lw, seed: 342 });
  part(C, ellipse(...P(hx - 38, hy + 12), 26 * k, 18 * k, 18), { col: K.ochre, p: 0.9, gap: 6, w: 8, seed: 343, draw: dl }, { ...lw, seed: 344, w: 6 });
  dab(C.l, ...P(hx - 62, hy + 6), 8 * k, { col: K.ink, p: 1, seed: 345 });                         // nose
  dab(C.l, ...P(hx - 14, hy - 10), 6 * k, { col: K.ink, p: 1, seed: 346 });                        // eye
  part(C, [P(hx + 6, hy - 30), P(hx + 30, hy - 20), P(hx + 28, hy + 26), P(hx + 10, hy + 18)], { col: K.brown, p: 0.95, gap: 6, w: 8, seed: 347, draw: dl }, { ...lw, seed: 348, w: 6 });   // ear
  // tongue
  if (d.mode !== 'happy') { const tl = d.lick ? 30 : 18; part(C, [P(hx - 44, hy + 26), P(hx - 30, hy + 26), P(hx - 34, hy + 26 + tl), P(hx - 46, hy + 24 + tl)], { col: K.pink, p: 1, gap: 4, w: 6, seed: 349 }, { ...lw, seed: 350, w: 4 }); }
  else line(C.l, smooth([P(hx - 56, hy + 26), P(hx - 40, hy + 34), P(hx - 22, hy + 28)], 5, false), { ...lw, seed: 351, w: 5 });   // smile
  // panting puffs while thirsty
  if (d.mode === 'thirsty' || d.mode === 'lick') { const ph = (t * 2) % 1; line(FX, smooth([P(hx - 80 - ph * 30, hy + 10), P(hx - 96 - ph * 30, hy), P(hx - 84 - ph * 30, hy - 12)], 5, false), { col: K.ink, w: 4, p: 0.6 * (1 - ph), seed: 360 + Math.floor(t * 2) }); }
}

// ——— frame ———
export const EV = [];
const ev = (t, type, o = {}) => EV.push({ t, type, ...o });
ev(0, 'paper'); [[0.3, 1.0], [1.0, 1.4], [1.1, 2.2], [2.2, 2.0], [3.6, 1.0], [8.6, 1.2], [13.4, 1.0]].forEach(([t, d]) => ev(t, 'scratch', { dur: d }));
SUBS.forEach(s => ev(s.t0, 'write', { dur: 0.5 }));
for (let t = 4.9; t < 9.6; t += 0.25) ev(+t.toFixed(2), 'step');
for (let t = 23.5; t < 24.7; t += 0.25) ev(+t.toFixed(2), 'step');
ev(10.9, 'splash'); [11.3, 11.7, 12.1].forEach(t => ev(t, 'gulp')); ev(21.2, 'splash'); ev(21.7, 'fill', { dur: 0.6 });
for (let t = 14.6; t < 25.2; t += 1 / 3) ev(+t.toFixed(2), 'pant');
ev(25.3, 'pour', { dur: 1.2 }); for (let t = 25.3; t < 26.8; t += 0.2) ev(+t.toFixed(2), 'lap');
ev(26.9, 'bark'); ev(27.4, 'silence', { dur: 0.6 }); ev(28.2, 'brush', { dur: 2.4 }); ev(30.4, 'brush', { dur: 1.6 });
ev(36.4, 'write', { dur: 3.5 });

const BANDS = [{ y0: -150, y1: 640, t0: 28.2, t1: 30.4, dir: 1, seed: 1 }, { y0: 560, y1: 1110, t0: 30.4, t1: 32.0, dir: -1, seed: 2 }];
function drawWash(LW, t) {
  const g = LW.g, X0 = -260, X1 = 3460; g.save();
  g.setTransform(CAM.s, 0, 0, CAM.s, W / 2 - CAM.x * CAM.s, H / 2 - CAM.y * CAM.s);
  for (const b of BANDS) {
    if (t < b.t0) continue;
    const u = clamp((t - b.t0) / (b.t1 - b.t0)), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const f = b.dir > 0 ? lerp(X0, X1, e) : lerp(X1, X0, e);
    const frontX = y => f + b.dir * 70 * Math.sin(clamp((y - b.y0) / (b.y1 - b.y0)) * Math.PI) + 12 * Math.sin(y * 0.05);
    g.save(); g.beginPath();
    const xa = b.dir > 0 ? X0 - 50 : X1 + 50; g.moveTo(xa, b.y0 - 200); for (let y = b.y0 - 200; y <= b.y1 + 200; y += 20) g.lineTo(frontX(y), y); g.lineTo(xa, b.y1 + 200); g.closePath(); g.clip();
    const shape = new Path2D(); for (let x = X0; x <= X1; x += 40) { const y = b.y0 + 12 * Math.sin(x * 0.006 + b.seed); x === X0 ? shape.moveTo(x, y) : shape.lineTo(x, y); }
    for (let x = X1; x >= X0; x -= 40) shape.lineTo(x, b.y1 + 14 * Math.sin(x * 0.005 + b.seed * 2)); shape.closePath();
    g.fillStyle = '#000'; g.globalAlpha = 0.75; g.fill(shape);
    g.save(); g.clip(shape); const R = mulberry(b.seed * 97);
    for (let i = 0; i < 22; i++) { const yy = lerp(b.y0, b.y1, R()), wd = 6 + R() * 30, dark = R() < 0.55; g.beginPath(); for (let x = X0; x <= X1; x += 60) { const y = yy + 14 * Math.sin(x * 0.002 + i); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.lineWidth = dark ? wd : wd * 0.5; g.globalCompositeOperation = dark ? 'source-over' : 'destination-out'; g.globalAlpha = dark ? 0.12 + R() * 0.1 : 0.05 + R() * 0.06; g.strokeStyle = '#000'; g.stroke(); }
    g.restore(); g.restore();
  }
  g.restore();
}

export function frame(comp, t) {
  [CAM.x, CAM.y, CAM.s] = camT(t);
  BOIL.amp = t > 35 ? 0.6 : 1;
  [HEARTS, MAN, FRONT, DOG].forEach(clearGroup); [BG.f, BG.l, FX, WL, SUBK, SUBT].forEach(clear);
  drawWorld(t);
  // white-wax hearts, on the page from the start
  for (const h of HEART_LIST) fill(HEARTS.f, heartPoly(h.x, h.y, h.r, h.rot), { col: K.white, p: 1.1, gap: 5, w: 9, seed: h.seed, boil: 0.3, over: 1 });
  drawWellBack(t);
  const m = manState(t), d = dogState(t);
  man(MAN, m, t);
  if (m.down > 0.01) { const cut = [[WELL - 400, G - 170], [WELL + 400, G - 170], [WELL + 400, G + 600], [WELL - 400, G + 600]]; erase(MAN.l, cut); erase(MAN.f, cut); erase(MAN.k, cut); }
  drawWellFront(FRONT, t);
  // splash out of the well
  [[10.9, 0], [21.2, 1]].forEach(([t0, j]) => { const u = (t - t0) / 0.7; if (u < 0 || u > 1) return; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.35, r = 40 + 160 * u; fill(FX, drop(WELL + Math.cos(a) * r * 0.8, G - 190 + Math.sin(a) * r + 200 * u * u, 12), { col: K.sky, p: 1 - u, gap: 3, w: 5, seed: 400 + i + j * 9 }); } });
  // puddle for the dog
  const pud = pr(t, 25.3, 26.4) * (1 - pr(t, 26.4, 27.4) * 0.7);
  if (pud > 0) fill(BG.f, ellipse(DOGX - 145, G + 6, 70 * pud + 10, 16 * pud + 4, 20), { col: K.sky, p: 1, gap: 5, w: 8, seed: 410 });
  dog(DOG, d, t);
  // hearts twinkle after the wash
  if (t > 31) HEART_LIST.forEach((h, i) => { const ph = (t * 0.6 + hash(i) * 3) % 3; if (ph > 0.5) return; const a = Math.sin(ph / 0.5 * Math.PI), r = h.r * 0.6 * (1 + a); line(FX, [[h.x + h.r - r, h.y - h.r], [h.x + h.r + r, h.y - h.r]], { w: 4, col: K.white, p: a, seed: 500 + i, wob: 0.2 }); line(FX, [[h.x + h.r, h.y - h.r - r], [h.x + h.r, h.y - h.r + r]], { w: 4, col: K.white, p: a, seed: 520 + i, wob: 0.2 }); });
  if (t > BANDS[0].t0) drawWash(WL, t);
  subs(t);
  comp.paperCam(CAM.x * 0.6, CAM.y * 0.6, CAM.s / 0.6);
  comp.begin();
  comp.group(HEARTS);
  comp.crayon(BG.f.c); comp.crayon(BG.l.c);
  if (t > BANDS[0].t0) comp.wash(WL.c, { color: WASH });
  const go = [hash(BOIL.step) * 300, hash(BOIL.step + 7) * 300];
  comp.group(MAN, { goff: go }); comp.group(FRONT, { goff: go }); comp.group(DOG, { goff: go });
  comp.crayon(FX.c, { goff: go });
  comp.knock(SUBK.c); comp.crayon(SUBT.c);
  comp.finish({ vig: 0.28 });
}

function subs(t) {
  const S = SUBS.find(s => t >= s.t0 && t < s.t1); if (!S) return;
  const g = SUBK.g; g.save(); g.font = '700 58px "Baloo Bhaijaan 2"'; const tw = g.measureText(S.text).width; g.restore();
  const cx = 960, cy = 1000, hw = tw / 2 + 50, hh = 50;
  g.save(); g.fillStyle = '#000'; g.beginPath();
  for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2; const px = Math.cos(a), py = Math.sin(a); const sq = Math.pow(Math.abs(px), 0.3) * Math.sign(px); const n = 1 + 0.06 * Math.sin(a * 7 + 1.3) + 0.03 * Math.sin(a * 17); const X = cx + sq * hw * n, Y = cy + py * hh * n; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
  g.closePath(); g.fill(); g.restore();
  arText(SUBT, S.text, cx, cy + 20, { size: 58, reveal: pr(t, S.t0, S.t0 + 0.5), seed: 11 + S.t0 * 3, stroke: 1.2 });
}
export function TEXTS(t) {
  const S = SUBS.find(s => t >= s.t0 && t < s.t1); return [];
}
