// Turns the director's plan (services/autoDirectorService.js) + the timed narration into everything the
// automatic showcase video needs: where every object stands, when it appears, what happens to it, which
// camera shot is live, and when each sound effect plays. Pure functions of time, plain CommonJS, so the
// Remotion bundle (remotion/auto/AutoShort.jsx) and the Node sound mix use exactly the same timings.

// Real-world size of each object kind (width, height, depth)
const SIZE = {
  house: [7, 7.4, 6], building: [11, 25, 11], skyscraper: [13, 74, 13], tower: [8, 35, 8], lighthouse: [7, 31.6, 7], temple: [34, 19, 18],
  pyramid: [40, 28, 40], statue: [6, 16, 6], dam: [80, 19, 9], wall: [40, 8.4, 2.6], bridge: [70, 29, 8], castle: [26, 20, 22], dome: [20, 23, 20],
  factory: [22, 16, 14], tank: [14, 16, 14], ship: [36, 12, 8], boat: [6.4, 1.6, 2.8], car: [4.4, 2.4, 2], truck: [8, 3.5, 2.6], train: [28, 4, 3],
  plane: [16, 5, 20], rocket: [5, 29, 5], crane: [28, 35, 3], block: [2.4, 2.4, 2.4], crate: [2, 2, 2], money: [5, 1.2, 3], gold: [6.4, 2.4, 1],
  bag: [2.8, 2.2, 1.8], tree: [5, 7, 5], forest: [30, 9, 30], rock: [5, 2.8, 4.4], mountain: [100, 46, 90], volcano: [76, 32, 76], iceberg: [22, 14, 17],
  island: [34, 5, 34], sign: [6.2, 5.7, 0.4], screen: [6.6, 6, 1.4], phone: [1.4, 2.8, 0.4], flag: [5.5, 9, 0.2], clock: [6, 7, 0.6], barrel: [2, 2.8, 2],
  table: [4, 1.8, 2.4], bed: [3.4, 2.2, 5.4], sofa: [5, 2.5, 2.2], door: [3.1, 5.4, 0.3], fire: [3.2, 4, 3.2], planet: [24, 26, 24], moon: [16, 18, 16],
  animal: [3.4, 2.7, 1.2],
};
const KINDS = Object.keys(SIZE);
const GROUNDS = ["grass", "sand", "city", "snow", "rock", "water", "room", "space"];
const SKIES = ["day", "golden", "night", "storm"];
const SHOT_TYPES = ["wide", "medium", "close", "low", "high", "orbit"];
const EVENTS = ["rise", "fall", "sink", "lift", "move", "spin", "grow", "shrink", "shake", "explode", "burn", "flood", "multiply", "glow", "vanish"];
const PLACES = ["center", "left", "right", "back", "front", "far-left", "far-right", "far-back"];
const LOOKS = ["engineer", "builder", "builder2", "tourist", "tourist2"];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const easeInOut = (x) => { const k = clamp01(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const backOut = (x) => { const k = clamp01(x), c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise1 = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 101) * 2 - 1, hash(i + 1 + seed * 101) * 2 - 1, u); };

const DIRS = { center: [0, 0], left: [-1, 0], right: [1, 0], back: [0, -1], front: [0, 0.7], "far-left": [-2, -0.4], "far-right": [2, -0.4], "far-back": [0, -2] };

