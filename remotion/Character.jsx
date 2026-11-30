import React from "react";

// Flat cartoon style after mromidev/claude-animated-shorts templates/bridge/toon.ts (MIT, Copyright (c) 2026 Mr omi):
// plum ink, egg-shaped (superellipse) heads with a pointed crown and full jaw, bean torsos, single-stroke limbs with
// ink-dot hands, a thick-thin outline weighted away from the light (light from the upper left), soft painted shadow
// crescents, deadpan lidded eyes, small mouths, no blush, no catchlights.
// Drawn facing right; the Skit flips characters that should face left.
const INK = "#241726";
const MOUTH_C = "#5a1e28", TONGUE_C = "#e86e78";
const SH_SKIN = [0.96, 0.86, 0.84];  // shadow / lit ratio on skin (toon.ts)
const SH_CLOTH = [0.64, 0.66, 0.74]; // clothes: lit side -> far side
const mulC = (c, m) => {
  const n = parseInt(String(c).slice(1, 7), 16);
  const ch = (v, k) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
const seedOf = (who) => String(who || "A").split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 997;
const rnd = (seed, k) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
// Head outline in head space (centre 200,210, ~150 radius): superellipse with a pointed crown (n 1.75), a full jaw
// (n 2.3) tapering to the chin, and a small per-character bulge and tilt so the cast don't share one head
function headPathD(who) {
  const seed = seedOf(who);
  const bulge = 1 + (rnd(seed, 1) - 0.5) * 0.06, tilt = (rnd(seed, 2) - 0.5) * 0.08;
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const t = (2 * Math.PI * i) / 72, c = Math.cos(t), sn = Math.sin(t);
    const n = sn < 0 ? 1.75 : 2.3;
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * 150 * bulge;
    const y = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n) * (sn < 0 ? 158 : 150);
    if (sn > 0) x *= 1 - 0.13 * sn * sn; // chin taper
    pts.push([200 + x * Math.cos(tilt) - y * Math.sin(tilt), 212 + x * Math.sin(tilt) + y * Math.cos(tilt)]);
  }
  return `M${pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}Z`;
}
// Bean torso in a w x h box: narrower shoulders, fuller middle, rounded bottom
const beanD = (x, y, w, h) =>
  `M${x + w * 0.5} ${y} C${x + w * 1.02} ${y} ${x + w * 1.1} ${y + h * 0.5} ${x + w * 0.98} ${y + h * 0.86} ` +
  `Q${x + w * 0.5} ${y + h * 1.06} ${x + w * 0.02} ${y + h * 0.86} C${x - w * 0.1} ${y + h * 0.5} ${x - w * 0.02} ${y} ${x + w * 0.5} ${y} Z`;

//   top: hoodie | shirt | shawl | overalls | jacket | suit     bottom: pants | skirt
export const LOOKS = {
  A: { // Max - spiky dark hair, orange hoodie
    name: "Max", skin: "#F6CFAE", hair: "#22180F", shirt: "#E9772A", shirtDark: "#B85A1A", sleeve: "#E9772A",
    pants: "#2B3245", shoes: "#1a1a1a", accent: "#FFC93C", top: "hoodie", bottom: "pants", strings: "#F7D8B5",
    hairPath: "M58 196 Q44 92 128 60 L114 20 L170 46 L196 4 L226 46 L280 22 L276 66 Q348 96 344 196 Q318 128 232 116 Q196 140 150 120 Q86 132 58 196 Z",
  },
  B: { // Leo - side-swept hair, round glasses, teal shirt
    name: "Leo", skin: "#EDC09A", hair: "#5A341A", shirt: "#2AA597", shirtDark: "#1D7F74", sleeve: "#2AA597",
    pants: "#5B4636", shoes: "#2c2018", accent: "#4FD8FF", top: "shirt", bottom: "pants", glasses: true,
    hairPath: "M52 200 Q38 64 196 50 Q356 52 350 196 Q338 118 262 98 Q200 146 120 126 Q78 138 52 200 Z",
  },
  C: { // Mira - grey bun, shawl, long skirt
    name: "Mira", skin: "#F0CCAE", hair: "#C3C6CF", shirt: "#6D4C7D", shirtDark: "#553A62", sleeve: "#6D4C7D",
    shawl: "#A8503A", pants: "#3F3550", shoes: "#2a2230", accent: "#D7A6FF", top: "shawl", bottom: "skirt",
    bun: true, wrinkles: true,
    hairPath: "M54 204 Q46 70 200 56 Q354 70 346 204 Q330 120 200 112 Q70 120 54 204 Z",
  },
  D: { // Bruno - charcoal cap, moustache, brown work overalls over a grey shirt
    name: "Bruno", skin: "#D9A27A", hair: "#1f1f1f", shirt: "#5F6B73", shirtDark: "#6E5236", sleeve: "#5F6B73",
    overalls: "#7A5C3A", pants: "#6E5236", shoes: "#1a1a1a", accent: "#FF8A5B", top: "overalls", bottom: "pants",
    cap: "#2F3B45", mustache: true,
    hairPath: "M60 196 Q58 82 200 66 Q342 82 340 196 Q300 132 200 126 Q100 132 60 196 Z",
  },
  E: { // Zara - big curly hair, yellow jacket over a white top
    name: "Zara", skin: "#B9784F", hair: "#1f140e", shirt: "#F2B83E", shirtDark: "#C99027", sleeve: "#F2B83E",
    pants: "#2E3852", shoes: "#1f1f1f", accent: "#FF9EDB", top: "jacket", bottom: "pants", earrings: true,
    hairPath: "M36 250 Q4 198 36 148 Q16 86 78 66 Q98 14 160 26 Q200 -6 242 26 Q304 14 324 66 Q386 86 364 148 Q396 198 364 250 Q340 160 290 128 Q200 98 110 128 Q60 160 36 250 Z",
  },
  F: { // Victor - slick side-parted hair, purple suit, red tie
    name: "Victor", skin: "#F3D2B8", hair: "#16161d", shirt: "#4E3780", shirtDark: "#3B2862", sleeve: "#4E3780",
    pants: "#3B2862", shoes: "#0f0f0f", accent: "#C9A7FF", top: "suit", bottom: "pants",
    hairPath: "M58 198 Q50 66 190 52 Q332 48 346 188 Q330 116 260 100 Q170 92 118 128 Q78 148 58 198 Z",
  },
};


// Hair styles for characters built per story (services/characterBuilder.js). Head space: centre 200,210,
// radius 150, facing right. "back" is drawn behind the head (long hair, ponytail, headscarf).
const HAIR_STYLES = {
  spiky: { front: LOOKS.A.hairPath },
  sidepart: { front: LOOKS.B.hairPath },
  bun: { front: LOOKS.C.hairPath },
  short: { front: LOOKS.D.hairPath },
  curly: { front: LOOKS.E.hairPath },
  slick: { front: LOOKS.F.hairPath },
  messy: { front: "M54 200 Q40 90 120 64 Q150 30 200 40 Q250 24 290 60 Q360 90 348 196 Q330 140 280 122 L262 150 L240 118 L214 146 L196 112 L170 140 L150 112 L124 146 Q80 150 54 200 Z" },
  buzz: { front: "M56 190 Q56 60 200 56 Q344 60 344 190 Q330 120 200 110 Q70 120 56 190 Z" },
  long: {
    back: "M50 180 Q40 40 200 36 Q360 40 352 180 L366 430 Q330 452 296 420 L292 300 L108 300 L104 420 Q70 452 34 430 Z",
    front: "M52 200 Q38 64 196 50 Q356 52 350 196 Q330 110 240 96 Q180 130 110 128 Q74 140 52 200 Z",
  },
  ponytail: {
    back: "M86 140 Q-6 150 4 290 Q14 370 62 352 Q40 270 104 196 Z",
    front: "M58 198 Q50 66 190 52 Q332 48 346 188 Q330 116 260 100 Q170 92 118 128 Q78 148 58 198 Z",
  },
  bob: {
    back: "M40 200 Q30 40 200 36 Q370 40 360 200 L362 300 Q330 318 300 300 L100 300 Q70 318 38 300 Z",
    front: "M50 190 Q44 56 200 48 Q356 56 350 190 Q330 140 300 134 L100 134 Q70 140 50 190 Z",
  },
  bald: { front: "M52 236 Q50 170 76 148 Q86 200 82 250 Z M348 236 Q350 170 324 148 Q314 200 318 250 Z" },
  hijab: {
    back: "M26 236 Q16 34 200 26 Q384 34 374 236 L384 430 Q200 470 16 430 Z",
    front: "M60 214 Q52 72 200 62 Q348 72 340 214 Q330 124 200 114 Q70 124 60 214 Z",
  },
};

