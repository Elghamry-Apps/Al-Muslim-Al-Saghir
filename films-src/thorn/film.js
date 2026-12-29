// الراجل وغصن الشوك — one picture-book page
import { layer, clear, line, fill, dab, ellipse, handCircle, smooth, CAM, BOIL, W, H, sx, sy } from './crayon.js';
import { group, clearGroup, part, tube, erase } from './rig.js';
import { clamp, lerp, hash, mulberry, track, ss, eio, eo } from '/core/lib.js';

export const DUR = 42;
const K = {
  ink: '#3a2c55', yellow: '#f5c63c', orange: '#ec8a3c', ochre: '#e7b867', sand: '#efc98a', brown: '#7a4b31',
  red: '#c9553c', green: '#4f9a5a', leaf: '#6cbf5e', peach: '#f2c49f', sky: '#6fb2e0', blue: '#4a78c2', pink: '#ee8ea4', grey: '#a79f96', road: '#d8c7a8', white: '#fbfaf4', purple: '#8b6cc8',
};
const WASH = [0.95, 0.62, 0.70];          // a warm rose watercolour
const G = 1330;                           // feet line on the road
const R0 = 1250, R1 = 1430;               // road band
const BX = 1700;                          // where the thorny branch lies
const pr = (t, a, b) => clamp((t - a) / (b - a));

export const SUBS = [
  { t0: 4.8, t1: 9.0, text: 'راجل كان ماشي في الطريق' },
  { t0: 9.6, t1: 13.6, text: 'لقى غصن فيه شوك واقع في نص الطريق' },
  { t0: 13.8, t1: 18.2, text: 'فشاله من الطريق، وحطه على جنب عشان ما يأذيش حد' },
  { t0: 18.6, t1: 22.6, text: 'والناس عدّت في الطريق من غير ما تتعوّر' },
  { t0: 27.4, t1: 31.4, text: 'فربنا شكر له… وغفر له' },
];
const camT = track([
  [0, [1600, 900, 0.6]], [4.4, [1600, 900, 0.6]], [5.6, [820, 1060, 1.1]], [8.8, [1380, 1060, 1.1]],
  [10.0, [1640, 1110, 1.3]], [13.4, [1640, 1110, 1.3]], [14.4, [1820, 1080, 1.05]], [18.2, [1820, 1080, 1.05]],
  [19.2, [1300, 1060, 0.85]], [22.4, [2050, 1060, 0.85]], [23.6, [1600, 900, 0.6]], [31.4, [1600, 900, 0.6]],
  [32.8, [1600, 1560, 1.2]], [40.0, [1600, 1560, 1.2]], [41.6, [1600, 900, 0.6]],
]);
function manState(t) {
  const s = { x: 520, y: G, s: 1.15, pose: 'stand', walk: 0, down: 0, draw: pr(t, 3.6, 4.6), col: K.green };
  if (t < 4.6) return s;
  if (t < 9.4) { s.x = lerp(520, BX - 240, pr(t, 4.6, 9.4)); s.pose = 'walk'; s.walk = Math.floor(t * 4) % 2; return s; }
  s.x = BX - 240;
  if (t < 14.2) { s.look = 1; return s; }
  if (t < 15.0) { s.x = lerp(BX - 240, BX - 120, pr(t, 14.2, 14.7)); s.pose = 'bend'; return s; }
  if (t < 16.8) { s.x = lerp(BX - 120, 2120, pr(t, 15.0, 16.8)); s.pose = 'carry'; s.carry = 1; s.walk = Math.floor(t * 4) % 2; return s; }
  if (t < 17.3) { s.x = 2120; s.pose = 'bend'; return s; }
  s.x = 2120; s.y = G; s.pose = 'stand'; s.happy = t > 17.5 && t < 21; return s;
}
const kidsState = t => { if (t < 18.4 || t > 23.4) return []; const u = pr(t, 18.4, 22.6), w = Math.floor(t * 4) % 2;
  return [{ x: lerp(820, 2500, u), y: G + 40, s: 0.78, pose: 'walk', walk: w, down: 0, kid: 1, col: K.orange, draw: 1 },
          { x: lerp(640, 2320, u), y: G + 40, s: 0.74, pose: 'walk', walk: 1 - w, down: 0, kid: 1, col: K.purple, draw: 1 }]; };
