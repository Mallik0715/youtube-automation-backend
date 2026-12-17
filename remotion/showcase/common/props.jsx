// Generic 3D building blocks for the showcase shorts: cached materials + painted textures, box/cylinder
// helpers, sky + sun lights, ground, water, background skylines, trees, arrows, sparks, splashes and people.
// Every video keeps its own hero models; this is the shared scenery.
import React, { useMemo } from "react";
import * as THREE from "three";
import { hash, clamp01, lerp, backOut } from "./kit";
import { Sky, Label, Actor, LOOKS } from "../pisa/world";
import { skyState, Clouds } from "../lighthouse/world";
import { Pen, drawToonCharacter } from "../../world/toon";

export { Sky, Label, Actor, LOOKS, skyState, Clouds };

// extra cast for the new shorts (toon drawer looks, see world/toon.jsx outfitFromLook)
Object.assign(LOOKS, {
  suit: { skin: "#f2c9a4", shirt: "#4b5563", pants: "#374151", shoes: "#1c1c1c", hair: "#b9bcc4", glasses: true, top: "suit" },
  suit2: { skin: "#e8b48c", shirt: "#1f2a44", pants: "#1f2a44", shoes: "#111", hair: "#3a2414", top: "suit", tie: "#2b82e4" },
  welder: { skin: "#d9a27a", shirt: "#2f5fa8", pants: "#27324b", shoes: "#222", hat: "hardhat", vest: true, hair: "#2b1d14" },
  worker: { skin: "#c98d5c", shirt: "#8a5a35", pants: "#3d3226", shoes: "#2a1e14", cap: "#3b2a1c", hair: "#1c140e", mustache: true },
  worker2: { skin: "#eab37f", shirt: "#d8c3a0", pants: "#5a4632", shoes: "#3b2a1c", cap: "#6a3d22", hair: "#3a2414" },
  victorian: { skin: "#f2c9a4", shirt: "#2b2b33", pants: "#2b2b33", shoes: "#111", hair: "#5a341a", mustache: true, top: "suit", tie: "#7a1f2b" },
  lady: { skin: "#f4cfae", shirt: "#7c3aed", pants: "#4c1d95", shoes: "#222", hair: "#6b3e1e", bun: true, bottom: "skirt" },
  sailor: { skin: "#f2c9a4", shirt: "#1e2a4a", pants: "#1e2a4a", shoes: "#111", hair: "#ffffff", mustache: true, cap: "#1e2a4a" },
  kid: { skin: "#ffd9b8", shirt: "#f59e0b", pants: "#2563eb", shoes: "#fff", hair: "#2b1d14", toonHair: "spiky" },
  walker: { skin: "#f4cfae", shirt: "#3e6fb0", pants: "#6b7280", shoes: "#222", hair: "#5a341a" },
  walker2: { skin: "#8d5a3b", shirt: "#e11d48", pants: "#1f2937", shoes: "#fff", hair: "#151010", toonHair: "curly" },
  walker3: { skin: "#ffd9b8", shirt: "#22c55e", pants: "#334155", shoes: "#222", hair: "#d9a13b", bun: true, bottom: "skirt" },
});

// ------------------------------------------------------------------ materials + textures
const MC = new Map();
/** cached MeshStandardMaterial; key defaults to the colour + options */
export function std(color, o = {}, key = null) {
  const k = key || `${color}|${JSON.stringify(o)}`;
  if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return MC.get(k);
}
export function basic(color, o = {}, key = null) {
  const k = key || `B${color}|${JSON.stringify(o)}`;
  if (!MC.has(k)) MC.set(k, new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }));
  return MC.get(k);
}
/** self-lit colour that blooms (r,g,b can go above 1) */
export function glow(r, g, b, o = {}) {
  const k = `G${r},${g},${b}|${JSON.stringify(o)}`;
  if (!MC.has(k)) MC.set(k, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: false, ...o }));
  return MC.get(k);
}

