// "Est. 1760?" — Creed, on an archive light table. 1080×1920, Canvas 2D, deterministic render(t).
import { clamp, lerp, seg, ss, eio, eo, ei, mulberry, track } from '/core/lib.js';

const W = 1080, H = 1920;
const cv = document.getElementById('c');
const c = cv.getContext('2d');
let TL, HIT;

// ---------- palette ----------
const COL = {
  desk: '#0d0e10', table: [246, 248, 251], ink: '#15171a', sig: '#ff6a1a', plate: 'rgba(14,15,17,0.80)',
  paperWarm: 'rgba(255,196,140,0.55)', mute: '#5b6068',
};
const F = { mono: '"PM", monospace', sans: '"IN", sans-serif', serif: '"PF", serif' };

// ---------- objects on the table (world units ≈ px at zoom 1) ----------
const OBJ = {
  george:   { src: 'img/george.jpg',   x: 560,  y: 700,  w: 640, rot: -1.2, kind: 'slide',    focus: [0.545, 0.10] },
  victoria: { src: 'img/victoria.jpg', x: 400,  y: 1900, w: 520, rot: -2.5, kind: 'slide',    focus: [0.63, 0.19] },
  eugenie:  { src: 'img/eugenie.jpg',  x: 1060, y: 2000, w: 470, rot: 3.5,  kind: 'slide',    focus: [0.51, 0.32] },
  henry:    { src: 'img/henry.jpg',    x: 560,  y: 3050, w: 330, rot: -2,   kind: 'negative', focus: [0.49, 0.44] },
  invoice:  { src: 'img/invoice.jpg',  x: 640,  y: 3950, w: 960, rot: 1.0,  kind: 'paper',    focus: [0.50, 0.22] },
};
// lines on the invoice (texture-normalised boxes), set once the scan is seen
const INV = { date: [0.60, 0.11, 0.94, 0.19], addr: [0.53, 0.06, 0.74, 0.115], item: [0.015, 0.72, 0.62, 0.785], royal: [0.10, 0.40] };
const SLOT_Y = 4950, SLOTS = [{ x: 405, name: 'PERFUME BOTTLE' }, { x: 750, name: 'RECEIPT' }, { x: 1095, name: 'LABEL' }];
const RULER = { x: 230, y0: 5650, py: 30, from: 1968, to: 2026 };   // year → world y
const ry = yr => RULER.y0 + (yr - 1970) * RULER.py;
const TABLE = { x0: -260, y0: -260, x1: 1760, y1: ry(2026) + 1100 };

// ---------- assets ----------
const IMG = {};
function loadImg(k, src) {
  return new Promise(res => { const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = src; });
}
function objH(o) { const im = IMG[o.k]; return im ? o.w * im.naturalHeight / im.naturalWidth : o.w * 1.3; }
function fp(k, u, v) {  // texture point (0..1) → world
  const o = OBJ[k], h = objH(o), a = o.rot * Math.PI / 180;
  const lx = (u - 0.5) * o.w, ly = (v - 0.5) * h;
  return [o.x + lx * Math.cos(a) - ly * Math.sin(a), o.y + lx * Math.sin(a) + ly * Math.cos(a)];
}
const focus = k => fp(k, ...OBJ[k].focus);

// diffuser noise, anchored to the table
let NOISE;
function makeNoise() {
  const n = document.createElement('canvas'); n.width = n.height = 256;
  const g = n.getContext('2d'), d = g.createImageData(256, 256), r = mulberry(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = 120 + r() * 30; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); NOISE = c.createPattern(n, 'repeat');
}

