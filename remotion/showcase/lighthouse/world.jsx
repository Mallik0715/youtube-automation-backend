// The 3D Outer Banks beach: the striped Cape Hatteras lighthouse, an animated ocean that eats the beach,
// storm (rain, lightning, beacon), the support frame, jacks, rails, roller dollies and push jack.
import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, lerp, hash, ramp, backOut, easeOut } from "../common/kit";
import {
  BEAT, KEY, DEST, shoreAt, towerX, pushAt, gapAt, beamsAt, liftAt, sawAt, jacksOn, dolliesOn, railsOn, skyAt,
} from "./timeline";

// ------------------------------------------------------------------ textures
const TEX = new Map();
function paint(key, w, h, fn, repeat = null) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(...repeat);
  }
  TEX.set(key, tex);
  return tex;
}

/** black + white spiral bands, each wrapping once around the tower, with faint brick courses */
const stripes = () => paint("stripes", 512, 2048, (g, w, h) => {
  g.fillStyle = "#f7f4ec";
  g.fillRect(0, 0, w, h);
  const tw = w * 0.25;
  for (let y = 0; y < h; y += 2) {
    const shift = (1 - y / h) * w;
    for (const o of [0, w / 2]) {
      g.fillStyle = "#1c1d22";
      const x0 = (o + shift) % w;
      g.fillRect(x0, y, tw, 2);
      if (x0 + tw > w) g.fillRect(x0 - w, y, tw, 2);
    }
  }
  g.globalAlpha = 0.07;
  g.fillStyle = "#000";
  for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1.5);
  g.globalAlpha = 1;
});

const sand = () => paint("sand", 512, 512, (g, w, h) => {
  g.fillStyle = "#ead7a6";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    const r = hash(i);
    g.fillStyle = r < 0.33 ? "#dcc690" : r < 0.66 ? "#f3e3b8" : "#d2b87f";
    g.globalAlpha = 0.5;
    g.fillRect(hash(i + 1) * w, hash(i + 2) * h, 2, 2);
  }
  g.globalAlpha = 1;
}, [80, 80]);

const granite = () => paint("granite", 256, 256, (g, w, h) => {
  g.fillStyle = "#b9b1a4";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = hash(i) < 0.5 ? "#a39a8c" : "#cbc4b8";
    g.fillRect(hash(i + 3) * w, hash(i + 4) * h, 2, 2);
  }
  g.strokeStyle = "rgba(60,50,40,0.35)";
  g.lineWidth = 2;
  for (let y = 0; y < h; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
  }
}, [3, 1]);

const blobTex = () => paint("blob", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,0.45)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

// ------------------------------------------------------------------ materials
const M = {};
function mats() {
  if (M.stripes) return M;
  M.stripes = new THREE.MeshStandardMaterial({ map: stripes(), roughness: 0.55 });
  M.granite = new THREE.MeshStandardMaterial({ map: granite(), roughness: 0.85 });
  M.brick = new THREE.MeshStandardMaterial({ color: "#a2513a", roughness: 0.85 });
  M.black = new THREE.MeshStandardMaterial({ color: "#202228", roughness: 0.45, metalness: 0.3 });
  M.glass = new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: "#ffcf5a", emissiveIntensity: 0.8, roughness: 0.1, transparent: true, opacity: 0.92 });
  M.door = new THREE.MeshStandardMaterial({ color: "#3a2d24", roughness: 0.9 });
  M.steel = new THREE.MeshStandardMaterial({ color: "#56606d", roughness: 0.4, metalness: 0.7 });
  M.steelLight = new THREE.MeshStandardMaterial({ color: "#a9b2bc", roughness: 0.3, metalness: 0.8 });
  M.yellow = new THREE.MeshStandardMaterial({ color: "#f6b91a", roughness: 0.45 });
  M.wood = new THREE.MeshStandardMaterial({ color: "#7a5636", roughness: 0.9 });
  M.concrete = new THREE.MeshStandardMaterial({ color: "#c9c4b8", roughness: 0.9 });
  M.white = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.8 });
  M.roof = new THREE.MeshStandardMaterial({ color: "#4b4f57", roughness: 0.7 });
  M.red = new THREE.MeshStandardMaterial({ color: "#b8382c", roughness: 0.7 });
  M.dist = new THREE.MeshBasicMaterial({ color: "#ffd60a", toneMapped: false, depthTest: false, transparent: true });
  M.spark = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6), toneMapped: false });
  M.cutGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.0, 0.2), toneMapped: false, transparent: true });
  M.dust = new THREE.MeshStandardMaterial({ color: "#e3cf9c", roughness: 1, transparent: true, opacity: 0.7 });
  M.beam = new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  return M;
}

