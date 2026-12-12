// Story parts in the showcase look: the series' own characters act the scene out in a 3D set for each place,
// talking with moving mouths, turning to each other, reacting, walking in, holding the phone or letter the line
// is about, filmed with establishing shots, close-ups and reaction shots (staging: ./stage.js, sets: ./sets.jsx).
// Same overlay as the fact shorts (hook title, word-pop captions, cards, A/B end card), plus the speaker's name.
// Silent: services/autoRenderService.js mixes voice, music and sound effects on the same timeline.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { Post } from "../showcase/common/post";
import { INK, YEL, box, clamp01, backOut } from "../showcase/common/kit";
import { Sky, Lights } from "../showcase/pisa/world";
import { skyState, Clouds } from "../showcase/lighthouse/world";
import { drawToonCharacter } from "../world/toon";
import { Pen } from "../world/toon";
import { LOOKS as TROUPE } from "../Character";
import { Part } from "../auto/parts";
import { Overlay, CameraRig, Stars, MOON } from "../auto/AutoShort";
import { StorySet, SETS, setFor } from "./sets";
import { buildStage, actorState, cameraAt, segAt, beatAt, shotAt } from "./stage";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });

// ------------------------------------------------------------------ characters (drawn toon billboards)
const SU = 0.00205;
const CHAR_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const TEX = new Map();
// the regular troupe's hair (Character.jsx draws it from paths; the toon drawing uses named styles)
const TROUPE_HAIR = { A: "spiky", B: "sidepart", C: "bun", D: "short", E: "curly", F: "slick" };
const lookFor = (who, looks) => {
  const custom = (looks && looks[who]) || {};
  const base = custom.custom ? {} : { ...(TROUPE[who] || {}), toonHair: TROUPE_HAIR[who] };
  return { ...base, ...custom };
};

function toonTexture(who, look, st) {
  const key = `${who}|${st.emotion}|${st.blink}|${st.open}|${st.wave}|${st.facing}|${st.walk}|${st.phase}|${st.hold}|${st.sit}|${st.crouch}`;
  if (TEX.has(key)) return TEX.get(key);
  const k = 1.6;
  const c = document.createElement("canvas");
  c.width = 600 * k;
  c.height = 1000 * k;
  const g = c.getContext("2d");
  g.setTransform(k, 0, 0, k, 0, 0);
  drawToonCharacter(new Pen(g), look, {
    emotion: st.emotion, blink: st.blink, open: st.open, wave: st.wave, facing: st.facing, walk: st.walk, walkPhase: st.phase,
    hold: st.hold, holdK: st.hold ? 1 : 0, sit: st.sit, crouch: st.crouch, seed: (who.charCodeAt(0) % 5) + 2, light: -2.2,
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  TEX.set(key, tex);
  return tex;
}

const BLOB = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  gr.addColorStop(0, "rgba(0,0,0,0.38)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

// a "!" that pops over a character's head when something shocks them
const BANG = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 192;
  const g = c.getContext("2d");
  g.font = "900 170px Arial Black, Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 16; g.strokeStyle = INK; g.lineJoin = "round";
  g.strokeText("!", 64, 100);
  g.fillStyle = YEL; g.fillText("!", 64, 100);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function StoryActor({ who, look, st, camPos, t, bang }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false }), []);
  const blobMat = useMemo(() => new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false }), []);
  const bangMat = useMemo(() => new THREE.MeshBasicMaterial({ map: BANG, transparent: true, depthWrite: false, toneMapped: false }), []);
  const blink = (t + who.charCodeAt(0) * 0.37) % 3.3 < 0.12;
  mat.map = toonTexture(who, look, { ...st, blink, hold: st.hold || null, sit: !!st.sit, crouch: !!st.crouch });
  mat.needsUpdate = true;
  const yaw = Math.atan2(camPos[0] - st.pos[0], camPos[2] - st.pos[2]);
  const size = look.size || 1;
  const breathe = 1 + Math.sin(t * 2.4 + who.charCodeAt(0)) * 0.012;
  const sy = size * breathe * st.squash * (1 + st.bounce);
  const sx = size * (2 - st.squash);
  return (
    <group position={st.pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015 - st.pos[1], 0]} material={blobMat} scale={[0.9 * size, 0.55 * size, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group rotation={[0, yaw, 0]}>
        <mesh geometry={CHAR_GEO} material={mat} rotation={[0, 0, st.lean]} scale={[sx, sy, 1]} />
        {bang > 0 && (
          <mesh position={[0.32 * size, 1.95 * size, 0.05]} material={bangMat} scale={backOut(bang) * 0.42}>
            <planeGeometry args={[0.66, 1]} />
          </mesh>
        )}
      </group>
    </group>
  );
}

// a chair under seated characters
function Seat({ x, z }) {
  return (
    <group position={[x, 0, z - 0.12]}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.6, 0.08, 0.5]} /><meshStandardMaterial color="#5a3a24" /></mesh>
      <mesh position={[0, 0.9, -0.24]} castShadow><boxGeometry args={[0.6, 0.85, 0.08]} /><meshStandardMaterial color="#5a3a24" /></mesh>
    </group>
  );
}

const INDOOR_BG = { dark: "#1a1612", water: "#1c6fa8", default: "#2a2622" };
const UNDER = new THREE.Color("#2a86c4");