// ---------- camera ----------
let CAM, LOUPES;
function buildCamera() {
  const G = focus('george'), V = focus('victoria'), E = focus('eugenie'), Hn = focus('henry'), I = fp('invoice', 0.5, 0.25);
  const h = HIT;
  const K = [
    [0.0, [G[0], G[1] + 120, 1.22, -1.0]],
    [h.liftG - 0.1, [G[0], G[1] + 110, 1.30, -0.6]],
    [h.liftG + 1.6, [620, (G[1] + V[1]) / 2 + 80, 0.62, 0]],
    [h.dropV - 0.35, [V[0] + 120, V[1] + 140, 0.95, 0.6]],
    [h.dropE - 0.45, [V[0] + 170, V[1] + 150, 0.97, 0.6]],
    [h.dropE - 0.05, [E[0] - 80, E[1] + 150, 0.97, -0.4]],
    [h.pullTop, [E[0] - 120, E[1] + 140, 0.95, -0.4]],
    [h.pullTop + 1.2, [720, 1450, 0.43, 0]],
    [h.hush - 0.5, [720, 1500, 0.43, 0]],
    [h.dropH - 0.3, [Hn[0] + 40, Hn[1] + 150, 1.08, 0.8]],
    [h.liftH, [Hn[0] + 40, Hn[1] + 120, 1.16, 0.8]],
    [h.dropI - 0.25, [I[0], I[1] + 160, 0.98, -0.5]],
    [h.address - 0.5, [I[0], I[1] + 190, 1.0, -0.5]],
    [h.liftI, [I[0] + 10, I[1] + 230, 1.04, -0.3]],
    [h.slots + 0.2, [750, SLOT_Y + 160, 0.86, 0]],
    [h.noLabel + 0.8, [750, SLOT_Y + 150, 0.90, 0]],
    [h.ruler + 0.6, [560, ry(1976) + 60, 0.66, 0]],
    [h.y1979 + 0.4, [560, ry(1981) + 60, 0.64, 0]],
    [h.y2010 - 0.2, [560, ry(2005), 0.62, 0]],
    [h.anniv + 1.5, [560, ry(2008), 0.62, 0]],
    [h.y2023 - 0.1, [560, ry(2013), 0.62, 0]],
    [h.bn + 0.6, [560, ry(2014), 0.62, 0]],
    [h.pullAll + 1.8, [(TABLE.x0 + TABLE.x1) / 2, (TABLE.y0 + TABLE.y1) / 2 + 380, 0.215, 0]],
    [TL.dur, [(TABLE.x0 + TABLE.x1) / 2, (TABLE.y0 + TABLE.y1) / 2 + 380, 0.205, 0]],
  ];
  CAM = track(K);
  LOUPES = [
    { k: 'george', p: G, t0: -1, t1: h.liftG },
    { k: 'victoria', p: V, t0: h.dropV, t1: h.dropE - 0.42 },
    { k: 'eugenie', p: E, t0: h.dropE, t1: h.liftE },
    { k: 'henry', p: Hn, t0: h.dropH, t1: h.liftH, develop: h.develop, m: 1.5 },
    { k: 'invoice', p: fp('invoice', (INV.date[0] + INV.date[2]) / 2, (INV.date[1] + INV.date[3]) / 2), t0: h.dropI, t1: h.address - 0.35 },
    { k: 'invoice', p: fp('invoice', (INV.addr[0] + INV.addr[2]) / 2, (INV.addr[1] + INV.addr[3]) / 2), t0: h.address - 0.1, t1: h.clothes - 0.45, band: 'addr', lit: h.address },
    { k: 'invoice', p: fp('invoice', 0.33, 0.75), t0: h.clothes - 0.05, t1: h.liftI, band: 'item', lit: h.clothes, m: 1.9 },
  ];
}
function cam(t) { const [cx, cy, z, r] = CAM(t); return { cx, cy, z, r: r * Math.PI / 180 }; }
function w2s(C, x, y) {
  const dx = x - C.cx, dy = y - C.cy, cr = Math.cos(C.r), sr = Math.sin(C.r);
  return [W / 2 + (dx * cr - dy * sr) * C.z, H / 2 + (dx * sr + dy * cr) * C.z];
}
function applyCam(C) { c.translate(W / 2, H / 2); c.rotate(C.r); c.scale(C.z, C.z); c.translate(-C.cx, -C.cy); }

// ---------- light ----------
function lightOn(t) {
  if (t >= HIT.lightsOff) return 1 - eo(seg(t, HIT.lightsOff, HIT.lightsOff + 0.5)) * 0.96;
  return 1;
}

