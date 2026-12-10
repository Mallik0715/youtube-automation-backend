// Direction for the story short "The Last Keeper": a stormy night, the lamp dies, a fishing boat drifts
// toward the rocks, and the keeper must choose. Pure functions of time, synced to keeperTiming.json.
// Same world layout as the lighthouse short: sea toward +x, the tower at the origin on a 1-unit foundation.
import TIMING from "../keeperTiming.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01 } from "../common/kit";

export const { DURATION, BEAT, WORDS, W } = makeTiming(TIMING, 0.9);
const B = BEAT;

export const KEY = {
  dark: W("hook", "dark"),
  rocksHook: W("hook", "rocks"),
  flickers: W("dies", "flickers"),
  dies: W("dies", "dies"),
  sees: W("sees", "sees"),
  tiny: W("sees", "tiny"),
  rocks: W("boat", "rocks"),
  radio: W("dead", "radio"),
  phone: W("dead", "phone"),
  top: W("stairs", "top"),
  steps: W("stairs", "steps"),
  rowboat: W("rowboat", "rowboat"),
  five: W("time", "five"),
  a: W("cta", "a"),
  b: W("cta", "b"),
  what: W("cta", "what"),
};

export const SHORE = 7.2;
export const TOP = 1 + 3.2 + 25; // gallery level (foundation 1 + base 3.2 + shaft 25)
export const LANTERN_Y = TOP + 3.3;

/** lamp brightness 0..1: dead in the flash-forward hook, lit until it flickers out at midnight */
export function lampAt(t) {
  if (t < B.keeper.start) return 0;
  if (t < KEY.flickers) return 1;
  if (t < KEY.dies + 0.05) {
    const f = Math.sin(t * 47) * Math.sin(t * 13.3) > 0.1 ? 1 : 0.08;
    return t > KEY.dies - 0.35 ? 0.05 : f;
  }
  return 0;
}

/** fishing boat: p = 0 far out to sea, 1 = on the rocks */
export function boatAt(t) {
  let p = -1;
  if (t < B.keeper.start) p = lerp(0.88, 0.94, t / B.keeper.start);
  else if (t >= B.sees.start && t < B.boat.start) p = lerp(0.12, 0.22, ramp(t, B.sees.start, B.boat.start, (x) => x));
  else if (t >= B.boat.start) p = Math.min(0.9, lerp(0.38, 0.9, ramp(t, B.boat.start, B.cta.start + 4, (x) => x)));
  if (p < 0) return null;
  // a curve from far out (+x, -z) toward the rocks
  const x = lerp(110, 33, p), z = lerp(-46, -9, p) + Math.sin(p * 5) * 2.5;
  return { x, z, heading: Math.atan2(33 - 110, -9 + 46) };
}

export const ROCKS = [[30, -7, 2.6], [33.5, -4, 1.9], [28, -11, 2.1], [35, -9.5, 1.5], [31, -14, 1.7], [36.5, -6, 1.2], [27, -4, 1.3]];

/** storm strength + lightning */
const FLASHES = [0.35, 3.95, 12.05, 13.3, 29.1, 43.95, 51.3];
export function skyAt(t) {
  let storm = t < B.keeper.start ? 1 : t < B.storm.start ? 0.45 : lerp(0.75, 1, ramp(t, B.storm.start, B.storm.end));
  let flash = 0;
  for (const f of FLASHES) flash = Math.max(flash, 1 - Math.abs(t - f) * 8);
  // night with a little moonlight so everything still reads
  return { sunAngle: 0.13, timelapse: -1, golden: 0, storm, flash: clamp01(flash) };
}

// ---------------------------------------------------------------- shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const keeperTop = (emotion, extra = {}) => ({ who: "keeper", at: [1.5, TOP + 0.45, 2.3], emotion, ...extra });

