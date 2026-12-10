// 3D props for the Abu Simbel short: desert valley + Nile, the cliff temple with its four seated colossi,
// numbered blocks, cranes, the rising lake, the man-made hill and the sunlit sanctuary.
// Layout and timing: ./timeline.jsx (1 unit ~ 1 m, the river toward +x, NEW = the rebuilt temple's spot).
import React, { useMemo } from "react";
import * as THREE from "three";
import { hash, clamp01, lerp, smooth, backOut } from "../common/kit";
import { NEW, TEMPLE_H, oldLeft, newBuilt, moving, sawLines, domeAt, waterAt, flyAt, FLY_N, hookCut, beamAt } from "./timeline";

// ------------------------------------------------------------------ textures
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.anisotropy = 8;
  return tex;
}
const speckle = (g, w, h, n, cols, size = 2) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.25 + hash(i * 3.1) * 0.35;
    const s = size * (0.5 + hash(i * 7.7));
    g.fillRect(hash(i * 1.3) * w, hash(i * 2.9) * h, s, s);
  }
  g.globalAlpha = 1;
};
const TX = {};
function tex() {
  if (TX.stone) return TX;
  // sandstone with horizontal strata
  TX.stone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#d9a467";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = `rgba(${150 + hash(y) * 40},${90 + hash(y + 1) * 30},40,${0.08 + hash(y + 2) * 0.12})`;
      g.fillRect(0, y, w, 2 + hash(y + 3) * 3);
    }
    speckle(g, w, h, 1400, ["#b97c44", "#f0c48c", "#a8693a"]);
  }, [3, 3]);
  TX.sand = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#e6bd80";
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2600, ["#d1a466", "#f3d3a0", "#c4935a"], 2);
    // wind ripples
    g.strokeStyle = "rgba(170,120,60,0.18)";
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      const y = (i / 26) * h;
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3);
      g.stroke();
    }
  }, [60, 60]);
  TX.water = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#2a90bd";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.22)";
    g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = hash(i) * w, y = hash(i + 9) * h, l = 10 + hash(i + 4) * 22;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l / 2, y - 3, x + l, y);
      g.stroke();
    }
  }, [40, 40]);
  return TX;
}
/** a sandstone block face with a painted number ("A-0417") */
const numTex = new Map();
function blockTex(i) {
  const key = i % 10;
  if (numTex.has(key)) return numTex.get(key);
  const t = canvasTex(256, 168, (g, w, h) => {
    g.fillStyle = "#d9a467";
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 500, ["#b97c44", "#f0c48c"]);
    g.strokeStyle = "rgba(90,50,20,0.5)";
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = "#1a1a1a";
    g.font = "900 62px Arial Black, Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(`${"ABCDGF"[key % 6]}${key % 2 ? "" : "K"}-${String(117 + key * 83).padStart(4, "0")}`, w / 2, h / 2 + 4);
  });
  numTex.set(key, t);
  return t;
}

