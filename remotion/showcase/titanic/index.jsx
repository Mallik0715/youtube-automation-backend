// Showcase short: "The Unsinkable Ship" (Titanic, 1912: the compartment walls that stopped too low).
// Narration: python scripts/showcase/tts.py remotion/showcase/titanic/script.json assets/showcase/titanic remotion/showcase/titanic/timing.json
// World (1 unit ~ 1 m): the ship lies along x, bow at +x, starboard at +z, waterline y = 0.
// The ship stays put; the sea texture scrolls. "X-ray" shots fade the hull and show bulkheads + flood water.
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, Check } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon } from "../common/cards";
import { Sky, Clouds, Lit, Stars, Water, std, glow, bx, cy, Beam, Arrow, Labels, Cast, skyOf, Puffs, Sparks, Crowd, woodMat } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  unsinkable: W("hook", "unsinkable"),
  first: W("sank", "first"),
  y1912: W("voyage", "1912"),
  southampton: W("voyage", "southampton"),
  york: W("voyage", "york"),
  sixteen: W("compart", "sixteen"),
  watertight: W("compart", "watertight"),
  four: W("four", "four"),
  scrapes: W("iceberg", "scrapes"),
  iceberg: W("iceberg", "iceberg"),
  right: W("iceberg", "right"),
  five: W("five", "five"),
  sea: W("five", "sea"),
  walls: W("walls", "walls"),
  up: W("walls", "up"),
  ice: W("tray", "ice"),
  bow: W("tray", "bow"),
  spills: W("tray", "spills"),
  next: W("tray", "next"),
  two: W("gone", "two"),
  gone: W("gone", "gone"),
  half: W("boats", "half"),
  fifteen: W("died", "fifteen"),
  walls2: W("cta", "walls"),
};

