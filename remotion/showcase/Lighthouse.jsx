// Showcase short: "They Moved a Whole Lighthouse" (Cape Hatteras, 1999) - hand-directed 3D explainer.
// Narration + word timings: scripts/showcase/tts.py remotion/showcase/lighthouseScript.json assets/showcase/lighthouse remotion/showcase/lighthouseTiming.json
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { clamp01 } from "./common/kit";
import { Post } from "./common/post";
import { cameraAt, shotAt, SHOTS, BEAT, KEY, DURATION, W, towerX } from "./lighthouse/timeline";
import { skyState, Clouds, TowerRig, MovingDust, Foundations, Rails, PushJack, Beach, Ocean, Spray, Rain, Village, DistLine } from "./lighthouse/world";
import { Sky, Lights, Label, Actor } from "./pisa/world";
import { Overlay } from "./lighthouse/overlay";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
export const LIGHTHOUSE_FPS = 30;
export const LIGHTHOUSE_FRAMES = Math.ceil(DURATION * LIGHTHOUSE_FPS);

function CameraRig({ cam }) {
  const { camera } = useThree();
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.near = 0.3;
  camera.far = 2000;
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  return null;
}

const LABELS = {
  cut: { text: "CUT FREE", at: [1.2, 7.4, 9], to: [-2.6, 1.3, 3.2], accent: "#ff4d3a" },
  beams: { text: "STEEL BEAMS", at: [3.5, 7.5, 9], to: [2.2, 1.9, 5.2], accent: "#3b82f6" },
  jacks: { text: "HYDRAULIC JACKS", at: [3, 12.5, 8], to: [3.6, 1.6, 3.6], accent: "#f59e0b" },
  oldspot: { text: "WHERE IT STOOD", at: [-11, 9, 10], to: [0, 1.1, 3.5], accent: "#ff4d3a" },
  rails: { text: "STEEL RAILS", at: [-7, 9.5, 9], to: [-9, 0.35, 2], accent: "#22c55e" },
};

function World({ t }) {
  const cam = cameraAt(t);
  const sky = skyState(t);
  const { shot, start } = shotAt(t);
  const night = clamp01((0.62 - sky.day) * 2.4);
  const fogCol = sky.horizon.clone();
  return (
    <>
      <CameraRig cam={cam} />
      <Post />
      <fog attach="fog" args={[fogCol, 200 - sky.storm * 140, 900 - sky.storm * 450]} />
      <Sky sky={sky} />
      <Lights sky={sky} />
      <Clouds t={t} sky={sky} />
      <Beach t={t} />
      <Ocean t={t} storm={sky.storm} />
      <Village />
      <Foundations t={t} />
      <Rails t={t} />
      <PushJack t={t} />
      <TowerRig t={t} night={night} />
      <MovingDust t={t} />
      {(shot.name === "hook" || shot.spray) && <Spray t={t} strength={shot.name === "hook" ? 1.3 : 1} />}
      <Rain t={t} at={cam.look} amount={sky.storm > 0.6 ? sky.storm : 0} />
      {shot.dist && <DistLine t={t} from={towerX(t)} />}
      {(shot.labels || []).map(({ key, from }) => {
        const k = Math.min(1, Math.max(0, (t - from) / 0.3));
        return <Label key={key} {...LABELS[key]} k={k} camPos={cam.pos} />;
      })}
      {shot.cast.map((c) => (
        <Actor key={c.who} who={c.who} at={c.at} t={t} since={start} camPos={cam.pos} wave={c.wave || 0} walk={c.walk || null} emotion={c.emotion} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ sound design
const SFX = (() => {
  const ev = [];
  const add = (at, name, volume = 0.5) => ev.push({ at: Math.max(0, at), name, volume });
  const b = BEAT;
  add(0.02, "whoosh", 0.45);
  add(0.1, "wave", 0.55);
  add(0.7, "thunder", 0.55);
  add(2.0, "wave", 0.6);
  SHOTS.slice(1).forEach((s) => add(s.from - 0.12, "whoosh", 0.18));
  add(b.move.start + 0.1, "rumble", 0.55);
  add(W("built", "1870") - 0.1, "pop", 0.4);
  add(KEY.metres - 0.7, "pop", 0.35);
  const er = b.close.start - b.erode.start;
  add(b.erode.start + er * 0.28 - 0.05, "thunder", 0.6);
  add(b.erode.start + er * 0.74 - 0.05, "thunder", 0.5);
  for (let i = 0; i < 3; i++) add(b.erode.start + i * 1.1, "wave", 0.4);
  add(b.close.start, "wave", 0.55);
  add(b.close.start + 2.3, "wave", 0.55);
  add(W("close", "waves") - 0.1, "pop", 0.35);
  add(KEY.sixty - 0.1, "thud", 0.5);
  add(KEY.weighs - 0.1, "thud", 0.6);
  add(b.cut.start + 0.15, "saw", 0.4);
  add(b.cut.start + 1.6, "saw", 0.35);
  for (let i = 0; i < 4; i++) add(KEY.slid + 0.2 + i * 0.35, "clank", 0.35);
  add(KEY.lifted - 0.3, "hiss", 0.5);
  add(KEY.lifted + 0.4, "creak", 0.45);
  const per = (b.rails.end - KEY.pushed + 0.6) / 3;
  for (let i = 0; i < 3; i++) { add(KEY.pushed - 0.6 + i * per, "hiss", 0.4); add(KEY.pushed - 0.55 + i * per, "rumble", 0.35); }
  for (let i = 0; i < 9; i++) add(b.trip.start + 0.3 + i * ((b.trip.end - b.trip.start - 0.6) / 9), "tick", 0.3);
  add(b.safe.start - 2.3, "riser", 0.45);
  add(KEY.piece - 0.05, "boom", 0.5);
  add(KEY.piece - 0.05, "thud", 0.55);
  add(b.trip.start + 1.6, "pop", 0.4);
  add(KEY.piece + 0.15, "ding", 0.45);
  add(b.cta.start, "pop", 0.45);
  add(KEY.moved, "pop", 0.35);
  add(KEY.fall, "pop", 0.35);
  return ev;
})();

/** blur (px) + zoom right around each cut: a quick whip transition */
function whip(t) {
  let d = Infinity;
  for (const s of SHOTS.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

export const Lighthouse = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const w = whip(t);
  const musicVol = (f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#8ec9ff" }}>
      <AbsoluteFill style={{ filter: `saturate(1.12) contrast(1.05)${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 10, 60] }}>
          <World t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay t={t} font={fontFamily} />
      <Audio src={staticFile("showcase/lighthouse/voice.mp3")} />
      <Audio src={staticFile("music/warm_lofi.mp3")} volume={musicVol} />
      {SFX.map((e, i) => (
        <Sequence key={i} from={Math.round(e.at * fps)} layout="none">
          <Audio src={staticFile(`showcase/sfx/${e.name}.mp3`)} volume={e.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
