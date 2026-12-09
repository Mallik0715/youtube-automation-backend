// Direction for "Why the Leaning Tower Never Fell": every visual is a pure function of time (seconds),
// anchored to the real narration timings in pisaTiming.json so cuts land on the spoken words.
import TIMING from "../pisaTiming.json";

export const DURATION = TIMING.duration + 0.7;
export const BEAT = Object.fromEntries(TIMING.beats.map((b) => [b.id, b]));
export const WORDS = TIMING.words;

/** Time the n-th occurrence of `word` is spoken inside beat `id` */
export function W(id, word, n = 0) {
  const hits = WORDS.filter((w) => w.beat === id && w.text.toLowerCase().replace(/[^a-z0-9-]/g, "") === word.toLowerCase());
  if (!hits[n]) throw new Error(`word ${word} not in beat ${id}`);
  return hits[n].start;
}

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x) => { const k = clamp01(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
/** 0 -> 1 between a and b (seconds), smoothed */
export const ramp = (t, a, b, f = smooth) => f(clamp01((t - a) / Math.max(1e-3, b - a)));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** overshooting pop for things that drop/grow in */
export const backOut = (x) => { const k = clamp01(x), c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

const T = {
  dig: W("dig", "digging"),
  soft: W("start", "soft"),
  sinkWord: W("sink", "sink"),
  starts: W("sink", "starts"),
  harden: W("settle", "settle"),
  so: W("banana", "so"),
  italy: W("closed", "italy"),
  degrees: W("closed", "degrees"),
  pulled: W("drill", "pulled"),
};
export { T as KEY };

// ---------------------------------------------------------------- tower state
export const FINAL_LEAN = 3.97; // degrees after the 1999-2001 soil extraction

/** How many floors exist (fractional while one is being raised). 8 = complete with belfry. */
export function floorsAt(t) {
  if (t < BEAT.start.start) return 8;
  if (t < BEAT.banana.start) {
    // 1173-1178: three storeys go up; then frozen through the war
    return Math.min(3, lerp(0, 2, ramp(t, BEAT.start.start + 0.3, T.soft, (x) => x)) + ramp(t, BEAT.sink.start, BEAT.sink.start + 1.6, (x) => x));
  }
  if (t < BEAT.closed.start) return 3 + 5 * ramp(t, BEAT.banana.start + 0.25, T.so - 0.15, (x) => x);
  return 8;
}

/** Lean in degrees (positive = top toward +x) */
export function leanAt(t) {
  const b = BEAT;
  if (t < b.dig.start) {
    // the hook: it looks like it is finally going over
    const fall = ramp(t, 1.0, 2.9, (x) => x * x);
    return 5.5 + 1.6 * fall + 0.25 * Math.sin(t * 9) * fall;
  }
  if (t < b.start.start) return 5.5;
  if (t < b.sink.start) return 0;
  if (t < b.banana.start) return 1.8 * ramp(t, T.starts - 0.2, b.sink.end, easeOut);
  if (t < b.closed.start) return lerp(1.8, 3.1, ramp(t, b.banana.start, b.banana.end));
  if (t < b.lead.start) return lerp(3.1, 5.5, ramp(t, b.closed.start + 0.1, T.degrees + 0.4, easeInOut));
  if (t < b.back.start) return lerp(5.5, 5.3, ramp(t, T.pulled, b.drill.end));
  if (t < b.stable.start) return lerp(5.3, FINAL_LEAN, ramp(t, b.back.start + 0.3, b.back.end - 0.4, easeInOut));
  return FINAL_LEAN;
}

/** extra degrees each upper floor bends back toward vertical (the "banana") */
export const curveAt = (t) => lerp(0.7, 1.25, t >= BEAT.banana.start && t < BEAT.closed.start ? 1 : 0);

/** 0 = soft wet clay, 1 = settled (compressed, drier) */
export const clayAt = (t) => (t < BEAT.settle.start ? 0 : ramp(t, BEAT.settle.start + 1.4, BEAT.settle.end - 0.2));

export const scaffoldAt = (t) => t >= BEAT.start.start && t < T.so - 0.1 && !(t >= BEAT.war.start && t < BEAT.banana.start);

/** lead ingots placed so far (0..LEAD_COUNT) */
export const LEAD_COUNT = 30;
export const leadAt = (t) => (t < BEAT.lead.start ? 0 : LEAD_COUNT * ramp(t, BEAT.lead.start + 0.5, BEAT.lead.end - 0.3, (x) => x));
export const showLead = (t) => t >= BEAT.lead.start;

/** drill: in = augers pushed in (0..1), soil = extraction progress (0..1) */
export function drillAt(t) {
  const b = BEAT.drill;
  if (t < b.start || t >= BEAT.back.start) return { in: 0, soil: 0, on: false };
  return { in: ramp(t, b.start + 0.2, b.start + 1.1, easeOut), soil: ramp(t, T.pulled - 0.4, b.end, (x) => x), on: true };
}

/** ghost of the 5.5 degree tower while it straightens */
export const ghostAt = (t) => (t >= BEAT.back.start && t < BEAT.stable.start ? ramp(t, BEAT.back.start, BEAT.back.start + 0.5) : 0);
export const axisLineAt = (t) => (t >= T.so - 0.1 && t < BEAT.closed.start ? ramp(t, T.so - 0.1, T.so + 0.5) : 0);
export const barrierAt = (t) => t >= T.italy - 0.2 && t < BEAT.lead.start;

// ---------------------------------------------------------------- sky / time of day
/** sun elevation driver: 0 = day; timelapse in the war beat; warm late sun at the end */
export function skyAt(t) {
  const war = BEAT.war;
  if (t >= war.start && t < war.end + 0.1) {
    const k = (t - war.start) / (war.end - war.start); // 0..1
    const ang = 0.9 + k * Math.PI * 2 * 2.0; // two full days
    return { sunAngle: ang, timelapse: k, golden: 0 };
  }
  const golden = ramp(t, BEAT.stable.start - 0.4, BEAT.stable.start + 1.2);
  return { sunAngle: lerp(0.95, 0.42, golden), timelapse: -1, golden };
}

// ---------------------------------------------------------------- shots
// mode "cut" removes the front half of the ground so the soil cross-section is visible
const S = [];
const shot = (from, o) => S.push({ from, ...o });

shot(0, { name: "hook", mode: "piazza", fov: 56, a: { pos: [12.5, 1.5, 38], look: [2, 10.5, 0] }, b: { pos: [10.5, 1.5, 33.5], look: [2.5, 11, 0] }, shake: [1.05, 3.0],
  cast: [{ who: "tourist", at: [7.6, 0, 27.2], emotion: "surprised", wave: 1 }, { who: "tourist2", at: [10.6, 0, 28.2], emotion: "scared" }] });
shot(BEAT.dig.start, { name: "engineer", mode: "piazza", fov: 30, a: { pos: [7.6, 1.55, 16.5], look: [5.6, 1.45, 10] }, b: { pos: [7.1, 1.5, 15.2], look: [5.5, 1.45, 10] },
  cast: [{ who: "engineer", at: [5.4, 0, 10], emotion: "smug" }], shovel: [6.35, 0, 10.1] });
shot(T.dig, { name: "underneath", mode: "cut", fov: 40, a: { pos: [2, 2, 96], look: [0, 3, 0] }, b: { pos: [1, 1, 88], look: [0, 2, 0] },
  cast: [{ who: "engineer", at: [-10.5, 0, -1.2], emotion: "happy" }], labels: ["dig"] });
shot(BEAT.start.start, { name: "1173", mode: "piazza", fov: 40, a: { pos: [30, 19, 38], look: [0, 1.5, 0] }, b: { pos: [23, 13, 29], look: [0, 2, 0] },
  cast: [{ who: "builder", at: [7.5, 0, 4.5], emotion: "happy", walk: [-0.4, 0] }, { who: "builder2", at: [-6.5, 0, 6], emotion: "neutral" }] });
shot(T.soft - 0.05, { name: "clay", mode: "cut", fov: 40, a: { pos: [0, -2, 70], look: [0, -4, 0] }, b: { pos: [0, -3, 64], look: [0, -5, 0] },
  cast: [{ who: "builder", at: [-9, 0, -1.5], emotion: "neutral" }], labels: ["clay"] });
shot(BEAT.sink.start, { name: "sink", mode: "cut", fov: 40, a: { pos: [3, -1, 66], look: [1, -2, 0] }, b: { pos: [2, -1.5, 58], look: [1, -2.5, 0] },
  cast: [{ who: "builder", at: [-8.5, 0, -1.5], emotion: "neutral", switchAt: T.starts, emotion2: "surprised" }, { who: "builder2", at: [9.5, 0, -1.5], emotion: "neutral", switchAt: T.starts + 0.2, emotion2: "scared" }] });
shot(BEAT.war.start, { name: "war", mode: "piazza", fov: 38, orbit: { center: [0, 3, 0], r: 46, h: 21, a0: 0.15, a1: 1.15 }, look: [0, 4, 0], cast: [] });
shot(BEAT.settle.start, { name: "settle", mode: "cut", fov: 40, a: { pos: [-1, -3, 70], look: [0, -5, 0] }, b: { pos: [-1, -4, 62], look: [0, -6, 0] }, cast: [], labels: ["settle"] });
shot(BEAT.banana.start, { name: "rise", mode: "piazza", fov: 40, a: { pos: [6, 8, 66], look: [0, 12, 0] }, b: { pos: [4, 13, 62], look: [0, 15, 0] },
  cast: [{ who: "builder", at: [-9, 0, 6], emotion: "happy" }, { who: "builder2", at: [9, 0, 7], emotion: "smug" }] });
shot(T.so - 0.05, { name: "banana", mode: "piazza", fov: 40, a: { pos: [0, 17, 60], look: [0, 18.5, 0] }, b: { pos: [0, 17, 56], look: [0, 18.5, 0] }, cast: [] });
shot(BEAT.closed.start, { name: "1990", mode: "piazza", fov: 42, a: { pos: [-14, 9, 52], look: [1, 15, 0] }, b: { pos: [-11, 7, 46], look: [1, 15, 0] }, cast: [] });
shot(T.italy - 0.1, { name: "closed", mode: "piazza", fov: 40, a: { pos: [3.2, 1.8, 21.5], look: [0.4, 3.2, 5] }, b: { pos: [2.6, 1.7, 19.5], look: [0.3, 3.0, 5] },
  cast: [{ who: "tourist", at: [2.4, 0, 12.2], emotion: "worried" }, { who: "tourist2", at: [-2.0, 0, 11.6], emotion: "angry" }] });
shot(BEAT.lead.start, { name: "lead", mode: "piazza", fov: 40, a: { pos: [-22, 6, 22], look: [-5, 2, 0] }, b: { pos: [-19, 5, 18.5], look: [-5, 2, 0] },
  cast: [{ who: "engineer", at: [-13.5, 0, 11], emotion: "smug" }] });
shot(BEAT.drill.start, { name: "drill", mode: "cut", fov: 40, a: { pos: [-10, 0, 66], look: [-9, -1, 0] }, b: { pos: [-10, -0.5, 59], look: [-9, -1.5, 0] },
  cast: [{ who: "engineer", at: [-14, 0, -1.5], emotion: "happy" }], labels: ["drill"] });
shot(BEAT.back.start, { name: "back", mode: "piazza", fov: 40, a: { pos: [0, 15, 64], look: [0, 15, 0] }, b: { pos: [0, 15, 58], look: [0, 15, 0] }, cast: [] });
shot(BEAT.stable.start, { name: "stable", mode: "piazza", fov: 48, a: { pos: [13, 1.6, 38], look: [2, 12.5, 0] }, b: { pos: [12, 1.7, 35], look: [2, 13, 0] },
  cast: [{ who: "tourist", at: [5.4, 0, 27], emotion: "happy", wave: 1 }, { who: "tourist2", at: [8.6, 0, 28], emotion: "happy", wave: 1 }, { who: "engineer", at: [11.2, 0, 29.5], emotion: "smug" }] });
shot(BEAT.cta.start, { name: "cta", mode: "piazza", fov: 40, orbit: { center: [0, 0, 0], r: 54, h: 12, a0: 0.55, a1: 0.95 }, look: [0, 14, 0], cast: [] });
export const SHOTS = S;

export function shotAt(t) {
  let i = 0;
  while (i + 1 < S.length && t >= S[i + 1].from) i++;
  const s = S[i];
  const end = i + 1 < S.length ? S[i + 1].from : DURATION;
  return { shot: s, index: i, k: (t - s.from) / (end - s.from), start: s.from, end };
}

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise1 = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 101) * 2 - 1, hash(i + 1 + seed * 101) * 2 - 1, u); };

