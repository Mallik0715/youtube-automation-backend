// Showcase short: "They Cut a Temple Into 1,000 Pieces" (Abu Simbel, 1964-1968) - hand-directed 3D explainer.
// Narration + word timings: scripts/showcase/tts.py remotion/showcase/abuScript.json assets/showcase/abu remotion/showcase/abuTiming.json
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { clamp01, ramp } from "./common/kit";
import { Post } from "./common/post";
import { cameraAt, shotAt, SHOTS, BEAT, KEY, DURATION, NEW, skyAt, hookCut, sawLines } from "./abu/timeline";
import { skyState, Clouds } from "./lighthouse/world";
import { Sky, Lights, Label, Actor } from "./pisa/world";
import { Terrain, Water, Dam, Temple, CliffCheeks, SawLines, Sparks, BlockPile, Crane, FlyingBlocks, Dome, Measure, Interior, groundH } from "./abu/world";
import { Overlay } from "./abu/overlay";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
export const ABU_FPS = 30;
export const ABU_FRAMES = Math.ceil(DURATION * ABU_FPS);

function CameraRig({ cam }) {
  const { camera, gl } = useThree();
  gl.localClippingEnabled = true;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.near = 0.3;
  camera.far = 2600;
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  return null;
}

const N = NEW;
const LABELS = {
  dam: { text: "NEW DAM", at: [150, 42, -350], to: [115, 26, -410], accent: "#3b82f6" },
  oldspot: { text: "OLD SPOT", at: [26, 30, 26], to: [4, 4, 10], accent: "#ff4d3a" },
  newspot: { text: "NEW SPOT", at: [N[0] + 40, N[1] + 55, 30], to: [N[0] + 4, N[1] + 20, 8], accent: "#22c55e" },
  temple: { text: "ABU SIMBEL", at: [22, 42, 14], to: [4, 30, 4], accent: "#f59e0b" },
  tonnes: { text: "NUMBERED BLOCKS", at: [10, 9, 26], to: [14, 4.4, 21], accent: "#ff4d3a" },
  cranes: { text: "CRANES", at: [-40, 80, 30], to: [-58, 54, 24], accent: "#f59e0b" },
  hill: { text: "MAN-MADE HILL", at: [N[0] - 50, N[1] + 70, 40], to: [N[0] - 50, N[1] + 34, 14], accent: "#22c55e" },
  higher: { text: "65 m HIGHER", at: [14, 40, 30], to: [0, 34, 30], accent: "#f59e0b" },
  back: { text: "200 m BACK", at: [-100, 82, 30], to: [-100, 65.5, 30], accent: "#f59e0b" },
};