shot(0, { name: "hook", fov: 50, a: { pos: [70, 6, -34], look: [14, 9, 0] }, b: { pos: [64, 5.5, -30], look: [14, 9, 0] }, shake: [0.2, 1.4], spray: true, labels: [{ key: "rocks", from: KEY.rocksHook - 0.1 }] });
shot(B.keeper.start, { name: "keeper", fov: 40, a: { pos: [9, TOP + 1.8, 15], look: [0.5, TOP + 2, 0] }, b: { pos: [8, TOP + 1.8, 13], look: [0.5, TOP + 2, 0] }, cast: [keeperTop("neutral")] });
shot(B.storm.start, { name: "storm", fov: 46, orbit: { center: [6, 0, 0], r: 62, h: 9, a0: 0.9, a1: 0.55 }, look: [8, 14, 0], spray: true });
shot(B.dies.start, { name: "lamp", fov: 34, a: { pos: [8, TOP + 2.5, 10], look: [0, LANTERN_Y, 0] }, b: { pos: [7, TOP + 2.6, 8.6], look: [0, LANTERN_Y, 0] } });
shot(KEY.dies + 0.25, { name: "react", fov: 36, a: { pos: [6.5, TOP + 1.4, 11], look: [1.4, TOP + 1.6, 2.3] }, b: { pos: [6, TOP + 1.4, 10], look: [1.4, TOP + 1.6, 2.3] }, cast: [keeperTop("scared")] });
shot(B.sees.start, { name: "pov", fov: 44, a: { pos: [-2.2, TOP + 2.2, 6.5], look: [60, 2, -25] }, b: { pos: [-1.8, TOP + 2.2, 6], look: [62, 1, -26] }, cast: [keeperTop("surprised", { at: [1.8, TOP + 0.45, 2.6] })], labels: [{ key: "light", from: KEY.tiny }] });
shot(B.boat.start, { name: "boat", fov: 44, a: { pos: [100, 6, -54], look: [62, 3, -24] }, b: { pos: [94, 5, -50], look: [57, 3, -22] }, labels: [{ key: "rocks2", from: KEY.rocks - 0.1 }] });
shot(B.dead.start, { name: "door", fov: 40, a: { pos: [3, 2.6, 17], look: [0, 2.6, 3] }, b: { pos: [2.6, 2.5, 15], look: [0, 2.5, 3] }, cast: [{ who: "keeper", at: [1.6, 1, 5.2], emotion: "worried" }] });
shot(B.stairs.start, { name: "stairs", fov: 46, cut: true, a: { pos: [0, 15, 58], look: [0, 16, 0] }, b: { pos: [0, 16, 52], look: [0, 17, 0] }, cast: [{ who: "keeper", at: [1.2, 1.05, 0.6], emotion: "worried" }], labels: [{ key: "bulb", from: KEY.top - 0.2 }] });
shot(B.rowboat.start, { name: "rowboat", fov: 40, a: { pos: [13, 3, 24], look: [5, 0.6, 11] }, b: { pos: [12, 2.6, 22], look: [5, 0.6, 11] }, spray: true, labels: [{ key: "rowboat", from: KEY.rowboat }] });
shot(B.time.start, { name: "time", fov: 50, a: { pos: [76, 7, -40], look: [14, 9, 0] }, b: { pos: [68, 6, -34], look: [14, 9, 0] }, shake: [B.time.start, B.time.end], shakeAmp: 0.1, cast: [] });
shot(KEY.a - 0.1, { name: "optA", fov: 46, cut: true, a: { pos: [0, 18, 52], look: [0, 18, 0] }, b: { pos: [0, 22, 46], look: [0, 22, 0] }, stairGlow: true });
shot(KEY.b - 0.1, { name: "optB", fov: 40, a: { pos: [10, 3.2, 21], look: [4.6, 0.8, 11] }, b: { pos: [11, 3.6, 22.5], look: [6, 1, 9] }, rowGlow: true, spray: true, labels: [{ key: "rowboat", from: KEY.b + 0.1 }] });
shot(KEY.what - 0.1, { name: "final", fov: 48, orbit: { center: [12, 0, -4], r: 58, h: 10, a0: 0.62, a1: 0.82 }, look: [14, 10, -4], spray: true });
export const SHOTS = S;

export const { shotAt, cameraAt } = makeCamera(S, DURATION);