function World({ st, t, looks, sizes }) {
  const cam = cameraAt(st, t, sizes);
  const seg = segAt(st, t);
  const set = SETS[setFor(seg.scene)];
  const indoor = !!set.indoor;
  const night = seg.night;
  const sky = skyState(t, () => ({ sunAngle: night ? -0.25 : 0.62, golden: 0, storm: 0, flash: 0, timelapse: -1 }));
  return (
    <>
      <CameraRig cam={cam} />
      <Post />
      {indoor
        ? <color attach="background" args={[set.water ? "#2a86c4" : set.dark ? INDOOR_BG.dark : INDOOR_BG.default]} />
        : <Sky sky={sky} />}
      {set.water && <fog attach="fog" args={[UNDER, 6, 26]} />}
      {!indoor && <fog attach="fog" args={[sky.horizon.clone(), 60, 420]} />}
      {!indoor && night && <Stars />}
      {!indoor && <Clouds t={t} sky={sky} />}
      {indoor ? (
        <>
          <hemisphereLight args={["#f4f7ff", "#77706a", set.dark ? 0.6 : 1.05]} />
          <ambientLight intensity={set.dark ? 0.28 : 0.45} />
          <directionalLight position={[3, 8, 6]} intensity={set.dark ? 1.0 : night ? 1.6 : 2.1} color={night ? "#f3ecff" : "#fffaf0"} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
          <pointLight position={[cam.pos[0], 2.4, cam.pos[2]]} intensity={night || set.dark ? 8 : 5} distance={14} decay={1.5} color="#ffffff" />
        </>
      ) : (
        <>
          <Lights sky={night ? { ...sky, day: 0.62, golden: 0, dir: MOON } : sky} />
          {night && <pointLight position={[cam.pos[0], cam.pos[1] + 2, cam.pos[2]]} intensity={40} distance={30} decay={1.4} color="#cfe0ff" />}
        </>
      )}
      <StorySet scene={seg.scene} night={night} t={t} />
      {seg.cast.filter((c) => c.seated).map((c) => <Seat key={`seat${c.who}`} x={c.x} z={c.z} />)}
      {st.props.filter((p) => st.segs[p.seg] === seg && t >= p.from).map((p, i) => {
        const k = backOut(clamp01((t - p.from) / 0.35));
        return <group key={`${p.kind}${i}`} position={p.pos} scale={p.scale * k}><Part kind={p.kind} /></group>;
      })}
      {seg.cast.map((c) => {
        const s = actorState(st, seg, c, t);
        const b = beatAt(st, t);
        const shock = st.beats.filter((q) => q.seg === b.seg && q.shock === c.who && q.start <= t).pop();
        const bang = shock && t - shock.start < 1.4 ? clamp01((t - shock.start) / 0.3) * (t - shock.start > 1.1 ? clamp01((1.4 - (t - shock.start)) / 0.3) : 1) : 0;
        return <StoryActor key={c.who} who={c.who} look={lookFor(c.who, looks)} st={s} camPos={cam.pos} t={t} bang={bang} />;
      })}
    </>
  );
}

// ------------------------------------------------------------------ name tag over the captions
function SpeakerTag({ st, t, lines, looks, font, ending }) {
  if (ending) return null;
  const b = beatAt(st, t);
  if (!b || t < b.start || t > b.end) return null;
  const l = lines[b.li];
  const who = b.talker || (l.thought && st.segs[b.seg].cast.some((c) => c.who === l.thought) ? l.thought : null);
  if (!who) return null;
  const shot = shotAt(st, t);
  if (shot.subject && shot.subject !== who) return null; // a reaction shot: the tag would sit on the wrong person
  const look = lookFor(who, looks);
  const name = (l.saidByName || look.name || who).toUpperCase();
  const k = backOut(clamp01((t - b.start) / 0.25));
  const tag = l.thought && !b.talker ? `${name} · THINKS` : name;
  return (
    <div style={{ position: "absolute", top: 1070, left: 0, right: 0, display: "flex", justifyContent: "center", fontFamily: font }}>
      <div style={{ ...box, background: look.shirt || YEL, color: "#fff", fontSize: 44, fontWeight: 900, padding: "8px 26px", transform: `scale(${k}) rotate(-2deg)`, WebkitTextStroke: `1.5px ${INK}`, letterSpacing: 1 }}>{tag}</div>
    </div>
  );
}

/** blur + zoom right around each cut */
function whip(st, t) {
  let d = Infinity;
  for (const s of st.shots.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.08);
  return { blur: 9 * k, zoom: 1 + 0.03 * k };
}

export const StoryShort = ({ lines = [], hook = null, endCard = null, looks = null, durationSeconds = 10 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const spokenEnd = endCard ? endCard.start : durationSeconds;
  const st = useMemo(() => buildStage({ lines, duration: spokenEnd }), [lines, spokenEnd]);
  const sizes = useMemo(() => Object.fromEntries(st.segs.flatMap((s) => s.cast.map((c) => [c.who, lookFor(c.who, looks).size || 1]))), [st, looks]);
  const hot = useMemo(() => new Set(st.segs.flatMap((s) => s.cast.map((c) => String(lookFor(c.who, looks).name || "").toLowerCase())).filter((w) => w.length > 2)), [st, looks]);
  const w = whip(st, t);
  const ending = endCard && t >= endCard.start;
  return (
    <AbsoluteFill style={{ backgroundColor: "#2a2622" }}>
      <AbsoluteFill style={{ filter: `saturate(1.1) contrast(1.04)${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 38, position: [0, 2, 8] }}>
          <World st={st} t={Math.min(t, spokenEnd - 0.01)} looks={looks} sizes={sizes} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay t={t} lines={lines} hook={hook} endCard={endCard} duration={durationSeconds} font={fontFamily} hot={hot} />
      <SpeakerTag st={st} t={t} lines={lines} looks={looks} font={fontFamily} ending={ending} />
    </AbsoluteFill>
  );
};
