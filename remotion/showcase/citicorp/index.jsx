// Showcase short: "One Storm Away From Falling" (Citicorp Center, New York, 1977-1978).
// Narration: python scripts/showcase/tts.py remotion/showcase/citicorp/script.json assets/showcase/citicorp remotion/showcase/citicorp/timing.json
// World (1 unit ~ 1 m): the tower stands at the origin on 4 mid-side columns, the church under its +x+z corner,
// the camera mostly looks from the +z side; the sea is far out toward +x.
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon, Check } from "../common/cards";
import { Sky, Clouds, Lit, Stars, Skyline, Water, std, glow, texMat, paint, bx, cy, Beam, Arrow, Sparks, Labels, Cast, asphaltMat, pavingMat, skyOf } from "../common/props";
import { Rain } from "../lighthouse/world";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  falling: W("hook", "falling"),
  knew: W("secret", "knew"),
  y1977: W("city", "1977"),
  storeys: W("city", "storeys"),
  church: W("church", "church"),
  corner: W("church", "corner"),
  four: W("stilts", "four"),
  middle: W("stilts", "middle"),
  above: W("stilts", "above"),
  y1978: W("student", "1978"),
  question: W("student", "question"),
  maths: W("student", "maths"),
  corners: W("wind", "corners"),
  joints: W("wind", "joints"),
  bolted: W("bolts", "bolted"),
  welded: W("bolts", "welded"),
  storm: W("storm", "storm"),
  down: W("storm", "down"),
  welders: W("night", "welders"),
  plates: W("night", "plates"),
  day: W("night", "day"),
  ella: W("ella", "ella"),
  sea: W("ella", "sea"),
  secret: W("kept", "secret"),
  twenty: W("kept", "twenty"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ the tower
const HALF = 24; // 48 m square
const BASE = 35; // the stilts (about 9 storeys)
const BODY = 220; // office floors
const TOP = BASE + BODY;
const TIERS = 6;
const TIER_H = BODY / TIERS;

/** face-local (u along the face, y) -> world, f: 0 front +z, 1 right +x, 2 back -z, 3 left -x */
function onFace(f, u, y, inset = 1.4) {
  const e = HALF - inset;
  if (f === 0) return [u, y, e];
  if (f === 1) return [e, y, -u];
  if (f === 2) return [-u, y, -e];
  return [-e, y, u];
}
// joints: the bottom tip of each chevron (mid-face) and the two upper corners
const JOINTS = [];
for (let f = 0; f < 4; f++) for (let i = 0; i < TIERS; i++) {
  const yb = BASE + i * TIER_H, yt = yb + TIER_H;
  JOINTS.push({ f, i, p: onFace(f, 0, yb + 0.8), tip: true });
  JOINTS.push({ f, i, p: onFace(f, -HALF + 1.6, yt - 0.8) });
  JOINTS.push({ f, i, p: onFace(f, HALF - 1.6, yt - 0.8) });
}
// the order the night crews work through them (front face first so the camera sees them land)
const PLATE_ORDER = JOINTS.map((j, i) => ({ i, k: (j.f === 0 ? 0 : j.f === 1 ? 1 : 2) + hash(i) * 0.9 })).sort((a, b) => a.k - b.k).map((x) => x.i);

// close-up joint (front face, tier 2 tip): bolts + plate
const JOINT = onFace(0, 0, BASE + 2 * TIER_H + 0.8, 1.4);

// ------------------------------------------------------------------ timing helpers
const xrayAt = (t) => {
  if (t >= B.secret.start && t < B.city.start) return 1;
  if (t >= B.wind.start && t < B.storm.start) return ramp(t, B.wind.start, B.wind.start + 0.6);
  if (t >= B.storm.start && t < B.night.start) return 0.85;
  if (t >= B.night.start && t < B.ella.start) return 1 - ramp(t, K.day - 0.2, K.day + 0.6);
  return 0;
};
const strainAt = (t) => {
  if (t >= B.wind.start && t < B.night.start) return ramp(t, K.corners - 0.2, K.joints + 0.2);
  if (t >= B.hook.start && t < B.secret.start) return 1;
  return 0;
};
/** how many joints have their plate on */
const platesAt = (t) => {
  if (t < B.secret.start) return 0;
  if (t < B.city.start) return 6; // flash-forward: a few already done
  if (t < B.night.start) return 0;
  return Math.round(JOINTS.length * ramp(t, K.welders, K.day + 0.4, (x) => x));
};
/** hypothetical storm lean (radians, about the base, toward +x) */
const leanAt = (t) => {
  if (t < B.secret.start) return Math.sin(t * 2.2) * 0.018 + ramp(t, 1.6, K.falling + 0.2) * 0.04;
  if (t >= B.storm.start && t < B.night.start) return Math.sin((t - B.storm.start) * 2.6) * 0.02 + ramp(t, K.storm, K.down + 0.25, easeInOut) * 0.11;
  return 0;
};
const nightAt = (t) => {
  if (t >= B.secret.start && t < B.city.start) return 1;
  if (t >= B.night.start && t < B.ella.start) return 1 - ramp(t, K.day - 0.4, K.day + 0.5);
  return 0;
};
function skyAt(t) {
  const n = nightAt(t);
  if (t < B.secret.start) return { sunAngle: 0.45, storm: 1, flash: Math.max(0, 1 - Math.abs(t - 1.0) / 0.12) + Math.max(0, 1 - Math.abs(t - 2.5) / 0.1) * 0.7 };
  if (t >= B.storm.start && t < B.night.start) return { sunAngle: 0.45, storm: 1, flash: Math.max(0, 1 - Math.abs(t - K.down - 0.1) / 0.12) };
  if (n > 0) return { sunAngle: lerp(0.9, -0.35, n), golden: n > 0.05 && n < 0.95 ? 0.6 : 0 };
  if (t >= B.kept.start) return { sunAngle: 0.32, golden: 0.75 };
  return { sunAngle: 0.95 };
}
/** hurricane Ella: centre position over the sea */
function ellaAt(t) {
  const k = ramp(t, B.ella.start - 0.2, B.ella.end + 0.4, (x) => x);
  const turn = ramp(t, K.sea - 0.9, B.ella.end + 0.4, easeInOut);
  const x = lerp(2600, 1500, Math.min(k * 1.4, 1)) + turn * 700;
  const z = lerp(1100, 300, Math.min(k * 1.4, 1)) - turn * 1100;
  return [x, 160, z];
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const J = JOINT;
const FLOOR_J = BASE + 2 + 17 * 4.07 + 0.18; // top of the floor slab under the close-up joint
shot(0, { fov: 52, a: { pos: [70, 6, 150], look: [0, 150, 0] }, b: { pos: [62, 5, 135], look: [0, 165, 0] }, shake: [0.2, 3.3], shakeAmp: 0.2, rain: 1 });
shot(B.secret.start, { fov: 44, a: { pos: [J[0] + 3.2, J[1] + 0.2, J[2] + 9.5], look: [J[0] + 0.7, J[1] - 0.5, J[2] - 0.5] }, b: { pos: [J[0] + 2.6, J[1], J[2] + 8], look: [J[0] + 0.7, J[1] - 1.0, J[2] - 0.5] },
  cast: [{ who: "welder", at: [J[0] + 1.3, FLOOR_J, J[2] - 0.8], emotion: "neutral" }], sparks: [J] });
shot(B.city.start, { fov: 50, a: { pos: [55, 4, 120], look: [0, 30, 0] }, b: { pos: [150, 120, 330], look: [0, 150, 0] },
  cast: [{ who: "walker", at: [10, 0, 46], walk: [0.6, 0] }, { who: "walker2", at: [-6, 0, 52], walk: [-0.5, 0] }] });
shot(B.church.start, { fov: 50, a: { pos: [92, 12, 104], look: [8, 30, 8] }, b: { pos: [84, 10, 96], look: [8, 32, 8] }, labels: [{ key: "church", from: K.church }],
  cast: [{ who: "walker3", at: [22, 0, 36], emotion: "happy" }, { who: "suit2", at: [27, 0, 33] }] });
shot(B.stilts.start, { fov: 48, orbit: { center: [0, 0, 0], r: 150, h: 9, a0: 0.25, a1: 0.85 }, look: [0, 40, 0], labels: [{ key: "columns", from: K.four }, { key: "above", from: K.above - 0.1 }], glowCols: true });
shot(B.student.start, { fov: 40, a: { pos: [2.9, 1.8, 58.5], look: [2.6, 1.25, 50] }, b: { pos: [2.8, 1.7, 57], look: [2.6, 1.3, 50] },
  cast: [{ who: "kid", at: [1.5, 0, 50], emotion: "surprised", wave: 1 }, { who: "suit", at: [3.8, 0, 50.4], emotion: "worried" }] });
shot(B.wind.start, { fov: 46, a: { pos: [-150, 160, 260], look: [0, 140, 0] }, b: { pos: [-125, 150, 240], look: [0, 140, 0] }, wind: true });
shot(B.bolts.start, { fov: 42, a: { pos: [J[0] + 6, J[1] + 2, J[2] + 10], look: [J[0], J[1] + 0.2, J[2]] }, b: { pos: [J[0] + 4, J[1] + 1.4, J[2] + 7.5], look: [J[0], J[1] + 0.2, J[2]] }, bolts: true });
shot(B.storm.start, { fov: 56, a: { pos: [-40, 14, 205], look: [0, 125, 0] }, b: { pos: [-34, 12, 190], look: [12, 125, 0] }, shake: [B.storm.start, B.night.start], shakeAmp: 0.35, rain: 1 });
shot(B.night.start, { fov: 44, a: { pos: [J[0] - 3.2, J[1] + 0.3, J[2] + 9.5], look: [J[0] - 0.7, J[1] - 0.5, J[2] - 0.5] }, b: { pos: [J[0] - 2.6, J[1] + 0.1, J[2] + 8], look: [J[0] - 0.7, J[1] - 1.0, J[2] - 0.5] },
  cast: [{ who: "welder", at: [J[0] - 1.3, FLOOR_J, J[2] - 0.8], emotion: "neutral" }], sparks: [J] });
shot(K.plates + 0.3, { fov: 48, orbit: { center: [0, 0, 0], r: 300, h: 150, a0: -0.35, a1: 0.35 }, look: [0, 135, 0], sparksMany: true,
  cast: [] });
shot(B.ella.start, { fov: 50, a: { pos: [-200, 1500, 1300], look: [800, 0, 100] }, b: { pos: [-180, 1420, 1240], look: [820, 0, 80] }, fog: [2600, 7000], ella: true, labels: [{ key: "nyc", from: B.ella.start + 0.3 }] });
shot(B.kept.start, { fov: 46, orbit: { center: [0, 0, 0], r: 330, h: 60, a0: 0.9, a1: 0.45 }, look: [0, 150, 0] });
shot(B.cta.start, { fov: 48, orbit: { center: [0, 0, 0], r: 360, h: 120, a0: -0.2, a1: 0.25 }, look: [0, 145, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  church: { text: "THE CHURCH", at: [40, 30, 38], to: [16, 15, 16], accent: "#f59e0b" },
  columns: { text: "4 COLUMNS", at: [40, 48, 70], to: [0, 22, HALF], accent: "#ff4d3a" },
  above: { text: "OVER THE CHURCH", at: [55, 58, 40], to: [16, 18, 16], accent: "#f59e0b" },
  nyc: { text: "NEW YORK", at: [-80, 380, 80], to: [0, 150, 0], accent: "#2b82e4" },
  ella: { text: "HURRICANE ELLA", at: [1300, 520, 260], to: [1250, 200, 300], accent: "#ff4d3a" },
};

// ------------------------------------------------------------------ materials
const FLOORS_PER_TILE = 4;
const facadeMap = () => paint("citi-facade", 256, 256, (g, w, h) => {
  const fh = h / FLOORS_PER_TILE;
  for (let i = 0; i < FLOORS_PER_TILE; i++) {
    const y = i * fh;
    const gr = g.createLinearGradient(0, y, 0, y + fh);
    gr.addColorStop(0, "#eef1f4"); gr.addColorStop(0.42, "#cfd5dc");
    g.fillStyle = gr; g.fillRect(0, y, w, fh * 0.45);
    const gg = g.createLinearGradient(0, y + fh * 0.45, w, y + fh);
    gg.addColorStop(0, "#4f7099"); gg.addColorStop(0.5, "#7ea3c9"); gg.addColorStop(1, "#45658c");
    g.fillStyle = gg; g.fillRect(0, y + fh * 0.45, w, fh * 0.55);
  }
  g.fillStyle = "rgba(30,40,55,0.55)";
  for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
}, [4, BODY / (FLOORS_PER_TILE * 4.07)]);
const facadeGlow = () => paint("citi-facade-lit", 256, 256, (g, w, h) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  const fh = h / FLOORS_PER_TILE;
  for (let i = 0; i < FLOORS_PER_TILE; i++) for (let x = 0; x < w; x += 32) {
    if (hash(i * 31 + x) < 0.35) { g.fillStyle = "#ffd590"; g.fillRect(x + 2, i * fh + fh * 0.47, 30, fh * 0.5); }
  }
}, [4, BODY / (FLOORS_PER_TILE * 4.07)]);

function Tower({ t }) {
  const xr = xrayAt(t);
  const night = nightAt(t);
  const facade = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", map: facadeMap(), emissiveMap: facadeGlow(), emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.35, metalness: 0.35 }), []);
  facade.opacity = 1 - xr * 0.82;
  facade.transparent = xr > 0.01;
  facade.depthWrite = xr < 0.01;
  facade.emissiveIntensity = night * 1.1;
  const alu = std("#dde2e8", { roughness: 0.35, metalness: 0.35 });
  const aluX = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dde2e8", roughness: 0.35, metalness: 0.35 }), []);
  aluX.opacity = 1 - xr * 0.82;
  aluX.transparent = xr > 0.01;
  aluX.depthWrite = xr < 0.01;
  const steel = std("#e0632d", { roughness: 0.6, metalness: 0.3 });
  const slab = std("#9aa3ad", { roughness: 0.9 });
  const core = std("#c9ced4", { roughness: 0.7 });
  const lean = leanAt(t);
  const strain = strainAt(t);
  const plates = platesAt(t);
  const pulse = 0.6 + 0.4 * Math.sin(t * 9);
  const crown = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-HALF, 0); s.lineTo(HALF, 0); s.lineTo(HALF, 3); s.lineTo(-HALF, 3 + HALF * 2 * 0.62); s.lineTo(-HALF, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: HALF * 2, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(HALF, 0, 0);
    return g;
  }, []);
  return (
    <group rotation={[0, 0, -lean]}>
      {/* the 4 mid-side stilts + the central core */}
      {[[0, HALF - 3.6], [HALF - 3.6, 0], [0, -HALF + 3.6], [-HALF + 3.6, 0]].map(([x, z], i) => (
        <group key={i}>
          {bx([7.2, BASE, 7.2], [x, BASE / 2, z], alu)}
        </group>
      ))}
      {bx([15, BASE, 15], [0, BASE / 2, 0], core)}
      {/* office body */}
      {bx([HALF * 2, BODY, HALF * 2], [0, BASE + BODY / 2, 0], facade)}
      {bx([HALF * 2 + 0.6, 1.2, HALF * 2 + 0.6], [0, BASE + 0.6, 0], alu)}
      <mesh geometry={crown} position={[0, TOP, -HALF]} material={aluX} castShadow />
      {/* x-ray: floor slabs + chevrons + joints */}
      {xr > 0.02 && (
        <group>
          {Array.from({ length: 54 }, (_, i) => bx([HALF * 2 - 3, 0.35, HALF * 2 - 3], [0, BASE + 2 + i * 4.07, 0], slab, { key: i, castShadow: false }))}
          {Array.from({ length: 4 }, (_, f) => Array.from({ length: TIERS }, (_, i) => {
            const yb = BASE + i * TIER_H, yt = yb + TIER_H;
            return (
              <group key={`${f}-${i}`}>
                <Beam a={onFace(f, -HALF + 1.6, yt - 0.8)} b={onFace(f, 0, yb + 0.8)} r={0.75} m={steel} box />
                <Beam a={onFace(f, HALF - 1.6, yt - 0.8)} b={onFace(f, 0, yb + 0.8)} r={0.75} m={steel} box />
              </group>
            );
          }))}
          {JOINTS.map((j, i) => {
            const plated = PLATE_ORDER.indexOf(i) < plates;
            const hot = strain > 0 && !plated;
            const m = plated ? glow(2.4, 1.7, 0.25) : hot ? glow(lerp(1, 3.2, strain * pulse), 0.25, 0.15) : std("#5b6470");
            const s = plated ? 2.2 : hot ? 1.6 + strain * 0.9 * pulse : 1.4;
            return <mesh key={i} position={j.p} material={m} scale={s}><boxGeometry args={[1, 1, 1]} /></mesh>;
          })}
        </group>
      )}
    </group>
  );
}

/** the close-up joint: gusset plate, bolts popping in, then the welded cover plate */
function JointDetail({ t, shot }) {
  if (!shot.bolts) return null;
  const plate = std("#aab4bf", { roughness: 0.4, metalness: 0.5 });
  const bolt = std("#d9dee4", { roughness: 0.3, metalness: 0.6 });
  const nb = Math.round(12 * ramp(t, K.bolted - 0.3, K.bolted + 0.6, (x) => x));
  const cross = ramp(t, K.welded - 0.05, K.welded + 0.3);
  return (
    <group position={[J[0], J[1], J[2] + 1.6]}>
      {bx([3.6, 2.8, 0.25], [0, 0.2, 0], plate)}
      {Array.from({ length: nb }, (_, i) => {
        const x = -1.35 + (i % 4) * 0.9, y = 1.2 - Math.floor(i / 4) * 0.9;
        return <mesh key={i} position={[x, y, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={bolt} scale={backOut(clamp01((nb - i) / 1.5))}><cylinderGeometry args={[0.2, 0.2, 0.3, 6]} /></mesh>;
      })}
      {cross > 0 && (
        <group userData={{ noink: true }} position={[0, 0.2, 0.5]} scale={backOut(cross)}>
          <mesh rotation={[0, 0, 0.78]} material={glow(3, 0.4, 0.3)}><boxGeometry args={[4.6, 0.45, 0.1]} /></mesh>
          <mesh rotation={[0, 0, -0.78]} material={glow(3, 0.4, 0.3)}><boxGeometry args={[4.6, 0.45, 0.1]} /></mesh>
        </group>
      )}
    </group>
  );
}

function Church() {
  const granite = std("#b3aca3", { roughness: 0.85 });
  const glass = std("#3b4c61", { roughness: 0.3, metalness: 0.3 });
  const roof = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-8, 0); s.lineTo(8, 0); s.lineTo(8, 4); s.lineTo(-8, 13); s.lineTo(-8, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 16, bevelEnabled: false });
    g.translate(0, 0, -8);
    return g;
  }, []);
  return (
    <group position={[14.5, 0, 14.5]} rotation={[0, Math.PI / 4, 0]}>
      {bx([16, 9, 16], [0, 4.5, 0], granite)}
      <mesh geometry={roof} position={[0, 9, 0]} material={granite} castShadow receiveShadow />
      {bx([0.3, 12, 5], [8.05, 6, 0], glass)}
      {bx([0.5, 3.2, 0.5], [-5.5, 23.5, 0], std("#d4a017", { metalness: 0.5, roughness: 0.4 }))}
      {bx([0.5, 0.5, 2], [-5.5, 24.2, 0], std("#d4a017", { metalness: 0.5, roughness: 0.4 }))}
    </group>
  );
}