// branch lying on the road until lifted
function branch(C, x, y, k = 1, rot = 0, draw = 1) {
  const P = (px, py) => { const c = Math.cos(rot), s = Math.sin(rot); return [x + (px * c - py * s) * k, y + (px * s + py * c) * k]; };
  const stem = smooth([P(-150, 10), P(-60, -6), P(30, 8), P(150, -10)], 8, false);
  line(C.l, stem, { col: K.brown, w: 11, seed: 610, draw });
  line(C.l, smooth([P(-20, 2), P(30, -40), P(70, -60)], 6, false), { col: K.brown, w: 7, seed: 611, draw });
  for (let i = 0; i < 11; i++) { const u = -140 + i * 28, up = i % 2 ? -1 : 1; line(C.l, [P(u, up * 2), P(u + 10, up * 22)], { col: K.ink, w: 4, seed: 620 + i, draw }); }
  [[70, -60], [-90, -12], [120, -16]].forEach(([lx, ly], i) => part(C, ellipse(...P(lx, ly), 16 * k, 8 * k, 12), { col: K.leaf, p: 0.9, gap: 5, w: 6, seed: 640 + i, draw }, null));
}
const BG = { f: layer(), l: layer() }, HEARTS = group(), MAN = group(), KIDS = group(), BR = group(), FX = layer(), WL = layer(), SUBK = layer(), SUBT = layer();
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

const HEART_LIST = []; { const R = mulberry(77); for (let n = 0; HEART_LIST.length < 34 && n < 3000; n++) {
  const x = 120 + R() * 2960, y = 120 + R() * 900, r = 26 + R() * 34;
  if (x > 600 && x < 2400 && y > 430 && y < 680) continue;   // title
  if (Math.hypot(x - 2700, y - 380) < 200) continue;      // sun
  if (HEART_LIST.some(h => Math.hypot(h.x - x, h.y - y) < 150)) continue;
  HEART_LIST.push({ x, y, r, rot: (R() - .5) * 0.6, seed: 300 + n }); } }
const heartPoly = (x, y, r, rot = 0) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); const c = Math.cos(rot), s = Math.sin(rot); pts.push([x + (hx * c - hy * s) * r / 16, y + (hx * s + hy * c) * r / 16]); } return pts; };

