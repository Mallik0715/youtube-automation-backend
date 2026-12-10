// Story short: "The Last Keeper" - narrator-only A/B story, hand-directed in 3D (reuses the lighthouse beach world).
// Narration: scripts/showcase/tts.py remotion/showcase/keeperScript.json assets/showcase/keeper remotion/showcase/keeperTiming.json
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { clamp01, ramp } from "./common/kit";
import { Post } from "./common/post";
import { cameraAt, shotAt, SHOTS, BEAT, KEY, DURATION, skyAt, lampAt, SHORE, LANTERN_Y } from "./keeper/timeline";
import { skyState, Clouds, Lighthouse, Beach, Ocean, Spray, Rain, Village } from "./lighthouse/world";
import { Boat, Rocks, Rowboat } from "./keeper/world";
import { Sky, Lights, Label, Actor, LOOKS } from "./pisa/world";
import { Overlay } from "./keeper/overlay";

LOOKS.keeper = { skin: "#eab48a", shirt: "#1f3a5f", pants: "#2b2f36", shoes: "#1a1a1a", cap: "#16233b", hair: "#d6d6d6", mustache: true };

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
export const KEEPER_FPS = 30;
export const KEEPER_FRAMES = Math.ceil(DURATION * KEEPER_FPS);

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
  rocks: { text: "ROCKS", at: [24, 9, 2], to: [30, 1.2, -7], accent: "#ff4d3a" },
  light: { text: "A TINY LIGHT", at: [84, 12, -30], to: [96, 7, -40], accent: "#f59e0b" },
  rocks2: { text: "ROCKS", at: [36, 9, -16], to: [31, 1.6, -9], accent: "#ff4d3a" },
  bulb: { text: "SPARE BULB", at: [8, 36, 4], to: [1, LANTERN_Y, 0.5], accent: "#f59e0b" },
  rowboat: { text: "ROWBOAT", at: [2.5, 4.4, 15], to: [4.6, 0.9, 11], accent: "#3b82f6" },
};

function World({ t }) {
  const cam = cameraAt(t);
  const sky = skyState(t, skyAt);
  const { shot, start } = shotAt(t);
  const lamp = lampAt(t);
  const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  return (
    <>
      <CameraRig cam={cam} />
      <Post bloom={0.8} />
      <fog attach="fog" args={[sky.horizon.clone(), 60, 520]} />
      <Sky sky={sky} />
      <Lights sky={sky} />
      <hemisphereLight args={["#8fb0ff", "#1d2633", 0.55 + sky.flash * 1.5]} />
      <Clouds t={t} sky={sky} />
      <Beach t={t} shore={SHORE} />
      <Ocean t={t} storm={sky.storm} shore={SHORE} />
      <Village />
      <Rocks />
      <Boat t={t} storm={sky.storm} />
      <Rowboat glow={shot.rowGlow ? 0.9 * pulse : 0} />
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.6, 4.8, 1, 8]} />
        <meshStandardMaterial color="#c9c4b8" roughness={0.9} />
      </mesh>
      <group position={[0, 1, 0]}>
        <Lighthouse t={t} night={1} lamp={lamp} cut={!!shot.cut} stairGlow={shot.stairGlow ? 0.9 * pulse : 0} />
      </group>
      {lamp > 0.5 && <pointLight position={[0, LANTERN_Y, 0]} color="#ffd98a" intensity={60} distance={40} decay={1.6} />}
      {shot.spray && <Spray t={t} strength={1.2} shore={SHORE} z0={-6} />}
      <Rain t={t} at={cam.look} amount={sky.storm} />
      {(shot.labels || []).map(({ key, from }) => {
        const k = clamp01((t - from) / 0.3);
        return <Label key={key} {...LABELS[key]} k={k} camPos={cam.pos} />;
      })}
      {shot.cast.map((c) => (
        <Actor key={c.who} who={c.who} at={c.at} t={t} since={start} camPos={cam.pos} wave={c.wave || 0} emotion={c.emotion} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ sound design
const SFX = (() => {
  const ev = [];
  const add = (at, name, volume = 0.5) => ev.push({ at: Math.max(0, at), name, volume });
  const b = BEAT;
  for (const f of [0.35, 3.95, 12.05, 13.3, 29.1, 43.95, 51.3]) add(f - 0.05, "thunder", 0.5);
  for (let x = 0.2; x < DURATION - 1; x += 2.9) add(x, "wave", 0.28);
  add(0.02, "whoosh", 0.4);
  SHOTS.slice(1).forEach((s) => add(s.from - 0.12, "whoosh", 0.16));
  add(b.keeper.start + 0.1, "pop", 0.3);
  add(KEY.flickers, "hiss", 0.35);
  add(KEY.dies - 0.05, "boom", 0.55);
  add(KEY.sees, "pop", 0.4);
  add(b.boat.start + 0.2, "creak", 0.4);
  add(KEY.radio - 0.1, "thud", 0.45);
  add(KEY.phone - 0.1, "thud", 0.45);
  add(KEY.steps - 0.2, "pop", 0.35);
  for (let x = KEY.five - 0.15; x < b.cta.start; x += 0.42) add(x, "tick", 0.5);
  for (let x = b.time.start; x < b.cta.start; x += 0.75) { add(x, "thud", 0.35); add(x + 0.18, "thud", 0.25); }
  add(b.cta.start - 2.3, "riser", 0.35);
  add(KEY.a, "pop", 0.4);
  add(KEY.b, "pop", 0.4);
  add(KEY.what, "ding", 0.4);
  return ev;
})();

function whip(t) {
  let d = Infinity;
  for (const s of SHOTS.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

export const Keeper = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const w = whip(t);
  const musicVol = (f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 0.1, 0.1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1530" }}>
      <AbsoluteFill style={{ filter: `saturate(1.1) contrast(1.06)${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 10, 60] }}>
          <World t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay t={t} font={fontFamily} />
      <Audio src={staticFile("showcase/keeper/voice.mp3")} />
      <Audio src={staticFile("music/soft_piano.mp3")} volume={musicVol} />
      {SFX.map((e, i) => (
        <Sequence key={i} from={Math.round(e.at * fps)} layout="none">
          <Audio src={staticFile(`showcase/sfx/${e.name}.mp3`)} volume={e.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