// ------------------------------------------------------------------ materials (one set per temple, for clipping)
const MS = {};
function mats(site = "old") {
  if (MS[site]) return MS[site];
  const T = tex();
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  const clip = { clippingPlanes: [plane], clipShadows: true };
  const m = {
    plane,
    stone: new THREE.MeshStandardMaterial({ color: "#ffffff", map: T.stone, roughness: 0.92, ...clip }),
    stoneDark: new THREE.MeshStandardMaterial({ color: "#c28a52", map: T.stone, roughness: 0.95, ...clip }),
    paint: new THREE.MeshStandardMaterial({ color: "#2f4d8a", roughness: 0.8, ...clip }),
    eye: new THREE.MeshStandardMaterial({ color: "#2a1a10", roughness: 0.8, ...clip }),
    door: new THREE.MeshStandardMaterial({ color: "#1c120b", roughness: 1, ...clip }),
    gold: new THREE.MeshStandardMaterial({ color: "#d9a467", map: T.stone, roughness: 0.6, emissive: "#ffb347", emissiveIntensity: 0, ...clip }),
  };
  MS[site] = m;
  return m;
}
const G = {};
function gmats() {
  if (G.sand) return G;
  const T = tex();
  G.sand = new THREE.MeshStandardMaterial({ color: "#ffffff", map: T.sand, roughness: 1 });
  G.water = new THREE.MeshStandardMaterial({ color: "#ffffff", map: T.water, roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.93 });
  G.foam = new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.55, depthWrite: false });
  G.concrete = new THREE.MeshStandardMaterial({ color: "#b9b3a8", roughness: 0.9 });
  G.steel = new THREE.MeshStandardMaterial({ color: "#f2b705", roughness: 0.55, metalness: 0.3 });
  G.steelDark = new THREE.MeshStandardMaterial({ color: "#3a3a3a", roughness: 0.5, metalness: 0.5 });
  G.cable = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.6 });
  G.saw = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.55, 0.12), toneMapped: false });
  G.spark = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 0.8), toneMapped: false });
  G.measure = new THREE.MeshBasicMaterial({ color: "#ffd60a", toneMapped: false, depthTest: false, transparent: true });
  G.beam = new THREE.MeshBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  G.dust = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.9), toneMapped: false, transparent: true, opacity: 0.8 });
  G.hill = new THREE.MeshStandardMaterial({ color: "#c99a62", map: T.sand, roughness: 1, flatShading: true });
  G.block = [];
  return G;
}
function blockMat(i) {
  const g = gmats();
  const key = i % 10;
  if (!g.block[key]) {
    const T = tex();
    const face = new THREE.MeshStandardMaterial({ color: "#ffffff", map: blockTex(key), roughness: 0.9 });
    const side = new THREE.MeshStandardMaterial({ color: "#ffffff", map: T.stone, roughness: 0.92 });
    g.block[key] = [face, side, side, side, side, side]; // +x face carries the number
  }
  return g.block[key];
}

// ------------------------------------------------------------------ terrain
/** ground height: terrace (0) in front of the old temple, the cliff behind it, the plateau (65) behind that */
export function groundH(x, z) {
  const sm = (a) => { const k = clamp01(a); return k * k * (3 - 2 * k); };
  const az = Math.abs(z);
  if (x >= 0) {
    let h = x < 14 ? 0 : lerp(0, -10, sm((x - 14) / 16));
    if (x > 190) h = lerp(-10, 7, sm((x - 190) / 40));
    return h;
  }
  const soft = 10 + 26 * sm((az - 24) / 34);
  const cliff = 36 * sm(-x / soft);
  const plateau = 29 * sm((-x - 10) / 165);
  const bumps = (-x > 12 ? 1 : 0) * (Math.sin(x * 0.07 + z * 0.05) * 1.6 + Math.sin(z * 0.11 - x * 0.04) * 1.2);
  return cliff + plateau + bumps * sm((-x - 12) / 20) * (1 - sm((-x - 165) / 10));
}

export function Terrain() {
  const geo = useMemo(() => {
    const xs = [];
    for (let x = -460; x < -30; x += 6) xs.push(x);
    for (let x = -30; x < 40; x += 1.5) xs.push(x);
    for (let x = 40; x <= 340; x += 6) xs.push(x);
    const zs = [];
    for (let z = -420; z <= 420; z += 6) zs.push(z);
    const pos = [], uv = [], idx = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      pos.push(xs[i], groundH(xs[i], zs[j]), zs[j]);
      uv.push(xs[i] / 800, zs[j] / 800);
    }
    const n = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} material={gmats().sand} receiveShadow />;
}

