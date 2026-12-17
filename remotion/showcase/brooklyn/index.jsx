// Showcase short: "They Dug Under a River Inside Giant Boxes" (Brooklyn Bridge caissons, 1870-1883).
// Narration: python scripts/showcase/tts.py remotion/showcase/brooklyn/script.json assets/showcase/brooklyn remotion/showcase/brooklyn/timing.json
// World (1 unit ~ 1 m): the East River runs along x; the bridge runs along z from Manhattan (-z) to Brooklyn (+z),
// towers at z = -ZT / +ZT. Section shots cut the river open at x = 0 around the Brooklyn tower (camera on +x).
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon } from "../common/cards";
import { Check } from "../common/kit";
import { Sky, Clouds, Lit, Water, std, glow, texMat, speckle, bx, cy, sp, Beam, Arrow, Labels, Cast, skyOf, Puffs, Crowd, Walker, woodMat, brickMat, concreteMat, Skyline, Tree } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  river: W("hook", "river"),
  boxes: W("boxes", "boxes"),
  y1870: W("nyc", "1870"),
  brooklyn: W("nyc", "brooklyn"),
  wooden: W("caisson", "wooden"),
  bottom: W("caisson", "bottom"),
  sunk: W("caisson", "sunk"),
  air: W("air", "air"),
  water: W("air", "water"),
  candle: W("air", "candle"),
  deeper: W("sink", "deeper"),
  tower: W("sink", "tower"),
  sick: W("bends", "sick"),
  bendsW: W("bends", "bends"),
  fizzy: W("fizzy", "fizzy"),
  bubbles: W("fizzy", "bubbles"),
  roebling: W("roebling", "roebling"),
  ill: W("roebling", "ill"),
  window: W("telescope", "window"),
  telescope: W("telescope", "telescope"),
  emily: W("emily", "emily"),
  instructions: W("emily", "instructions"),
  y1883: W("first", "1883"),
  first: W("first", "first"),
  cross: W("first", "cross"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ layout
const ZT = 243; // towers at -ZT / +ZT
const ZA = 520; // anchorages
const DECK = 41;
const TOP = 84;
const BED = -10;
const CW = 18; // caisson half length along z
const CX = 15.5; // caisson depth along x (section keeps x <= 0)
/** caisson cutting-edge height (sinks through the beats) */
const caissonY = (t) => {
  if (t < B.nyc.start) return -15;
  if (t < B.sink.start) return BED - 1.5;
  if (t < B.bends.start) return lerp(BED - 1.5, -19, ramp(t, B.sink.start, B.sink.end, easeInOut));
  return -19;
};
const ROOF = 6, CHAMBER = 3;
/** top of the masonry above the caisson roof */
const masonryTop = (t) => {
  const roof = caissonY(t) + CHAMBER + ROOF;
  if (t < B.nyc.start) return roof + 6;
  if (t < B.sink.start) return roof + 4;
  if (t < B.bends.start) return lerp(roof + 4, 6, ramp(t, B.sink.start + 0.3, B.sink.end, easeOut));
  return 6;
};
/** bridge completeness: 0 none, 1 towers, 2 + cables, 3 + deck */
const bridgeAt = (t) => {
  if (t < B.nyc.start) return { towers: 0, cables: 0, deck: 0 };
  if (t < B.roebling.start) return { towers: ramp(t, B.nyc.start + 1, B.nyc.end) * 0.12, cables: 0, deck: 0 };
  if (t < B.first.start) return { towers: 1, cables: ramp(t, B.roebling.start, B.emily.end), deck: ramp(t, B.telescope.start, B.first.start) * 0.85 };
  return { towers: 1, cables: 1, deck: 1 };
};
const sectionShot = (shot) => !!shot.section;

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.28, golden: 0.9 };
  if (t >= B.first.start) return { sunAngle: 0.6, golden: 0.3 };
  return { sunAngle: 0.85 };
}

