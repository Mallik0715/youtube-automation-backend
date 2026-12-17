// Showcase short: "The Wobbly Bridge" (London's Millennium Bridge, June 2000).
// Narration: python scripts/showcase/tts.py remotion/showcase/wobbly/script.json assets/showcase/wobbly remotion/showcase/wobbly/timing.json
// World (1 unit ~ 1 m): the Thames flows along x; the bridge crosses it along z from the north bank (St Paul's,
// -z) to the south bank (Tate Modern, +z). Deck at DECK_Y; its sideways sway is exaggerated so it reads on a phone.
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon, Check } from "../common/cards";
import { Sky, Clouds, Lit, Skyline, Water, std, glow, bx, cy, sp, Beam, Arrow, Labels, skyOf, Walker, Crowd, pavingMat, grassMat, brickMat, concreteMat, signMat, Tree } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  wobbling: W("hook", "wobbling"),
  people: W("people", "people"),
  june: W("london", "june"),
  millennium: W("london", "millennium"),
  thames: W("london", "thames"),
  thousands: W("crowd", "thousands"),
  sway: W("sway", "sway"),
  sideways: W("sway", "sideways"),
  widen: W("steps", "widen"),
  time: W("steps", "time"),
  feet: W("push", "feet"),
  harder: W("push", "harder"),
  two: W("closed", "two"),
  closed: W("closed", "closed"),
  wobbly: W("closed", "wobbly"),
  dampers: W("fix", "dampers"),
  shock: W("fix", "shock"),
  reopened: W("reopen", "reopened"),
  since: W("reopen", "since"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ the bridge
const DECK_Y = 10;
const Z0 = -153, P1 = -72, P2 = 72, Z1 = 180; // north end, piers, south end
const SEG = 3;
const SEGS = Array.from({ length: Math.ceil((Z1 - Z0) / SEG) }, (_, i) => Z0 + SEG / 2 + i * SEG);
function spanShape(z) {
  if (z < P1) return Math.sin(Math.PI * (z - Z0) / (P1 - Z0)) * 0.5;
  if (z < P2) return Math.sin(Math.PI * (z - P1) / (P2 - P1));
  return Math.sin(Math.PI * (z - P2) / (Z1 - P2)) * 0.65;
}
const FREQ = 0.95; // Hz
function ampAt(t) {
  if (t < B.london.start) return 1.0;
  if (t < B.sway.start) return 0;
  if (t < B.steps.start) return lerp(0, 0.45, ramp(t, K.sway - 0.3, B.steps.start));
  if (t < B.push.start) return lerp(0.45, 0.65, ramp(t, B.steps.start, B.push.start));
  if (t < B.closed.start) return lerp(0.65, 1.15, ramp(t, B.push.start, K.harder + 0.3));
  if (t < B.fix.start) return lerp(1.15, 0, ramp(t, K.closed - 0.2, K.closed + 1.6));
  return 0;
}
const wave = (t) => Math.sin(t * Math.PI * 2 * FREQ);
export const deckX = (z, t) => ampAt(t) * spanShape(z) * wave(t);
/** walkers' sideways step, in time with the sway */
const stepX = (t) => (t >= B.steps.start && t < B.fix.start ? 0.18 * wave(t) * ramp(t, K.widen - 0.3, K.widen + 0.3) : 0);
const cableY = (z) => {
  if (z < P1) return lerp(DECK_Y + 0.8, DECK_Y + 2.6, ((z - Z0) / (P1 - Z0)) ** 2) - 0.0;
  if (z < P2) { const u = (z - P1) / (P2 - P1); return DECK_Y + 2.6 - Math.sin(Math.PI * u) * 2.3; }
  return lerp(DECK_Y + 2.6, DECK_Y + 0.8, ((z - P2) / (Z1 - P2)) ** 0.5);
};
const crowdAt = (t) => {
  if (t >= B.london.start && t < B.crowd.start) return 0.25;
  if (t >= B.closed.start && t < B.reopen.start) return 1 - ramp(t, B.closed.start, K.closed + 0.2);
  return 1;
};
const dampersAt = (t) => (t < B.fix.start ? 0 : ramp(t, K.dampers - 0.4, B.fix.end, (x) => x));

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.28, golden: 0.85 };
  if (t >= B.closed.start && t < B.fix.start) return { sunAngle: 0.55, storm: 0.35 };
  return { sunAngle: 0.85 };
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ from, ...o });
const Y = DECK_Y;
shot(0, { fov: 50, a: { pos: [1.2, Y + 2.1, 15], look: [0, Y + 1.3, 0] }, b: { pos: [1.0, Y + 2.0, 13], look: [0, Y + 1.3, 0] }, walkers: "towards", shake: [0.2, 2.9], shakeAmp: 0.05 });
shot(B.people.start, { fov: 46, a: { pos: [0.8, Y + 0.9, 13], look: [0, Y + 1.3, 2] }, b: { pos: [0.7, Y + 0.85, 12], look: [0, Y + 1.3, 2] }, walkers: "towards" });
shot(B.london.start, { fov: 50, fog: [700, 3000], a: { pos: [-200, 40, 290], look: [-10, 24, -120] }, b: { pos: [-160, 33, 240], look: [-10, 22, -110] },
  labels: [{ key: "bridge", from: K.millennium - 0.2 }, { key: "pauls", from: B.london.start + 0.6 }, { key: "thames", from: K.thames - 0.2 }] });