export function Water({ t }) {
  const m = gmats();
  const level = waterAt(t);
  m.water.map.offset.set(t * 0.004, t * 0.002);
  return (
    <group userData={{ noink: true }}>
      <mesh position={[200, level, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.water} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
      </mesh>
    </group>
  );
}

/** the new dam far down the valley */
export function Dam() {
  const m = gmats();
  return (
    <group position={[110, 0, -430]}>
      <mesh position={[0, 4, 0]} material={m.concrete} castShadow><boxGeometry args={[300, 44, 40]} /></mesh>
      <mesh position={[0, 18, -6]} material={m.steelDark}><boxGeometry args={[262, 1.2, 4]} /></mesh>
    </group>
  );
}

// ------------------------------------------------------------------ the temple
const box = (args, p, m, extra = {}) => <mesh position={p} material={m} castShadow receiveShadow {...extra}><boxGeometry args={args} /></mesh>;

/** one seated colossus of Ramesses II (faces +x), origin at the front of the facade at floor level */
function Colossus({ m, broken = false, s = 1, gold = false }) {
  const st = gold ? m.gold : m.stone;
  const head = (
    <group>
      {box([3.2, 3.8, 3.3], [3.2, 21.1, 0], st)}
      <mesh position={[2.4, 21.2, 0]} rotation={[0, Math.PI / 4, 0]} material={st} castShadow><cylinderGeometry args={[1.95, 3.2, 3.8, 4]} /></mesh>
      {[-1, 1].map((k) => box([1.2, 3.6, 1.1], [3.7, 18.6, k * 2.2], m.paint, { key: k }))}
      <mesh position={[2.8, 24.6, 0]} material={st} castShadow><cylinderGeometry args={[1.2, 1.9, 3.4, 10]} /></mesh>
      <mesh position={[2.8, 26.7, 0]} material={st}><sphereGeometry args={[0.95, 12, 10]} /></mesh>
      {box([0.9, 1.9, 0.8], [4.6, 18.4, 0], st)}
      {[-1, 1].map((k) => box([0.2, 0.36, 0.8], [4.85, 21.7, k * 0.75], m.eye, { key: `e${k}` }))}
      {[-1, 1].map((k) => box([0.2, 0.16, 1.0], [4.85, 22.25, k * 0.75], m.eye, { key: `b${k}` }))}
      {box([0.5, 1.0, 0.5], [4.95, 21.0, 0], st)}
      {box([0.2, 0.14, 1.1], [4.85, 20.1, 0], m.eye)}
    </group>
  );
  return (
    <group scale={s}>
      {box([8, 2.2, 8.6], [4, 1.1, 0], m.stoneDark)}
      {box([3, 13, 8.2], [1.5, 8.7, 0], st)}
      {[-1, 1].map((k) => box([2.4, 7.6, 2.2], [6.2, 6, k * 1.5], st, { key: `s${k}` }))}
      {[-1, 1].map((k) => box([3.4, 1.0, 2.2], [6.8, 2.7, k * 1.5], st, { key: `f${k}` }))}
      {box([6.4, 2.2, 5.6], [4.3, 10.9, 0], st)}
      {[-1, 1].map((k) => box([4.6, 1.2, 1.3], [5, 12.6, k * 2.4], st, { key: `a${k}` }))}
      {broken ? box([3.2, 3.2, 5.2], [2.6, 13.6, 0], st) : box([3.2, 7.2, 5.2], [2.6, 15.6, 0], st)}
      {broken ? (
        // the real second colossus lost its head and chest in an ancient earthquake: they lie at its feet
        <group position={[10.5, 1.9, 3.2]} rotation={[0.25, 0.8, 1.3]}><group position={[-3.2, -22, 0]}>{head}</group></group>
      ) : head}
    </group>
  );
}

const STATUE_Z = [-15, -5.5, 5.5, 15];
const BABOONS = Array.from({ length: 22 }, (_, i) => -19 + i * (38 / 21));

/** the whole carved front: facade, 4 colossi, the doorway, the falcon-god niche, the baboon frieze */
function TempleBody({ m }) {
  return (
    <group>
      {box([8, TEMPLE_H, 40], [-4, TEMPLE_H / 2, 0], m.stoneDark)}
      {box([1.2, 1.4, 40], [0.2, TEMPLE_H - 1.6, 0], m.stone)}
      {BABOONS.map((z, i) => (
        <group key={i} position={[0.4, TEMPLE_H, z]}>
          {box([1.1, 1.5, 1.0], [0, 0.75, 0], m.stone)}
          <mesh position={[0.15, 1.8, 0]} material={m.stone}><sphereGeometry args={[0.5, 8, 6]} /></mesh>
        </group>
      ))}
      {box([0.3, 8.5, 3.4], [0.05, 4.25, 0], m.door)}
      {box([1.6, 7, 3.2], [0.5, 13.5, 0], m.stone)}
      <mesh position={[0.9, 17.8, 0]} material={m.stone}><sphereGeometry args={[1.1, 10, 8]} /></mesh>
      {STATUE_Z.map((z, i) => (
        <group key={i} position={[0, 0, z]}>
          <Colossus m={m} broken={i === 1} />
        </group>
      ))}
    </group>
  );
}

/** rough rock either side of (and above) the carved front, so the facade sits inside the cliff */
export function CliffCheeks({ at = [0, 0, 0] }) {
  const m = mats("rock");
  m.plane.constant = 1000;
  const rocks = [[-6, 18, -27, 16, 40, 14], [-6, 18, 27, 16, 40, 14], [-10, 36, 0, 22, 10, 64], [-3, 8, -33, 12, 18, 10], [-3, 8, 33, 12, 18, 10]];
  return (
    <group position={at}>
      {rocks.map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[hash(i) * 0.2, hash(i + 3) * 0.3, hash(i + 5) * 0.2]} scale={[w, h, d]} material={m.stoneDark} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.62, 1]} />
        </mesh>
      ))}
    </group>
  );
}

