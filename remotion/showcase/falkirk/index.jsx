// Showcase short: "The Wheel That Lifts Boats" (Falkirk Wheel, Scotland, 2002).
// Narration: python scripts/showcase/tts.py remotion/showcase/falkirk/script.json assets/showcase/falkirk remotion/showcase/falkirk/timing.json
// World (1 unit ~ 1 m): the axle runs along x at y = 12; the two gondolas orbit it at r = 12 in the y-z plane
// and stay level. Lower basin (y = 0) to +x, the ring aqueduct (y = 24) to -x, ending in a hill tunnel.
// Studio sets: KETTLES, TANK (displacement demo), SEESAW (balance demo).
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, Check } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon } from "../common/cards";
import { Sky, Clouds, Lit, Water, std, glow, bx, cy, sp, Beam, Arrow, Labels, Cast, skyOf, Puffs, Tree, Hills, Crowd, Walker, grassMat, concreteMat, pavingMat, woodMat, signMat } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  lifts: W("hook", "lifts"),
  kettles: W("kettles", "kettles"),
  y2002: W("scotland", "2002"),
  falkirk: W("scotland", "falkirk"),
  canals: W("gap", "canals"),
  apart: W("gap", "apart"),
  locks: W("locks", "locks"),
  filled: W("locks", "filled"),
  only: W("only", "only"),
  rotating: W("only", "rotating"),
  gondola: W("gondola", "gondola"),
  turns: W("turn", "turns"),
  up: W("turn", "up"),
  trick: W("trick", "trick"),
  weight: W("trick", "weight"),
  same: W("same", "same"),
  seesaw: W("same", "seesaw"),
  little: W("energy", "little"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

const AXY = 12, R = 12, GL = 26, GW = 6.5;
/** wheel angle: 0 = gondola A docked at the bottom */
function phiAt(t) {
  if (t < B.kettles.start) return lerp(0.7, 1.25, ramp(t, 0, B.kettles.start));
  if (t < B.only.start) return 0;
  if (t < B.gondola.start) return lerp(-0.9, 0, ramp(t, B.only.start, B.only.end, easeOut));
  if (t < B.turn.start) return 0;
  if (t < B.trick.start) return Math.PI * ramp(t, B.turn.start + 0.2, B.turn.end + 0.1, easeInOut);
  if (t < B.cta.start) return Math.PI + 0.6 * ramp(t, B.energy.start, B.energy.end);
  return Math.PI + 0.6 + 0.5 * ramp(t, B.cta.start, DURATION);
}
const gondA = (p) => [0, AXY - R * Math.cos(p), -R * Math.sin(p)];
const gondB = (p) => [0, AXY + R * Math.cos(p), R * Math.sin(p)];
/** boat 1: basin -> gondola A */
function boatAt(t, p) {
  if (t < B.gondola.start) return { pos: [70, 0, 0], inA: false };
  if (t < B.gondola.end) return { pos: [lerp(70, 0, ramp(t, B.gondola.start, K.gondola + 0.6, easeOut)), 0, 0], inA: false };
  const g = gondA(p);
  return { pos: [0, g[1], g[2]], inA: true };
}

// ------------------------------------------------------------------ the wheel
function armGeo() {
  const shape = new THREE.Shape();
  const pts = [];
  const add = (x, y) => pts.push(new THREE.Vector2(x, y));
  const curve = (s) => {
    const q = (a, b, c, n = 10) => { for (let i = 1; i <= n; i++) { const u = i / n; add(s * ((1 - u) ** 2 * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0]), s * ((1 - u) ** 2 * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1])); } };
    add(s * 2.5, s * 3.6);
    q([2.5, 3.6], [7, 6.6], [12, 5.6]);
    q([12, 5.6], [17.4, 4.6], [16.8, -0.6]);
    q([16.8, -0.6], [15.8, -5.8], [10.4, -5.0]);
    q([10.4, -5.0], [6.0, -3.8], [2.5, -3.4]);
  };
  curve(1);
  curve(-1);
  shape.setFromPoints(pts);
  for (const s of [-1, 1]) {
    const hole = new THREE.Path();
    hole.absarc(s * R, 0, 3.9, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -0.7);
  return g;
}
function Wheel({ t, phi }) {
  const geo = useMemo(armGeo, []);
  const steel = std("#d3d8de", { metalness: 0.55, roughness: 0.35 });
  const dark = std("#7d8792", { metalness: 0.5, roughness: 0.4 });
  // local x of the arm points at gondola A when rotated by phi: A sits at angle (-90deg - phi) in (z, y)
  return (
    <group>
      {[-14.2, 14.2].map((x) => (
        <group key={x} position={[x, AXY, 0]} rotation={[0, Math.PI / 2, 0]}>
          <group rotation={[0, 0, -Math.PI / 2 + phi]}>
            <mesh geometry={geo} material={steel} castShadow receiveShadow />
          </group>
          {cy(2.2, 2.2, 2.4, [0, 0, 0], dark, 24, { rotation: [Math.PI / 2, 0, 0] })}
        </group>
      ))}
      {cy(1.3, 1.3, 30, [0, AXY, 0], dark, 24, { rotation: [0, 0, Math.PI / 2] })}
      {/* the spine the axle sits on (+ the upper aqueduct end) */}
      {[-17, 17].map((x) => bx([3, AXY + 1, 4], [x, (AXY + 1) / 2 - 1, 0], concreteMat([1, 3], "#c9c4b8"), { key: x }))}
      <Gondola at={gondA(phi)} gate={ramp(t, B.gondola.start, B.gondola.start + 0.6) * (1 - ramp(t, K.turns - 0.6, K.turns - 0.1))} />
      <Gondola at={gondB(phi)} gate={0} />
    </group>
  );
}
function Gondola({ at, gate }) {
  const steel = std("#e4e7ea", { metalness: 0.4, roughness: 0.4 });
  const water = std("#3f86a6", { roughness: 0.15, transparent: true, opacity: 0.92 });
  return (
    <group position={at}>
      {bx([GL, 0.6, GW], [0, -2.8, 0], steel)}
      {[-1, 1].map((s) => bx([GL, 4, 0.5], [0, -1.0, s * (GW / 2)], steel, { key: s }))}
      {[-1, 1].map((s) => bx([0.5, 4, GW], [s * (GL / 2), -1.0 - (s > 0 ? gate * 3.6 : 0), 0], std("#5b6672", { metalness: 0.4 }), { key: "g" + s }))}
      {bx([GL - 0.4, 2.4, GW - 0.6], [0, -1.3, 0], water, { castShadow: false })}
      {/* the drum rings that ride in the arm holes */}
      {[-13.6, 13.6].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={std("#9aa3ad", { metalness: 0.5 })}><torusGeometry args={[3.5, 0.35, 10, 28]} /></mesh>)}
    </group>
  );
}
function NarrowBoat({ pos, tone = "#1f5f3a", trim = "#c0392b", s = 1 }) {
  const hull = std(tone), roof = std("#e8dcc0"), red = std(trim);
  return (
    <group position={pos} scale={s}>
      {bx([18, 1.2, 2.1], [0, -0.2, 0], std("#1a1a1a"))}
      {bx([12, 1.4, 1.9], [-1, 1.1, 0], hull)}
      {bx([12.2, 0.15, 2.0], [-1, 1.85, 0], roof)}
      {bx([12.02, 0.3, 1.92], [-1, 0.5, 0], red)}
      {Array.from({ length: 6 }, (_, i) => bx([0.8, 0.5, 1.95], [-6 + i * 2, 1.3, 0], std("#2b3b4a"), { key: i }))}
      <mesh position={[9.3, -0.2, 0]} rotation={[0, Math.PI / 4, 0]} material={std("#1a1a1a")}><boxGeometry args={[1.5, 1.2, 1.5]} /></mesh>
      {cy(0.12, 0.12, 0.8, [3, 2.3, 0], std("#222"), 8)}
      {[3.4, 4.4].map((x) => sp(0.3, [x, 2.15, 0.5], std(x > 4 ? "#f59e0b" : "#d62f3a"), { key: x }))}
    </group>
  );
}