const CLOAK = "#1E1E28";

// Body poses as arm angles: [upper arm, forearm] in degrees from straight down, positive = toward the
// direction the character faces. Back arm = far side, front arm = near side.
//   backOnTop: draw the back arm in front of the body (crossed arms)   headTop: in front of the head
//   hands: which hand shape each arm makes in this pose
export const POSES = {
  neutral: { back: [-4, 0], front: [4, 2], hands: ["relaxed", "relaxed"] },
  point: { back: [-4, 0], front: [80, 90], hands: ["relaxed", "point"] },
  hips: { back: [-42, 48], front: [42, -48], hands: ["fist", "fist"] },
  crossed: { back: [12, 95], front: [-12, -95], backOnTop: true, noGesture: true, hands: ["fist", "fist"] },
  shrug: { back: [-60, -125], front: [60, 125], hands: ["open", "open"] },
  shock: { back: [-120, -170], front: [120, 170], noGesture: true, hands: ["open", "open"] },
  // two people: arms round each other / reaching to grab / both hands shoving
  hug: { back: [72, 104], front: [78, 98], backOnTop: true, noGesture: true, hands: ["open", "open"] },
  reach: { back: [-4, 0], front: [86, 86], noGesture: true, hands: ["relaxed", "open"] },
  push: { back: [78, 84], front: [84, 88], backOnTop: true, noGesture: true, hands: ["open", "open"] },
  worried: { back: [-155, 170], front: [4, 2], headTop: true, hands: ["open", "relaxed"] },
};
// Talking gesture the front arm drifts toward (forward and slightly up) - bent elbow, open hand
const GESTURE = [32, 92];
const UPPER = 120;
const FORE = 96; // the hand adds its own length past the wrist

function armPoints(sx, sy, [a1, a2]) {
  const r = Math.PI / 180;
  const ex = sx + UPPER * Math.sin(a1 * r);
  const ey = sy + UPPER * Math.cos(a1 * r);
  return { ex, ey, hx: ex + FORE * Math.sin(a2 * r), hy: ey + FORE * Math.cos(a2 * r) };
}

const lerp = (a, b, k) => a + (b - a) * k;
const lerpArm = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const PHASE = { A: 0, B: 2.1, C: 4.2, D: 1.3, E: 3.3, F: 5.1 };
const BLINK = { A: [97, 20], B: [118, 61], C: [131, 7], D: [109, 44], E: [103, 33], F: [127, 90] };

// ---------- Hands ----------
// Local space: wrist at 0,0, fingers pointing up (-y). Each shape is drawn twice: once fat in ink
// (the outline), once in skin on top, so fingers join the palm without inner lines.
const FINGERS = {
  open: [[-12, -26, 21, -12], [-4, -28, 26, -4], [4.5, -28, 25, 4], [12.5, -25, 19, 13]],
  relaxed: [[-11, -26, 19, -2], [-3.7, -28, 22, 0], [3.7, -28, 21, 1], [11, -26, 17, 3]],
};
function handShapes(type) {
  const s = [];
  const cap = (x, y, len, ang, w = 8.5) => s.push({ k: "cap", x, y, len, ang, w });
  if (type === "open" || type === "relaxed") {
    s.push({ k: "palm", x: -16, y: -30, w: 32, h: 31, r: 11 });
    FINGERS[type].forEach(([x, y, len, ang]) => cap(x, y, len, ang));
    cap(-15, -10, type === "open" ? 17 : 15, type === "open" ? -58 : -30, 9.5); // thumb
  } else if (type === "point") {
    s.push({ k: "palm", x: -16, y: -28, w: 32, h: 29, r: 11 });
    cap(-9, -26, 30, 0);                                       // index finger
    [-1, 7, 14].forEach(x => s.push({ k: "dot", x, y: -26, r: 5 })); // curled fingers
    cap(-15, -10, 14, -45, 9.5);
  } else { // fist
    s.push({ k: "palm", x: -17, y: -30, w: 34, h: 31, r: 12 });
    [-12, -4, 4, 12].forEach(x => s.push({ k: "dot", x, y: -29, r: 5.4 }));
  }
  return s;
}
function shapeEl(p, grow, fill, i) {
  if (p.k === "palm") return <rect key={i} x={p.x - grow} y={p.y - grow} width={p.w + grow * 2} height={p.h + grow * 2} rx={p.r + grow} fill={fill} />;
  if (p.k === "dot") return <circle key={i} cx={p.x} cy={p.y} r={p.r + grow} fill={fill} />;
  return (
    <rect key={i} x={-p.w / 2 - grow} y={-p.len - grow} width={p.w + grow * 2} height={p.len + p.w / 2 + grow * 2} rx={p.w / 2 + grow}
      fill={fill} transform={`translate(${p.x} ${p.y}) rotate(${p.ang})`} />
  );
}
function Hand({ x, y, type }) {
  // ink-dot hands: the arm pose says point / fist / open, the hand itself is one round dot
  return <circle cx={x} cy={y} r={type === "fist" ? 13 : 15} fill={INK} />;
}

// ---------- Face ----------
// Head space: centre 200,210, radius 150 (scaled down onto the neck). Features sit a little toward
// the facing side so the head reads as turned.
// "Storytime" eyes: big white eyes with a thin outline and a round black pupil. Lids are made by
// cutting the eye shape with a slanted line, so angry / sad / smug eyes keep a clean outline.
const EYE_L = 164, EYE_R = 254, EYE_Y = 214;
// Brow shape per emotion: [inner end, outer end] offsets (negative = higher)
const BROW = {
  neutral: [0, 0], happy: [-6, -4], worried: [-18, 6], surprised: [-22, -18], smug: [2, 2],
  angry: [16, -12], crying: [-20, 8], scared: [-26, -12], relieved: [-4, -4],
};
// rx, ry, pupil radius, pupil drop, lid cut [inner, outer] as a fraction of ry from the centre (null = open)
const EYE_SHAPES = {
  neutral: [24, 27, 11, 6, [-0.3, -0.3]],   // deadpan: the upper lid sits over the top of the eye
  surprised: [28, 33, 8, 0, null],
  scared: [28, 33, 6, 0, null],
  angry: [24, 25, 11, 8, [0.1, -0.55]],
  worried: [24, 27, 10, 7, [-0.75, -0.25]],
  crying: [24, 27, 10, 7, [-0.75, -0.2]],
  smug: [24, 25, 10, 9, [0.0, -0.1]],
};

// Eye outline as a polygon: an ellipse, optionally cut by a lid line (keeps the part below it)
function eyeGeometry(cx, cy, rx, ry, inner, cut) {
  const P = [];
  for (let i = 0; i < 48; i++) { const t = (2 * Math.PI * i) / 48; P.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
  const fmt = (pts) => `M${pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")}Z`;
  if (!cut) return { d: fmt(P), lid: null };
  const xi = cx + inner * rx, xo = cx - inner * rx;
  const yi = cy + cut[0] * ry, yo = cy + cut[1] * ry;
  const lineY = (x) => yi + (yo - yi) * ((x - xi) / (xo - xi));
  const out = [], hits = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length];
    const dp = p[1] - lineY(p[0]), dq = q[1] - lineY(q[0]);
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) {
      const k = dp / (dp - dq);
      const h = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      out.push(h); hits.push(h);
    }
  }
  return { d: fmt(out), lid: hits.length === 2 ? hits : null };
}

function Eyes({ emotion, blinking, frame, phase, who, lookDown = 0, creepy = false }) {
  const arc = (d) => <path d={d} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />;
  if (blinking && emotion !== "relieved" && emotion !== "happy") {
    return <g>{[EYE_L, EYE_R].map(x => <path key={x} d={`M${x - 24} ${EYE_Y + 4} Q${x} ${EYE_Y + 14} ${x + 24} ${EYE_Y + 4}`} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />)}</g>;
  }
  if (emotion === "happy") return <g>{[EYE_L, EYE_R].map(x => <g key={x}>{arc(`M${x - 22} ${EYE_Y + 10} Q${x} ${EYE_Y - 20} ${x + 22} ${EYE_Y + 10}`)}</g>)}</g>;
  if (emotion === "relieved") return <g>{[EYE_L, EYE_R].map(x => <g key={x}>{arc(`M${x - 22} ${EYE_Y} Q${x} ${EYE_Y + 20} ${x + 22} ${EYE_Y}`)}</g>)}</g>;
  const [rx, ry, pr, drop, cut] = EYE_SHAPES[emotion] || EYE_SHAPES.neutral;
  // Scared pupils dart around; otherwise they look a little toward the facing side
  const dart = emotion === "scared" ? Math.sin(frame * 0.9 + phase) * 5 : 0;
  return (
    <g>
      {[EYE_L, EYE_R].map((x, i) => {
        const inner = i === 0 ? 1 : -1;
        const { d, lid } = eyeGeometry(x, EYE_Y, rx, ry, inner, cut);
        const id = `eye-${who}-${i}`;
        const px = x + 6 + dart + lookDown * 6, py = EYE_Y + drop + lookDown * 9;
        return (
          <g key={x}>
            <clipPath id={id}><path d={d} /></clipPath>
            <path d={d} fill="#fff" />
            <g clipPath={`url(#${id})`}>
              {creepy && <circle cx={px} cy={py} r={pr * 1.9} fill="#FF2A2A" opacity={0.35 + 0.2 * Math.sin(frame * 0.3)} />}
              <circle cx={px} cy={py} r={pr} fill={creepy ? "#D11414" : INK} />
              {emotion === "crying" && <ellipse cx={x} cy={EYE_Y + ry * 0.85} rx={rx} ry={ry * 0.5} fill="#8FD3FF" opacity="0.75" />}
            </g>
            <path d={d} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            {lid && <path d={`M${lid[0][0]} ${lid[0][1]} L${lid[1][0]} ${lid[1][1]}`} stroke={INK} strokeWidth="8" strokeLinecap="round" />}
          </g>
        );
      })}
    </g>
  );
}

