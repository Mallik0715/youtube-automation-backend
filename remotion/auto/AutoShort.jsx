// Automatic showcase short: the same look as the hand-made Pisa / Lighthouse / Abu shorts (bright 3D world,
// ink outlines, labelled callouts, word-pop captions, year/number cards, whip cuts), but the world is built by
// the AI director from the narration (services/autoDirectorService.js -> plan), so every fact and every series
// part gets its own subject on screen instead of the same two characters in a room.
// Silent: services/autoRenderService.js mixes voice, music and sound effects (same timings, from ./plan).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { Post } from "../showcase/common/post";
import { Captions, HookTitle, YearCard, Stat, Sticker, Frame, ProgressBar, box, INK, YEL, clamp01, backOut, easeOut } from "../showcase/common/kit";
import { Sky, Lights, Label, Actor } from "../showcase/pisa/world";
import { skyState, Clouds } from "../showcase/lighthouse/world";
import { Part, Smoke, Debris, mat, basic } from "./parts";
import { buildTimeline, objectState, floodAt, cameraAt, hash, lerp } from "./plan";
import { lineWords, allCards } from "../factCards";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });

const SKY = {
  day: { sunAngle: 0.75, golden: 0, storm: 0 },
  golden: { sunAngle: 0.2, golden: 1, storm: 0 },
  night: { sunAngle: -0.25, golden: 0, storm: 0 },
  storm: { sunAngle: 0.55, golden: 0, storm: 1 },
};
const MOON = new THREE.Vector3(0.35, 0.8, 0.65).normalize(); // moonlight from above, so night scenes stay readable
const GROUND = { grass: "#7fbf5a", sand: "#f1dcaa", city: "#8b9099", snow: "#f2f6fb", rock: "#a39a8c", water: "#2f86c9", room: "#b98a5e", space: "#000000" };

function CameraRig({ cam }) {
  const { camera } = useThree();
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.near = 0.3;
  camera.far = 3000;
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  return null;
}

// ------------------------------------------------------------------ grounds
function Scenery({ ground, reach }) {
  // far-away filler so the horizon never looks empty: trees on grass, dunes on sand, a skyline in the city
  const items = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + hash(i) * 0.15;
    const r = reach + 30 + hash(i + 3) * 90;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.7 + hash(i + 9) * 0.9, i };
  }), [reach]);
  if (ground === "grass") return items.map((p) => (
    <group key={p.i} position={[p.x, 0, p.z]} scale={p.s * 1.6}>
      <mesh position={[0, 1.5, 0]} material={mat("#7a5230")}><cylinderGeometry args={[0.4, 0.55, 3, 8]} /></mesh>
      <mesh position={[0, 4.2, 0]} material={mat(p.i % 2 ? "#4f9a3c" : "#5aa846")}><sphereGeometry args={[2.4, 12, 10]} /></mesh>
    </group>
  ));
  if (ground === "sand") return items.filter((p) => p.i % 2).map((p) => (
    <mesh key={p.i} position={[p.x, -6, p.z]} scale={[22 * p.s, 9 * p.s, 16 * p.s]} material={mat("#e2c486")}><sphereGeometry args={[1, 16, 10]} /></mesh>
  ));
  if (ground === "city") return items.map((p) => (
    <mesh key={p.i} position={[p.x, 15 * p.s, p.z]} material={mat(["#9fb3c8", "#c9b79c", "#aab0b8", "#d6c7b0"][p.i % 4])}><boxGeometry args={[12, 30 * p.s, 12]} /></mesh>
  ));
  if (ground === "snow" || ground === "rock") return items.filter((p) => p.i % 3 === 0).map((p) => (
    <mesh key={p.i} position={[p.x * 1.5, 20 * p.s, p.z * 1.5]} material={mat(ground === "snow" ? "#e8eef6" : "#8f8577")}><coneGeometry args={[34 * p.s, 44 * p.s, 7]} /></mesh>
  ));
  return null;
}

