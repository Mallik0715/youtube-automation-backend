// Showcase short: "A City on Wooden Poles" (Venice foundations + the MOSE barriers).
// Narration: python scripts/showcase/tts.py remotion/showcase/venice/script.json assets/showcase/venice remotion/showcase/venice/timing.json
// Two sets: SECTION (a cut-away under a row of palazzi: canal, mud, pole forests, larch planks, stone, brick),
// CITY (the lagoon island, the Grand Canal at x = 0, St Mark's Square at x 110..240, the Lido inlet + MOSE at z = 700).
import React, { useMemo } from "react";
import * as THREE from "three";
import TIMING from "./timing.json";
import { makeTiming, makeCamera, ramp, lerp, clamp01, easeInOut, easeOut, hash } from "../common/kit";
import { Post } from "../common/post";
import { makeShow, CameraRig, sfxList, SHOW_FPS } from "../common/show";
import { makeOverlay, Icon } from "../common/cards";
import { Sky, Clouds, Lit, Water, std, glow, texMat, speckle, bx, cy, sp, Beam, Arrow, Labels, Cast, skyOf, Puffs, Tree, Skyline, Walker, woodMat, brickMat, pavingMat } from "../common/props";

const { DURATION, BEAT: B, WORDS, W } = makeTiming(TIMING, 0.8);
const K = {
  poles: W("hook", "poles"),
  millions: W("millions", "millions"),
  islands: W("lagoon", "islands"),
  lagoon: W("lagoon", "lagoon"),
  hammered: W("poles", "hammered"),
  mud: W("poles", "mud"),
  stone: W("stone", "stone"),
  palaces: W("stone", "palaces"),
  oxygen: W("rot", "oxygen"),
  rot: W("rot", "rot"),
  hardened: W("hard", "hardened"),
  stone2: W("hard", "stone"),
  sinks: W("sinks", "sinks"),
  rises: W("sinks", "rises"),
  flood: W("flood", "flood"),
  square: W("flood", "square"),
  y2020: W("mose", "2020"),
  mose: W("mose", "mose"),
  seabed: W("mose", "seabed"),
  gates78: W("gates", "seventy-eight"),
  air: W("gates", "air"),
  swing: W("gates", "swing"),
  hold: W("gates", "hold"),
  still: W("still", "poles"),
  yes: W("cta", "yes"),
  no: W("cta", "no"),
};

// ------------------------------------------------------------------ section set
const MUD = -3, PT = -12; // mud top, pole tips
const PAL = [
  { x0: -16, x1: 8, h: 18, tone: "#d9a07a" },
  { x0: 10, x1: 38, h: 22, tone: "#c9655a" },
  { x0: 62, x1: 90, h: 17, tone: "#e3c48a" },
];
const SITE = 1; // the palazzo we watch being built
const POLE_ROWS = [-0.5, -1.5, -2.5];
const facadeMat = (tone) => texMat(`facade${tone}`, 128, 128, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 300, ["#00000014", "#ffffff18"], 2);
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 40;
    g.fillStyle = "#f4efe4"; g.beginPath(); g.moveTo(x - 4, 110); g.lineTo(x - 4, 50); g.arc(x + 10, 50, 14, Math.PI, 0); g.lineTo(x + 24, 110); g.closePath(); g.fill();
    g.fillStyle = "#2f3b4a"; g.beginPath(); g.moveTo(x, 106); g.lineTo(x, 52); g.arc(x + 10, 52, 10, Math.PI, 0); g.lineTo(x + 20, 106); g.closePath(); g.fill();
  }
  g.fillStyle = "#f4efe4"; g.fillRect(0, 112, w, 6);
}, { roughness: 0.85 }, [3, 4]);

