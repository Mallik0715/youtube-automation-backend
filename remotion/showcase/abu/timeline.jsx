// Direction for "They Cut a Temple Into 1,000 Pieces" (Abu Simbel, 1964-1968). Every visual is a pure
// function of time, synced to abuTiming.json.
// World layout (1 unit ~ 1 m): the Nile is toward +x, the temple faces it (+x) at the origin, carved into a
// cliff. The new site is 200 m back (-x) and 65 m higher: NEW = [-200, 65, 0].
import TIMING from "../abuTiming.json";
import { makeTiming, makeCamera, ramp, lerp, smooth, easeOut, easeInOut, clamp01 } from "../common/kit";

export const { DURATION, BEAT, WORDS, W } = makeTiming(TIMING, 0.8);
const B = BEAT;

export const KEY = {
  drown: W("hook", "drown"),
  sawed: W("cut", "sawed"),
  dam: W("egypt", "dam"),
  flood: W("egypt", "flood"),
  simbel: W("temple", "simbel"),
  three: W("temple", "three"),
  four: W("statues", "four"),
  coming: W("rising", "coming"),
  y1964: BEAT.saw.start + 0.15, // edge-tts times "From 1964" as one word
  sliced: W("saw", "sliced"),
  thousand: W("saw", "thousand"),
  twenty: W("blocks", "twenty"),
  numbered: W("blocks", "numbered"),
  cranes: W("lift", "cranes"),
  higher: W("rebuild", "higher"),
  back: W("rebuild", "back"),
  hill: W("rebuild", "hill"),
  shelf: W("puzzle", "shelf"),
  twice: W("sun", "twice"),
  lights: W("sun", "lights"),
  moved: W("cta", "moved"),
  drown2: W("cta", "drown"),
};

export const NEW = [-200, 65, 0];
export const TEMPLE_H = 33; // top of the facade above its terrace

// ---------------------------------------------------------------- the move
// Blocks come off the old temple top-down and go back on at the new site bottom-up.
const T_CUT0 = B.blocks.start - 0.2, T_CUT1 = B.rebuild.start + 2.2; // old temple emptied over this window
const T_NEW0 = B.lift.start + 0.4, T_NEW1 = KEY.hill - 0.2; // new temple filled over this window

/** height (above its terrace) the old temple still stands to; TEMPLE_H = whole */
export function oldLeft(t) {
  if (t < B.cut.end) return TEMPLE_H; // the flash-forward still shows the whole temple
  return TEMPLE_H * (1 - ramp(t, T_CUT0, T_CUT1, (x) => x));
}
/** height the new temple has been rebuilt to (0 = nothing yet) */
export function newBuilt(t) {
  if (t < B.cut.end) return 0;
  return TEMPLE_H * ramp(t, T_NEW0, T_NEW1, (x) => x);
}
/** while blocks are coming off / going on, the temples are clipped (and drawn without outlines) */
export const moving = (t) => t >= B.cut.end && (oldLeft(t) < TEMPLE_H - 0.01 && oldLeft(t) > 0.01 || newBuilt(t) > 0.01 && newBuilt(t) < TEMPLE_H - 0.01);

/** the hook flash-forward: a few blocks already hanging from cranes */
export const hookCut = (t) => t >= B.cut.start && t < B.egypt.start;

/** glowing saw lines on the facade: 0..1 how far they have run */
export function sawLines(t) {
  if (hookCut(t)) return ramp(t, B.cut.start + 0.1, KEY.sawed + 0.5);
  if (t < B.saw.start || t > B.blocks.start + 0.6) return 0;
  return ramp(t, B.saw.start + 0.2, B.saw.end - 0.3, (x) => x);
}

/** the man-made hill rising behind the new temple, 0..1 */
export const domeAt = (t) => (t < B.rebuild.start ? 0 : ramp(t, KEY.back, KEY.hill + 0.3, easeOut));

/** lake level (the river starts at -6; terrace of the old temple is at 0) */
export function waterAt(t) {
  if (t < B.cut.start) return lerp(-1, 6, ramp(t, 0.1, B.cut.start, easeOut)); // flash-forward: the statues drowning
  if (t < B.egypt.start) return -6;
  if (t < B.rebuild.start) return lerp(-6, -1.2, ramp(t, KEY.flood - 0.3, B.rising.end, easeInOut));
  return lerp(-1.2, 22, ramp(t, B.rebuild.start + 0.4, B.puzzle.end, easeInOut));
}

/** blocks in flight: n blocks, each lifted from the old site and set down at the new one */
export const FLY_N = 22;
export function flyAt(i, t) {
  const t0 = lerp(B.lift.start - 0.5, B.rebuild.start + 1.6, i / FLY_N);
  const k = (t - t0) / 4;
  if (k <= 0 || k >= 1) return null;
  return clamp01(k);
}

// ---------------------------------------------------------------- sky
export function skyAt(t) {
  let sunAngle = 0.95, golden = 0;
  if (t >= B.sun.start && t < B.cta.start) { golden = 1; sunAngle = lerp(0.06, 0.2, ramp(t, B.sun.start, B.sun.end)); }
  else if (t >= B.cta.start) { golden = 0.55; sunAngle = 0.5; }
  return { sunAngle, timelapse: -1, golden, storm: 0, flash: 0 };
}