function Ground({ ground, t, reach }) {
  if (ground === "space") return null;
  if (ground === "room") {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat("#b98a5e")}><planeGeometry args={[60, 60]} /></mesh>
        <mesh position={[0, 9, -16]} receiveShadow material={mat("#e9dcc6")}><boxGeometry args={[60, 18, 0.5]} /></mesh>
        <mesh position={[-22, 9, 0]} receiveShadow material={mat("#e3d3b8")}><boxGeometry args={[0.5, 18, 60]} /></mesh>
        <mesh position={[22, 9, 0]} receiveShadow material={mat("#e3d3b8")}><boxGeometry args={[0.5, 18, 60]} /></mesh>
        <mesh position={[6, 8, -15.7]} material={basic("#bfe6ff")}><planeGeometry args={[8, 6]} /></mesh>
        <mesh position={[6, 8, -15.65]} material={mat("#ffffff")}><boxGeometry args={[8.6, 0.4, 0.2]} /></mesh>
        <mesh position={[0, 0.02, 2]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#c8573f")}><planeGeometry args={[14, 9]} /></mesh>
      </group>
    );
  }
  const water = ground === "water";
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, water ? -0.4 : 0, 0]} receiveShadow material={water ? mat("#2f86c9", { rough: 0.25, metal: 0.1 }) : mat(GROUND[ground])}>
        <planeGeometry args={[4000, 4000]} />
      </mesh>
      {water && Array.from({ length: 40 }, (_, i) => {
        const x = (hash(i) - 0.5) * 300, z = (hash(i + 5) - 0.5) * 300;
        return <mesh key={i} position={[x + Math.sin(t + i) * 1.5, -0.3, z]} rotation={[-Math.PI / 2, 0, 0]} material={basic("#bfe6ff", 0.55)}><planeGeometry args={[6, 0.35]} /></mesh>;
      })}
      {ground === "city" && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={mat("#4a4e57")}><planeGeometry args={[14, 4000]} /></mesh>}
      <Scenery ground={ground} reach={reach} />
    </group>
  );
}