function Brows({ emotion, lift }) {
  const [inner, outer] = BROW[emotion] || BROW.neutral;
  const y = EYE_Y - 60 + lift;
  const common = { stroke: INK, strokeWidth: emotion === "angry" ? 11 : 9, strokeLinecap: "round" };
  if (emotion === "smug") {
    return (
      <g>
        <line x1={EYE_L - 24} y1={y + 6} x2={EYE_L + 20} y2={y + 8} {...common} />
        <path d={`M${EYE_R - 20} ${y - 2} Q${EYE_R} ${y - 18} ${EYE_R + 24} ${y - 8}`} fill="none" {...common} />
      </g>
    );
  }
  return (
    <g>
      <line x1={EYE_L - 24} y1={y + outer} x2={EYE_L + 20} y2={y + inner} {...common} />
      <line x1={EYE_R - 20} y1={y + inner} x2={EYE_R + 24} y2={y + outer} {...common} />
    </g>
  );
}

const MX = 214, MY = 292;
function ClosedMouth({ emotion }) {
  const common = { fill: "none", stroke: INK, strokeWidth: 7, strokeLinecap: "round" };
  switch (emotion) {
    case "happy": return <path d={`M${MX - 26} ${MY - 6} Q${MX} ${MY + 22} ${MX + 26} ${MY - 6}`} {...common} />;
    case "relieved": return <path d={`M${MX - 22} ${MY - 2} Q${MX} ${MY + 14} ${MX + 22} ${MY - 2}`} {...common} />;
    case "worried": return <path d={`M${MX - 24} ${MY + 4} Q${MX - 12} ${MY - 4} ${MX} ${MY + 4} Q${MX + 12} ${MY + 12} ${MX + 24} ${MY + 4}`} {...common} />;
    case "surprised": return <ellipse cx={MX} cy={MY + 4} rx="11" ry="14" fill={MOUTH_C} stroke={INK} strokeWidth="6" />;
    case "smug": return <path d={`M${MX - 22} ${MY + 4} Q${MX + 6} ${MY + 10} ${MX + 28} ${MY - 12}`} {...common} />;
    case "angry": return <path d={`M${MX - 24} ${MY + 10} Q${MX} ${MY - 10} ${MX + 24} ${MY + 10}`} {...common} strokeWidth="9" />;
    case "crying": return <path d={`M${MX - 28} ${MY + 14} Q${MX - 14} ${MY - 6} ${MX} ${MY + 2} Q${MX + 14} ${MY - 6} ${MX + 28} ${MY + 14}`} {...common} />;
    case "scared": return (
      <g>
        <rect x={MX - 28} y={MY - 12} width="56" height="26" rx="9" fill="#fff" stroke={INK} strokeWidth="6" />
        <path d={`M${MX - 28} ${MY + 1} L${MX + 28} ${MY + 1} M${MX - 9} ${MY - 12} L${MX - 9} ${MY + 14} M${MX + 9} ${MY - 12} L${MX + 9} ${MY + 14}`} stroke={INK} strokeWidth="3" />
      </g>
    );
    default: return <path d={`M${MX - 20} ${MY + 2} L${MX + 20} ${MY + 2}`} {...common} />;
  }
}

function OpenMouth({ emotion, open }) {
  if (emotion === "happy" || emotion === "smug" || emotion === "relieved") {
    const depth = 14 + open * 28;
    return (
      <g>
        <path d={`M${MX - 26} ${MY - 6} Q${MX} ${MY - 2} ${MX + 26} ${MY - 6} Q${MX + 20} ${MY - 6 + depth} ${MX} ${MY - 4 + depth} Q${MX - 20} ${MY - 6 + depth} ${MX - 26} ${MY - 6} Z`}
          fill={MOUTH_C} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        <ellipse cx={MX} cy={MY - 8 + depth * 0.85} rx="13" ry={3 + open * 4} fill={TONGUE_C} />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={MX} cy={MY + 4} rx={18 - open * 3} ry={5 + open * 18} fill={MOUTH_C} stroke={INK} strokeWidth="6" />
      <ellipse cx={MX} cy={MY + 8 + open * 10} rx={9 - open * 2} ry={2 + open * 4} fill={TONGUE_C} />
    </g>
  );
}

// ---------- Things a character can hold ----------
// Drawn upright around the hand (0,0) in body units (a hand is ~32 wide). "carry" items hang below a fist.
const PAPER = (head, lines = "#9AA5AA") => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <rect x="-28" y="-44" width="56" height="74" rx="3" fill="#FFFDF5" />
    {head}
    {[-14, -4, 6, 16].map(y => <line key={y} x1="-18" x2="18" y1={y} y2={y} stroke={lines} strokeWidth="4" />)}
  </g>
);
export const HELD = {
  phone: (a) => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-19" y="-40" width="38" height="70" rx="8" fill="#23262D" />
      <circle cx="-8" cy="-30" r="4" fill="#3D4350" strokeWidth="2" />
      <rect x="-15" y="-36" width="5" height="60" rx="2" fill="#fff" opacity="0.1" stroke="none" />
      {/* screen light on the face side */}
      <path d="M19 -36 L60 -70 L60 20 L19 24 Z" fill="#9FE3FF" opacity="0.12" stroke="none" />
    </g>
  ),
  note: () => PAPER(<path d="M-28 -44 L0 -24 L28 -44" fill="none" />),
  photo: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-30" y="-42" width="60" height="70" rx="3" fill="#fff" />
      <rect x="-22" y="-34" width="44" height="42" fill="#9CD3F2" strokeWidth="3" />
      <circle cx="-8" cy="-18" r="7" fill="#F4C9A6" strokeWidth="3" /><circle cx="9" cy="-16" r="7" fill="#E8B48A" strokeWidth="3" />
    </g>
  ),
  bill: () => PAPER(<rect x="-28" y="-44" width="56" height="16" fill="#E53935" />),
  newspaper: () => PAPER(<rect x="-20" y="-38" width="40" height="12" fill="#2B2D33" strokeWidth="2" />, "#6B6B6B"),
  exam: () => PAPER(<text x="12" y="-24" fontSize="20" fontWeight="900" fill="#E53935" stroke="none" fontFamily="Arial Black, sans-serif">A+</text>),
  cash: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      {[10, 4, -2].map((dy, i) => <rect key={i} x="-36" y={-20 + dy} width="72" height="34" rx="4" fill={i === 2 ? "#7ED957" : "#5DBB3F"} />)}
      <rect x="-8" y="-22" width="16" height="34" fill="#E8D9A8" strokeWidth="3" />
    </g>
  ),
  bag: () => (
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
      <path d="M-16 6 L-16 -4 Q-16 -12 -8 -12 L8 -12 Q16 -12 16 -4 L16 6" fill="none" strokeWidth="7" />
      <rect x="-52" y="6" width="104" height="72" rx="8" fill="#3B2A22" />
      <line x1="-52" y1="30" x2="52" y2="30" />
      <rect x="-8" y="24" width="16" height="14" rx="3" fill="#C9A227" strokeWidth="3" />
    </g>
  ),
  bottle: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-8" y="-52" width="16" height="12" rx="3" fill="#3F8FD6" />
      <path d="M-14 -40 L14 -40 L18 -26 L18 34 Q18 38 14 38 L-14 38 Q-18 38 -18 34 L-18 -26 Z" fill="#CDEBFF" />
      <path d="M-17 -6 L17 -6 L17 34 L-17 34 Z" fill="#7FC8F2" stroke="none" />
    </g>
  ),
  pills: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-20" y="-30" width="40" height="58" rx="6" fill="#F2F2F2" />
      <rect x="-22" y="-44" width="44" height="16" rx="4" fill="#E53935" />
      <path d="M0 -14 L0 10 M-12 -2 L12 -2" stroke="#E53935" strokeWidth="6" />
    </g>
  ),
  key: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <circle cx="0" cy="-30" r="14" fill="#F2C14E" /><circle cx="0" cy="-30" r="5" fill="#fff" strokeWidth="3" />
      <path d="M-5 -16 L5 -16 L5 20 L14 20 L14 28 L5 28 L5 34 L-5 34 Z" fill="#F2C14E" />
    </g>
  ),
  gift: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-30" y="-36" width="60" height="56" fill="#E25B5B" />
      <rect x="-6" y="-36" width="12" height="56" fill="#FFE27A" strokeWidth="3" />
      <path d="M0 -36 Q-24 -60 -18 -40 Q-14 -34 0 -36 Q24 -60 18 -40 Q14 -34 0 -36" fill="#FFE27A" strokeWidth="3" />
    </g>
  ),
  coconut: () => (
    <g stroke={INK} strokeWidth="4">
      <circle cx="0" cy="-14" r="30" fill="#7A4A2A" />
      <circle cx="-8" cy="-22" r="4" fill={INK} /><circle cx="6" cy="-24" r="4" fill={INK} /><circle cx="-1" cy="-12" r="4" fill={INK} />
    </g>
  ),
  torch: (a) => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d={`M30 -10 L240 ${-70 + Math.sin(a * 3) * 10} L240 ${70 + Math.sin(a * 3) * 10} L30 10 Z`} fill="#FFF3B0" opacity="0.45" stroke="none" />
      <rect x="-30" y="-10" width="50" height="20" rx="6" fill="#3B3F45" />
      <path d="M20 -14 L32 -18 L32 18 L20 14 Z" fill="#5E6670" />
    </g>
  ),
  mic: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <rect x="-6" y="-6" width="12" height="40" rx="5" fill="#2B2D33" />
      <circle cx="0" cy="-20" r="16" fill="#9AA5AA" />
    </g>
  ),
  radio: (a) => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <line x1="18" y1="-30" x2="34" y2="-74" />
      <rect x="-34" y="-30" width="68" height="48" rx="8" fill="#4E5A4A" />
      <circle cx="-14" cy="-6" r="11" fill="#2B2D33" />
      <circle cx="18" cy="6" r="4" fill={Math.floor(a * 4) % 2 ? "#FF5252" : "#552222"} strokeWidth="2" />
    </g>
  ),
  trophy: () => (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d="M-24 -50 L24 -50 L20 -14 Q0 4 -20 -14 Z" fill="#F2C14E" />
      <rect x="-6" y="-4" width="12" height="16" fill="#E0A62E" />
      <rect x="-20" y="10" width="40" height="14" rx="3" fill="#8A5A3C" />
    </g>
  ),
};

