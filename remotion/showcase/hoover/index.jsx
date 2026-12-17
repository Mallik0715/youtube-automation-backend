// Showcase short: "The Dam That Would Take 125 Years to Cool" (Hoover Dam, 1931-1936).
// Narration: python scripts/showcase/tts.py remotion/showcase/hoover/script.json assets/showcase/hoover remotion/showcase/hoover/timing.json
// World (1 unit ~ 1 m): the Colorado flows along +z through Black Canyon; the arch dam's upstream face follows an
// arc of radius R bulging toward -z (the lake side). It is built from column blocks (I across, J lifts up).
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon, Check } from "../common/cards";
import { Sky, Clouds, Lit, Water, std, glow, texMat, speckle, bx, cy, Beam, Arrow, Labels, Cast, skyOf, Puffs, concreteMat } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  cool: W("hook", "cool"),
  cracked: W("crack", "cracked"),
  y1930: W("river", "1930s"),
  hoover: W("river", "hoover"),
  colorado: W("river", "colorado"),
  hot: W("heat", "hot"),
  sets: W("heat", "sets"),
  giant: W("solid", "giant"),
  years: W("solid", "years"),
  shrank: W("shrink", "shrank"),
  apart: W("shrink", "apart"),
  separate: W("blocks", "separate"),
  column: W("blocks", "column"),
  pipes: W("pipes", "pipes"),
  cold: W("pipes", "cold"),
  heat: W("cool", "heat"),
  filled: W("fill", "filled"),
  y1936: W("done", "1936"),
  ahead: W("done", "ahead"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ geometry of the canyon + dam
const H = 221;
const R = 260;
const NI = 22, NJ = 12;
const LIFT = H / NJ;
const TH = 0.97;
const halfW = (y) => 48 + 0.76 * y; // canyon half-width at height y
const thick = (y) => lerp(150, 14, Math.pow(y / H, 0.8));
const arcPt = (th) => [R * Math.sin(th), R - R * Math.cos(th)];
const BLOCKS = (() => {
  const out = [];
  for (let j = 0; j < NJ; j++) {
    const ym = (j + 0.5) * LIFT;
    for (let i = 0; i < NI; i++) {
      const th = -TH + (i + 0.5) * (2 * TH / NI);
      const [x, z] = arcPt(th);
      if (Math.abs(x) > halfW(ym) + 6) continue;
      const w = R * (2 * TH / NI) + 0.2;
      const d = thick(ym);
      out.push({ i, j, th, x, z, w, d, y: ym, order: (j + hash(i * 3.7) * 2.6) / (NJ + 2.6) });
    }
  }
  return out;
})();
const CENTER_I = NI / 2;

// ------------------------------------------------------------------ state over time
/** construction progress (0..1): blocks with order < progress exist */
function buildAt(t) {
  if (t < B.river.start) return 1; // flash-forward to the solid hypothetical
  if (t < B.heat.start) return lerp(0.12, 0.22, ramp(t, B.river.start, B.river.end));
  if (t < B.solid.start) return 0.36;
  if (t < B.blocks.start) return 1;
  if (t < B.pipes.start) return lerp(0.25, 0.72, ramp(t, B.blocks.start, B.blocks.end, (x) => x));
  if (t < B.done.start) return 0.72;
  return lerp(0.72, 1, ramp(t, B.done.start, K.y1936 + 0.3, easeOut));
}
/** the "one solid block" hypothetical: no seams, glowing hot */
const solidAt = (t) => t < B.river.start || (t >= B.solid.start && t < B.blocks.start);
const heatSolid = (t) => (t < B.river.start ? 1 : t >= B.solid.start && t < B.blocks.start ? lerp(1, 0.75, ramp(t, B.shrink.start, B.blocks.start)) : 0);
/** cracks spreading (0..1) */
const crackAt = (t) => (t >= B.crack.start && t < B.river.start ? ramp(t, B.crack.start, K.cracked + 0.4) : t >= B.shrink.start && t < B.blocks.start ? ramp(t, K.shrank - 0.3, K.apart + 0.3) : 0);
/** heat of the hero (cut-away) block, and its pipes' state */
const heroHeat = (t) => (t < B.cool.start ? 1 : 1 - ramp(t, B.cool.start, B.cool.end));
const groutAt = (t) => (t < B.fill.start ? 0 : ramp(t, K.filled - 0.3, K.filled + 0.8));
const lakeAt = (t) => (t < B.done.start ? 0 : ramp(t, B.done.start, B.cta.end, easeOut) * 0.82 * H);
const heroShown = (t) => t >= B.pipes.start && t < B.done.start;

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.25, golden: 0.9 };
  return { sunAngle: 0.8, golden: t < B.river.start || solidAt(t) ? 0.25 : 0 };
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const HERO_Y = 7 * (221 / 12);
const HERO = [0, HERO_Y, 14];
shot(0, { fov: 50, a: { pos: [30, 175, 640], look: [0, 110, 40] }, b: { pos: [25, 170, 590], look: [0, 110, 40] }, heatHaze: true });
shot(B.crack.start, { fov: 46, a: { pos: [-40, 150, 560], look: [0, 120, 60] }, b: { pos: [-35, 145, 520], look: [0, 120, 60] }, shake: [K.cracked - 0.2, B.river.start], shakeAmp: 0.35 });
shot(B.river.start, { fov: 50, a: { pos: [-60, 330, 760], look: [0, 40, -40] }, b: { pos: [-40, 280, 640], look: [0, 40, -40] }, cableway: true,
  labels: [{ key: "river", from: K.colorado - 0.4 }, { key: "dam", from: K.hoover - 0.2 }] });
