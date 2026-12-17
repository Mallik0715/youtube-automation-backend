// Showcase short: "The 660-Tonne Ball Inside Taipei 101" (tuned mass damper).
// Narration: python scripts/showcase/tts.py remotion/showcase/taipei/script.json assets/showcase/taipei remotion/showcase/taipei/timing.json
// World (1 unit ~ 1 m): the tower stands at the origin; the damper ball hangs inside the top block (BALL_Y),
// visitors watch it from the viewing floor DECK_Y; mountains ring the city.
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash, backOut } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon, Check } from "../common/cards";
import { INK } from "../common/kit";
import { Sky, Clouds, Lit, Skyline, Water, std, glow, paint, bx, cy, sp, Beam, Arrow, Labels, Cast, skyOf, Hills, asphaltMat, grassMat, Tree } from "../common/props";
import { Rain } from "../lighthouse/world";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  ball: W("hook", "ball"),
  tonnes: W("weight", "tonnes"),
  taipei: W("tower", "taipei"),
  y2004: W("tower", "2004"),
  metres: W("tower", "metres"),
  six: W("tallest", "six"),
  tallest: W("tallest", "tallest"),
  typhoons: W("danger", "typhoons"),
  quakes: W("danger", "earthquakes"),
  floors: W("ball", "floors"),
  massive: W("ball", "massive"),
  tuned: W("damper", "tuned"),
  pushes: W("swing", "pushes"),
  swings: W("swing", "swings"),
  calms: W("swing", "calms"),
  cup: W("cup", "cup"),
  y2015: W("soudelor", "2015"),
  soudelor: W("soudelor", "soudelor"),
  metre: W("soudelor", "metre"),
  visitors: W("babies", "visitors"),
  babies: W("babies", "babies"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ the tower (approximate massing)
const SECTIONS = (() => {
  const s = [{ y0: 0, h: 100, r0: 34, r1: 24, base: true }];
  for (let i = 0; i < 8; i++) s.push({ y0: 100 + i * 31, h: 31, r0: 21.5, r1: 26.5 });
  s.push({ y0: 348, h: 44, r0: 22, r1: 19, top: true });
  s.push({ y0: 392, h: 28, r0: 14, r1: 12 });
  s.push({ y0: 420, h: 26, r0: 9, r1: 7.5 });
  return s;
})();
export const BALL_Y = 372;
const BALL_R = 2.75;
const DECK_Y = 366;
const CEIL_Y = 389;
const LOW_Y = 357;

// ------------------------------------------------------------------ motion
/** wind-driven sway of the whole tower (radians about its base) and the ball's swing (m, local x) */
function sway(t) {
  if (t < B.weight.start) return { lean: Math.sin(t * 2.2) * 0.004, ball: -Math.sin(t * 2.2) * 0.75 };
  if (t >= B.danger.start && t < B.ball.start) {
    const k = ramp(t, B.danger.start, K.typhoons);
    return { lean: Math.sin(t * 2.4) * 0.012 * k, ball: 0 };
  }
  if (t >= B.swing.start && t < B.cup.start) {
    const decay = 1 - 0.75 * ramp(t, K.calms - 0.3, B.cup.start);
    const k = ramp(t, K.pushes - 0.2, K.pushes + 0.4);
    const ph = (t - B.swing.start) * 2.1;
    return { lean: Math.sin(ph) * 0.035 * k * decay, ball: -Math.sin(ph) * 3.2 * k * Math.min(1, decay + 0.3) };
  }
  if (t >= B.cup.start && t < B.soudelor.start) return { lean: 0, ball: -Math.sin((t - B.cup.start) * 2.1) * 0.6 };
  if (t >= B.soudelor.start && t < B.babies.start) {
    const k = ramp(t, B.soudelor.start, K.metre);
    return { lean: Math.sin(t * 2.2) * 0.004 * k, ball: -Math.sin(t * 2.2) * 1.0 * k };
  }
  return { lean: 0, ball: Math.sin(t * 1.4) * 0.12 };
}
const stormAt = (t) => (t < B.weight.start ? 1 : t >= B.danger.start && t < B.ball.start ? ramp(t, B.danger.start, K.typhoons) : t >= B.soudelor.start && t < B.babies.start ? 1 : 0);
const xrayAt = (t) => (t >= B.swing.start && t < B.cup.start ? 0.5 : t >= B.ball.start && t < B.cup.start ? ramp(t, B.ball.start, B.ball.start + 0.6) : 0);
const quakeAt = (t) => (t >= K.quakes - 0.1 && t < B.ball.start ? 1 : 0);
function skyAt(t) {
  const st = stormAt(t);
  if (t >= B.cta.start) return { sunAngle: 0.3, golden: 0.8 };
  return { sunAngle: lerp(0.9, 0.5, st), storm: st, flash: st > 0.5 ? Math.max(0, 1 - Math.abs(((t * 0.7) % 3) - 1.5) / 0.08) * 0.8 : 0 };
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
const D = DECK_Y;
const visitors = [
  { who: "tourist", at: [-9.6, D, -1.0], emotion: "surprised" },
  { who: "kid", at: [-9.4, D, 0.9], emotion: "happy", wave: 1 },
];
shot(0, { fov: 56, inside: true, a: { pos: [-15, D + 1.6, 9], look: [0, BALL_Y + 1, 0] }, b: { pos: [-14, D + 1.4, 8], look: [0, BALL_Y + 1.5, 0] }, shake: [0.4, 3], shakeAmp: 0.1, rain: true,
  cast: [{ who: "tourist", at: [-9.5, D, 4.5], emotion: "scared" }, { who: "kid", at: [-9.0, D, 6.6], emotion: "surprised" }] });
shot(B.weight.start, { fov: 44, inside: true, a: { pos: [-13, BALL_Y - 1, -4], look: [0, BALL_Y, 0] }, b: { pos: [-11.5, BALL_Y - 0.6, -3.4], look: [0, BALL_Y, 0] } });
shot(B.tower.start, { fov: 52, a: { pos: [150, 4, 330], look: [0, 80, 0] }, b: { pos: [260, 210, 560], look: [0, 290, 0] }, labels: [{ key: "taipei", from: K.taipei }] });
shot(B.tallest.start, { fov: 46, orbit: { center: [0, 0, 0], r: 360, h: 470, a0: 0.7, a1: 1.3 }, look: [0, 330, 0] });
shot(B.danger.start, { fov: 50, a: { pos: [-260, 160, 420], look: [0, 260, 0] }, b: { pos: [-230, 150, 380], look: [0, 270, 0] }, shake: [K.quakes - 0.1, B.ball.end], shakeAmp: 0.45, wind: true, rain: true });
shot(B.ball.start, { fov: 44, a: { pos: [70, 400, 140], look: [0, 370, 0] }, b: { pos: [58, 392, 118], look: [0, 372, 0] }, labels: [{ key: "floors", from: K.floors - 0.6 }, { key: "ball", from: K.massive }] });
shot(B.damper.start, { fov: 50, inside: true, a: { pos: [-12, D + 3.5, 10], look: [0, BALL_Y, 0] }, b: { pos: [-10.5, D + 3, 8.5], look: [0, BALL_Y, 0] }, labels: [{ key: "damper", from: K.tuned - 0.1 }] });
shot(B.swing.start, { fov: 46, a: { pos: [0, 250, 660], look: [0, 262, 0] }, b: { pos: [0, 255, 630], look: [0, 265, 0] }, arrows: true });
shot(B.cup.start, { fov: 50, inside: true, a: { pos: [-1, BALL_Y - 3.5, 13], look: [0, BALL_Y, 0] }, b: { pos: [-0.5, BALL_Y - 3.2, 12], look: [0, BALL_Y, 0] } });
shot(B.soudelor.start, { fov: 52, inside: true, a: { pos: [-13.5, D + 2.2, -9], look: [0, BALL_Y, 0] }, b: { pos: [-12.2, D + 2, -8], look: [0, BALL_Y, 0] }, shake: [B.soudelor.start + 0.5, B.babies.start], shakeAmp: 0.07, rain: true, metre: true });
shot(B.babies.start, { fov: 46, inside: true, a: { pos: [-17.5, D + 1.7, 0], look: [-4, D + 2.7, 0] }, b: { pos: [-16.8, D + 1.6, 0], look: [-4, D + 2.8, 0] }, babies: true, cast: visitors });
shot(B.cta.start, { fov: 48, orbit: { center: [0, 0, 0], r: 520, h: 230, a0: -0.4, a1: 0.15 }, look: [0, 260, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  taipei: { text: "TAIPEI 101", at: [70, 300, 60], to: [10, 280, 10], accent: "#16a34a" },
  floors: { text: "FLOORS 87–92", at: [52, 405, 50], to: [20, 375, 20], accent: "#f59e0b" },
  ball: { text: "STEEL BALL", at: [-30, 392, 40], to: [-2, BALL_Y + 1, 2], accent: "#ff4d3a" },
  damper: { text: "TUNED MASS DAMPER", at: [-3, BALL_Y + 6.5, 4], to: [0, BALL_Y + 2.4, 0.6], accent: "#f59e0b" },
};

// ------------------------------------------------------------------ materials
const glassMap = () => paint("t101-glass", 256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, "#3f8f8c"); gr.addColorStop(0.5, "#6cb7ad"); gr.addColorStop(1, "#3a7f82");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(20,50,55,0.55)";
  for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3);
  for (let x = 0; x < w; x += 21) g.fillRect(x, 0, 2, h);
}, [6, 6]);
const ballMap = () => paint("t101-ball", 256, 256, (g, w, h) => {
  g.fillStyle = "#e0a92e"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 41; i++) {
    const y = (i / 41) * h;
    g.fillStyle = i % 2 ? "#f2c04a" : "#cf9a24";
    g.fillRect(0, y, w, h / 41 - 1);
  }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, h * 0.2, w, h * 0.08);
});