/** camera position/target/fov for time t (with gentle handheld drift + hook shake) */
export function cameraAt(t) {
  const { shot: s, k } = shotAt(t);
  const e = easeInOut(k * 0.85 + 0.075);
  let pos, look;
  if (s.orbit) {
    const o = s.orbit, a = lerp(o.a0, o.a1, smooth(k));
    pos = [o.center[0] + Math.sin(a) * o.r, o.h, o.center[2] + Math.cos(a) * o.r];
    look = s.look;
  } else {
    pos = lerp3(s.a.pos, s.b.pos, e);
    look = lerp3(s.a.look, s.b.look, e);
  }
  // handheld drift
  const d = 0.06;
  pos = [pos[0] + noise1(t * 0.6, 1) * d, pos[1] + noise1(t * 0.6, 2) * d, pos[2]];
  if (s.shake) {
    const amp = ramp(t, s.shake[0], s.shake[0] + 0.25) * (1 - ramp(t, s.shake[1] - 0.2, s.shake[1])) * 0.22;
    look = [look[0] + noise1(t * 22, 3) * amp * 2, look[1] + noise1(t * 22, 4) * amp * 2, look[2]];
    pos = [pos[0] + noise1(t * 25, 5) * amp, pos[1] + noise1(t * 25, 6) * amp, pos[2]];
  }
  // a small punch-in at the start of every shot keeps the cut lively
  const punch = 1 - easeOut((t - s.from) / 0.45);
  return { pos, look, fov: s.fov * (1 + 0.035 * punch), mode: s.mode, shot: s };
}