shot(B.heat.start, { fov: 44, a: { pos: [30, 150, 520], look: [0, 50, 40] }, b: { pos: [26, 140, 470], look: [0, 50, 40] }, heatHaze: true });
shot(B.solid.start, { fov: 52, a: { pos: [-60, 205, 700], look: [0, 110, 40] }, b: { pos: [-50, 195, 640], look: [0, 110, 40] }, heatHaze: true });
shot(B.shrink.start, { fov: 46, a: { pos: [45, 160, 600], look: [0, 110, 60] }, b: { pos: [40, 155, 560], look: [0, 110, 60] }, shake: [K.shrank - 0.2, B.blocks.start], shakeAmp: 0.3 });
shot(B.blocks.start, { fov: 50, orbit: { center: [0, 0, 60], r: 430, h: 260, a0: 0.25, a1: -0.25 }, look: [0, 90, 40], cableway: true });
shot(B.pipes.start, { fov: 44, a: { pos: [26, HERO_Y + 16, 52], look: [0, HERO_Y + 3, 14] }, b: { pos: [22, HERO_Y + 13, 46], look: [0, HERO_Y + 3, 14] }, labels: [{ key: "pipe", from: K.pipes - 0.1 }],
  cast: [{ who: "builder", at: [6, HERO_Y + 9, 6], emotion: "neutral" }, { who: "engineer", at: [-5, HERO_Y + 9, 8], emotion: "smug" }] });
