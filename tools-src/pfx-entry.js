import { createFrame, clearFrame, createFx, composite } from "/home/claude/ext/pixelfx/src/core/index.js";
import * as confetti from "/home/claude/ext/pixelfx/src/fx/ui/confetti.js";
import * as firework from "/home/claude/ext/pixelfx/src/fx/explosions/firework-burst.js";
import * as burst from "/home/claude/ext/pixelfx/src/fx/pickups/collect-burst.js";
import * as star from "/home/claude/ext/pixelfx/src/fx/pickups/power-star.js";
import * as splash from "/home/claude/ext/pixelfx/src/fx/water/splash.js";
import * as butterfly from "/home/claude/ext/pixelfx/src/fx/critters/butterfly.js";
const MODS = { confetti, firework, burst, star, splash, butterfly };
let K = 3; // screen px per effect pixel (set from screen width)
let cv, ctx, frame, img, live = [], last = 0, raf = 0, W = 0, H = 0;
function size() {
  K = Math.max(2, Math.min(5, Math.ceil(innerWidth / 320)));
  const w = Math.ceil(innerWidth / K), h = Math.ceil(innerHeight / K);
  if (w === W && h === H) return;
  W = w; H = h; cv.width = W; cv.height = H;
  frame = createFrame(W, H); img = new ImageData(W, H);
}
function ensure() {
  if (cv) return;
  cv = document.createElement("canvas");
  cv.id = "pfx";
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60;image-rendering:pixelated";
  document.body.appendChild(cv);
  ctx = cv.getContext("2d");
  addEventListener("resize", size);
  size();
}
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (!window.__pfxPaused) live.forEach(f => { f.fx.update(dt); if (f.life && f.fx.t > f.life) f.fx.stop(); });
  live = live.filter(f => !f.fx.done());
  clearFrame(frame);
  live.forEach(f => f.fx.draw(frame));
  composite(frame, img.data, null);
  // the app's skies are light: drop grey smoke, which reads as dirt there
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 34 && mx > 50 && mx < 235) d[i + 3] = 0;
  }
  ctx.putImageData(img, 0, 0);
  if (live.length) raf = requestAnimationFrame(loop);
  else { raf = 0; ctx.clearRect(0, 0, W, H); }
}
// x,y in screen px
function play(name, x, y, o = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  ensure(); size();
  const fx = createFx(MODS[name], { ...o, x: Math.round(x / K), y: Math.round(y / K), seed: o.seed ?? (Math.random() * 1e6) | 0 });
  live.push({ fx, life: o.life });
  if (live.length > 8) live.shift();
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
}
function clear() { live = []; }
window.PFX = { play, clear };
