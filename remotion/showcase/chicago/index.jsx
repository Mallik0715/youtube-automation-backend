// Showcase short: "The City That Jacked Itself Up" (raising Chicago, 1850s-1860s).
// Narration: python scripts/showcase/tts.py remotion/showcase/chicago/script.json assets/showcase/chicago remotion/showcase/chicago/timing.json
// World (1 unit ~ 1 m): a muddy street runs along x (centre z = 0); the brick hotel stands on its north side
// (front at z = -11); Lake Michigan lies east (+x). New street level = RAISE above the old one.
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon, Check } from "../common/cards";
import { Sky, Clouds, Lit, Water, std, glow, texMat, paint, speckle, bx, cy, Arrow, Puffs, Labels, Cast, skyOf, windowsMat, brickMat, woodMat, signMat, Tree } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  jacked: W("hook", "jacked"),
  inside: W("inside", "inside"),
  y1850: W("swamp", "1850s"),
  swampy: W("swamp", "swampy"),
  lake: W("swamp", "michigan"),
  mud: W("mud", "mud"),
  sewers: W("mud", "sewers"),
  raise: W("raise", "raise"),
  feet: W("raise", "feet"),
  tearing: W("lift", "tearing"),
  lifted: W("lift", "lifted"),
  hundreds: W("jacks", "hundreds"),
  underneath: W("jacks", "underneath"),
  signal: W("turn", "signal"),
  once: W("turn", "once"),
  tiny: W("turn", "tiny"),
  hotels: W("hotel", "hotels"),
  guests: W("hotel", "guests"),
  pullman: W("pullman", "pullman"),
  sleeping: W("cars", "sleeping"),
  newStreets: W("sewers", "streets"),
  sewers2: W("sewers", "sewers"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

export const RAISE = 2.4;
// ------------------------------------------------------------------ the lift
/** the turn signals: every 0.72 s through the turn beat, each a quarter turn and a small step up */
const SIGNALS = (() => {
  const out = [];
  for (let s = K.signal + 0.1; s < B.turn.end - 0.2; s += 0.72) out.push(s);
  return out;
})();
const turnsAt = (t) => {
  let n = 0;
  for (const s of SIGNALS) n += ramp(t, s, s + 0.28);
  return n + (t > B.hotel.start ? (t - B.hotel.start) * 1.2 : 0);
};
/** how high the hotel has been lifted (m) */
export function liftAt(t) {
  if (t < B.swamp.start) return lerp(0.7, 1.35, ramp(t, 0.1, B.swamp.start, (x) => x)); // flash-forward
  if (t < B.lift.start) return 0;
  if (t < B.jacks.start) return lerp(0, 0.75, ramp(t, K.lifted - 0.3, B.jacks.start, easeInOut));
  if (t < B.turn.start) return 0.75;
  if (t < B.hotel.start) return 0.75 + 0.11 * Math.min(SIGNALS.length, turnsAt(t));
  return Math.min(RAISE, 0.75 + 0.11 * SIGNALS.length + ramp(t, B.hotel.start, B.sewers.start, (x) => x) * (RAISE - 0.75 - 0.11 * SIGNALS.length));
}
/** neighbours go up through the lift beat and are done before the hotel */
const neighbourLift = (t, i) => (t < B.lift.start ? 0 : RAISE * ramp(t, B.lift.start + 0.3 + i * 0.25, B.hotel.start + i * 0.3, easeInOut));
/** the glowing "new street level" plan, then the real fill over the sewer */
const ghostAt = (t) => (t < B.raise.start || t >= B.jacks.start ? 0 : ramp(t, K.raise - 0.2, K.raise + 0.5));
const fillAt = (t) => (t < B.sewers.start ? 0 : ramp(t, B.sewers.start + 0.6, K.sewers2 + 0.2, easeOut));
const pipeAt = (t) => (t < B.sewers.start ? 0 : ramp(t, B.sewers.start, B.sewers.start + 0.5, backOut));
const newStreet = (t) => t >= B.sewers.start;

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.4, golden: 0.6 };
  if (t >= B.cars.start && t < B.sewers.start) return { sunAngle: 0.55, golden: 0.35 };
  return { sunAngle: 0.9 };
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const guests = (y) => [
  { who: "lady", at: [-3.2, y, -10.2], emotion: "happy", wave: 1 },
  { who: "victorian", at: [-0.6, y, -10.3], emotion: "surprised" },
  { who: "tourist", at: [2.2, y, -10.2], emotion: "happy", wave: 1 },
];
shot(0, { fov: 50, a: { pos: [-15, 1.1, 3], look: [-5, 5, -13] }, b: { pos: [-13.5, 1.0, 2], look: [-5, 5.5, -13] }, shake: [0.3, 2.8], shakeAmp: 0.06, dust: true, guests: true,
  cast: [{ who: "worker", at: [-10.4, 0, -9.8] }, { who: "worker2", at: [-7.6, 0, -9.8] }] });