// The fingers that wrap round a held thing, drawn on top of it (thumb on the near side)
function Grip({ style }) {
  return <circle cx={style === "carry" || style === "hug" ? 0 : -16} cy="0" r="14" fill={INK} />;
}

// A small dog held in the arms (head toward the facing side, tail wagging)
HELD.dog = (a) => {
  const wag = Math.sin(a * 14) * 14;
  return (
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d={`M-58 -6 Q${-80 - wag * 0.3} ${-30 - wag} ${-74 - wag * 0.4} -44`} fill="none" stroke="#B47A40" strokeWidth="9" strokeLinecap="round" />
      {[-40, -20, 18, 36].map((x, i) => <rect key={i} x={x - 7} y="8" width="14" height="34" rx="7" fill="#C98B4E" />)}
      <ellipse cx="-10" cy="-6" rx="56" ry="28" fill="#C98B4E" />
      <ellipse cx="-4" cy="2" rx="28" ry="14" fill="#F1D3A8" stroke="none" />
      <g transform={`rotate(${Math.sin(a * 2.5) * 5} 40 -30)`}>
        <ellipse cx="46" cy="-34" rx="30" ry="27" fill="#C98B4E" />
        <path d="M30 -56 Q14 -68 14 -36 Q22 -26 32 -40" fill="#8A5A2C" />
        <ellipse cx="72" cy="-24" rx="15" ry="11" fill="#F1D3A8" />
        <ellipse cx="84" cy="-28" rx="6" ry="5" fill={INK} />
        <circle cx="52" cy="-40" r="4.5" fill={INK} stroke="none" />
      </g>
    </g>
  );
};

HELD.cup = (a) => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M-22 -30 L22 -30 L18 26 Q0 32 -18 26 Z" fill="#F4F0E6" />
    <path d="M22 -18 Q40 -16 38 0 Q36 12 20 12" fill="none" strokeWidth="6" />
    {[0, 1].map(i => <path key={i} d={`M${-8 + i * 14} ${-40 - ((a * 30 + i * 10) % 20)} q8 -10 0 -20`} fill="none" stroke="#bbb" strokeWidth="4" />)}
  </g>
);
HELD.sandwich = () => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M-36 -10 Q0 -40 36 -10 L36 18 L-36 18 Z" fill="#E8C27A" />
    <path d="M-38 0 L38 0" stroke="#5DB65E" strokeWidth="8" />
    <path d="M-36 6 L36 6" stroke="#D9574F" strokeWidth="6" />
  </g>
);
HELD.notepad = (a) => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <rect x="-30" y="-44" width="60" height="78" rx="4" fill="#FFFDF5" />
    {[-30, -18, -6, 6].map((y, i) => <line key={y} x1="-20" x2={-20 + Math.min(40, Math.max(0, a * 30 - i * 30))} y1={y} y2={y} stroke="#2B5BA8" strokeWidth="4" />)}
    <line x1="18" y1="20" x2="44" y2="-24" stroke="#2B5BA8" strokeWidth="7" />
  </g>
);

// Arm angles [upper, forearm] for each way of holding something
const HOLD_ARMS = {
  hug: [8, 112],    // an animal held against the chest
  look: [16, 138],  // brought up in front of the chest, to look at it
  show: [68, 84],   // held out toward the other person
  carry: [5, 2],    // hanging at the side
};

// Two-bone leg: knee position for a hip and a foot (knee bends forward, toward the facing side)
const THIGH = 168, SHIN = 162;
function kneeFor(hx, hy, fx, fy) {
  const dx = fx - hx, dy = fy - hy;
  const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.5);
  const a = Math.atan2(dy, dx);
  const c = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d);
  const off = Math.acos(Math.max(-1, Math.min(1, c)));
  return [hx + THIGH * Math.cos(a - off), hy + THIGH * Math.sin(a - off)];
}

// Foot position in a walk / run cycle. p = 0..1 through one stride for this leg.
// Planted for 60% of the stride (sliding back under the body), then lifted and swung forward.
function footInStride(p, stride, liftH) {
  if (p < 0.6) { const k = p / 0.6; return [stride * (1 - 2 * k), 0]; }
  const k = (p - 0.6) / 0.4;
  const e = 0.5 - 0.5 * Math.cos(Math.PI * k);
  return [stride * (-1 + 2 * e), Math.sin(Math.PI * k) * liftH];
}


// ---------- Hiding places (body positions from the narration) ----------
// Things a character hides behind, drawn in front of them (character box: 400 x 900, floor at 858)
function Cover({ kind }) {
  const s = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" };
  switch (kind) {
    case "sofa": return (
      <g {...s}>
        <rect x="-90" y="560" width="580" height="300" rx="50" fill="#5E7FB8" />
        <rect x="-70" y="540" width="540" height="70" rx="35" fill="#6F90C9" />
        <line x1="110" y1="610" x2="110" y2="850" stroke="#4C6A9E" />
        <line x1="290" y1="610" x2="290" y2="850" stroke="#4C6A9E" />
      </g>
    );
    case "desk": return (
      <g {...s}>
        <rect x="-90" y="580" width="580" height="36" rx="8" fill="#A0693F" />
        <rect x="-70" y="616" width="540" height="244" fill="#8A5A3C" />
        <line x1="-70" y1="700" x2="470" y2="700" stroke="#6B4E3A" />
      </g>
    );
    case "car": return (
      <g {...s}>
        <path d="M-120 860 L-120 640 Q-110 590 -40 590 L460 590 Q520 600 520 660 L520 860 Z" fill="#3A3D45" />
        <circle cx="20" cy="840" r="56" fill={INK} /><circle cx="380" cy="840" r="56" fill={INK} />
        <circle cx="20" cy="840" r="22" fill="#9AA5AA" /><circle cx="380" cy="840" r="22" fill="#9AA5AA" />
        <line x1="200" y1="600" x2="200" y2="790" stroke="#2B2D33" />
      </g>
    );
    case "bush": return (
      <g {...s} fill="#4CA14F">
        <circle cx="20" cy="720" r="140" /><circle cx="200" cy="660" r="150" /><circle cx="380" cy="720" r="140" />
        <rect x="-110" y="720" width="620" height="140" stroke="none" />
      </g>
    );
    case "door": return (
      <g {...s}>
        <rect x="292" y="40" width="220" height="820" fill="#9A6B47" />
        <rect x="318" y="80" width="168" height="300" rx="6" fill="#8A5A3C" strokeWidth="4" />
        <rect x="318" y="430" width="168" height="380" rx="6" fill="#8A5A3C" strokeWidth="4" />
        <circle cx="312" cy="470" r="12" fill="#E8C35A" strokeWidth="4" />
      </g>
    );
    default: return (
      <g {...s}>
        <rect x="-40" y="590" width="480" height="270" fill="#B98A5C" />
        <line x1="-40" y1="680" x2="440" y2="680" />
        <line x1="-40" y1="770" x2="440" y2="770" />
      </g>
    );
  }
}

