// Direction for "They Moved a Whole Lighthouse" (Cape Hatteras, 1999). Every visual is a pure function of
// time, anchored to the narration timings in lighthouseTiming.json.
// World layout: the sea is toward +x, inland is -x. The tower starts at x=0 and is rolled to x=DEST.
import TIMING from "../lighthouseTiming.json";
import { makeTiming, makeCamera, ramp, lerp, smooth, easeOut, easeInOut, clamp01 } from "../common/kit";

export const { DURATION, BEAT, WORDS, W } = makeTiming(TIMING);
const B = BEAT;

export const KEY = {
  free: W("cut", "free"),
  slid: W("cut", "slid"),
  lifted: W("lift", "lifted"),
  pushed: W("rails", "pushed"),
  sixty: W("heavy", "sixty"),
  weighs: W("heavy", "weighs"),
  metres: W("built", "metres"),
  piece: W("safe", "piece"),
  safe: W("safe", "safe"),
  moved: W("cta", "moved"),
  fall: W("cta", "fall"),
};

export const DEST = -46; // where it ends up (not to scale: 1 unit ~ 2 m in height, distances squeezed)
export const STEP = 2; // one push on the rails
const PUSHES = 3;

const preview = (t) => t >= B.move.start && t < B.built.start; // the "so they rolled it away" flash-forward

/** where the sea starts (x) */
export function shoreAt(t) {
  if (t < B.built.start) return 7.2;
  if (t < B.erode.start) return 40;
  if (t < B.close.start) return lerp(40, 13, ramp(t, B.erode.start + 0.2, B.erode.end, (x) => x));
  if (t < B.heavy.start) return lerp(13, 7.2, ramp(t, B.close.start, B.close.end - 0.5, easeOut));
  return 7.2;
}

/** tower x position along the rails */
export function towerX(t) {
  if (preview(t)) return lerp(-3, -10, ramp(t, B.move.start + 0.2, B.move.end, (x) => x));
  if (t < B.rails.start) return 0;
  if (t < B.trip.start) {
    // pushed in steps: shove, pause, shove...
    const k = clamp01((t - KEY.pushed + 0.6) / (B.rails.end - KEY.pushed + 0.6)) * PUSHES;
    const n = Math.min(PUSHES - 1, Math.floor(k));
    const f = k >= PUSHES ? 1 : smooth(clamp01((k - n) / 0.6));
    return -STEP * (n + f);
  }
  if (t < B.safe.start) return lerp(-STEP * PUSHES, DEST, ramp(t, B.trip.start + 0.3, B.trip.end - 0.2, easeInOut));
  return DEST;
}

/** push jack piston extension 0..1 (extends during each shove, snaps back in the pause) */
export function pushAt(t) {
  if (t < B.rails.start || t >= B.trip.start) return 0;
  const k = clamp01((t - KEY.pushed + 0.6) / (B.rails.end - KEY.pushed + 0.6)) * PUSHES;
  const f = k - Math.floor(k);
  return k >= PUSHES ? 0 : f < 0.6 ? smooth(f / 0.6) : 1 - smooth((f - 0.6) / 0.4);
}

/** gap opened under the tower once it is cut free (beams go in here) */
export function gapAt(t) {
  if (preview(t)) return 0.6;
  if (t < B.cut.start) return 0;
  return 0.6 * ramp(t, KEY.free + 0.1, KEY.free + 0.7);
}

/** steel beams slid under the tower, 0..1 */
export function beamsAt(t) {
  if (preview(t)) return 1;
  if (t < B.cut.start) return 0;
  return ramp(t, KEY.slid - 0.1, B.cut.end + 0.1, (x) => x);
}

/** height the jacks have raised the whole tower + frame */
export function liftAt(t) {
  if (preview(t)) return 2.2;
  if (t < B.lift.start) return 0;
  if (t < B.safe.start) return 2.2 * ramp(t, KEY.lifted - 0.3, B.lift.end - 0.1, easeInOut);
  return 2.2 * (1 - ramp(t, B.safe.start + 0.1, KEY.piece + 0.3, easeInOut));
}

export const sawAt = (t) => (t >= B.cut.start + 0.15 && t < KEY.free + 0.45 ? 1 : 0);
export const jacksOn = (t) => t >= B.lift.start && t < B.rails.start;
export const dolliesOn = (t) => preview(t) || (t >= B.rails.start);
export const railsOn = (t) => preview(t) || t >= B.lift.start;

/** day counter during the 23-day trip */
export const tripDay = (t) => Math.max(1, Math.round(lerp(1, 23, ramp(t, B.trip.start + 0.3, B.trip.end - 0.2, (x) => x))));

// ---------------------------------------------------------------- sky
/** {sunAngle, timelapse (-1 = off), golden, storm 0..1, flash 0..1} */
export function skyAt(t) {
  let storm = 0, golden = 0, timelapse = -1, sunAngle = 0.95, flash = 0;
  if (t < B.move.start) { storm = 1; sunAngle = 0.5; flash = Math.max(0, 1 - Math.abs(t - 0.75) * 9); }
  else if (t >= B.erode.start && t < B.close.start) {
    storm = 0.95;
    const k = (t - B.erode.start) / (B.close.start - B.erode.start);
    sunAngle = 0.6;
    flash = Math.max(0, 1 - Math.abs(k - 0.28) * 14) + Math.max(0, 1 - Math.abs(k - 0.74) * 14);
  } else if (t >= B.close.start && t < B.heavy.start) { storm = 0.55; sunAngle = 0.7; }
  else if (t >= B.trip.start && t < B.safe.start) {
    const k = (t - B.trip.start) / (B.trip.end - B.trip.start);
    timelapse = k;
    sunAngle = 0.9 + k * Math.PI * 2 * 4;
  } else if (t >= B.safe.start) {
    golden = ramp(t, B.safe.start - 0.2, B.safe.start + 1);
    sunAngle = lerp(0.95, 0.38, golden);
  }
  // the storm in the hook fades as the move flash-forward starts
  if (t < B.move.start + 0.01) storm = 1;
  return { sunAngle, timelapse, golden, storm, flash: clamp01(flash) };
}