shot(B.inside.start, { fov: 42, a: { pos: [3.5, 5.6, -1.5], look: [-0.5, 5.6, -11] }, b: { pos: [2.8, 5.8, -2.6], look: [-0.5, 5.8, -11] }, guests: true });
shot(B.swamp.start, { fov: 48, fog: [500, 2600], a: { pos: [-260, 80, 170], look: [60, 0, -10] }, b: { pos: [-150, 42, 100], look: [40, 2, -10] },
  labels: [{ key: "chicago", from: K.y1850 }, { key: "lake", from: K.lake - 0.4 }] });
shot(B.mud.start, { fov: 46, a: { pos: [21, 2.8, 15], look: [6.5, 1, 0.5] }, b: { pos: [19, 2.5, 13], look: [6.5, 1, 0.5] },
  cast: [{ who: "builder2", at: [9.6, -0.35, 2.2], emotion: "worried" }, { who: "worker2", at: [5, -0.3, 3.2], emotion: "surprised" }] });
shot(B.raise.start, { fov: 48, a: { pos: [34, 9, 28], look: [0, 1.5, -6] }, b: { pos: [30, 8, 24], look: [0, 1.8, -6] }, measure: true, labels: [{ key: "level", from: K.raise + 0.2 }] });
shot(B.lift.start, { fov: 50, a: { pos: [0, 4, 34], look: [0, 7, -18] }, b: { pos: [0, 5, 28], look: [0, 7.5, -18] } });
shot(B.jacks.start, { fov: 50, under: true, a: { pos: [-8.4, 0.95, -6.8], look: [-10.0, 0.5, -12] }, b: { pos: [-8.6, 0.85, -7.4], look: [-10.0, 0.5, -12] }, labels: [{ key: "jack", from: K.hundreds }],
  cast: [{ who: "worker", at: [-11.7, 0, -10.0] }] });
shot(B.turn.start, { fov: 46, under: true, a: { pos: [-17, 2.6, -2], look: [-9.5, 1.2, -11.6] }, b: { pos: [-16, 2.4, -3], look: [-9.5, 1.2, -11.6] },
  cast: [{ who: "worker", at: [-12.6, 0, -10.1] }, { who: "builder", at: [-10.0, 0, -10.1] }, { who: "worker2", at: [-7.4, 0, -10.1] }] });
shot(B.hotel.start, { fov: 46, a: { pos: [12, 4.5, 18], look: [0, 7, -14] }, b: { pos: [10, 4.8, 15], look: [0, 7.5, -14] }, guests: true, labels: [{ key: "hotel", from: K.hotels }],
  cast: [{ who: "worker", at: [6, 0, -9.6] }, { who: "builder", at: [-6, 0, -9.6] }] });
shot(B.pullman.start, { fov: 40, a: { pos: [4.4, 2.1, 1.4], look: [3, 1.6, -6] }, b: { pos: [4.1, 1.9, 0.2], look: [3, 1.6, -6] },
  cast: [{ who: "victorian", at: [3, 0, -6], emotion: "smug" }] });