const TC = new Map();
export function paint(key, w, h, draw, repeat = [1, 1]) {
  if (TC.has(key)) return TC.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.anisotropy = 8;
  TC.set(key, tex);
  return tex;
}
export function speckle(g, w, h, n, cols, size = 2, seed = 0) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.2 + hash(i * 3.1 + seed) * 0.35;
    const s = size * (0.5 + hash(i * 7.7 + seed));
    g.fillRect(hash(i * 1.3 + seed) * w, hash(i * 2.9 + seed) * h, s, s);
  }
  g.globalAlpha = 1;
}
/** a material with a painted texture, cached by key */
export function texMat(key, w, h, draw, o = {}, repeat = [1, 1]) {
  const k = `T${key}|${repeat.join(",")}|${JSON.stringify(o)}`;
  if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: "#ffffff", map: paint(`${key}|${repeat.join(",")}`, w, h, draw, repeat), roughness: 0.85, ...o }));
  return MC.get(k);
}

/** painted sign / lettering: plain text on a panel */
export function signMat(text, { bg = "#1d3b2a", fg = "#f4e3b5", w = 512, h = 128, font = "900 76px Georgia, serif", border = null, basicMat = false } = {}) {
  const key = `S${text}|${bg}|${fg}|${w}x${h}|${font}|${border}`;
  if (MC.has(key)) return MC.get(key);
  const tex = paint(key, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }
    g.fillStyle = fg; g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });
  const m = basicMat ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
  MC.set(key, m);
  return m;
}

/** facade with a grid of windows: cols x rows per texture tile */
export function windowsMat(key, { wall = "#d9d4c7", glass = "#3d5a80", frame = null, cols = 4, rows = 4, lit = 0, gap = 0.28, repeat = [1, 1], emissive = 0 } = {}) {
  return texMat(`win-${key}`, 256, 256, (g, w, h) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 300, ["#00000018", "#ffffff22"], 3, key.length);
    const cw = w / cols, rh = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const on = hash(i * 13 + j * 7 + key.length) < lit;
      g.fillStyle = on ? "#ffd98a" : glass;
      const x = i * cw + cw * gap * 0.5, y = j * rh + rh * gap * 0.5;
      g.fillRect(x, y, cw * (1 - gap), rh * (1 - gap));
      if (!on) {
        g.fillStyle = "rgba(255,255,255,0.16)";
        g.fillRect(x, y, cw * (1 - gap) * 0.35, rh * (1 - gap));
      }
      if (frame) {
        g.strokeStyle = frame;
        g.lineWidth = 3;
        g.strokeRect(x, y, cw * (1 - gap), rh * (1 - gap));
      }
    }
  }, { roughness: 0.7, emissive: emissive ? "#ffcf7a" : "#000000", emissiveIntensity: emissive }, repeat);
}

// ------------------------------------------------------------------ geometry helpers
export const bx = (args, p, m, extra = {}) => <mesh position={p} material={m} castShadow receiveShadow {...extra}><boxGeometry args={args} /></mesh>;
export const cy = (rt, rb, h, p, m, seg = 20, extra = {}) => <mesh position={p} material={m} castShadow receiveShadow {...extra}><cylinderGeometry args={[rt, rb, h, seg]} /></mesh>;
export const sp = (r, p, m, extra = {}) => <mesh position={p} material={m} castShadow receiveShadow {...extra}><sphereGeometry args={[r, 24, 16]} /></mesh>;

/** a beam between two points */
export function Beam({ a, b, r = 0.1, m, seg = 6, box = false }) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const mid = A.clone().add(Bv).multiplyScalar(0.5);
  const d = Bv.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={mid} quaternion={q} material={m} castShadow>
      {box ? <boxGeometry args={[r * 2, d.length(), r * 2]} /> : <cylinderGeometry args={[r, r, d.length(), seg]} />}
    </mesh>
  );
}

// ------------------------------------------------------------------ sky + light
/** sky state from a simple spec function: t -> {sunAngle, golden, storm, flash, night} */
export function skyOf(t, fn) {
  return skyState(t, (tt) => ({ sunAngle: 0.95, golden: 0, storm: 0, flash: 0, timelapse: -1, ...fn(tt) }));
}