/** one copy of the temple at `base`, shown up to height h above its terrace */
export function Temple({ t, site }) {
  const m = mats(site);
  const h = site === "old" ? oldLeft(t) : newBuilt(t);
  if (h <= 0.01) return null;
  const base = site === "old" ? [0, 0, 0] : NEW;
  // keep only what is below base + h (scaled so "whole" also covers the frieze on top)
  m.plane.constant = base[1] + (h / TEMPLE_H) * (TEMPLE_H + 4);
  return (
    <group position={base} userData={{ noink: moving(t) }}>
      <TempleBody m={m} />
    </group>
  );
}

/** glowing saw cuts across the facade (and through the statues): rows + columns of thin glowing sheets */
export function SawLines({ t }) {
  const k = sawLines(t);
  if (k <= 0) return null;
  const m = gmats();
  const rows = [5.5, 11, 16.5, 22, 27.5];
  const cols = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5];
  return (
    <group userData={{ noink: true }}>
      {rows.map((y, i) => {
        const kk = clamp01(k * 1.6 - i * 0.12);
        return kk > 0 && <mesh key={`r${i}`} position={[0.02 + 4, y, -20 + 20 * kk]} material={m.saw} scale={[1, 1, kk]}><boxGeometry args={[8.6, 0.09, 40]} /></mesh>;
      })}
      {cols.map((z, i) => {
        const kk = clamp01(k * 1.6 - 0.3 - i * 0.1);
        return kk > 0 && <mesh key={`c${i}`} position={[0.02 + 4, TEMPLE_H - (TEMPLE_H * kk) / 2, z]} material={m.saw} scale={[1, kk, 1]}><boxGeometry args={[8.6, TEMPLE_H, 0.09]} /></mesh>;
      })}
    </group>
  );
}

/** sparks where the saw is cutting right now */
export function Sparks({ t, at }) {
  const m = gmats();
  return (
    <group position={at} userData={{ noink: true }}>
      {Array.from({ length: 26 }, (_, i) => {
        const life = ((t * 2.2 + hash(i) * 3) % 1);
        const a = hash(i + 2) * Math.PI * 2;
        const v = 2 + hash(i + 5) * 3;
        return (
          <mesh key={i} position={[Math.cos(a) * v * life + 1, 1.2 * v * life - 6 * life * life, Math.sin(a) * v * life]} material={m.spark} scale={1 - life}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
          </mesh>
        );
      })}
    </group>
  );
}