// ------------------------------------------------------------------ layout
/** Places every object on the ground so nothing overlaps: slots around the biggest "center" object */
function layout(objects) {
  const placed = {};
  const dims = (o) => SIZE[o.kind].map((v) => v * o.size);
  const center = objects.find((o) => o.place === "center") || objects[0];
  const cw = center ? Math.max(dims(center)[0], dims(center)[2]) : 10;
  const taken = [];
  const free = (x, z, r) => taken.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + r + 1.5);
  const put = (o, x, z) => { const d = dims(o); const r = Math.max(d[0], d[2]) / 2; taken.push({ x, z, r }); placed[o.id] = [x, 0, z]; };
  // big things first so small ones fit around them
  const order = [...objects].sort((a, b) => (a === center ? -1 : b === center ? 1 : 0));
  for (const o of order) {
    const d = dims(o);
    const r = Math.max(d[0], d[2]) / 2;
    const m = /^(on|near):(.+)$/.exec(o.place || "");
    if (m && placed[m[2]]) {
      const host = objects.find((h) => h.id === m[2]);
      const hd = dims(host), hp = placed[m[2]];
      if (m[1] === "on") { placed[o.id] = [hp[0], hd[1], hp[2]]; continue; }
      // near: in front of the host, a little to the side
      const cand = [[hd[0] / 2 + r + 1.5, hd[2] / 2 + r * 0.5], [-(hd[0] / 2 + r + 1.5), hd[2] / 2 + r * 0.5], [0, hd[2] / 2 + r + 2]];
      const c = cand.find(([dx, dz]) => free(hp[0] + dx, hp[2] + dz, r)) || cand[0];
      put(o, hp[0] + c[0], hp[2] + c[1]);
      continue;
    }
    if (o === center) { put(o, 0, 0); continue; }
    const dir = DIRS[o.place] || DIRS.right;
    const len = Math.hypot(dir[0], dir[1]) || 1;
    let dist = (cw / 2 + r) * 1.15 + 3;
    let x = (dir[0] / len) * dist, z = (dir[1] / len) * dist;
    if (o.place?.startsWith("far")) { x *= 1.6; z *= 1.6; }
    for (let i = 0; i < 12 && !free(x, z, r); i++) { dist += r + 3; x = (dir[0] / len) * dist; z = (dir[1] / len) * dist; if (dir[0] === 0 && dir[1] === 0) x = dist; }
    put(o, x, z);
  }
  return placed;
}

// ------------------------------------------------------------------ timeline
/**
 * @param {{lines: {text,start,end}[], plan: object, duration: number}} input
 */