/** directional light has a target object; keep it in the scene */
export function Lit({ sky, size, center = [0, 0, 0], far, moon }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...center);
  const p = sky.dir.clone().multiplyScalar((far || 500) * 0.45);
  const day = sky.day;
  return (
    <group>
      <primitive object={target} />
      <hemisphereLight args={[day < 0.3 ? "#9fb5ff" : "#d4ecff", day < 0.3 ? "#26304a" : "#6f8f4e", lerp(0.55 + (moon || 0) * 0.5, 1.2, day)]} />
      <ambientLight intensity={lerp(0.3 + (moon || 0) * 0.35, 0.42, day)} color={sky.golden > 0.3 ? "#ffe2c0" : day < 0.3 ? "#b8c6ff" : "#ffffff"} />
      <directionalLight
        position={[center[0] + p.x, center[1] + p.y, center[2] + p.z]}
        target={target}
        intensity={lerp(0.9 + (moon || 0) * 0.6, 3.0, day)}
        color={day < 0.2 ? "#a9bcff" : sky.sunCol}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-left={-(size || 80)}
        shadow-camera-right={size || 80}
        shadow-camera-top={size || 80}
        shadow-camera-bottom={-(size || 80)}
        shadow-camera-near={1}
        shadow-camera-far={(far || 500) * 1.2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
    </group>
  );
}

/** stars for night skies */
const STAR_POS = (() => {
  const a = [];
  for (let i = 0; i < 700; i++) {
    const th = hash(i) * Math.PI * 2, ph = Math.acos(0.15 + hash(i + 9) * 0.85);
    a.push(Math.sin(ph) * Math.cos(th) * 850, Math.cos(ph) * 850, Math.sin(ph) * Math.sin(th) * 850);
  }
  return new Float32Array(a);
})();
export function Stars({ k = 1 }) {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(STAR_POS, 3)); return g; }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }), []);
  mat.opacity = k;
  if (k <= 0.01) return null;
  return <points geometry={geo} material={mat} renderOrder={-9} />;
}