// ------------------------------------------------------------------ sky state (storm-aware)
export function skyState(t, skyFn = skyAt) {
  const s = skyFn(t);
  let elev, az = 0.55;
  if (s.timelapse >= 0) {
    elev = Math.sin(s.sunAngle) * 1.1;
    az = Math.cos(s.sunAngle) * 1.3;
  } else elev = s.sunAngle;
  const storm = s.storm;
  let day = clamp01(elev * 2.2 + 0.15) * lerp(1, 0.42, storm);
  day = Math.min(1, day + s.flash * 0.9);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(Math.max(elev, 0.05)), Math.max(0.08, Math.sin(Math.max(elev, 0.05))), Math.cos(az) * Math.cos(Math.max(elev, 0.05)) * 0.8 + 0.25).normalize();
  const g = s.golden;
  const clear = clamp01(elev * 2.2 + 0.15);
  const top = new THREE.Color("#0b1530").lerp(new THREE.Color("#2b82e4"), clear).lerp(new THREE.Color("#3c7fd6"), g * 0.6).lerp(new THREE.Color("#2b3442"), storm * 0.9);
  const horizon = new THREE.Color("#1d2a4c").lerp(new THREE.Color("#c4eaff"), clear).lerp(new THREE.Color("#ffcf96"), g * 0.75).lerp(new THREE.Color("#5d6878"), storm * 0.85);
  if (s.flash > 0) { top.lerp(new THREE.Color("#c9d6ff"), s.flash * 0.7); horizon.lerp(new THREE.Color("#e8eeff"), s.flash * 0.7); }
  const sunCol = new THREE.Color("#fff3df").lerp(new THREE.Color("#ffc27a"), g).lerp(new THREE.Color("#b9c3d6"), storm);
  return { dir, day, top, horizon, sunCol, golden: g, timelapse: s.timelapse, storm, flash: s.flash };
}

const CLOUDS = Array.from({ length: 22 }, (_, i) => {
  const a = -1.2 + (i / 22) * 3.8 + hash(i) * 0.2;
  const r = 230 + hash(i + 7) * 170;
  return { x: Math.sin(a) * r * -1, z: -Math.cos(a) * r, y: 60 + hash(i + 3) * 70, s: 11 + hash(i + 5) * 11, n: 5 + Math.floor(hash(i + 9) * 4), seed: i };
});
export function Clouds({ t, sky }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.35, fog: false }), []);
  mat.emissiveIntensity = lerp(0.03, 0.42, sky.day);
  mat.color.set(new THREE.Color("#ffffff").lerp(new THREE.Color("#ffe1c4"), sky.golden).lerp(new THREE.Color("#7d8796"), sky.storm));
  const drift = sky.timelapse >= 0 ? sky.timelapse * 160 : t * (1.4 + sky.storm * 6);
  const low = sky.storm * 25;
  return CLOUDS.map((c) => (
    <group key={c.seed} position={[c.x + drift, c.y - low, c.z]} scale={c.s * (1 + sky.storm * 0.5)} userData={{ noink: true }}>
      {Array.from({ length: c.n }, (_, j) => (
        <mesh key={j} material={mat} position={[(j - c.n / 2) * 0.85 + hash(c.seed * 10 + j) * 0.4, Math.sin(j * 1.7) * 0.25 + (j % 2) * 0.3, hash(c.seed + j) * 0.6]} scale={[1, 0.8, 0.9]}>
          <sphereGeometry args={[0.7 + hash(c.seed * 3 + j) * 0.55, 14, 10]} />
        </mesh>
      ))}
    </group>
  ));
}