function buildTimeline({ lines, plan, duration }) {
  const spoken = lines.map((l, i) => ({ ...l, i }));
  const objects = (plan.objects || []).filter((o) => SIZE[o.kind]).map((o) => ({ ...o, size: Math.max(0.3, Math.min(2, Number(o.size) || 1)) }));
  const byId = Object.fromEntries(objects.map((o) => [o.id, o]));
  const pos = layout(objects);
  const beats = spoken.map((l, i) => (plan.beats || [])[i] || {});
  const lineOf = (i) => spoken[Math.min(i, spoken.length - 1)];

  // first appearance / hiding
  objects.forEach((o) => { o.pos = pos[o.id] || [0, 0, 0]; o.dims = SIZE[o.kind].map((v) => v * o.size); o.appear = Infinity; o.hide = Infinity; o.events = []; });
  beats.forEach((b, i) => {
    const l = lineOf(i);
    const refs = [...(b.show || []), ...(b.focus || []), b.event?.target, b.label?.on].filter((id) => byId[id]);
    refs.forEach((id) => { byId[id].appear = Math.min(byId[id].appear, i === 0 ? 0 : l.start); });
    (b.hide || []).forEach((id) => { if (byId[id] && byId[id].appear < l.start) byId[id].hide = Math.min(byId[id].hide, l.start); });
  });
  // never-referenced objects stand there from the start (scenery)
  objects.forEach((o) => { if (o.appear === Infinity) o.appear = 0; });

  // events
  const floods = [];
  beats.forEach((b, i) => {
    const e = b.event;
    if (!e || !EVENTS.includes(e.kind)) return;
    const l = lineOf(i);
    const from = l.start + 0.25;
    const to = Math.min(l.end + 0.2, from + Math.max(1.3, (l.end - l.start) * 0.8));
    if (e.kind === "flood") {
      const target = byId[e.target];
      // the water rises on this line, stays through the next one, then drains (so later lines aren't all underwater)
      const next = lineOf(i + 1);
      floods.push({ from, to, level: target ? Math.min(target.dims[1] * 0.45, 14) : 5, drain: Math.max(to + 0.6, l.end + 0.4), drainTo: Math.max(to + 0.6, l.end + 0.4) + 1.4 });
      return;
    }
    const o = byId[e.target];
    if (!o) return;
    const ev = { kind: e.kind, from, to, n: Math.max(2, Math.min(40, Number(e.count) || 12)) };
    if (e.kind === "move") {
      const m = /^near:(.+)$/.exec(e.to || "");
      const host = m && byId[m[1]];
      if (host) ev.toPos = [host.pos[0] + host.dims[0] / 2 + o.dims[0] / 2 + 2, 0, host.pos[2]];
      else {
        const dir = DIRS[e.to] || DIRS.left;
        const d = Math.max(o.dims[0], o.dims[2]) * 1.6 + 12;
        ev.toPos = [o.pos[0] + dir[0] * d, 0, o.pos[2] + dir[1] * d];
      }
    }
    if (e.kind === "rise" && o.appear >= from - 0.3) o.appear = Math.min(o.appear, l.start); // it is built during this line
    o.events.push(ev);
  });

  // shots: one per line, long lines get a second angle (keeps cuts every ~2-3 s like the hand-made shorts)
  const shots = [];
  let n = 0;
  beats.forEach((b, i) => {
    const l = lineOf(i);
    // a second focus object only if it stands near the first (else the shot gets so wide both look tiny)
    let focus = (b.focus || []).filter((id) => byId[id]);
    if (focus.length > 1) {
      const a = byId[focus[0]];
      focus = focus.filter((fid, k) => {
        if (!k) return true;
        const o = byId[fid];
        return Math.hypot(o.pos[0] - a.pos[0], o.pos[2] - a.pos[2]) < Math.max(a.dims[0], a.dims[1], 20) * 1.6;
      });
    }
    const fallback = focus.length ? focus : (b.event?.target && byId[b.event.target] ? [b.event.target] : objects.filter((o) => o.appear <= l.start + 0.3 && o.hide > l.start).slice(0, 2).map((o) => o.id));
    const type = SHOT_TYPES.includes(b.shot) ? b.shot : ["wide", "medium", "low", "close", "high"][i % 5];
    const start = i === 0 ? 0 : l.start;
    const end = i + 1 < spoken.length ? spoken[i + 1].start : duration;
    const len = end - start;
    const parts = len > 4.4 ? (len > 7.5 ? 3 : 2) : 1;
    for (let k = 0; k < parts; k++) {
      const alt = k === 0 ? type : { wide: "close", medium: "low", close: "medium", low: "high", high: "medium", orbit: "close" }[type];
      shots.push({ from: start + (len * k) / parts, to: start + (len * (k + 1)) / parts, line: i, type: k === 2 ? "orbit" : alt, focus: fallback, n: n++ });
    }
  });

  const labels = beats.map((b, i) => (b.label && byId[b.label.on] && b.label.text ? { on: b.label.on, line: i, text: String(b.label.text).toUpperCase().slice(0, 26), from: lineOf(i).start + 0.35, to: lineOf(i).end + 0.1, accent: ["#ff4d3a", "#3b82f6", "#22c55e", "#f59e0b"][i % 4] } : null)).filter(Boolean);
  const cast = [];
  beats.forEach((b, i) => {
    (b.cast || []).slice(0, 3).forEach((c, k) => {
      const host = byId[c.near] || objects[0];
      if (!host) return;
      const side = k % 2 ? -1 : 1;
      const p = [host.pos[0] + side * (host.dims[0] / 2 + 1.6 + k), 0, host.pos[2] + host.dims[2] / 2 + 2.5];
      cast.push({ who: LOOKS.includes(c.look) ? c.look : LOOKS[k % LOOKS.length], at: p, from: lineOf(i).start, to: i + 1 < spoken.length ? spoken[i + 1].start : duration, emotion: c.emotion || "neutral", wave: !!c.wave });
    });
  });

  return { objects, byId, shots, labels, cast, floods, ground: GROUNDS.includes(plan.ground) ? plan.ground : "grass", sky: SKIES.includes(plan.sky) ? plan.sky : "day", duration };
}

