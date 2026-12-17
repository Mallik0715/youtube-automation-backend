// Shared shell for the hand-directed showcase shorts made from a single folder (remotion/showcase/<id>/):
// canvas + camera rig + whip-blur cuts + narration/music/sfx. Each video passes its own World + Overlay.
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadFont } from "@remotion/google-fonts/Montserrat";

export const { fontFamily: SHOW_FONT } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
export const SHOW_FPS = 30;

export function CameraRig({ cam, near = 0.3, far = 2600 }) {
  const { camera, gl } = useThree();
  gl.localClippingEnabled = true;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.near = near;
  camera.far = far;
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  return null;
}

/** blur + zoom punch on every cut */
export function whip(t, shots) {
  let d = Infinity;
  for (const s of shots.slice(1)) d = Math.min(d, Math.abs(t - s.from));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

/** sound-design helper: returns [{at, name, volume}] */
export function sfxList(fn) {
  const ev = [];
  fn((at, name, volume = 0.5) => ev.push({ at: Math.max(0, at), name, volume }));
  return ev;
}

/**
 * id: asset folder under assets/showcase; World({t}) renders inside the canvas; Overlay({t, font}) on top.
 * cuts: shot list (for whip blur + cut whooshes), sfx: from sfxList
 */
export function makeShow({ id, World, Overlay, shots, sfx, bg = "#8ec9ff", music = 0.1, grade = "saturate(1.12) contrast(1.05)" }) {
  const cutSfx = shots.slice(1).map((s) => ({ at: Math.max(0, s.from - 0.12), name: "whoosh", volume: 0.16 }));
  const all = [...cutSfx, ...sfx];
  return function Show() {
    const frame = useCurrentFrame();
    const { fps, width, height, durationInFrames } = useVideoConfig();
    const t = frame / fps;
    const w = whip(t, shots);
    const musicVol = (f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, music, music, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <AbsoluteFill style={{ backgroundColor: bg }}>
        <AbsoluteFill style={{ filter: `${grade}${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` }}>
          <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 10, 60] }}>
            <World t={t} />
          </ThreeCanvas>
        </AbsoluteFill>
        <Overlay t={t} font={SHOW_FONT} />
        <Audio src={staticFile(`showcase/${id}/voice.mp3`)} />
        {music > 0 && <Audio src={staticFile("music/warm_lofi.mp3")} volume={musicVol} />}
        {all.map((e, i) => (
          <Sequence key={i} from={Math.round(e.at * fps)} layout="none">
            <Audio src={staticFile(`showcase/sfx/${e.name}.mp3`)} volume={e.volume} />
          </Sequence>
        ))}
      </AbsoluteFill>
    );
  };
}