function Stars() {
  const geo = useMemo(() => {
    const p = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      const u = hash(i) * 2 - 1, a = hash(i + 7) * Math.PI * 2, s = Math.sqrt(1 - u * u);
      p.set([800 * s * Math.cos(a), 800 * Math.abs(u), 800 * s * Math.sin(a)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  return <points geometry={geo}><pointsMaterial size={2.2} sizeAttenuation={false} color="#ffffff" /></points>;
}

// ------------------------------------------------------------------ objects
function Obj({ o, t, night }) {
  const st = objectState(o, t);
  if (!st) return null;
  const top = [st.p?.[0] ?? o.pos[0], (st.p?.[1] ?? 0) + o.dims[1] * (st.s || 1) * (st.sy || 1), st.p?.[2] ?? o.pos[2]];
  return (
    <>
      {!st.gone && (
        <group position={st.p} rotation={[st.tilt, st.rot, 0]} scale={[st.s, st.s * st.sy, st.s]}>
          <group scale={o.size}><Part kind={o.kind} color={o.color} text={o.text} night={night} /></group>
          {st.glow > 0.01 && (
            <mesh position={[0, o.dims[1] / 2, 0]} material={basic("#ffd60a", 0.22 * st.glow)} userData={{ noink: true }}>
              <boxGeometry args={[o.dims[0] * 1.15, o.dims[1] * 1.1, o.dims[2] * 1.15]} />
            </mesh>
          )}
        </group>
      )}
      {st.copies > 0 && Array.from({ length: st.copies }, (_, i) => {
        const cols = Math.ceil(Math.sqrt(st.copies + 1));
        const gx = (i + 1) % cols, gz = Math.floor((i + 1) / cols);
        const k = backOut(clamp01((t - o.events.find((e) => e.kind === "multiply").from - i * 0.04) / 0.3));
        return (
          <group key={i} position={[o.pos[0] + gx * o.dims[0] * 1.25, 0, o.pos[2] + gz * o.dims[2] * 1.25]} scale={k * o.size}>
            <Part kind={o.kind} color={o.color} text={o.text ? `${o.text.replace(/\d+$/, "")}${i + 2}` : undefined} night={night} />
          </group>
        );
      })}
      {st.burn > 0 && (
        <>
          <group position={top} scale={Math.max(1, o.dims[0] * 0.25) * st.burn}><Part kind="fire" /></group>
          <Smoke t={t} at={top} scale={Math.max(0.6, o.dims[0] * 0.08)} amount={st.burn} />
        </>
      )}
      {st.explode > 0 && st.explode < 1 && <Debris k={st.explode} at={[o.pos[0], o.dims[1] * 0.4, o.pos[2]]} scale={Math.max(0.6, o.dims[0] * 0.08)} />}
      {st.explode > 0 && <Smoke t={t} at={[o.pos[0], 0, o.pos[2]]} scale={Math.max(0.8, o.dims[0] * 0.1)} amount={1 - Math.max(0, st.explode - 0.6)} />}
    </>
  );
}

function World({ tl, t, hookTo, cardLines }) {
  const cam = cameraAt(tl, t);
  const def = SKY[tl.sky];
  const sky = skyState(t, () => ({ ...def, flash: tl.sky === "storm" && (t % 6.3) < 0.12 ? 1 : 0, timelapse: -1 }));
  const night = tl.sky === "night" ? 1 : 0;
  const reach = Math.max(40, ...tl.objects.map((o) => Math.hypot(o.pos[0], o.pos[2]) + Math.max(o.dims[0], o.dims[2])));
  const flood = floodAt(tl, t);
  const outdoor = tl.ground !== "room" && tl.ground !== "space";
  return (
    <>
      <CameraRig cam={cam} />
      <Post />
      {outdoor && <fog attach="fog" args={[sky.horizon.clone(), reach * 2.2 + 120, reach * 7 + 700]} />}
      {tl.ground !== "room" && <Sky sky={tl.ground === "space" ? { ...sky, top: new THREE.Color("#02030a"), horizon: new THREE.Color("#0b1030"), day: 0 } : sky} />}
      {tl.ground === "space" || night ? <Stars /> : null}
      <Lights sky={tl.ground === "room" ? { ...sky, day: 0.85 } : tl.ground === "space" ? { ...sky, day: 0.7 } : night ? { ...sky, day: 0.62, golden: 0, dir: MOON } : sky} />
      {night ? <pointLight position={[cam.pos[0], cam.pos[1] + 6, cam.pos[2]]} intensity={260} distance={90} decay={1.4} color="#cfe0ff" /> : null}
      {tl.ground === "room" && <pointLight position={[0, 14, 4]} intensity={180} distance={60} color="#fff1d6" />}
      {outdoor && <Clouds t={t} sky={sky} />}
      <Ground ground={tl.ground} t={t} reach={reach} />
      {tl.objects.map((o) => <Obj key={o.id} o={o} t={t} night={night} />)}
      {flood != null && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, flood, 0]} material={mat("#2f86c9", { rough: 0.2, opacity: 0.88 })}>
          <planeGeometry args={[reach * 8, reach * 8]} />
        </mesh>
      )}
      {tl.labels.filter((l) => t >= Math.max(l.from, hookTo) && t < l.to && !cardLines.has(l.line)).map((l, i) => {
        const o = tl.byId[l.on];
        const st = objectState(o, t) || { p: o.pos, s: 1, sy: 1 };
        const h = o.dims[1] * (st.s || 1) * (st.sy || 1);
        const r = Math.max(o.dims[0], o.dims[2], h) * 0.5;
        const to = [st.p[0], (st.p[1] || 0) + h * 0.85, st.p[2]];
        const side = Math.sign(cam.pos[0] - to[0]) || 1;
        const at = [to[0] - side * r * 0.35, to[1] + r * 0.45 + 1.5, to[2] + r * 0.2];
        return <Label key={`${l.on}${i}`} text={l.text} at={at} to={to} k={clamp01((t - l.from) / 0.3)} camPos={cam.pos} accent={l.accent} />;
      })}
      {tl.cast.filter((c) => t >= c.from && t < c.to).map((c, i) => (
        <Actor key={`${c.who}${i}`} who={c.who} at={c.at} t={t} since={c.from} camPos={cam.pos} wave={c.wave ? 1 : 0} emotion={c.emotion} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ overlay
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");

function words(lines, duration) {
  const out = [];
  lines.forEach((l, i) => {
    if (l.speaker === "CARD") return;
    const ws = lineWords(l);
    ws.forEach((w, k) => out.push({ text: w.text, start: w.start, end: k + 1 < ws.length ? ws[k + 1].start : l.end, beat: i }));
  });
  return out;
}

function chunksOf(ws, duration) {
  const out = [];
  let cur = null;
  for (const w of ws) {
    const long = w.text.length >= 9;
    if (!cur || cur.words.length >= 2 || cur.beat !== w.beat || w.start - cur.end > 0.28 || long || cur.long) {
      cur = { words: [], beat: w.beat, start: w.start, end: w.end, long };
      out.push(cur);
    }
    cur.words.push(w);
    cur.end = w.end;
  }
  out.forEach((c, i) => {
    const next = out[i + 1];
    c.until = next && next.beat === c.beat ? next.start : Math.min(c.end + 0.35, next ? next.start : duration);
  });
  return out;
}

function hookLines(hook) {
  const ws = String(hook || "").replace(/\*/g, "").toUpperCase().split(/\s+/).filter(Boolean);
  const half = Math.ceil(ws.length / 2);
  return ws.length > 3 ? [ws.slice(0, half), ws.slice(half)] : [ws];
}
const hookHot = (hook) => (String(hook || "").match(/\*([^*]+)\*/g) || []).flatMap((m) => m.replace(/\*/g, "").toUpperCase().split(/\s+/));

function EndCard({ t, card, font }) {
  if (!card || t < card.start) return null;
  const k = backOut(clamp01((t - card.start) / 0.4));
  if (card.choice) {
    const a = backOut(clamp01((t - card.start - 0.25) / 0.3)), b = backOut(clamp01((t - card.start - 0.45) / 0.3));
    const pulse = 1 + Math.sin(t * 8) * 0.03;
    return (
      <div style={{ position: "absolute", top: 210, left: 30, right: 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 28, fontFamily: font }}>
        <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 60, fontWeight: 900, padding: "22px 40px", textAlign: "center", lineHeight: 1.08, maxWidth: 960 }}>{card.choice.question}</div>
        {[["A", card.choice.a, "#22c55e", a], ["B", card.choice.b, "#2b82e4", b]].map(([tag, text, bg, kk]) => (
          <div key={tag} style={{ ...box, background: bg, color: "#fff", fontSize: 46, fontWeight: 900, padding: "14px 34px", transform: `scale(${kk * pulse})`, maxWidth: 940, textAlign: "center", WebkitTextStroke: `2px ${INK}` }}>
            {tag}: {text}
          </div>
        ))}
        <div style={{ ...box, background: YEL, fontSize: 44, fontWeight: 900, transform: `scale(${b})` }}>COMMENT A OR B</div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", top: 640, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 24, fontFamily: font }}>
      <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 68, fontWeight: 900, padding: "24px 44px", textAlign: "center", lineHeight: 1.05 }}>{card.title}</div>
      {card.subtitle && <div style={{ ...box, background: YEL, fontSize: 42, fontWeight: 900, transform: `scale(${backOut(clamp01((t - card.start - 0.3) / 0.3))})`, textAlign: "center" }}>{card.subtitle}</div>}
    </div>
  );
}

function Overlay({ t, lines, hook, endCard, duration, font, hot }) {
  const ws = useMemo(() => words(lines, duration), [lines, duration]);
  const chunks = useMemo(() => chunksOf(ws, duration), [ws, duration]);
  const cards = useMemo(() => allCards(lines), [lines]);
  const firstSpoken = lines.find((l) => l.speaker !== "CARD");
  const hookTo = Math.min(3.6, Math.max(2.6, firstSpoken ? firstSpoken.end : 2.6));
  const ending = endCard && t >= endCard.start;
  const cardLines = lines.filter((l) => l.speaker === "CARD");
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      <Frame />
      {hook && <HookTitle t={t} font={font} lines={hookLines(hook)} hot={hookHot(hook)} to={hookTo} size={hookLines(hook)[0].length > 4 ? 78 : 90} />}
      {!ending && t > hookTo && cards.map((c, i) => c.kind === "year"
        ? <YearCard key={i} t={t} from={c.at} to={c.until} year={c.big} sub={null} y={210 + c.row * 150} />
        : <Stat key={i} t={t} from={c.at} to={c.until} top={c.top} big={c.big} y={210 + c.row * 150} color={c.danger ? "#e0461b" : INK} tilt={i % 2 ? -2 : 2} />)}
      {cardLines.map((l, i) => <Stat key={`c${i}`} t={t} from={l.start} to={l.end} top="" big={String(l.text).toUpperCase()} y={760} />)}
      {!ending && <Captions t={t} font={font} chunks={chunks} hot={hot} />}
      <EndCard t={t} card={endCard} font={font} />
      <ProgressBar t={t} duration={duration} />
    </AbsoluteFill>
  );
}

/** blur + zoom right around each cut: the whip transition of the hand-made shorts */
function whip(tl, t) {
  let d = Infinity;
  for (const s of tl.shots.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

export const AutoShort = ({ lines = [], plan = { objects: [], beats: [] }, hook = null, endCard = null, durationSeconds = 10 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const spokenEnd = endCard ? endCard.start : durationSeconds;
  const tl = useMemo(() => buildTimeline({ lines, plan, duration: spokenEnd }), [lines, plan, spokenEnd]);
  const hot = useMemo(() => new Set([
    ...tl.objects.flatMap((o) => [o.id, o.kind, ...String(o.label || "").split(/\s+/)]).map(clean),
    ...hookHot(hook).map(clean),
  ].filter((w) => w.length > 2)), [tl, hook]);
  const w = whip(tl, t);
  // lines that already show a number/year card don't also get a 3D callout (they would say the same thing)
  const cardLines = useMemo(() => new Set(allCards(lines).map((c) => (c.line != null ? c.line : lines.findIndex((l) => c.at >= l.start - 0.2 && c.at < l.end)))), [lines]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#8ec9ff" }}>
      <AbsoluteFill style={{ filter: `saturate(1.12) contrast(1.05)${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 10, 60] }}>
          <World tl={tl} t={Math.min(t, spokenEnd - 0.01)} cardLines={cardLines} hookTo={hook ? Math.min(3.6, Math.max(2.6, (lines.find((l) => l.speaker !== "CARD") || { end: 2.6 }).end)) : 0} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay t={t} lines={lines} hook={hook} endCard={endCard} duration={durationSeconds} font={fontFamily} hot={hot} />
    </AbsoluteFill>
  );
};

export { Overlay, CameraRig, Stars, MOON };
