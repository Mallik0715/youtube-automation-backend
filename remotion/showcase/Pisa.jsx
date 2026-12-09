// Showcase short: "Why Pisa Never Fell Over" - a hand-directed 3D explainer (three.js via @remotion/three).
// Narration + word timings: scripts/showcase/tts.py -> assets/showcase/pisa/voice.mp3 + pisaTiming.json
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { cameraAt, shotAt, SHOTS, BEAT, KEY, DURATION, W, LEAD_COUNT, ghostAt } from "./pisa/timeline";
import { Tower, Ground, Sky, Lights, Clouds, Piazza, Scaffold, Lead, Drills, Barrier, Shovel, Label, Actor, skyState } from "./pisa/world";
import { Overlay } from "./pisa/overlay";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
export const PISA_FPS = 30;
export const PISA_FRAMES = Math.ceil(DURATION * PISA_FPS);

function CameraRig({ cam }) {
  const { camera, gl } = useThree();
  if (gl.toneMapping !== THREE.NeutralToneMapping) {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1.05;
  }
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.near = 0.3;
  camera.far = 2000;
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  return null;
}

const LABELS = {
  dig: { text: "DIG UNDER HERE?", at: [-5, -11, 1], to: [-4.5, -4.2, 0.2], accent: "#ff4d3a" },
  clay: { text: "SOFT, WET CLAY", at: [3.5, -21, 1], to: [3, -12.5, 0.2], accent: "#3b82f6" },
  settle: { text: "WATER SQUEEZED OUT", at: [2.5, -21.5, 1], to: [2, -13, 0.2], accent: "#22c55e" },
  drill: { text: "SOIL PULLED OUT", at: [-9, -12, 1], to: [-9.5, -2.4, 0.8], accent: "#f59e0b" },
};

function World({ t }) {
  const cam = cameraAt(t);
  const cut = cam.mode === "cut";
  const sky = skyState(t);
  const { shot, start } = shotAt(t);
  const ghost = ghostAt(t);
  const fogCol = sky.horizon.clone();
  return (
    <>
      <CameraRig cam={cam} />
      <fog attach="fog" args={[fogCol, 180, 900]} />
      <Sky sky={sky} />
      <Lights sky={sky} />
      <Clouds t={t} sky={sky} />
      <Ground t={t} cut={cut} />
      <Piazza cut={cut} />
      <Tower t={t} cut={cut} />
      {ghost > 0 && <Tower t={t} cut={cut} ghost leanOverride={5.5} />}
      <Scaffold t={t} />
      <Lead t={t} cut={cut} />
      <Drills t={t} />
      <Barrier t={t} />
      {shot.shovel && <Shovel at={shot.shovel} />}
      {(shot.labels || []).map((key) => {
        const L = LABELS[key];
        const k = Math.min(1, Math.max(0, (t - start - 0.35) / 0.3));
        return <Label key={key} {...L} k={k} camPos={cam.pos} />;
      })}
      {shot.cast.map((c) => (
        <Actor key={c.who} who={c.who} at={c.at} t={t} since={start} camPos={cam.pos} wave={c.wave || 0} walk={c.walk || null}
          emotion={c.switchAt && t >= c.switchAt ? c.emotion2 : c.emotion} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ sound design
const SFX = (() => {
  const ev = [];
  const add = (at, name, volume = 0.5) => ev.push({ at: Math.max(0, at), name, volume });
  add(0.02, "whoosh", 0.45);
  add(0.9, "creak", 0.55);
  add(2.45, "boom", 0.5);
  SHOTS.slice(1).forEach((s) => add(s.from - 0.12, "whoosh", 0.18));
  add(W("start", "1173") - 0.1, "pop", 0.4);
  add(BEAT.sink.start, "pop", 0.35);
  add(KEY.starts, "creak", 0.5);
  add(KEY.sinkWord, "thud", 0.6);
  for (let i = 0; i < 8; i++) add(BEAT.war.start + 0.2 + i * 0.45, "tick", 0.35);
  add(BEAT.settle.start, "ding", 0.45);
  for (let i = 0; i < 5; i++) add(BEAT.banana.start + 0.25 + (i + 0.6) * ((KEY.so - 0.4 - BEAT.banana.start) / 5), "pop", 0.3);
  add(KEY.so, "pop", 0.4);
  add(BEAT.closed.start, "pop", 0.35);
  add(KEY.italy - 0.1, "thud", 0.45);
  for (let i = 0; i < LEAD_COUNT; i += 3) add(BEAT.lead.start + 0.5 + ((i + 0.85) / LEAD_COUNT) * (BEAT.lead.end - 0.8 - BEAT.lead.start), "clank", 0.35);
  add(BEAT.drill.start + 0.1, "drill", 0.32);
  add(BEAT.back.start + 0.2, "creak", 0.4);
  add(BEAT.stable.start + 0.1, "ding", 0.45);
  add(BEAT.cta.start, "pop", 0.45);
  add(W("cta", "yes"), "pop", 0.35);
  add(W("cta", "no"), "pop", 0.35);
  return ev;
})();

export const Pisa = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const musicVol = (f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#8ec9ff" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 10, 60] }}>
        <World t={t} />
      </ThreeCanvas>
      <Overlay t={t} font={fontFamily} />
      <Audio src={staticFile("showcase/pisa/voice.mp3")} />
      <Audio src={staticFile("music/warm_lofi.mp3")} volume={musicVol} />
      {SFX.map((e, i) => (
        <Sequence key={i} from={Math.round(e.at * fps)} layout="none">
          <Audio src={staticFile(`showcase/sfx/${e.name}.mp3`)} volume={e.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