// ---------- the world (table + objects) ----------
function drawWorld(t, C, opt = {}) {
  const L = lightOn(t);
  c.save(); applyCam(C);
  // table
  const [r, g, b] = COL.table, k = 0.06 + 0.94 * L;
  c.fillStyle = `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;
  c.fillRect(TABLE.x0, TABLE.y0, TABLE.x1 - TABLE.x0, TABLE.y1 - TABLE.y0);
  c.globalAlpha = 0.07 * L; c.fillStyle = NOISE; c.fillRect(TABLE.x0, TABLE.y0, TABLE.x1 - TABLE.x0, TABLE.y1 - TABLE.y0); c.globalAlpha = 1;
  // falloff toward the frame
  const gr = c.createLinearGradient(TABLE.x0, 0, TABLE.x1, 0);
  gr.addColorStop(0, 'rgba(120,130,140,0.18)'); gr.addColorStop(0.08, 'rgba(120,130,140,0)'); gr.addColorStop(0.92, 'rgba(120,130,140,0)'); gr.addColorStop(1, 'rgba(120,130,140,0.18)');
  c.fillStyle = gr; c.fillRect(TABLE.x0, TABLE.y0, TABLE.x1 - TABLE.x0, TABLE.y1 - TABLE.y0);
  // aluminium frame
  c.lineWidth = 46; c.strokeStyle = `rgb(${150 * (0.35 + 0.65 * L) | 0},${155 * (0.35 + 0.65 * L) | 0},${162 * (0.35 + 0.65 * L) | 0})`;
  c.strokeRect(TABLE.x0 - 23, TABLE.y0 - 23, TABLE.x1 - TABLE.x0 + 46, TABLE.y1 - TABLE.y0 + 46);
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.35)'; c.strokeRect(TABLE.x0 - 44, TABLE.y0 - 44, TABLE.x1 - TABLE.x0 + 88, TABLE.y1 - TABLE.y0 + 88);

  for (const k in OBJ) drawObj(t, k, L, opt);
  drawSlots(t, L);
  drawRuler(t, L, C);
  c.restore();
}

function drawObj(t, k, L, opt) {
  const o = OBJ[k], im = IMG[k], h = objH(o);
  c.save(); c.translate(o.x, o.y); c.rotate(o.rot * Math.PI / 180);
  if (o.kind === 'slide') {
    const m = o.w * 0.07;
    c.shadowColor = 'rgba(0,0,0,0.18)'; c.shadowBlur = 18; c.shadowOffsetY = 4;
    c.fillStyle = `rgba(${236 * (0.1 + 0.9 * L) | 0},${232 * (0.1 + 0.9 * L) | 0},${222 * (0.1 + 0.9 * L) | 0},1)`;
    roundRect(-o.w / 2 - m, -h / 2 - m, o.w + 2 * m, h + 2 * m * 1.9, m * 0.35); c.fill();
    c.shadowColor = 'transparent';
    if (im) { c.filter = `brightness(${(0.25 + 0.83 * L).toFixed(3)}) contrast(1.04)`; c.drawImage(im, -o.w / 2, -h / 2, o.w, h); c.filter = 'none'; }
    // mount caption
    c.fillStyle = `rgba(60,62,66,${0.75 * L})`; c.font = `500 ${o.w * 0.035}px ${F.mono}`; c.textAlign = 'left';
    c.fillText(o.cat || '', -o.w / 2, h / 2 + m * 1.35);
  } else if (o.kind === 'negative') {
    // glass plate: clear margin, dark emulsion; positive develops inside the loupe only
    c.fillStyle = `rgba(220,226,232,${0.55 * L})`; c.fillRect(-o.w / 2 - 26, -h / 2 - 26, o.w + 52, h + 52);
    c.strokeStyle = 'rgba(80,90,100,0.35)'; c.lineWidth = 2; c.strokeRect(-o.w / 2 - 26, -h / 2 - 26, o.w + 52, h + 52);
    if (im) {
      const pos = opt.develop || 0;
      c.filter = `grayscale(1) invert(1) sepia(0.22) brightness(${(0.25 + 0.75 * L).toFixed(3)}) contrast(0.92)`;
      c.drawImage(im, -o.w / 2, -h / 2, o.w, h); c.filter = 'none';
      if (pos > 0 && opt.lp) {
        const [px, py] = opt.lp, a = -o.rot * Math.PI / 180;
        const dx = px - o.x, dy = py - o.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
        const R = pos * 520;
        c.save(); c.beginPath(); c.arc(lx, ly, R, 0, Math.PI * 2); c.clip();
        c.filter = `grayscale(1) sepia(0.18) brightness(${(0.25 + 0.8 * L).toFixed(3)}) contrast(1.05)`;
        c.drawImage(im, -o.w / 2, -h / 2, o.w, h); c.filter = 'none'; c.restore();
        if (pos < 1) { c.strokeStyle = 'rgba(255,170,90,0.85)'; c.lineWidth = 7; c.beginPath(); c.arc(lx, ly, R, 0, Math.PI * 2); c.stroke(); }
      }
    }
  } else { // paper, backlit: warm glow at its edges
    c.shadowColor = `rgba(255,190,130,${0.55 * L})`; c.shadowBlur = 40;
    c.fillStyle = '#f2ead8'; c.fillRect(-o.w / 2, -h / 2, o.w, h); c.shadowColor = 'transparent';
    if (im) { c.filter = `brightness(${(0.25 + 0.8 * L).toFixed(3)}) sepia(0.08)`; c.drawImage(im, -o.w / 2, -h / 2, o.w, h); c.filter = 'none'; }
    // the address line lights, the rest dims
    const lit = opt.inv || 0;
    if (lit > 0) {
      const [u0, v0, u1, v1] = INV[opt.band];
      c.fillStyle = `rgba(20,22,26,${0.38 * lit})`;
      c.beginPath(); c.rect(-o.w / 2, -h / 2, o.w, h);
      c.rect(-o.w / 2 + u1 * o.w, -h / 2 + v0 * h, (u0 - u1) * o.w, (v1 - v0) * h); c.fill('evenodd');
      c.fillStyle = `rgba(255,236,200,${0.25 * lit})`; c.fillRect(-o.w / 2 + u0 * o.w, -h / 2 + v0 * h, (u1 - u0) * o.w, (v1 - v0) * h);
    }
    if (opt.underline > 0) {
      const [u0, , u1, v1] = INV[opt.band];
      c.strokeStyle = COL.sig; c.lineWidth = 5; c.beginPath();
      c.moveTo(-o.w / 2 + u0 * o.w, -h / 2 + v1 * h); c.lineTo(-o.w / 2 + lerp(u0, u1, opt.underline) * o.w, -h / 2 + v1 * h); c.stroke();
    }
  }
  c.restore();
}

function drawSlots(t, L) {
  const p = seg(t, HIT.slots, HIT.slots + 1.0);
  if (p <= 0) return;
  SLOTS.forEach((s, i) => {
    const q = eo(seg(p, i * 0.2, i * 0.2 + 0.6));
    if (q <= 0) return;
    const w = 290, h = 380, x = s.x - w / 2, y = SLOT_Y - h / 2;
    c.save(); c.setLineDash([16, 12]); c.lineWidth = 4; c.strokeStyle = `rgba(40,44,50,${0.55 * q * L})`;
    // draw the outline progressively
    c.lineDashOffset = 0; c.globalAlpha = q;
    roundRect(x, y, w, h, 14); c.stroke(); c.setLineDash([]);
    c.fillStyle = `rgba(30,32,36,${0.8 * L})`; c.font = `600 30px ${F.mono}`; c.textAlign = 'center';
    c.fillText(s.name, s.x, y + h + 52);
    c.fillStyle = `rgba(80,84,92,${0.9 * L})`; c.font = `500 26px ${F.mono}`;
    c.fillText('BEFORE c.1970', s.x, y + h + 90);
    c.fillStyle = `rgba(120,126,134,${0.5 * L})`; c.font = `500 26px ${F.mono}`; c.fillText('— EMPTY —', s.x, SLOT_Y + 10);
    c.restore();
    const st = [HIT.noBottle, HIT.noReceipt, HIT.noLabel][i], sp = seg(t, st, st + 0.25);
    if (sp > 0) {   // NOT FOUND stamp
      c.save(); c.translate(s.x, SLOT_Y - 20); c.rotate(-0.12); const sc = 1.25 - 0.25 * eo(sp); c.scale(sc, sc);
      c.globalAlpha = eo(sp) * (0.35 + 0.65 * L);
      c.strokeStyle = COL.sig; c.lineWidth = 6; roundRect(-140, -46, 280, 92, 8); c.stroke();
      c.fillStyle = COL.sig; c.font = `700 46px ${F.mono}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NOT FOUND', 0, 3);
      c.restore();
    }
  });
}