function tree(F, L, x, y, s, seed, d) {
  line(L, [[x, y], [x + 6, y - 170 * s]], { col: K.brown, w: 16 * s, seed, draw: d });
  fill(F, [[x - 6 * s, y], [x + 10 * s, y], [x + 12 * s, y - 170 * s], [x - 2 * s, y - 170 * s]], { col: K.brown, p: 0.8, gap: 6, seed: seed + 1, draw: d });
  const crown = handCircle(x + 4, y - 240 * s, 110 * s, seed, 0.12);
  fill(F, crown, { col: K.leaf, p: 0.9, gap: 10, seed: seed + 2, draw: d, cross: true, crossP: 0.35 });
  line(L, crown, { col: K.green, w: 7, seed: seed + 3, draw: d });
}
function drawWorld(t) {
  const F = BG.f, L = BG.l;
  line(L, handCircle(2700, 380, 100, 3, 0.1), { col: K.orange, w: 7, seed: 11, draw: pr(t, 0.3, 1.1) });
  fill(F, handCircle(2700, 380, 98, 3, 0), { col: K.yellow, p: 0.9, seed: 12, draw: pr(t, 2.2, 3.0) });
  [[400, 300], [1400, 220], [2100, 330]].forEach(([x, y], i) => line(L, smooth([[x - 90, y + 20], [x - 60, y - 20], [x, y - 30], [x + 60, y - 18], [x + 100, y + 20]], 8, false), { col: K.sky, w: 6, p: 0.7, seed: 30 + i, draw: pr(t, 0.8 + i * 0.2, 1.6 + i * 0.2) }));
  const top = smooth([[-100, R0 + 6], [900, R0 - 8], [1800, R0 + 6], [3300, R0 - 4]], 10, false), bot = smooth([[-100, R1], [1000, R1 + 10], [2200, R1 - 6], [3300, R1 + 4]], 10, false);
  line(L, top, { col: K.brown, w: 7, seed: 50, draw: pr(t, 1.0, 2.0) }); line(L, bot, { col: K.brown, w: 7, seed: 51, draw: pr(t, 1.2, 2.2) });
  fill(F, [...top, ...bot.slice().reverse()], { col: K.road, p: 0.85, gap: 10, seed: 52, draw: pr(t, 2.4, 3.4) });
  fill(F, [[-100, 1100], [3300, 1100], ...top.slice().reverse()], { col: K.leaf, p: 0.6, gap: 13, seed: 53, draw: pr(t, 2.6, 3.6) });
  fill(F, [...bot, [3300, 1800], [-100, 1800]], { col: K.leaf, p: 0.55, gap: 13, seed: 54, draw: pr(t, 2.8, 3.8) });
  line(L, smooth([[-100, 1100], [800, 1080], [1700, 1110], [3300, 1090]], 10, false), { col: K.green, w: 6, p: 0.7, seed: 55, draw: pr(t, 1.4, 2.4) });
  [[260, 1120, .9], [1100, 1110, 1.1], [2500, 1110, 1.0], [3020, 1120, .8]].forEach(([x, y, s], i) => tree(F, L, x, y, s, 70 + i * 7, pr(t, 1.6 + i * 0.25, 2.8 + i * 0.25)));
  // a bush at the roadside where the branch is laid
  const bush = handCircle(2280, R0 - 40, 70, 91, 0.2); fill(F, bush, { col: K.green, p: 0.85, gap: 8, seed: 92, draw: pr(t, 3.0, 3.8) }); line(L, bush, { col: K.ink, w: 5, p: 0.6, seed: 93, draw: pr(t, 3.0, 3.8) });
  if (t > 1.1) arText(L, 'الراجل وغصن الشوك', sx(1500), sy(560), { size: 120 * CAM.s, reveal: pr(t, 1.1, 3.0), seed: 5, stroke: 2 });
  if (t > 32.6) {
    arText(L, 'قال النبي ﷺ:', sx(1600), sy(1500), { size: 54 * CAM.s, reveal: pr(t, 32.6, 33.3), seed: 71 });
    arText(L, 'بَيْنَمَا رَجُلٌ يَمْشِي بِطَرِيقٍ، وَجَدَ غُصْنَ شَوْكٍ عَلَى الطَّرِيقِ', sx(1600), sy(1605), { size: 58 * CAM.s, reveal: pr(t, 33.4, 35.2), seed: 72, font: 'Amiri', col: K.red, stroke: 1.2 });
    arText(L, 'فَأَخَّرَهُ، فَشَكَرَ اللَّهُ لَهُ فَغَفَرَ لَهُ', sx(1600), sy(1705), { size: 58 * CAM.s, reveal: pr(t, 35.3, 36.6), seed: 74, font: 'Amiri', col: K.red, stroke: 1.2 });
    arText(L, 'رواه البخاري ومسلم', sx(1600), sy(1775), { size: 42 * CAM.s, reveal: pr(t, 36.8, 37.4), seed: 73 });
  }
}
export const EV = [];
const ev = (t, type, o = {}) => EV.push({ t, type, ...o });
ev(0, 'paper'); [[0.3, 1.0], [1.0, 1.4], [1.1, 2.0], [2.2, 2.0], [3.6, 1.0], [8.8, 0.8]].forEach(([t, d]) => ev(t, 'scratch', { dur: d }));
SUBS.forEach(s => ev(s.t0, 'write', { dur: 0.5 }));
for (let t = 4.7; t < 9.4; t += 0.25) ev(+t.toFixed(2), 'step');
for (let t = 15.0; t < 16.8; t += 0.25) ev(+t.toFixed(2), 'step');
for (let t = 18.5; t < 22.6; t += 0.25) ev(+t.toFixed(2), 'step');
ev(14.6, 'rustle', { dur: 0.6 }); ev(17.0, 'rustle', { dur: 0.6 });
ev(22.6, 'silence', { dur: 0.6 }); ev(23.4, 'brush', { dur: 2.2 }); ev(25.6, 'brush', { dur: 1.6 }); ev(32.6, 'write', { dur: 4.8 });
const BANDS = [{ y0: -150, y1: 640, t0: 23.4, t1: 25.6, dir: 1, seed: 1 }, { y0: 560, y1: 1100, t0: 25.6, t1: 27.2, dir: -1, seed: 2 }];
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
  part(C, legL, { col: m.kid ? K.blue : K.peach, p: 0.7, gap: 8, w: 9, seed: 201, draw: dl }, { ...lw, seed: 202 });
  part(C, legR, { col: m.kid ? K.blue : K.peach, p: 0.7, gap: 8, w: 9, seed: 203, draw: dl }, { ...lw, seed: 204 });
  const foot = (f, sd, bare) => part(C, ellipse(...P(f[0] + 8, f[1] - 4), 22 * k, 11 * k, 16), { col: bare ? K.peach : K.brown, p: 0.9, gap: 6, w: 8, seed: sd, draw: dl }, { ...lw, seed: sd + 1 });
  foot(lf, 205, false); foot(rf, 207, m.bare);
  // robe
  const bendY = m.pose === 'bend' ? 18 : 0;
  const robe = m.kid ? [P(-40, -215 + bendY), P(40, -215 + bendY), P(46, -110), P(-46, -110)] : [P(-44, -215 + bendY), P(44, -215 + bendY), P(66, -82), P(36, -74), P(0, -80), P(-36, -74), P(-66, -82)];
  part(C, robe, { col: m.col || K.green, p: 0.9, gap: 9, w: 10, seed: 210, draw: dl, cross: true, crossP: 0.4 }, { ...lw, seed: 211 });
  line(C.l, [P(-50, -112), P(50, -112)], { col: K.ink, w: 4, p: 0.5, seed: 212, draw: dl });   // belt
  // head (no face): skin + head-cloth
  const hx = m.pose === 'bend' ? 22 : (m.look ? 6 : 0), hy = -258 + bendY * 1.6;
  part(C, handCircle(...P(hx, hy), 42 * k, 9, 0.05), { col: K.peach, p: 0.7, gap: 7, w: 9, seed: 220, draw: dl }, { ...lw, seed: 221 });
  if (m.kid) { part(C, [...ellipse(...P(hx, hy - 6), 44 * k, 34 * k, 20, Math.PI * 1.0, Math.PI * 2.0), P(hx + 44, hy + 2), P(hx - 44, hy + 2)], { col: K.brown, p: 1, gap: 6, w: 9, seed: 225, draw: dl }, { ...lw, seed: 226, w: 6 }); }
  else { const cap = [...ellipse(...P(hx, hy - 8), 47 * k, 40 * k, 20, Math.PI * 1.0, Math.PI * 2.0), P(hx + 50, hy + 4), P(hx + 58, hy + 50), P(hx + 30, hy + 30), P(hx + 40, hy - 10), P(hx - 40, hy - 12)];
  part(C, cap, { col: K.white, p: 1, gap: 6, w: 9, seed: 222, draw: dl }, { ...lw, seed: 223, w: 6 });
  line(C.l, smooth([P(hx - 40, hy - 26), P(hx, hy - 36), P(hx + 40, hy - 26)], 5, false), { col: K.ink, w: 8, p: 0.95, seed: 224, draw: dl }); }
  // arms
  const sh = [P(-38, -200 + bendY), P(38, -200 + bendY)];
  let hl = P(-58, -110), hr = P(58, -110);
  if (m.pose === 'arms') { hl = P(-70, -300); hr = P(70, -300); }
  if (m.pose.startsWith('walk')) { hl = m.walk ? P(-62, -120) : P(-30, -112); hr = m.walk ? P(34, -112) : P(64, -122); }
  if (m.pose === 'bend') { hl = P(-10, -60); hr = P(26, -40); }
  if (m.pose === 'carry') { hl = P(-50, -150); hr = P(50, -150); }
  if (m.pose === 'hold' || m.pose === 'walkhold') { hr = P(80, -150); hl = P(-56, -110); if (m.down > 0.05) { hl = P(-70, -300); } }
  if (m.pose === 'pour') { hr = P(118, -150 + 20 * m.pour); hl = P(70, -160); }
  if (m.pose === 'walkhold') hl = m.walk ? P(-62, -120) : P(-30, -112);
  [[sh[0], hl, 230], [sh[1], hr, 234]].forEach(([a, b, sd]) => {
    const mid = [(a[0] + b[0]) / 2 + (b[0] > a[0] ? 6 : -6) * k, (a[1] + b[1]) / 2 + 8 * k];
    part(C, tube([a, mid, b], 26 * k, 22 * k), { col: m.col || K.green, p: 0.9, gap: 8, w: 9, seed: sd, draw: dl }, { ...lw, seed: sd + 1 });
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
  if (m.carry) branch(C, (hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 10 * k, 0.8, 0.15, 1);
  // sweat drops
  if (m.sweat && m.down < 0.05) for (let j = 0; j < 2; j++) { const ph = (t * 1.3 + j * 0.5) % 1; const [dx, dy] = P(hx + (j ? 54 : -54), hy - 10 + ph * 50); fill(FX, drop(dx, dy, 10 * k), { col: K.sky, p: 1 - ph * 0.6, gap: 3, w: 5, seed: 260 + j }); }
  // happy marks after drinking
  if (m.happy && m.down < 0.05) for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (j - 1) * 0.6; const [cx, cy] = P(hx, hy); line(FX, [[cx + Math.cos(a) * 70 * k, cy + Math.sin(a) * 70 * k], [cx + Math.cos(a) * 95 * k, cy + Math.sin(a) * 95 * k]], { col: K.orange, w: 6, seed: 270 + j }); }
}
const xfm = (pts, x, y, k, r) => pts.map(([px, py]) => { const c = Math.cos(r), s = Math.sin(r); return [x + (px * c - py * s) * k, y + (px * s + py * c) * k]; });
const drop = (x, y, r) => [...ellipse(x, y, r, r, 14, 0, Math.PI), [x, y - r * 2.2]];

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
  BOIL.amp = t > 31 ? 0.6 : 1;
  [HEARTS, MAN, KIDS, BR].forEach(clearGroup); [BG.f, BG.l, FX, WL, SUBK, SUBT].forEach(clear);
  drawWorld(t);
  for (const h of HEART_LIST) fill(HEARTS.f, heartPoly(h.x, h.y, h.r, h.rot), { col: K.white, p: 1.1, gap: 5, w: 9, seed: h.seed, boil: 0.3, over: 1 });
  // the branch: on the road, then carried, then laid by the bush
  if (t < 15.0) branch(BR, BX, G + 30, 1, 0.05, pr(t, 8.8, 9.6));
  else if (t >= 16.8) branch(BR, 2250, R0 - 10, 0.85, -0.12, 1);
  if (t > 9.8 && t < 14.0) { const a = 0.5 + 0.5 * Math.sin(t * 6); line(FX, handCircle(BX, G + 20, 190, 7, 0.08), { col: K.red, w: 6, p: 0.5 * a, seed: 700 }); }
  const m = manState(t); man(MAN, m, t);
  kidsState(t).forEach((k, i) => man(KIDS, k, t));
  if (t > 27) HEART_LIST.forEach((h, i) => { const ph = (t * 0.6 + hash(i) * 3) % 3; if (ph > 0.5) return; const a = Math.sin(ph / 0.5 * Math.PI), r = h.r * 0.6 * (1 + a); line(FX, [[h.x + h.r - r, h.y - h.r], [h.x + h.r + r, h.y - h.r]], { w: 4, col: K.white, p: a, seed: 500 + i, wob: 0.2 }); line(FX, [[h.x + h.r, h.y - h.r - r], [h.x + h.r, h.y - h.r + r]], { w: 4, col: K.white, p: a, seed: 520 + i, wob: 0.2 }); });
  if (t > BANDS[0].t0) drawWash(WL, t);
  subs(t);
  comp.paperCam(CAM.x * 0.6, CAM.y * 0.6, CAM.s / 0.6);
  comp.begin();
  comp.group(HEARTS);
  comp.crayon(BG.f.c); comp.crayon(BG.l.c);
  if (t > BANDS[0].t0) comp.wash(WL.c, { color: WASH });
  const go = [hash(BOIL.step) * 300, hash(BOIL.step + 7) * 300];
  comp.group(BR, { goff: go }); comp.group(KIDS, { goff: go }); comp.group(MAN, { goff: go });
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
export function TEXTS(t) { return []; }
