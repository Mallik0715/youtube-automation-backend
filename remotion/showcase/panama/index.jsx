// Showcase short: "Ships Climb a Staircase of Water" (Panama Canal locks, 1881-1914).
// Narration: python scripts/showcase/tts.py remotion/showcase/panama/script.json assets/showcase/panama remotion/showcase/panama/timing.json
// Three sets: LOCKS (the twin-lane 3-step staircase, canal along x, sea at -x, lake at +x),
// MAP (a stylised Americas seen from above), DIG (the jungle cut, 1880s-1900s).
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon } from "../common/cards";
import { Sky, Clouds, Lit, Water, std, glow, texMat, speckle, bx, cy, Beam, Arrow, Labels, Cast, skyOf, Puffs, Tree, Hills, concreteMat, woodMat, grassMat, Walker } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  staircase: W("hook", "staircase"),
  continent: W("cross", "continent"),
  atlantic: W("oceans", "atlantic"),
  pacific: W("oceans", "pacific"),
  y1881: W("french", "1881"),
  landslides: W("gaveup", "landslides"),
  thousands: W("gaveup", "thousands"),
  gave: W("gaveup", "gave"),
  mosquitoes: W("usa", "mosquitoes"),
  yellow: W("usa", "yellow"),
  y1914: W("opened", "1914"),
  locks: W("locks", "locks"),
  close: W("locks", "close"),
  flows: W("locks", "flows"),
  rises: W("locks", "rises"),
  lake: W("lake", "lake"),
  metres: W("lake", "metres"),
  lowered: W("down", "lowered"),
  other: W("down", "other"),
  thirteen: W("saves", "thirteen"),
  south: W("saves", "south"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ the locks
const L = [0, 8.7, 17.3, 26];
const CL = 110; // chamber length
const X0 = -165; // sea gate
const xg = (g) => X0 + g * CL; // gate g (0 sea .. 3 lake)
const xc = (i) => X0 + (i + 0.5) * CL; // chamber centre
const ZA = -25, ZBl = 25, HALF = 17;
const FLOOR = -14;

// ship A (old steamship, lane A, climbing); keyframes [t, x, y]
function shipA(t) {
  const s = B.lake.start;
  const keys = [
    [0, xc(1), L[1]], [B.hook.end, xc(1), L[2]],
    [B.opened.start, -300, 0], [B.opened.end, -255, 0],
    [B.locks.start, -255, 0], [K.close - 0.3, xc(0), 0], [K.flows, xc(0), 0], [B.locks.end, xc(0), L[1]],
    [s + 0.4, xc(0), L[1]], [s + 1.0, xc(1), L[1]], [s + 1.2, xc(1), L[1]], [s + 1.9, xc(1), L[2]],
    [s + 2.2, xc(1), L[2]], [s + 2.7, xc(2), L[2]], [s + 3.0, xc(2), L[2]], [s + 3.3, xc(2), L[3]], [s + 3.6, xc(2), L[3]], [B.lake.end + 0.2, 240, L[3]],
    [B.cta.start, 300, L[3]], [DURATION, 340, L[3]],
  ];
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [ta, xa, ya] = keys[i], [tb, xb, yb] = keys[i + 1];
  if (t <= ta) return { x: xa, y: ya };
  const u = easeInOut(clamp01((t - ta) / Math.max(0.001, tb - ta)));
  // between beats (hook -> opened) we jump, not slide
  if (tb - ta > 6) return t < tb ? { x: xa, y: ya } : { x: xb, y: yb };
  return { x: lerp(xa, xb, u), y: lerp(ya, yb, u) };
}
// ship B (modern container ship, lane B, going down)
function shipB(t) {
  const s = B.down.start;
  if (t < s) return { x: xc(2), y: L[3] };
  const k = [[s, xc(2), L[3]], [s + 1.0, xc(2), L[2]], [s + 1.3, xc(2), L[2]], [s + 2.0, xc(1), L[2]], [s + 2.1, xc(1), L[2]], [B.down.end, xc(1), L[1]]];
  let i = 0;
  while (i < k.length - 2 && t >= k[i + 1][0]) i++;
  const u = easeInOut(clamp01((t - k[i][0]) / Math.max(0.001, k[i + 1][0] - k[i][0])));
  return { x: lerp(k[i][1], k[i + 1][1], u), y: lerp(k[i][2], k[i + 1][2], u) };
}
function levelA(t, i) {
  const s = shipA(t);
  if (s.x < xg(i) - 20) return L[i];
  if (s.x > xg(i + 1) + 20) return L[i + 1];
  return THREE.MathUtils.clamp(s.y, L[i], L[i + 1]);
}
function levelB(t, i) {
  const s = shipB(t);
  if (i === 0) return L[1];
  if (s.x > xg(i + 1) + 20) return L[i + 1];
  return THREE.MathUtils.clamp(s.y, L[i], L[i + 1]);
}
function gateA(t, g) {
  const s = B.lake.start;
  const win = (a, b) => ramp(t, a, a + 0.35) * (1 - ramp(t, b, b + 0.35));
  if (g === 0) return t >= B.opened.start && t < B.lake.start ? win(B.opened.start + 0.4, K.close - 0.3) : 0;
  if (g === 1) return win(s + 0.3, s + 1.0);
  if (g === 2) return win(s + 2.1, s + 2.7);
  if (g === 3) return t >= s + 3.3 ? ramp(t, s + 3.3, s + 3.6) : 0;
  return 0;
}
function gateB(t, g) {
  const s = B.down.start;
  if (g === 2) return ramp(t, s + 1.0, s + 1.3) * (1 - ramp(t, s + 2.0, s + 2.3));
  return 0;
}

// ------------------------------------------------------------------ the map (stylised Americas, top view, x east / z south)
const AMERICAS = [[-380, -500], [-150, -520], [120, -500], [260, -430], [300, -340], [230, -280], [140, -250], [90, -190], [60, -130], [44, -85], [36, -58], [62, -40], [110, -16], [220, 18], [300, 80], [330, 160], [280, 260], [200, 340], [130, 420], [80, 500], [50, 545], [22, 500], [10, 400], [-20, 280], [-60, 160], [-70, 80], [-32, 8], [-2, -18], [22, -26], [-6, -48], [-70, -82], [-120, -112], [-170, -160], [-230, -250], [-300, -330], [-380, -420]];
const PANAMA = [40, -36];
const ROUND = [[48, -70], [190, -40], [330, 90], [360, 220], [260, 380], [140, 520], [70, 585], [10, 560], [-30, 420], [-70, 280], [-110, 150], [-90, 40], [-30, -12], [28, -20]];
const CANAL = [[48, -64], [40, -36], [30, -22]];

function MapSet({ t, shot }) {
  const geo = useMemo(() => {
    const pts = new THREE.SplineCurve(AMERICAS.map(([x, z]) => new THREE.Vector2(x, -z))).getPoints(240);
    pts.push(pts[0].clone());
    const sh = new THREE.Shape(pts);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const land = texMat("maplandp", 256, 256, (g, w, h) => {
    g.fillStyle = "#7fbf5a"; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 1500, ["#6fae4c", "#93cc6e", "#5f9e42", "#c7b77a"], 5);
  }, { roughness: 1 }, [0.01, 0.01]);
  const sea = std("#2b7fc9", { roughness: 0.4 });
  const route = shot.route ? ramp(t, K.thirteen - 0.6, K.south + 0.8) : 0;
  const canalK = shot.canal ? ramp(t, shot.canal, shot.canal + 1.2) : 0;
  const dotAlong = (pts, k, n, col, r) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 16, z)));
    return Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1);
      if (u > k) return null;
      const p = curve.getPoint(u);
      return <mesh key={i} position={p} material={col}><sphereGeometry args={[r, 10, 8]} /></mesh>;
    });
  };
  const shipU = shot.route ? clamp01(route) : 0;
  return (
    <group>
      <color attach="background" args={["#1d5f9e"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={sea} receiveShadow><planeGeometry args={[4000, 4000]} /></mesh>
      <Water t={t} y={0.5} size={[4000, 4000]} pos={[0, 0]} tone="#2b7fc9" repeat={30} opacity={0.6} />
      <mesh geometry={geo} material={land} castShadow receiveShadow />
      <group userData={{ noink: true }}>
        {dotAlong(CANAL, canalK, 14, glow(3.5, 2.6, 0.4), 3.2)}
        {dotAlong(ROUND, route, 90, glow(3.2, 0.6, 0.4), 4.2)}
      </group>
      {shot.route && (() => {
        const curve = new THREE.CatmullRomCurve3(ROUND.map(([x, z]) => new THREE.Vector3(x, 18, z)));
        const p = curve.getPoint(Math.min(0.999, shipU));
        return <mesh position={p} material={std("#ffffff")}><boxGeometry args={[16, 6, 8]} /></mesh>;
      })()}
      <pointLight position={[0, 600, 200]} intensity={3} decay={0} />
    </group>
  );
}

// ------------------------------------------------------------------ the dig (1880s-1900s)
function DigSet({ t, shot }) {
  const dirt = texMat("pdirt", 256, 256, (g, w, h) => { g.fillStyle = "#a8743e"; g.fillRect(0, 0, w, h); speckle(g, w, h, 2400, ["#8f5f31", "#bb8650", "#7a4f28"], 3); }, { roughness: 1 }, [6, 6]);
  const grass = grassMat([10, 10]);
  const slide = ramp(t, K.landslides - 0.3, K.landslides + 1.1, easeOut);
  const usa = t >= B.usa.start;
  const flagDown = ramp(t, K.gave - 0.1, B.gaveup.end);
  return (
    <group>
      {bx([40, 2, 300], [0, -1, 0], dirt)}
      {[1, 2, 3, 4, 5].map((i) => [-1, 1].map((s) => bx([10, i * 6, 300], [s * (15 + (i - 0.5) * 10), (i * 6) / 2, 0], dirt, { key: i + "_" + s })))}
      {[-1, 1].map((s) => bx([400, 2, 300], [s * 270, 30, 0], grass, { key: s }))}
      {/* jungle */}
      {Array.from({ length: 70 }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        return <Tree key={i} at={[s * (75 + hash(i) * 120), 31, (hash(i + 4) - 0.5) * 260]} s={2.4 + hash(i + 8) * 1.6} tone={["#2f6b2a", "#3f7d3a", "#2a5e2a"][i % 3]} />;
      })}
      {/* rails + dirt carts */}
      {[-1.2, 1.2].map((x) => bx([0.2, 0.2, 300], [x + 6, 0.1, 0], std("#4b4b4b", { metalness: 0.6 }), { key: x }))}
      {[0, 1, 2].map((i) => {
        const z = -30 + i * 9 + (shot.dig === 1 ? (t % 20) * 1.5 : 0);
        return (
          <group key={i} position={[6, 1, z]}>
            {bx([3.2, 1.4, 7], [0, 0.3, 0], std("#5b3a22"))}
            {bx([2.8, 0.8, 6.4], [0, 1.2, 0], dirt)}
          </group>
        );
      })}
      {/* steam shovel */}
      <group position={[-6, 0, -4]}>
        {bx([6, 4, 9], [0, 2.4, 0], std("#2f3237", { metalness: 0.4 }))}
        {cy(0.6, 0.6, 5, [0, 6.8, 2.5], std("#1f1f22"), 10)}
        <group position={[0, 4, -4]} rotation={[0.6 + 0.25 * Math.sin(t * 1.3), 0, 0]}>
          {bx([1, 1, 10], [0, 0, -5], std("#4a4f57", { metalness: 0.4 }))}
          {bx([2.4, 2, 2.4], [0, -1, -10], std("#3a3d42", { metalness: 0.4 }))}
        </group>
      </group>
      <Puffs t={t} at={[-6, 9.5, -1.5]} n={10} spread={1.5} rise={10} size={1.6} tone="#6e6e6e" opacity={0.55} />
      {/* flag on the terrace */}
      <group position={[-30, 18, 20]}>
        {cy(0.12, 0.12, 12, [0, 6, 0], std("#ddd"), 8)}
        <group position={[0, lerp(11, 1.5, flagDown), 0]}>
          {usa
            ? [0, 1, 2, 3, 4, 5, 6].map((i) => bx([0.06, 0.34, 4.4], [0, -0.17 - i * 0.34, -2.2], std(i % 2 ? "#ffffff" : "#b22234"), { key: i }))
            : ["#0055a4", "#ffffff", "#ef4135"].map((c, i) => bx([0.06, 2.4, 1.4], [0, -1.2, -0.7 - i * 1.4], std(c), { key: c }))}
          {usa && bx([0.08, 1.36, 1.8], [0, -0.68, -0.9], std("#3c3b6e"))}
        </group>
      </group>
      {/* landslide: a chunk of the right-hand terraces slumps into the cut */}
      {slide > 0 && Array.from({ length: 14 }, (_, i) => {
        const a = [26 + hash(i) * 14, 14 + hash(i + 2) * 14, (hash(i + 5) - 0.5) * 40];
        const b = [6 + hash(i + 7) * 8, 1.4 + hash(i + 1) * 2, a[2] * 0.9];
        const u = clamp01(slide * 1.2 - hash(i + 9) * 0.2);
        return <mesh key={i} position={[lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 2, lerp(a[2], b[2], u)]} rotation={[u * 2, u * 1.4, 0]} material={dirt} castShadow><boxGeometry args={[4 + hash(i) * 3, 3, 4 + hash(i + 3) * 3]} /></mesh>;
      })}
      {slide > 0 && slide < 1 && <Puffs t={t} at={[16, 4, 0]} n={18} spread={14} rise={6} size={4} tone="#b98a5a" opacity={0.6} />}
      {shot.mosquito && <Mosquito t={t} start={shot.from} />}
      {shot.swarm && <Swarm t={t} k={1 - ramp(t, K.yellow, B.usa.end)} />}
      {shot.spray && <Puffs t={t} at={[-0.8, 1.8, 6.6]} n={16} spread={2.5} rise={2} size={1.2} tone="#e8e4d8" opacity={0.6} />}
    </group>
  );
}
function Mosquito({ t, start }) {
  const body = std("#3a2f28", { roughness: 0.7 });
  const wing = std("#dfe9f5", { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const f = Math.sin(t * 90) * 0.5;
  const x = lerp(3.5, 0.4, ramp(t, start, start + 1.4, easeOut));
  return (
    <group position={[x, 3.2 + Math.sin(t * 6) * 0.08, 8]} rotation={[0, 0.6, 0]} scale={0.7}>
      <mesh material={body} rotation={[0, 0, Math.PI / 2 - 0.25]} position={[-0.9, -0.1, 0]}><capsuleGeometry args={[0.16, 1.4, 6, 10]} /></mesh>
      <mesh material={body} position={[0.2, 0.1, 0]}><sphereGeometry args={[0.26, 14, 10]} /></mesh>
      <mesh material={body} position={[0.58, 0.12, 0]}><sphereGeometry args={[0.18, 12, 10]} /></mesh>
      <mesh material={glow(3, 0.4, 0.3)} position={[0.7, 0.22, 0.1]}><sphereGeometry args={[0.06, 8, 6]} /></mesh>
      <Beam a={[0.7, 0.08, 0]} b={[1.5, -0.25, 0]} r={0.025} m={body} />
      {[-1, 1].map((s) => [-0.15, 0.15, 0.4].map((dx, i) => <Beam key={s + "_" + i} a={[0.15 + dx, 0, s * 0.1]} b={[0.15 + dx * 3 + (i - 1) * 0.5, -1.1, s * 0.9]} r={0.02} m={body} />))}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.1, 0.3, s * 0.15]} rotation={[s * (0.4 + f), 0, 0]}>
          <mesh material={wing} position={[-0.3, 0, s * 0.6]} rotation={[Math.PI / 2, 0, 0.3]}><circleGeometry args={[0.55, 16]} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Swarm({ t, k }) {
  if (k <= 0.02) return null;
  const m = std("#1d1a17");
  return (
    <group userData={{ noink: true }}>
      {Array.from({ length: Math.round(60 * k) }, (_, i) => (
        <mesh key={i} material={m} position={[Math.sin(t * 3 + i) * 3 + (hash(i) - 0.5) * 10, 2.5 + hash(i + 3) * 3 + Math.sin(t * 5 + i * 1.3) * 0.4, 4 + (hash(i + 7) - 0.5) * 8]}><sphereGeometry args={[0.06, 6, 4]} /></mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ locks set pieces
function Steamship({ x, y, z }) {
  const hull = std("#1e2026"), red = std("#9c2a22"), white = std("#f1ede2"), buff = std("#d9a441");
  return (
    <group position={[x, y, z]}>
      {bx([70, 6, 16], [0, -2, 0], hull)}
      <mesh position={[37.5, -2, 0]} rotation={[0, Math.PI / 4, 0]} material={hull} castShadow><boxGeometry args={[11.3, 6, 11.3]} /></mesh>
      {bx([70, 3, 15.6], [0, -6, 0], red)}
      {bx([34, 4, 11], [-6, 3, 0], white)}
      {bx([18, 3, 9], [-4, 6.5, 0], white)}
      {cy(1.6, 1.8, 9, [-4, 12, 0], buff, 16)}
      {bx([0.6, 1.6, 0.6], [-4, 17, 0], std("#1a1a1a"))}
      {cy(0.25, 0.3, 18, [20, 9, 0], std("#6b4a2f"), 8)}
      {cy(0.25, 0.3, 16, [-28, 8, 0], std("#6b4a2f"), 8)}
      {/* bunting for the opening */}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[lerp(20, -4, i / 9), 17 - Math.sin((i / 9) * Math.PI) * 4, 0]} material={std(["#d62f3a", "#ffd23f", "#2b82e4"][i % 3])}><coneGeometry args={[0.5, 1, 3]} /></mesh>)}
    </group>
  );
}
const CONT = ["#d6452f", "#2b6cb0", "#e0a02a", "#3a8f4a", "#7a4fb0", "#e46a2c", "#2a9d9d", "#c0392b"];
function ContainerShip({ x, y, z }) {
  const hull = std("#2a3b55"), red = std("#9c2a22"), white = std("#f1ede2");
  return (
    <group position={[x, y, z]} rotation={[0, Math.PI, 0]}>
      {bx([84, 7, 22], [0, -1.5, 0], hull)}
      <mesh position={[44, -1.5, 0]} rotation={[0, Math.PI / 4, 0]} material={hull} castShadow><boxGeometry args={[15.5, 7, 15.5]} /></mesh>
      {bx([84, 3, 21.6], [0, -6, 0], red)}
      {Array.from({ length: 9 }, (_, i) => Array.from({ length: 3 }, (_, h) => Array.from({ length: 3 }, (_, j) => bx([6.4, 2.5, 6.4], [36 - i * 7, 3.3 + h * 2.6, (j - 1) * 6.8], std(CONT[Math.floor(hash(i * 9 + h * 3 + j) * CONT.length)]), { key: `${i}${h}${j}` }))))}
      {bx([8, 12, 18], [-37, 8, 0], white)}
      {bx([9, 1.6, 22], [-36, 14.6, 0], white)}
      {cy(1.2, 1.4, 5, [-40, 16, 0], std("#d6452f"), 12)}
    </group>
  );
}

function Gate({ x, z, open, hTop, hBot }) {
  const steel = std("#55606b", { metalness: 0.4, roughness: 0.6 });
  const leafLen = HALF / Math.cos(0.33) + 0.4;
  return [-1, 1].map((s) => {
    const ang = lerp(Math.PI / 2 - 0.33, 0.02, open); // from wall line toward centre
    return (
      <group key={s} position={[x, 0, z + s * HALF]} rotation={[0, s * ang, 0]}>
        {bx([leafLen, hTop - hBot, 1.6], [leafLen / 2, (hTop + hBot) / 2, 0], steel)}
        {bx([leafLen, 0.5, 1.8], [leafLen / 2, hTop + 0.25, 0], std("#d9c27a"))}
      </group>
    );
  });
}

function Locks({ t, shot }) {
  const conc = concreteMat([8, 2], "#c9c2b4");
  const grass = grassMat([30, 30]);
  const water = std("#2f86a8", { roughness: 0.15, transparent: true, opacity: 0.9 });
  const zone = (i) => {
    const top = L[i + 1] + 2.5;
    return (
      <group key={i}>
        {/* outer walls + centre wall */}
        {[ZA - HALF - 7, 0, ZBl + HALF + 7].map((z) => bx([CL, top - FLOOR, z === 0 ? 16 : 14], [xc(i), (top + FLOOR) / 2, z], conc, { key: z }))}
        {/* land on both sides */}
        {[-1, 1].map((s) => bx([CL, top - FLOOR, 600], [xc(i), (top + FLOOR) / 2, s * (56 + 300)], grass, { key: s }))}
        {bx([CL, 1, 2 * HALF], [xc(i), FLOOR - 0.5, ZA], conc)}
        {bx([CL, 1, 2 * HALF], [xc(i), FLOOR - 0.5, ZBl], conc)}
        {bx([CL - 1, levelA(t, i) - FLOOR, 2 * HALF - 0.2], [xc(i), (levelA(t, i) + FLOOR) / 2, ZA], water, { castShadow: false })}
        {bx([CL - 1, levelB(t, i) - FLOOR, 2 * HALF - 0.2], [xc(i), (levelB(t, i) + FLOOR) / 2, ZBl], water, { castShadow: false })}
        {/* the step-height mark on the wall */}
        {bx([CL, 0.6, 0.3], [xc(i), L[i + 1], ZA + HALF - 0.1], std("#ffd23f", { emissive: "#c08a00", emissiveIntensity: 0.4 }))}
      </group>
    );
  };
  const sA = shipA(t), sB = shipB(t);
  const rising = (lv) => Array.from({ length: 3 }, (_, i) => i).filter((i) => Math.abs(levelA(t, i) - levelA(t + 0.05, i)) > 0.005);
  const turb = rising();
  return (
    <group>
      {[0, 1, 2].map(zone)}
      {[0, 1, 2, 3].map((g) => (
        <group key={g}>
          <Gate x={xg(g)} z={ZA} open={gateA(t, g)} hTop={L[Math.min(3, g)] + 2.5} hBot={FLOOR} />
          <Gate x={xg(g)} z={ZBl} open={gateB(t, g)} hTop={L[Math.min(3, g)] + 2.5} hBot={FLOOR} />
        </group>
      ))}
      {turb.map((i) => <Puffs key={i} t={t} at={[xc(i), levelA(t, i) + 0.3, ZA]} n={20} spread={14} rise={1.2} size={2.4} tone="#ffffff" opacity={0.7} />)}
      {/* approach channel (sea side) and lake */}
      {[-1, 1].map((s) => bx([600, 2.5 - FLOOR, 520], [X0 - 300, (2.5 + FLOOR) / 2, s * (60 + 260)], grass, { key: s }))}
      <Water t={t} y={0} size={[2400, 120]} pos={[X0 - 1200, 0]} tone="#2f7fb8" repeat={30} />
      <Water t={t} y={0} size={[3000, 3000]} pos={[X0 - 2200, 0]} tone="#2f7fb8" repeat={40} />
      <Water t={t} y={L[3]} size={[3000, 3000]} pos={[-X0 + 1500, 0]} tone="#3b7f96" repeat={40} />
      {bx([3000, L[3] - FLOOR - 1, 3000], [-X0 + 1500, (L[3] - 1 + FLOOR) / 2 - 0.5, 0], std("#3b6f86"), { castShadow: false })}
      <group position={[0, L[3], 0]}><Hills tone="#4f8f3e" list={[[420, -260, 70, 40, 1.2], [560, 220, 110, 50], [800, -60, 70, 34], [1100, 300, 260, 120], [1000, -600, 300, 130]]} /></group>
      <Hills tone="#4f8f3e" list={[[-500, -420, 200, 90], [-420, 460, 220, 100], [-900, -300, 260, 140]]} />
      {Array.from({ length: 50 }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        const x = -380 + hash(i) * 520;
        const top = x > xg(3) ? L[3] + 2.5 : x > xg(2) ? L[3] + 2.5 : x > xg(1) ? L[2] + 2.5 : x > xg(0) ? L[1] + 2.5 : 2.5;
        return <Tree key={i} at={[x, top, s * (HALF + 70 + hash(i + 3) * 120)]} s={3 + hash(i + 5) * 2} tone={["#2f6b2a", "#3f7d3a"][i % 2]} />;
      })}
      {/* control house on the centre wall */}
      <group position={[xg(1) + 8, L[2] + 2.5, 0]}>
        {bx([14, 6, 10], [0, 3, 0], std("#efe6d2"))}
        {bx([15, 1.6, 11], [0, 6.8, 0], std("#a8553a"))}
      </group>
      <Steamship x={sA.x} y={sA.y} z={ZA} />
      <ContainerShip x={sB.x} y={sB.y} z={ZBl} />
      <Mules t={t} ship={sA} z={ZA} />
    </group>
  );
}
/** the electric "mules" that tow ships through the locks */
function Mules({ t, ship, z }) {
  const body = std("#c9ced6", { metalness: 0.4 });
  const at = (x) => (x > xg(3) ? L[3] : x > xg(2) ? L[3] : x > xg(1) ? L[2] : x > xg(0) ? L[1] : 0) + 2.5;
  return [-1, 1].flatMap((s) => [-22, 22].map((dx) => {
    const x = ship.x + dx;
    if (x < X0 - 5 || x > xg(3) + 5) return null;
    const mz = z + s * (HALF + 4);
    const y = at(x);
    return (
      <group key={s + "_" + dx}>
        {bx([7, 3.2, 4], [x, y + 1.6, mz], body)}
        {bx([3, 1.6, 4.2], [x, y + 3.8, mz], std("#2b4a6b"))}
        <Beam a={[x, y + 1.6, mz - s * 2]} b={[ship.x + dx * 0.9, ship.y + 2, z + s * 7]} r={0.08} m={std("#222")} />
      </group>
    );
  }));
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
shot(0, { fov: 50, a: { pos: [-330, 95, -170], look: [-40, 6, 0] }, b: { pos: [-300, 80, -150], look: [-40, 8, 0] } });
shot(B.cross.start, { set: "map", fov: 50, a: { pos: [0, 1350, 470], look: [-10, 0, 30] }, b: { pos: [20, 1000, 300], look: [10, 0, 0] } });
shot(B.oceans.start, { set: "map", fov: 50, a: { pos: [42, 330, 110], look: [40, 0, -30] }, b: { pos: [42, 250, 80], look: [40, 0, -32] }, canal: B.oceans.start + 0.3, labels: [{ key: "atl", from: K.atlantic - 0.2 }, { key: "pac", from: K.pacific - 0.2 }] });
shot(B.french.start, { set: "dig", dig: 1, fov: 46, a: { pos: [16, 11, 40], look: [0, 4, 0] }, b: { pos: [13, 9, 33], look: [0, 3.5, 0] },
  cast: [{ who: "worker", at: [3, 0, 14], emotion: "neutral" }, { who: "worker2", at: [-2.5, 0, 12], emotion: "neutral" }, { who: "builder", at: [0.4, 0, 9], emotion: "neutral" }] });
shot(B.gaveup.start, { set: "dig", fov: 48, a: { pos: [-26, 16, 46], look: [12, 6, 0] }, b: { pos: [-22, 14, 40], look: [12, 6, 0] }, shake: [K.landslides, K.landslides + 1.4], shakeAmp: 0.4,
  cast: [{ who: "worker2", at: [-4, 0, 18], emotion: "scared" }, { who: "worker", at: [-7, 0, 15], emotion: "worried" }] });
shot(B.usa.start, { set: "dig", fov: 40, a: { pos: [3.0, 2.3, 13], look: [0.5, 3.6, 8] }, b: { pos: [2.8, 2.3, 12.2], look: [0.5, 3.6, 8] }, mosquito: true, swarm: true });
shot(K.yellow - 0.2, { set: "dig", fov: 46, a: { pos: [-10, 3.6, 16], look: [-3, 2.2, 6] }, b: { pos: [-9.2, 3.5, 14.8], look: [-3, 2.2, 6] }, swarm: true, spray: true,
  cast: [{ who: "suit", at: [-2.2, 0, 6.6], emotion: "angry" }, { who: "worker", at: [-5.2, 0, 4.6], emotion: "happy" }] });
shot(B.opened.start, { fov: 46, a: { pos: [-205, 12, -78], look: [-280, 7, -25] }, b: { pos: [-200, 11, -74], look: [-262, 7, -25] } });
shot(B.locks.start, { fov: 50, a: { pos: [-240, 40, -110], look: [-130, 0, -25] }, b: { pos: [-205, 30, -100], look: [-115, 2, -25] } });
shot(K.flows - 0.4, { fov: 48, a: { pos: [-62, 34, -96], look: [-110, 4, -25] }, b: { pos: [-60, 36, -94], look: [-110, 8, -25] } });
shot(B.lake.start, { fov: 50, a: { pos: [-260, 170, -230], look: [10, 10, -10] }, b: { pos: [-160, 160, -250], look: [60, 14, -10] }, labels: [{ key: "lake", from: K.lake - 0.1 }] });
shot(B.down.start, { fov: 48, a: { pos: [150, 62, 76], look: [60, 12, 25] }, b: { pos: [135, 56, 72], look: [45, 10, 25] } });
shot(B.saves.start, { set: "map", fov: 50, a: { pos: [60, 1400, 520], look: [60, 0, 40] }, b: { pos: [60, 1380, 500], look: [60, 0, 40] }, route: true, canal: B.saves.start });
shot(B.cta.start, { fov: 50, orbit: { center: [-20, 0, 0], r: 330, h: 140, a0: -2.2, a1: -1.85 }, look: [-20, 10, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  atl: { text: "ATLANTIC", at: [64, 40, -74], to: [52, 10, -62], accent: "#2b82e4" },
  pac: { text: "PACIFIC", at: [28, 40, 30], to: [20, 10, 0], accent: "#16a34a" },
  lake: { text: "GATUN LAKE  +26 m", at: [240, 60, -40], to: [240, 28, -25], accent: "#2b82e4" },
};

function skyAt(t) {
  if (t >= B.cta.start) return { sunAngle: 0.25, golden: 0.9 };
  return { sunAngle: 0.8, golden: 0.1 };
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  if (shot.set === "map") {
    return (
      <>
        <CameraRig cam={cam} far={5000} near={1} />
        <Post bloom={0.5} />
        <Lit sky={sky} size={800} center={[0, 0, 0]} far={2400} />
        <MapSet t={t} shot={shot} />
        <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      </>
    );
  }
  if (shot.set === "dig") {
    return (
      <>
        <CameraRig cam={cam} far={3000} near={0.05} />
        <Post bloom={0.5} />
        <fog attach="fog" args={[sky.horizon.clone(), 140, 700]} />
        <Sky sky={sky} />
        <Lit sky={sky} size={80} center={[0, 0, 10]} far={400} />
        <Clouds t={t} sky={sky} />
        <DigSet t={t} shot={shot} />
        <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
      </>
    );
  }
  return (
    <>
      <CameraRig cam={cam} far={5000} near={0.5} />
      <Post bloom={0.6} />
      <fog attach="fog" args={[sky.horizon.clone(), 500, 2600]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={320} center={[-40, 10, 0]} far={1200} />
      <Locks t={t} shot={shot} />
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["climb", "staircase", "water", "continent", "panama", "canal", "atlantic", "pacific", "france", "disease", "landslides", "thousands", "gave", "mosquitoes", "yellow", "fever", "malaria",
    "1914", "locks", "gates", "close", "flows", "rises", "step", "lake", "lowered", "other", "side", "saves", "thirteen", "south", "america"],
  hook: { lines: [["SHIPS", "CLIMB", "A"], ["WATER", "STAIRCASE"]], hot: ["CLIMB", "STAIRCASE"], to: B.cross.start - 0.08, size: 96 },
  cards: [
    { kind: "stat", from: K.continent - 0.3, to: B.oceans.start - 0.05, top: "ACROSS A WHOLE", big: "CONTINENT", color: "#16a34a" },
    { kind: "stat", from: K.atlantic - 0.2, to: B.french.start - 0.05, top: "THE PANAMA CANAL", big: "2 OCEANS LINKED", color: "#2b82e4" },
    { kind: "year", from: K.y1881 - 0.1, to: B.gaveup.start - 0.05, tag: "FRANCE", tagColor: "#2b82e4", year: "1881", sub: "THE DIGGING BEGINS" },
    { kind: "stat", from: K.landslides - 0.2, to: B.usa.start - 0.05, top: "DISEASE + LANDSLIDES", big: "THOUSANDS DIED", color: "#e0461b", icon: <Icon.warn /> },
    { kind: "stat", from: K.gave - 0.1, to: B.usa.start - 0.05, y: 430, top: "FRANCE", big: "GAVE UP", tilt: -2, icon: <Icon.cross /> },
    { kind: "stat", from: K.mosquitoes - 0.3, to: B.opened.start - 0.05, top: "THE USA FOUGHT", big: "MOSQUITOES", color: "#c08a00" },
    { kind: "stat", from: K.yellow - 0.1, to: B.opened.start - 0.05, y: 430, top: "THEY SPREAD", big: "YELLOW FEVER + MALARIA", color: "#e0461b", tilt: -2 },
    { kind: "year", from: K.y1914 - 0.1, to: B.locks.start - 0.05, tag: "OPENED", tagColor: "#16a34a", year: "1914", sub: "THE PANAMA CANAL" },
    { kind: "stat", from: K.close - 0.2, to: K.flows - 0.3, top: "STEP 1", big: "GATES CLOSE", color: "#55606b" },
    { kind: "stat", from: K.flows - 0.2, to: B.lake.start - 0.05, top: "WATER FLOWS IN", big: "SHIP RISES", color: "#2b82e4", icon: <Icon.drop /> },
    { kind: "stat", from: K.metres - 0.6, to: B.down.start - 0.05, top: "THE LAKE SITS", big: "26 m ABOVE THE SEA", color: "#2b82e4" },
    { kind: "stat", from: K.lowered - 0.2, to: B.saves.start - 0.05, top: "THEN DOWN", big: "THE OTHER SIDE", color: "#16a34a" },
    { kind: "stat", from: K.thirteen - 0.2, to: B.cta.start - 0.05, top: "SAVES A TRIP OF", big: "13,000 KM", color: "#e0461b" },
  ],
  cta: { from: B.cta.start, q: ["Would you ride a ship", "up the steps?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.05, "wave", 0.35);
  add(K.staircase - 0.2, "riser", 0.35);
  add(K.continent - 0.3, "pop", 0.4);
  add(K.atlantic - 0.2, "ding", 0.35);
  add(K.pacific - 0.2, "ding", 0.35);
  add(K.y1881 - 0.1, "pop", 0.4);
  add(B.french.start + 0.2, "drill", 0.25);
  add(K.landslides - 0.2, "rumble", 0.6);
  add(K.thousands, "thud", 0.4);
  add(K.gave - 0.1, "pop", 0.4);
  add(K.mosquitoes - 0.3, "hiss", 0.35);
  add(K.yellow - 0.1, "pop", 0.4);
  add(K.y1914 - 0.1, "ding", 0.45);
  add(K.close - 0.3, "clank", 0.55);
  add(K.flows - 0.1, "wave", 0.55);
  add(K.rises - 0.1, "riser", 0.4);
  add(B.lake.start + 0.3, "clank", 0.35);
  add(B.lake.start + 2.1, "clank", 0.35);
  add(K.metres - 0.6, "pop", 0.4);
  add(K.lowered - 0.2, "wave", 0.4);
  add(K.thirteen - 0.2, "pop", 0.4);
  add(K.south, "whoosh", 0.35);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const PANAMA_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Panama = makeShow({ id: "panama", World, Overlay, shots: SHOTS, sfx: SFX });