// ------------------------------------------------------------------ shots
const HOUSE = [25, 10, 420]; // Roebling's room (floor height) on Brooklyn Heights, window facing -z
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const cy0 = caissonY(1);
const diggers = (y) => [
  { who: "worker", at: [-3.6, y, ZT - 2.3], emotion: "neutral" },
  { who: "builder", at: [-6.5, y, ZT + 0.3], emotion: "neutral" },
  { who: "worker2", at: [-4.4, y, ZT + 2.5], emotion: "worried" },
];
shot(0, { fov: 50, section: true, a: { pos: [9, cy0 + 2.0, ZT + 2], look: [-6, cy0 + 1.3, ZT] }, b: { pos: [7.5, cy0 + 1.9, ZT + 1.5], look: [-6, cy0 + 1.3, ZT] }, cast: diggers(cy0) });
shot(B.boxes.start, { fov: 50, section: true, a: { pos: [55, -7, ZT + 3], look: [-6, -9, ZT] }, b: { pos: [80, -5, ZT + 4], look: [-6, -8, ZT] }, labels: [{ key: "caisson", from: K.boxes - 0.2 }], cast: diggers(cy0) });
shot(B.nyc.start, { fov: 50, a: { pos: [380, 60, 420], look: [0, 10, 0] }, b: { pos: [300, 48, 340], look: [0, 12, 0] }, ghost: true, labels: [{ key: "river", from: B.nyc.start + 0.8 }, { key: "manhattan", from: K.brooklyn - 0.6 }, { key: "brooklyn", from: K.brooklyn }] });
shot(B.caisson.start, { fov: 50, section: true, a: { pos: [82, 4, ZT + 6], look: [-6, -7, ZT] }, b: { pos: [70, 0, ZT + 5], look: [-6, -8, ZT] }, labels: [{ key: "open", from: K.bottom - 0.3 }], cast: diggers(BED - 1.5) });
shot(B.air.start, { fov: 50, section: true, a: { pos: [40, -6, ZT + 2], look: [-5, -9, ZT] }, b: { pos: [34, -7, ZT + 2], look: [-5, -9.5, ZT] }, airFlow: true, cast: diggers(BED - 1.5) });
shot(B.sink.start, { fov: 52, section: true, a: { pos: [85, 2, ZT + 6], look: [-6, -8, ZT] }, b: { pos: [92, 6, ZT + 6], look: [-6, -5, ZT] } });
shot(B.bends.start, { fov: 46, a: { pos: [33, 3.4, ZT + 24], look: [30, 2.4, ZT + 17] }, b: { pos: [32.6, 3.2, ZT + 22.5], look: [30, 2.4, ZT + 17] }, barge: true,
  cast: [{ who: "worker2", at: [30.8, 1.4, ZT + 17.4], emotion: "scared" }, { who: "builder", at: [29, 1.4, ZT + 16.6], emotion: "worried" }] });
shot(B.fizzy.start, { fov: 40, a: { pos: [FZ()[0] + 2.2, FZ()[1] + 1.4, FZ()[2] + 3.2], look: [FZ()[0], FZ()[1] + 0.9, FZ()[2]] }, b: { pos: [FZ()[0] + 1.8, FZ()[1] + 1.3, FZ()[2] + 2.6], look: [FZ()[0], FZ()[1] + 1.0, FZ()[2]] }, fizzy: true });
shot(B.roebling.start, { fov: 44, a: { pos: [HOUSE[0] - 1, HOUSE[1] + 1.9, HOUSE[2] + 6.5], look: [HOUSE[0] - 1, HOUSE[1] + 1.4, HOUSE[2] + 1] }, b: { pos: [HOUSE[0] - 0.8, HOUSE[1] + 1.8, HOUSE[2] + 5.8], look: [HOUSE[0] - 1, HOUSE[1] + 1.4, HOUSE[2] + 1] },
  cast: [{ who: "victorian", at: [HOUSE[0] - 1, HOUSE[1], HOUSE[2] + 1.5], emotion: "worried" }], room: true });
shot(B.telescope.start, { fov: 46, a: { pos: [HOUSE[0] + 1.6, HOUSE[1] + 1.9, HOUSE[2] + 3.6], look: [HOUSE[0] - 0.7, HOUSE[1] + 1.9, HOUSE[2] - 3] }, b: { pos: [HOUSE[0] + 1.3, HOUSE[1] + 1.9, HOUSE[2] + 3.0], look: [HOUSE[0] - 0.7, HOUSE[1] + 1.9, HOUSE[2] - 3] },
  cast: [{ who: "victorian", at: [HOUSE[0] + 0.45, HOUSE[1], HOUSE[2] + 0.5], emotion: "neutral" }], room: true, scope: true });
shot(B.emily.start, { fov: 46, a: { pos: [3.2, DECK + 5.2, 310], look: [0, DECK + 4.4, 299] }, b: { pos: [2.8, DECK + 5.0, 307.5], look: [0, DECK + 4.4, 299] },
  cast: [{ who: "engineer", at: [-1.3, DECK + 3.2, 299.5], emotion: "happy" }, { who: "builder", at: [-0.2, DECK + 3.2, 298], emotion: "neutral" }], emily: true });