/** sunbeam into the sanctuary, 0..1 */
export const beamAt = (t) => (t < B.sun.start ? 0 : ramp(t, KEY.twice, KEY.lights + 0.4, easeInOut) * (1 - ramp(t, B.cta.start - 0.2, B.cta.start + 0.3)));

// ---------------------------------------------------------------- shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const N = NEW;
const at = (x, y, z) => [N[0] + x, N[1] + y, N[2] + z];

shot(0, { name: "hook", fov: 50, a: { pos: [46, 11, 30], look: [2, 12, 0] }, b: { pos: [41, 10, 26], look: [2, 12.5, 0] }, shake: [1.0, 2.4], shakeAmp: 0.12,
  cast: [] });
shot(B.cut.start, { name: "cut", fov: 46, a: { pos: [62, 18, 14], look: [0, 17, 0] }, b: { pos: [56, 19, 12], look: [0, 18, 0] },
  cast: [{ who: "engineer", at: [13, 0, 14], emotion: "smug" }] });
shot(B.egypt.start, { name: "egypt", fov: 48, a: { pos: [240, 55, -150], look: [110, 8, -420] }, b: { pos: [225, 50, -175], look: [110, 8, -420] }, labels: [{ key: "dam", from: KEY.dam }] });
shot(B.temple.start, { name: "temple", fov: 44, a: { pos: [110, 26, 70], look: [0, 15, 0] }, b: { pos: [62, 16, 40], look: [0, 15, 0] }, labels: [{ key: "temple", from: KEY.simbel - 0.1 }] });
shot(B.statues.start, { name: "statues", fov: 56, a: { pos: [36, 2.2, 16], look: [2, 15, -2] }, b: { pos: [33, 2.2, 13], look: [2, 15.5, -3] },
  cast: [{ who: "tourist", at: [10, 0, -1], emotion: "surprised" }, { who: "tourist2", at: [12, 0, 2.5], emotion: "happy" }] });
shot(B.rising.start, { name: "rising", fov: 46, a: { pos: [40, 1.5, 12], look: [6, 3, 0] }, b: { pos: [36, 1.0, 10], look: [6, 3, 0] }, shake: [B.rising.start, B.rising.end], shakeAmp: 0.08,
  cast: [{ who: "tourist2", at: [13, 0, 4], emotion: "scared" }] });
shot(B.world.start, { name: "world", fov: 46, a: { pos: [52, 9, 30], look: [8, 6, 0] }, b: { pos: [47, 8, 26], look: [8, 6.5, 0] },
  cast: [{ who: "engineer", at: [16, 0, 9], emotion: "happy", wave: 1 }, { who: "builder", at: [19, 0, 3], emotion: "happy" }, { who: "builder2", at: [14, 0, -4], emotion: "smug" }, { who: "tourist2", at: [21, 0, 11], emotion: "happy", wave: 1 }] });
shot(B.saw.start, { name: "saw", fov: 46, a: { pos: [56, 15, 10], look: [2, 15, 0] }, b: { pos: [52, 15.5, 8], look: [2, 15, 0] },
  cast: [{ who: "builder", at: [10, 0, 7], emotion: "neutral" }], sparks: true });
shot(B.blocks.start, { name: "blocks", fov: 40, a: { pos: [48, 10, 32], look: [16, 3, 21] }, b: { pos: [45, 9.5, 30], look: [16, 3, 21] },
  cast: [{ who: "engineer", at: [17, 0, 25], emotion: "smug" }], labels: [{ key: "tonnes", from: KEY.twenty - 0.1 }] });
shot(B.lift.start, { name: "lift", fov: 46, a: { pos: [95, 34, 30], look: [-60, 34, -10] }, b: { pos: [88, 38, 26], look: [-70, 38, -10] }, labels: [{ key: "cranes", from: KEY.cranes + 0.1 }] });
shot(B.rebuild.start, { name: "rebuild", fov: 46, a: { pos: [75, 85, 70], look: [-115, 48, 0] }, b: { pos: [70, 88, 64], look: [-120, 50, 0] }, measure: true });
shot(B.puzzle.start, { name: "puzzle", fov: 44, orbit: { center: at(10, 0, 0), r: 90, h: N[1] + 34, a0: 1.15, a1: 0.6 }, look: at(-14, 18, 0) });
shot(B.sun.start, { name: "sun", fov: 50, inside: true, a: { pos: at(-34, 7, 3), look: at(-60, 4.5, 0) }, b: { pos: at(-40, 6.4, 2), look: at(-60, 4.6, 0) } });
shot(B.cta.start, { name: "cta", fov: 44, orbit: { center: at(0, 0, 0), r: 105, h: N[1] + 40, a0: 0.95, a1: 0.45 }, look: at(10, 12, 0) });
export const SHOTS = S;

export const { shotAt, cameraAt } = makeCamera(S, DURATION);