// ---------------------------------------------------------------- shots
const S = [];
const shot = (from, o) => S.push({ from, ...o });
const follow = (t) => [towerX(t), 0, 0];

shot(0, { name: "hook", fov: 54, a: { pos: [27, 4, 50], look: [3, 13, 0] }, b: { pos: [24, 3.6, 45], look: [3, 13.5, 0] }, shake: [1.2, 3.2],
  cast: [{ who: "tourist", at: [-6, 0, 24], emotion: "scared" }, { who: "tourist2", at: [-2.5, 0, 26], emotion: "surprised" }] });
shot(B.move.start, { name: "move", fov: 44, a: { pos: [12, 6, 56], look: [-2, 12, 0] }, b: { pos: [9, 7, 52], look: [-3, 12, 0] }, follow,
  cast: [{ who: "engineer", at: [-16, 0, 18], emotion: "happy", wave: 1 }] });
shot(B.built.start, { name: "1870", fov: 42, a: { pos: [-8, 30, 108], look: [18, 9, 0] }, b: { pos: [-4, 27, 100], look: [18, 9, 0] },
  cast: [{ who: "builder", at: [-6, 0, 12], emotion: "happy", wave: 1 }], dist: true });
shot(B.erode.start, { name: "storm", fov: 44, a: { pos: [70, 26, 64], look: [12, 4, 0] }, b: { pos: [58, 22, 54], look: [10, 5, 0] }, cast: [], dist: true });
shot(B.close.start, { name: "close", fov: 44, a: { pos: [24, 3.5, 40], look: [3, 7, 0] }, b: { pos: [22, 3.2, 36], look: [3, 7.5, 0] },
  cast: [{ who: "tourist2", at: [-5, 0, 16], emotion: "worried" }, { who: "tourist", at: [-8, 0, 15], emotion: "scared" }], dist: true, spray: true });
shot(B.heavy.start, { name: "heavy", fov: 62, a: { pos: [8, 1.1, 16], look: [0, 19, 0] }, b: { pos: [7, 1.1, 14], look: [0, 20, 0] },
  cast: [{ who: "engineer", at: [3.8, 0, 8.5], emotion: "surprised" }] });
shot(B.cut.start, { name: "cut", fov: 40, a: { pos: [6, 5, 27], look: [0, 3.2, 0] }, b: { pos: [5, 4.6, 24.5], look: [0, 3, 0] },
  cast: [{ who: "builder2", at: [-7, 0, 9], emotion: "neutral" }], labels: [{ key: "cut", from: B.cut.start + 0.3 }] });
shot(KEY.slid - 0.15, { name: "beams", fov: 42, a: { pos: [17, 7, 27], look: [1, 3, 2] }, b: { pos: [15.5, 6.4, 25], look: [1, 3, 2] },
  cast: [{ who: "builder2", at: [-7, 0, 9], emotion: "happy" }], labels: [{ key: "beams", from: KEY.slid + 0.3 }] });
shot(B.lift.start, { name: "lift", fov: 42, a: { pos: [2, 7, 46], look: [1, 8, 0] }, b: { pos: [2, 8, 42], look: [1, 8.5, 0] },
  cast: [{ who: "engineer", at: [-9, 0, 12], emotion: "smug" }], labels: [{ key: "jacks", from: B.lift.start + 0.5 }] });
shot(B.rails.start, { name: "rails", fov: 44, a: { pos: [8, 5, 44], look: [-4, 9, 0] }, b: { pos: [6, 5, 41], look: [-5, 9, 0] }, follow,
  cast: [{ who: "engineer", at: [10, 0, 9], emotion: "happy" }], labels: [{ key: "rails", from: B.rails.start + 0.4 }] });
shot(B.trip.start, { name: "trip", fov: 46, a: { pos: [-8, 56, 80], look: [-22, 2, 0] }, b: { pos: [-14, 50, 72], look: [-24, 2, 0] }, cast: [] });
shot(B.safe.start, { name: "safe", fov: 62, a: { pos: [-33, 2.2, 40], look: [DEST, 13, 0] }, b: { pos: [-34, 2.2, 37], look: [DEST, 13.5, 0] },
  cast: [{ who: "tourist", at: [-39.5, 0, 25], emotion: "happy", wave: 1 }, { who: "tourist2", at: [-36.5, 0, 26.5], emotion: "happy", wave: 1 }, { who: "engineer", at: [-33.5, 0, 28], emotion: "smug" }] });
shot(KEY.safe - 0.3, { name: "safewide", fov: 50, a: { pos: [-41, 36, 116], look: [-23, 9, 0] }, b: { pos: [-40, 33, 108], look: [-23, 9, 0] }, cast: [], dist: true, labels: [{ key: "oldspot", from: KEY.safe }] });
shot(B.cta.start, { name: "cta", fov: 42, orbit: { center: [DEST, 0, 0], r: 52, h: 12, a0: 0.25, a1: 0.75 }, look: [DEST, 15, 0], cast: [] });
export const SHOTS = S;

export const { shotAt, cameraAt } = makeCamera(S, DURATION);