/** construction progress of the site palazzo */
function siteAt(t, shot) {
  if (!shot.build) return { poles: 1, planks: 1, stone: 1, walls: 1 };
  if (t < B.stone.start) return { poles: ramp(t, B.poles.start + 0.3, B.poles.end), planks: 0, stone: 0, walls: 0, driving: true };
  return { poles: 1, planks: ramp(t, B.stone.start + 0.2, B.stone.start + 1.0), stone: ramp(t, K.stone - 0.3, K.stone + 0.6), walls: ramp(t, K.palaces - 0.5, B.stone.end, easeOut) };
}
function Poles({ t, site }) {
  const mesh = useMemo(() => {
    const list = [];
    PAL.forEach((p, pi) => POLE_ROWS.forEach((z) => { for (let x = p.x0 + 0.5; x < p.x1; x += 0.8) list.push({ x, z, pi }); }));
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.12, MUD - PT, 8), new THREE.MeshStandardMaterial({ color: "#8a5f36", roughness: 0.9 }), list.length);
    const o = new THREE.Object3D();
    // the site's poles come last so the count can reveal them
    list.sort((a, b) => (a.pi === SITE) - (b.pi === SITE) || a.x - b.x);
    list.forEach((p, i) => { o.position.set(p.x, (MUD + PT) / 2, p.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = true;
    return { m, nOther: list.filter((p) => p.pi !== SITE).length, n: list.length };
  }, []);
  const harden = ramp(t, K.hardened - 0.3, K.stone2 + 0.4);
  mesh.m.material.color.set(new THREE.Color("#8a5f36").lerp(new THREE.Color("#8d8a84"), t >= B.hard.start && t < B.sinks.start ? harden : 0));
  mesh.m.count = mesh.nOther + Math.round((mesh.n - mesh.nOther) * site.poles);
  return <primitive object={mesh.m} />;
}
function SectionSet({ t, shot }) {
  const site = siteAt(t, shot);
  const mudTex = texMat("vmud", 256, 256, (g, w, h) => {
    const bands = ["#6b5a45", "#5d4d3a", "#75644c", "#4f4232"];
    for (let i = 0; i < 8; i++) { g.fillStyle = bands[i % 4]; g.fillRect(0, (i * h) / 8, w, h / 8 + 1); }
    speckle(g, w, h, 1800, ["#3d3226", "#8a7a5e"], 3);
  }, { roughness: 1 }, [8, 2]);
  const fog = std("#6b5a45", { transparent: true, opacity: 0.38, depthWrite: false });
  const water = std("#2a7fa8", { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.1 });
  const larch = woodMat([6, 1], "#b07a45");
  const stoneM = texMat("istrian", 128, 128, (g, w, h) => { g.fillStyle = "#ebe6da"; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ["#d6d0c2", "#ffffff"], 2); g.strokeStyle = "#b9b2a2"; g.lineWidth = 2; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, {}, [6, 1]);
  return (
    <group>
      {/* mud: solid behind the open strip, smoky in it, solid below the pole tips */}
      {bx([260, 40, 60], [20, MUD - 20, -33.4], mudTex)}
      {bx([260, 30, 3.4], [20, PT - 1 - 15, -1.7], mudTex)}
      <group userData={{ noink: true }}>
        {bx([260, MUD - PT + 1, 3.4], [20, (MUD + PT - 1) / 2, -1.7], fog, { castShadow: false, receiveShadow: false })}
        {bx([260, -MUD, 63.4], [20, MUD / 2, -31.7], water, { castShadow: false, receiveShadow: false })}
      </group>
      <Poles t={t} site={site} />
      {PAL.map((p, i) => {
        const s = i === SITE ? site : { planks: 1, stone: 1, walls: 1 };
        const w = p.x1 - p.x0, xc = (p.x0 + p.x1) / 2;
        const top = 1.2;
        return (
          <group key={i}>
            {s.planks > 0 && bx([w * s.planks, 0.6, 24], [p.x0 + (w * s.planks) / 2, MUD + 0.3, -12], larch)}
            {s.stone > 0 && bx([w, (top - MUD - 0.6) * s.stone, 24], [xc, MUD + 0.6 + ((top - MUD - 0.6) * s.stone) / 2, -12], stoneM)}
            {s.walls > 0 && bx([w, p.h * s.walls, 24], [xc, top + (p.h * s.walls) / 2, -12], facadeMat(p.tone))}
            {s.walls >= 1 && bx([w + 1, 0.8, 25], [xc, top + p.h + 0.4, -12], std("#a8553a"))}
          </group>
        );
      })}
      {/* the site raft + pile driver */}
      {site.driving && <PileDriver t={t} />}
      {shot.o2 && <Oxygen t={t} />}
      {/* the canal fronts: mooring poles */}
      {[-30, -24, 46, 54].map((x, i) => cy(0.2, 0.2, 7, [x, 0.5, -3], std(i % 2 ? "#2b82e4" : "#ffffff"), 8, { key: x }))}
      <Gondola t={t} x0={-29} z={-8} along="x" />
    </group>
  );
}
function PileDriver({ t }) {
  const x = 24, z = -1.5;
  const done = ramp(t, B.poles.start + 0.2, B.poles.end);
  const hitPhase = (t * 1.6) % 1;
  const ram = hitPhase < 0.7 ? lerp(0, 3, easeOut(hitPhase / 0.7)) : lerp(3, 0, (hitPhase - 0.7) / 0.3);
  const poleTop = lerp(5, MUD + 0.2, done);
  const wood = std("#7a5532");
  return (
    <group>
      {bx([10, 0.6, 6], [x, 0.3, z - 1], woodMat([2, 1], "#6e4d2e"))}
      {[[-2, -2], [2, -2], [0, 1.6]].map(([dx, dz], i) => <Beam key={i} a={[x + dx, 0.6, z + dz]} b={[x, 9, z]} r={0.12} m={wood} />)}
      {/* the pole being driven + the ram */}
      {cy(0.16, 0.12, poleTop - PT, [x, (poleTop + PT) / 2, z], std("#8a5f36"), 8)}
      {bx([0.9, 1.0, 0.9], [x, poleTop + 0.5 + ram, z], std("#4a4038"))}
      <Beam a={[x, poleTop + 1 + ram, z]} b={[x, 9, z]} r={0.03} m={std("#ccc")} />
      <Beam a={[x, 9, z]} b={[x - 2.6, 1.6, z + 1.0]} r={0.03} m={std("#ccc")} />
      {hitPhase < 0.1 && <Puffs t={t} at={[x, Math.max(MUD, poleTop), z]} n={6} spread={0.8} rise={0.8} size={0.4} tone="#b9a27a" opacity={0.6} />}
    </group>
  );
}
function Oxygen({ t }) {
  const red = glow(3, 0.6, 0.5);
  return (
    <group userData={{ noink: true }}>
      {Array.from({ length: 14 }, (_, i) => {
        const ph = (t * 0.5 + hash(i)) % 1;
        const y = ph < 0.6 ? lerp(-0.4, MUD + 0.3, ph / 0.6) : lerp(MUD + 0.3, MUD + 1.4, (ph - 0.6) / 0.4);
        const x = -21 + hash(i + 3) * 4.6;
        return (
          <group key={i} position={[x, y, -0.3]}>
            <mesh material={red} position={[-0.12, 0, 0]}><sphereGeometry args={[0.14, 10, 8]} /></mesh>
            <mesh material={red} position={[0.12, 0, 0]}><sphereGeometry args={[0.14, 10, 8]} /></mesh>
          </group>
        );
      })}
      {/* the "no entry" line on the mud */}
      {bx([6, 0.08, 0.1], [-19, MUD + 0.15, 0], glow(3, 0.4, 0.3))}
    </group>
  );
}
function Gondola({ t, x0, z, along = "z", speed = 1.6, who = "sailor", camPos }) {
  const black = std("#141414", { roughness: 0.4 });
  const d = ((t * speed) % 80) - 40;
  const pos = along === "z" ? [x0, 0.25, z + d] : [x0 + d * 0.2, 0.25, z];
  return (
    <group position={pos} rotation={[0, along === "z" ? 0 : Math.PI / 2, 0]}>
      {bx([1.4, 0.6, 10], [0, 0, 0], black)}
      <mesh position={[0, 0.7, 5.6]} rotation={[0.5, 0, 0]} material={black}><boxGeometry args={[0.4, 0.4, 2.2]} /></mesh>
      <mesh position={[0, 0.6, -5.4]} rotation={[-0.4, 0, 0]} material={black}><boxGeometry args={[0.4, 0.4, 1.8]} /></mesh>
      {bx([0.1, 0.9, 0.6], [0, 1.4, 6.3], std("#e8e4d8", { metalness: 0.7 }))}
      {bx([1.2, 0.5, 2], [0, 0.5, 0], std("#7a1f2b"))}
    </group>
  );
}

// ------------------------------------------------------------------ city set
const ISLAND_C = [60, 0];
const islandR = (a) => 430 + 60 * Math.sin(3 * a) + 40 * Math.cos(5 * a + 1);
const inIsland = (x, z) => Math.hypot(x - ISLAND_C[0], z - ISLAND_C[1]) < islandR(Math.atan2(z - ISLAND_C[1], x - ISLAND_C[0])) - 12;
const SQ = { x0: 110, x1: 240, z0: -45, z1: 45, y: 0.9 };
const ROWS = (() => {
  const out = [];
  for (const s of [-1, 1]) {
    let z = -150;
    let i = 0;
    while (z < 150) {
      const w = 9 + hash(i * 3 + (s > 0 ? 7 : 1)) * 8;
      out.push({ x: s * (12 + 9), z: z + w / 2, w, h: 13 + hash(i * 5 + s) * 9, tone: ["#d9a07a", "#c9655a", "#e3c48a", "#d98c6a", "#efe0c0", "#b85c4a"][Math.floor(hash(i * 7 + s * 3) * 6)] });
      z += w + 0.4;
      i++;
    }
  }
  return out;
})();
const keepCity = (x, z) => inIsland(x, z) && !(Math.abs(x) < 34 && Math.abs(z) < 170) && !(x > SQ.x0 - 14 && x < SQ.x1 + 20 && z > SQ.z0 - 22 && z < SQ.z1 + 22) && !(Math.abs(x) < 18);
function floodAt(t) { return t >= B.flood.start && t < B.mose.start ? lerp(0.5, 1.75, ramp(t, B.flood.start, K.square + 0.8, easeInOut)) : 0.5; }
function sinkAt(t) { return t >= B.sinks.start && t < B.flood.start ? ramp(t, K.sinks - 0.3, B.sinks.end) : 0; }
const GATES_N = 20;
function gateAng(t, i) {
  if (t < B.mose.start) return 0;
  const s = lerp(K.mose - 0.2, K.swing, (i % 10) / 10);
  return lerp(0, 0.72, ramp(t, s - (t < B.gates.start ? 0 : 0), s + 2.2, easeInOut));
}
const seaUp = (t) => (t >= B.gates.start && t < B.still.start ? ramp(t, K.swing, K.hold + 0.5) * 1.4 : 0);

function CitySet({ t, shot, camPos }) {
  const geo = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2; pts.push(new THREE.Vector2(ISLAND_C[0] + Math.cos(a) * islandR(a), -(ISLAND_C[1] + Math.sin(a) * islandR(a)))); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 6, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -5.2, 0);
    return g;
  }, []);
  const pave = pavingMat([30, 30], "#cfc6b4");
  const sink = sinkAt(t) * 0.9;
  const fl = floodAt(t);
  const clear = shot.clearWater ? 0.5 : 0.94;
  const brick = brickMat([4, 12], "#a8553a");
  const cream = std("#efe6d2");
  return (
    <group>
      <Water t={t} y={0 + sink * 0.6} size={[6000, 6000]} pos={[0, 700 - 3000]} tone="#2f8a8f" repeat={60} opacity={clear} />
      <Water t={t} y={seaUp(t) + Math.sin(t * 2.2) * 0.2 * (seaUp(t) > 0 ? 1 : 0)} size={[6000, 6000]} pos={[0, 700 + 3000]} tone="#2a6f9e" repeat={60} opacity={clear} />
      <mesh geometry={geo} material={pave} receiveShadow />
      {/* hand-built palazzi along the Grand Canal (x = 0) */}
      <group position={[0, -sink, 0]}>
        {ROWS.map((r, i) => (
          <group key={i}>
            {bx([18, r.h, r.w], [r.x, 0.8 + r.h / 2, r.z], facadeMat(r.tone))}
            {bx([18.6, 0.7, r.w + 0.4], [r.x, 0.8 + r.h + 0.35, r.z], std("#a8553a"))}
          </group>
        ))}
        {Array.from({ length: 16 }, (_, i) => cy(0.18, 0.18, 6, [(i % 2 ? 1 : -1) * 10.5, 1, -140 + i * 18], std(i % 4 < 2 ? "#2b82e4" : "#d62f3a"), 8, { key: i }))}
      </group>
      {sink > 0.01 && [-1, 1].map((s) => (
        <group key={s} userData={{ noink: true }}>
          <Arrow a={[s * 11.5, 10, 46]} b={[s * 11.5, 6, 46]} k={ramp(t, K.sinks - 0.2, K.sinks + 0.3)} color={[3, 0.6, 0.2]} r={0.45} />
          <Arrow a={[s * 5, 0.3, 46]} b={[s * 5, 3.5, 46]} k={ramp(t, K.rises - 0.3, K.rises + 0.2)} color={[0.4, 1.5, 3.2]} r={0.45} />
        </group>
      ))}
      <Gondola t={t} x0={-4} z={20} speed={2.2} />
      <Gondola t={t + 17} x0={4.5} z={-10} speed={-1.8} />
      <Skyline seed={31} center={ISLAND_C} rMin={20} rMax={470} n={260} hMin={9} hMax={20} keep={keepCity} y={0.8} palette={["#d9a07a", "#c9655a", "#e3c48a", "#d98c6a", "#efe0c0", "#b85c4a"]} />
      {/* St Mark's Square */}
      {bx([SQ.x1 - SQ.x0, 0.2, SQ.z1 - SQ.z0], [(SQ.x0 + SQ.x1) / 2, SQ.y - 0.1, 0], pavingMat([16, 12], "#d8d0bf"))}
      {[SQ.z0 - 7, SQ.z1 + 7].map((z) => bx([SQ.x1 - SQ.x0, 16, 14], [(SQ.x0 + SQ.x1) / 2, SQ.y + 8, z], facadeMat("#efe6d2"), { key: z }))}
      <group position={[SQ.x0 + 18, SQ.y, SQ.z0 + 6]}>
        {bx([10, 56, 10], [0, 28, 0], brick)}
        {bx([10.6, 9, 10.6], [0, 60.5, 0], cream)}
        <mesh position={[0, 73, 0]} rotation={[0, Math.PI / 4, 0]} material={std("#5f9e7a")} castShadow><coneGeometry args={[7.4, 16, 4]} /></mesh>
        {sp(0.7, [0, 81.6, 0], std("#e0b23a", { metalness: 0.7 }))}
      </group>
      <group position={[SQ.x1 + 6, SQ.y, 0]}>
        {bx([12, 24, 70], [0, 12, 0], std("#efe2cc"))}
        {[-26, -13, 0, 13, 26].map((z) => bx([0.6, 12, 8], [-6.1, 6, z], std("#3a3530"), { key: z }))}
        {[[-20, 9], [0, 12], [20, 9], [0, 9], [8, 8]].map(([z, r], i) => (
          <group key={i}>
            {sp(r, [i === 3 ? 14 : i === 4 ? -2 : 4, 24 + r * 0.3, z], std("#8d969e", { roughness: 0.6 }))}
            {sp(0.6, [i === 3 ? 14 : i === 4 ? -2 : 4, 24 + r * 1.3, z], std("#e0b23a", { metalness: 0.7 }))}
          </group>
        ))}
      </group>
      {/* flood water over the square + raised walkways */}
      {fl > SQ.y - 0.05 && <Water t={t} y={fl} size={[SQ.x1 - SQ.x0, SQ.z1 - SQ.z0]} pos={[(SQ.x0 + SQ.x1) / 2, 0]} tone="#3f8f96" repeat={6} opacity={0.8} />}
      {shot.square && Array.from({ length: 14 }, (_, i) => (
        <group key={i} position={[SQ.x0 + 20 + i * 4.2, SQ.y, 6]}>
          {bx([4, 0.2, 1.8], [0, 1.1, 0], woodMat([1, 1], "#8a6a45"))}
          {[-1.6, 1.6].map((dx) => bx([0.15, 1.1, 1.6], [dx, 0.55, 0], std("#555"), { key: dx }))}
        </group>
      ))}
      {shot.square && [
        <Walker key="a" who="walker" pos={[SQ.x0 + 26 + ((t - B.flood.start) * 1.2), SQ.y + 1.2, 6]} t={t} camPos={camPos} emotion="worried" />,
        <Walker key="b" who="lady" pos={[SQ.x0 + 34 + ((t - B.flood.start) * 1.1), SQ.y + 1.2, 6]} t={t} camPos={camPos} emotion="neutral" />,
        <Walker key="c" who="kid" pos={[SQ.x0 + 30 - ((t - B.flood.start) * 0.6), SQ.y, 12]} t={t} camPos={camPos} emotion="happy" rate={7} />,
        <Walker key="d" who="walker2" pos={[SQ.x0 + 44 - ((t - B.flood.start) * 0.8), SQ.y, 1]} t={t} camPos={camPos} emotion="scared" />,
      ]}
      {/* Lido inlet + MOSE */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {bx([2000, 4, 110], [s * (200 + 1000), -1, 705], texMat("sand", 128, 128, (g, w, h) => { g.fillStyle = "#e3d3a4"; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ["#d4c290", "#efe2bb"], 2); }, { roughness: 1 }, [40, 3]))}
          {Array.from({ length: 12 }, (_, i) => <Tree key={i} at={[s * (215 + i * 22 + hash(i + s) * 8), 1, 690 + hash(i * 2 + s) * 30]} s={2.2} kind="pine" tone="#2f6b2a" />)}
        </group>
      ))}
      {bx([420, 1, 60], [0, -14.5, 700], std("#8f8a76"))}
      {Array.from({ length: GATES_N }, (_, i) => {
        const x = -190 + i * 20;
        const a = gateAng(t, i);
        return (
          <group key={i} position={[x, -14, 700]} rotation={[a, 0, 0]}>
            {bx([19.4, 3.6, 24], [0, 1.8, -12], std("#f2c230", { roughness: 0.5 }))}
            {bx([19.6, 0.4, 1], [0, 3.8, -23.6], std("#2b2b2b"))}
          </group>
        );
      })}
      {shot.bubbles && Array.from({ length: 6 }, (_, i) => <Puffs key={i} t={t + i} at={[-150 + i * 55, 0.3, 690]} n={8} spread={6} rise={1.2} size={2} tone="#ffffff" opacity={0.7 * ramp(t, K.air - 0.3, K.air + 0.3) * (1 - ramp(t, K.hold, K.hold + 1))} />)}
      {seaUp(t) > 0.2 && Array.from({ length: 8 }, (_, i) => <Puffs key={"w" + i} t={t + i * 0.7} at={[-175 + i * 50, seaUp(t) + 0.5, 703]} n={6} spread={6} rise={3} size={2.4} tone="#f4fbff" opacity={0.8} />)}
      {/* outer lagoon islands */}
      {[[-700, -300, 60], [-500, 400, 40], [700, -500, 70], [900, 250, 50]].map(([x, z, r], i) => (
        <group key={i}>
          {cy(r, r, 2, [x, 0, z], pave, 24)}
          <Skyline seed={50 + i} center={[x, z]} rMin={2} rMax={r - 8} n={14} hMin={6} hMax={12} y={1} palette={["#d9a07a", "#c9655a", "#e3c48a"]} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ shots
const S = [];
const shot = (from, o) => S.push({ cast: [], from, ...o });
shot(0, { set: "section", fov: 50, a: { pos: [0, 14, 44], look: [0, 10, -6] }, b: { pos: [0, 2, 36], look: [0, -6, -2] } });
shot(B.millions.start, { set: "section", fov: 52, a: { pos: [20, 2, 60], look: [20, -3, -2] }, b: { pos: [26, 6, 110], look: [26, -1, -2] } });
shot(B.lagoon.start, { fov: 50, a: { pos: [380, 820, 1100], look: [60, 0, 50] }, b: { pos: [300, 700, 900], look: [60, 0, 30] }, labels: [{ key: "lagoon", from: K.lagoon - 0.3 }] });
shot(B.poles.start, { set: "section", build: true, fov: 48, a: { pos: [24, 0.4, 21], look: [24, -2.4, -1.5] }, b: { pos: [24, 0.2, 19], look: [24, -2.8, -1.5] },
  cast: [{ who: "worker", at: [21.2, 0.6, -0.4], emotion: "neutral" }, { who: "worker2", at: [26.8, 0.6, -0.6], emotion: "neutral" }] });
shot(B.stone.start, { set: "section", build: true, fov: 50, a: { pos: [24, 4, 44], look: [24, 4, -4] }, b: { pos: [24, 6, 48], look: [24, 6, -4] } });
shot(B.rot.start, { set: "section", o2: true, fov: 46, a: { pos: [-16.5, -2.2, 15], look: [-16.5, -3.8, -1] }, b: { pos: [-16.5, -2.4, 13.5], look: [-16.5, -4.0, -1] } });
shot(B.hard.start, { set: "section", fov: 38, a: { pos: [4.2, -7.5, 4.6], look: [4.2, -7.5, -0.5] }, b: { pos: [4.2, -7.3, 3.6], look: [4.2, -7.5, -0.5] } });
shot(B.sinks.start, { fov: 46, a: { pos: [0, 3.2, 72], look: [0, 6.5, 0] }, b: { pos: [0, 3.0, 64], look: [0, 6, 0] } });
shot(B.flood.start, { square: true, fov: 46, a: { pos: [SQ.x0 + 6, 4.6, 26], look: [SQ.x0 + 40, 2.6, 4] }, b: { pos: [SQ.x0 + 8, 4.2, 24], look: [SQ.x0 + 44, 2.4, 4] } });
shot(B.mose.start, { fov: 50, a: { pos: [-330, 120, 520], look: [0, 0, 700] }, b: { pos: [-290, 90, 560], look: [0, 0, 700] } });
shot(B.gates.start, { fov: 48, clearWater: true, bubbles: true, a: { pos: [-60, 22, 625], look: [10, -4, 700] }, b: { pos: [-55, 18, 640], look: [10, -3, 700] } });
shot(B.still.start, { set: "section", fov: 52, a: { pos: [26, 10, 90], look: [26, 1, -2] }, b: { pos: [26, 6, 70], look: [26, 0, -2] } });
shot(B.cta.start, { fov: 50, orbit: { center: [120, 0, 0], r: 420, h: 200, a0: 0.4, a1: 0.8 }, look: [120, 10, 0] });
const SHOTS = S;
const { shotAt, cameraAt } = makeCamera(S, DURATION);

const LABELS = {
  lagoon: { text: "VENICE LAGOON", at: [-250, 80, 300], to: [-200, 0, 250], accent: "#2b82e4" },
};

function skyAt(t) {
  if (t >= B.cta.start || t >= B.still.start) return { sunAngle: 0.25, golden: 0.95 };
  if (t >= B.sinks.start && t < B.mose.start) return { sunAngle: 0.5, storm: 0.45 };
  return { sunAngle: 0.8, golden: 0.15 };
}

function World({ t }) {
  const cam = cameraAt(t);
  const { shot, start } = shotAt(t);
  const sky = skyOf(t, skyAt);
  if (shot.set === "section") {
    return (
      <>
        <CameraRig cam={cam} far={3000} near={0.05} />
        <Post bloom={0.5} />
        <fog attach="fog" args={[sky.horizon.clone(), 200, 900]} />
        <Sky sky={sky} />
        <Lit sky={sky} size={90} center={[20, 0, -6]} far={400} />
        <Clouds t={t} sky={sky} />
        <Water t={t} y={0} size={[3000, 3000]} pos={[0, -1530]} tone="#2f8a8f" repeat={40} />
        <SectionSet t={t} shot={shot} />
        <pointLight position={[20, -6, 10]} intensity={300} distance={40} color="#ffe2b0" />
        <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
      </>
    );
  }
  return (
    <>
      <CameraRig cam={cam} far={6000} near={0.3} />
      <Post bloom={0.5} />
      <fog attach="fog" args={[sky.horizon.clone(), 600, 3600]} />
      <Sky sky={sky} />
      <Lit sky={sky} size={shot.square ? 120 : 500} center={shot.square ? [SQ.x0 + 40, 0, 0] : [60, 0, 100]} far={1600} />
      <CitySet t={t} shot={shot} camPos={cam.pos} />
      <Labels t={t} list={shot.labels} table={LABELS} camPos={cam.pos} />
      <Cast t={t} shot={shot} start={start} camPos={cam.pos} />
    </>
  );
}

// ------------------------------------------------------------------ overlay + sound
const Overlay = makeOverlay({
  WORDS, DURATION,
  hot: ["city", "wooden", "poles", "millions", "venice", "islands", "lagoon", "hammered", "mud", "stone", "palaces", "underwater", "oxygen", "rot", "hardened",
    "sinks", "rises", "flood", "square", "mose", "seabed", "seventy-eight", "yellow", "gates", "air", "swing", "sea"],
  hook: { lines: [["A", "CITY", "ON"], ["WOODEN", "POLES"]], hot: ["WOODEN", "POLES"], to: B.millions.start - 0.08, size: 104 },
  cards: [
    { kind: "stat", from: K.millions - 0.2, to: B.lagoon.start - 0.05, top: "THERE ARE", big: "MILLIONS", color: "#8a5a33" },
    { kind: "stat", from: K.islands - 0.2, to: B.poles.start - 0.05, top: "BUILT ON 118 ISLANDS", big: "IN A MUDDY LAGOON", color: "#2b82e4" },
    { kind: "stat", from: K.hammered - 0.2, to: B.stone.start - 0.05, top: "WOODEN POLES", big: "HAMMERED INTO MUD", color: "#8a5a33" },
    { kind: "stat", from: K.stone - 0.3, to: B.rot.start - 0.05, top: "WOOD + STONE ON TOP", big: "THEN PALACES", color: "#c08a00" },
    { kind: "stat", from: K.oxygen - 0.2, to: B.hard.start - 0.05, top: "NO OXYGEN", big: "NO ROT", color: "#16a34a", icon: <Icon.cross /> },
    { kind: "stat", from: K.hardened - 0.2, to: B.sinks.start - 0.05, top: "OVER CENTURIES", big: "HARD AS STONE", color: "#55606b" },
    { kind: "stat", from: K.sinks - 0.2, to: B.flood.start - 0.05, top: "THE CITY", big: "SINKS", color: "#e0461b" },
    { kind: "stat", from: K.rises - 0.2, to: B.flood.start - 0.05, y: 430, top: "THE SEA", big: "RISES", color: "#2b82e4", icon: <Icon.drop />, tilt: -2 },
    { kind: "stat", from: K.flood - 0.2, to: B.mose.start - 0.05, top: "HIGH TIDES FLOOD", big: "ST MARK'S SQUARE", color: "#2b82e4", icon: <Icon.drop /> },
    { kind: "year", from: K.y2020 - 0.1, to: B.gates.start - 0.05, tag: "FIRST USE", tagColor: "#c08a00", year: "2020", sub: "THE MOSE BARRIER" },
    { kind: "stat", from: K.gates78 - 0.2, to: B.still.start - 0.05, top: "78 YELLOW GATES", big: "HOLD BACK THE SEA", color: "#c08a00" },
    { kind: "stat", from: K.still - 0.4, to: B.cta.start - 0.05, top: "AND THE OLD POLES", big: "STILL HOLD IT UP", color: "#8a5a33" },
  ],
  cta: { from: B.cta.start, q: ["Would you live in", "a city on poles?"], a: { text: "YES", at: K.yes, color: "#22c55e" }, b: { text: "NO", at: K.no, color: "#ff4d3a" } },
});

const SFX = sfxList((add) => {
  add(0.05, "wave", 0.35);
  add(K.poles - 0.1, "thud", 0.45);
  add(K.millions - 0.2, "pop", 0.4);
  add(K.islands - 0.2, "pop", 0.35);
  add(K.lagoon, "wave", 0.35);
  for (let i = 0; i < 6; i++) add(B.poles.start + 0.2 + i * 0.625 + 0.43, "thud", 0.35);
  add(K.stone - 0.3, "clank", 0.4);
  add(K.palaces - 0.4, "riser", 0.35);
  add(K.oxygen - 0.2, "pop", 0.4);
  add(K.rot, "ding", 0.35);
  add(K.hardened - 0.2, "creak", 0.4);
  add(K.sinks - 0.2, "rumble", 0.45);
  add(K.rises - 0.2, "wave", 0.45);
  add(K.flood - 0.2, "wave", 0.5);
  add(K.y2020 - 0.1, "ding", 0.45);
  add(K.seabed - 0.2, "rumble", 0.45);
  add(K.air - 0.2, "hiss", 0.5);
  add(K.swing, "riser", 0.4);
  add(K.hold, "wave", 0.5);
  add(K.still - 0.4, "pop", 0.4);
  add(B.cta.start, "pop", 0.45);
  add(K.yes, "pop", 0.35);
  add(K.no, "pop", 0.35);
});

export const VENICE_FRAMES = Math.ceil(DURATION * SHOW_FPS);
export const Venice = makeShow({ id: "venice", World, Overlay, shots: SHOTS, sfx: SFX });
