// 2D bean-head cartoon character drawing API (ported from claude-animated-shorts/templates/bridge/toon.ts)
// Adapted for youtube-automation-backend LOOKS, emotions, voice lip-sync (`open`), glasses, and held props.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN = [0.96, 0.86, 0.84];
const SH_CLOTH = [0.64, 0.66, 0.74];
const SH_FELT = [0.62, 0.62, 0.7];

const rad = (d) => (d * Math.PI) / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const mul = (c, m) => {
  const n = parseInt(String(c).slice(1, 7), 16);
  const ch = (v, k) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c, k) => mul(c, [k, k, k]);
export const mix = (a, b, t) => {
  const A = parseInt(String(a).slice(1, 7), 16);
  const B = parseInt(String(b).slice(1, 7), 16);
  const ch = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};

const rnd = (seed, k) => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const rotPts = (pts, a, cx, cy) =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q, a, c) => rotPts([q], a, c[0], c[1])[0];
const curve = (a, k, b, n = 10) => {
  const c = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export class Pen {
  constructor(g) {
    this.g = g;
    this.ol = 12;
    this.rot = null;
  }
  P(x, y) {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2];
    const dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts, close) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = this.P(p[0], p[1]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }
  poly(pts, fill, ol) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx, cy, rx, ry, fill, ol, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  stroke(pts, w, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx, cy, rx, ry, a0, a1, w, fill = INK) {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx, cy, r, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  clip(pts, fn) {
    const g = this.g;
    g.save();
    this.path(pts, true);
    g.clip();
    fn();
    g.restore();
  }
  shadedFill(pts, base, shadow, light, R, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  gradFill(pts, base, shadow, light, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc));
    const [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  inkRing(pts, w0, thick, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out = [], inn = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r) => {
      r.forEach(([x0, y0], i) => {
        const [x, y] = this.P(x0, y0);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.closePath();
    };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  band(pts, fill, w, rim, cap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 48) => {
  const r = rad(rot), pts = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const taper = (p, a, b, wa, wb, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([
    [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2],
    [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
    [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2],
    [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
  ], col, 0);
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
};

export const blobPts = (cx, cy, B, n = 72) => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

export const headBlob = (seed, a = 118, facing = 0) => ({
  a,
  b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5),
  nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)),
  noise: 0.008,
  seed,
});

export const thickAngle = (light) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

const EMOTION_MAP = {
  neutral: "neutral",
  happy: "smile_closed",
  worried: "nervous",
  confused: "confused",
  dizzy: "confused",
  surprised: "shock",
  smug: "smile",
  angry: "stern",
  crying: "pained",
  scared: "shock",
  relieved: "relief",
};

const FACE = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  confused: { eye: ["spiral", "spiral"], brow: [-4, 3], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
};

const halfLid = (k) => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k, lid) => (lid >= 1 && k !== "happy" && k !== "squeeze" ? "dash" : lid > 0 ? halfLid(k) : k);

const eye = (p, kind, x, ey, u, side, look, skin, creepy = false) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  const ink = creepy ? "#c4141c" : INK;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, ink, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, ink, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, ink, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw, ink); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, ink, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw, ink); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw, ink); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw, ink); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw, ink); break;
    case "spiral": {
      const pts = [];
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * Math.PI * 3.6;
        const r = (i / 26) * 9.5 * u;
        pts.push([x + Math.cos(a) * r, ey + Math.sin(a) * r]);
      }
      p.stroke(pts, 2.5 * u, ink);
      break;
    }
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u, ink);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: p.ell(lx, ey, 3.8 * u, 5.5 * u, ink, 0);
  }
};

const dmouth = (p, mx, y, rx, ry, u, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p, kind, mx, my, u, open = 0, creepy = false) => {
  const mw = 4 * u;
  if (creepy) {
    const h = open > 0.08 ? 4 + open * 7 : 3;
    p.poly([[mx - 18 * u, my - h * u], [mx + 18 * u, my - h * u], [mx + 15 * u, my + (h + 5) * u], [mx - 15 * u, my + (h + 5) * u]], open > 0.08 ? "#1a0508" : WHITE, 2.5 * u);
    if (open > 0.08) {
      p.poly([[mx - 16 * u, my - h * u], [mx + 16 * u, my - h * u], [mx + 15 * u, my - (h - 3) * u], [mx - 15 * u, my - (h - 3) * u]], WHITE, 0);
    }
    return;
  }
  if (open > 0.08) {
    const rx = (8 + open * 4) * u;
    const ry = (3 + open * 8) * u;
    dmouth(p, mx, my - 2 * u, rx, ry, u, open > 0.45);
    return;
  }
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u, my], [mx + 5.5 * u, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u, 11 * u, u, true); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u + i * 1.5 * u, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u, my - 4 * u], [mx + 12 * u, my - 4 * u], [mx + 11 * u, my + 4 * u], [mx - 11 * u, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u, my - 4 * u], [mx + j * 6 * u, my + 4 * u]], 1.5 * u);
      break;
    default: p.stroke([[mx - 5.5 * u, my], [mx + 5.5 * u, my - 0.8 * u]], mw);
  }
};

const faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, glasses, open, creepy) => {
  const u = W / 100, F = FACE[expr] || FACE.neutral, fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin, creepy);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 14 * u, 13 * u, null, 2.8 * u);
    p.stroke([[fx - ex + 14 * u, ey - 1 * u], [fx + ex - 14 * u, ey - 1 * u]], 2.6 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u, open, creepy);
  if (moustache) {
    for (const s of [-1, 1]) {
      taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 15 * u, cy + 15 * u], 4.5 * u, 1.6 * u, moustache);
    }
  }
  if (expr === "nervous" || expr === "confused") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

const hatOn = (p, o, hp, H, cx, hc, light, seed, facing) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
  const R = (pts) => rotPts(pts, a, cx, hc);
  const sag = (yb, wb) => {
    const base = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "hardhat") {
    // Construction helmet: glossy dome, centre ridge and a full-width brim
    const col = o.cap, yb = crown + 0.34 * HH, wb = 0.47 * W;
    const dome = [];
    for (let i = 0; i <= 20; i++) {
      const t = Math.PI + (i / 20) * Math.PI;
      dome.push([cx + wb * 0.93 * Math.cos(t), yb + 0.42 * HH * Math.sin(t)]);
    }
    const body = R(dome);
    p.shadedFill(body, col, mul(col, [0.78, 0.7, 0.5]), light, wb, 0.4);
    p.poly(body, null, ow);
    p.stroke(R([[cx + 4 * u * (facing || 1), yb - 0.4 * HH], [cx + 4 * u * (facing || 1), yb - 2 * u]]), 4 * u, shade(col, 0.75));
    p.stroke(R([[cx - 18 * u, yb - 0.3 * HH], [cx - 10 * u, yb - 0.36 * HH]]), 3 * u, "#fffbe8");
    const [bx, by] = R([[cx + (facing || 1) * 5 * u, yb]])[0];
    p.ell(bx, by, 0.56 * W, 0.055 * HH, shade(col, 0.88), ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "cowboy") {
    const yb = crown + 0.28 * HH, ht = 0.58 * HH, wb = 0.28 * W, wt = 0.24 * W, col = "#6b4a2b";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 2 * u]])[0];
    p.ell(bx, by, 0.54 * W, 0.06 * HH, "#573b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x, y) => y < cut;
    const n = hp.length;
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
      .filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03]);
    if (arc.length < 3) return;
    if (o.hat === "hair") {
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap : o.hair;
    const f = facing || 1;
    const style = o.hat === "hair" ? o.style : null;
    // volume drawn first so the main cap of hair sits on top of it (curly / long styles)
    if (style === "curly") {
      for (let i = 0; i <= 10; i++) {
        const t = Math.PI * (0.95 + (i / 10) * 1.1);
        const r = (13 + 4 * rnd(seed, 30 + i)) * u;
        p.ell(cx + Math.cos(t) * (H.a + 4 * u), hc + Math.sin(t) * (H.b + 4 * u) + 2 * u, r, r, col, ow * 0.85);
      }
    } else if (style === "long" || style === "bob") {
      const down = style === "long" ? 0.95 * HH : 0.42 * HH;
      for (const sd of [-1, 1]) {
        const x0 = cx + sd * (H.a - 2 * u), x1 = cx + sd * (H.a + 9 * u);
        p.poly([[x0, crown + 0.3 * HH], [x1, crown + 0.36 * HH], [x1 + sd * 2 * u, hc + down - 0.5 * H.b], [x0 + sd * 2 * u, hc + down - 0.42 * H.b]], col, ow * 0.85);
      }
    } else if (style === "ponytail") {
      p.ell(cx - f * (H.a + 8 * u), hc - 0.05 * HH, 11 * u, 22 * u, col, ow * 0.85, 0, 360, -f * 25);
    }
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (style === "spiky" || style === "messy") {
      const n = style === "spiky" ? 5 : 7, h = style === "spiky" ? 20 : 9;
      for (let i = 0; i < n; i++) {
        const t = Math.PI * (1.12 + (i / (n - 1)) * 0.76);
        const bx = cx + Math.cos(t) * H.a * 0.98, by = hc + Math.sin(t) * H.b * 0.98;
        const nx = Math.cos(t), ny = Math.sin(t);
        const tip = [bx + nx * h * u + f * 5 * u, by + ny * h * u];
        const w = (style === "spiky" ? 11 : 6) * u;
        p.poly([[bx - ny * w, by + nx * w], tip, [bx + ny * w, by - nx * w]], col, ow * 0.8);
      }
      p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    } else if (style === "slick") {
      p.stroke([[cx - f * 14 * u, crown + 5 * u], [cx - f * 10 * u, crown + 0.36 * HH]], 2.4 * u, shade(col, 0.6));
      p.stroke([[cx + f * 6 * u, crown + 7 * u], [cx + f * 26 * u, crown + 12 * u]], 3 * u, mix(col, "#ffffff", 0.35));
    } else if (style === "sidepart") {
      p.poly([[cx - f * 30 * u, crown + 0.2 * HH], [cx + f * 34 * u, crown + 0.12 * HH], [cx + f * 40 * u, crown + 0.42 * HH], [cx + f * 8 * u, crown + 0.3 * HH]], col, ow * 0.8);
    }
    if (o.hat === "hair" && o.bun) {
      p.ell(cx - (facing || 1) * 32 * u, crown + 6 * u, 16 * u, 16 * u, col, ow * 0.85);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      const s = facing || 1;
      const [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
      p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
    }
  }
};