shot(B.crowd.start, { fov: 48, a: { pos: [70, 42, 70], look: [0, Y, 0] }, b: { pos: [60, 38, 58], look: [0, Y, -5] } });
shot(B.sway.start, { fov: 34, a: { pos: [0, Y + 16, 236], look: [0, Y, 0] }, b: { pos: [0, Y + 14, 224], look: [0, Y, 0] } });
shot(B.steps.start, { fov: 46, a: { pos: [0.4, Y + 1.7, 14], look: [0, Y + 1.1, 3] }, b: { pos: [0.3, Y + 1.6, 12.5], look: [0, Y + 1.1, 3] }, walkers: "row" });
shot(B.push.start, { fov: 46, a: { pos: [55, 70, 40], look: [0, Y, 0] }, b: { pos: [48, 64, 34], look: [0, Y, 0] }, arrows: true, shake: [K.harder - 0.3, B.closed.start], shakeAmp: 0.15 });
shot(B.closed.start, { fov: 46, a: { pos: [9, Y + 4, 205], look: [0, Y + 1.5, 176] }, b: { pos: [8, Y + 3.6, 199], look: [0, Y + 1.5, 176] }, barrier: true });
shot(B.fix.start, { fov: 54, a: { pos: [8, 2.5, 16], look: [0, Y - 0.4, -4] }, b: { pos: [7, 2.8, 13], look: [0, Y - 0.4, -6] }, labels: [{ key: "damper", from: K.dampers }] });
shot(B.reopen.start, { fov: 48, a: { pos: [-60, 30, 90], look: [0, Y, 10] }, b: { pos: [-52, 26, 76], look: [0, Y, 6] } });
shot(B.cta.start, { fov: 48, orbit: { center: [0, 0, 0], r: 170, h: 45, a0: 0.55, a1: 0.95 }, look: [0, 14, -60] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  bridge: { text: "MILLENNIUM BRIDGE", at: [-40, 50, 40], to: [0, Y + 1, 30], accent: "#ff4d3a" },
  pauls: { text: "ST PAUL'S", at: [-60, 90, -250], to: [-30, 60, -280], accent: "#f59e0b" },
  thames: { text: "RIVER THAMES", at: [-160, 30, 40], to: [-150, 0, 30], accent: "#2b82e4" },
  damper: { text: "DAMPERS", at: [-2.5, Y - 3, 2], to: [0, Y - 1.3, -2], accent: "#ff4d3a" },
};

// ------------------------------------------------------------------ pieces
function Deck({ t, kd }) {
  const meshes = useMemo(() => {
    const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.45, SEG + 0.02), new THREE.MeshStandardMaterial({ color: "#c9cfd6", roughness: 0.45, metalness: 0.5 }), SEGS.length);
    const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.1, SEG + 0.02), new THREE.MeshStandardMaterial({ color: "#e6ebef", roughness: 0.3, metalness: 0.6 }), SEGS.length * 2);
    const cable = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 6), new THREE.MeshStandardMaterial({ color: "#8a939c", roughness: 0.4, metalness: 0.7 }), SEGS.length * 8);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(6.4, 0.25, 0.35), new THREE.MeshStandardMaterial({ color: "#7f8a94", roughness: 0.5, metalness: 0.5 }), SEGS.length);
    const damper = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 8), new THREE.MeshStandardMaterial({ color: "#ff8a1a", roughness: 0.4, metalness: 0.4, emissive: "#ff5a00", emissiveIntensity: 0.35 }), SEGS.length * 2);
    [deck, rail, cable, arm, damper].forEach((m) => { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; });
    return { deck, rail, cable, arm, damper, o: new THREE.Object3D() };
  }, []);
  const { deck, rail, cable, arm, damper, o } = meshes;
  let ci = 0, di = 0;
  SEGS.forEach((z, i) => {
    const x = deckX(z, t);
    const xn = deckX(z + SEG, t);
    const yaw = Math.atan2(xn - x, SEG);
    o.position.set(x, DECK_Y, z); o.rotation.set(0, yaw, 0); o.scale.set(1, 1, 1); o.updateMatrix();
    deck.setMatrixAt(i, o.matrix);
    for (const s of [-1, 1]) {
      o.position.set(x + s * 2.05, DECK_Y + 0.75, z); o.updateMatrix();
      rail.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), o.matrix);
    }
    o.position.set(x, DECK_Y - 0.45, z); o.rotation.set(0, yaw, 0); o.updateMatrix();
    arm.setMatrixAt(i, o.matrix);
    // 4 cables each side, following the shallow sag
    const y0 = cableY(z), y1 = cableY(z + SEG);
    const dy = y1 - y0;
    const len = Math.hypot(SEG, dy, xn - x);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const off = s * (2.7 + j * 0.16);
      o.position.set(x + off + (xn - x) / 2, (y0 + y1) / 2 - 0.1 - j * 0.05 + (y0 - DECK_Y > 0 ? 0 : 0), z + SEG / 2);
      o.rotation.set(Math.atan2(SEG, dy) , 0, 0);
      o.scale.set(1, len, 1);
      o.updateMatrix();
      cable.setMatrixAt(ci++, o.matrix);
    }
    // the fix: diagonal dampers under the deck (every other segment, in V pairs)
    if (kd > 0 && i % 3 === 0 && (i / SEGS.length) < kd * 1.05) {
      for (const s of [-1, 1]) {
        o.position.set(x + s * 1.0, DECK_Y - 1.6, z); o.rotation.set(0, 0, s * 0.55); o.scale.set(1, 1, 1); o.updateMatrix();
        damper.setMatrixAt(di++, o.matrix);
      }
    }
  });
  deck.instanceMatrix.needsUpdate = true;
  rail.instanceMatrix.needsUpdate = true;
  cable.instanceMatrix.needsUpdate = true;
  arm.instanceMatrix.needsUpdate = true;
  cable.count = ci;
  damper.count = di;
  damper.instanceMatrix.needsUpdate = true;
  return (
    <group>
      <primitive object={deck} />
      <primitive object={rail} />
      <primitive object={cable} />
      <primitive object={arm} />
      <primitive object={damper} />
    </group>
  );
}