shot(B.cars.start, { fov: 44, a: { pos: [30, 3, 92], look: [0, 2.5, 66] }, b: { pos: [26, 3, 88], look: [-4, 2.5, 66] }, train: true });
shot(B.sewers.start, { fov: 46, a: { pos: [16, 4, 12], look: [0, 1.0, -1] }, b: { pos: [13, 3.4, 10], look: [0, 1.1, -1] }, cut: true, labels: [{ key: "sewer", from: B.sewers.start + 0.5 }, { key: "street", from: K.newStreets }] });
shot(B.cta.start, { fov: 46, orbit: { center: [0, 0, -10], r: 46, h: 15, a0: 0.55, a1: 0.05 }, look: [0, 7, -12] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  chicago: { text: "CHICAGO", at: [-10, 40, -20], to: [0, 10, -20], accent: "#ff4d3a" },
  lake: { text: "LAKE MICHIGAN", at: [70, 36, -60], to: [150, 0, -60], accent: "#2b82e4" },
  level: { text: "NEW STREET LEVEL", at: [-6, 7.5, 4], to: [-6, RAISE, 0], accent: "#f59e0b" },
  jack: { text: "JACKSCREW", at: [-11.4, 2.7, -9.6], to: [-10.4, 0.6, -11.7], accent: "#ff4d3a" },
  hotel: { text: "BRICK HOTEL", at: [16, 22, -4], to: [8, 16, -11], accent: "#f59e0b" },
  sewer: { text: "SEWER", at: [6, 4.2, 3], to: [4, 1.0, 0], accent: "#2b82e4" },
  street: { text: "NEW STREET", at: [-4, 5.5, 2], to: [-4, RAISE + 0.1, -3], accent: "#f59e0b" },
};

// ------------------------------------------------------------------ materials
const mudMat = () => texMat("mud", 256, 256, (g, w, h) => {
  g.fillStyle = "#6b4a2b"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 1800, ["#5a3d22", "#7d5a36", "#4a321c"], 4);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "rgba(120,140,150,0.45)";
    g.beginPath(); g.ellipse(hash(i) * w, hash(i + 5) * h, 10 + hash(i + 2) * 22, 5 + hash(i + 3) * 8, 0, 0, Math.PI * 2); g.fill();
  }
}, { roughness: 0.55, metalness: 0.05 }, [24, 4]);
const prairieMat = () => texMat("prairie", 256, 256, (g, w, h) => {
  g.fillStyle = "#8a9a55"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 2400, ["#7b8a49", "#9aa865", "#6d7c40", "#a39a5a"], 3);
}, { roughness: 1 }, [60, 60]);
const cobbleMat = () => texMat("cobble", 256, 256, (g, w, h) => {
  g.fillStyle = "#7d776d"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < w; x += 16) {
    g.fillStyle = `hsl(35, 8%, ${38 + hash(x * 3 + y) * 18}%)`;
    g.beginPath(); g.ellipse(x + 8, y + 8, 7, 6.5, 0, 0, Math.PI * 2); g.fill();
  }
}, { roughness: 0.9 }, [30, 4]);
const earthCut = () => texMat("earthcut", 256, 256, (g, w, h) => {
  const bands = ["#8a6a45", "#7a5c3a", "#94744d", "#6d5033"];
  for (let i = 0; i < 8; i++) { g.fillStyle = bands[i % 4]; g.fillRect(0, (i * h) / 8, w, h / 8 + 1); }
  speckle(g, w, h, 1400, ["#5a4128", "#a88a60", "#3f2d1b"], 3);
}, { roughness: 1 }, [20, 1]);
const timberMat = () => texMat("crib", 128, 128, (g, w, h) => {
  g.fillStyle = "#5a3f26"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) { g.fillStyle = y % 32 ? "#6e4d2e" : "#4d3520"; g.fillRect(0, y + 1, w, 14); }
}, { roughness: 1 }, [4, 1]);