const CARS = Array.from({ length: 16 }, (_, i) => ({ lane: i % 4, off: hash(i) * 400, speed: 9 + hash(i + 3) * 6, c: ["#e63946", "#ffd60a", "#2b82e4", "#f1f1f1", "#22c55e", "#111827"][i % 6] }));
function Streets({ t }) {
  const road = asphaltMat([40, 40]);
  const walk = pavingMat([14, 14], "#cfc8ba");
  const lines = basic0();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1000, 0, 0]} material={road} receiveShadow><planeGeometry args={[3000, 5000]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[540, 0.05, 0]} material={std("#e8d6a8", { roughness: 1 })} receiveShadow><planeGeometry args={[80, 5000]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={walk} receiveShadow><planeGeometry args={[110, 110]} /></mesh>
      {[-62, 62].map((z) => Array.from({ length: 30 }, (_, i) => bx([5, 0.05, 0.35], [-300 + i * 22, 0.05, z], lines, { key: `${z}-${i}`, castShadow: false })))}
      {CARS.map((c, i) => {
        const dir = c.lane < 2 ? 1 : -1;
        const z = [-66, -58, 58, 66][c.lane];
        const x = ((c.off + t * c.speed * dir) % 400 + 400) % 400 - 200;
        return (
          <group key={i} position={[x, 0, z]}>
            {bx([4.4, 1.2, 2], [0, 0.85, 0], std(c.c, { roughness: 0.4, metalness: 0.2 }))}
            {bx([2.4, 0.9, 1.8], [-0.2, 1.8, 0], std("#2b3440", { roughness: 0.2 }))}
          </group>
        );
      })}
    </group>
  );
}
function basic0() { return std("#f4f1e8", { roughness: 0.9 }); }