shot(B.cool.start, { fov: 46, a: { pos: [-28, HERO_Y + 12, 48], look: [0, HERO_Y + 3, 14] }, b: { pos: [-24, HERO_Y + 11, 42], look: [0, HERO_Y + 3, 14] } });
shot(B.fill.start, { fov: 44, a: { pos: [-22, HERO_Y + 18, 52], look: [0, HERO_Y + 3, 14] }, b: { pos: [-19, HERO_Y + 15, 46], look: [0, HERO_Y + 3, 14] } });
shot(B.done.start, { fov: 50, a: { pos: [210, 300, -620], look: [0, 120, 40] }, b: { pos: [170, 280, -540], look: [0, 120, 40] }, labels: [{ key: "lake", from: B.done.start + 1.2 }] });
shot(B.cta.start, { fov: 50, orbit: { center: [0, 0, 60], r: 520, h: 210, a0: -0.35, a1: 0.2 }, look: [0, 110, 40] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  river: { text: "COLORADO RIVER", at: [70, 60, 300], to: [0, 2, 260], accent: "#2b82e4" },
  dam: { text: "HOOVER DAM", at: [-120, 130, 40], to: [-40, 40, 20], accent: "#f59e0b" },
  pipe: { text: "COLD WATER PIPES", at: [-14, HERO_Y + 14, 22], to: [-4, HERO_Y + 3, 18], accent: "#2b82e4" },
  lake: { text: "LAKE MEAD", at: [80, 260, -320], to: [40, 160, -360], accent: "#2b82e4" },
};

// ------------------------------------------------------------------ materials
const rockMat = () => texMat("canyon", 512, 512, (g, w, h) => {
  const bands = ["#8a5a3a", "#9c6a44", "#7a4e33", "#a87850", "#6e4630"];
  for (let i = 0; i < 24; i++) { g.fillStyle = bands[i % 5]; g.fillRect(0, (i * h) / 24, w, h / 24 + 1); }
  speckle(g, w, h, 4000, ["#5a3a26", "#b88a60", "#3f2a1c"], 4);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = "rgba(40,25,15,0.35)"; g.lineWidth = 2;
    const x = hash(i) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (hash(i + 3) - 0.5) * 80, h); g.stroke();
  }
}, { roughness: 1, flatShading: true, side: THREE.DoubleSide }, [6, 2]);
const desertMat = () => texMat("desert", 256, 256, (g, w, h) => {
  g.fillStyle = "#b98d5f"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 2600, ["#a87c50", "#c9a070", "#8f6a45", "#6b7a45"], 3);
}, { roughness: 1 }, [50, 50]);