// What a character lies under: the object over them and the dark gap they peek out of
function Overhead({ kind, front }) {
  const s = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" };
  if (!front) return <rect x="-170" y="700" width="740" height="160" fill="#1A1620" opacity="0.88" />;
  if (kind === "car") return (
    <g {...s}>
      <path d="M-170 700 L-170 560 Q-150 500 -60 500 L470 500 Q560 510 570 580 L570 700 Z" fill="#3A3D45" />
      <circle cx="-90" cy="800" r="58" fill={INK} /><circle cx="490" cy="800" r="58" fill={INK} />
    </g>
  );
  if (kind === "table" || kind === "desk" || kind === "bench" || kind === "counter") return (
    <g {...s}>
      <rect x="-170" y="660" width="740" height="40" rx="8" fill="#A0693F" />
      <rect x="-150" y="700" width="30" height="160" fill="#8A5A3C" /><rect x="520" y="700" width="30" height="160" fill="#8A5A3C" />
    </g>
  );
  // bed: mattress, blanket hanging over the side, wooden frame and legs
  return (
    <g {...s}>
      <rect x="-170" y="560" width="740" height="110" rx="24" fill="#F2F2F2" />
      <path d="M-170 590 L570 590 L570 712 Q520 730 470 712 Q420 732 370 712 Q320 730 270 712 Q220 732 170 712 Q120 730 70 712 Q20 732 -30 712 Q-80 730 -130 712 L-170 712 Z" fill="#5B7DB1" />
      <rect x="-170" y="712" width="740" height="26" fill="#8A5A3C" />
      <rect x="-160" y="738" width="28" height="122" fill="#6B4E3A" /><rect x="532" y="738" width="28" height="122" fill="#6B4E3A" />
    </g>
  );
}

// Slim body layout (SVG units, 400 x 900, feet at ~850). The face artwork is drawn at its original
// size (head centre 200,210, radius 150) and scaled down onto the neck.
const HEAD_SCALE = 0.72;
const HEAD_Y = 150;
const SIT_DROP = 150; // how much lower the upper body sits when seated