// ------------------------------------------------------------------ object state at time t
function objectState(o, t) {
  if (t < o.appear - 0.01 || t >= o.hide + 0.35) return null;
  let p = [...o.pos], rot = 0, tilt = 0, sy = 1, s = 1, burn = 0, explode = 0, glow = 0, copies = 0, shake = 0;
  // pop in (unless a "rise" builds it)
  const rising = o.events.find((e) => e.kind === "rise");
  if (!rising) s *= o.appear <= 0 ? 1 : backOut(clamp01((t - o.appear) / 0.4));
  if (t > o.hide) s *= 1 - easeOut((t - o.hide) / 0.35);
  for (const e of o.events) {
    const k = easeInOut((t - e.from) / (e.to - e.from));
    if (t < e.from && e.kind !== "rise") continue;
    switch (e.kind) {
      case "rise": sy *= Math.max(0.001, t < e.from ? 0.001 : k); break;
      case "fall": tilt = lerp(0, Math.PI / 2 * 0.92, Math.pow(clamp01((t - e.from) / (e.to - e.from)), 2)); break;
      case "sink": p[1] -= o.dims[1] * 1.05 * k; break;
      case "lift": p[1] += Math.max(6, o.dims[1] * 0.8) * k; break;
      case "move": p = lerp3(p, e.toPos, k); break;
      case "spin": rot += k * Math.PI * 4; break;
      case "grow": s *= lerp(1, 2.2, k); break;
      case "shrink": s *= lerp(1, 0.25, k); break;
      case "shake": if (t < e.to + 0.3) shake = 1 - clamp01((t - e.to) / 0.3); break;
      case "explode": explode = clamp01((t - e.from) / (e.to - e.from)); break;
      case "burn": burn = Math.max(burn, clamp01((t - e.from) / 0.5)); break;
      case "glow": glow = Math.max(glow, k); break;
      case "multiply": copies = Math.round(e.n * k); break;
      case "vanish": s *= 1 - k; break;
    }
  }
  if (shake) { p[0] += noise1(t * 30, 1) * 0.5 * shake; p[2] += noise1(t * 30, 2) * 0.5 * shake; }
  if (s <= 0.001 || explode >= 1) return explode >= 1 ? { gone: true, p, explode: 1 } : null;
  return { p, rot, tilt, sy, s: explode > 0 ? s * (1 - explode) : s, burn, explode, glow, copies };
}

/** Water level of a flood at time t (null = no flood water) */
function floodAt(tl, t) {
  let level = null;
  for (const f of tl.floods) {
    if (t < f.from || t >= f.drainTo) continue;
    const up = easeInOut((t - f.from) / (f.to - f.from));
    const down = easeInOut((t - f.drain) / (f.drainTo - f.drain));
    level = Math.max(level ?? -1, lerp(-1, f.level, up * (1 - down)));
  }
  return level;
}

// ------------------------------------------------------------------ camera
const TEXT_FACE = new Set(["sign", "screen", "phone", "clock"]);
const AZ = [0.42, -0.55, 0.95, -0.2, 0.7, -0.85, 0.15, -1.05];

function focusBounds(tl, ids, t) {
  const pts = [];
  for (const id of ids) {
    const o = tl.byId[id];
    if (!o) continue;
    const st = objectState(o, Math.max(t, o.appear + 0.45)) || { p: o.pos, s: 1, sy: 1 };
    const h = o.dims[1] * st.s;
    pts.push({ c: [st.p[0], st.p[1] + h * 0.45, st.p[2]], r: Math.max(o.dims[0], h, o.dims[2]) * st.s * 0.5 });
  }
  if (!pts.length) return { c: [0, 6, 0], r: 12 };
  const c = [0, 1, 2].map((a) => pts.reduce((s, q) => s + q.c[a], 0) / pts.length);
  const r = Math.max(...pts.map((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1], q.c[2] - c[2]) + q.r));
  return { c, r: Math.max(1.6, r) };
}

function shotAt(tl, t) {
  let i = 0;
  while (i + 1 < tl.shots.length && t >= tl.shots[i + 1].from) i++;
  return tl.shots[i];
}