const RULER_YEARS = [1970, 1979, 2010, 2023];
function rulerEnd(t) {   // year the ruler has drawn to
  const h = HIT;
  if (t < h.ruler) return null;
  const keys = [[h.ruler, 1968], [h.y1979, 1979], [h.y2010 - 0.9, 1979.6], [h.y2010, 2010], [h.y2023 - 0.8, 2010.6], [h.y2023, 2023], [h.y2023 + 2, 2026]];
  for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], eio(seg(t, keys[i][0], keys[i + 1][0])));
  return 2026;
}
function drawRuler(t, L, C) {
  const e = rulerEnd(t); if (e === null) return;
  const x = RULER.x;
  c.save(); c.strokeStyle = `rgba(21,23,26,${0.85 * L + 0.1})`; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, ry(1968)); c.lineTo(x, ry(e)); c.stroke();
  for (let yr = 1968; yr <= Math.floor(e); yr++) {
    const big = yr % 10 === 0, five = yr % 5 === 0;
    c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(x - (big ? 40 : five ? 26 : 14), ry(yr)); c.lineTo(x, ry(yr)); c.stroke();
    if (big) { c.fillStyle = `rgba(21,23,26,${0.8 * L + 0.1})`; c.font = `500 34px ${F.mono}`; c.textAlign = 'right'; c.fillText(String(yr), x - 52, ry(yr) + 12); }
  }
  c.restore();
}