function Piers() {
  const c = std("#d7d9d6", { roughness: 0.7 });
  const steel = std("#aab2ba", { roughness: 0.4, metalness: 0.6 });
  return [P1, P2].map((z) => (
    <group key={z} position={[0, 0, z]}>
      {bx([3.2, 7, 6], [0, 2.5, 0], c)}
      <Beam a={[0, 5.5, 0]} b={[-3.2, DECK_Y + 2.6, 0]} r={0.55} m={steel} box />
      <Beam a={[0, 5.5, 0]} b={[3.2, DECK_Y + 2.6, 0]} r={0.55} m={steel} box />
    </group>
  ));
}

function Banks() {
  const stone = concreteMat([30, 2], "#b8ad98");
  const pave = pavingMat([30, 30], "#c4bcae");
  return (
    <group>
      {/* north bank (-z) and south bank (+z): embankment walls + ground at +5 */}
      {bx([3000, 6, 4], [0, 2, -150], stone)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 5, -900]} material={pave} receiveShadow><planeGeometry args={[3000, 1500]} /></mesh>
      {bx([3000, 6, 4], [0, 2, 168], stone)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 5, 918]} material={pave} receiveShadow><planeGeometry args={[3000, 1500]} /></mesh>
      {/* ramps up to the deck */}
      {bx([5, 5, 20], [0, 7.5, Z0 + 4], std("#d7d9d6"))}
      {bx([5, 5, 20], [0, 7.5, Z1 - 4], std("#d7d9d6"))}
      {Array.from({ length: 18 }, (_, i) => -120 + i * 14 + (i % 2) * 3).filter((x) => Math.abs(x) > 14).map((x, i) => <Tree key={i} at={[x, 5, -165]} s={1.6} />)}
      {Array.from({ length: 18 }, (_, i) => -110 + i * 14).filter((x) => Math.abs(x) > 14).map((x, i) => <Tree key={`s${i}`} at={[x, 5, 182]} s={1.6} />)}
    </group>
  );
}

