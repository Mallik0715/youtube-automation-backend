// Look values for the 3D scenes.
// Day and golden values are adapted from mromidev/claude-animated-shorts (MIT License, Copyright (c) 2026 Mr omi),
// templates/bridge/lights.ts (LIGHTS / LOOK). Night is ours, matched to the 2D night palette in Scenes.jsx.
//
// Colours are sRGB hex. lit / shade / lift are LINEAR multipliers for the two-tone shader in kit.js
// (albedo x mix(shade, lit, sunTerm)); lit may exceed 1, the Neutral tone map brings it back.
// sun = direction TOWARDS the light in world space (x right, y up, z towards the camera).

export const INK = "#1d1d1f"; // same ink as the 2D drawings (Background.jsx / Scenes.jsx)

export const LOOKS = {
  day: {
    sun: [-0.45, 0.72, 0.53],
    lit: [1.58, 1.5, 1.33], shade: [0.42, 0.41, 0.52], lift: [0.05, 0.06, 0.11],
    lambert: 0.35, sideK: 0.84, term: 0.2,
    // sky: 5 colour stops by elevation in degrees (lights.ts LOOK.day.sky)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    fog: "#b8d0ec", fogNear: 30, fogFar: 320,
    cloud: "#fbf8f1",
    inkPx: 4.2,
    night: false,
  },
  golden: {
    sun: [-0.86, 0.2, 0.47],
    // softer than lights.ts golden (1.5, 0.68, 0.24): that one assumes its colour grade, and our shop colours are already warm
    lit: [1.42, 1.06, 0.78], shade: [0.3, 0.29, 0.46], lift: [0.04, 0.05, 0.12],
    lambert: 0.35, sideK: 0.82, term: 0.07,
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    fog: "#efb489", fogNear: 40, fogFar: 380,
    cloud: "#ffd2a8",
    sunDisc: "#ffcf9e",
    inkPx: 4.2,
    night: false,
  },
  night: {
    sun: [0.35, 0.62, 0.7], // moonlight
    lit: [0.5, 0.56, 0.86], shade: [0.17, 0.18, 0.3], lift: [0.02, 0.02, 0.05],
    lambert: 0.3, sideK: 0.85, term: 0.2,
    sky: { c: ["#2f3b6b", "#26315c", "#1b2449", "#141b38", "#0b1026"], e: [0, 3, 8, 16, 40] },
    fog: "#1c2448", fogNear: 25, fogFar: 260,
    cloud: "#3a4570",
    window: "#FFD86B", shopWindow: "#FFE3A3", lamp: "#FFE9A6",
    inkPx: 4.2,
    night: true,
  },
};

/** Which preset a line gets: night wins, then "sunset" / "evening" details, otherwise day. */
export function lookFor(night, details = []) {
  if (night) return LOOKS.night;
  const d = details.map(x => String(x).toLowerCase());
  if (d.includes("sunset") || d.includes("evening") || d.includes("golden")) return LOOKS.golden;
  return LOOKS.day;
}