// ---------- marks and record plates (world-anchored, drawn in screen space) ----------
function tag(C, wx, wy, side, t0, lines, opt = {}) {
  const p = eo(seg(TT, t0, t0 + 0.45));
  if (p <= 0 || (opt.alpha ?? 1) <= 0) return;
  const [sx, sy] = w2s(C, wx, wy);
  const zone = opt.free ? 1 : Math.min(seg(sy, 560, 660), 1 - seg(sy, 1180, 1260));
  if (zone <= 0) return;
  const len = (opt.len || 120) * p, dir = side === 'up' ? -1 : 1;
  c.save(); c.globalAlpha = (opt.alpha ?? 1) * zone;
  c.strokeStyle = COL.sig; c.fillStyle = COL.sig; c.lineWidth = 3;
  c.beginPath(); c.arc(sx, sy, 7, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(sx, sy, 17 + 4 * (1 - p), 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(sx, sy + dir * 20); c.lineTo(sx, sy + dir * (20 + len)); c.stroke();
  if (p > 0.6) {
    const q = seg(p, 0.6, 1), ty = sy + dir * (20 + len) + (dir < 0 ? -12 : 40);
    c.globalAlpha *= q;
    plateText(lines, sx, ty, side, opt);
  }
  c.restore();
}
function plateText(lines, x, y, side, opt = {}) {
  // lines: [[text, font, color]] ; dark plate behind
  c.font = lines[0][1]; let w = 0;
  const hs = lines.map(l => { c.font = l[1]; w = Math.max(w, c.measureText(l[0]).width); return parseInt(l[1].match(/(\d+)px/)[1]); });
  const pad = 18, tot = hs.reduce((a, b) => a + b * 1.25, 0) + pad * 1.4;
  let x0 = x - (opt.align === 'left' ? 0 : w / 2) - pad; x0 = clamp(x0, 40, W - 150 - w - 2 * pad);
  const y0 = side === 'up' ? y - tot + 12 : y - hs[0] - pad * 0.4;
  c.fillStyle = COL.plate; roundRect(x0, y0, w + 2 * pad, tot, 8); c.fill();
  c.fillStyle = COL.sig; c.fillRect(x0, y0, 4, tot);
  let yy = y0 + pad * 0.7;
  lines.forEach((l, i) => { yy += hs[i] * 1.12; c.font = l[1]; c.fillStyle = l[2] || '#fff'; c.textAlign = 'left'; c.fillText(l[0], x0 + pad, yy); yy += hs[i] * 0.13; });
  TXT.push({ id: opt.id || lines[0][0], text: lines.map(l => l[0]).join(' / '), x0, y0, x1: x0 + w + 2 * pad, y1: y0 + tot });
}

// ---------- the loupe ----------
function loupeState(t) {
  for (const L of LOUPES) {
    if (t < L.t0 - 0.05 || t > L.t1 + 0.4) continue;
    const land = L.t0 < 0 ? 1 : eo(seg(t, L.t0 - 0.05, L.t0 + 0.35));
    const lift = eo(seg(t, L.t1, L.t1 + 0.4));
    const a = Math.min(land, 1 - lift);
    if (a <= 0) continue;
    const sc = 1 + 0.35 * (1 - land) + 0.35 * lift;
    const dev = L.develop ? ss(seg(t, L.develop, L.develop + 1.2)) : 0;
    return { ...L, a, sc, dev };
  }
  return null;
}
function drawLoupe(t, C, Lp) {
  const R = 250 * C.z * Lp.sc, [sx, sy] = w2s(C, Lp.p[0], Lp.p[1]), m = Lp.m || 2.3;
  c.save(); c.globalAlpha = Lp.a;
  // shadow on the table
  c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(sx + 16 * Lp.sc, sy + 26 * Lp.sc, R * 1.12, R * 1.12, 0, 0, Math.PI * 2); c.fill();
  // acrylic skirt: the table seen through clear plastic
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(sx, sy, R * 1.17, 0, Math.PI * 2); c.fill();
  c.restore();
  // inside the lens
  c.save(); c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.clip();
  c.globalAlpha = Lp.a;
  c.translate(sx, sy); c.scale(m, m); c.translate(-sx, -sy);
  const opt = {};
  if (Lp.dev) { opt.develop = Lp.dev; opt.lp = Lp.p; }
  if (Lp.band) { opt.band = Lp.band; opt.inv = seg(TT, Lp.lit, Lp.lit + 0.4); opt.underline = eo(seg(TT, Lp.lit + 0.2, Lp.lit + 0.8)); }
  drawWorld(t, C, opt);
  c.restore();
  c.save(); c.globalAlpha = Lp.a;
  // inner vignette, rim, bevel
  const vg = c.createRadialGradient(sx, sy, R * 0.75, sx, sy, R);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = vg; c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.fill();
  c.lineWidth = 22 * C.z * Lp.sc; c.strokeStyle = '#141518'; c.beginPath(); c.arc(sx, sy, R + c.lineWidth / 2, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(sx, sy, R + 18 * C.z * Lp.sc, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  c.strokeStyle = 'rgba(255,140,80,0.35)'; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, R - 2, 0, Math.PI * 2); c.stroke();
  // readout
  c.fillStyle = 'rgba(21,23,26,0.85)'; c.font = `500 22px ${F.mono}`; c.textAlign = 'left';
  c.restore();
}

// ---------- fixed screen elements ----------
function header(t) {
  const a = 1 - seg(t, HIT.lightsOff - 0.2, HIT.lightsOff + 0.4) * 0.0;
  c.save(); c.globalAlpha = a;
  const x = 64, y = 150;
  c.fillStyle = COL.plate; roundRect(x - 20, y - 46, 560, 112, 10); c.fill();
  c.fillStyle = COL.sig; c.fillRect(x - 20, y - 46, 5, 112);
  c.fillStyle = '#c9ced6'; c.font = `500 24px ${F.mono}`; c.textAlign = 'left';
  c.fillText('HOW PERFUME HOUSES WERE BORN', x, y - 8);
  c.fillStyle = '#fff'; c.font = `700 40px ${F.serif}`; c.fillText('Creed', x, y + 44);
  c.fillStyle = COL.sig; c.font = `600 26px ${F.mono}`; c.fillText('EP. 01', x + 140, y + 40);
  c.restore();
  TXT.push({ id: 'header', text: 'HOW PERFUME HOUSES WERE BORN / Creed EP. 01', x0: x - 20, y0: y - 46, x1: x + 540, y1: y + 66 });
}

// a reading card: label, big value, source
function reading(t, t0, t1, label, big, sub, src, opt = {}) {
  const pin = eo(seg(t, t0, t0 + 0.4)), pout = seg(t, t1 - 0.3, t1);
  if (pin <= 0 || pout >= 1) return;
  const a = pin * (1 - pout);
  const x = 64, y = opt.y || 300, bigPx = opt.bigPx || 150;
  c.save(); c.globalAlpha = a; c.translate(-30 * (1 - pin), 0);
  c.font = `600 ${bigPx}px ${F.mono}`; let w = c.measureText(big).width;
  c.font = `500 30px ${F.sans}`; w = Math.max(w, c.measureText(sub || '').width);
  c.font = `500 22px ${F.mono}`; w = Math.max(w, c.measureText(src || '').width, c.measureText(label).width);
  const hgt = 46 + bigPx * 0.95 + (sub ? 46 : 0) + (src ? 40 : 0) + 22;
  c.fillStyle = COL.plate; roundRect(x - 24, y, w + 76, hgt, 10); c.fill();
  c.fillStyle = COL.sig; c.fillRect(x - 24, y, 5, hgt);
  let yy = y + 42;
  c.fillStyle = COL.sig; c.font = `600 24px ${F.mono}`; c.textAlign = 'left'; c.fillText(label, x, yy);
  yy += bigPx * 0.92;
  c.fillStyle = '#fff'; c.font = `600 ${bigPx}px ${F.mono}`;
  const shown = opt.count ? opt.count(t) : big;
  c.fillText(shown, x - 4, yy);
  if (sub) { yy += 46; c.fillStyle = '#e8eaee'; c.font = `500 30px ${F.sans}`; c.fillText(sub, x, yy); }
  if (src) { yy += 40; c.fillStyle = '#9aa1ab'; c.font = `500 22px ${F.mono}`; c.fillText(src, x, yy); }
  c.restore();
  if (pin >= 1 && pout <= 0) TXT.push({ id: 'rd_' + label, text: [label, big, sub, src].filter(Boolean).join(' / '), x0: x - 24, y0: y, x1: x + w + 32, y1: y + hgt });
}

function captions(t) {
  const cue = TL.cues.find(q => t >= q.t0 && t < q.t1);
  if (!cue) return;
  const a = Math.min(seg(t, cue.t0, cue.t0 + 0.08), 1 - seg(t, cue.t1 - 0.06, cue.t1));
  c.save(); c.globalAlpha = a;
  c.font = `600 50px ${F.sans}`; const w = c.measureText(cue.text).width;
  const cx = 510, y = 1440, pw = w + 56, x0 = cx - pw / 2;
  c.fillStyle = 'rgba(14,15,17,0.82)'; roundRect(x0, y - 58, pw, 84, 10); c.fill();
  c.fillStyle = COL.sig; c.fillRect(x0, y + 23, pw, 3);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(cue.text, cx, y);
  c.restore();
}

function indexPanel(t) {
  const h = HIT, p = seg(t, h.index, h.index + 0.5);
  if (p <= 0) return;
  const rows = [
    ['1760?', 'the brand’s story'],
    ['1902', 'a tailor’s invoice'],
    ['c.1970', 'earliest perfume evidence'],
    ['1979', 'first perfume trademark'],
    ['2010', 'Aventus'],
    ['2023', 'Kering buys Creed'],
  ];
  const off = seg(t, h.lightsOff, h.lightsOff + 0.6);
  const x = 70, y = 560, rowH = 92, w = 900;
  c.save();
  c.globalAlpha = eo(p) * (1 - off);
  c.fillStyle = 'rgba(14,15,17,0.86)'; roundRect(x - 30, y - 90, w, rows.length * rowH + 130, 12); c.fill();
  c.fillStyle = COL.sig; c.font = `600 26px ${F.mono}`; c.textAlign = 'left'; c.fillText('THE CREED FILE · INDEX', x, y - 36);
  c.restore();
  if (c.globalAlpha > 0 && off < 1) TXT.push({ id: 'idx_h', text: 'THE CREED FILE · INDEX', x0: x - 30, y0: y - 90, x1: x - 30 + w, y1: y - 20 });
  rows.forEach((r, i) => {
    const q = eo(seg(t, h.index + 0.2 + i * 0.16, h.index + 0.55 + i * 0.16));
    if (q <= 0) return;
    const keep = i === 0;
    const a = q * (keep ? 1 : 1 - off);
    if (a <= 0) return;
    const yy = y + 30 + i * rowH;
    c.save(); c.globalAlpha = a; c.translate(40 * (1 - q), 0);
    let fx = x, fy = yy, fs = 46;
    if (keep && off > 0) {   // the last thing glowing: "1760?" moves to the centre and grows
      const k = eo(off); fx = lerp(x, W / 2 - 30, k); fy = lerp(yy, 1000, k); fs = lerp(46, 150, k);
      c.shadowColor = 'rgba(255,120,40,0.8)'; c.shadowBlur = 40 * k;
    }
    c.fillStyle = i === 0 ? COL.sig : '#fff'; c.font = `600 ${fs}px ${F.mono}`;
    c.textAlign = keep && off > 0 ? 'center' : 'left';
    if (keep && off > 0) { const k = eo(off); c.textAlign = 'left'; const wq = c.measureText(r[0]).width; fx = lerp(x, W / 2 - wq / 2 - 20, k); }
    c.fillText(r[0], fx, fy);
    c.shadowColor = 'transparent';
    c.globalAlpha = a * (keep ? 1 - off : 1);
    c.fillStyle = '#c9ced6'; c.font = `500 32px ${F.sans}`; c.fillText(r[1], x + 210, yy - 4);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, yy + 28, w - 80, 2);
    c.restore();
    if (q >= 1 && off <= 0) TXT.push({ id: 'idx' + i, text: r.join(' '), x0: x, y0: yy - 46, x1: x + w - 60, y1: yy + 10 });
  });
  if (off > 0.6) TXT.push({ id: 'end1760', text: '1760?', x0: 300, y0: 880, x1: 780, y1: 1020 });
}

function roundRect(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---------- frame ----------
let TXT = [], TT = 0;
function render(t) {
  TT = t; TXT = [];
  const h = HIT, C = cam(t);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = COL.desk; c.fillRect(0, 0, W, H);
  const L = lightOn(t);
  drawWorld(t, C, {});
  // table tags (world-anchored)
  const G = OBJ.george, V = OBJ.victoria, E = OBJ.eugenie, Hn = OBJ.henry;
  const tagF = [`600 28px ${F.mono}`, `500 26px ${F.sans}`];
  const ta = 1 - seg(t, h.lightsOff - 0.3, h.lightsOff);
  const tz = seg(C.z, 0.5, 0.6);
  if (t < h.index) {
    const gp = fp('george', 0.78, 0.62); tag(C, gp[0], gp[1], 'down', 1.2, [['GEORGE III', tagF[0]], ['King from 1760', tagF[1], '#d8dce2']], { id: 'tagG', len: 90, alpha: tz });
    const vp = fp('victoria', 0.86, 0.46); tag(C, vp[0], vp[1], 'down', h.dropV + 0.3, [['QUEEN VICTORIA', tagF[0]], ['reigned 1837–1901', tagF[1], '#d8dce2']], { id: 'tagV', len: 50, alpha: tz });
    const ep = fp('eugenie', 0.25, 0.72); tag(C, ep[0], ep[1], 'down', h.dropE + 0.3, [['EMPRESS EUGÉNIE', tagF[0]], ['France, 1853–1870', tagF[1], '#d8dce2']], { id: 'tagE', len: 40, alpha: tz });
    const rp = fp('invoice', ...INV.royal); tag(C, rp[0], rp[1], 'down', h.year1902 + 1.0, [['ROYAL WARRANTS', tagF[0]], ['printed on a tailor’s bill', tagF[1], '#d8dce2']], { id: 'tagR', len: 50, alpha: tz });
    const ip = fp('invoice', 0.86, 0.79); tag(C, ip[0], ip[1], 'down', h.clothes + 0.2, [['RED VELVET FACINGS', tagF[0]], ['25 francs', tagF[1], '#d8dce2']], { id: 'tagI', len: 40, alpha: tz });
    const hp = fp('henry', 0.12, 0.97); tag(C, hp[0], hp[1], 'down', h.dropH + 0.9, [['HENRY CREED', tagF[0]], ['tailor', tagF[1], '#d8dce2']], { id: 'tagH', len: 60, alpha: tz });
    // the ruler's records
    const rec = (yr, t0, lines, id) => tag(C, RULER.x, ry(yr), 'down', t0, lines, { id, len: 40, align: 'left', free: true });
    if (t > h.ruler) {
      rec(1979, h.y1979, [['1979', `600 60px ${F.mono}`, COL.sig], ['First perfume trademark', `500 30px ${F.sans}`]], 'r1979');
      const l2010 = [['2010', `600 60px ${F.mono}`, COL.sig], ['Aventus launches', `500 30px ${F.sans}`]];
      rec(2010, h.y2010, l2010, 'r2010');
      tag(C, RULER.x + 4, ry(2010) - 8, 'up', h.anniv - 0.2, [['1760 + 250 = 2010', `600 34px ${F.mono}`, '#ffb27a']], { id: 'math', len: 50, align: 'left', free: true });
      const l2023 = [['2023', `600 60px ${F.mono}`, COL.sig], ['Kering buys Creed', `500 30px ${F.sans}`]];
      if (t >= h.price) l2023.push(['reported price ≈ €3.5 bn', `600 30px ${F.mono}`, '#ffb27a']);
      rec(2023, h.y2023, l2023, 'r2023');
    }
  }
  const Lp = loupeState(t);
  if (Lp) drawLoupe(t, C, Lp);

  // readings (fixed, top)
  reading(t, 0.45, 7.4, 'THE LEGEND', '1760', 'Scented gloves for King George III', 'source: Creed, “Our Heritage”', { y: 260 });
  reading(t, 7.55, 12.2, 'THE LEGEND', 'ROYAL', 'Victoria · an empress', null, { y: 260, bigPx: 120 });
  reading(t, h.pullTop + 0.15, h.dropH + 0.5, 'SOURCE', 'THE BRAND', null, null, { y: 260, bigPx: 110 });
  reading(t, h.dropH + 0.6, h.liftH + 0.45, 'THE ARCHIVE', 'TAILOR', null, null, { y: 260, bigPx: 130 });
  reading(t, h.dropI - 0.55, h.address + 0.1, 'INVOICE', '1902', null, null, { y: 260 });
  reading(t, h.address + 0.12, h.liftI + 0.75, 'ADDRESS', '25 RUE DE LA PAIX', null, null, { y: 260, bigPx: 64 });
  reading(t, h.c1970 - 1.0, h.ruler - 0.2, 'EARLIEST EVIDENCE FOUND', 'c.1970', null, null, { y: 260 });

  indexPanel(t);
  header(t);
  captions(t);
  // fine print on the final hold
  if (t > h.lightsOff + 0.6) {
    c.save(); c.globalAlpha = seg(t, h.lightsOff + 0.6, h.lightsOff + 1.0) * 0.75; c.fillStyle = '#8d939c'; c.font = `500 20px ${F.mono}`; c.textAlign = 'left';
    const l1 = 'Archive images: public domain (Wikimedia Commons). Sources in post.', l2 = 'Piano: “Salamander Grand Piano V3” by Alexander Holm, CC BY 3.0';
    c.fillText(l1, 60, 1640); c.fillText(l2, 60, 1670); c.restore();
    TXT.push({ id: 'fine', text: l1 + ' ' + l2, x0: 60, y0: 1620, x1: 1000, y1: 1680, pass: true });
  }
  // light flicker at the switch-off
  if (t > h.lightsOff - 0.05 && t < h.lightsOff + 0.4) { c.fillStyle = `rgba(0,0,0,${0.15 * Math.abs(Math.sin(t * 60))})`; c.fillRect(0, 0, W, H); }
  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.22)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

// ---------- events for the mix ----------
function events() {
  const h = HIT, ev = [];
  for (const L of LOUPES) { if (L.t0 > 0) ev.push({ t: L.t0, type: 'drop' }); ev.push({ t: L.t1, type: 'lift' }); }
  ev.push({ t: h.develop, type: 'develop' });
  ev.push({ t: h.address, type: 'line' });
  for (const k of ['noBottle', 'noReceipt', 'noLabel']) ev.push({ t: h[k], type: 'stamp' });
  for (const k of ['y1979', 'y2010', 'y2023']) ev.push({ t: h[k], type: 'record' });
  for (let i = 0; i < 6; i++) ev.push({ t: h.index + 0.2 + i * 0.16, type: 'tick' });
  for (const [a, b] of [[h.liftG, h.liftG + 1.6], [h.dropV - 1.6, h.dropV - 0.35], [h.dropE - 0.45, h.dropE], [h.pullTop, h.pullTop + 1.2], [h.hush - 0.5, h.dropH - 0.3], [h.liftH, h.dropI - 0.25], [h.liftI, h.slots + 0.2], [h.noLabel + 0.8, h.ruler + 0.6], [h.y1979 + 0.4, h.y2010 - 0.3], [h.anniv + 1.5, h.y2023 - 0.1], [h.pullAll, h.pullAll + 1.8]])
    ev.push({ t: a, type: 'glide', dur: +(b - a).toFixed(3) });
  ev.push({ t: h.lightsOff, type: 'off' });
  // ruler ticks: each 10-year mark as it is drawn
  for (let tt = h.ruler, last = 1968; tt < h.y2023 + 0.5; tt += 1 / 48) { const e = rulerEnd(tt); if (e !== null && Math.floor(e) > last) { last = Math.floor(e); if (last % 5 === 0 || RULER_YEARS.includes(last)) ev.push({ t: +tt.toFixed(3), type: 'rtick', big: last % 10 === 0 }); } }
  return ev.sort((a, b) => a.t - b.t);
}

async function load() {
  TL = await (await fetch('out/timeline.json')).json(); HIT = TL.hit;
  for (const k in OBJ) OBJ[k].k = k;
  OBJ.george.cat = 'ALLAN RAMSAY · GEORGE III · 1762';
  OBJ.victoria.cat = 'PHOTOGRAPH · ALEXANDER BASSANO · 1882';
  OBJ.eugenie.cat = 'F. X. WINTERHALTER · 1854';
  await Promise.all(Object.entries(OBJ).map(([k, o]) => loadImg(k, o.src)));
  await document.fonts.load(`600 40px "PM"`); await document.fonts.load(`600 40px "IN"`); await document.fonts.load(`700 40px "PF"`);
  await document.fonts.ready;
  makeNoise(); buildCamera();
  window.DUR = TL.dur; window.EV = events();
}
window.render = render;
window.TEXTS = t => { render(t); return TXT; };
load().then(() => { render(0); window.READY = true; });