// ------------------------------------------------------------------ the lighthouse
const SHAFT_H = 25;
export const TOWER_H = 3.2 + SHAFT_H + 6.2;

/** lamp: 1 = lit, 0 = dead. cut: the front half of the shaft is removed to show the spiral stairs. */
export function Lighthouse({ t, night, lamp = 1, cut = false, stairGlow = 0 }) {
  const m = mats();
  m.glass.emissiveIntensity = lerp(0.6, 3.2, night) * lamp;
  m.glass.color.set(new THREE.Color("#3a4250").lerp(new THREE.Color("#fff3c4"), lamp));
  if (!M.stair) {
    M.stair = new THREE.MeshStandardMaterial({ color: "#8a8f99", roughness: 0.6, metalness: 0.4 });
    M.inner = new THREE.MeshStandardMaterial({ color: "#d9d2c3", roughness: 0.9, side: THREE.DoubleSide });
  }
  M.stair.emissive.set("#ffb000");
  M.stair.emissiveIntensity = stairGlow;
  const half = cut ? [Math.PI / 2, Math.PI] : [0, Math.PI * 2];
  const y0 = 3.2, y1 = y0 + SHAFT_H;
  const posts = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    posts.push(<mesh key={i} position={[Math.sin(a) * 2.75, y1 + 0.9, Math.cos(a) * 2.75]} material={m.black}><boxGeometry args={[0.07, 1.0, 0.07]} /></mesh>);
  }
  const mullions = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mullions.push(<mesh key={i} position={[Math.sin(a) * 1.62, y1 + 3.3, Math.cos(a) * 1.62]} material={m.black}><boxGeometry args={[0.09, 2.2, 0.09]} /></mesh>);
  }
  const beamRot = t * 2.2;
  return (
    <group>
      {/* octagonal granite + brick base with a door */}
      <mesh position={[0, 1.6, 0]} material={m.granite} castShadow receiveShadow><cylinderGeometry args={[3.7, 4.0, 3.2, 8, 1, cut, ...half]} /></mesh>
      <mesh position={[0, 3.05, 0]} material={m.black}><cylinderGeometry args={[3.85, 3.8, 0.3, 8]} /></mesh>
      {!cut && <mesh position={[0, 1.2, 3.72]} material={m.door}><boxGeometry args={[1.2, 2.2, 0.2]} /></mesh>}
      {!cut && <mesh position={[0, 2.45, 3.74]} material={m.red}><boxGeometry args={[1.6, 0.25, 0.2]} /></mesh>}
      {/* the striped shaft */}
      <mesh position={[0, (y0 + y1) / 2, 0]} material={m.stripes} castShadow receiveShadow><cylinderGeometry args={[2.05, 3.1, SHAFT_H, 48, 1, cut, ...half]} /></mesh>
      {cut && <mesh position={[0, (y0 + y1) / 2, 0]} material={M.inner}><cylinderGeometry args={[1.85, 2.85, SHAFT_H, 48, 1, true, ...half]} /></mesh>}
      {cut && <Stairs y0={y0} y1={y1} />}
      {/* a few windows up the shaft */}
      {!cut && [8, 14, 20].map((y, i) => (
        <mesh key={y} position={[Math.sin(i * 2.1) * (3.0 - (y - 3) * 0.042), y, Math.cos(i * 2.1) * (3.0 - (y - 3) * 0.042)]} rotation={[0, i * 2.1, 0]} material={m.black}>
          <boxGeometry args={[0.45, 0.9, 0.2]} />
        </mesh>
      ))}
      {/* gallery deck, railing, watch room, lantern, dome */}
      <mesh position={[0, y1 + 0.2, 0]} material={m.black} castShadow><cylinderGeometry args={[2.95, 2.4, 0.5, 40]} /></mesh>
      {posts}
      <mesh position={[0, y1 + 1.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.black}><torusGeometry args={[2.75, 0.06, 6, 48]} /></mesh>
      <mesh position={[0, y1 + 1.2, 0]} material={m.black} castShadow><cylinderGeometry args={[1.85, 1.95, 1.8, 24]} /></mesh>
      <mesh position={[0, y1 + 2.15, 0]} material={m.black}><cylinderGeometry args={[2.15, 2.15, 0.15, 32]} /></mesh>
      <mesh position={[0, y1 + 3.3, 0]} material={m.glass}><cylinderGeometry args={[1.6, 1.6, 2.2, 24]} /></mesh>
      {mullions}
      <mesh position={[0, y1 + 4.4, 0]} material={m.black} castShadow><coneGeometry args={[1.85, 1.3, 24]} /></mesh>
      <mesh position={[0, y1 + 5.3, 0]} material={m.black}><sphereGeometry args={[0.32, 12, 10]} /></mesh>
      <mesh position={[0, y1 + 5.85, 0]} material={m.black}><cylinderGeometry args={[0.04, 0.04, 0.8, 6]} /></mesh>
      {night > 0.05 && lamp > 0.5 && (
        <group position={[0, y1 + 3.3, 0]} rotation={[0, beamRot, 0]}>
          {[0, Math.PI].map((r) => (
            <mesh key={r} rotation={[0, r, Math.PI / 2]} position={[Math.cos(r) * 32, 0, -Math.sin(r) * 32]} material={M.beam}>
              <coneGeometry args={[6, 64, 24, 1, true]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/** spiral iron stairs inside the shaft (seen in the cut-away) */
const STEPS = 96;
function Stairs({ y0, y1 }) {
  const out = [];
  for (let i = 0; i < STEPS; i++) {
    const k = i / STEPS, y = y0 + 0.3 + k * (y1 - y0 - 0.6);
    const r = lerp(3.1, 2.05, (y - y0) / (y1 - y0)) - 0.95;
    const a = i * 0.5;
    out.push(
      <mesh key={i} position={[Math.sin(a) * r * 0.55, y, Math.cos(a) * r * 0.55]} rotation={[0, a, 0]} material={M.stair}>
        <boxGeometry args={[0.55, 0.1, r * 1.05]} />
      </mesh>
    );
  }
  return (
    <group>
      {out}
      <mesh position={[0, (y0 + y1) / 2, 0]} material={M.stair}><cylinderGeometry args={[0.18, 0.18, y1 - y0, 10]} /></mesh>
    </group>
  );
}

/** steel support frame: main beams along x + cross beams that slide in from the front */
function Frame({ beams }) {
  const m = mats();
  const cross = [];
  for (let i = 0; i < 6; i++) {
    const x = -3.4 + i * 1.36;
    const k = clamp01(beams * 1.6 - i * 0.12);
    if (k <= 0) continue;
    const z = lerp(16, 0, easeOut(k));
    cross.push(<mesh key={i} position={[x, 0.3, z]} material={m.steel} castShadow><boxGeometry args={[0.45, 0.6, 10.5]} /></mesh>);
  }
  const main = clamp01(beams * 1.6 - 0.75) > 0;
  return (
    <group>
      {cross}
      {main && [-4.2, 4.2].map((z) => (
        <mesh key={z} position={[0, 0.3, z]} material={m.steel} castShadow><boxGeometry args={[11, 0.6, 0.55]} /></mesh>
      ))}
    </group>
  );
}

function Jacks({ h }) {
  const m = mats();
  const out = [];
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    for (const z of [-3.6, 3.6]) {
      out.push(
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.5, 0]} material={m.yellow} castShadow><cylinderGeometry args={[0.42, 0.48, 1.0, 14]} /></mesh>
          <mesh position={[0, 1 + Math.max(0.01, h) / 2, 0]} material={m.steelLight}><cylinderGeometry args={[0.22, 0.22, Math.max(0.02, h), 10]} /></mesh>
        </group>
      );
    }
  }
  return out;
}

function Dollies({ h, t, moving }) {
  const m = mats();
  const out = [];
  for (const x of [-3.6, 0, 3.6]) {
    for (const z of [-2, 2]) {
      out.push(
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.5 + (h - 0.5) / 2, 0]} material={m.steel} castShadow><boxGeometry args={[0.6, Math.max(0.05, h - 0.5), 0.6]} /></mesh>
          <mesh position={[0, 0.45, 0]} material={m.yellow}><boxGeometry args={[1.4, 0.35, 0.8]} /></mesh>
          {[-0.45, 0.45].map((dx) => (
            <mesh key={dx} position={[dx, 0.25, 0]} rotation={[Math.PI / 2, moving * 3, 0]} material={m.black}><cylinderGeometry args={[0.22, 0.22, 0.9, 12]} /></mesh>
          ))}
        </group>
      );
    }
  }
  return out;
}

/** the whole moving assembly: tower on its frame, raised by jacks or riding on dollies */
/** what the narrator is naming glows: beams while "steel beams", jacks while lifting, rails while rolling */
function highlight(t) {
  const m = mats();
  const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  const on = (a, b) => (t >= a && t < b ? ramp(t, a, a + 0.3) * (1 - ramp(t, b - 0.3, b)) : 0);
  m.steel.emissive.set("#3b82f6");
  m.steel.emissiveIntensity = 0.9 * pulse * on(KEY.slid, BEAT.cut.end + 0.6);
  m.yellow.emissive.set("#ffb000");
  m.yellow.emissiveIntensity = 0.7 * pulse * on(BEAT.lift.start + 0.4, BEAT.lift.end);
  m.steelLight.emissive.set("#22c55e");
  m.steelLight.emissiveIntensity = 0.8 * pulse * on(BEAT.rails.start + 0.3, KEY.pushed);
}

/** sand kicked up by the dollies while the tower rolls */
function Dust({ t, x }) {
  const m = mats();
  const speed = Math.abs(towerX(t) - towerX(t - 0.1)) * 10;
  if (speed < 0.3) return null;
  const out = [];
  for (let i = 0; i < 24; i++) {
    const life = (t * 1.8 + hash(i)) % 1;
    const side = i % 2 ? 2 : -2;
    const wx = (hash(i + 1) - 0.2) * 9 + life * 2.5;
    out.push(
      <mesh key={i} position={[x + wx, 0.3 + life * 1.4, side + (hash(i + 2) - 0.5) * 1.5]} material={m.dust} scale={(0.25 + life * 0.6) * Math.min(1, speed / 2)}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    );
  }
  m.dust.opacity = 0.55;
  return out;
}

export function TowerRig({ t, night }) {
  highlight(t);
  const x = towerX(t);
  const lift = liftAt(t);
  const gap = gapAt(t);
  const beams = beamsAt(t);
  const base = 1 + lift; // top of the foundation is y=1
  return (
    <group position={[x, 0, 0]}>
      {beams > 0 && <group position={[0, base, 0]}><Frame beams={beams} /></group>}
      {jacksOn(t) && <group position={[0, 1, 0]}><Jacks h={lift} /></group>}
      {dolliesOn(t) && <Dollies h={base} t={t} moving={x} />}
      <group position={[0, base + gap, 0]}>
        <Lighthouse t={t} night={night} />
      </group>
      <Saw t={t} y={1 + gap * 0.5} />
    </group>
  );
}

/** glowing cut line + sparks around the base while it is cut from the foundation */
function Saw({ t, y }) {
  if (!sawAt(t)) return null;
  const m = mats();
  const k = ramp(t, BEAT.cut.start + 0.15, KEY.free, (x) => x);
  m.cutGlow.opacity = 0.9;
  const sparks = [];
  const a0 = -Math.PI * 0.15 + k * Math.PI * 1.1; // the cutter travels around the front
  const sx = Math.sin(a0) * 4.05, sz = Math.cos(a0) * 4.05;
  for (let i = 0; i < 26; i++) {
    const life = (t * 3 + hash(i)) % 1;
    const dir = [Math.sin(a0) + (hash(i + 1) - 0.5) * 1.6, 0.6 + hash(i + 2) * 1.6, Math.cos(a0) + (hash(i + 3) - 0.5) * 1.6];
    sparks.push(
      <mesh key={i} position={[sx + dir[0] * life * 2.4, y + dir[1] * life * 2 - life * life * 3, sz + dir[2] * life * 2.4]} material={m.spark}>
        <sphereGeometry args={[0.07 * (1 - life) + 0.02, 6, 4]} />
      </mesh>
    );
  }
  return (
    <group>
      <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.cutGlow}>
        <torusGeometry args={[4.03, 0.06, 6, 64, Math.PI * 2 * Math.min(1, k * 1.05 + 0.05)]} />
      </mesh>
      <group position={[sx * 1.1, y, sz * 1.1]}>
        <mesh material={m.yellow}><boxGeometry args={[0.6, 0.6, 0.6]} /></mesh>
      </group>
      {sparks}
    </group>
  );
}

/** foundation plinths: the original one (left behind) and the new one inland */
export function MovingDust({ t }) {
  return dolliesOn(t) ? <Dust t={t} x={towerX(t)} /> : null;
}

export function Foundations({ t }) {
  const m = mats();
  return (
    <group>
      <mesh position={[0, 0.5, 0]} material={m.concrete} receiveShadow castShadow><cylinderGeometry args={[4.6, 4.8, 1, 8]} /></mesh>
      {railsOn(t) && <mesh position={[DEST, 0.5, 0]} material={m.concrete} receiveShadow castShadow><cylinderGeometry args={[4.6, 4.8, 1, 8]} /></mesh>}
    </group>
  );
}

export function Rails({ t }) {
  const m = mats();
  if (!railsOn(t)) return null;
  const k = t >= BEAT.lift.start && t < BEAT.lift.start + 0.6 ? backOut((t - BEAT.lift.start) / 0.6) : 1;
  const from = 6, to = DEST - 6, len = from - to;
  const ties = [];
  for (let x = from; x > to; x -= 1.6) ties.push(<mesh key={x} position={[x, 0.08, 0]} material={m.wood} receiveShadow><boxGeometry args={[0.5, 0.16, 6]} /></mesh>);
  return (
    <group scale={[1, k, 1]}>
      {ties}
      {[-2, 2].map((z) => (
        <mesh key={z} position={[(from + to) / 2, 0.24, z]} material={m.steelLight} castShadow receiveShadow><boxGeometry args={[len, 0.2, 0.3]} /></mesh>
      ))}
    </group>
  );
}

/** the hydraulic push jack that shoves the frame along the rails */
export function PushJack({ t }) {
  if (t < BEAT.rails.start || t >= BEAT.trip.start) return null;
  const m = mats();
  const x = towerX(t);
  const p = pushAt(t);
  const anchor = x + 5.8 + p * 2 * 0 + (1 - p) * 0; // the body rides right behind the frame
  const ext = 0.4 + p * 1.6;
  return (
    <group position={[anchor + ext, 0, 0]}>
      {[-2, 2].map((z) => (
        <group key={z} position={[0, 0.75, z]}>
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.yellow} castShadow><cylinderGeometry args={[0.38, 0.38, 2.2, 14]} /></mesh>
          <mesh position={[-1.1 - ext / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.steelLight}><cylinderGeometry args={[0.16, 0.16, ext, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ beach + ocean
export function Beach({ t, shore: shoreIn }) {
  const sandMat = useMemo(() => new THREE.MeshStandardMaterial({ map: sand(), roughness: 1 }), []);
  const wetMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b99b62", roughness: 0.5 }), []);
  const duneMat = useMemo(() => new THREE.MeshStandardMaterial({ map: sand(), color: "#f0dfb0", roughness: 1 }), []);
  const grass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7c9a4a", roughness: 1 }), []);
  const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0f6a8e", roughness: 1 }), []);
  const shore = shoreIn ?? shoreAt(t);
  return (
    <group>
      {/* the beach ends at the water; beyond it only the sea floor */}
      <mesh position={[shore + 1.5 - 600, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={sandMat} receiveShadow><planeGeometry args={[1200, 1200]} /></mesh>
      <mesh position={[shore + 300, -2.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat}><planeGeometry args={[600, 1200]} /></mesh>
      <mesh position={[shore - 3, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={wetMat} receiveShadow><planeGeometry args={[8, 900]} /></mesh>
      {/* dunes and grass behind the beach */}
      {DUNES.map((d, i) => (
        <mesh key={i} position={[d.x, -0.2, d.z]} scale={[d.sx, d.h, d.sz]} material={duneMat} receiveShadow castShadow>
          <sphereGeometry args={[1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
      {TUFTS.map((g, i) => (
        <mesh key={i} position={[g.x, g.y, g.z]} material={grass} castShadow><coneGeometry args={[0.35, 1.1, 5]} /></mesh>
      ))}
    </group>
  );
}

const DUNES = [
  { x: -20, z: -26, sx: 22, sz: 7, h: 2.6 }, { x: -62, z: -30, sx: 26, sz: 8, h: 3.2 }, { x: 8, z: -40, sx: 18, sz: 7, h: 2.2 },
  { x: -100, z: -24, sx: 22, sz: 8, h: 3 }, { x: -20, z: 70, sx: 14, sz: 5, h: 1.6 }, { x: -78, z: 66, sx: 16, sz: 6, h: 2 },
];
const TUFTS = (() => {
  const out = [];
  DUNES.forEach((d, j) => {
    for (let i = 0; i < 14; i++) {
      const a = hash(i + j * 40) * Math.PI * 2, r = Math.sqrt(hash(i + j * 40 + 1)) * 0.8;
      const x = d.x + Math.cos(a) * r * d.sx, z = d.z + Math.sin(a) * r * d.sz;
      const y = d.h * Math.sqrt(Math.max(0, 1 - r * r)) - 0.2 + 0.4;
      out.push({ x, z, y });
    }
  });
  return out;
})();

const OCEAN_GEO = () => {
  const g = new THREE.PlaneGeometry(700, 500, 140, 100);
  g.rotateX(-Math.PI / 2);
  g.translate(350, 0, 0);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const shallow = new THREE.Color("#5fd6d2"), deep = new THREE.Color("#127aa8"), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(shallow).lerp(deep, clamp01(pos.getX(i) / 50));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.userData.base = Float32Array.from(pos.array);
  return g;
};

export function Ocean({ t, storm, shore: shoreIn }) {
  const geo = useMemo(OCEAN_GEO, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05, flatShading: true }), []);
  const foam = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, transparent: true, opacity: 0.9 }), []);
  const foam2 = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, transparent: true, opacity: 0.7 }), []);
  mat.color.set(new THREE.Color("#ffffff").lerp(new THREE.Color("#8a9aa3"), storm * 0.8));
  const amp = lerp(0.35, 1.25, storm);
  const pos = geo.attributes.position;
  const b = geo.userData.base;
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3], z = b[i * 3 + 2];
    const near = clamp01(x / 10);
    const h = Math.sin(x * 0.16 - t * 1.7 + z * 0.04) * 0.6 + Math.sin(x * 0.07 + z * 0.12 - t * 1.1) * 0.7 + Math.sin(z * 0.31 + t * 2.1 + x * 0.05) * 0.2;
    pos.setY(i, h * amp * (0.25 + near * 0.75));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const shore = shoreIn ?? shoreAt(t);
  const lap = Math.sin(t * 1.3) * (0.6 + storm * 0.9);
  // breaking wave line rolling in toward the beach
  const roll = (t * 0.32) % 1;
  foam2.opacity = 0.75 * Math.sin(roll * Math.PI);
  return (
    <group>
      <mesh geometry={geo} material={mat} position={[shore + lap, 0.1, 0]} receiveShadow userData={{ noink: true }} />
      <mesh position={[shore + lap + 0.6, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]} material={foam}><planeGeometry args={[2.4, 900]} /></mesh>
      <mesh position={[shore + 1.5 + (1 - roll) * 14, 0.45 + storm * 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} material={foam2}><planeGeometry args={[1.6 + storm * 1.2, 900]} /></mesh>
    </group>
  );
}

/** wave spray bursting up at the shore in front of the tower */
export function Spray({ t, strength = 1, shore: shoreIn, z0 = 0 }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, transparent: true, opacity: 0.85 }), []);
  const shore = shoreIn ?? shoreAt(t);
  const out = [];
  for (let i = 0; i < 48; i++) {
    const cyc = 2.3, ph = hash(i) * 0.35;
    const life = ((t + ph) % cyc) / 1.3;
    if (life > 1) continue;
    const z = z0 + (hash(i + 4) - 0.5) * 14;
    const vx = -(1.5 + hash(i + 5) * 3), vy = 4 + hash(i + 6) * 6 * strength;
    const x = shore + 0.6 + vx * life * 0.9, y = 0.3 + vy * life - 6 * life * life;
    if (y < 0.1) continue;
    out.push(
      <mesh key={i} position={[x, y, z]} material={mat} scale={(1 - life) * (0.35 + hash(i + 7) * 0.4) * strength}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    );
  }
  return out;
}

/** rain streaks around a point (instanced) */
export function Rain({ t, at, amount }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.4, 0.03), new THREE.MeshBasicMaterial({ color: "#dfe8f5", transparent: true, opacity: 0.45 }), 900);
    m.frustumCulled = false;
    return m;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  if (amount <= 0.05) return null;
  const n = Math.floor(900 * amount);
  mesh.count = n;
  for (let i = 0; i < n; i++) {
    const fall = (t * 1.6 + hash(i)) % 1;
    o.position.set(at[0] + (hash(i + 1) - 0.5) * 90 - fall * 6, at[1] + 40 - fall * 48, at[2] + (hash(i + 2) - 0.5) * 90);
    o.rotation.set(0, 0, -0.15);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
}

// ------------------------------------------------------------------ keepers' houses, trees, distance marker
export function Village() {
  const m = mats();
  const house = (x, z, r = 0, s = 1) => (
    <group key={`${x}${z}`} position={[x, 0, z]} rotation={[0, r, 0]} scale={s}>
      <mesh position={[0, 2.2, 0]} material={m.white} castShadow receiveShadow><boxGeometry args={[9, 4.4, 6]} /></mesh>
      <mesh position={[0, 5.4, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]} material={m.roof} castShadow><boxGeometry args={[4.6, 4.6, 6.4]} /></mesh>
      <mesh position={[0, 1.3, 3.02]} material={m.door}><boxGeometry args={[1.1, 2.2, 0.1]} /></mesh>
      {[-2.8, 2.8].map((wx) => <mesh key={wx} position={[wx, 2.6, 3.02]} material={m.black}><boxGeometry args={[1.0, 1.2, 0.1]} /></mesh>)}
      <mesh position={[3, 5.5, -1]} material={m.brick} castShadow><boxGeometry args={[0.8, 3, 0.8]} /></mesh>
    </group>
  );
  return (
    <group>
      {house(-70, -16, 0.1)}
      {house(-84, -6, 0.4, 0.85)}
      {house(-22, -20, -0.15, 0.8)}
      {TREES.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]} scale={tr.s}>
          <mesh position={[0, 1.2, 0]} material={m.wood} castShadow><cylinderGeometry args={[0.3, 0.4, 2.4, 8]} /></mesh>
          <mesh position={[0, 4.4, 0]} scale={[1.2, 0.8, 1.2]} material={LEAF} castShadow><sphereGeometry args={[3, 14, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
}
const LEAF = new THREE.MeshStandardMaterial({ color: "#3e6e34", roughness: 0.9 });
const TREES = Array.from({ length: 34 }, (_, i) => ({ x: -160 + i * 7 + hash(i) * 4, z: -58 - hash(i + 3) * 18, s: 0.9 + hash(i + 6) * 0.6 }));

/** yellow measuring line from the tower to the water's edge */
export function DistLine({ t, from }) {
  const m = mats();
  const to = shoreAt(t);
  const a = from + 4.8, len = Math.max(0.1, to - a);
  return (
    <group position={[0, 0.6, 7]}>
      <mesh position={[a + len / 2, 0, 0]} material={m.dist} renderOrder={25}><boxGeometry args={[len, 0.35, 0.35]} /></mesh>
      {[a, to].map((x, i) => (
        <mesh key={i} position={[x, 0.6, 0]} material={m.dist} renderOrder={25}><boxGeometry args={[0.35, 1.6, 0.35]} /></mesh>
      ))}
    </group>
  );
}

export const blob = blobTex;