shot(B.first.start, { fov: 46, a: { pos: [1.5, DECK + 4.2, 30], look: [0, DECK + 3.4, 8] }, b: { pos: [1.3, DECK + 4.1, 26], look: [0, DECK + 3.4, 8] }, opening: true });
shot(B.cta.start, { fov: 48, orbit: { center: [0, 0, 0], r: 340, h: 70, a0: 1.0, a1: 1.35 }, look: [0, 45, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);
function FZ() { return [520, 6, 420]; }

const LABELS = {
  caisson: { text: "CAISSON", at: [4, 8, ZT + 12], to: [-2, BED - 4, ZT + 10], accent: "#f59e0b" },
  open: { text: "OPEN AT THE BOTTOM", at: [6, -26, ZT + 8], to: [-2, BED - 1.6, ZT + 10], accent: "#ff4d3a" },
  river: { text: "EAST RIVER", at: [160, 30, 90], to: [140, 0, 60], accent: "#2b82e4" },
  manhattan: { text: "MANHATTAN", at: [-40, 60, -420], to: [-40, 20, -420], accent: "#f59e0b" },
  brooklyn: { text: "BROOKLYN", at: [80, 50, 420], to: [80, 15, 420], accent: "#16a34a" },
};

// ------------------------------------------------------------------ materials
const graniteMat = (clip) => {
  const m = texMat(`granite${clip ? "c" : ""}`, 256, 256, (g, w, h) => {
    g.fillStyle = "#b9ac98"; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2200, ["#a3967f", "#cdc2ae", "#8f836e"], 3);
    g.strokeStyle = "rgba(90,80,65,0.35)"; g.lineWidth = 2;
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  }, { roughness: 0.9 }, [4, 8]);
  if (clip && !m.clippingPlanes) { m.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)]; m.clipShadows = true; }
  return m;
};
const bedMat = () => texMat("riverbed", 256, 256, (g, w, h) => {
  const bands = ["#6d5a3e", "#5e4c34", "#7a6747", "#4f4030"];
  for (let i = 0; i < 6; i++) { g.fillStyle = bands[i % 4]; g.fillRect(0, (i * h) / 6, w, h / 6 + 1); }
  speckle(g, w, h, 1600, ["#3d3022", "#8f7d5c"], 4);
  for (let i = 0; i < 26; i++) { g.fillStyle = "#7f7f78"; g.beginPath(); g.ellipse(hash(i) * w, hash(i + 3) * h, 6 + hash(i + 1) * 10, 4 + hash(i + 2) * 6, 0, 0, Math.PI * 2); g.fill(); }
}, { roughness: 1 }, [6, 2]);
const timberMat = () => woodMat([3, 1], "#8a5f36");

// ------------------------------------------------------------------ the bridge
function Tower({ z, h, clip }) {
  if (h <= 0) return null;
  const g = graniteMat(clip);
  const top = 6 + (TOP + 6 - 6) * h;
  const H = top;
  return (
    <group position={[0, 0, z]}>
      {/* base up to the deck */}
      {bx([42, Math.min(H, DECK + 2) - 0 + 6, 20], [0, (Math.min(H, DECK + 2) - 6) / 2, 0], g)}
      {H > DECK + 2 && (
        <group>
          {[[-17, 8], [0, 8], [17, 8]].map(([x, w], i) => bx([w, Math.min(H, 74) - DECK, 20], [x, DECK + (Math.min(H, 74) - DECK) / 2, 0], g, { key: i }))}
          {H > 66 && [-8.5, 8.5].map((x) => (
            <group key={x}>
              <mesh position={[x - 2.2, 68.5, 0]} rotation={[0, 0, -0.62]} material={g} castShadow><boxGeometry args={[6, 10, 20]} /></mesh>
              <mesh position={[x + 2.2, 68.5, 0]} rotation={[0, 0, 0.62]} material={g} castShadow><boxGeometry args={[6, 10, 20]} /></mesh>
            </group>
          ))}
          {H > 74 && bx([42, H - 74, 20], [0, 74 + (H - 74) / 2, 0], g)}
          {H > 80 && bx([44, 1.6, 22], [0, H - 0.8, 0], g)}
        </group>
      )}
    </group>
  );
}

/** catenary-ish cable height */
function cableY(z) {
  const az = Math.abs(z);
  if (az <= ZT) return TOP + 1 - 39 * (1 - (z / ZT) ** 2);
  const u = (az - ZT) / (ZA - ZT);
  return lerp(TOP + 1, 24, u) - 10 * Math.sin(Math.PI * u);
}
const CABLES_X = [-12, -4, 4, 12];
function Cables({ k }) {
  const meshes = useMemo(() => {
    const steel = new THREE.MeshStandardMaterial({ color: "#5d6670", roughness: 0.5, metalness: 0.5 });
    const thin = new THREE.MeshStandardMaterial({ color: "#3d444c", roughness: 0.6, metalness: 0.4 });
    const segs = [];
    for (let z = -ZA; z < ZA; z += 8) segs.push(z);
    const main = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, 1, 8), steel, segs.length * 4);
    const hang = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 4), thin, segs.length * 4);
    const stay = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 4), thin, 4 * 4 * 2 * 12);
    const o = new THREE.Object3D();
    let mi = 0, hi = 0, si = 0;
    const put = (mesh, a, b, idx) => {
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
      const d = Bv.clone().sub(A);
      o.position.copy(A.clone().add(Bv).multiplyScalar(0.5));
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      o.scale.set(1, d.length(), 1);
      o.updateMatrix();
      mesh.setMatrixAt(idx, o.matrix);
    };
    for (const x of CABLES_X) for (const z of segs) {
      put(main, [x, cableY(z), z], [x, cableY(z + 8), z + 8], mi++);
      const yc = cableY(z + 4);
      if (yc > DECK + 2) put(hang, [x, yc, z + 4], [x, DECK + 1, z + 4], hi++);
    }
    // the diagonal stays fanning out from each tower top
    for (const x of CABLES_X) for (const zt of [-ZT, ZT]) for (const dir of [-1, 1]) for (let i = 1; i <= 12; i++) {
      put(stay, [x, TOP - 2, zt], [x, DECK + 1, zt + dir * i * 9], si++);
    }
    [main, hang, stay].forEach((m) => { m.castShadow = true; m.frustumCulled = false; });
    main.count = mi; hang.count = hi; stay.count = si;
    return { main, hang, stay, mi, hi, si };
  }, []);
  if (k <= 0) return null;
  meshes.main.count = Math.round(meshes.mi * Math.min(1, k * 1.6));
  meshes.hang.count = Math.round(meshes.hi * clamp01((k - 0.4) / 0.6));
  meshes.stay.count = Math.round(meshes.si * clamp01((k - 0.6) / 0.4));
  return (
    <group>
      <primitive object={meshes.main} />
      <primitive object={meshes.hang} />
      <primitive object={meshes.stay} />
    </group>
  );
}