// ------------------------------------------------------------------ buildings
function Hotel({ t }) {
  const y = liftAt(t);
  const wall = windowsMat("hotel", { wall: "#9c4a32", glass: "#273746", frame: "#efe3cc", cols: 4, rows: 2, gap: 0.42, repeat: [4, 2.5] });
  const stone = std("#e6dcc8", { roughness: 0.8 });
  const sign = signMat("HOTEL", { bg: "#1d3b2a", fg: "#f4e3b5", border: "#d9b45a" });
  const turn = turnsAt(t) * (Math.PI / 2);
  const showJacks = y > 0.05;
  const iron = std("#6b7280", { roughness: 0.5, metalness: 0.3 });
  const thread = std("#d1d5db", { roughness: 0.35, metalness: 0.4 });
  const handle = std("#c08a50", { roughness: 0.7 });
  return (
    <group>
      <group position={[0, y, 0]}>
        {bx([28, 18, 20], [0, 9, -21], wall)}
        {bx([28.8, 1.0, 20.8], [0, 18.3, -21], stone)}
        {bx([29.6, 0.6, 21.6], [0, 18.9, -21], stone)}
        {bx([28.4, 0.6, 20.4], [0, 0.3, -21], stone)}
        {/* porch roof / balcony over the entrance */}
        {bx([10, 0.4, 2.6], [0, 4.0, -9.7], stone)}
        {[-4.6, -1.5, 1.5, 4.6].map((x) => cy(0.18, 0.18, 3.8, [x, 1.9, -8.7], stone, 10, { key: x }))}
        {bx([3.2, 3.4, 0.2], [0, 1.7, -10.95], std("#3b2414", { roughness: 0.8 }))}
        <mesh position={[0, 15.6, -10.85]} material={sign}><planeGeometry args={[9, 2.25]} /></mesh>
        {/* balcony rail */}
        {bx([10, 0.12, 0.12], [0, 5.0, -8.5], std("#1f1f1f"))}
        {Array.from({ length: 11 }, (_, i) => bx([0.08, 1, 0.08], [-5 + i, 4.6, -8.5], std("#1f1f1f"), { key: i }))}
      </group>
      {/* timber cribbing + jackscrews in the gap */}
      {showJacks && (
        <group>
          {bx([27, y, 11], [0, y / 2, -21.5], timberMat())}
          {[-11.7, -13.8].map((z, r) => Array.from({ length: 21 }, (_, i) => {
            const x = -13 + i * 1.3;
            return (
              <group key={`${r}-${i}`} position={[x, 0, z]}>
                {cy(0.26, 0.32, 0.4, [0, 0.2, 0], iron, 10)}
                {cy(0.09, 0.09, Math.max(0.05, y - 0.55), [0, 0.4 + Math.max(0.05, y - 0.55) / 2, 0], thread, 8)}
                <group position={[0, Math.max(0.5, y - 0.2), 0]} rotation={[0, turn + i * 0.3, 0]}>
                  {cy(0.2, 0.2, 0.3, [0, 0, 0], iron, 10)}
                  {bx([1.5, 0.11, 0.11], [0, 0, 0], handle)}
                </group>
              </group>
            );
          }))}
        </group>
      )}
    </group>
  );
}