// ------------------------------------------------------------------ site
const BASIN = { x0: -24, x1: 160, z0: -17, z1: 17 };
function Site({ t, shot, phi, camPos }) {
  const grass = grassMat([60, 60]);
  const conc = concreteMat([10, 1], "#c9c4b8");
  const water = std("#3f86a6", { roughness: 0.15 });
  const b = boatAt(t, phi);
  return (
    <group>
      {/* ground with the basin cut out */}
      {bx([1400, 4, 600], [0, -1.4, BASIN.z1 + 300], grass)}
      {bx([1400, 4, 600], [0, -1.4, BASIN.z0 - 300], grass)}
      {bx([600, 4, BASIN.z1 - BASIN.z0], [BASIN.x0 - 300, -1.4, 0], grass)}
      {bx([600, 4, BASIN.z1 - BASIN.z0], [BASIN.x1 + 300, -1.4, 0], grass)}
      {bx([BASIN.x1 - BASIN.x0, 1, BASIN.z1 - BASIN.z0], [(BASIN.x0 + BASIN.x1) / 2, -6, 0], conc)}
      <Water t={t} y={0} size={[BASIN.x1 - BASIN.x0, BASIN.z1 - BASIN.z0]} pos={[(BASIN.x0 + BASIN.x1) / 2, 0]} tone="#3f86a6" repeat={8} />
      {/* basin edges */}
      {[BASIN.z0 - 0.6, BASIN.z1 + 0.6].map((z) => bx([BASIN.x1 - BASIN.x0, 1, 1.2], [(BASIN.x0 + BASIN.x1) / 2, 0.6, z], pavingMat([20, 1], "#d8d0bf"), { key: z }))}
      {/* the ring aqueduct to the upper canal */}
      {bx([110, 1, 6.8], [-14.6 - 55, 21.2, 0], conc)}
      {[-1, 1].map((s) => bx([110, 4, 0.6], [-14.6 - 55, 23, s * 3.6], conc, { key: s }))}
      {bx([110, 2.8, 6.2], [-14.6 - 55, 22.5, 0], water, { castShadow: false })}
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-24 - i * 14, 23.5, 0]} rotation={[0, Math.PI / 2, 0]} material={conc} castShadow><torusGeometry args={[5.2, 0.55, 10, 30]} /></mesh>)}
      {Array.from({ length: 4 }, (_, i) => [-1, 1].map((s) => cy(0.9, 1.1, 21, [-38 - i * 22, 10.5, s * 2.6], conc, 12, { key: i + "_" + s })))}
      {/* hill + tunnel to the Union Canal */}
      <Hills tone="#5d9a48" list={[[-200, 0, 85, 70, 1.4], [-160, -120, 70, 46], [-170, 140, 80, 50]]} />
      {bx([4, 9, 10], [-124.6, 24, 0], std("#3a3530"))}
      {bx([2, 11, 14], [-123, 25, 0], concreteMat([1, 1], "#b9b2a2"))}
      {/* visitor centre */}
      <group position={[70, 0.6, 44]}>
        {bx([46, 7, 14], [0, 3.5, 0], std("#9fc3d6", { metalness: 0.3, roughness: 0.2 }))}
        {bx([47, 0.8, 15], [0, 7.4, 0], std("#eceae4"))}
      </group>
      {Array.from({ length: 40 }, (_, i) => <Tree key={i} at={[-60 + hash(i) * 260, 0.6, (i % 2 ? 1 : -1) * (60 + hash(i + 4) * 160)]} s={2 + hash(i + 7)} tone={["#2f6b2a", "#3f7d3a", "#4f8a3a"][i % 3]} />)}
      <Wheel t={t} phi={phi} />
      <NarrowBoat pos={b.pos} />
      <NarrowBoat pos={[95, 0, -8]} tone="#1f3f7a" trim="#f59e0b" />
      {shot.crowd && <Crowd people={Array.from({ length: 160 }, (_, i) => ({ x: 25 + hash(i) * 90, y: 0.6, z: 19 + hash(i * 3) * 18 }))} max={160} />}
      {shot.crowd && [-1, 1].map((s) => (
        <group key={s} position={[48 + s * 22, 0.6, 22]}>
          {cy(0.1, 0.1, 10, [0, 5, 0], std("#ddd"), 8)}
          {bx([0.06, 2.4, 3.6], [0, 8.6, -1.8], signMat("X", { bg: "#0065bd", fg: "#ffffff", w: 256, h: 160, font: "900 220px Arial" }))}
        </group>
      ))}
      {shot.crowd && <Walker who="kid" pos={[46, 0.6, 20]} t={t} camPos={camPos} emotion="happy" walking={false} wave={1} />}
      {shot.crowd && <Walker who="lady" pos={[49, 0.6, 20.6]} t={t} camPos={camPos} emotion="happy" walking={false} wave={1} />}
      {shot.gap && <GapMark t={t} />}
      {shot.oldLocks && <OldLocks t={t} />}
      {shot.motor && <MotorGlow t={t} />}
      {shot.same && (
        <group>
          {[gondA(phi), gondB(phi)].map((g, i) => (
            <mesh key={i} position={[0, g[1] + 6.4, g[2]]} material={signMat("= SAME WEIGHT", { bg: "#16a34a", fg: "#ffffff", w: 512, h: 112, font: "900 64px Arial", basicMat: true })} userData={{ noink: true }}>
              <planeGeometry args={[14, 3]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
function GapMark({ t }) {
  const k = ramp(t, K.canals - 0.2, K.apart);
  return (
    <group userData={{ noink: true }}>
      <Arrow a={[-30, 0.5, 9]} b={[-30, 23.5, 9]} k={k} color={[3.2, 2.2, 0.3]} r={0.7} />
      <Arrow a={[-30, 23.5, 9]} b={[-30, 0.5, 9]} k={k} color={[3.2, 2.2, 0.3]} r={0.7} />
      {k > 0.5 && <mesh position={[-30, 12, 10.5]} material={signMat("24 m", { bg: "#ffd23f", fg: "#16131f", w: 256, h: 128, font: "900 96px Arial", basicMat: true })}><planeGeometry args={[8, 4]} /></mesh>}
    </group>
  );
}
/** the old flight of 11 locks on the slope, filled in */
function OldLocks({ t }) {
  const k = ramp(t, K.filled - 0.3, K.filled + 0.9);
  const ghost = std("#9fd2ff", { transparent: true, opacity: 0.45 * (1 - k * 0.6), depthWrite: false, emissive: "#3f86a6", emissiveIntensity: 0.5 });
  const dirt = std("#8a6a45", { roughness: 1 });
  return (
    <group>
      {Array.from({ length: 11 }, (_, i) => {
        const y = 2.2 * i;
        const x = 30 + i * 16;
        const fill = clamp01(k * 11 - (10 - i));
        return (
          <group key={i} position={[x, y, -70]}>
            {bx([16, 2.2 + 0.5, 30], [0, y * 0 - 1.2, 0], grassMat([2, 3]))}
            {bx([14, 2.2, 8], [0, 1.1, 0], ghost, { castShadow: false })}
            {fill > 0 && bx([14, 2.2 * fill + 0.1, 8], [0, (2.2 * fill + 0.1) / 2, 0], dirt)}
            {bx([0.5, 2.6, 8.4], [-7, 1.3, 0], std("#6b4a2f"))}
          </group>
        );
      })}
    </group>
  );
}
function MotorGlow({ t }) {
  const k = 0.6 + 0.4 * Math.sin(t * 8);
  return (
    <group userData={{ noink: true }}>
      {[-17, 17].map((x) => <mesh key={x} position={[x, AXY, 0]} material={glow(0.6 * k + 0.4, 2.6 * k, 0.6)}><sphereGeometry args={[1.6, 16, 12]} /></mesh>)}
      <pointLight position={[0, AXY, 3]} intensity={60 * k} distance={30} color="#7dff9a" />
    </group>
  );
}

// ------------------------------------------------------------------ studio sets
function Kettles({ t }) {
  const cols = ["#d62f3a", "#2b82e4", "#f59e0b", "#16a34a", "#7c3aed", "#e46a2c", "#2a9d9d", "#c0392b"];
  return (
    <group>
      <mesh position={[0, 4, -4]} material={std("#e9dcc6")}><planeGeometry args={[60, 30]} /></mesh>
      {bx([24, 0.5, 5], [0, 2, 0], woodMat([4, 1], "#9a6b3f"))}
      {bx([24, 2, 4.6], [0, 0.75, 0], std("#f4efe4"))}
      {cols.map((c, i) => {
        const x = -2.55 + (i % 4) * 1.7;
        const z = i < 4 ? -1.2 : 1.0;
        const pop = ramp(t, B.kettles.start + 0.15 + i * 0.12, B.kettles.start + 0.45 + i * 0.12, easeOut);
        if (pop <= 0) return null;
        return (
          <group key={i} position={[x, 2.25, z]} scale={pop * 0.78}>
            {cy(0.62, 0.72, 1.3, [0, 0.65, 0], std(c, { roughness: 0.35, metalness: 0.2 }), 20)}
            {sp(0.62, [0, 1.3, 0], std(c, { roughness: 0.35, metalness: 0.2 }), { scale: [1, 0.45, 1] })}
            {sp(0.14, [0, 1.62, 0], std("#222"))}
            <Beam a={[0.55, 0.6, 0]} b={[1.1, 1.25, 0]} r={0.12} m={std(c)} />
            <mesh position={[-0.55, 1.05, 0]} rotation={[0, 0, Math.PI / 2]} material={std("#222")}><torusGeometry args={[0.45, 0.08, 8, 16, Math.PI]} /></mesh>
            <Puffs t={t + i} at={[1.2, 1.4, 0]} n={6} spread={0.3} rise={2.2} size={0.35} tone="#ffffff" opacity={0.7 * ramp(t, B.kettles.start + 0.8, B.kettles.start + 1.4)} />
          </group>
        );
      })}
      <directionalLight position={[4, 10, 8]} intensity={2.2} castShadow />
      <ambientLight intensity={0.7} />
    </group>
  );
}
function Tank({ t }) {
  // glass tank filled to the spout; a toy boat is lowered in and pushes water out into the jug on the scale
  const glass = std("#cfe8ff", { transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const water = std("#3f9ad6", { roughness: 0.15, transparent: true, opacity: 0.85 });
  const drop = ramp(t, B.trick.start + 0.6, K.weight - 0.6, easeInOut);
  const spill = ramp(t, K.weight - 0.9, K.weight + 0.4);
  const boatY = lerp(6.2, 3.05, drop);
  const jug = spill * 0.9;
  return (
    <group>
      <mesh position={[0, 4, -4]} material={std("#2a3550")}><planeGeometry args={[60, 30]} /></mesh>
      {bx([16, 0.5, 5], [0, 1.75, 0], woodMat([3, 1], "#8a5f36"))}
      {bx([16, 2, 4.6], [0, 0.5, 0], std("#3a3530"))}
      <group position={[-2, 2, 0]}>
        {/* tank */}
        {bx([5.2, 0.15, 2.6], [0, 0.07, 0], glass)}
        {[-1, 1].map((s) => bx([0.1, 2.2, 2.6], [s * 2.6, 1.1, 0], glass, { key: s }))}
        {[-1, 1].map((s) => bx([5.2, 2.2, 0.1], [0, 1.1, s * 1.3], glass, { key: "z" + s }))}
        {bx([5.0, 1.9, 2.4], [0, 0.95 + 0.1, 0], water, { castShadow: false })}
        {/* spout + falling stream */}
        {bx([1.0, 0.2, 0.5], [3.05, 1.9, 0], glass)}
        {spill > 0 && spill < 1 && cy(0.09, 0.09, 1.3, [3.5, 1.2, 0], water, 8, { castShadow: false })}
        <NarrowBoat pos={[0, boatY - 2, 0]} s={0.22} />
        {drop < 1 && <Beam a={[0, boatY - 1.5, 0]} b={[0, 7.5, 0]} r={0.02} m={std("#ccc")} />}
        {/* jug on a scale */}
        <group position={[4.6, 0, 0]}>
          {bx([2, 0.4, 2], [0, 0.2, 0], std("#e4e7ea", { metalness: 0.4 }))}
          {bx([1.6, 1.2, 0.05], [0, 0.6, 1.03], signMat(spill > 0.9 ? "20 t" : spill > 0.4 ? "12 t" : "0 t", { bg: "#16131f", fg: "#7dff9a", w: 256, h: 128, font: "900 84px Arial", basicMat: true }))}
          {[-1, 1].map((s) => bx([0.08, 1.6, 1.4], [s * 0.7, 1.2, 0], glass, { key: s }))}
          {bx([1.4, 0.08, 1.4], [0, 0.42, 0], glass)}
          {jug > 0.02 && bx([1.3, jug * 1.4, 1.3], [0, 0.45 + (jug * 1.4) / 2, 0], water, { castShadow: false })}
        </group>
        {/* boat's weight tag */}
        <mesh position={[-0.2, boatY + 0.6, 0.8]} material={signMat("BOAT 20 t", { bg: "#ffd23f", fg: "#16131f", w: 512, h: 128, font: "900 80px Arial", basicMat: true })} userData={{ noink: true }}><planeGeometry args={[2.2, 0.55]} /></mesh>
      </group>
      <directionalLight position={[4, 10, 8]} intensity={2.2} castShadow />
      <ambientLight intensity={0.7} />
    </group>
  );
}
function Seesaw({ t }) {
  const settle = t - B.same.start;
  const ang = 0.12 * Math.exp(-settle * 1.4) * Math.cos(settle * 6);
  const water = std("#3f9ad6", { roughness: 0.15, transparent: true, opacity: 0.9 });
  const steel = std("#e4e7ea", { metalness: 0.4, roughness: 0.4 });
  const tub = (x, boat) => (
    <group position={[x, 0.9, 0]}>
      {bx([3.4, 0.15, 1.8], [0, 0, 0], steel)}
      {[-1, 1].map((s) => bx([3.4, 1.0, 0.1], [0, 0.5, s * 0.9], steel, { key: s }))}
      {[-1, 1].map((s) => bx([0.1, 1.0, 1.8], [s * 1.7, 0.5, 0], steel, { key: "x" + s }))}
      {bx([3.3, 0.75, 1.7], [0, 0.45, 0], water, { castShadow: false })}
      {boat && <NarrowBoat pos={[0, 0.78, 0]} s={0.16} />}
      <mesh position={[0, 2.1, 0.2]} material={signMat(boat ? "WITH BOAT" : "NO BOAT", { bg: boat ? "#2b82e4" : "#55606b", fg: "#ffffff", w: 512, h: 128, font: "900 72px Arial", basicMat: true })} userData={{ noink: true }}><planeGeometry args={[2.6, 0.65]} /></mesh>
    </group>
  );
  return (
    <group>
      <mesh position={[0, 4, -4]} material={std("#2a3550")}><planeGeometry args={[60, 30]} /></mesh>
      {bx([20, 0.5, 6], [0, -0.25, 0], woodMat([3, 1], "#8a5f36"))}
      <mesh position={[0, 0.9, 0]} material={std("#f59e0b")} castShadow><coneGeometry args={[1.1, 1.8, 3]} /></mesh>
      <group position={[0, 1.85, 0]} rotation={[0, 0, ang]}>
        {bx([9, 0.25, 1.2], [0, 0, 0], std("#7a5532"))}
        {tub(-3.4, true)}
        {tub(3.4, false)}
      </group>
      <mesh position={[0, 4.6, 0.3]} material={signMat("BALANCED", { bg: "#16a34a", fg: "#ffffff", w: 512, h: 128, font: "900 80px Arial", basicMat: true })} userData={{ noink: true }} scale={ramp(t, K.seesaw - 0.3, K.seesaw + 0.1)}><planeGeometry args={[3.4, 0.85]} /></mesh>
      <directionalLight position={[4, 10, 8]} intensity={2.2} castShadow />
      <ambientLight intensity={0.7} />
    </group>
  );
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
shot(0, { fov: 50, a: { pos: [70, 14, 46], look: [0, 13, 0] }, b: { pos: [60, 12, 40], look: [0, 13, 0] } });
shot(B.kettles.start, { set: "kettles", fov: 40, a: { pos: [0, 7.2, 15], look: [0, 2.9, 0] }, b: { pos: [0.6, 6.8, 13.6], look: [0, 2.9, 0] } });
shot(B.scotland.start, { fov: 50, crowd: true, a: { pos: [56, 4, 31], look: [20, 10, 0] }, b: { pos: [52, 3.6, 28], look: [18, 11, 0] } });
shot(B.gap.start, { fov: 50, gap: true, a: { pos: [-22, 14, 74], look: [-24, 12, 0] }, b: { pos: [-20, 13, 68], look: [-24, 12, 0] } });
shot(B.locks.start, { fov: 50, oldLocks: true, a: { pos: [60, 40, 10], look: [100, 10, -70] }, b: { pos: [70, 36, 6], look: [110, 12, -70] } });
shot(B.only.start, { fov: 50, orbit: { center: [0, 0, 0], r: 75, h: 30, a0: 0.4, a1: 1.1 }, look: [0, 13, 0] });
shot(B.gondola.start, { fov: 46, a: { pos: [36, 6, 16], look: [8, 2, 0] }, b: { pos: [30, 5.5, 14], look: [4, 2, 0] } });
shot(B.turn.start, { fov: 50, a: { pos: [42, 10, 60], look: [0, 12, 0] }, b: { pos: [48, 12, 58], look: [0, 13, 0] } });
shot(B.trick.start, { set: "tank", fov: 40, a: { pos: [-0.5, 7.4, 22.5], look: [-0.5, 3.4, 0] }, b: { pos: [-0.4, 7.2, 21], look: [-0.4, 3.4, 0] } });
shot(B.same.start, { set: "seesaw", fov: 40, a: { pos: [0, 5.2, 27], look: [0, 2.6, 0] }, b: { pos: [0, 5.0, 25], look: [0, 2.6, 0] } });
shot(K.seesaw + 0.5, { fov: 50, same: true, a: { pos: [60, 18, 34], look: [0, 12, 0] }, b: { pos: [56, 18, 30], look: [0, 12, 0] } });
shot(B.energy.start, { fov: 50, motor: true, a: { pos: [44, 10, -40], look: [0, 12, 0] }, b: { pos: [40, 10, -36], look: [0, 12, 0] } });
shot(B.cta.start, { fov: 50, orbit: { center: [0, 0, 0], r: 110, h: 40, a0: 0.9, a1: 1.5 }, look: [0, 12, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.25, golden: 0.95 };
  return { sunAngle: 0.75, golden: 0.1 };
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  if (shot.set) {
    return (
      <>
        <CameraRig cam={cam} far={200} near={0.05} />
        <Post bloom={0.4} />
        <color attach="background" args={[shot.set === "kettles" ? "#e9dcc6" : "#2a3550"]} />
        {shot.set === "kettles" && <Kettles t={t} />}
        {shot.set === "tank" && <Tank t={t} />}
        {shot.set === "seesaw" && <Seesaw t={t} />}
      </>
    );
  }
  const sky = skyOf(t, skyAt);
  const phi = phiAt(t);
  return (
    <>
      <CameraRig cam={cam} far={4000} near={0.2} />
      <Post bloom={0.6} />
      <fog attach="fog" args={[sky.horizon.clone(), 300, 1600]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={120} center={[0, 10, 0]} far={500} />
      <Clouds t={t} sky={sky} />
      <Site t={t} shot={shot} phi={phi} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["giant", "wheel", "lifts", "boats", "twenty-four", "kettles", "scotland", "2002", "falkirk", "canals", "apart", "locks", "filled", "only", "rotating", "lift",
    "gondola", "turns", "up", "down", "trick", "floating", "weight", "same", "seesaw", "little", "energy"],
  hook: { lines: [["THIS", "WHEEL"], ["LIFTS", "BOATS"]], hot: ["WHEEL", "BOATS"], to: B.kettles.start - 0.08, size: 110 },
  cards: [
    { kind: "stat", from: K.lifts, to: B.kettles.start - 0.05, y: 430, top: "UP", big: "24 METRES", color: "#2b82e4" },
    { kind: "stat", from: K.kettles - 0.4, to: B.scotland.start - 0.05, top: "THE ENERGY OF", big: "A FEW KETTLES", color: "#e0461b", icon: <Icon.kettle /> },
    { kind: "year", from: K.y2002 - 0.1, to: B.gap.start - 0.05, tag: "SCOTLAND", tagColor: "#0065bd", year: "2002", sub: "THE FALKIRK WHEEL OPENS" },
    { kind: "stat", from: K.canals - 0.2, to: B.locks.start - 0.05, top: "TWO CANALS", big: "24 m APART", color: "#c08a00" },
    { kind: "stat", from: K.locks - 0.2, to: B.only.start - 0.05, top: "THE OLD FLIGHT OF 11 LOCKS", big: "FILLED IN", color: "#8a5a33", icon: <Icon.cross /> },
    { kind: "stat", from: K.only - 0.2, to: B.gondola.start - 0.05, top: "THE WORLD'S ONLY", big: "ROTATING BOAT LIFT", color: "#2b82e4" },
    { kind: "stat", from: K.gondola - 0.4, to: B.turn.start - 0.05, top: "BOATS FLOAT INTO", big: "A GONDOLA", color: "#2b82e4", icon: <Icon.drop /> },
    { kind: "stat", from: K.turns - 0.2, to: B.trick.start - 0.05, top: "THE WHOLE WHEEL", big: "TURNS", color: "#16a34a" },
    { kind: "stat", from: K.trick - 0.2, to: B.same.start - 0.05, top: "THE TRICK", big: "BOAT IN = WATER OUT", color: "#c08a00" },
    { kind: "stat", from: K.same - 0.2, to: B.energy.start - 0.05, top: "BOTH GONDOLAS", big: "WEIGH THE SAME", color: "#16a34a", icon: <Check /> },
    { kind: "stat", from: K.little - 0.3, to: B.cta.start - 0.05, top: "SO TURNING IT TAKES", big: "VERY LITTLE ENERGY", color: "#16a34a", icon: <Icon.kettle /> },
  ],
  cta: { from: B.cta.start, q: ["Would you", "ride it?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.05, "riser", 0.3);
  add(K.lifts, "pop", 0.4);
  add(B.kettles.start + 0.2, "pop", 0.3);
  add(K.kettles - 0.2, "hiss", 0.5);
  add(K.y2002 - 0.1, "ding", 0.45);
  add(K.canals - 0.2, "pop", 0.4);
  add(K.locks - 0.2, "pop", 0.35);
  add(K.filled - 0.2, "rumble", 0.4);
  add(K.only - 0.2, "riser", 0.35);
  add(K.gondola - 0.4, "wave", 0.4);
  add(K.turns - 0.6, "clank", 0.45);
  add(K.turns, "riser", 0.4);
  add(K.trick - 0.2, "ding", 0.4);
  add(K.weight - 0.8, "wave", 0.45);
  add(K.same - 0.2, "pop", 0.4);
  add(K.seesaw - 0.3, "ding", 0.4);
  add(K.little - 0.3, "pop", 0.4);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const FALKIRK_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Falkirk = makeShow({ id: "falkirk", World, Overlay, shots: SHOTS, sfx: SFX });