function Deck({ k }) {
  if (k <= 0) return null;
  const len = 2 * ZA * k;
  const steel = std("#6b5a4a", { roughness: 0.7 });
  const walk = woodMat([2, 80], "#a07850");
  return (
    <group>
      {bx([26, 2.2, len], [0, DECK, 0], steel)}
      {bx([5, 0.4, len], [0, DECK + 3, 0], walk)}
      {bx([0.2, 1.1, len], [-2.6, DECK + 3.7, 0], std("#2b2b2b"))}
      {bx([0.2, 1.1, len], [2.6, DECK + 3.7, 0], std("#2b2b2b"))}
      {bx([1, 2.8, len], [-2, DECK + 1.6, 0], steel)}
      {bx([1, 2.8, len], [2, DECK + 1.6, 0], steel)}
    </group>
  );
}

function Anchorages() {
  const g = graniteMat(false);
  return [-ZA, ZA].map((z) => bx([46, 28, 40], [0, 14 + 5, z + Math.sign(z) * 12], g, { key: z }));
}

/** dotted ghost of the future bridge */
function GhostBridge({ t, shot }) {
  if (!shot.ghost) return null;
  const k = ramp(t, B.nyc.start + 0.5, K.brooklyn + 0.3);
  const m = glow(2.6, 2.0, 0.6, { transparent: true, opacity: 0.55 * k, depthWrite: false });
  const pts = [];
  for (let z = -ZA; z <= ZA; z += 14) pts.push([0, cableY(z), z]);
  return (
    <group userData={{ noink: true }}>
      {pts.map((p, i) => <mesh key={i} position={p} material={m}><sphereGeometry args={[1.6, 8, 6]} /></mesh>)}
      {[-ZT, ZT].map((z) => <mesh key={z} position={[0, TOP / 2, z]} material={m}><boxGeometry args={[42, TOP, 20]} /></mesh>)}
      <mesh position={[0, DECK, 0]} material={m}><boxGeometry args={[26, 1, ZA * 2]} /></mesh>
    </group>
  );
}