function Limb({ points, color, width }) {
  const d = `M${points.map(p => p.join(" ")).join(" L")}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={width + 6} />
      <path d={d} stroke={color} strokeWidth={width} />
    </g>
  );
}

/**
 * @param {{who: string, frame: number, talk: number, emotion: string, hooded?: boolean, gesture?: number,
 *          pose?: string, prevPose?: string, poseK?: number, voice?: number|null, listening?: boolean, seated?: boolean, desk?: false|"wide"|"narrow"}} props
 *   talk: 0..1, how much the character is currently speaking (eased in/out at line edges)
 *   voice: loudness of the real audio this frame (0..1) - drives the mouth, eyebrows and gesture beats
 *   listening: someone else is talking - occasional small nods
 */
export function Character({ who, frame, talk, emotion, hooded = false, gesture = talk, pose = null, prevPose = null,
  poseK = 1, voice = null, listening = false, seated = false, desk = false, lookOverride = null,
  walk = 0, walkPhase = 0, since = 9, run = false, hold = null, holdStyle = "look", holdK = 0, position = null, posSince = 9 }) {
  // Body position from the narration: under:bed | behind:sofa | crouch | sitfloor | lie
  const [posKind, posObj] = String(position || "").split(":");
  // A series can tweak a character's look (skin, hair, clothes colours) without changing the design
  const look = lookOverride ? { ...LOOKS[who], ...lookOverride } : LOOKS[who];
  // Story-built characters: body size (a child is shorter, with a bigger head), build and hair style
  const size = look.size || 1;
  const headK = look.headScale || 1;
  const headScale = HEAD_SCALE * headK;
  const headY = HEAD_Y - (headK - 1) * 70;
  const bw = look.build === "broad" ? 12 : look.build === "slim" ? -6 : 0;
  const hairStyle = look.hairStyle ? HAIR_STYLES[look.hairStyle] || HAIR_STYLES.short : null;
  const hairFront = hairStyle ? hairStyle.front : look.hairPath;
  const phase = PHASE[who] || 0;
  const sleeve = hooded ? CLOAK : look.sleeve;
  const level = talk > 0.05 ? (voice ?? 0.5 + 0.3 * Math.sin(frame * 0.9 + phase)) : 0;

  // Calm, natural idle: a slow breath and a gentle weight shift - no bobbing
  let breath = Math.sin(frame / 38 + phase) * 2;
  // Fear: a small fast tremble on top of the weight shift
  const tremble = emotion === "scared" ? Math.sin(frame * 2.7 + phase) * 2.5 : 0;
  const shift = (seated ? 0 : Math.sin(frame / 90 + phase) * 5) + tremble;
  const crouching = posKind === "crouch" || posKind === "bend" || (posKind === "behind" && posObj !== "door");
  const onFloor = posKind === "sitfloor";
  const drop = seated ? SIT_DROP : posKind === "bend" ? 150 : crouching ? 230 : onFloor ? 320 : 0;

  // Body language when a new line starts for this character (since = seconds into it):
  // a hop of surprise, a step back in fear, leaning in when angry, slumping when crying or relieved
  const ease = (k) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, k)));
  const bump = since >= 0 && since < 0.4 ? Math.sin(Math.PI * (since / 0.4)) : 0;
  let lean = 0, hop = 0, step = 0, sink = 0;
  if (!seated) {
    if (emotion === "surprised") hop = bump * 34;
    if (emotion === "happy") hop = bump * 16;
    if (emotion === "scared") { lean = -4 * ease(since / 0.3); step = -24 * ease(since / 0.3); }
    if (emotion === "angry") { lean = 4 * ease(since / 0.3); step = 18 * ease(since / 0.3); }
    if (emotion === "crying") { lean = 3; sink = 6 + Math.sin(frame * 0.45 + phase) * 3; }
    if (emotion === "relieved") sink = 12 * Math.sin(Math.PI * Math.min(1, Math.max(0, since) / 0.9));
    if (emotion === "worried") lean = Math.sin(frame / 20 + phase) * 1.2;
    lean += look.stoop || 0; // elderly: a slight stoop
    if (posKind === "bend") lean += 18;
  }
  // Walking: legs and arms swing, the body bobs (walk = 0..1 how much, walkPhase advances with time)
  const swing = Math.sin(walkPhase) * walk;
  const walkBob = Math.abs(Math.cos(walkPhase)) * (run ? 16 : 8) * walk;
  hop += walkBob;
  lean += walk * (run ? 8 : 3);
  breath += sink;

  // Head: still most of the time; small emphasis on loud words, small nods while listening
  const emphasis = talk * level * Math.sin(frame * 0.18 + phase) * 3;
  const nodWave = Math.max(0, Math.sin(frame / 26 + phase * 3));
  const nod = listening ? Math.pow(nodWave, 12) * 7 : 0;
  // creepy characters twitch their head now and then; bending down tips the head toward the floor
  const twitch = look.creepy && (frame + (PHASE[who] || 0) * 20) % 67 < 4 ? (Math.floor(frame / 67) % 2 ? 26 : -22) : 0;
  const headTilt = emphasis + twitch + (posKind === "bend" ? 16 : 0) + ({ worried: -3, smug: 3, crying: -7, scared: -2, relieved: 5 }[emotion] || 0);

  // Mouth follows the real voice; otherwise a speech-like rhythm
  const open = talk <= 0.05 ? 0 : talk * Math.min(1, level * 1.25);

  // Blink for 4 frames every ~3-4 seconds; eyebrows lift on stressed words
  const [blinkPeriod, blinkOffset] = BLINK[who] || BLINK.A;
  const blinking = (frame + blinkOffset) % blinkPeriod < 4;
  const browLift = -level * talk * 10;

  // Pose: blend from the previous pose, then the front arm beats with the voice while talking
  const poseName = pose || (emotion === "worried" ? "worried" : "neutral");
  const P = POSES[poseName] || POSES.neutral;
  const Q = POSES[prevPose] || P;
  let backAngles = lerpArm(Q.back, P.back, poseK);
  let frontAngles = lerpArm(Q.front, P.front, poseK);
  if (walk > 0) {
    const arc = run ? 42 : 28, bend = run ? 80 : 16;
    backAngles = lerpArm(backAngles, [swing / Math.max(walk, 0.01) * arc, swing / Math.max(walk, 0.01) * arc + bend], walk);
    frontAngles = lerpArm(frontAngles, [-swing / Math.max(walk, 0.01) * arc, -swing / Math.max(walk, 0.01) * arc + bend], walk);
  }
  let frontHand = poseK < 0.5 ? (Q.hands || P.hands)[1] : P.hands[1];
  const backHand = poseK < 0.5 ? (Q.hands || P.hands)[0] : P.hands[0];
  if (!P.noGesture) {
    const target = [GESTURE[0] + level * 22 + Math.sin(frame * 0.12 + phase) * 6, GESTURE[1] + level * 15];
    const k = poseName === "point" ? gesture * 0.3 : gesture;
    frontAngles = lerpArm(frontAngles, target, k);
    if (k > 0.5 && poseName !== "point") frontHand = "open"; // explaining with an open hand
  }
  // Holding something: the front arm reaches for it and brings it up / holds it out / carries it
  const holding = hold && HELD[hold] && holdK > 0;
  if (holding) {
    // eating / drinking: the hand goes up to the mouth and back down again
    const bite = 0.5 + 0.5 * Math.sin(since * 2.4 - 1.2);
    const target = holdStyle === "mouth" ? lerpArm(HOLD_ARMS.look, [24, 172], bite)
      : HOLD_ARMS[holdStyle === "type" || holdStyle === "write" ? "look" : holdStyle] || HOLD_ARMS.look;
    // a little life in the held arm: it drifts as they breathe, and while walking a carried bag swings
    const drift = [Math.sin(frame / 30 + phase) * 2, Math.sin(frame / 24 + phase) * 3];
    const sw = holdStyle === "carry" ? -swing * 18 : 0;
    frontAngles = lerpArm(frontAngles, [target[0] + drift[0] + sw, target[1] + drift[1] + sw], holdK);
  }

  const shoulderY = 285 + drop + breath;
  const backShoulder = [152 - bw + shift, shoulderY];
  const frontShoulder = [248 + bw + shift, shoulderY];
  const skin = look.skin;
  const arm = ([sx, sy], angles, color, handType, held = null) => {
    const { ex, ey, hx, hy } = armPoints(sx, sy, angles);
    // Hand points along the forearm
    const angle = (Math.atan2(hx - ex, -(hy - ey)) * 180) / Math.PI;
    if (held) {
      // The object sits upright in the hand (slightly tilted toward the face when looked at),
      // grows in as the hand closes on it, and the fingers wrap over it
      const k = Math.min(1, Math.max(0, (holdK - 0.35) / 0.4));
      const tilt = holdStyle === "look" ? -12 : holdStyle === "show" ? 6
        : holdStyle === "type" ? -12 + Math.sin(frame * 1.7) * 3 // thumbs tapping
        : holdStyle === "write" ? -8 + Math.sin(frame * 0.9) * 2
        : holdStyle === "mouth" ? -10 - 30 * (0.5 + 0.5 * Math.sin(since * 2.4 - 1.2))
        : Math.sin(walkPhase) * walk * 10;
      return (
        <g>
          <Limb points={[[sx, sy], [ex, ey], [hx, hy]]} color={color} width={14} />
          {k < 1 && <Hand x={hx} y={hy} type="open" />}
          {k > 0 && (
            <g transform={`translate(${hx + (holdStyle === "carry" ? 0 : holdStyle === "hug" ? -6 : 10)} ${hy + (holdStyle === "carry" ? 6 : holdStyle === "hug" ? 8 : -10)}) rotate(${tilt}) scale(${0.55 + 0.45 * k})`} opacity={Math.min(1, k * 2)}>
              {HELD[held](since)}
              <Grip style={holdStyle} />
            </g>
          )}
        </g>
      );
    }
    return (
      <g>
        <Limb points={[[sx, sy], [ex, ey], [hx, hy]]} color={color} width={14} />
        <Hand x={hx} y={hy} type={handType} />
      </g>
    );
  };
  const backArmEl = arm(backShoulder, backAngles, hooded ? CLOAK : look.shirtDark, backHand);
  const frontArmEl = arm(frontShoulder, frontAngles, sleeve, frontHand, holding ? hold : null);
  const backPlace = P.headTop ? "head" : P.backOnTop ? "body" : "behind";

  // Legs: feet stay planted, hips carry the weight shift
  const hipY = 520 + drop;
  const hips = [[180 + shift, hipY], [220 + shift, hipY]];
  const legs = seated
    ? hips.map(([x, y], i) => [[x, y], [x + 120, y + 8], [x + 110 + i * 10, 845]])
    : crouching
    ? hips.map(([x, y], i) => { const foot = [x + 6 + i * 14, 845]; return [[x, y], kneeFor(x, y, foot[0], foot[1]), foot]; })
    : onFloor
    ? hips.map(([x, y], i) => [[x, y], [x + 70 + i * 10, y - 120], [x + 130 + i * 10, 845]])
    : [0, 1].map(i => {
        // Standing: feet planted. Walking / running: each foot plants, slides back under the body,
        // then lifts and swings forward; the knee follows from where the hip and foot are
        const standX = i === 0 ? 172 : 230;
        if (walk < 0.01) return [hips[i], [(i === 0 ? 176 : 226) + shift * 0.5, 690], [standX, 845]];
        const p = (((walkPhase / (2 * Math.PI)) + i * 0.5) % 1 + 1) % 1;
        const [ox, oy] = footInStride(p, run ? 100 : 64, run ? 70 : 36);
        const fx = standX * (1 - walk) + (hips[i][0] + ox) * walk;
        const fy = 845 - oy * walk;
        return [hips[i], kneeFor(hips[i][0], hips[i][1], fx, fy), [fx, fy]];
      });

  const headD = headPathD(who);
  const headInner = (
    <>
        {hairStyle?.back && <path d={hairStyle.back} fill={look.hair} stroke={INK} strokeWidth="7" strokeLinejoin="round" />}
        {look.bun && <circle cx="196" cy="54" r="52" fill={look.hair} stroke={INK} strokeWidth="7" />}
        {/* thick-thin outline: an ink copy shifted away from the light, then the head with a thin line */}
        <path d={headD} fill={INK} transform="translate(8 7)" />
        <path d={headD} fill={skin} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        {/* soft shadow crescent on the far side (the lit head shape, shifted toward the light, over the shade) */}
        <clipPath id={`hc-${who}`}><path d={headD} /></clipPath>
        <g clipPath={`url(#hc-${who})`}>
          <rect x="40" y="40" width="330" height="340" fill={mulC(skin, SH_SKIN)} />
          <path d={headD} fill={skin} transform="translate(-24 -18)" />
        </g>
        {emotion === "angry" && <ellipse cx="210" cy="200" rx="120" ry="60" fill="#ff2a1a" opacity={0.2 + 0.06 * Math.sin(frame * 0.3)} />}
        {/* fear drains the colour from the lower face (lighter on darker skin so it doesn't look grey) */}
        {emotion === "scared" && <ellipse cx="210" cy="276" rx="124" ry="70" fill="rgb(150,185,255)" opacity={parseInt(skin.slice(1, 3), 16) > 200 ? 0.14 : 0.07} />}
        {hairFront && <path d={hairFront} fill={look.hair} stroke={INK} strokeWidth="7" strokeLinejoin="round" />}
        {look.freckles && [[140, 262], [156, 274], [132, 280], [268, 262], [284, 274], [276, 284]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#B5653F" opacity="0.6" />)}
        {look.beard && (
          <path d="M66 232 Q76 392 210 394 Q344 392 352 232 Q336 292 294 318 Q210 340 128 318 Q86 292 66 232 Z" fill={look.hair} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        )}
        {look.cap && (
          <g stroke={INK} strokeWidth="7" strokeLinejoin="round">
            <path d="M56 170 Q62 34 200 32 Q338 34 344 170 Q200 142 56 170 Z" fill={look.cap} />
            <path d="M290 150 Q394 144 428 176 Q362 188 296 176 Z" fill={look.cap} />
            <path d="M200 34 L200 150" stroke="rgba(0,0,0,0.3)" strokeWidth="5" />
            <circle cx="200" cy="34" r="12" fill={look.cap} />
          </g>
        )}
        <g transform={`translate(0 ${browLift})`}><Brows emotion={emotion} lift={0} /></g>
        <Eyes emotion={emotion} blinking={blinking} frame={frame} phase={phase} who={who} lookDown={holding && (holdStyle === "look" || holdStyle === "type" || holdStyle === "write") ? holdK : posKind === "bend" ? 1 : 0} creepy={!!look.creepy} />
        {look.glasses && (
          <g fill="none" stroke={INK} strokeWidth="8">
            <circle cx={EYE_L} cy={EYE_Y} r="40" />
            <circle cx={EYE_R} cy={EYE_Y} r="40" />
            <path d={`M${EYE_L + 40} ${EYE_Y - 4} Q${(EYE_L + EYE_R) / 2} ${EYE_Y - 14} ${EYE_R - 40} ${EYE_Y - 4}`} />
            <path d={`M${EYE_L - 40} ${EYE_Y - 6} L62 ${EYE_Y - 14}`} />
          </g>
        )}
        {look.glasses && <ellipse cx={EYE_L - 14} cy={EYE_Y - 16} rx="10" ry="5" fill="#fff" opacity="0.4" transform={`rotate(-30 ${EYE_L - 14} ${EYE_Y - 16})`} />}
        {look.wrinkles && (
          <g stroke={INK} strokeWidth="5" strokeLinecap="round" opacity="0.4" fill="none">
            <path d="M120 230 Q112 240 120 252" />
            <path d="M318 230 Q326 240 318 252" />
            <path d="M160 120 Q210 110 260 120" />
          </g>
        )}
        {look.earrings && <circle cx="66" cy="262" r="13" fill="#F2C14E" stroke={INK} strokeWidth="5" />}
        {look.mustache && (
          <path d={`M${MX - 44} ${MY - 18} Q${MX - 20} ${MY - 38} ${MX} ${MY - 22} Q${MX + 20} ${MY - 38} ${MX + 44} ${MY - 18} Q${MX + 32} ${MY - 2} ${MX} ${MY - 10} Q${MX - 32} ${MY - 2} ${MX - 44} ${MY - 18} Z`}
            fill={look.hair} stroke={INK} strokeWidth="4" />
        )}
        {(emotion === "worried" || emotion === "scared") && (
          <path d="M318 112 Q338 146 330 162 Q318 178 304 162 Q298 146 318 112 Z" fill="#BFE6FF" stroke={INK} strokeWidth="5" />
        )}
        {emotion === "scared" && (
          <path transform={`translate(0 ${(frame * 2 + phase * 20) % 40})`} d="M96 132 Q110 158 104 172 Q94 184 84 172 Q80 158 96 132 Z" fill="#BFE6FF" stroke={INK} strokeWidth="5" />
        )}
        {emotion === "angry" && (
          // Throbbing cartoon anger mark
          <g transform={`translate(300 96) scale(${1 + 0.15 * Math.max(0, Math.sin(frame * 0.35))})`} stroke="#D32F2F" strokeWidth="9" strokeLinecap="round" fill="none">
            <path d="M-26 -8 Q-10 -6 -8 -26 M8 -26 Q10 -6 26 -8 M26 8 Q10 6 8 26 M-8 26 Q-10 6 -26 8" />
          </g>
        )}
        {emotion === "crying" && [EYE_L, EYE_R].map((x, i) => (
          // Tears: a stream down each cheek with drops sliding along it
          <g key={x}>
            <path d={`M${x + (i ? 10 : -10)} ${EYE_Y + 16} Q${x + (i ? 20 : -20)} ${EYE_Y + 70} ${x + (i ? 14 : -14)} ${EYE_Y + 124}`} fill="none" stroke="#7FD3FF" strokeWidth="14" strokeLinecap="round" opacity="0.85" />
            {[0, 1].map(k => {
              const p = ((frame * 0.04 + k * 0.5 + i * 0.25) % 1);
              return <ellipse key={k} cx={x + (i ? 10 + 10 * p : -10 - 10 * p)} cy={EYE_Y + 20 + p * 104} rx="9" ry="13" fill="#B8E6FF" stroke={INK} strokeWidth="3" opacity={1 - p * 0.6} />;
            })}
          </g>
        ))}
        {emotion === "relieved" && (() => {
          // "Phew": a little puff of breath drifting away
          const p = (frame % 60) / 60;
          return <ellipse cx={262 + p * 60} cy={300 - p * 30} rx={14 + p * 16} ry={10 + p * 10} fill="#fff" stroke={INK} strokeWidth="4" opacity={0.9 * (1 - p)} />;
        })()}
        {/* small mouths */}
        <g transform={`translate(${MX} ${MY}) scale(0.78) translate(${-MX} ${-MY})`}>
        {open > 0.08 ? <OpenMouth emotion={emotion} open={Math.min(1, open)} />
          : look.creepy && ["neutral", "happy", "smug", "angry"].includes(emotion) ? (
            // a smile that is too wide, with too many teeth
            <g>
              <path d={`M${MX - 70} ${MY - 14} Q${MX} ${MY + 46} ${MX + 70} ${MY - 14} Q${MX} ${MY + 18} ${MX - 70} ${MY - 14} Z`} fill="#fff" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
              {[-48, -28, -8, 12, 32, 52].map(dx => <line key={dx} x1={MX + dx} y1={MY - 4} x2={MX + dx} y2={MY + 18} stroke={INK} strokeWidth="3" />)}
            </g>
          ) : <ClosedMouth emotion={emotion} />}
        </g>
        {look.creepy && <ellipse cx="210" cy="230" rx="140" ry="150" fill="#8FA3B8" opacity="0.16" />}
        {hooded && (
          <g>
            <circle cx="200" cy="210" r="150" fill="rgba(0,0,0,0.55)" />
            <path d="M24 240 Q16 10 200 2 Q384 10 376 240 Q372 340 312 380 L300 250 Q298 96 200 92 Q102 96 100 250 L88 380 Q28 340 24 240 Z"
              fill={CLOAK} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          </g>
        )}
    </>
  );

  // Lying under a bed / table / car: only the head and hands peek out of the dark gap below it
  if (posKind === "peek") {
    return (
      <svg viewBox="0 0 400 900" width="100%" height="100%" style={{ overflow: "visible" }}>
        <g transform={`translate(200 ${760 + Math.sin(frame * 0.07) * 6}) rotate(${180 + Math.sin(frame * 0.05) * 6}) scale(${headScale * 1.15}) translate(-200 -210)`}>{headInner}</g>
        {[-120, 120].map(dx => <circle key={dx} cx={200 + dx} cy="600" r="20" fill={INK} />)}
      </svg>
    );
  }

  if (posKind === "under") {
    const heldEl = hold && HELD[hold] && holdK > 0 ? HELD[hold](since) : null;
    return (
      <svg viewBox="0 0 400 900" width="100%" height="100%" style={{ overflow: "visible" }}>
        <Overhead kind={posObj} front={false} />
        <g transform={`translate(${250 + Math.sin(frame / 40 + phase) * 2} ${800 + breath * 0.6})`}>
          {heldEl && <g transform="translate(118 24) scale(0.85)">{heldEl}</g>}
          {[-52, 52].map(dx => <circle key={dx} cx={dx} cy="62" r="17" fill={INK} />)}
          <g transform={`rotate(${headTilt * 0.5}) scale(${headScale * 0.92}) translate(-200 -210)`}>{headInner}</g>
        </g>
        <Overhead kind={posObj} front />
      </svg>
    );
  }

  const torsoTop = 262 + drop + breath;
  const tY = (y) => y + drop + breath; // shift torso details with the body
  const torsoH = hipY + 20 - torsoTop;

  return (
    <svg viewBox="0 0 400 900" width="100%" height="100%" style={{ overflow: "visible" }}>
      <g transform={size !== 1 ? `translate(200 858) scale(${size}) translate(-200 -858)` : undefined}>
      <ellipse cx={200 + step} cy="858" rx={110 - hop * 0.8} ry="16" fill="rgba(0,0,0,0.25)" />
      <g transform={posKind === "lie" ? `translate(0 ${250 * ease(posSince / 0.45)}) rotate(${-90 * ease(posSince / 0.45)} 200 540)` : `translate(${step} ${-hop}) rotate(${lean} 200 850)`}>
      {seated && (
        <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
          {/* office chair */}
          <rect x="112" y={330 + drop - 120} width="150" height="300" rx="40" fill="#C8682E" />
          <rect x="120" y={hipY - 10} width="210" height="44" rx="16" fill="#A9561F" />
          <rect x="196" y={hipY + 34} width="18" height={845 - hipY - 60} fill="#444" />
          <path d={`M140 845 L270 845`} strokeWidth="14" stroke="#333" />
        </g>
      )}
      {backPlace === "behind" && backArmEl}
      {/* legs or long skirt, then shoes */}
      {look.bottom === "skirt" && !seated ? (
        <g>
          <path d={`M${150 + shift} ${hipY - 30} L${250 + shift} ${hipY - 30} L282 840 L118 840 Z`} fill={look.pants} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
      ) : (
        legs.map((pts, i) => look.bottom === "shorts" && !hooded ? (
          <g key={i}>
            <Limb points={pts} color={skin} width={14} />
            <Limb points={[pts[0], [pts[0][0] + (pts[1][0] - pts[0][0]) * 0.75, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.75]]} color={look.pants} width={20} />
          </g>
        ) : <Limb key={i} points={pts} color={hooded ? CLOAK : look.pants} width={16} />)
      )}
      {legs.map((pts, i) => {
        const [fx, fy] = pts[pts.length - 1];
        return (
          <g key={i}>
            <path d={`M${fx - 22} ${fy + 14} Q${fx - 22} ${fy - 8} ${fx + 6} ${fy - 8} Q${fx + 46} ${fy - 6} ${fx + 48} ${fy + 14} Z`} fill={look.shoes} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d={`M${fx - 18} ${fy + 10} L${fx + 44} ${fy + 10}`} stroke="#fff" strokeOpacity="0.25" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      })}
      {/* torso */}
      <g transform={`translate(${shift} 0)`}>
        {(look.top === "hoodie" || look.top === "raincoat") && !hooded && (
          // hood lying behind the neck
          <path d={`M146 ${tY(278)} Q140 ${tY(232)} 200 ${tY(228)} Q260 ${tY(232)} 254 ${tY(278)} Z`} fill={look.shirtDark} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        )}
        {(() => {
          const tw = 116 + 2 * bw, th = look.top === "coat" || look.top === "raincoat" ? 700 - torsoTop : torsoH;
          const d = beanD(142 - bw, torsoTop, tw, th);
          return (
            <g>
              <path d={d} fill={INK} transform="translate(6 5)" />
              <path d={d} fill={look.shirt} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              <clipPath id={`tc-${who}`}><path d={d} /></clipPath>
              <g clipPath={`url(#tc-${who})`}>
                <rect x={120 - bw} y={torsoTop - 20} width={tw + 60} height={th + 60} fill={mulC(look.shirt, SH_CLOTH)} />
                <path d={d} fill={look.shirt} transform={`translate(${-tw * 0.28} -10)`} />
              </g>
            </g>
          );
        })()}
        {(look.top === "coat" || look.top === "raincoat") && (
          <g>
            <line x1="200" y1={tY(268)} x2="200" y2="700" stroke={INK} strokeWidth="4" />
            {[330, 400, 470, 540].map(y => <circle key={y} cx="212" cy={tY(y)} r="5" fill={look.shirtDark} stroke={INK} strokeWidth="2" />)}
            <path d={`M176 ${tY(264)} L200 ${tY(300)} L224 ${tY(264)}`} fill={look.shirtDark} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          </g>
        )}
        {look.top === "tee" && <path d={`M178 ${tY(264)} Q200 ${tY(292)} 222 ${tY(264)} Z`} fill={skin} stroke={INK} strokeWidth="4" strokeLinejoin="round" />}
        {look.top === "sweater" && (
          <g>
            <path d={`M176 ${tY(266)} Q200 ${tY(290)} 224 ${tY(266)}`} fill={skin} stroke={look.shirtDark} strokeWidth="9" />
            <rect x={146 - bw} y={hipY - 8} width={108 + 2 * bw} height="18" rx="8" fill={look.shirtDark} />
          </g>
        )}
        {look.tie && <path d={`M195 ${tY(276)} L205 ${tY(276)} L210 ${tY(350)} L200 ${tY(366)} L190 ${tY(350)} Z`} fill="#2B3A67" stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
        {/* cel shadow: back half of the torso */}
        {look.top === "hoodie" && (
          <g>
            <rect x="166" y={tY(436)} width="68" height="44" rx="12" fill={look.shirtDark} stroke={INK} strokeWidth="4" />
            <path d={`M188 ${tY(272)} Q184 ${tY(310)} 186 ${tY(344)} M212 ${tY(272)} Q216 ${tY(310)} 214 ${tY(344)}`} fill="none" stroke={look.strings || "#fff"} strokeWidth="5" strokeLinecap="round" />
            <circle cx="186" cy={tY(348)} r="4" fill={look.strings || "#fff"} />
            <circle cx="214" cy={tY(348)} r="4" fill={look.strings || "#fff"} />
          </g>
        )}
        {look.top === "shirt" && (
          <g>
            <path d={`M176 ${tY(264)} L200 ${tY(300)} L224 ${tY(264)}`} fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            {[340, 385, 430].map(y => <circle key={y} cx="206" cy={tY(y)} r="5" fill={look.shirtDark} />)}
          </g>
        )}
        {look.top === "shawl" && (
          <g>
            <path d={`M136 ${tY(290)} Q200 ${tY(345)} 264 ${tY(290)} L270 ${tY(372)} Q200 ${tY(412)} 130 ${tY(372)} Z`} fill={look.shawl} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <circle cx="200" cy={tY(336)} r="9" fill="#E8C35A" stroke={INK} strokeWidth="3" />
          </g>
        )}
        {look.top === "overalls" && (
          <g>
            <rect x="158" y={tY(330)} width="84" height={hipY + 10 - tY(330)} rx="16" fill={look.overalls} stroke={INK} strokeWidth="4" />
            <line x1="166" y1={tY(336)} x2="154" y2={tY(272)} stroke={look.overalls} strokeWidth="12" strokeLinecap="round" />
            <line x1="234" y1={tY(336)} x2="246" y2={tY(272)} stroke={look.overalls} strokeWidth="12" strokeLinecap="round" />
            <circle cx="168" cy={tY(342)} r="6" fill="#E8C35A" />
            <circle cx="232" cy={tY(342)} r="6" fill="#E8C35A" />
          </g>
        )}
        {look.top === "jacket" && (
          <g>
            <path d={`M184 ${tY(264)} L200 ${tY(470)} L216 ${tY(264)} Z`} fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M184 ${tY(264)} L168 ${tY(320)} L198 ${tY(360)} Z`} fill={look.shirtDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M216 ${tY(264)} L232 ${tY(320)} L202 ${tY(360)} Z`} fill={look.shirtDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          </g>
        )}
        {look.top === "suit" && (
          <g>
            <path d={`M180 ${tY(264)} L200 ${tY(360)} L220 ${tY(264)} Z`} fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M195 ${tY(274)} L205 ${tY(274)} L210 ${tY(340)} L200 ${tY(362)} L190 ${tY(340)} Z`} fill="#C0392B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M180 ${tY(264)} L164 ${tY(330)} L196 ${tY(380)} Z`} fill={look.shirtDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d={`M220 ${tY(264)} L236 ${tY(330)} L204 ${tY(380)} Z`} fill={look.shirtDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="200" cy={tY(420)} r="5" fill={INK} />
          </g>
        )}
        {hooded && (
          <path d={`M138 ${torsoTop} L262 ${torsoTop} L292 860 L108 860 Z`} fill={CLOAK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        )}
      </g>
      {desk && (
        <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
          {/* laptop (screen facing away) + desk */}
          <path d="M250 560 L360 560 L372 610 L238 610 Z" fill="#B8BEC6" />
          <rect x={desk === "wide" ? -260 : -10} y="606" width={desk === "wide" ? 920 : 420} height="34" rx="6" fill="#8C5E36" />
          <rect x={desk === "wide" ? -240 : 0} y="640" width={desk === "wide" ? 880 : 400} height="270" fill="#6E4628" />
          <line x1={desk === "wide" ? -240 : 0} y1="700" x2={desk === "wide" ? 640 : 400} y2="700" stroke="#5A3920" strokeWidth="5" />
        </g>
      )}
      {backPlace === "body" && backArmEl}
      {frontArmEl}
      {/* neck + head */}
      <rect x={191 + shift} y={headY + 70 + drop + breath} width="18" height={56 + (HEAD_Y - headY)} fill={skin} stroke={INK} strokeWidth="5" />
      <g transform={`translate(${200 + shift} ${headY + drop + breath + nod}) rotate(${headTilt}) scale(${headScale}) translate(-200 -210)`}>
        {headInner}
      </g>
      {backPlace === "head" && backArmEl}
      </g>
      {posKind === "behind" && <Cover kind={posObj} />}
      </g>
    </svg>
  );
}