// ------------------------------------------------------------------ blocks, cranes, the move
const PILE = Array.from({ length: 18 }, (_, i) => {
  const layer = Math.floor(i / 6), j = i % 6;
  return { p: [11 + (j % 3) * 4.6 + layer * 0.5, 1.4 + layer * 2.8, 17 + Math.floor(j / 3) * 3.6 + layer * 0.3], r: (hash(i) - 0.5) * 0.12 };
});
export function Block({ i, p, r = 0, s = 1 }) {
  return (
    <mesh position={p} rotation={[0, r, 0]} material={blockMat(i)} castShadow receiveShadow scale={s}>
      <boxGeometry args={[4.2, 2.8, 3.4]} />
    </mesh>
  );
}
/** numbered blocks piling up beside the old temple as it comes apart */
export function BlockPile({ t }) {
  const n = Math.round((1 - oldLeft(t) / TEMPLE_H) * PILE.length * 1.4);
  const shown = PILE.slice(0, Math.min(PILE.length, n));
  return shown.map((b, i) => <Block key={i} i={i} p={b.p} r={b.r} s={backOut(clamp01((n - i) / 1.2))} />);
}

/** tower crane: mast at `at`, jib pointing `yaw`, hook `reach` along the jib, `drop` below the jib */
export function Crane({ at, yaw = 0, height = 34, reach = 18, drop = 10, load = null }) {
  const m = gmats();
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {box([1.4, height, 1.4], [0, height / 2, 0], m.steel)}
      {Array.from({ length: Math.floor(height / 3) }, (_, i) => box([1.5, 0.2, 1.5], [0, 1.5 + i * 3, 0], m.steelDark, { key: i }))}
      {box([2.4, 2, 2.4], [0, height + 0.6, 0], m.steelDark)}
      {box([28, 0.9, 1.0], [8, height + 2, 0], m.steel)}
      {box([4, 2.2, 1.6], [-5, height + 1.2, 0], m.concrete)}
      {box([0.25, 0.25, 0.25], [reach, height + 1.4, 0], m.steelDark)}
      <mesh position={[reach, height + 1.5 - drop / 2, 0]} material={m.cable}><cylinderGeometry args={[0.07, 0.07, drop, 5]} /></mesh>
      {box([0.6, 0.8, 0.6], [reach, height + 1.2 - drop, 0], m.steelDark)}
      {load !== null && <Block i={load} p={[reach, height - drop - 0.8, 0]} />}
    </group>
  );
}

/** blocks carried along a high arc from the old site up to the new one */
export function FlyingBlocks({ t }) {
  const m = gmats();
  const from = [16, 4, 22], to = [NEW[0] + 4, NEW[1] + 4, -16];
  const out = [];
  for (let i = 0; i < FLY_N; i++) {
    const k = flyAt(i, t);
    if (k === null) continue;
    const e = smooth(k);
    const p = [lerp(from[0], to[0], e), lerp(from[1], to[1], e) + Math.sin(Math.PI * k) * 34, lerp(from[2], to[2], e) + Math.sin(Math.PI * k) * 6];
    out.push(
      <group key={i} position={p} rotation={[0, (hash(i) - 0.5) * 0.4, Math.sin(t * 2 + i) * 0.05]}>
        <Block i={i} p={[0, 0, 0]} />
        <mesh position={[0, 5.4, 0]} material={m.cable}><cylinderGeometry args={[0.07, 0.07, 8, 5]} /></mesh>
        {box([0.6, 0.8, 0.6], [0, 1.8, 0], m.steelDark)}
      </group>
    );
  }
  return out;
}