// ------------------------------------------------------------------ ground + water
export const grassMat = (repeat = [40, 40]) => texMat("grass", 256, 256, (g, w, h) => {
  g.fillStyle = "#6aa84f"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 2200, ["#5b9a43", "#7dbb5c", "#4f8a3a", "#8cc76a"], 3);
}, { roughness: 1 }, repeat);
export const asphaltMat = (repeat = [20, 20]) => texMat("asphalt", 256, 256, (g, w, h) => {
  g.fillStyle = "#55575c"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 2600, ["#4a4c51", "#62646a", "#3f4146"], 2);
}, { roughness: 0.95 }, repeat);
export const pavingMat = (repeat = [20, 20], tone = "#c9c2b4") => texMat(`paving${tone}`, 256, 256, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 900, ["#00000022", "#ffffff33"], 2);
  g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); }
}, { roughness: 0.9 }, repeat);
export const concreteMat = (repeat = [4, 4], tone = "#bdb8ad") => texMat(`concrete${tone}`, 256, 256, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 1800, ["#00000014", "#ffffff22", "#00000020"], 2);
}, { roughness: 0.92 }, repeat);
export const brickMat = (repeat = [4, 4], tone = "#a8553a") => texMat(`brick${tone}`, 256, 256, (g, w, h) => {
  g.fillStyle = "#d8cbb5"; g.fillRect(0, 0, w, h);
  const bw = 32, bh = 16;
  for (let y = 0; y < h; y += bh) for (let x = (y / bh) % 2 ? -bw / 2 : 0; x < w; x += bw) {
    const c = new THREE.Color(tone).offsetHSL(0, 0, (hash(x * 0.37 + y * 1.3) - 0.5) * 0.1);
    g.fillStyle = `#${c.getHexString()}`;
    g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
  }
}, { roughness: 0.95 }, repeat);
export const woodMat = (repeat = [1, 1], tone = "#9a6b3f") => texMat(`wood${tone}`, 128, 256, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(60,35,15,${0.08 + hash(i) * 0.12})`; g.lineWidth = 1 + hash(i + 3) * 2;
    const x = hash(i + 7) * w;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h); g.stroke();
  }
}, { roughness: 0.9 }, repeat);

const waterTex = (tone) => paint(`water${tone}`, 256, 256, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.08 + hash(i) * 0.16})`;
    g.lineWidth = 1.5 + hash(i + 2) * 2;
    const x = hash(i + 5) * w, y = hash(i + 9) * h, l = 8 + hash(i + 11) * 26;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke();
  }
}, [30, 30]);
/** flat animated water: y level, size, tone */
export function Water({ t, y = 0, size = [1600, 1600], pos = [0, 0], tone = "#2f7fb8", opacity = 0.94, speed = 1, repeat = 30 }) {
  const m = useMemo(() => {
    const tex = waterTex(tone).clone();
    tex.needsUpdate = true;
    tex.repeat.set(repeat * size[0] / 1600, repeat * size[1] / 1600);
    return new THREE.MeshStandardMaterial({ color: "#ffffff", map: tex, roughness: 0.15, metalness: 0.2, transparent: opacity < 1, opacity });
  }, [tone, opacity, size[0], size[1], repeat]);
  m.map.offset.set(t * 0.006 * speed, t * 0.003 * speed);
  return (
    <group userData={{ noink: true }}>
      <mesh position={[pos[0], y, pos[1]]} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow>
        <planeGeometry args={size} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ background city
const PAL = ["#d9d4c7", "#c7cdd6", "#e3d6bf", "#b9c3cf", "#d6c3b0", "#aeb9c4"];
/** ring/field of simple towers with windows; exclude a circle around `clear` */
export function Skyline({ seed = 1, center = [0, 0], rMin = 80, rMax = 300, n = 70, hMin = 20, hMax = 110, clear = null, arc = [0, Math.PI * 2], night = 0, palette = PAL, y = 0, keep = null }) {
  const list = useMemo(() => {
    const out = [];
    for (let i = 0; i < n * 3 && out.length < n; i++) {
      const a = lerp(arc[0], arc[1], hash(i * 1.7 + seed));
      const r = lerp(rMin, rMax, Math.sqrt(hash(i * 2.3 + seed * 3)));
      const x = center[0] + Math.sin(a) * r, z = center[1] + Math.cos(a) * r;
      if (clear && Math.hypot(x - clear[0], z - clear[1]) < clear[2]) continue;
      if (keep && !keep(x, z)) continue;
      const w = 12 + hash(i + seed) * 16, d = 12 + hash(i * 5 + seed) * 16;
      const h = lerp(hMin, hMax, Math.pow(hash(i * 3.7 + seed), 1.6));
      out.push({ x, z, w, d, h, c: i % palette.length, top: hash(i * 9 + seed) > 0.7 });
    }
    return out;
  }, [seed, n]);
  return list.map((b, i) => {
    const m = windowsMat(`sky${b.c}${night > 0.5 ? "n" : ""}`, { wall: palette[b.c], glass: night > 0.5 ? "#1c2740" : "#41638c", lit: night > 0.5 ? 0.45 : 0, cols: 3, rows: 4, repeat: [Math.max(1, Math.round(b.w / 8)), Math.max(1, Math.round(b.h / 8))], emissive: night > 0.5 ? 0.9 : 0 });
    return (
      <group key={i} position={[b.x, y, b.z]}>
        {bx([b.w, b.h, b.d], [0, b.h / 2, 0], m, { castShadow: false })}
        {b.top && bx([b.w * 0.6, 3, b.d * 0.6], [0, b.h + 1.5, 0], std("#8d939c"), { castShadow: false })}
      </group>
    );
  });
}

// ------------------------------------------------------------------ nature
export function Tree({ at, s = 1, tone = "#3f7d3a", kind = "round" }) {
  const trunk = std("#6b4a2f", { roughness: 1 });
  const leaf = std(tone, { roughness: 0.95, flatShading: true });
  return (
    <group position={at} scale={s}>
      {cy(0.25, 0.35, 2.4, [0, 1.2, 0], trunk, 8)}
      {kind === "pine"
        ? <mesh position={[0, 4.2, 0]} material={leaf} castShadow><coneGeometry args={[1.8, 5, 8]} /></mesh>
        : <>
          <mesh position={[0, 3.6, 0]} material={leaf} castShadow><icosahedronGeometry args={[1.7, 1]} /></mesh>
          <mesh position={[0.9, 3.1, 0.3]} material={leaf} castShadow><icosahedronGeometry args={[1.1, 1]} /></mesh>
        </>}
    </group>
  );
}
export function Hills({ list, tone = "#7aa35a" }) {
  const m = std(tone, { roughness: 1, flatShading: true });
  return list.map((h, i) => (
    <mesh key={i} position={[h[0], -h[3] * 0.35, h[1]]} scale={[h[2], h[3], h[2] * (h[4] || 1)]} material={m} receiveShadow>
      <sphereGeometry args={[1, 18, 10]} />
    </mesh>
  ));
}

// ------------------------------------------------------------------ effects
/** a glowing 3D arrow from a to b; k grows it */
export function Arrow({ a, b, k = 1, color = [3, 0.6, 0.2], r = 0.5 }) {
  if (k <= 0.01) return null;
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const d = Bv.clone().sub(A);
  const len = d.length() * Math.min(1, k);
  const dir = d.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const m = glow(...color);
  const head = r * 3.2;
  const shaft = Math.max(0.01, len - head);
  const s = backOut(clamp01(k));
  return (
    <group userData={{ noink: true }} position={a} quaternion={q} scale={[s, 1, s]}>
      <mesh position={[0, shaft / 2, 0]} material={m}><cylinderGeometry args={[r, r, shaft, 10]} /></mesh>
      <mesh position={[0, shaft + head / 2, 0]} material={m}><coneGeometry args={[r * 2.3, head, 14]} /></mesh>
    </group>
  );
}

export function Sparks({ t, at, n = 26, spread = 3, rate = 2.2, color = [5, 3, 0.8], size = 0.09 }) {
  const m = glow(...color);
  return (
    <group position={at} userData={{ noink: true }}>
      {Array.from({ length: n }, (_, i) => {
        const life = ((t * rate + hash(i) * 3) % 1);
        const a = hash(i + 2) * Math.PI * 2;
        const v = (2 + hash(i + 5) * 3) * spread / 3;
        return (
          <mesh key={i} position={[Math.cos(a) * v * life, 1.2 * v * life - 6 * life * life, Math.sin(a) * v * life]} material={m} scale={1 - life}>
            <boxGeometry args={[size, size, size]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** white water splash ring / spray burst at `at`, k 0..1 life */
export function Splash({ at, k, size = 3, n = 18 }) {
  if (k <= 0 || k >= 1) return null;
  const m = std("#eef8ff", { roughness: 0.3, transparent: true, opacity: 0.85 });
  return (
    <group position={at} userData={{ noink: true }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + hash(i) * 0.3;
        const v = size * (0.6 + hash(i + 3) * 0.6);
        const up = size * (1.2 + hash(i + 7));
        return <mesh key={i} position={[Math.cos(a) * v * k, up * k - up * 1.6 * k * k, Math.sin(a) * v * k]} material={m} scale={(1 - k) * size * 0.12}><sphereGeometry args={[1, 8, 6]} /></mesh>;
      })}
    </group>
  );
}

/** soft rising puffs (dust, steam) */
export function Puffs({ t, at, n = 10, tone = "#e8e0d0", size = 1.2, rise = 4, rate = 0.4, spread = 2, opacity = 0.6 }) {
  const m = std(tone, { roughness: 1, transparent: true, opacity, depthWrite: false });
  return (
    <group position={at} userData={{ noink: true }}>
      {Array.from({ length: n }, (_, i) => {
        const life = (t * rate + hash(i * 1.9)) % 1;
        const a = hash(i + 4) * Math.PI * 2;
        return <mesh key={i} position={[Math.cos(a) * spread * life, rise * life, Math.sin(a) * spread * life]} material={m} scale={size * (0.4 + life)}><sphereGeometry args={[1, 10, 8]} /></mesh>;
      })}
    </group>
  );
}

// ------------------------------------------------------------------ walking toon (continuous walk cycle)
const SU = 0.00205;
const WALK_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const walkTex = new Map();
function walkTexture(who, st) {
  const key = `${who}|${st.emotion}|${st.blink}|${st.wave}|${st.facing}|${st.walk}|${st.phase}`;
  if (walkTex.has(key)) return walkTex.get(key);
  const k = 1.5;
  const c = document.createElement("canvas");
  c.width = 600 * k;
  c.height = 1000 * k;
  const g = c.getContext("2d");
  g.setTransform(k, 0, 0, k, 0, 0);
  drawToonCharacter(new Pen(g), LOOKS[who], { emotion: st.emotion, blink: st.blink, wave: st.wave, facing: st.facing, walk: st.walk, walkPhase: st.phase, seed: (who.length % 5) + 2, light: -2.2 });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  walkTex.set(key, tex);
  return tex;
}
/** a toon who keeps walking: pos is computed by the caller every frame; phase advances with t */
export function Walker({ who, pos, t, camPos, emotion = "neutral", walking = true, rate = 5, wave = 0, lean = 0, scale = 1 }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false }), []);
  const blink = (t + who.length * 0.37) % 3.1 < 0.12;
  const phase = walking ? Math.round(((t * rate + who.length) % (Math.PI * 2)) / (Math.PI * 2) * 12) / 12 * Math.PI * 2 : 0;
  const facing = camPos[0] > pos[0] ? 1 : -1;
  const waveQ = wave ? Math.round((0.75 + 0.25 * Math.sin(t * 5)) * 4) / 4 : 0;
  mat.map = walkTexture(who, { emotion, blink, wave: waveQ, facing, walk: walking ? 1 : 0, phase });
  mat.needsUpdate = true;
  const yaw = Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]);
  return (
    <group position={pos} scale={scale}>
      <mesh geometry={WALK_GEO} material={mat} rotation={[0, yaw, lean]} />
    </group>
  );
}

/** instanced crowd of tiny people: list of {x, y, z, c} (colour index) */
const CROWD_COLS = ["#e63946", "#2b82e4", "#ffd60a", "#22c55e", "#f97316", "#a855f7", "#f1f5f9", "#111827", "#ec4899", "#14b8a6"];
export function Crowd({ people, max = 600, scale = 1 }) {
  const meshes = useMemo(() => {
    const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.24, 1.1, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), max);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: "#f2c9a4", roughness: 0.8 }), max);
    const c = new THREE.Color();
    for (let i = 0; i < max; i++) body.setColorAt(i, c.set(CROWD_COLS[i % CROWD_COLS.length]));
    body.instanceColor.needsUpdate = true;
    body.frustumCulled = false;
    head.frustumCulled = false;
    body.castShadow = true;
    return { body, head, o: new THREE.Object3D() };
  }, [max]);
  const { body, head, o } = meshes;
  const n = Math.min(max, people.length);
  body.count = n;
  head.count = n;
  for (let i = 0; i < n; i++) {
    const p = people[i];
    o.position.set(p.x, p.y + 0.55 * scale, p.z);
    o.rotation.set(0, 0, p.lean || 0);
    o.scale.setScalar(scale);
    o.updateMatrix();
    body.setMatrixAt(i, o.matrix);
    o.position.set(p.x + Math.sin(p.lean || 0) * -1.25 * scale, p.y + 1.3 * scale, p.z);
    o.updateMatrix();
    head.setMatrixAt(i, o.matrix);
  }
  body.instanceMatrix.needsUpdate = true;
  head.instanceMatrix.needsUpdate = true;
  return (
    <group>
      <primitive object={body} />
      <primitive object={head} />
    </group>
  );
}

/** labels for a shot: [{key, from}] using a LABELS table */
export function Labels({ t, list, table, camPos }) {
  return (list || []).map(({ key, from, to }) => {
    const k = clamp01((t - from) / 0.3) * (to ? 1 - clamp01((t - to) / 0.2) : 1);
    if (!table[key]) throw new Error(`no label ${key}`);
    return <Label key={key} {...table[key]} k={k} camPos={camPos} />;
  });
}

/** shot cast -> actors */
export function Cast({ t, shot, start, camPos }) {
  return (shot.cast || []).map((c, i) => (
    <Actor key={c.who + i} who={c.who} at={c.at} t={t} since={start} camPos={camPos} wave={c.wave || 0} walk={c.walk || null} emotion={c.emotion || "neutral"} />
  ));
}