const SHOPS = [
  { x: -24, w: 16, h: 11, c: "#c9a46a", sign: "DRY GOODS" },
  { x: 24, w: 16, h: 12, c: "#7f9fb0", sign: "SALOON" },
  { x: -44, w: 20, h: 9, c: "#b56a4a", sign: "BANK" },
  { x: 44, w: 18, h: 10, c: "#d8c9a0", sign: "HARDWARE" },
];
function Shops({ t }) {
  return SHOPS.map((s, i) => {
    const y = neighbourLift(t, i);
    const wall = windowsMat(`shop${i}`, { wall: s.c, glass: "#2c3a48", frame: "#f4efe4", cols: 3, rows: 2, gap: 0.45, repeat: [Math.round(s.w / 6), s.h / 7] });
    return (
      <group key={i}>
        <group position={[s.x, y, 0]}>
          {bx([s.w, s.h, 16], [0, s.h / 2, -19], wall)}
          {bx([s.w + 0.6, 0.8, 16.6], [0, s.h + 0.4, -19], std("#efe6d2"))}
          {bx([s.w - 1, 0.2, 2.4], [0, 3.6, -9.8], std(i % 2 ? "#b8382c" : "#2b6b4a"), { rotation: [0.25, 0, 0] })}
          <mesh position={[0, s.h - 1.6, -10.95]} material={signMat(s.sign, { bg: "#f2e8d0", fg: "#3b2414", font: "900 64px Georgia, serif" })}><planeGeometry args={[Math.min(10, s.w - 2), 2]} /></mesh>
        </group>
        {y > 0.05 && bx([s.w - 1, y, 15], [s.x, y / 2, -19.2], timberMat())}
      </group>
    );
  });
}

/** small timber houses across the flat ground, plus a church steeple */
const HOUSES = (() => {
  const out = [];
  for (let i = 0; i < 90; i++) {
    const x = -260 + hash(i * 3.1) * 360, z = -200 + hash(i * 5.7) * 360;
    if (Math.abs(z) < 40 && Math.abs(x) < 80) continue;
    if (Math.abs(z - 66) < 10) continue; // the railway
    out.push({ x, z, w: 6 + hash(i) * 6, d: 6 + hash(i + 1) * 6, h: 4 + hash(i + 2) * 5, c: ["#c9a46a", "#a87a52", "#d8c9a0", "#9c6a46", "#b9b0a0"][i % 5], r: hash(i + 9) * 0.6 });
  }
  return out;
})();
function Town() {
  const roof = std("#5b4636", { roughness: 0.9, flatShading: true });
  return (
    <group>
      {HOUSES.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.r, 0]}>
          {bx([h.w, h.h, h.d], [0, h.h / 2, 0], std(h.c, { roughness: 0.9 }))}
          <mesh position={[0, h.h + 1.4, 0]} rotation={[0, Math.PI / 4, 0]} material={roof} castShadow scale={[h.w * 0.74, 1, h.d * 0.74]}><coneGeometry args={[1, 2.8, 4]} /></mesh>
        </group>
      ))}
      <group position={[-60, 0, -70]}>
        {bx([10, 12, 18], [0, 6, 0], std("#e6dcc8"))}
        {bx([4, 22, 4], [0, 11, 10], std("#e6dcc8"))}
        <mesh position={[0, 26, 10]} rotation={[0, Math.PI / 4, 0]} material={roof} castShadow><coneGeometry args={[3, 8, 4]} /></mesh>
      </group>
      {[[-30, 40], [-80, 30], [50, 45], [90, -60], [-120, -30], [30, -60]].map(([x, z], i) => <Tree key={i} at={[x, 0, z]} s={1.6 + hash(i) * 0.6} />)}
    </group>
  );
}

/** the wagon stuck in the mud */
function Wagon() {
  const wood = woodMat([1, 1], "#8a5a33");
  const wheel = std("#4a3320", { roughness: 0.9 });
  return (
    <group position={[7, -0.35, 1]} rotation={[0, 0.25, 0.06]}>
      {bx([4.2, 1.1, 2.2], [0, 1.4, 0], wood)}
      {bx([4.2, 0.8, 0.15], [0, 2.3, 1.05], wood)}
      {bx([4.2, 0.8, 0.15], [0, 2.3, -1.05], wood)}
      {[[-1.4, 1.2], [1.4, 1.2], [-1.4, -1.2], [1.4, -1.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.75, z]} rotation={[Math.PI / 2, 0, 0]} material={wheel} castShadow><cylinderGeometry args={[0.85, 0.85, 0.15, 16]} /></mesh>
      ))}
      {bx([2.6, 0.12, 0.12], [3.2, 1.0, 0], wood)}
    </group>
  );
}