/** the concrete dome, covered in rock, that the temple was rebuilt into */
export function Dome({ t }) {
  const k = domeAt(t);
  if (k <= 0.01) return null;
  const m = gmats();
  return (
    <mesh position={[NEW[0] - 50, NEW[1] - 3, 0]} scale={[1, 0.78 * k, 1.12]} material={m.hill} castShadow receiveShadow>
      <sphereGeometry args={[48, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  );
}

/** the yellow measuring lines in the wide shot: 65 m up, 200 m back */
export function Measure({ t, upK, backK }) {
  const m = gmats();
  const z = 30;
  const w = 2.2;
  return (
    <group userData={{ noink: true }}>
      {upK > 0 && <mesh position={[0, (65 * upK) / 2, z]} material={m.measure} renderOrder={20}><boxGeometry args={[w, 65 * upK, w]} /></mesh>}
      {backK > 0 && <mesh position={[(-200 * backK) / 2, 65, z]} material={m.measure} renderOrder={20}><boxGeometry args={[200 * backK, w, w]} /></mesh>}
      {upK > 0 && <mesh position={[0, 0.5, z]} material={m.measure} renderOrder={20}><sphereGeometry args={[3.5, 10, 8]} /></mesh>}
      {backK >= 1 && <mesh position={[-200, 65, z]} material={m.measure} renderOrder={20}><sphereGeometry args={[3.5, 10, 8]} /></mesh>}
    </group>
  );
}

// ------------------------------------------------------------------ inside: the sanctuary and the sunbeam
const PILLARS = [-12, -19, -26, -33];
export function Interior({ t }) {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(-63, 3, 0); return o; }, []);
  const m = mats("inside");
  m.plane.constant = 1000;
  const g = gmats();
  const k = beamAt(t);
  m.gold.emissiveIntensity = 1.6 * k;
  const N = NEW;
  return (
    <group position={N}>
      {/* floor, walls, ceiling of the great hall and the corridor */}
      {box([64, 0.6, 20], [-32, -0.3, 0], m.stoneDark)}
      {box([64, 0.8, 20], [-32, 11.4, 0], m.stoneDark)}
      {[-1, 1].map((s) => box([64, 12, 1], [-32, 5.6, s * 9.5], m.stone, { key: s }))}
      {box([1, 12, 20], [-64, 5.6, 0], m.stoneDark)}
      {/* Osiris pillars: a standing king carved on each pillar */}
      {PILLARS.flatMap((x) => [-4.6, 4.6].map((z) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          {box([2.2, 11, 2.2], [0, 5.5, 0], m.stone)}
          {box([0.8, 6.4, 1.4], [1.3, 4.6, 0], m.stone)}
          {box([0.9, 1.3, 1.1], [1.35, 8.5, 0], m.stone)}
          <mesh position={[1.25, 9.7, 0]} material={m.stone}><cylinderGeometry args={[0.35, 0.6, 1.3, 8]} /></mesh>
        </group>
      )))}
      {/* the sanctuary: four seated gods at the very back, lit twice a year */}
      {[-3.6, -1.2, 1.2, 3.6].map((z) => (
        <group key={z} position={[-63, 0, z]}>
          <Colossus m={m} s={0.26} gold />
        </group>
      ))}
      {k > 0 && (
        <group userData={{ noink: true }}>
          <mesh position={[-31, 4.6, 0]} rotation={[0, 0, Math.PI / 2 + 0.03]} material={g.beam} scale={[1, k, 1]}>
            <cylinderGeometry args={[2.1, 3.2, 64, 20, 1, true]} />
          </mesh>
          {Array.from({ length: 40 }, (_, i) => {
            const x = -6 - hash(i) * 56, y = 2 + hash(i + 3) * 5 + Math.sin(t * 0.7 + i) * 0.3, z = (hash(i + 6) - 0.5) * 4;
            return <mesh key={i} position={[x, y, z]} material={g.dust} scale={k}><sphereGeometry args={[0.05, 5, 4]} /></mesh>;
          })}
          <primitive object={target} />
          <spotLight position={[30, 8, 0]} target={target} angle={0.09} penumbra={0.5} intensity={5000 * k} distance={140} decay={1.4} color="#ffc56b" />
        </group>
      )}
    </group>
  );
}

export { mats, hookCut };