// ------------------------------------------------------------------ the river section
function Section({ t, shot }) {
  const yb = caissonY(t);
  const roofTop = yb + CHAMBER + ROOF;
  const mt = masonryTop(t);
  const g = graniteMat(false);
  const wood = timberMat();
  const water = std("#2a6fa8", { transparent: true, opacity: 0.62, roughness: 0.1, depthWrite: false });
  const bed = bedMat();
  const z0 = ZT - CW, z1 = ZT + CW;
  const L = 130;
  return (
    <group>
      {/* the riverbed, cut open at x = 0 (with the hole the caisson has dug) */}
      {bx([L, 90 + (BED - 0), z0 - (ZT - L)], [-L / 2, -45 + BED / 2 - 0, (ZT - L + z0) / 2], bed)}
      {bx([L, 90 + BED, ZT + L - z1], [-L / 2, -45 + BED / 2, (z1 + ZT + L) / 2], bed)}
      {bx([L - CX, 90 + BED, CW * 2], [-CX - (L - CX) / 2, -45 + BED / 2, ZT], bed)}
      {bx([CX, 90 + yb - 0.6, CW * 2], [-CX / 2, (-90 + yb - 0.6) / 2, ZT], bed)}
      {/* water around (not over) the caisson + masonry column */}
      <group userData={{ noink: true }}>
        {bx([L, -BED, z0 - (ZT - L)], [-L / 2, BED / 2, (ZT - L + z0) / 2], water, { castShadow: false, receiveShadow: false })}
        {bx([L, -BED, ZT + L - z1], [-L / 2, BED / 2, (z1 + ZT + L) / 2], water, { castShadow: false, receiveShadow: false })}
        {bx([L - CX, -BED, CW * 2], [-CX - (L - CX) / 2, BED / 2, ZT], water, { castShadow: false, receiveShadow: false })}
        <mesh position={[15, BED / 2, ZT]} renderOrder={2}><boxGeometry args={[30, -BED, 120]} /><meshStandardMaterial color="#2a78b8" transparent opacity={0.3} depthWrite={false} roughness={0.1} /></mesh>
        {roofTop < 0 && mt < 0 && bx([CX, -mt, CW * 2], [-CX / 2, mt / 2, ZT], water, { castShadow: false, receiveShadow: false })}
      </group>
      {/* caisson: thick timber roof + sloped walls around the working chamber */}
      {bx([CX, ROOF, CW * 2], [-CX / 2, yb + CHAMBER + ROOF / 2, ZT], wood)}
      {bx([2.2, CHAMBER, CW * 2], [-CX + 1.1, yb + CHAMBER / 2, ZT], wood)}
      {bx([CX, CHAMBER, 2.2], [-CX / 2, yb + CHAMBER / 2, z0 + 1.1], wood)}
      {bx([CX, CHAMBER, 2.2], [-CX / 2, yb + CHAMBER / 2, z1 - 1.1], wood)}
      {/* masonry built on top as it sinks */}
      {bx([CX, Math.max(0.1, mt - roofTop), CW * 1.7], [-CX / 2, roofTop + (mt - roofTop) / 2, ZT], g)}
      {/* shafts + air pipe */}
      {cy(1.2, 1.2, Math.max(0.1, 3 - roofTop + ROOF), [-6, (roofTop - ROOF + 3) / 2, ZT - 7], std("#5b4636"), 12)}
      {cy(0.35, 0.35, Math.max(0.1, 4 - roofTop + ROOF), [-2.5, (roofTop - ROOF + 4) / 2, ZT + 6], std("#3f4a55", { metalness: 0.5 }), 8)}
      {/* candles in the chamber */}
      {[-12, -6, 0, 6, 12].map((dz, i) => (
        <group key={i} position={[-CX + 2.4, yb + 1.6, ZT + dz]} userData={{ noink: true }}>
          <mesh material={glow(4, 2.6, 0.9)} scale={1 + 0.15 * Math.sin(t * 13 + i)}><sphereGeometry args={[0.13, 8, 6]} /></mesh>
        </group>
      ))}
      <pointLight position={[-6, yb + 2.2, ZT]} intensity={140} distance={26} color="#ffb565" />
      <pointLight position={[-6, yb + 2.2, ZT + 10]} intensity={80} distance={20} color="#ffb565" />
      {/* barge with the air compressor */}
      <group position={[-30, 0.6, ZT + 12]}>
        {bx([14, 1.6, 8], [0, 0, 0], woodMat([2, 1], "#6e4d2e"))}
        {cy(1.4, 1.4, 4, [2, 2.6, 0], std("#2f3237", { metalness: 0.5 }), 12, { rotation: [0, 0, Math.PI / 2] })}
        {cy(0.4, 0.5, 6, [-3, 3.6, 0], std("#222"), 8)}
      </group>
      <Puffs t={t} at={[-33, 7, ZT + 12]} n={8} spread={2} rise={9} size={1.4} tone="#9aa0a6" opacity={0.5} />
      <Beam a={[-28, 1, ZT + 12]} b={[-2.5, 1, ZT + 6]} r={0.35} m={std("#3f4a55", { metalness: 0.5 })} />
      {shot.airFlow && <AirFlow t={t} yb={yb} roofTop={roofTop} />}
    </group>
  );
}
function AirFlow({ t, yb, roofTop }) {
  const k = ramp(t, K.air - 0.2, K.air + 0.4);
  const kw = ramp(t, K.water - 0.3, K.water + 0.2);
  return (
    <group userData={{ noink: true }}>
      {Array.from({ length: 4 }, (_, i) => {
        const y = 1 - ((t * 2.4 + i * 0.25) % 1) * (2 - roofTop + ROOF + 1);
        return <Arrow key={i} a={[-2.5 + 0.8, y + 1.5, ZT + 6]} b={[-2.5 + 0.8, y, ZT + 6]} k={k} color={[2.6, 2.6, 3.2]} r={0.18} />;
      })}
      {[-1, 1].map((s) => <Arrow key={s} a={[-6, yb + 0.6, ZT + s * (CW - 5)]} b={[-6, yb + 0.6, ZT + s * (CW + 4)]} k={kw} color={[0.4, 1.4, 3.2]} r={0.35} />)}
    </group>
  );
}