function Section({ s, mat }) {
  return (
    <mesh position={[0, s.y0 + s.h / 2, 0]} rotation={[0, Math.PI / 4, 0]} material={mat} castShadow receiveShadow>
      <cylinderGeometry args={[s.r1 * Math.SQRT2, s.r0 * Math.SQRT2, s.h, 4, 1]} />
    </mesh>
  );
}

/** damper ball, cables, pistons, viewing floor - in tower-local coordinates */
function Damper({ t, offset, detail }) {
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ map: ballMap(), roughness: 0.32, metalness: 0.75, color: "#ffffff", emissive: "#5a3a00", emissiveIntensity: 0.25 }), []);
  const steel = std("#9aa3ad", { roughness: 0.35, metalness: 0.7 });
  const dark = std("#2b2f36", { roughness: 0.5, metalness: 0.5 });
  const piston = std("#d1d5db", { roughness: 0.3, metalness: 0.7 });
  const bx0 = offset;
  const attach = [[2.0, 0], [-2.0, 0], [0, 2.0], [0, -2.0], [1.5, 1.5], [-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5]];
  return (
    <group>
      {/* ball: a stack of 41 steel plates */}
      <mesh position={[bx0, BALL_Y, 0]} material={gold} castShadow><sphereGeometry args={[BALL_R, 40, 28]} /></mesh>
      {bx([BALL_R * 2.2, 0.5, BALL_R * 2.2], [bx0, BALL_Y + BALL_R + 0.2, 0], dark)}
      {/* suspension cables up to the 92nd floor */}
      {attach.map(([x, z], i) => <Beam key={i} a={[bx0 + x * 0.7, BALL_Y + BALL_R + 0.4, z * 0.7]} b={[x * 2.2, CEIL_Y, z * 2.2]} r={0.09} m={dark} />)}
      {/* hydraulic dampers to the floor below */}
      {detail && attach.slice(0, 8).map(([x, z], i) => {
        const a = [bx0 + x * 0.9, BALL_Y - BALL_R + 0.6, z * 0.9];
        const b = [x * 3.6, LOW_Y + 0.2, z * 3.6];
        return (
          <group key={`p${i}`}>
            <Beam a={a} b={b} r={0.22} m={piston} />
            <Beam a={[lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.45), lerp(a[2], b[2], 0.45)]} b={b} r={0.32} m={steel} />
          </group>
        );
      })}
      {detail && (
        <group>
          {/* ceiling, lower floor, viewing floor with an opening around the ball */}
          {bx([38, 0.6, 38], [0, CEIL_Y + 0.3, 0], std("#d9d4c7"))}
          {bx([38, 0.6, 38], [0, LOW_Y, 0], std("#8f8a80"))}
          <mesh position={[0, DECK_Y - 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={std("#b8a98e", { roughness: 0.85, side: THREE.DoubleSide })} receiveShadow>
            <ringGeometry args={[7.2, 26, 48]} />
          </mesh>
          {Array.from({ length: 40 }, (_, i) => {
            const a = (i / 40) * Math.PI * 2;
            return cy(0.05, 0.05, 1.1, [Math.cos(a) * 7.3, DECK_Y + 0.35, Math.sin(a) * 7.3], dark, 6, { key: i });
          })}
          <mesh position={[0, DECK_Y + 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={dark}><torusGeometry args={[7.3, 0.07, 6, 64]} /></mesh>
          {/* inner glass wall with the sky outside */}
          <mesh position={[0, (LOW_Y + CEIL_Y) / 2, 0]} rotation={[0, Math.PI / 4, 0]} material={std("#bfe0ea", { transparent: true, opacity: 0.16, side: THREE.BackSide, roughness: 0.1 })}>
            <cylinderGeometry args={[18 * Math.SQRT2, 19 * Math.SQRT2, CEIL_Y - LOW_Y, 4, 1, true]} />
          </mesh>
          {[0, 1, 2, 3].map((q) => Array.from({ length: 7 }, (_, i) => {
            const a = Math.PI / 4 + q * Math.PI / 2;
            const u = -15 + i * 5;
            const x = Math.cos(a) * 0 + (q % 2 === 0 ? (q === 0 ? 18.4 : -18.4) : u);
            const z = q % 2 === 1 ? (q === 1 ? 18.4 : -18.4) : u;
            return bx([0.35, CEIL_Y - LOW_Y, 0.35], [x, (LOW_Y + CEIL_Y) / 2, z], std("#3d4a52"), { key: `${q}-${i}` });
          }))}
        </group>
      )}
    </group>
  );
}

function Tower({ t }) {
  const xr = xrayAt(t);
  const sw = sway(t);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", map: glassMap(), roughness: 0.2, metalness: 0.45 }), []);
  glass.opacity = 1 - xr * 0.85;
  glass.transparent = xr > 0.01;
  glass.depthWrite = xr < 0.01;
  const trim = std("#cfd8d6", { roughness: 0.5, metalness: 0.3 });
  const band = glow(2.6, 1.8, 0.3, { transparent: true, opacity: 0.35 * xr });
  return (
    <group rotation={[0, 0, -sw.lean]}>
      {SECTIONS.map((s, i) => <Section key={i} s={s} mat={glass} />)}
      {SECTIONS.slice(1, 9).map((s, i) => bx([s.r0 * 2 + 1, 1.2, s.r0 * 2 + 1], [0, s.y0 + 0.6, 0], trim, { key: i }))}
      {cy(2.2, 3.2, 14, [0, 452, 0], trim, 12)}
      {cy(0.35, 1.6, 50, [0, 484, 0], trim, 10)}
      {/* the 87-92 band glows in the x-ray */}
      {xr > 0.02 && <mesh position={[0, (LOW_Y + CEIL_Y) / 2, 0]} rotation={[0, Math.PI / 4, 0]} material={band} userData={{ noink: true }}><cylinderGeometry args={[21 * Math.SQRT2, 21.5 * Math.SQRT2, CEIL_Y - LOW_Y, 4, 1]} /></mesh>}
      <Damper t={t} offset={sw.ball} detail={true} />
      {/* podium mall */}
      {bx([70, 30, 60], [0, 15, 70], std("#cfd8d6", { roughness: 0.6 }))}
    </group>
  );
}

/** the Damper Babies: round mascots bouncing on the viewing floor */
const BABY = [
  { c: "#ef4444", x: -12.6, z: -0.9 },
  { c: "#facc15", x: -12.9, z: 0.05 },
  { c: "#22c55e", x: -12.6, z: 1.0 },
];
function Babies({ t, shot }) {
  if (!shot.babies) return null;
  const k = ramp(t, K.babies - 0.3, K.babies + 0.2, backOut);
  if (k <= 0) return null;
  return BABY.map((b, i) => {
    const hop = Math.abs(Math.sin(t * 6 + i * 1.3)) * 0.4;
    const m = std(b.c, { roughness: 0.4, metalness: 0.2 });
    return (
      <group key={i} position={[b.x, DECK_Y + 0.38 + hop * 0.6, b.z]} scale={k * 0.6} rotation={[0, -Math.PI / 2, 0]}>
        {sp(0.6, [0, 0, 0], m)}
        {sp(0.14, [-0.2, 0.14, 0.52], std("#ffffff"))}
        {sp(0.14, [0.2, 0.14, 0.52], std("#ffffff"))}
        {sp(0.07, [-0.2, 0.14, 0.64], std(INK))}
        {sp(0.07, [0.2, 0.14, 0.64], std(INK))}
        <mesh position={[0, -0.14, 0.56]} rotation={[0, 0, Math.PI]} material={std(INK)}><torusGeometry args={[0.13, 0.03, 6, 12, Math.PI]} /></mesh>
      </group>
    );
  });
}

function WindArrows({ t, shot, ball }) {
  if (!shot.wind && !shot.arrows) return null;
  if (shot.wind) {
    const k = ramp(t, K.typhoons - 0.4, K.typhoons + 0.1);
    return Array.from({ length: 6 }, (_, i) => {
      const y = 180 + i * 45;
      const off = (t * 0.8 + i * 0.29) % 1;
      return <Arrow key={i} a={[-250 + off * 60, y, 60]} b={[-40, y, 20]} k={k} color={[0.4, 1.4, 3.2]} r={2.4} />;
    });
  }
  // the swing diagram: wind arrow pushing the tower, the ball moving the other way
  const sw = sway(t);
  const dir = Math.sign(-sw.lean) || 1;
  const k = ramp(t, K.pushes - 0.2, K.pushes + 0.3);
  const kb = ramp(t, K.swings - 0.3, K.swings + 0.2);
  return (
    <group>
      <Arrow a={[-dir * 150, 300, 0]} b={[-dir * 45, 300, 0]} k={k} color={[0.4, 1.4, 3.2]} r={6} />
      <Arrow a={[sw.ball * 1.5, BALL_Y + 22, 30]} b={[sw.ball * 1.5 + Math.sign(sw.ball || 1) * 50, BALL_Y + 22, 30]} k={kb * Math.min(1, Math.abs(sw.ball) / 1.2)} color={[3, 2, 0.3]} r={4} />
    </group>
  );
}

/** 1 m marker beside the ball (Soudelor) */
function Metre({ t, shot, offset }) {
  if (!shot.metre) return null;
  const k = ramp(t, K.metre - 0.4, K.metre + 0.1);
  return (
    <group userData={{ noink: true }}>
      <Arrow a={[0, BALL_Y - BALL_R - 0.6, 3.6]} b={[1, BALL_Y - BALL_R - 0.6, 3.6]} k={k} color={[3, 2, 0.3]} r={0.07} />
      <Arrow a={[1, BALL_Y - BALL_R - 0.6, 3.6]} b={[0, BALL_Y - BALL_R - 0.6, 3.6]} k={k} color={[3, 2, 0.3]} r={0.07} />
    </group>
  );
}

const HILLS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + hash(i) * 0.3;
  const r = 900 + hash(i + 4) * 300;
  return [Math.sin(a) * r, Math.cos(a) * r, 220 + hash(i + 2) * 160, 120 + hash(i + 7) * 140, 1.2];
});

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  const sw = sway(t);
  const inside = !!shot.inside;
  const q = quakeAt(t);
  return (
    <>
      <CameraRig cam={cam} far={5000} />
      <Post bloom={0.6} />
      <fog attach="fog" args={[sky.horizon.clone(), inside ? 300 : 700, inside ? 2400 : 3200]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={inside ? 40 : 300} center={inside ? [0, BALL_Y, 0] : [0, 200, 0]} far={inside ? 120 : 1400} />
      {inside && <pointLight position={[-6, BALL_Y + 8, 6]} intensity={300} distance={40} color="#fff1d6" />}
      {inside && <pointLight position={[6, DECK_Y + 3, -6]} intensity={120} distance={30} color="#ffe2b0" />}
      <Clouds t={t} sky={sky} />
      <group position={[0, q ? Math.sin(t * 40) * 0.6 : 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={asphaltMat([80, 80])} receiveShadow><planeGeometry args={[3000, 3000]} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} material={grassMat([120, 120])}><planeGeometry args={[6000, 6000]} /></mesh>
        <Hills list={HILLS} tone="#4f8a4a" />
        <Skyline seed={7} rMin={90} rMax={900} n={190} hMin={18} hMax={85} night={0} clear={[0, 70, 75]} />
        {[[40, -60], [-50, -40], [60, 20], [-45, 120], [50, 120]].map(([x, z], i) => <Tree key={i} at={[x, 0, z]} s={2.4} />)}
      </group>
      <Tower t={t} />
      <WindArrows t={t} shot={shot} />
      <Babies t={t} shot={shot} />
      <Metre t={t} shot={shot} offset={sw.ball} />
      {shot.rain && stormAt(t) > 0.3 && !inside && <Rain t={t} at={[cam.pos[0] * 0.9, cam.pos[1] - 10, cam.pos[2] * 0.9]} amount={1} />}
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Cup = () => (
  <svg width="84" height="84" viewBox="0 0 84 84"><path d="M16 24 H62 L56 74 H22 Z" fill="#fff" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M20 34 H58" stroke="#8b5a2b" strokeWidth="8" /><path d="M62 34 a10 10 0 0 1 0 20 h-4" fill="none" stroke={INK} strokeWidth="6" /></svg>
);
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["giant", "ball", "tonnes", "taipei", "tallest", "typhoons", "earthquakes", "eighty-seventh", "ninety-second", "massive", "steel", "tuned", "mass", "damper",
    "wind", "pushes", "swings", "other", "calms", "cup", "soudelor", "metre", "visitors", "damper", "babies"],
  hook: { lines: [["A", "GIANT", "BALL"], ["INSIDE", "A", "SKYSCRAPER"]], hot: ["GIANT", "BALL"], to: B.weight.start - 0.08, size: 80 },
  cards: [
    { kind: "stat", from: K.tonnes - 0.5, to: B.tower.start - 0.05, top: "IT WEIGHS", big: "660 TONNES", color: "#c08a00" },
    { kind: "year", from: K.y2004 - 0.1, to: B.tallest.start - 0.05, tag: "TAIWAN", tagColor: "#16a34a", year: "2004", sub: "TAIPEI 101 OPENS" },
    { kind: "stat", from: K.metres - 0.4, to: B.tallest.start - 0.05, y: 430, top: "HEIGHT", big: "508 m", tilt: -2 },
    { kind: "stat", from: K.tallest - 0.1, to: B.danger.start - 0.05, top: "2004 – 2010", big: "WORLD'S TALLEST", color: "#16a34a", icon: <Check /> },
    { kind: "stat", from: K.typhoons - 0.1, to: B.ball.start - 0.05, top: "TAIWAN GETS", big: "TYPHOONS", color: "#2b82e4", icon: <Icon.wind /> },
    { kind: "stat", from: K.quakes - 0.1, to: B.ball.start - 0.05, y: 430, top: "AND", big: "EARTHQUAKES", color: "#e0461b", icon: <Icon.warn />, tilt: -2 },
    { kind: "stat", from: K.floors - 0.6, to: B.damper.start - 0.05, top: "HANGING BETWEEN", big: "FLOORS 87–92", color: "#c08a00" },
    { kind: "stat", from: K.tuned - 0.1, to: B.swing.start - 0.05, top: "IT'S CALLED A", big: "TUNED MASS DAMPER", color: "#e0461b" },
    { kind: "stat", from: K.pushes - 0.1, to: B.cup.start - 0.05, top: "WIND PUSHES", big: "TOWER ONE WAY", color: "#2b82e4", icon: <Icon.wind /> },
    { kind: "stat", from: K.swings - 0.1, to: B.cup.start - 0.05, y: 430, top: "THE BALL SWINGS", big: "THE OTHER WAY", color: "#c08a00", tilt: -2 },
    { kind: "stat", from: K.cup - 0.3, to: B.soudelor.start - 0.05, top: "LIKE STEADYING", big: "A CUP ON A BUS", icon: <Cup /> },
    { kind: "year", from: K.y2015 - 0.1, to: B.babies.start - 0.05, tag: "TYPHOON", tagColor: "#2b82e4", year: "2015", sub: "SOUDELOR" },
    { kind: "stat", from: K.metre - 0.3, to: B.babies.start - 0.05, y: 430, top: "THE BALL SWUNG", big: "≈ 1 METRE", color: "#c08a00", tilt: -2 },
    { kind: "stat", from: K.visitors - 0.1, to: B.cta.start - 0.05, top: "TODAY", big: "VISITORS WATCH IT", icon: <Icon.eye /> },
    { kind: "stat", from: K.babies - 0.3, to: B.cta.start - 0.05, y: 430, top: "MEET THE", big: "DAMPER BABIES", color: "#e0461b", tilt: -2 },
  ],
  cta: { from: B.cta.start, q: ["Would you stand next to it", "in a typhoon?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.02, "thunder", 0.5);
  add(0.4, "creak", 0.5);
  add(K.ball - 0.1, "thud", 0.45);
  add(K.tonnes - 0.5, "boom", 0.4);
  add(K.y2004 - 0.1, "pop", 0.4);
  add(K.metres - 0.4, "riser", 0.35);
  add(K.tallest - 0.1, "ding", 0.45);
  add(B.danger.start, "thunder", 0.5);
  add(K.typhoons - 0.1, "whoosh", 0.5);
  add(K.quakes - 0.1, "rumble", 0.6);
  add(K.floors - 0.6, "pop", 0.4);
  add(K.massive, "thud", 0.45);
  add(K.tuned - 0.1, "ding", 0.4);
  add(K.pushes - 0.1, "whoosh", 0.45);
  add(K.swings - 0.1, "creak", 0.45);
  add(K.calms, "ding", 0.35);
  add(K.cup - 0.3, "pop", 0.4);
  add(B.soudelor.start, "thunder", 0.5);
  add(K.y2015 - 0.1, "pop", 0.4);
  add(K.metre - 0.3, "creak", 0.5);
  add(K.visitors - 0.1, "pop", 0.35);
  add(K.babies - 0.3, "pop", 0.45);
  add(K.babies, "ding", 0.35);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const TAIPEI_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Taipei = makeShow({ id: "taipei", World, Overlay, shots: SHOTS, sfx: SFX });