/** sidewalk boards at the old level; cobbles + kerb at the new one */
function Street({ t }) {
  const plank = woodMat([12, 1], "#8a6a45");
  const fresh = newStreet(t);
  const f = fillAt(t);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={mudMat()} receiveShadow><planeGeometry args={[220, 22]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={prairieMat()} receiveShadow><planeGeometry args={[900, 900]} /></mesh>
      {!fresh && [-9.6, 9.6].map((z) => bx([110, 0.25, 2.8], [0, 0.12, z], plank, { key: z }))}
      {fresh && (
        <group>
          {/* fill: the back half (z<0) is solid, the front half rises as a cut-away showing the sewer */}
          <mesh position={[0, (RAISE * f) / 2, -5.5]} material={earthCut()} castShadow receiveShadow><boxGeometry args={[110, RAISE * f, 11]} /></mesh>
          <mesh position={[0, RAISE * f + 0.06, -5.5]} material={cobbleMat()} receiveShadow><boxGeometry args={[110, 0.12, 11]} /></mesh>
          {bx([110, 0.3, 2.8], [0, RAISE * f + 0.15, -9.6], std("#bdb6a8"))}
        </group>
      )}
    </group>
  );
}

/** the brick sewer laid on the old street, water flowing toward the lake */
function Sewer({ t }) {
  const k = pipeAt(t);
  if (k <= 0) return null;
  const brick = brickMat([30, 2], "#a0533a");
  return (
    <group>
      <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} scale={[k, 1, k]} material={brick} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 0.95, 110, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} scale={[k, 1, k]} material={std("#2a1a10", { side: THREE.BackSide })}>
        <cylinderGeometry args={[0.93, 0.93, 110, 24, 1, true]} />
      </mesh>
      {k > 0.9 && Array.from({ length: 6 }, (_, i) => {
        const x = ((t * 6 + i * 6) % 36) - 18;
        return <Arrow key={i} a={[x, 0.6, 0.9]} b={[x + 3.2, 0.6, 0.9]} k={1} color={[0.3, 1.2, 3.2]} r={0.12} />;
      })}
    </group>
  );
}

function Ghost({ t, shot }) {
  const k = ghostAt(t);
  if (k <= 0) return null;
  const m = glow(2.2, 1.6, 0.25, { transparent: true, opacity: 0.32 * k, side: THREE.DoubleSide, depthWrite: false });
  return (
    <group userData={{ noink: true }}>
      <mesh position={[0, RAISE * k, -1]} rotation={[-Math.PI / 2, 0, 0]} material={m}><planeGeometry args={[110, 22]} /></mesh>
      {shot.measure && (
        <group>
          <Arrow a={[10, 0.1, -6]} b={[10, RAISE * k, -6]} k={k} color={[3, 2, 0.3]} r={0.12} />
          <Arrow a={[10, RAISE * k, -6]} b={[10, 0.1, -6]} k={k} color={[3, 2, 0.3]} r={0.12} />
        </group>
      )}
    </group>
  );
}