/** Converts LOOKS[who] from Character.jsx to a toon.js Outfit */
export function outfitFromLook(look = {}) {
  const hair = look.hair || "#2a221b";
  const hat = look.hat === "cowboy" ? "cowboy"
    : look.hat === "hardhat" ? "hardhat"
    : look.cap ? "cap"
    : look.hairStyle === "bald" ? null
    : "hair";
  return {
    jacket: look.shirt || "#E9772A",
    pants: look.pants || "#2B3245",
    boots: look.shoes || INK,
    hat,
    cap: look.cap || (look.hat === "hardhat" ? "#f6c215" : "#3a3d47"),
    vest: !!look.vest,
    hair,
    bun: !!look.bun,
    skin: look.skin || SKIN,
    glasses: !!look.glasses,
    moustache: look.mustache ? (hair === "#ffffff" ? INK : hair) : null,
    style: look.toonHair || look.hairStyle || null,
    tie: look.top === "suit" ? (look.tie || "#d62f3a") : null,
    shawl: look.top === "shawl" ? (look.shawl || null) : null,
    dress: look.bottom === "skirt" ? (look.pants || "#3F3550") : null,
    creepy: !!look.creepy,
    build: "adult",
  };
}

export function drawToonCharacter(p, look, opts = {}) {
  const o = outfitFromLook(look);
  const {
    emotion = "neutral",
    open = 0,
    blink = false,
    walk = 0,
    walkPhase = 0,
    sit = false,
    crouch = false,
    wave = 0,
    hold = null,
    holdK = 0,
    light = DEF_LIGHT,
    facing = 1,
    seed = 1,
  } = opts;

  const expr = EMOTION_MAP[emotion] || "neutral";
  const skin = o.skin || SKIN;
  const lid = blink ? 1 : 0;
  const H = headBlob(seed, 118, facing);
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoK = 1.1, legsK = 1.4;
  const tall = (1 + torsoK + legsK) * HH;
  const sole = 975;
  const phase = (walkPhase / (Math.PI * 2)) % 1;
  const two = Math.PI * 2;
  const bob = walk > 0.05 ? 0.018 * tall * Math.cos(2 * two * phase) * walk : 0;
  const crouchDrop = crouch ? 0.45 * HH : 0;
  const torsoBot = (sit ? sole - 0.2 * HH : sole - legsK * HH + bob) + crouchDrop;
  const chin = torsoBot - torsoK * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;

  p.rot = null;
  if (sit) {
    for (const side of [-1, 1]) {
      const h = [300 + side * 15 * u, hipY], k = [300 + side * 36 * u, hipY + 0.2 * HH], f = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      p.stroke([f, [f[0] + side * 12 * u, f[1] - 5 * u]], footW, footCol);
    }
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u]], footW, footCol);
    }
  } else {
    const L = walk * 34;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], footW, footCol);
    }
  }

  const sway = walk > 0.05 ? 1.4 * Math.sin(two * phase) * walk : 0;
  p.rot = sway ? [rad(sway), 300, hipY] : null;
  const T = { a: ((0.8 / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side, fwd) => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = walk > 0.05 ? Math.sin(two * phase) * walk : 0;
  const arms = [];
  if (sit) {
    for (const side of [-1, 1]) {
      arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
    }
  } else {
    arms.push({ pts: hang(-1, -sw), front: false });
    if (hold && holdK > 0.15) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.08 * T.a + 8 * u, S[1] + 0.35 * HH], [tcx + 0.8 * T.a + 18 * u, S[1] + 0.15 * HH]], front: true });
    } else if (Math.abs(wave) > 0.05) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.18 * HH], [tcx + 1.18 * T.a + 16 * u + 10 * u * wave, S[1] - 0.48 * HH]], front: false });
    } else {
      arms.push({ pts: hang(1, sw), front: false });
    }
  }
  const drawArm = (a) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  if (o.dress && !sit) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    if (o.shawl) p.clip(sp, () => p.poly([[300 - 0.6 * W, chin], [300 + 0.6 * W, chin], [300 + 0.2 * W, chin + 0.5 * HH], [300 - 0.2 * W, chin + 0.5 * HH]], o.shawl, 0));
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    if (o.vest) {
      // Hi-vis vest: two reflective bands across the torso
      p.clip(tp, () => {
        for (const k of [0.38, 0.68]) {
          const y = chin + k * (torsoBot - chin);
          p.poly([[200, y - 5.5 * u], [400, y - 5.5 * u], [400, y + 5.5 * u], [200, y + 5.5 * u]], "#e8eef2", 0);
          p.stroke([[200, y - 5.5 * u], [400, y - 5.5 * u]], 1.6 * u, "#9aa7b1");
        }
      });
    }
    if (o.tie) {
      // suit: white shirt collar and a tie
      p.poly([[300 - 9 * u, chin + 2 * u], [300 + 9 * u, chin + 2 * u], [300, chin + 0.22 * HH]], "#ffffff", 1.6 * u);
      p.poly([[300 - 4 * u, chin + 5 * u], [300 + 4 * u, chin + 5 * u], [300 + 5.5 * u, chin + 0.5 * HH], [300, chin + 0.58 * HH], [300 - 5.5 * u, chin + 0.5 * HH]], o.tie, 1.8 * u);
    }
    if (o.shawl) {
      p.poly([[300 - 0.5 * W, chin + 0.1 * HH], [300 + 0.5 * W, chin + 0.1 * HH], [300 + 0.3 * W, chin + 0.42 * HH], [300, chin + 0.55 * HH], [300 - 0.3 * W, chin + 0.42 * HH]], o.shawl, 2 * u);
    }
    p.inkRing(tp, ow, thick);
  }

  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (hold === "phone") {
      p.poly([[hx - 11 * u, hy - 28 * u], [hx + 13 * u, hy - 28 * u], [hx + 13 * u, hy + 8 * u], [hx - 11 * u, hy + 8 * u]], "#181a20", 2.2 * u);
      p.poly([[hx - 8 * u, hy - 24 * u], [hx + 10 * u, hy - 24 * u], [hx + 10 * u, hy + 4 * u], [hx - 8 * u, hy + 4 * u]], "#7dd3fc", 0);
      p.stroke([[hx - 5 * u, hy - 16 * u], [hx + 6 * u, hy - 16 * u]], 2 * u, "#0284c7");
      p.stroke([[hx - 5 * u, hy - 10 * u], [hx + 4 * u, hy - 10 * u]], 2 * u, "#0369a1");
      p.dot(hx + u, hy - 26 * u, 1.4 * u, "#000000");
    } else if (hold) {
      p.poly([[hx - 10 * u, hy - 14 * u], [hx + 10 * u, hy - 14 * u], [hx + 10 * u, hy + 6 * u], [hx - 10 * u, hy + 6 * u]], "#f5f1e6", 2 * u);
    }
    p.dot(hx, hy, 5.5 * u);
  }

  const [cpx, cpy] = rotAbout([300, chin], rad(sway), [300, hipY]);
  p.rot = sway ? [rad(sway), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing);
  const brim = o.hat === "cowboy";
  faceFront(p, 300, hc, W, expr, facing, 0, lid, brim, skin, o.moustache, o.glasses, open, o.creepy);
  p.rot = null;
}

export const fxContact = (p, col) => {
  const g = p.g;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 16, 64, 64, 60);
  gr.addColorStop(0, col);
  gr.addColorStop(0.65, col);
  gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(64, 64, 60, 48, 0, 0, Math.PI * 2);
  g.fill();
};