// ------------------------------------------------------------------ the ship
const HULL_TOP = 12, KEEL = -10, BH_TOP = 4.5; // bulkheads stop at E deck, well below the top
const NC = 16;
const XB = (k) => 128 - k * 15.4; // bulkhead k sits between compartment k-1 and k (k = 0 bow end)
/** hull half-width at x */
function hw(x) {
  if (x > 70) return 14 * Math.sqrt(Math.max(0, 1 - ((x - 70) / 66) ** 2));
  if (x < -118) return 14 * Math.sqrt(Math.max(0, 1 - ((-118 - x) / 18) ** 2));
  return 14;
}
const hullShape = (s = 1) => {
  const sh = new THREE.Shape();
  sh.moveTo(-136, 0);
  for (let x = -136; x <= 136; x += 2) sh.lineTo(x, hw(x) * s);
  for (let x = 136; x >= -136; x -= 2) sh.lineTo(x, -hw(x) * s);
  return sh;
};
function slab(y0, y1, s = 1) {
  const g = new THREE.ExtrudeGeometry(hullShape(s), { depth: y1 - y0, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  g.computeVertexNormals();
  return g;
}
const FUNNELS = [56, 26, -4, -34];

/** night 0..1 */
const nightAt = (t) => (t >= B.sank.start && t < B.voyage.start) || (t >= B.iceberg.start && t < B.cta.start) ? 1 : 0;
function skyAt(t) {
  if (nightAt(t)) return { sunAngle: -0.4 };
  if (t >= B.cta.start) return { sunAngle: 0.22, golden: 1 };
  return { sunAngle: 0.8, golden: 0.15 };
}

/** flood level (hull coords, y) of compartment k (0 = bow) */
function floodAt(t, k) {
  const lvl = (a, b, from, to) => lerp(KEEL + 1.5, to, ramp(t, a, b, easeOut)) * 1 + 0 * from;
  if (t < B.four.start) return KEEL;
  if (t < B.iceberg.start) return k < 4 ? lvl(B.four.start + 0.3, K.four + 0.6, 0, 1.5) : KEEL;
  if (t < B.five.start) return KEEL;
  if (t < B.walls.start) return k < 6 ? lvl(K.five - 0.2 + k * 0.12, B.five.end, 0, 2.8 - k * 0.25) : KEEL;
  if (t < B.tray.start) return k < 6 ? 2.8 - k * 0.25 + ramp(t, B.walls.start, B.walls.end) * 1 : KEEL;
  // the cascade: the first six top out, then each next one fills over the wall
  if (k < 6) return lerp(3.8 - k * 0.25, HULL_TOP - 0.5, ramp(t, K.bow - 0.3 + k * 0.1, K.spills + 0.4));
  const s0 = K.spills + (k - 6) * 0.75;
  return lerp(KEEL, HULL_TOP - 0.5, ramp(t, s0, s0 + 1.1, easeInOut));
}
/** ship pose: pitch (bow down, radians), sink offset */
function poseAt(t, shot) {
  if (shot.pose) return shot.pose(t);
  if (t < B.four.start) return { p: 0, dy: 0 };
  if (t < B.iceberg.start) return { p: 0.012 * ramp(t, B.four.start, B.four.end), dy: -0.4 * ramp(t, B.four.start, B.four.end) };
  if (t < B.five.start) return { p: 0, dy: 0 };
  if (t < B.tray.start) return { p: lerp(0.01, 0.03, ramp(t, B.five.start, B.walls.end)), dy: -1 };
  if (t < B.gone.start) return { p: lerp(0.03, 0.12, ramp(t, K.bow - 0.3, B.tray.end)), dy: lerp(-1, -6, ramp(t, K.bow, B.tray.end)) };
  return { p: 0, dy: 0 };
}
const finalPlunge = (t) => {
  const u = ramp(t, B.gone.start, K.gone + 0.4, easeInOut);
  return { p: lerp(0.15, 0.6, ramp(u, 0, 0.45)), dy: lerp(-8, -32, ramp(u, 0, 0.45)) + lerp(0, -230, ramp(u, 0.62, 1, easeInOut)) };
};
const sankPose = (t) => ({ p: 0.42 + 0.03 * ramp(t, B.sank.start, B.sank.end), dy: -22 - 4 * ramp(t, B.sank.start, B.sank.end) });

// iceberg x position (it drifts past the moving ship); z = starboard side
function bergX(t) {
  if (t < K.scrapes) return lerp(300, 140, ramp(t, B.iceberg.start, K.scrapes));
  return lerp(140, 30, ramp(t, K.scrapes, B.iceberg.end + 0.2));
}
const BERG_Z = 26;
const gashFrom = (t) => (t < K.scrapes ? null : Math.max(52, bergX(Math.min(t, B.iceberg.end))));

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const XRAY_DIAG = { a: { pos: [240, 105, 42], look: [-10, -4, 0] }, b: { pos: [225, 98, 38], look: [-10, -4, 0] } };
shot(0, { fov: 46, a: { pos: [175, 3, 40], look: [110, 14, 8] }, b: { pos: [170, 2.6, 44], look: [100, 16, 6] } });
shot(B.sank.start, { fov: 48, a: { pos: [190, 12, 210], look: [-20, 30, 0] }, b: { pos: [180, 10, 196], look: [-20, 32, 0] }, pose: sankPose, lights: 1 });
shot(B.voyage.start, { fov: 46, orbit: { center: [0, 0, 0], r: 330, h: 120, a0: 0.55, a1: 0.95 }, look: [0, 8, 0], wake: true, labels: [{ key: "ny", from: K.york - 0.3 }] });
shot(B.compart.start, { fov: 48, ...XRAY_DIAG, xray: 1 });
shot(B.four.start, { fov: 48, a: { pos: [205, 70, 70], look: [70, -4, 0] }, b: { pos: [195, 64, 66], look: [70, -4, 0] }, xray: 1 });
// lookout in the crow's nest, iceberg dead ahead
const NEST = [96, 34, 0];
const toBerg = new THREE.Vector3(230 - NEST[0], 10 - NEST[1], BERG_Z - NEST[2]).normalize();
shot(B.iceberg.start, { fov: 44, a: { pos: [NEST[0] + 5.5, NEST[1] + 2.2, NEST[2] + 2.6], look: [NEST[0] + 0.9, NEST[1] + 1.0, NEST[2]] }, b: { pos: [NEST[0] + 4.6, NEST[1] + 2.0, NEST[2] + 2.2], look: [NEST[0] + 0.9, NEST[1] + 1.0, NEST[2]] },
  cast: [{ who: "sailor", at: [NEST[0] + 0.9, NEST[1] + 0.2, NEST[2]], emotion: "scared" }], nest: true });
shot(K.scrapes - 0.25, { fov: 50, a: { pos: [185, 9, 50], look: [105, 1, 15] }, b: { pos: [178, 8, 52], look: [100, 1, 15] }, shake: [K.scrapes, K.right + 1], shakeAmp: 0.25 });
shot(B.five.start, { fov: 48, a: { pos: [180, 62, 92], look: [80, -4, 0] }, b: { pos: [172, 58, 88], look: [80, -4, 0] }, xray: 1 });
shot(B.walls.start, { fov: 44, a: { pos: [130, 18, 32], look: [88, 3, 0] }, b: { pos: [123, 16, 28], look: [88, 3, 0] }, xray: 1, wallGap: true });
shot(B.tray.start, { fov: 40, a: { pos: [7.4, 9.4, 7.8], look: [0, 4.8, 0.3] }, b: { pos: [6.8, 9.0, 7.2], look: [0, 4.8, 0.3] }, studio: true });
shot(K.bow - 0.35, { fov: 48, a: { pos: [165, 45, 64], look: [40, -6, 0] }, b: { pos: [150, 40, 60], look: [30, -8, 0] }, xray: 1 });
shot(B.gone.start, { fov: 48, a: { pos: [205, 14, 215], look: [-10, 24, 0] }, b: { pos: [196, 12, 206], look: [-10, 14, 0] }, pose: finalPlunge, lights: 1 });
shot(B.boats.start, { fov: 46, a: { pos: [40, 9, 150], look: [-10, 2, 70] }, b: { pos: [34, 8, 140], look: [-10, 2, 70] }, noShip: true, boats: true });
shot(B.died.start, { fov: 50, a: { pos: [0, 30, 260], look: [-20, 12, 0] }, b: { pos: [0, 40, 280], look: [-20, 30, 0] }, noShip: true, boats: true });
shot(B.cta.start, { fov: 48, orbit: { center: [0, 0, 0], r: 300, h: 40, a0: 1.25, a1: 1.6 }, look: [0, 18, 0], wake: true });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  ny: { text: "NEW YORK  >>", at: [260, 30, -60], to: [240, 5, -40], accent: "#2b82e4" },
};

// ------------------------------------------------------------------ pieces
function Ship({ t, shot, night }) {
  const xr = shot.xray ? 1 : 0;
  const geo = useMemo(() => ({
    red: slab(KEEL, -0.6, 0.9), black: slab(-0.6, HULL_TOP - 1), band: slab(HULL_TOP - 1, HULL_TOP, 1.002),
    sup1: slab(HULL_TOP, HULL_TOP + 3.2, 0.78), sup2: slab(HULL_TOP + 3.2, HULL_TOP + 6.4, 0.7), sup3: slab(HULL_TOP + 6.4, HULL_TOP + 9, 0.55),
  }), []);
  const op = (base) => (xr ? { transparent: true, opacity: base, depthWrite: false } : {});
  const mats = {
    red: std("#9c2a22", { roughness: 0.7, ...op(0.12) }),
    black: std("#1c1d22", { roughness: 0.6, ...op(0.14) }),
    white: std("#f2eee4", { roughness: 0.6, ...op(0.12) }),
    buff: std("#d9a441", { roughness: 0.6, ...op(0.15) }),
    dark: std("#1a1a1a", op(0.15)),
    deck: woodMat([20, 2], "#c9a77a"),
  };
  const pose = poseAt(t, shot);
  const lit = night || shot.lights ? 1 : 0;
  const flicker = shot.pose === finalPlunge ? (t > K.two + 0.6 ? 0 : 1) : 1;
  return (
    <group position={[-20, pose.dy, 0]} rotation={[0, 0, -pose.p]}>
      <group position={[20, 0, 0]}>
        <mesh geometry={geo.red} material={mats.red} castShadow={!xr} receiveShadow />
        <mesh geometry={geo.black} material={mats.black} castShadow={!xr} receiveShadow />
        <mesh geometry={geo.band} material={mats.white} />
        {!xr && <mesh geometry={slab(HULL_TOP - 0.05, HULL_TOP, 0.99)} material={mats.deck} receiveShadow />}
        <group position={[-8, 0, 0]} scale={[0.72, 1, 1]}>
          <mesh geometry={geo.sup1} material={mats.white} castShadow={!xr} />
          <mesh geometry={geo.sup2} material={mats.white} castShadow={!xr} />
          <mesh geometry={geo.sup3} material={mats.white} castShadow={!xr} />
        </group>
        {FUNNELS.map((x) => (
          <group key={x} position={[x, HULL_TOP + 9, 0]} rotation={[0, 0, 0.1]}>
            <mesh position={[0, 9, 0]} scale={[1.35, 1, 1]} material={mats.buff} castShadow={!xr}><cylinderGeometry args={[2.9, 2.9, 18, 24]} /></mesh>
            <mesh position={[0, 18.6, 0]} scale={[1.36, 1, 1.01]} material={mats.dark}><cylinderGeometry args={[2.92, 2.92, 3, 24]} /></mesh>
          </group>
        ))}
        {[[96, 50], [-78, 46]].map(([x, h]) => cy(0.5, 0.7, h, [x, HULL_TOP + h / 2, 0], mats.buff, 8, { key: x }))}
        <Beam a={[96, HULL_TOP + 49, 0]} b={[-78, HULL_TOP + 45, 0]} r={0.08} m={mats.dark} />
        {shot.nest && cy(1.4, 1.2, 1.3, [NEST[0] + 0.7, NEST[1] - 0.2, 0], std("#5b4636"), 16)}
        {!xr && <Portholes lit={lit * flicker} />}
        {!xr && <LifeboatsOnDeck />}
        {xr && <Bulkheads t={t} shot={shot} />}
        <Gash t={t} />
      </group>
    </group>
  );
}

function Portholes({ lit }) {
  const mesh = useMemo(() => {
    const pts = [];
    for (const y of [3, 6.2, 9.2]) for (let x = -112; x < 112; x += 3.1) for (const s of [-1, 1]) pts.push([x + (y % 2), y, s * (hw(x) + 0.06)]);
    for (const y of [HULL_TOP + 1.6, HULL_TOP + 4.8]) for (let x = -80; x < 70; x += 3.4) for (const s of [-1, 1]) pts.push([x, y, s * (hw(x) * (y < 15 ? 0.78 : 0.7) * 1 + 0.06)]);
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.12), new THREE.MeshBasicMaterial({ color: "#ffd98a", toneMapped: false }), pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.userData.noink = true;
    return m;
  }, []);
  mesh.material.color.set(lit ? new THREE.Color(2.6, 2.0, 1.0) : new THREE.Color("#2e3a46"));
  return <primitive object={mesh} />;
}