function cameraAt(tl, t) {
  const s = shotAt(tl, t);
  if (!s) return { pos: [0, 10, 40], look: [0, 5, 0], fov: 40 };
  const k = clamp01((t - s.from) / Math.max(0.1, s.to - s.from));
  const e = easeInOut(k * 0.85 + 0.075);
  // frame what the shot is about; moving things are followed (bounds now, size from the start of the shot)
  const b0 = focusBounds(tl, s.focus, s.from + 0.6);
  const bt = focusBounds(tl, s.focus, Math.max(t, s.from + 0.6));
  const r = Math.max(b0.r, bt.r);
  const c = lerp3(b0.c, bt.c, 1);
  // signs, screens and phones carry text on their front, so look at them nearly straight on
  const texty = s.focus.length && s.focus.every((id) => { const o = tl.objects.find((x) => x.id === id); return o && TEXT_FACE.has(o.kind); });
  const az0 = AZ[s.n % AZ.length] * (texty ? 0.45 : 1);
  const room = tl.ground === "room";
  let d, h, look = [...c], az = lerp(az0, az0 + (s.n % 2 ? -0.16 : 0.16), e), push = lerp(1.06, 0.94, e);
  switch (s.type) {
    // a 9:16 frame is narrow: fitting an object's full width takes ~4.9x its radius
    case "close": d = r * 3.3 + 4; h = c[1] + r * 0.45; break;
    case "low": d = r * 4 + 5; h = 1.4; look = [c[0], c[1] + r * 0.2, c[2]]; break;
    case "high": d = r * 3.6 + 7; h = c[1] + r * 2.6 + 9; break;
    case "orbit": d = r * 4.6 + 7; h = c[1] + r * 1 + 3; az = az0 + lerp(-0.5, 0.5, k); push = 1; break;
    case "medium": d = r * 4.4 + 5; h = c[1] + r * 0.8 + 2; break;
    default: d = r * 5.6 + 9; h = c[1] + r * 1.3 + 5;
  }
  d = Math.max(d, s.type === "close" ? 11 : 14); // small things (a block, a bag) still sit in a readable frame
  if (room) { d = Math.min(Math.max(d, 9), 15); h = Math.min(Math.max(h, 2.2), 7); }
  d *= push;
  const flood = floodAt(tl, t);
  const minY = Math.max(1.2, flood != null ? flood + 1.4 : 0);
  const pos = [c[0] + Math.sin(az) * d, Math.max(minY, h), c[2] + Math.cos(az) * d];
  pos[0] += noise1(t * 0.6, 1) * 0.06 * (r * 0.3 + 1);
  pos[1] += noise1(t * 0.6, 2) * 0.06 * (r * 0.3 + 1);
  const punch = 1 - easeOut((t - s.from) / 0.45);
  return { pos, look, fov: 40 * (1 + 0.035 * punch), shot: s };
}

// ------------------------------------------------------------------ sound design
const EVENT_SFX = { rise: ["rumble", 0.4], fall: ["thud", 0.6], sink: ["wave", 0.5], lift: ["hiss", 0.45], move: ["rumble", 0.45], spin: ["whoosh", 0.3],
  grow: ["riser", 0.3], shake: ["rumble", 0.5], explode: ["boom", 0.6], burn: ["rumble", 0.35], flood: ["wave", 0.6], multiply: ["pop", 0.3], glow: ["ding", 0.35], vanish: ["whoosh", 0.3] };

function sfxPlan(tl) {
  const ev = [];
  const add = (at, name, volume) => ev.push({ at: Math.max(0, at), name, volume });
  add(0.02, "whoosh", 0.4);
  tl.shots.slice(1).forEach((s) => add(s.from - 0.12, "whoosh", 0.16));
  tl.objects.forEach((o) => { if (o.appear > 0.5 && !o.events.some((e) => e.kind === "rise")) add(o.appear, "pop", 0.3); });
  tl.objects.forEach((o) => o.events.forEach((e) => {
    const s = EVENT_SFX[e.kind];
    if (s) add(e.from, s[0], s[1]);
    if (e.kind === "fall") add(e.to - 0.1, "boom", 0.45);
    if (e.kind === "multiply") for (let i = 1; i < 4; i++) add(e.from + i * 0.3, "pop", 0.22);
  }));
  tl.floods.forEach((f) => { add(f.from, "wave", 0.6); add(f.from + 1.2, "wave", 0.45); });
  tl.labels.forEach((l) => add(l.from, "pop", 0.22));
  return ev.sort((a, b) => a.at - b.at);
}

module.exports = {
  SIZE, KINDS, GROUNDS, SKIES, SHOT_TYPES, EVENTS, PLACES, LOOKS,
  buildTimeline, objectState, floodAt, cameraAt, shotAt, sfxPlan,
  clamp01, smooth, easeOut, easeInOut, backOut, lerp, lerp3, hash, noise1,
};
