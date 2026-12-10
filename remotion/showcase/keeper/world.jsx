// Story props for "The Last Keeper": the drifting fishing boat with its tiny light, the rocks, the rowboat.
import React, { useMemo } from "react";
import * as THREE from "three";
import { hash } from "../common/kit";
import { boatAt, ROCKS, SHORE } from "./timeline";

const M = {};
function mats() {
  if (M.hull) return M;
  M.hull = new THREE.MeshStandardMaterial({ color: "#c0392b", roughness: 0.6 });
  M.deck = new THREE.MeshStandardMaterial({ color: "#efe9dc", roughness: 0.7 });
  M.cabin = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.6 });
  M.window = new THREE.MeshStandardMaterial({ color: "#ffd98a", emissive: "#ffb347", emissiveIntensity: 1.6 });
  M.mast = new THREE.MeshStandardMaterial({ color: "#3a3a3a", roughness: 0.5, metalness: 0.4 });
  M.light = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.2), toneMapped: false });
  M.halo = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  M.rock = new THREE.MeshStandardMaterial({ color: "#4a4f57", roughness: 0.95, flatShading: true });
  M.wood = new THREE.MeshStandardMaterial({ color: "#8a5a32", roughness: 0.85 });
  M.woodDark = new THREE.MeshStandardMaterial({ color: "#5e3b1f", roughness: 0.9 });
  M.rope = new THREE.MeshStandardMaterial({ color: "#d8c49a", roughness: 1 });
  return M;
}

/** small fishing boat pitching in the waves; its mast light is what Elias sees */
export function Boat({ t, storm }) {
  const m = mats();
  const b = boatAt(t);
  if (!b) return null;
  const roll = Math.sin(t * 1.9) * 0.18 * (0.5 + storm);
  const pitch = Math.sin(t * 1.3 + 1) * 0.12 * (0.5 + storm);
  const bob = Math.sin(t * 1.6) * 0.5 * (0.5 + storm);
  return (
    <group position={[b.x, 0.4 + bob, b.z]} rotation={[0, b.heading, 0]}>
      <group rotation={[pitch, 0, roll]} scale={1.4}>
        <mesh position={[0, 0.35, 0]} material={m.hull} castShadow><boxGeometry args={[1.8, 0.9, 4.2]} /></mesh>
        <mesh position={[0, 0.35, 2.45]} rotation={[0, Math.PI / 4, 0]} material={m.hull} castShadow><boxGeometry args={[1.27, 0.9, 1.27]} /></mesh>
        <mesh position={[0, 0.82, 0]} material={m.deck}><boxGeometry args={[1.7, 0.06, 4.1]} /></mesh>
        <mesh position={[0, 1.4, -0.8]} material={m.cabin} castShadow><boxGeometry args={[1.4, 1.1, 1.6]} /></mesh>
        <mesh position={[0, 1.5, -0.01]} material={m.window}><boxGeometry args={[1.0, 0.4, 0.05]} /></mesh>
        <mesh position={[0, 1.98, -0.8]} material={m.mast}><boxGeometry args={[1.55, 0.08, 1.75]} /></mesh>
        <mesh position={[0, 2.9, 0.6]} material={m.mast}><cylinderGeometry args={[0.06, 0.06, 4, 8]} /></mesh>
        <mesh position={[0, 4.95, 0.6]} material={m.light}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
        <mesh position={[0, 4.95, 0.6]} material={m.halo}><sphereGeometry args={[1.0, 16, 12]} /></mesh>
      </group>
    </group>
  );
}

export function Rocks() {
  const m = mats();
  return ROCKS.map(([x, z, s], i) => (
    <mesh key={i} position={[x, s * 0.35 - 0.4, z]} rotation={[hash(i) * 3, hash(i + 1) * 3, hash(i + 2) * 3]} scale={[s, s * 0.85, s * 1.1]} material={m.rock} castShadow>
      <dodecahedronGeometry args={[1, 0]} />
    </mesh>
  ));
}

/** the old rowboat pulled up on the sand, tied to a post */
export function Rowboat({ glow = 0 }) {
  const m = mats();
  m.wood.emissive.set("#3b82f6");
  m.wood.emissiveIntensity = glow;
  return (
    <group position={[SHORE - 2.6, 0, 11]} rotation={[0, 0.5, 0.08]}>
      <mesh position={[0, 0.35, 0]} material={m.wood} castShadow><boxGeometry args={[1.5, 0.6, 3.4]} /></mesh>
      <mesh position={[0, 0.35, 1.95]} rotation={[0, Math.PI / 4, 0]} material={m.wood} castShadow><boxGeometry args={[1.06, 0.6, 1.06]} /></mesh>
      <mesh position={[0, 0.5, 0]} material={m.woodDark}><boxGeometry args={[1.2, 0.4, 3.1]} /></mesh>
      <mesh position={[0, 0.66, 0.2]} material={m.wood}><boxGeometry args={[1.3, 0.08, 0.4]} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.45, 0.72, -0.4]} rotation={[0, 0, s * 0.25]} material={m.wood}><boxGeometry args={[0.08, 0.08, 2.6]} /></mesh>
      ))}
      <mesh position={[-2.2, 0.6, -1.6]} material={m.woodDark} castShadow><cylinderGeometry args={[0.12, 0.14, 1.2, 8]} /></mesh>
      <mesh position={[-1.15, 0.5, -1.1]} rotation={[0, 0.9, Math.PI / 2.2]} material={m.rope}><cylinderGeometry args={[0.03, 0.03, 2.4, 6]} /></mesh>
    </group>
  );
}