/** Hurricane Ella: a spinning spiral of cloud over the sea */
const spiralMat = () => new THREE.MeshBasicMaterial({
  map: paint("ella-spiral", 512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 160; i++) {
      const a = arm * Math.PI / 2 + i * 0.045;
      const r = 14 + i * 1.45;
      g.fillStyle = `rgba(255,255,255,${0.75 * (1 - i / 170)})`;
      g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 10 + i * 0.16, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "rgba(255,255,255,0.0)";
  }),
  transparent: true, depthWrite: false, fog: false,
});
function Ella({ t, shot }) {
  const m = useMemo(spiralMat, []);
  if (!shot.ella) return null;
  const p = ellaAt(t);
  return (
    <group position={p} userData={{ noink: true }}>
      <mesh rotation={[-Math.PI / 2, 0, -t * 1.4]} material={m} scale={1100}><planeGeometry args={[1, 1]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, -t * 2.1]} position={[0, 12, 0]} material={m} scale={650}><planeGeometry args={[1, 1]} /></mesh>
      <mesh position={[0, 20, 0]} material={glow(0.25, 0.3, 0.45)}><cylinderGeometry args={[26, 26, 2, 24]} /></mesh>
    </group>
  );
}

function Wind({ t, shot }) {
  if (!shot.wind) return null;
  const k = ramp(t, B.wind.start + 0.1, K.corners);
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => {
        const y = 70 + i * 28 + Math.sin(t * 3 + i) * 2;
        const off = ((t * 0.9 + i * 0.37) % 1);
        const sx = -150 + off * 60;
        return <Arrow key={i} a={[sx, y, sx]} b={[-HALF - 6, y, -HALF - 6 + 0.1]} k={k} color={[0.4, 1.4, 3.2]} r={1.6} />;
      })}
    </group>
  );
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  const night = nightAt(t);
  const plates = platesAt(t);
  const fog = shot.fog || [420, 2400];
  const sparkAt = shot.sparksMany ? PLATE_ORDER.slice(Math.max(0, plates - 6), plates).map((i) => JOINTS[i].p) : shot.sparks || [];
  const colGlow = shot.glowCols ? ramp(t, K.four - 0.1, K.four + 0.3) * (0.6 + 0.4 * Math.sin(t * 7)) : 0;
  return (
    <>
      <CameraRig cam={cam} far={7000} />
      <Post bloom={0.65} />
      <fog attach="fog" args={[sky.horizon.clone(), fog[0], fog[1]]} />
      <Sky sky={sky} />
      <Stars k={night} />
      <Lit sky={sky} size={170} center={[0, 120, 0]} far={700} moon={night} />
      {night > 0.3 && <pointLight position={[J[0] + 1, J[1] + 1.5, J[2] + 4]} intensity={60} distance={30} color="#ffb060" />}
      <Clouds t={t} sky={sky} />
      <Streets t={t} />
      <Water t={t} y={-0.4} size={[5000, 5000]} pos={[3000, 0]} tone="#2c6f9e" />
      <Skyline seed={3} rMin={85} rMax={700} n={170} hMin={25} hMax={175} arc={[0, Math.PI * 2]} night={night} clear={[0, 0, 80]} keep={(x) => x < 470} />
      <Tower t={t} />
      {colGlow > 0 && [[0, HALF - 3.6], [HALF - 3.6, 0], [0, -HALF + 3.6], [-HALF + 3.6, 0]].map(([x, z], i) => (
        <mesh key={i} position={[x, BASE / 2, z]} material={glow(2.2, 0.45, 0.15, { transparent: true, opacity: 0.3 * colGlow })} userData={{ noink: true }}><boxGeometry args={[7.8, BASE + 0.4, 7.8]} /></mesh>
      ))}
      <Church />
      <JointDetail t={t} shot={shot} />
      <Wind t={t} shot={shot} />
      <Ella t={t} shot={shot} />
      {shot.rain && <Rain t={t} at={[cam.pos[0] * 0.8, cam.pos[1] - 5, cam.pos[2] * 0.8]} amount={1} />}
      {sparkAt.map((p, i) => <Sparks key={i} t={t + i * 0.3} at={[p[0], p[1], p[2] + 1]} spread={shot.sparksMany ? 6 : 2.4} size={shot.sparksMany ? 0.5 : 0.09} />)}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["storm", "falling", "nobody", "knew", "fifty-nine", "church", "corner", "four", "columns", "middle", "student's", "question", "maths", "winds", "corners", "joints",
    "bolted", "welded", "knocked", "down", "night", "secretly", "plates", "hurricane", "ella", "sea", "secret", "twenty"],
  hook: { lines: [["ONE", "STORM", "AWAY"], ["FROM", "FALLING"]], hot: ["STORM", "FALLING"], to: B.secret.start - 0.08, size: 96 },
  cards: [
    { kind: "sticker", from: K.falling - 0.05, to: B.secret.start - 0.05, x: 860, y: 720 },
    { kind: "stat", from: B.secret.start + 0.05, to: B.city.start - 0.05, top: "THE FIX WAS", big: "TOP SECRET", color: "#e0461b", icon: <Icon.eye /> },
    { kind: "year", from: K.y1977 - 0.1, to: B.church.start - 0.05, tag: "NEW YORK", tagColor: "#2b82e4", year: "1977", sub: "CITICORP CENTER" },
    { kind: "stat", from: K.storeys - 0.25, to: B.church.start - 0.05, y: 430, top: "RISES", big: "59 STOREYS", tilt: -2 },
    { kind: "stat", from: K.corner - 0.1, to: B.stilts.start - 0.05, top: "A CHURCH OWNED", big: "THE CORNER", color: "#c08a00" },
    { kind: "stat", from: K.four - 0.1, to: B.student.start - 0.05, top: "STANDING ON", big: "4 GIANT COLUMNS", color: "#e0461b" },
    { kind: "stat", from: K.middle - 0.1, to: B.student.start - 0.05, y: 430, top: "NOT AT THE CORNERS", big: "MID-SIDE", tilt: -2 },
    { kind: "year", from: K.y1978 - 0.1, to: B.wind.start - 0.05, year: "1978", sub: "A STUDENT ASKS A QUESTION" },
    { kind: "sticker", from: K.question - 0.05, to: B.wind.start - 0.05, x: 300, y: 820, glyph: "?", bg: "#ffd60a" },
    { kind: "stat", from: K.maths - 0.15, to: B.wind.start - 0.05, y: 430, top: "THE ENGINEER", big: "RE-CHECKS", tilt: -2 },
    { kind: "stat", from: K.corners - 0.1, to: B.bolts.start - 0.05, top: "WIND ON THE CORNERS", big: "FAR MORE STRAIN", color: "#e0461b", icon: <Icon.wind /> },
    { kind: "stat", from: K.bolted - 0.1, to: B.storm.start - 0.05, top: "THE JOINTS WERE", big: "BOLTED", icon: <Icon.warn /> },
    { kind: "stat", from: K.welded - 0.05, to: B.storm.start - 0.05, y: 430, top: "INSTEAD OF", big: "WELDED", color: "#e0461b", icon: <Icon.cross />, tilt: -2 },
    { kind: "stat", from: K.storm - 0.1, to: B.night.start - 0.05, top: "ONE BAD STORM", big: "COULD TOPPLE IT", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.welders - 0.1, to: B.ella.start - 0.05, top: "EVERY NIGHT", big: "SECRET WELDING", color: "#c08a00", icon: <Icon.fire /> },
    { kind: "stat", from: K.plates - 0.1, to: B.ella.start - 0.05, y: 430, top: "OVER THE JOINTS", big: "2-INCH STEEL PLATES", tilt: -2 },
    { kind: "year", from: K.ella - 0.1, to: B.kept.start - 0.05, tag: "HURRICANE", tagColor: "#ff4d3a", year: "ELLA", sub: "SEPTEMBER 1978" },
    { kind: "stat", from: K.sea - 0.1, to: B.kept.start - 0.05, y: 430, top: "AT THE LAST MOMENT", big: "TURNED TO SEA", color: "#16a34a", icon: <Check />, tilt: -2 },
    { kind: "stat", from: K.secret - 0.1, to: B.cta.start - 0.05, top: "KEPT SECRET FOR", big: "≈ 20 YEARS", icon: <Icon.eye /> },
    { kind: "year", from: K.twenty + 0.2, to: B.cta.start - 0.05, y: 430, tag: "REVEALED", year: "1995", sub: "IN A MAGAZINE STORY" },
  ],
  cta: { from: B.cta.start, q: ["Would you have told", "the public?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "thunder", 0.55);
  add(0.9, "rumble", 0.5);
  add(K.falling - 0.05, "creak", 0.5);
  add(B.secret.start + 0.05, "hiss", 0.3);
  add(B.secret.start + 0.4, "drill", 0.18);
  add(K.y1977 - 0.1, "pop", 0.4);
  add(K.storeys - 0.25, "pop", 0.4);
  add(K.corner - 0.1, "ding", 0.4);
  add(K.four - 0.1, "thud", 0.5);
  add(K.y1978 - 0.1, "pop", 0.4);
  add(K.question - 0.05, "ding", 0.45);
  add(B.wind.start + 0.05, "riser", 0.35);
  add(K.corners, "whoosh", 0.4);
  add(K.joints, "creak", 0.45);
  for (let i = 0; i < 4; i++) add(K.bolted - 0.2 + i * 0.18, "clank", 0.3);
  add(K.welded - 0.05, "thud", 0.5);
  add(B.storm.start, "thunder", 0.55);
  add(K.down - 0.1, "rumble", 0.6);
  add(K.down + 0.05, "boom", 0.45);
  add(B.night.start + 0.1, "hiss", 0.35);
  add(K.welders, "drill", 0.2);
  add(K.plates - 0.1, "clank", 0.35);
  add(K.day - 0.1, "ding", 0.4);
  add(B.ella.start, "wave", 0.45);
  add(K.ella - 0.1, "pop", 0.4);
  add(K.sea - 0.1, "whoosh", 0.45);
  add(K.secret - 0.1, "pop", 0.4);
  add(K.twenty + 0.2, "pop", 0.35);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const CITICORP_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Citicorp = makeShow({ id: "citicorp", World, Overlay, shots: SHOTS, sfx: SFX });