function World({ t }) {
  const cam = cameraAt(t);
  const sky = skyState(t, skyAt);
  const { shot, start } = shotAt(t);
  const b = BEAT;
  const inside = !!shot.inside;
  const upK = shot.measure ? ramp(t, KEY.higher - 0.9, KEY.higher + 0.1) : 0;
  const backK = shot.measure ? ramp(t, KEY.back - 0.4, KEY.back + 0.6) : 0;
  const labels = [...(shot.labels || [])];
  if (shot.measure) labels.push({ key: "oldspot", from: BEAT.rebuild.start + 0.2 }, { key: "newspot", from: KEY.higher - 0.2 }, { key: "hill", from: KEY.hill - 0.2 });
  // cranes: two at work on the old site from the flash-forward / the cut until the move is done, one at the new site
  const working = hookCut(t) || (t >= b.saw.start && t < b.puzzle.start);
  const swing = Math.sin(t * 0.6) * 0.18;
  return (
    <>
      <CameraRig cam={cam} />
      <Post bloom={0.6} />
      <fog attach="fog" args={[sky.horizon.clone(), inside ? 60 : 260, inside ? 400 : 1500]} />
      <Sky sky={sky} />
      {inside ? (
        <>
          <ambientLight intensity={0.16} color="#ffd9a8" />
          <hemisphereLight args={["#ffd9a8", "#2b1a10", 0.22]} />
        </>
      ) : <Lights sky={sky} />}
      <Clouds t={t} sky={sky} />
      <Terrain />
      <Water t={t} />
      <Dam />
      {t < BEAT.rebuild.end && <CliffCheeks />}
      {t >= BEAT.lift.start && <CliffCheeks at={NEW} />}
      <Temple t={t} site="old" />
      <Temple t={t} site="new" />
      <SawLines t={t} />
      {shot.sparks && sawLines(t) > 0 && sawLines(t) < 1 && <Sparks t={t} at={[8, 11, -3]} />}
      <BlockPile t={t} />
      {working && <Crane at={[26, 0, -24]} yaw={-2.4 + swing} reach={20} drop={hookCut(t) ? 8 : 14} load={hookCut(t) ? 3 : null} />}
      {working && <Crane at={[30, 0, 46]} yaw={2.12 - swing} reach={21} drop={hookCut(t) ? 12 : 18} load={hookCut(t) ? 7 : null} />}
      {t >= b.lift.start && t < b.sun.start && <Crane at={[N[0] + 26, N[1], -26]} yaw={2.6 - swing} height={36} reach={22} drop={14} />}
      {t >= b.lift.start && t < b.puzzle.start && <Crane at={[-60, groundH(-60, 22), 22]} yaw={2.8 + swing} height={30} reach={16} drop={9} />}
      <FlyingBlocks t={t} />
      <Dome t={t} />
      {(inside || t > b.sun.start - 1) && <Interior t={t} />}
      {shot.measure && <Measure t={t} upK={upK} backK={backK} />}
      {labels.map(({ key, from }) => {
        const k = clamp01((t - from) / 0.3);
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
  add(0.1, "wave", 0.5);
  add(1.0, "rumble", 0.5);
  add(KEY.drown - 0.05, "boom", 0.5);
  SHOTS.slice(1).forEach((s) => add(s.from - 0.12, "whoosh", 0.18));
  add(b.cut.start + 0.15, "saw", 0.4);
  add(KEY.sawed + 0.1, "clank", 0.4);
  add(W1960() - 0.1, "pop", 0.4);
  add(KEY.dam + 0.1, "pop", 0.35);
  add(KEY.flood, "rumble", 0.45);
  add(KEY.simbel, "pop", 0.35);
  add(KEY.three - 0.1, "pop", 0.4);
  add(KEY.four - 0.1, "thud", 0.5);
  add(b.rising.start, "wave", 0.55);
  add(b.rising.start + 0.3, "rumble", 0.5);
  add(KEY.coming - 0.05, "pop", 0.4);
  add(b.world.start + 0.1, "ding", 0.4);
  add(KEY.y1964 - 0.1, "pop", 0.4);
  for (let i = 0; i < 3; i++) add(KEY.sliced + i * 1.2, "saw", 0.35);
  add(KEY.thousand - 0.1, "pop", 0.4);
  for (let i = 0; i < 4; i++) add(b.blocks.start + 0.2 + i * 0.8, "clank", 0.3);
  add(KEY.twenty - 0.1, "thud", 0.5);
  add(KEY.numbered - 0.1, "pop", 0.4);
  add(KEY.cranes, "creak", 0.45);
  add(b.lift.start + 1.6, "creak", 0.35);
  add(b.rebuild.start, "rumble", 0.4);
  add(KEY.higher - 0.4, "pop", 0.4);
  add(KEY.back - 0.3, "pop", 0.4);
  add(KEY.hill - 2.0, "riser", 0.4);
  add(KEY.hill - 0.05, "boom", 0.5);
  for (let i = 0; i < 3; i++) add(b.puzzle.start + 0.3 + i * 0.5, "clank", 0.3);
  add(KEY.shelf - 0.1, "ding", 0.45);
  add(KEY.twice - 0.1, "riser", 0.35);
  add(KEY.lights - 0.05, "ding", 0.5);
  add(b.cta.start, "pop", 0.45);
  add(KEY.moved, "pop", 0.35);
  add(KEY.drown2, "pop", 0.35);
  return ev;
})();
function W1960() { return BEAT.egypt.start + 0.5; }

function whip(t) {
  let d = Infinity;
  for (const s of SHOTS.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

export const Abu = () => {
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
      <Audio src={staticFile("showcase/abu/voice.mp3")} />
      <Audio src={staticFile("music/warm_lofi.mp3")} volume={musicVol} />
      {SFX.map((e, i) => (
        <Sequence key={i} from={Math.round(e.at * fps)} layout="none">
          <Audio src={staticFile(`showcase/sfx/${e.name}.mp3`)} volume={e.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