function LifeboatsOnDeck() {
  const m = std("#f4f1ea");
  return [-60, -48, -36, -14, 8, 20, 34].flatMap((x) => [-1, 1].map((s) => bx([7, 1.4, 2.2], [x, HULL_TOP + 7.3, s * 9.4], m, { key: x + "_" + s })));
}

function Bulkheads({ t, shot }) {
  const nBh = shot === SHOTS[3] ? Math.floor(ramp(t, B.compart.start + 0.3, K.watertight + 0.6) * 15.99) : 15;
  const steel = std("#d6dbe2", { roughness: 0.5 });
  const hot = glow(3, 2.4, 0.5);
  const hl = shot.wallGap ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
  const water = std("#1f74d1", { roughness: 0.2, emissive: "#0b3c80", emissiveIntensity: 0.6 });
  const shell = std("#93a1b3", { transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const kTop = ramp(t, K.up - 0.4, K.up + 0.2);
  return (
    <group>
      {/* the hull outline (bottom + deck edge) so the x-ray reads */}
      <mesh geometry={slab(KEEL, KEEL + 0.6)} material={std("#6b7889")} />
      <mesh geometry={slab(HULL_TOP - 0.3, HULL_TOP)} material={shell} />
      {Array.from({ length: 15 }, (_, i) => {
        const k = i + 1;
        if (k > nBh) return null;
        const x = XB(k);
        const w = 2 * hw(x) * 0.97;
        return (
          <group key={k}>
            {bx([0.5, BH_TOP - KEEL, w], [x, (BH_TOP + KEEL) / 2, 0], hl > 0 ? std("#ffd23f", { emissive: "#c08a00", emissiveIntensity: hl }) : steel)}
            {shot.wallGap && <Arrow a={[x, BH_TOP + 0.3, w / 2 + 0.6]} b={[x, HULL_TOP - 0.4, w / 2 + 0.6]} k={kTop} color={[3, 0.5, 0.2]} r={0.35} />}
          </group>
        );
      })}
      {Array.from({ length: NC }, (_, k) => {
        const lvl = floodAt(t, k);
        if (lvl <= KEEL + 0.65) return null;
        const x0 = XB(k + 1), x1 = Math.min(XB(k), 134);
        const xm = (x0 + x1) / 2;
        const w = 2 * Math.min(hw(x0 + 0.5), hw(x1 - 0.5), hw(xm)) * 0.94;
        const prevFull = k >= 6 && floodAt(t, k - 1) >= HULL_TOP - 1 && lvl < HULL_TOP - 1;
        return (
          <group key={k}>
            {bx([x1 - x0 - 0.6, lvl - KEEL - 0.6, Math.max(1, w)], [xm, (lvl + KEEL + 0.6) / 2, 0], water, { castShadow: false })}
            {prevFull && <Spill t={t} x={x1} w={w} y0={BH_TOP} y1={lvl} />}
          </group>
        );
      })}
    </group>
  );
}
/** water spilling over the top of a bulkhead */
function Spill({ t, x, w, y0, y1 }) {
  const m = std("#5fb2ff", { transparent: true, opacity: 0.85, emissive: "#2b7fd6", emissiveIntensity: 0.6 });
  return (
    <group userData={{ noink: true }}>
      {bx([1.2, 1.2, w * 0.9], [x - 0.3, y0 + 0.8, 0], m, { castShadow: false })}
      {bx([0.5, Math.max(0.2, y0 - y1 + 1), w * 0.85], [x - 1.1, (y0 + y1) / 2, 0], m, { castShadow: false })}
      {Array.from({ length: 6 }, (_, i) => {
        const u = (t * 2 + i / 6) % 1;
        return <mesh key={i} position={[x - 1.4 - u * 1.2, lerp(y0 + 0.6, y1, u), (hash(i) - 0.5) * w * 0.8]} material={m}><sphereGeometry args={[0.6, 8, 6]} /></mesh>;
      })}
    </group>
  );
}

function Gash({ t }) {
  const x0 = gashFrom(t);
  if (x0 == null) return null;
  const x1 = 128;
  const pulse = 2.5 + Math.sin(t * 10) * 0.6;
  return (
    <group userData={{ noink: true }}>
      {Array.from({ length: Math.ceil((x1 - x0) / 4) }, (_, i) => {
        const x = x1 - i * 4 - 2;
        if (x < x0) return null;
        return <mesh key={i} position={[x, -3 + Math.sin(i * 1.7) * 0.6, hw(x) + 0.15]} rotation={[0, 0, Math.sin(i * 2.3) * 0.2]} material={glow(pulse, 0.5, 0.15)}><boxGeometry args={[3.4, 0.45, 0.2]} /></mesh>;
      })}
    </group>
  );
}

function Iceberg({ t, shot }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.22 * Math.sin(v.x * 5.1 + v.y * 2.3) * Math.cos(v.z * 4.3) + 0.12 * Math.sin(v.y * 9 + v.x * 3);
      v.multiplyScalar(n);
      if (v.y > 0.2) v.y *= 1.25;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  if (t < B.iceberg.start - 0.01 || t >= B.five.start) return null;
  const m = std("#e9f6ff", { flatShading: true, roughness: 0.5, emissive: "#6aa7d6", emissiveIntensity: 0.35 });
  return (
    <group position={[bergX(t), -4, BERG_Z]}>
      <mesh geometry={geo} material={m} scale={[22, 24, 13]} castShadow receiveShadow />
      <mesh geometry={geo} material={m} scale={[11, 13, 8]} position={[10, 14, -2]} rotation={[0.3, 1, 0]} castShadow />
    </group>
  );
}

function Lifeboats({ t, shot }) {
  if (!shot.boats) return null;
  const hull = std("#f4f1ea", { roughness: 0.7 });
  const boats = [[-20, 70, 0.3], [-40, 110, -0.4], [10, 95, 0.9], [-70, 60, 1.6], [30, 130, -1], [-5, 160, 0.2]];
  const people = [];
  boats.forEach(([x, z, a], i) => {
    for (let j = 0; j < 12; j++) {
      const u = (j % 6) / 5 - 0.5, v = j < 6 ? -0.6 : 0.6;
      people.push({ x: x + Math.cos(a) * u * 6 - Math.sin(a) * v, y: 0.6, z: z - Math.sin(a) * u * 6 - Math.cos(a) * v });
    }
  });
  return (
    <group>
      {boats.map(([x, z, a], i) => (
        <group key={i} position={[x, 0.15 + Math.sin(t * 1.4 + i) * 0.12, z]} rotation={[Math.sin(t + i) * 0.03, a, 0]}>
          {bx([8, 1.1, 2.6], [0, 0, 0], hull)}
          {bx([7.2, 0.4, 2.0], [0, 0.4, 0], std("#7a5532"))}
          <group position={[3.6, 1.6, 0]} userData={{ noink: true }}>
            <mesh material={glow(4, 2.8, 1)}><sphereGeometry args={[0.18, 8, 6]} /></mesh>
          </group>
          <pointLight position={[3.6, 2, 0]} intensity={10} distance={10} color="#ffc070" />
        </group>
      ))}
      <Crowd people={people} max={80} />
    </group>
  );
}

/** the ice cube tray demo (studio set) */
function Tray({ t }) {
  const cells = 6;
  const plastic = std("#bfe3ff", { roughness: 0.25, transparent: true, opacity: 0.55, depthWrite: false });
  const rim = std("#e8f5ff", { roughness: 0.3 });
  const water = std("#2b8cf0", { roughness: 0.15, emissive: "#0b4c9c", emissiveIntensity: 0.4 });
  const tilt = 0.18 * ramp(t, B.tray.start, B.tray.start + 1);
  const p = ramp(t, B.tray.start + 0.6, K.bow - 0.35);
  const cw = 0.9, wall = 0.42;
  const lv = (i) => clamp01(p * (cells + 0.5) - i) * (wall + 0.04);
  return (
    <group>
      <mesh position={[0, 0, -3]} material={std("#2a3550")}><planeGeometry args={[60, 30]} /></mesh>
      {bx([12, 4.4, 6], [0, 2.2, 0], woodMat([3, 1], "#8a5f36"))}
      <group position={[0, 4.75, 0.6]} rotation={[0, 0, -tilt]}>
        {bx([cells * cw + 0.12, 0.08, 1.2], [0, -0.04, 0], rim)}
        {Array.from({ length: cells + 1 }, (_, i) => bx([0.06, i === 0 || i === cells ? 0.7 : wall, 1.2], [-cells * cw / 2 + i * cw, (i === 0 || i === cells ? 0.7 : wall) / 2, 0], i === 0 || i === cells ? rim : plastic, { key: i }))}
        {bx([cells * cw, 0.6, 0.06], [0, 0.3, -0.6], plastic)}
        {bx([cells * cw, 0.6, 0.06], [0, 0.3, 0.6], plastic)}
        {Array.from({ length: cells }, (_, i) => {
          const h = lv(i);
          if (h <= 0.01) return null;
          const x = cells * cw / 2 - (i + 0.5) * cw;
          const spilling = h >= wall && i < cells - 1 && lv(i + 1) < wall;
          return (
            <group key={i}>
              {bx([cw - 0.08, h, 1.1], [x, h / 2, 0], water, { castShadow: false })}
              {spilling && (
                <group userData={{ noink: true }}>
                  {Array.from({ length: 5 }, (_, j) => {
                    const u = (t * 2.6 + j / 5) % 1;
                    return <mesh key={j} position={[x - cw / 2 - u * 0.15, wall + 0.06 - u * 0.25, (hash(j) - 0.5) * 0.8]} material={water}><sphereGeometry args={[0.05, 8, 6]} /></mesh>;
                  })}
                </group>
              )}
            </group>
          );
        })}
      </group>
      {/* the "bow" end: a tap pouring into the first cell */}
      {bx([0.3, 0.3, 0.3], [cells * cw / 2 - cw / 2 + 0.25, 6.4, 0.6], std("#9aa4ae", { metalness: 0.7 }))}
      {p < 1 && cy(0.04, 0.04, 1.5, [cells * cw / 2 - cw / 2 + 0.25, 5.6, 0.6], water, 8, { castShadow: false })}
      <directionalLight position={[3, 10, 6]} intensity={2.2} />
      <ambientLight intensity={0.6} />
    </group>
  );
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  if (shot.studio) {
    return (
      <>
        <CameraRig cam={cam} far={200} near={0.05} />
        <Post bloom={0.4} />
        <color attach="background" args={["#2a3550"]} />
        <Tray t={t} />
      </>
    );
  }
  const sky = skyOf(t, skyAt);
  const night = nightAt(t);
  const xr = shot.xray ? 1 : 0;
  return (
    <>
      <CameraRig cam={cam} far={4000} near={0.2} />
      <Post bloom={night ? 0.9 : 0.5} />
      <fog attach="fog" args={[sky.horizon.clone(), night ? 260 : 500, night ? 1500 : 2600]} />
      <Sky sky={sky} />
      <Stars k={night} />
      <Lit sky={sky} size={200} center={[0, 10, 0]} far={800} moon={night} />
      {!night && <Clouds t={t} sky={sky} />}
      <Water t={t} y={0} size={[5000, 5000]} pos={[0, 0]} tone={night ? "#16324a" : "#2a6a92"} speed={shot.noShip ? 0.6 : 6} repeat={70} opacity={xr ? 0.45 : 0.95} />
      {!shot.noShip && <Ship t={t} shot={shot} night={night} />}
      {shot.wake && <Puffs t={t} at={[-150, 0.5, 0]} n={16} spread={10} rise={1} size={4} tone="#ffffff" opacity={0.6} />}
      {!shot.noShip && !xr && !night && <Puffs t={t} at={[136, 0.5, 0]} n={8} spread={5} rise={1.5} size={2.2} tone="#ffffff" opacity={0.7} />}
      <Iceberg t={t} shot={shot} />
      {t >= K.scrapes && t < B.five.start && <Sparks t={t} at={[Math.max(60, bergX(t)), -0.5, 14.5]} n={30} spread={3.5} color={[5, 3.2, 1.2]} />}
      <Lifeboats t={t} shot={shot} />
      {night ? <pointLight position={[60, 60, 40]} intensity={night * 2000} distance={500} color="#9fb5ff" /> : null}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["unsinkable", "sank", "first", "voyage", "titanic", "southampton", "york", "sixteen", "watertight", "compartments", "four", "flooded", "iceberg", "right",
    "five", "six", "sea", "walls", "up", "ice", "cube", "tray", "bow", "spills", "next", "gone", "half", "fifteen", "hundred", "died"],
  hook: { lines: [["THEY", "CALLED", "IT"], ["UNSINKABLE"]], hot: ["UNSINKABLE"], to: B.sank.start - 0.08, size: 104 },
  cards: [
    { kind: "stat", from: K.first - 0.2, to: B.voyage.start - 0.05, top: "SANK ON ITS", big: "FIRST VOYAGE", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "year", from: K.y1912 - 0.1, to: B.compart.start - 0.05, tag: "APRIL", tagColor: "#2b82e4", year: "1912", sub: "RMS TITANIC SETS SAIL" },
    { kind: "stat", from: K.southampton - 0.1, to: B.compart.start - 0.05, y: 430, top: "SOUTHAMPTON", big: "TO NEW YORK", tilt: -2 },
    { kind: "stat", from: K.sixteen - 0.2, to: B.four.start - 0.05, top: "THE HULL HAD", big: "16 COMPARTMENTS", color: "#2b82e4" },
    { kind: "stat", from: K.four - 0.2, to: B.iceberg.start - 0.05, top: "4 FLOODED", big: "STILL FLOATS", color: "#16a34a", icon: <Check /> },
    { kind: "stat", from: K.iceberg - 0.2, to: B.five.start - 0.05, top: "APRIL 14, LATE AT NIGHT", big: "ICEBERG!", color: "#2b82e4", icon: <Icon.snow /> },
    { kind: "stat", from: K.five - 0.2, to: B.walls.start - 0.05, top: "OPENED TO THE SEA", big: "5 OR 6", color: "#e0461b", icon: <Icon.drop /> },
    { kind: "stat", from: K.walls - 0.1, to: B.tray.start - 0.05, top: "THE WALLS", big: "STOPPED TOO LOW", color: "#e0461b", icon: <Icon.cross /> },
    { kind: "stat", from: K.ice - 0.2, to: K.bow - 0.4, top: "LIKE AN", big: "ICE CUBE TRAY", color: "#2b82e4" },
    { kind: "stat", from: K.spills - 0.2, to: B.gone.start - 0.05, top: "WATER SPILLS", big: "INTO THE NEXT", color: "#2b82e4" },
    { kind: "stat", from: K.two - 0.1, to: B.boats.start - 0.05, top: "GONE IN", big: "2 HRS 40 MIN", color: "#e0461b", icon: <Icon.clock /> },
    { kind: "stat", from: K.half - 0.4, to: B.died.start - 0.05, top: "LIFEBOATS FOR", big: "ONLY HALF", color: "#c08a00" },
    { kind: "stat", from: K.fifteen - 0.1, to: B.cta.start - 0.05, top: "MORE THAN", big: "1,500 DIED", color: "#e0461b" },
  ],
  cta: { from: B.cta.start, q: ["Would taller walls", "have saved it?"], a: { text: "YES", at: B.cta.start + 1.3, color: "#22c55e" }, b: { text: "NO", at: B.cta.start + 1.7, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.05, "wave", 0.4);
  add(K.unsinkable - 0.1, "ding", 0.45);
  add(B.sank.start, "rumble", 0.5);
  add(K.first - 0.2, "thud", 0.45);
  add(K.y1912 - 0.1, "pop", 0.4);
  add(K.southampton - 0.1, "pop", 0.35);
  add(K.sixteen - 0.2, "pop", 0.4);
  add(K.watertight, "clank", 0.35);
  add(K.four - 0.2, "ding", 0.4);
  add(B.iceberg.start, "whoosh", 0.4);
  add(K.iceberg - 0.2, "pop", 0.45);
  add(K.scrapes - 0.1, "creak", 0.6);
  add(K.scrapes, "rumble", 0.6);
  add(K.five - 0.2, "pop", 0.4);
  add(K.sea, "wave", 0.45);
  add(K.walls - 0.1, "thud", 0.4);
  add(K.ice - 0.2, "pop", 0.4);
  add(K.bow - 0.3, "creak", 0.45);
  add(K.spills - 0.1, "wave", 0.45);
  add(K.next, "wave", 0.35);
  add(B.gone.start, "rumble", 0.55);
  add(K.gone - 0.2, "wave", 0.5);
  add(K.half - 0.3, "pop", 0.35);
  add(K.fifteen - 0.1, "thud", 0.35);
  add(B.cta.start, "pop", 0.45);
});

export const TITANIC_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Titanic = makeShow({ id: "titanic", World, Overlay, shots: SHOTS, sfx: SFX });