/** Pullman sleeping car rolling past on its own railway */
function Train({ t, shot }) {
  if (!shot.train) return null;
  const x = lerp(-60, 18, ramp(t, B.cars.start - 0.4, B.cars.end + 0.3, (k) => easeOut(k)));
  const body = windowsMat("pullman", { wall: "#3f5f3a", glass: "#f6d98c", frame: "#d9b45a", cols: 6, rows: 1, gap: 0.5, repeat: [4, 1] });
  const trim = std("#d9b45a", { metalness: 0.4, roughness: 0.4 });
  const dark = std("#1d1f22", { roughness: 0.6 });
  return (
    <group>
      {[-0.75, 0.75].map((z) => bx([400, 0.15, 0.15], [0, 0.35, 66 + z], std("#5a5f66", { metalness: 0.6, roughness: 0.4 }), { key: z }))}
      {Array.from({ length: 120 }, (_, i) => bx([0.3, 0.15, 2.4], [-200 + i * 3.4, 0.15, 66], std("#5b4130"), { key: i }))}
      <group position={[x, 0.5, 66]}>
        {bx([22, 3.4, 3.2], [0, 2.5, 0], body)}
        {bx([22.4, 0.5, 3.6], [0, 4.4, 0], dark)}
        {bx([18, 0.6, 2.2], [0, 4.9, 0], dark)}
        {bx([22.1, 0.3, 3.25], [0, 1.0, 0], trim)}
        <mesh position={[0, 3.75, 1.62]} material={signMat("PULLMAN", { bg: "#3f5f3a", fg: "#f3d27a", font: "900 80px Georgia, serif" })}><planeGeometry args={[8, 0.6]} /></mesh>
        {[-8, 8].map((bxp) => (
          <group key={bxp}>
            {bx([3.4, 0.8, 2.6], [bxp, 0.5, 0], dark)}
            {[-1, 1].map((d) => <mesh key={d} position={[bxp + d, 0.35, 1.0]} rotation={[Math.PI / 2, 0, 0]} material={dark}><cylinderGeometry args={[0.45, 0.45, 0.2, 14]} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  const ly = liftAt(t);
  const guestY = ly + 4.2;
  return (
    <>
      <CameraRig cam={cam} far={3000} />
      <Post bloom={0.55} />
      <fog attach="fog" args={[sky.horizon.clone(), ...(shot.fog || [160, 900])]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={70} center={[0, 0, -10]} far={400} />
      <Clouds t={t} sky={sky} />
      <Water t={t} y={-0.35} size={[1400, 2400]} pos={[810, 0]} tone="#3b86b8" />
      <Street t={t} />
      <Town />
      {t >= B.swamp.start && t < B.lift.start && <Wagon />}
      <Hotel t={t} />
      <Shops t={t} />
      <Sewer t={t} />
      <Ghost t={t} shot={shot} />
      <Train t={t} shot={shot} />
      {shot.under && <pointLight position={[-10, 0.5, -8.5]} intensity={40} distance={14} color="#ffd9a0" />}
      {shot.dust && <Puffs t={t} at={[0, 0.2, -11]} n={14} spread={8} rise={2} tone="#cbb48c" opacity={0.45} />}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
      {shot.guests && <Cast t={t} shot={{ cast: guests(guestY) }} start={start} camPos={cam.pos} />}
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["jacked", "buildings", "people", "inside", "swampy", "lake", "michigan", "mud", "sewers", "raise", "streets", "feet", "lifted", "hundreds", "jackscrews",
    "signal", "once", "tiny", "hotels", "guests", "pullman", "sleeping", "cars"],
  hook: { lines: [["THIS", "CITY", "JACKED", "UP"], ["ITS", "OWN", "BUILDINGS"]], hot: ["JACKED", "UP"], to: B.inside.start - 0.08, size: 90 },
  cards: [
    { kind: "sticker", from: K.inside - 0.05, to: B.swamp.start - 0.05, x: 860, y: 640 },
    { kind: "stat", from: B.inside.start + 0.05, to: B.swamp.start - 0.05, top: "WITH PEOPLE", big: "STILL INSIDE", color: "#e0461b" },
    { kind: "year", from: K.y1850 - 0.1, to: B.mud.start - 0.05, tag: "CHICAGO", tagColor: "#2b82e4", year: "1850s", sub: "BUILT ON A SWAMP" },
    { kind: "stat", from: K.lake - 0.3, to: B.mud.start - 0.05, y: 430, top: "BARELY ABOVE", big: "THE LAKE", color: "#2b82e4", icon: <Icon.drop />, tilt: -2 },
    { kind: "stat", from: K.mud - 0.1, to: B.raise.start - 0.05, top: "STREETS OF", big: "DEEP MUD", color: "#8a5a33" },
    { kind: "stat", from: K.sewers - 0.25, to: B.raise.start - 0.05, y: 430, top: "NO SLOPE FOR", big: "SEWERS", icon: <Icon.cross />, tilt: -2 },
    { kind: "stat", from: K.raise - 0.1, to: B.lift.start - 0.05, top: "THE PLAN", big: "RAISE THE STREETS", color: "#c08a00" },
    { kind: "stat", from: K.feet - 0.2, to: B.lift.start - 0.05, y: 430, top: "BY", big: "SEVERAL FEET", tilt: -2 },
    { kind: "stat", from: K.tearing - 0.1, to: B.jacks.start - 0.05, top: "NOT TEARING DOWN", big: "LIFTING UP", color: "#16a34a", icon: <Check /> },
    { kind: "stat", from: K.hundreds - 0.1, to: B.turn.start - 0.05, top: "UNDERNEATH", big: "HUNDREDS OF JACKS", color: "#e0461b" },
    { kind: "stat", from: K.signal - 0.1, to: B.hotel.start - 0.05, top: "ON A SIGNAL", big: "ALL AT ONCE", color: "#c08a00" },
    { kind: "stat", from: K.tiny - 0.1, to: B.hotel.start - 0.05, y: 430, top: "A TINY TURN", big: "AT A TIME", tilt: -2 },
    { kind: "stat", from: K.hotels - 0.2, to: B.pullman.start - 0.05, top: "BIG BRICK", big: "HOTELS", color: "#b8382c" },
    { kind: "sticker", from: K.guests - 0.05, to: B.pullman.start - 0.05, x: 860, y: 700 },
    { kind: "stat", from: K.guests - 0.1, to: B.pullman.start - 0.05, y: 430, top: "GUESTS", big: "STILL INSIDE", tilt: -2 },
    { kind: "stat", from: K.pullman - 0.3, to: B.cars.start - 0.05, top: "A YOUNG", big: "GEORGE PULLMAN" },
    { kind: "stat", from: K.sleeping - 0.2, to: B.sewers.start - 0.05, top: "LATER FAMOUS FOR", big: "SLEEPING CARS", color: "#3f5f3a" },
    { kind: "stat", from: K.sewers2 - 0.2, to: B.cta.start - 0.05, top: "FINALLY", big: "REAL SEWERS", color: "#16a34a", icon: <Check /> },
  ],
  cta: { from: B.cta.start, q: ["Would you stay inside", "while they lift it?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "creak", 0.5);
  add(0.3, "rumble", 0.45);
  for (let i = 0; i < 4; i++) add(0.6 + i * 0.55, "clank", 0.25);
  add(K.inside - 0.05, "pop", 0.4);
  add(K.y1850 - 0.1, "pop", 0.4);
  add(K.lake - 0.3, "wave", 0.35);
  add(K.mud - 0.1, "thud", 0.45);
  add(K.sewers - 0.25, "pop", 0.35);
  add(K.raise - 0.1, "riser", 0.35);
  add(K.feet - 0.2, "ding", 0.4);
  add(K.lifted - 0.2, "creak", 0.5);
  add(K.lifted + 0.2, "rumble", 0.4);
  add(K.hundreds - 0.1, "clank", 0.4);
  add(K.underneath, "clank", 0.3);
  SIGNALS.forEach((s, i) => { add(s - 0.05, i === 0 ? "ding" : "tick", i === 0 ? 0.45 : 0.4); add(s + 0.05, "clank", 0.22); });
  add(K.hotels - 0.2, "creak", 0.4);
  add(K.guests - 0.05, "pop", 0.4);
  add(K.pullman - 0.3, "pop", 0.4);
  add(B.cars.start + 0.1, "rumble", 0.4);
  add(K.sleeping - 0.2, "ding", 0.4);
  add(B.sewers.start + 0.1, "thud", 0.45);
  add(B.sewers.start + 0.5, "wave", 0.35);
  add(K.sewers2 - 0.2, "pop", 0.4);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const CHICAGO_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Chicago = makeShow({ id: "chicago", World, Overlay, shots: SHOTS, sfx: SFX });