function CanyonWall({ side }) {
  const geo = useMemo(() => {
    const zs = [], ys = [];
    for (let z = -1100; z <= 1100; z += 20) zs.push(z);
    for (let y = -8; y <= 250; y += 10) ys.push(y);
    const pos = [], uv = [], idx = [];
    for (let a = 0; a < zs.length; a++) for (let b = 0; b < ys.length; b++) {
      const z = zs[a], y = ys[b];
      const n = Math.sin(z * 0.03 + y * 0.05) * 6 + Math.sin(z * 0.011 - y * 0.02) * 10 + (hash(a * 31 + b) - 0.5) * 5;
      let x = halfW(Math.min(y, 240)) + n + Math.max(0, Math.abs(z) - 400) * 0.05;
      if (y >= 240) x += (y - 240) * 40;
      pos.push(side * x, Math.min(y, 242), z);
      uv.push(z / 400, y / 250);
    }
    const n = ys.length;
    for (let a = 0; a < zs.length - 1; a++) for (let b = 0; b < n - 1; b++) {
      const i0 = a * n + b;
      if (side > 0) idx.push(i0, i0 + 1, i0 + n, i0 + 1, i0 + n + 1, i0 + n);
      else idx.push(i0, i0 + n, i0 + 1, i0 + 1, i0 + n, i0 + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [side]);
  return (
    <group>
      <mesh geometry={geo} material={rockMat()} castShadow receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[side * 1500, 242, 0]} material={desertMat()} receiveShadow><planeGeometry args={[2400, 3000]} /></mesh>
    </group>
  );
}

/** the dam: concrete column blocks; `solid` = one hot monolith (no seams) */
function Dam({ t }) {
  const p = buildAt(t);
  const solid = solidAt(t);
  const hs = heatSolid(t);
  const conc = concreteMat([3, 1], "#d8d0c0");
  const seam = concreteMat([3, 1], "#c9c0ae");
  const hotMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8805a", roughness: 0.85, emissive: "#ff3c00", emissiveIntensity: 0 }), []);
  hotMat.emissiveIntensity = hs * (0.8 + 0.15 * Math.sin(t * 6));
  const freshHot = (b) => {
    if (t < B.blocks.start || t >= B.pipes.start) return 0;
    const born = lerp(B.blocks.start, B.blocks.end, (b.order - 0.25) / 0.47);
    return clamp01(1 - (t - born) / 1.6);
  };
  const heatPulse = t >= B.heat.start && t < B.solid.start ? ramp(t, B.heat.start, K.hot) * (0.6 + 0.2 * Math.sin(t * 7)) : 0;
  return (
    <group>
      {BLOCKS.map((b, k) => {
        if (!solid && b.order > p) return null;
        if (heroShown(t) && b.i >= CENTER_I - 2 && b.i <= CENTER_I + 1 && b.y > HERO_Y) return null;
        const born = solid ? 1 : clamp01((p - b.order) / 0.03);
        const fh = freshHot(b);
        const m = solid ? hotMat : fh > 0.05 || heatPulse > 0 ? glowConcrete(Math.max(fh, heatPulse)) : (b.i + b.j) % 2 ? conc : seam;
        const gap = solid ? 0 : 0.35;
        return (
          <mesh key={k} position={[b.x - Math.sin(b.th) * b.d / 2, b.y - LIFT / 2 + (LIFT * born) / 2, b.z + Math.cos(b.th) * b.d / 2]} rotation={[0, -b.th, 0]} material={m} castShadow receiveShadow>
            <boxGeometry args={[b.w - gap, LIFT * born - gap, b.d]} />
          </mesh>
        );
      })}
      {p >= 0.99 && !solid && (
        <group>
          {/* roadway on the crest + the four intake towers in the lake */}
          {Array.from({ length: 30 }, (_, i) => {
            const th = -TH * 0.82 + (i / 29) * TH * 1.64;
            const [x, z] = arcPt(th);
            return bx([R * (TH * 1.64 / 29) + 0.5, 1.6, 15], [x - Math.sin(th) * 7, H + 0.8, z + Math.cos(th) * 7], std("#bdb4a3"), { key: i, rotation: [0, -th, 0] });
          })}
          {[[-70, -120], [-30, -160], [30, -160], [70, -120]].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              {cy(9, 10, H - 6, [0, (H - 6) / 2, 0], std("#ddd5c4"), 20)}
              {cy(10.5, 10.5, 10, [0, H - 1, 0], std("#ddd5c4"), 20)}
              {cy(6, 10.5, 6, [0, H + 7, 0], std("#7f8a80", { metalness: 0.3 }), 20)}
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
const GC = {};
function glowConcrete(k) {
  const q = Math.round(k * 8) / 8;
  if (!GC[q]) GC[q] = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d8d0c0").lerp(new THREE.Color("#a8805a"), q), roughness: 0.85, emissive: "#ff3c00", emissiveIntensity: q * 0.9 });
  return GC[q];
}

/** glowing cracks over the downstream face */
const CRACKS = Array.from({ length: 26 }, (_, i) => {
  const b = BLOCKS[Math.floor(hash(i * 5.3) * BLOCKS.length)];
  const segs = [];
  let u = (hash(i) - 0.5) * b.w * 0.6, v = (hash(i + 2) - 0.5) * LIFT * 0.4;
  for (let s = 0; s < 4; s++) {
    const u2 = u + (hash(i * 9 + s) - 0.5) * 14, v2 = v - 6 - hash(i * 7 + s) * 8;
    segs.push([u, v, u2, v2]);
    u = u2; v = v2;
  }
  return { b, segs, delay: hash(i + 11) * 0.7 };
});
function Cracks({ t }) {
  const k = crackAt(t);
  if (k <= 0) return null;
  const m = glow(5, 4, 2.2);
  return (
    <group userData={{ noink: true }}>
      {CRACKS.map((c, i) => {
        const kk = clamp01((k - c.delay * 0.6) / 0.4);
        if (kk <= 0) return null;
        const { b } = c;
        const n = [-Math.sin(b.th), 0, Math.cos(b.th)];
        const base = [b.x + n[0] * (b.d + 0.6), b.y, b.z + n[2] * (b.d + 0.6)];
        const tx = [Math.cos(b.th), 0, Math.sin(b.th)];
        return c.segs.slice(0, Math.ceil(kk * 4)).map(([u1, v1, u2, v2], s) => (
          <Beam key={`${i}-${s}`} a={[base[0] + tx[0] * u1, base[1] + v1, base[2] + tx[2] * u1]} b={[base[0] + tx[0] * u2, base[1] + v2, base[2] + tx[2] * u2]} r={1.3} m={m} />
        ));
      })}
    </group>
  );
}

/** the cut-away block with its cooling-pipe coils */
function HeroBlock({ t, shot }) {
  if (!heroShown(t)) return null;
  const heat = heroHeat(t);
  const grout = groutAt(t);
  const shell = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8c9b0", roughness: 0.85, transparent: true, opacity: 0.28, emissive: "#ff5a12", depthWrite: false }), []);
  shell.emissiveIntensity = heat * 0.55;
  shell.color.set(new THREE.Color("#d8c9b0").lerp(new THREE.Color("#bcc8d4"), 1 - heat));
  const pipeCol = new THREE.Color(0.3, 1.1, 3.0).lerp(new THREE.Color(0.75, 0.72, 0.66), grout);
  const pipe = glow(+pipeCol.r.toFixed(2), +pipeCol.g.toFixed(2), +pipeCol.b.toFixed(2));
  const core = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffb070", roughness: 1, emissive: "#ff4a00", transparent: true, depthWrite: false }), []);
  core.emissiveIntensity = heat * 1.2;
  core.opacity = 0.35 * heat;
  const SZ = 24, HH = 9;
  const flow = !grout ? (t * 6) % 4 : 0;
  return (
    <group position={HERO}>
      <mesh position={[0, HH / 2, 0]} material={shell}><boxGeometry args={[SZ, HH, SZ]} /></mesh>
      {heat > 0.05 && <mesh position={[0, HH / 2, 0]} material={core} userData={{ noink: true }}><boxGeometry args={[SZ * 0.8, HH * 0.75, SZ * 0.8]} /></mesh>}
      {/* three layers of serpentine pipe */}
      <group userData={{ noink: true }}>
        {[1.6, 4.6, 7.6].map((y, l) => Array.from({ length: 8 }, (_, r) => {
          const z = -SZ / 2 + 1.5 + r * ((SZ - 3) / 7);
          return (
            <group key={`${l}-${r}`}>
              <mesh position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} material={pipe}><cylinderGeometry args={[0.22, 0.22, SZ - 3, 8]} /></mesh>
              {r < 7 && <mesh position={[(r % 2 ? -1 : 1) * (SZ / 2 - 1.5), y, z + (SZ - 3) / 14]} rotation={[Math.PI / 2, 0, 0]} material={pipe}><cylinderGeometry args={[0.22, 0.22, (SZ - 3) / 7, 8]} /></mesh>}
            </group>
          );
        }))}
        {!grout && [1.6, 4.6, 7.6].map((y, l) => Array.from({ length: 4 }, (_, r) => {
          const z = -SZ / 2 + 1.5 + (r * 2) * ((SZ - 3) / 7);
          const x = -SZ / 2 + 2 + ((flow + r + l) % 4) / 4 * (SZ - 6);
          return <Arrow key={`a${l}-${r}`} a={[x, y + 0.5, z]} b={[x + 3, y + 0.5, z]} k={1} color={[0.6, 1.6, 3.2]} r={0.16} />;
        }))}
      </group>
      {/* the supply header + hoses down to the chilled-water plant */}
      {cy(0.5, 0.5, 26, [SZ / 2 + 1.2, HH / 2, 0], std("#3f4a55", { metalness: 0.5 }), 10, { rotation: [Math.PI / 2, 0, 0] })}
    </group>
  );
}

/** the cableway with its concrete bucket */
function Cableway({ t, shot }) {
  if (!shot.cableway) return null;
  const steel = std("#333", { roughness: 0.6 });
  const k = (t * 0.12) % 1;
  const x = lerp(-260, 60, k < 0.6 ? k / 0.6 : 1 - (k - 0.6) / 0.4);
  const drop = 40 + Math.sin(t * 1.3) * 15;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {bx([6, 70, 6], [s * 420, 275, 70], std("#6b4a2f"))}
        </group>
      ))}
      <Beam a={[-420, 305, 70]} b={[420, 305, 70]} r={0.6} m={steel} />
      <Beam a={[x, 305, 70]} b={[x, 305 - drop, 70]} r={0.25} m={steel} />
      {cy(4, 3, 6, [x, 302 - drop, 70], std("#4a4f55", { metalness: 0.5 }), 14)}
    </group>
  );
}

function Lake({ t }) {
  const h = lakeAt(t);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1200, 1400);
    s.lineTo(1200, 1400);
    for (let i = 0; i <= 40; i++) {
      const th = TH - (i / 40) * 2 * TH;
      const [x, z] = arcPt(th);
      s.lineTo(x, -z + 2);
    }
    s.lineTo(-1200, 1400);
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a77a8", roughness: 0.15, metalness: 0.2 }), []);
  if (h < 1) return null;
  return <mesh geometry={geo} position={[0, h, 0]} material={m} receiveShadow userData={{ noink: true }} />;
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  return (
    <>
      <CameraRig cam={cam} far={6000} />
      <Post bloom={0.7} />
      <fog attach="fog" args={[sky.horizon.clone(), 900, 3600]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={420} center={[0, 100, 60]} far={1600} />
      <Clouds t={t} sky={sky} />
      <CanyonWall side={1} />
      <CanyonWall side={-1} />
      <Water t={t} y={2} size={[160, 2400]} pos={[0, 0]} tone="#3b7f8c" repeat={30} />
      <Lake t={t} />
      <Dam t={t} />
      <Cracks t={t} />
      <HeroBlock t={t} shot={shot} />
      <Cableway t={t} shot={shot} />
      {shot.heatHaze && <Puffs t={t} at={[0, solidAt(t) ? H : 80, 90]} n={16} spread={90} rise={60} size={14} tone="#ffd2a8" opacity={0.25} rate={0.25} />}
      {heroShown(t) && heroHeat(t) > 0.2 && <Puffs t={t} at={[0, HERO_Y + 9, 14]} n={10} spread={8} rise={10} size={2} tone="#f5efe6" opacity={0.35 * heroHeat(t)} />}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Thermo = () => (
  <svg width="84" height="84" viewBox="0 0 84 84"><rect x="34" y="6" width="16" height="52" rx="8" fill="#fff" stroke="#16131f" strokeWidth="5" /><circle cx="42" cy="64" r="14" fill="#ff4d3a" stroke="#16131f" strokeWidth="5" /><rect x="38" y="24" width="8" height="34" fill="#ff4d3a" /></svg>
);
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["dam", "years", "cool", "cracked", "hoover", "colorado", "hot", "sets", "giant", "block", "crack", "apart", "separate", "blocks", "column",
    "pipes", "cold", "water", "heat", "filled", "concrete", "finished", "ahead"],
  hook: { lines: [["125", "YEARS"], ["TO", "COOL", "DOWN"]], hot: ["125", "YEARS"], to: B.crack.start - 0.08, size: 110 },
  cards: [
    { kind: "sticker", from: K.cracked - 0.1, to: B.river.start - 0.05, x: 860, y: 640 },
    { kind: "stat", from: K.cracked - 0.1, to: B.river.start - 0.05, top: "AND IT WOULD HAVE", big: "CRACKED", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "year", from: K.y1930 - 0.1, to: B.heat.start - 0.05, tag: "USA", tagColor: "#2b82e4", year: "1930s", sub: "BUILDING THE HOOVER DAM" },
    { kind: "stat", from: K.hot - 0.1, to: B.solid.start - 0.05, top: "SETTING CONCRETE", big: "GETS HOT", color: "#e0461b", icon: <Thermo /> },
    { kind: "stat", from: K.giant - 0.1, to: B.shrink.start - 0.05, top: "POURED AS", big: "ONE GIANT BLOCK", color: "#e0461b" },
    { kind: "stat", from: K.years - 0.6, to: B.shrink.start - 0.05, y: 430, top: "TIME TO COOL", big: "≈ 125 YEARS", icon: <Icon.clock />, tilt: -2 },
    { kind: "stat", from: K.shrank - 0.1, to: B.blocks.start - 0.05, top: "COOLING + SHRINKING", big: "CRACKS APART", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.separate - 0.1, to: B.pipes.start - 0.05, top: "THE FIX", big: "SEPARATE BLOCKS", color: "#16a34a", icon: <Check /> },
    { kind: "stat", from: K.column - 0.1, to: B.pipes.start - 0.05, y: 430, top: "BUILT UP", big: "COLUMN BY COLUMN", tilt: -2 },
    { kind: "stat", from: K.pipes - 0.1, to: B.cool.start - 0.05, top: "INSIDE: STEEL PIPES", big: "582 MILES OF THEM", color: "#2b82e4" },
    { kind: "stat", from: K.cold - 0.1, to: B.cool.start - 0.05, y: 430, top: "PUMPING", big: "COLD WATER", color: "#2b82e4", icon: <Icon.snow />, tilt: -2 },
    { kind: "stat", from: K.heat - 0.2, to: B.fill.start - 0.05, top: "THE WATER", big: "CARRIES HEAT AWAY", color: "#2b82e4", icon: <Icon.drop /> },
    { kind: "stat", from: K.filled - 0.2, to: B.done.start - 0.05, top: "THEN THE PIPES", big: "FILLED WITH CONCRETE" },
    { kind: "year", from: K.y1936 - 0.1, to: B.cta.start - 0.05, tag: "DONE", tagColor: "#16a34a", year: "1936", sub: "HOOVER DAM COMPLETE" },
    { kind: "stat", from: K.ahead - 0.1, to: B.cta.start - 0.05, y: 430, top: "FINISHED", big: "AHEAD OF SCHEDULE", color: "#16a34a", icon: <Check />, tilt: -2 },
  ],
  cta: { from: B.cta.start, q: ["Would you have", "trusted it?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "rumble", 0.45);
  add(0.3, "hiss", 0.35);
  add(K.cool - 0.3, "pop", 0.35);
  add(K.cracked - 0.15, "creak", 0.55);
  add(K.cracked, "boom", 0.5);
  add(K.y1930 - 0.1, "pop", 0.4);
  add(K.colorado - 0.4, "wave", 0.35);
  add(K.hot - 0.1, "hiss", 0.45);
  add(K.giant - 0.1, "thud", 0.5);
  add(K.years - 0.6, "tick", 0.45);
  add(K.years - 0.3, "tick", 0.45);
  add(K.years, "ding", 0.4);
  add(K.shrank - 0.1, "creak", 0.55);
  add(K.apart - 0.1, "boom", 0.55);
  for (let i = 0; i < 8; i++) add(B.blocks.start + 0.3 + i * 0.55, "thud", 0.28);
  add(K.separate - 0.1, "ding", 0.4);
  add(K.pipes - 0.1, "clank", 0.4);
  add(K.cold, "wave", 0.4);
  add(K.heat - 0.2, "hiss", 0.4);
  add(K.filled - 0.2, "pop", 0.4);
  add(B.done.start + 0.2, "wave", 0.45);
  add(K.y1936 - 0.1, "pop", 0.45);
  add(K.ahead - 0.1, "ding", 0.45);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const HOOVER_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Hoover = makeShow({ id: "hoover", World, Overlay, shots: SHOTS, sfx: SFX });