// ------------------------------------------------------------------ city + set pieces
function Shores() {
  const ground = texMat("bkground", 256, 256, (g, w, h) => { g.fillStyle = "#8b8172"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ["#7a7062", "#9c9282"], 3); }, { roughness: 1 }, [40, 40]);
  const pier = woodMat([1, 6], "#6e4d2e");
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 5, -1100]} material={ground} receiveShadow><planeGeometry args={[3000, 1600]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 5, 1100]} material={ground} receiveShadow><planeGeometry args={[3000, 1600]} /></mesh>
      {bx([3000, 8, 4], [0, 1, -300], concreteMat([40, 1], "#8a8070"))}
      {bx([3000, 8, 4], [0, 1, 300], concreteMat([40, 1], "#8a8070"))}
      {[-260, -120, 90, 220].map((x, i) => bx([10, 1.2, 50], [x, 2.6, (i % 2 ? 1 : -1) * 280], pier, { key: x }))}
    </group>
  );
}
const PAL19 = ["#a8553a", "#8a4b33", "#c9a46a", "#9c6a46", "#b9b0a0", "#7a5a45"];
function Ships({ t }) {
  const hull = std("#2b2b33");
  const sail = std("#f4efe2", { side: THREE.DoubleSide });
  return [[-200, -60, 0.6], [150, 80, -0.5], [-60, 140, 0.3]].map(([x0, z, v], i) => {
    const x = x0 + t * v * 3;
    return (
      <group key={i} position={[x, 0.5, z]} rotation={[0, v > 0 ? 0 : Math.PI, 0]}>
        {bx([16, 2.4, 4], [0, 0.6, 0], hull)}
        {cy(0.2, 0.25, 16, [0, 9, 0], std("#5b4636"), 6)}
        {bx([0.1, 9, 7], [0, 10, 0], sail, { rotation: [0, Math.PI / 2, 0] })}
      </group>
    );
  });
}