/** St Paul's Cathedral (dome on a drum) and the Tate Modern (brick block + chimney) */
function Landmarks() {
  const stone = std("#e9e2d3", { roughness: 0.75 });
  const lead = std("#8f9a9b", { roughness: 0.5, metalness: 0.3 });
  const brick = brickMat([20, 10], "#8a4b33");
  return (
    <group>
      <group position={[-30, 5, -300]}>
        {bx([40, 24, 110], [0, 12, 0], stone)}
        {cy(17, 17, 16, [0, 32, 0], stone, 28)}
        {Array.from({ length: 24 }, (_, i) => cy(0.8, 0.8, 14, [Math.cos((i / 24) * Math.PI * 2) * 18, 32, Math.sin((i / 24) * Math.PI * 2) * 18], stone, 8, { key: i }))}
        <mesh position={[0, 40, 0]} material={lead} castShadow><sphereGeometry args={[16, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        {cy(2.5, 3, 8, [0, 59, 0], stone, 12)}
        {sp(1.4, [0, 64.5, 0], std("#d4a017", { metalness: 0.6, roughness: 0.3 }))}
        {bx([4, 30, 4], [-12, 15, 52], stone)}
        {bx([4, 30, 4], [12, 15, 52], stone)}
      </group>
      <group position={[20, 5, 250]}>
        {bx([160, 34, 60], [0, 17, 0], brick)}
        {bx([12, 99, 12], [0, 49.5, -26], brick)}
        <mesh position={[0, 30, -30.1]} material={signMat("TATE MODERN", { bg: "#8a4b33", fg: "#ffffff", font: "900 70px Arial" })}><planeGeometry args={[40, 7]} /></mesh>
      </group>
    </group>
  );
}

/** crowd on the deck (instanced dots) */
const PEOPLE = Array.from({ length: 520 }, (_, i) => ({ lane: (hash(i) - 0.5) * 3.2, z0: hash(i * 3.3), v: (hash(i * 7.1) > 0.5 ? 1 : -1) * (0.9 + hash(i + 5) * 0.6) }));
function DeckCrowd({ t, camPos }) {
  const n = Math.floor(PEOPLE.length * crowdAt(t));
  const st = stepX(t);
  const people = [];
  for (let i = 0; i < n; i++) {
    const p = PEOPLE[i];
    const span = Z1 - Z0 - 14;
    const z = Z0 + 7 + (((p.z0 * span + p.v * t) % span) + span) % span;
    if (z > -14 && z < 26 && Math.abs(camPos[2]) < 60 && camPos[1] < DECK_Y + 8) continue; // keep the close-up walkers' patch clear
    if (Math.hypot(camPos[0] - p.lane, camPos[1] - DECK_Y, camPos[2] - z) < 16) continue;
    people.push({ x: deckX(z, t) + p.lane + st, y: DECK_Y + 0.22, z, lean: st * 0.6 });
  }
  return <Crowd people={people} max={PEOPLE.length} />;
}

/** close-up toon walkers on the deck */
const TOWARDS = [
  { who: "walker", x: -0.9, z: 4, v: 1.1 },
  { who: "walker2", x: 0.8, z: 1, v: 1.2 },
  { who: "walker3", x: -0.2, z: -4, v: 1.0 },
  { who: "tourist", x: 1.3, z: -9, v: 1.15 },
];
const ROW = [
  { who: "walker", x: -1.2, z: 4.8 },
  { who: "walker3", x: 0.05, z: 5.2 },
  { who: "walker2", x: 1.25, z: 4.8 },
];
function Walkers({ t, shot, start, camPos }) {
  if (!shot.walkers) return null;
  const st = stepX(t);
  const list = shot.walkers === "row" ? ROW.map((w) => ({ ...w, v: 0.35 })) : TOWARDS;
  return list.map((w, i) => {
    const z = w.z + w.v * (t - start);
    const x = deckX(z, t) + w.x + st;
    const scared = ampAt(t) > 0.5;
    return <Walker key={i} who={w.who} pos={[x, DECK_Y + 0.22, z]} t={t + i * 0.13} camPos={camPos} emotion={scared ? (i % 2 ? "scared" : "surprised") : "happy"} rate={shot.walkers === "row" ? 4 : 6} lean={st * 0.9} />;
  });
}

function PushArrows({ t, shot }) {
  if (!shot.arrows) return null;
  const w = wave(t);
  const k = ramp(t, B.push.start + 0.1, K.feet);
  return [-40, -15, 10, 35].map((z, i) => {
    const x = deckX(z, t);
    const d = Math.sign(w) || 1;
    return <Arrow key={i} a={[x - d * 9, DECK_Y + 1.2, z]} b={[x - d * 3, DECK_Y + 1.2, z]} k={k * Math.min(1, Math.abs(w) * 1.6)} color={[3, 0.6, 0.2]} r={0.5} />;
  });
}

function Barrier({ t, shot }) {
  if (t < B.closed.start || t >= B.fix.start) return null;
  const tape = std("#ff4d3a", { roughness: 0.6 });
  const white = std("#ffffff", { roughness: 0.6 });
  const k = ramp(t, B.closed.start + 0.1, B.closed.start + 0.5, backOut);
  return [Z1 - 4, Z0 + 4].map((z) => (
    <group key={z} position={[0, DECK_Y + 0.3, z]} scale={[1, k, 1]}>
      {[-1.9, 1.9].map((x) => cy(0.08, 0.08, 1.4, [x, 0.7, 0], white, 6, { key: x }))}
      {Array.from({ length: 8 }, (_, i) => bx([0.48, 0.2, 0.06], [-1.68 + i * 0.48, 1.1, 0], i % 2 ? white : tape, { key: i }))}
      {Array.from({ length: 8 }, (_, i) => bx([0.48, 0.2, 0.06], [-1.68 + i * 0.48, 0.6, 0], i % 2 ? tape : white, { key: `b${i}` }))}
      <mesh position={[0, 2.1, 0.05]} material={signMat("CLOSED", { bg: "#ff4d3a", fg: "#ffffff", font: "900 92px Arial", border: "#ffffff" })}><planeGeometry args={[2.6, 0.75]} /></mesh>
    </group>
  ));
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  const kd = dampersAt(t);
  return (
    <>
      <CameraRig cam={cam} far={4000} />
      <Post bloom={0.55} />
      <fog attach="fog" args={[sky.horizon.clone(), ...(shot.fog || [260, 1500])]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={shot.fog ? 260 : 120} center={[0, DECK_Y, 0]} far={700} />
      <Clouds t={t} sky={sky} />
      <Water t={t} y={0} size={[4000, 320]} pos={[0, 9]} tone="#4f7f86" repeat={40} />
      <Banks />
      <Landmarks />
      <Skyline seed={11} rMin={330} rMax={900} n={110} hMin={18} hMax={90} keep={(x, z) => Math.abs(z) > 330} y={5} />
      <Skyline seed={12} rMin={170} rMax={320} n={40} hMin={14} hMax={40} keep={(x, z) => z < -200 && Math.abs(x + 30) > 45} y={5} />
      <Skyline seed={13} rMin={190} rMax={330} n={30} hMin={14} hMax={35} keep={(x, z) => z > 300 && Math.abs(x - 20) > 90} y={5} />
      <Piers />
      <Deck t={t} kd={kd} />
      <DeckCrowd t={t} camPos={cam.pos} />
      <Walkers t={t} shot={shot} start={start} camPos={cam.pos} />
      <PushArrows t={t} shot={shot} />
      <Barrier t={t} shot={shot} />
      {shot.labels && <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />}
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Feet = () => (
  <svg width="84" height="84" viewBox="0 0 84 84"><ellipse cx="28" cy="46" rx="11" ry="20" fill="#2b82e4" stroke="#16131f" strokeWidth="5" /><ellipse cx="58" cy="38" rx="11" ry="20" fill="#2b82e4" stroke="#16131f" strokeWidth="5" /></svg>
);
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["wobbling", "opening", "people", "walking", "millennium", "bridge", "thames", "thousands", "sway", "sideways", "balance", "widen", "steps", "time", "feet", "harder",
    "two", "days", "closed", "wobbly", "dampers", "shock", "absorbers", "reopened", "wobbled"],
  hook: { lines: [["THIS", "BRIDGE"], ["STARTED", "WOBBLING"]], hot: ["WOBBLING"], to: B.people.start - 0.08, size: 84 },
  cards: [
    { kind: "sticker", from: K.wobbling - 0.05, to: B.people.start - 0.05, x: 860, y: 640 },
    { kind: "stat", from: K.people - 0.2, to: B.london.start - 0.05, top: "CAUSED BY", big: "PEOPLE WALKING", color: "#e0461b", icon: <Feet /> },
    { kind: "year", from: K.june - 0.1, to: B.crowd.start - 0.05, tag: "LONDON", tagColor: "#2b82e4", year: "JUNE 2000", sub: "MILLENNIUM BRIDGE OPENS" },
    { kind: "stat", from: K.thousands - 0.1, to: B.sway.start - 0.05, top: "ON DAY ONE", big: "THOUSANDS CROSS" },
    { kind: "stat", from: K.sway - 0.2, to: B.steps.start - 0.05, top: "IT STARTS TO", big: "SWAY SIDEWAYS", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.widen - 0.1, to: B.push.start - 0.05, top: "WALKERS WIDEN", big: "THEIR STEPS", icon: <Feet /> },
    { kind: "stat", from: K.time - 0.1, to: B.push.start - 0.05, y: 430, top: "ALL TOGETHER", big: "IN TIME", color: "#c08a00", tilt: -2 },
    { kind: "stat", from: K.feet - 0.2, to: B.closed.start - 0.05, top: "FEET IN STEP", big: "PUSH IT HARDER", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.two - 0.1, to: B.fix.start - 0.05, top: "CLOSED AFTER", big: "2 DAYS", color: "#e0461b", icon: <Icon.cross /> },
    { kind: "stat", from: K.wobbly - 0.3, to: B.fix.start - 0.05, y: 430, top: "NICKNAME", big: "THE WOBBLY BRIDGE", color: "#c08a00", tilt: -2 },
    { kind: "stat", from: K.dampers - 0.1, to: B.reopen.start - 0.05, top: "THE FIX", big: "DAMPERS", color: "#e0461b" },
    { kind: "stat", from: K.shock - 0.1, to: B.reopen.start - 0.05, y: 430, top: "LIKE GIANT", big: "SHOCK ABSORBERS", tilt: -2 },
    { kind: "year", from: K.reopened - 0.1, to: B.cta.start - 0.05, tag: "REOPENED", tagColor: "#16a34a", year: "2002", sub: "NO WOBBLE SINCE" },
    { kind: "stat", from: K.since - 0.2, to: B.cta.start - 0.05, y: 430, top: "STEADY", big: "EVER SINCE", color: "#16a34a", icon: <Check />, tilt: -2 },
  ],
  cta: { from: B.cta.start, q: ["Would you have", "walked across it?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "creak", 0.5);
  add(0.6, "rumble", 0.35);
  add(K.wobbling - 0.05, "pop", 0.4);
  add(K.people - 0.2, "pop", 0.35);
  add(K.june - 0.1, "pop", 0.4);
  add(B.london.start + 0.2, "wave", 0.3);
  add(K.thousands - 0.1, "pop", 0.35);
  add(K.sway - 0.2, "creak", 0.5);
  add(K.sideways, "whoosh", 0.35);
  for (let i = 0; i < 6; i++) add(K.widen + i * 0.53, "tick", 0.3);
  add(K.time - 0.1, "pop", 0.35);
  add(K.feet - 0.2, "riser", 0.35);
  add(K.harder, "rumble", 0.5);
  add(K.harder + 0.2, "creak", 0.5);
  add(K.two - 0.1, "thud", 0.5);
  add(K.closed - 0.1, "clank", 0.35);
  add(K.wobbly - 0.3, "ding", 0.4);
  for (let i = 0; i < 5; i++) add(K.dampers + i * 0.5, "clank", 0.3);
  add(K.shock - 0.1, "hiss", 0.35);
  add(K.reopened - 0.1, "ding", 0.45);
  add(K.since - 0.2, "pop", 0.35);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const WOBBLY_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Wobbly = makeShow({ id: "wobbly", World, Overlay, shots: SHOTS, sfx: SFX });