/** Roebling's room: window facing the bridge (-z), telescope on a tripod */
function Room({ t, shot }) {
  if (!shot.room) return null;
  const [x, y, z] = HOUSE;
  const wall = std("#d8c3a0", { roughness: 0.9 });
  const trim = std("#5b3a22", { roughness: 0.8 });
  const brass = std("#c8a04a", { metalness: 0.6, roughness: 0.35 });
  const W = 8;
  return (
    <group>
      {/* walls around the camera; the -z wall has a big window */}
      {bx([W, 0.3, 10], [x, y - 0.15, z + 3], woodMat([3, 3], "#7a5532"))}
      {bx([W, 0.3, 10], [x, y + 4.2, z + 3], wall)}
      {bx([0.3, 4.4, 10], [x - W / 2, y + 2.1, z + 3], wall)}
      {bx([0.3, 4.4, 10], [x + W / 2, y + 2.1, z + 3], wall)}
      {bx([W, 1.0, 0.3], [x, y + 0.5, z - 2], wall)}
      {bx([W, 1.0, 0.3], [x, y + 3.9, z - 2], wall)}
      {bx([2, 2.4, 0.3], [x - 3, y + 2.2, z - 2], wall)}
      {bx([2, 2.4, 0.3], [x + 3, y + 2.2, z - 2], wall)}
      {bx([4.2, 0.12, 0.4], [x, y + 1.02, z - 2], trim)}
      {bx([0.12, 2.4, 0.35], [x, y + 2.2, z - 2], trim)}
      {bx([W, 4.4, 0.3], [x, y + 2.1, z + 8], wall)}
      {/* curtains */}
      {bx([1.0, 2.8, 0.2], [x - 2.4, y + 2.4, z - 1.7], std("#7a1f2b"))}
      {bx([1.0, 2.8, 0.2], [x + 2.4, y + 2.4, z - 1.7], std("#7a1f2b"))}
      {/* telescope on a tripod, aimed out of the window at the tower */}
      {shot.scope && (
        <group position={[x + 0.2, y, z - 0.6]}>
          {[0, 2.1, 4.2].map((a) => <Beam key={a} a={[0, 1.4, 0]} b={[Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]} r={0.03} m={trim} />)}
          <group position={[0, 1.5, 0]} rotation={[0.2, Math.atan2(-x, -(ZT - z)) + Math.PI, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={brass} position={[0, 0, -0.5]}><cylinderGeometry args={[0.07, 0.1, 1.4, 12]} /></mesh>
          </group>
        </group>
      )}
      <pointLight position={[x, y + 3.2, z + 4]} intensity={30} distance={14} color="#ffe2b0" />
    </group>
  );
}

function Bottle({ t, shot }) {
  if (!shot.fizzy) return null;
  const [x, y, z] = FZ();
  const glass = std("#3fae6a", { transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1 });
  const liquid = std("#d9a441", { transparent: true, opacity: 0.85, roughness: 0.2 });
  const pop = ramp(t, K.fizzy - 0.1, K.fizzy + 0.25);
  const capY = 2.05 + pop * 1.6 - pop * pop * 0.6;
  const kb = ramp(t, K.fizzy, K.bubbles + 0.3);
  return (
    <group position={[x, y, z]}>
      {bx([3, 0.15, 2], [0, 0, 0], woodMat([1, 1], "#7a5532"))}
      {cy(0.38, 0.38, 1.2, [0, 0.68, 0], glass, 24)}
      {cy(0.13, 0.38, 0.4, [0, 1.48, 0], glass, 24)}
      {cy(0.12, 0.13, 0.4, [0, 1.86, 0], glass, 24)}
      {cy(0.34, 0.34, 0.9, [0, 0.55, 0], liquid, 24)}
      <mesh position={[pop * 0.3, capY, 0]} rotation={[0, 0, pop * 2]} material={std("#d62f3a", { metalness: 0.4 })} castShadow><cylinderGeometry args={[0.15, 0.15, 0.08, 14]} /></mesh>
      <group userData={{ noink: true }}>
        {kb > 0 && Array.from({ length: 30 }, (_, i) => {
          const life = (t * 0.9 + hash(i)) % 1;
          const yy = 0.3 + life * (kb * 2.6);
          return <mesh key={i} position={[(hash(i + 3) - 0.5) * 0.5 * (1 + life), yy, (hash(i + 7) - 0.5) * 0.5]} material={std("#ffffff", { transparent: true, opacity: 0.7 })} scale={0.03 + hash(i + 9) * 0.05 + life * 0.04}><sphereGeometry args={[1, 8, 6]} /></mesh>;
        })}
      </group>
      <pointLight position={[1.5, 2.5, 2]} intensity={10} distance={8} color="#ffffff" />
    </group>
  );
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  const br = bridgeAt(t);
  const sec = sectionShot(shot);
  const opening = shot.opening;
  const emK = shot.emily ? t - start : 0;
  return (
    <>
      <CameraRig cam={cam} far={4000} near={0.1} />
      <Post bloom={0.6} />
      <fog attach="fog" args={[sky.horizon.clone(), sec ? 120 : 400, sec ? 700 : 2200]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={sec ? 80 : 320} center={sec ? [0, -5, ZT] : [0, 30, 0]} far={sec ? 300 : 1400} />
      <Clouds t={t} sky={sky} />
      {!sec && <Water t={t} y={0} size={[3000, 600]} pos={[0, 0]} tone="#3d6f86" repeat={40} />}
      {sec && <Water t={t} y={0} size={[3000, 600]} pos={[-1500 - 130, 0]} tone="#3d6f86" repeat={40} />}
      <Shores />
      <Skyline seed={21} rMin={340} rMax={1000} n={130} hMin={10} hMax={36} keep={(x, z) => z < -330} y={5} palette={PAL19} />
      <Skyline seed={22} rMin={340} rMax={1000} n={110} hMin={8} hMax={26} keep={(x, z) => z > 330 && Math.hypot(x - HOUSE[0], z - HOUSE[2]) > 40 && Math.hypot(x - 520, z - 420) > 40} y={5} palette={PAL19} />
      <Ships t={t} />
      {sec ? <Section t={t} shot={shot} /> : null}
      <Tower z={-ZT} h={br.towers} clip={false} />
      {!sec && <Tower z={ZT} h={br.towers} clip={false} />}
      <Cables k={br.cables} />
      <Deck k={br.deck} />
      {br.cables > 0 && <Anchorages />}
      <GhostBridge t={t} shot={shot} />
      <Room t={t} shot={shot} />
      <Bottle t={t} shot={shot} />
      {/* the house on Brooklyn Heights */}
      {bx([12, 16, 14], [HOUSE[0], 5 + 8 - 3, HOUSE[2] + 8], brickMat([3, 4], "#8a4b33"))}
      {shot.emily && <Walker who="lady" pos={[0.9, DECK + 3.2, lerp(306, 300.5, clamp01(emK / 2.4))]} t={t} camPos={cam.pos} emotion="smug" walking={emK < 2.4} />}
      {shot.barge && bx([14, 1.6, 10], [30, 0.6, ZT + 17], woodMat([2, 1], "#6e4d2e"))}
      {shot.barge && cy(1.2, 1.2, 3, [26, 2.8, ZT + 15], std("#5b4636"), 12)}
      {opening && <Walker who="lady" pos={[0.2, DECK + 3.2, 8 + (t - start) * 1.1]} t={t} camPos={cam.pos} emotion="happy" wave={1} />}
      {opening && <Crowd people={Array.from({ length: 140 }, (_, i) => ({ x: (hash(i) - 0.5) * 4, y: DECK + 3.2, z: -6 - hash(i * 3) * 90 + (t - start) * 1.1 }))} max={140} />}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Bottle2D = () => (
  <svg width="84" height="84" viewBox="0 0 84 84"><path d="M34 6 H50 V22 C 62 30, 62 36, 62 44 V74 a6 6 0 0 1 -6 6 H28 a6 6 0 0 1 -6 -6 V44 C 22 36, 22 30, 34 22 Z" fill="#3fae6a" stroke="#16131f" strokeWidth="5" />{[0, 1, 2, 3].map((i) => <circle key={i} cx={34 + i * 6} cy={60 - i * 9} r="4" fill="#fff" />)}</svg>
);
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["dug", "under", "river", "giant", "boxes", "brooklyn", "bridge", "wooden", "bottom", "sunk", "east", "air", "water", "candle", "gas", "deeper", "tower", "sick", "bends",
    "fizzy", "bubbles", "blood", "roebling", "ill", "window", "telescope", "emily", "instructions", "first", "cross"],
  hook: { lines: [["MEN", "DUG", "UNDER"], ["A", "RIVER"]], hot: ["UNDER", "RIVER"], to: B.boxes.start - 0.08, size: 100 },
  cards: [
    { kind: "stat", from: K.boxes - 0.2, to: B.nyc.start - 0.05, top: "INSIDE", big: "GIANT BOXES", color: "#c08a00" },
    { kind: "year", from: K.y1870 - 0.1, to: B.caisson.start - 0.05, tag: "NEW YORK", tagColor: "#2b82e4", year: "1870", sub: "THE BROOKLYN BRIDGE BEGINS" },
    { kind: "stat", from: K.wooden - 0.1, to: B.air.start - 0.05, top: "HUGE WOODEN BOXES", big: "CAISSONS", color: "#8a5a33" },
    { kind: "stat", from: K.sunk - 0.1, to: B.air.start - 0.05, y: 430, top: "SUNK INTO", big: "THE EAST RIVER", color: "#2b82e4", tilt: -2 },
    { kind: "stat", from: K.air - 0.1, to: B.sink.start - 0.05, top: "PUMPED-IN AIR", big: "KEEPS WATER OUT", color: "#2b82e4", icon: <Icon.drop /> },
    { kind: "stat", from: K.candle - 0.1, to: B.sink.start - 0.05, y: 430, top: "DIGGING BY", big: "CANDLELIGHT", color: "#c08a00", icon: <Icon.fire />, tilt: -2 },
    { kind: "stat", from: K.deeper - 0.1, to: B.bends.start - 0.05, top: "THE BOX SINKS", big: "DEEPER", color: "#e0461b" },
    { kind: "stat", from: K.tower - 0.1, to: B.bends.start - 0.05, y: 430, top: "THE TOWER IS", big: "BUILT ON TOP", tilt: -2 },
    { kind: "stat", from: K.sick - 0.1, to: B.fizzy.start - 0.05, top: "UP TOO FAST", big: "WORKERS GOT SICK", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.bendsW - 0.3, to: B.fizzy.start - 0.05, y: 430, top: "TODAY CALLED", big: "THE BENDS", tilt: -2 },
    { kind: "stat", from: K.fizzy - 0.2, to: B.roebling.start - 0.05, top: "LIKE A FIZZY DRINK", big: "BUBBLES IN BLOOD", color: "#e0461b", icon: <Bottle2D /> },
    { kind: "stat", from: K.roebling - 0.3, to: B.telescope.start - 0.05, top: "CHIEF ENGINEER", big: "WASHINGTON ROEBLING" },
    { kind: "stat", from: K.ill - 0.1, to: B.telescope.start - 0.05, y: 430, top: "GOT THE BENDS TOO", big: "TOO ILL TO VISIT", color: "#e0461b", tilt: -2 },
    { kind: "stat", from: K.telescope - 0.4, to: B.emily.start - 0.05, top: "WATCHING FROM HIS WINDOW", big: "BY TELESCOPE", icon: <Icon.eye /> },
    { kind: "stat", from: K.emily - 0.1, to: B.first.start - 0.05, top: "HIS WIFE", big: "EMILY ROEBLING", color: "#7c3aed" },
    { kind: "stat", from: K.instructions - 0.2, to: B.first.start - 0.05, y: 430, top: "CARRIED HIS", big: "INSTRUCTIONS", tilt: -2 },
    { kind: "year", from: K.y1883 - 0.1, to: B.cta.start - 0.05, tag: "OPENED", tagColor: "#16a34a", year: "1883", sub: "THE BROOKLYN BRIDGE" },
    { kind: "stat", from: K.first - 0.1, to: B.cta.start - 0.05, y: 430, top: "EMILY WAS", big: "FIRST TO CROSS", color: "#7c3aed", icon: <Check />, tilt: -2 },
  ],
  cta: { from: B.cta.start, q: ["Would you have gone", "down into the box?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "drill", 0.25);
  add(0.4, "thud", 0.35);
  add(1.2, "thud", 0.35);
  add(K.river - 0.1, "wave", 0.4);
  add(K.boxes - 0.2, "pop", 0.4);
  add(K.y1870 - 0.1, "pop", 0.4);
  add(K.brooklyn, "ding", 0.35);
  add(K.wooden - 0.1, "creak", 0.45);
  add(K.sunk - 0.1, "wave", 0.45);
  add(K.air - 0.1, "hiss", 0.5);
  add(K.water, "whoosh", 0.35);
  add(K.candle - 0.1, "pop", 0.35);
  add(B.sink.start + 0.1, "rumble", 0.45);
  add(K.deeper - 0.1, "creak", 0.45);
  add(K.tower - 0.1, "clank", 0.35);
  add(K.sick - 0.1, "thud", 0.45);
  add(K.bendsW - 0.3, "pop", 0.4);
  add(K.fizzy - 0.1, "pop", 0.6);
  add(K.fizzy, "hiss", 0.5);
  add(K.roebling - 0.3, "pop", 0.4);
  add(K.ill - 0.1, "thud", 0.35);
  add(K.telescope - 0.4, "ding", 0.35);
  add(K.emily - 0.1, "pop", 0.4);
  add(K.instructions - 0.2, "pop", 0.35);
  add(K.y1883 - 0.1, "ding", 0.45);
  add(K.first - 0.1, "pop", 0.4);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const BROOKLYN_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Brooklyn = makeShow({ id: "brooklyn", World, Overlay, shots: SHOTS, sfx: SFX });
