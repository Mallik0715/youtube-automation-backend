// The object library for the automatic showcase videos (remotion/auto/AutoShort.jsx). Every object is
// built from simple shapes in flat colours, so the showcase Post pass (ink outlines + bloom) gives it the
// same hand-made cartoon look as the Pisa / Lighthouse / Abu shorts. Each kind is drawn standing on y = 0
// at the origin; its real size in metres-ish units is in SIZE (used for layout and camera framing).
// The director (services/autoDirectorService.js) can only use the kinds listed in KINDS.
import React, { useMemo } from "react";
import * as THREE from "three";
import { SIZE } from "./plan";

// ------------------------------------------------------------------ materials (cached per colour)
const MAT = new Map();
export function mat(color, { emissive = null, glow = 0, rough = 0.78, metal = 0, transparent = false, opacity = 1 } = {}) {
  const key = `${color}|${emissive}|${glow}|${rough}|${metal}|${opacity}`;
  if (!MAT.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, transparent: transparent || opacity < 1, opacity });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = glow; }
    MAT.set(key, m);
  }
  return MAT.get(key);
}
const basic = (color, opacity = 1) => {
  const key = `basic|${color}|${opacity}`;
  if (!MAT.has(key)) MAT.set(key, new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  return MAT.get(key);
};

const shade = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();

// canvas texture with text (screens, signs, crates)
const TEX = new Map();
export function textTex(text, { bg = "#ffffff", fg = "#16131f", w = 512, h = 256, font = 900 } = {}) {
  const key = `${text}|${bg}|${fg}|${w}|${h}`;
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = h * 0.55;
  const s = String(text || "").toUpperCase();
  do { g.font = `${font} ${size}px Montserrat, Arial, sans-serif`; size -= 4; } while (g.measureText(s).width > w * 0.88 && size > 12);
  g.fillText(s, w / 2, h / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  TEX.set(key, t);
  return t;
}
const texMat = (text, opts) => {
  const key = `tex|${text}|${JSON.stringify(opts || {})}`;
  if (!MAT.has(key)) MAT.set(key, new THREE.MeshBasicMaterial({ map: textTex(text, opts), toneMapped: false }));
  return MAT.get(key);
};

// windows painted on a facade
function windowsTex(cols, rows, wall, lit = 0) {
  const key = `win|${cols}|${rows}|${wall}|${lit}`;
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = wall;
  g.fillRect(0, 0, 256, 512);
  const cw = 256 / cols, rh = 512 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = lit && ((i * 7 + j * 13) % 5 < 3);
    g.fillStyle = on ? "#ffd98a" : "#2c3e57";
    g.fillRect(i * cw + cw * 0.22, j * rh + rh * 0.2, cw * 0.56, rh * 0.55);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  TEX.set(key, t);
  return t;
}
const winMat = (cols, rows, wall, lit) => {
  const key = `winm|${cols}|${rows}|${wall}|${lit}`;
  if (!MAT.has(key)) MAT.set(key, new THREE.MeshStandardMaterial({ map: windowsTex(cols, rows, wall, lit), roughness: 0.8, emissive: lit ? "#ffcf70" : "#000000", emissiveMap: lit ? windowsTex(cols, rows, "#000000", lit) : null, emissiveIntensity: lit ? 0.9 : 0 }));
  return MAT.get(key);
};

// ------------------------------------------------------------------ small helpers
const Box = ({ s, p = [0, 0, 0], c, r = [0, 0, 0], m }) => (
  <mesh position={p} rotation={r} material={m || mat(c)} castShadow receiveShadow>
    <boxGeometry args={s} />
  </mesh>
);
const Cyl = ({ rt, rb = rt, h, p = [0, 0, 0], c, seg = 24, r = [0, 0, 0], m }) => (
  <mesh position={p} rotation={r} material={m || mat(c)} castShadow receiveShadow>
    <cylinderGeometry args={[rt, rb, h, seg]} />
  </mesh>
);
const Ball = ({ rad, p = [0, 0, 0], c, s = [1, 1, 1], m }) => (
  <mesh position={p} scale={s} material={m || mat(c)} castShadow>
    <sphereGeometry args={[rad, 20, 14]} />
  </mesh>
);
const Cone = ({ rad, h, p = [0, 0, 0], c, seg = 24, r = [0, 0, 0] }) => (
  <mesh position={p} rotation={r} material={mat(c)} castShadow>
    <coneGeometry args={[rad, h, seg]} />
  </mesh>
);

// ------------------------------------------------------------------ the kinds
// Each: ({ color, text, night }) => JSX. Default colours keep things bright and readable.
const K = {};

K.house = ({ color = "#f2d7a6" }) => (
  <group>
    <Box s={[7, 4.5, 6]} p={[0, 2.25, 0]} c={color} />
    <mesh position={[0, 5.9, 0]} rotation={[0, Math.PI / 4, 0]} material={mat("#c4462f")} castShadow>
      <coneGeometry args={[5.6, 2.9, 4]} />
    </mesh>
    <Box s={[1.3, 2.4, 0.2]} p={[0, 1.2, 3.02]} c="#7a4a2a" />
    <Box s={[1.4, 1.2, 0.2]} p={[-2.2, 2.8, 3.02]} c="#9fd3ff" />
    <Box s={[1.4, 1.2, 0.2]} p={[2.2, 2.8, 3.02]} c="#9fd3ff" />
  </group>
);

K.building = ({ color = "#d9c8a9", night }) => (
  <group>
    <mesh position={[0, 12, 0]} material={winMat(5, 9, color, night ? 1 : 0)} castShadow receiveShadow><boxGeometry args={[11, 24, 11]} /></mesh>
    <Box s={[11.6, 0.8, 11.6]} p={[0, 24.4, 0]} c={shade(color, 0.8)} />
  </group>
);

K.skyscraper = ({ color = "#9fb8d6", night }) => (
  <group>
    <mesh position={[0, 30, 0]} material={winMat(6, 20, color, night ? 1 : 0)} castShadow receiveShadow><boxGeometry args={[13, 60, 13]} /></mesh>
    <Box s={[9, 6, 9]} p={[0, 63, 0]} c={shade(color, 0.85)} />
    <Cyl rt={0.25} h={8} p={[0, 70, 0]} c="#cfd6df" />
  </group>
);

K.tower = ({ color = "#e8e1d0" }) => (
  <group>
    <Cyl rt={3.2} rb={3.8} h={30} p={[0, 15, 0]} c={color} seg={28} />
    {[6, 12, 18, 24].map((y) => <Cyl key={y} rt={3.9 - y * 0.02} h={0.6} p={[0, y, 0]} c={shade(color, 0.82)} seg={28} />)}
    <Cyl rt={3.6} h={1} p={[0, 30.5, 0]} c={shade(color, 0.75)} seg={28} />
    <Cone rad={3.2} h={4} p={[0, 33, 0]} c="#b8382c" seg={28} />
  </group>
);

K.lighthouse = ({ color = "#ffffff", night }) => (
  <group>
    <Cyl rt={2.4} rb={3.4} h={26} p={[0, 13, 0]} c={color} seg={28} />
    {[4, 12, 20].map((y) => <Cyl key={y} rt={3.4 - y * 0.04} rb={3.42 - y * 0.04} h={3} p={[0, y, 0]} c="#c8302c" seg={28} />)}
    <Cyl rt={3} h={0.6} p={[0, 26.3, 0]} c="#2a2a30" seg={28} />
    <mesh position={[0, 28, 0]} material={mat("#fff6c4", { emissive: "#ffe27a", glow: night ? 4 : 1.2 })}><cylinderGeometry args={[1.6, 1.6, 2.8, 16]} /></mesh>
    <Cone rad={2.2} h={2.2} p={[0, 30.5, 0]} c="#2a2a30" />
  </group>
);

K.temple = ({ color = "#c98f55" }) => (
  <group>
    <Box s={[34, 2, 18]} p={[0, 1, 0]} c={shade(color, 0.9)} />
    <Box s={[30, 1.2, 15]} p={[0, 2.6, 0]} c={color} />
    {Array.from({ length: 8 }, (_, i) => <Cyl key={i} rt={0.9} h={11} p={[-12.25 + i * 3.5, 8.7, 6]} c="#f1e3c4" seg={16} />)}
    <Box s={[30, 1.4, 15]} p={[0, 14.9, 0]} c={color} />
    <mesh position={[0, 17.2, 0]} rotation={[0, 0, 0]} material={mat(shade(color, 0.95))} castShadow>
      <cylinderGeometry args={[0.01, 9.5, 3.2, 3, 1, false, Math.PI / 2]} />
    </mesh>
    <Box s={[26, 11, 10]} p={[0, 8.7, -1.5]} c={shade(color, 0.8)} />
  </group>
);

K.pyramid = ({ color = "#e0bf7c" }) => (
  <mesh position={[0, 14, 0]} rotation={[0, Math.PI / 4, 0]} material={mat(color)} castShadow receiveShadow>
    <coneGeometry args={[28, 28, 4]} />
  </mesh>
);

K.statue = ({ color = "#c8925a" }) => (
  // a seated colossus: plinth, legs, hands on knees, torso, face and a striped royal headdress
  <group>
    <Box s={[6, 2.4, 7]} p={[0, 1.2, 0]} c={shade(color, 0.8)} />
    <Box s={[4.6, 3.6, 3.4]} p={[0, 4.2, -1.6]} c={color} />
    <Box s={[1.9, 1.6, 4.2]} p={[-1.15, 4.4, 1.6]} c={color} />
    <Box s={[1.9, 1.6, 4.2]} p={[1.15, 4.4, 1.6]} c={color} />
    <Box s={[1.6, 3.4, 1.6]} p={[-1.15, 2.6, 3]} c={shade(color, 0.95)} />
    <Box s={[1.6, 3.4, 1.6]} p={[1.15, 2.6, 3]} c={shade(color, 0.95)} />
    <mesh position={[0, 8.6, -1.4]} material={mat(color)} castShadow><cylinderGeometry args={[1.5, 2.3, 5.4, 4]} /></mesh>
    <Box s={[0.9, 3.2, 0.9]} p={[-2.2, 7.4, -0.6]} c={shade(color, 0.92)} />
    <Box s={[0.9, 3.2, 0.9]} p={[2.2, 7.4, -0.6]} c={shade(color, 0.92)} />
    <mesh position={[0, 12.6, -1.3]} material={mat("#2f5fb0")} castShadow><cylinderGeometry args={[1.2, 2.5, 3.6, 4]} /></mesh>
    {[-0.9, 0, 0.9].map((y) => <mesh key={y} position={[0, 12.6 + y, -1.3]} material={mat("#e8c24a")}><cylinderGeometry args={[1.22 + (0.9 - y) * 0.36, 1.22 + (0.9 - y) * 0.36 + 0.02, 0.28, 4]} /></mesh>)}
    <Box s={[1.9, 2.4, 1.6]} p={[0, 12.7, -0.4]} c={color} />
    <Box s={[0.35, 0.8, 0.5]} p={[0, 12.6, 0.55]} c={shade(color, 0.9)} />
    <Box s={[0.45, 0.16, 0.1]} p={[-0.45, 13.25, 0.42]} c="#1d1b26" />
    <Box s={[0.45, 0.16, 0.1]} p={[0.45, 13.25, 0.42]} c="#1d1b26" />
    <Box s={[0.5, 1.1, 0.4]} p={[0, 11.2, -0.1]} c="#2f5fb0" />
    <Cyl rt={0.75} rb={0.95} h={1.4} p={[0, 15, -1.3]} c="#e9e2d2" seg={14} />
  </group>
);

K.dam = ({ color = "#c9c4b8" }) => (
  <group>
    <mesh position={[0, 9, 0]} material={mat(color)} castShadow receiveShadow>
      <boxGeometry args={[80, 18, 7]} />
    </mesh>
    <Box s={[80, 1.2, 9]} p={[0, 18.4, 0]} c={shade(color, 0.8)} />
    {[-24, -8, 8, 24].map((x) => <Box key={x} s={[3, 14, 0.4]} p={[x, 9, 3.6]} c={shade(color, 0.7)} />)}
  </group>
);

K.wall = ({ color = "#b9a587" }) => (
  <group>
    <Box s={[40, 7, 2.5]} p={[0, 3.5, 0]} c={color} />
    {Array.from({ length: 10 }, (_, i) => <Box key={i} s={[2, 1.4, 2.6]} p={[-18 + i * 4, 7.7, 0]} c={shade(color, 0.9)} />)}
  </group>
);

K.bridge = ({ color = "#c8452f" }) => (
  <group>
    <Box s={[70, 1.4, 7]} p={[0, 10, 0]} c="#5b5f68" />
    {[-22, 22].map((x) => (
      <group key={x}>
        <Box s={[2.4, 30, 2.4]} p={[x, 15, 3]} c={color} />
        <Box s={[2.4, 30, 2.4]} p={[x, 15, -3]} c={color} />
        <Box s={[2.4, 2, 8]} p={[x, 28, 0]} c={color} />
      </group>
    ))}
    {[-30, 0, 30].map((x) => <Box key={x} s={[3, 10, 3]} p={[x, 5, 0]} c="#8a8f99" />)}
  </group>
);

K.castle = ({ color = "#bdb4a3" }) => (
  <group>
    <Box s={[20, 10, 16]} p={[0, 5, 0]} c={color} />
    {[[-10, -8], [10, -8], [-10, 8], [10, 8]].map(([x, z], i) => (
      <group key={i}>
        <Cyl rt={2.6} h={15} p={[x, 7.5, z]} c={shade(color, 0.92)} seg={16} />
        <Cone rad={3.1} h={5} p={[x, 17.5, z]} c="#3c5aa8" seg={16} />
      </group>
    ))}
    <Box s={[4, 6, 0.3]} p={[0, 3, 8.05]} c="#4a3220" />
  </group>
);

K.dome = ({ color = "#e9e2d2" }) => (
  <group>
    <Cyl rt={10} h={10} p={[0, 5, 0]} c={color} seg={32} />
    <mesh position={[0, 10, 0]} material={mat("#7fa7c9")} castShadow><sphereGeometry args={[9.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <Cyl rt={0.4} h={4} p={[0, 21, 0]} c="#d4af37" />
  </group>
);

K.factory = ({ color = "#9c8b7a" }) => (
  <group>
    <Box s={[22, 9, 14]} p={[0, 4.5, 0]} c={color} />
    {[-7, 0, 7].map((x) => <mesh key={x} position={[x, 10.5, 0]} rotation={[0, 0, 0]} material={mat(shade(color, 0.8))} castShadow><boxGeometry args={[6.5, 3, 14]} /></mesh>)}
    <Cyl rt={1.4} rb={1.8} h={16} p={[8, 8, -4]} c="#7b4a3a" seg={16} />
  </group>
);

K.tank = ({ color = "#cfd5dc" }) => (
  <group>
    <Cyl rt={7} h={14} p={[0, 7, 0]} c={color} seg={32} />
    <mesh position={[0, 14, 0]} material={mat(shade(color, 0.9))} castShadow><sphereGeometry args={[7, 32, 12, 0, Math.PI * 2, 0, 0.6]} /></mesh>
  </group>
);

K.ship = ({ color = "#2f4f7f" }) => (
  <group>
    <mesh position={[0, 2.5, 0]} material={mat(color)} castShadow><boxGeometry args={[30, 5, 8]} /></mesh>
    <mesh position={[15.8, 2.5, 0]} rotation={[0, 0, 0]} material={mat(color)} castShadow><cylinderGeometry args={[4, 4, 5, 3, 1, false, -Math.PI / 6, Math.PI / 3 * 2]} /></mesh>
    <Box s={[30.2, 1, 8.2]} p={[0, 0.6, 0]} c="#b8382c" />
    <Box s={[9, 4, 6.5]} p={[-6, 7, 0]} c="#f4f1ea" />
    <Box s={[5, 2.5, 5]} p={[-6, 10.2, 0]} c="#f4f1ea" />
    <Cyl rt={1.2} h={5} p={[-1, 9.5, 0]} c="#e8b23a" seg={16} />
  </group>
);

K.boat = ({ color = "#c8732f" }) => (
  <group>
    <mesh position={[0, 0.7, 0]} scale={[1, 0.45, 0.45]} material={mat(color)} castShadow><sphereGeometry args={[3.2, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
    <Box s={[6, 0.25, 2.6]} p={[0, 0.75, 0]} c={shade(color, 1.2)} />
  </group>
);

K.car = ({ color = "#e23c3c" }) => (
  <group>
    <Box s={[4.4, 1.1, 2]} p={[0, 0.9, 0]} c={color} />
    <Box s={[2.4, 0.9, 1.8]} p={[-0.3, 1.9, 0]} c={shade(color, 0.92)} />
    <Box s={[2.42, 0.6, 1.82]} p={[-0.3, 1.95, 0]} c="#a9d4ff" />
    {[[-1.4, 1], [1.4, 1], [-1.4, -1], [1.4, -1]].map(([x, z], i) => <Cyl key={i} rt={0.45} h={0.35} p={[x, 0.45, z]} r={[Math.PI / 2, 0, 0]} c="#1b1b1f" seg={14} />)}
  </group>
);

K.truck = ({ color = "#f2a93b" }) => (
  <group>
    <Box s={[2.6, 2.6, 2.4]} p={[3.6, 1.8, 0]} c={color} />
    <Box s={[6, 3, 2.6]} p={[-0.8, 2, 0]} c="#e9e6df" />
    {[-3, -1, 3.6].map((x, i) => [1.2, -1.2].map((z) => <Cyl key={`${i}${z}`} rt={0.55} h={0.4} p={[x, 0.55, z]} r={[Math.PI / 2, 0, 0]} c="#1b1b1f" seg={14} />))}
  </group>
);

K.train = ({ color = "#2e7d4f" }) => (
  <group>
    {[0, 1, 2].map((i) => (
      <group key={i} position={[-i * 9.4, 0, 0]}>
        <Box s={[9, 3.4, 3]} p={[0, 2.4, 0]} c={i === 0 ? color : shade(color, 0.85)} />
        <Box s={[7.5, 0.9, 3.05]} p={[0, 3, 0]} c="#cfe8ff" />
      </group>
    ))}
    <Box s={[30, 0.3, 4]} p={[-9.4, 0.15, 0]} c="#6b5a4a" />
  </group>
);

K.plane = ({ color = "#f0f2f5" }) => (
  <group position={[0, 3, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} material={mat(color)} castShadow><capsuleGeometry args={[1.4, 14, 6, 16]} /></mesh>
    <Box s={[4, 0.3, 20]} p={[0.5, 0, 0]} c={color} />
    <Box s={[2.2, 3.4, 0.3]} p={[-7, 1.8, 0]} c="#c8302c" />
    <Box s={[2, 0.25, 7]} p={[-7, 0.4, 0]} c={color} />
  </group>
);

K.rocket = ({ color = "#f2f2f2" }) => (
  <group>
    <Cyl rt={2} h={22} p={[0, 13, 0]} c={color} seg={24} />
    <Cone rad={2} h={5} p={[0, 26.5, 0]} c="#c8302c" />
    {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.3, 4, 2.6]} p={[Math.sin(i * Math.PI / 2) * 2.6, 3.5, Math.cos(i * Math.PI / 2) * 2.6]} r={[0, i * Math.PI / 2, 0]} c="#c8302c" />)}
    <Cyl rt={1.4} rb={1.8} h={2} p={[0, 1, 0]} c="#3a3a40" seg={16} />
  </group>
);

K.crane = ({ color = "#f2b632" }) => (
  <group>
    <Box s={[1.6, 34, 1.6]} p={[0, 17, 0]} c={color} />
    <Box s={[26, 1.4, 1.4]} p={[7, 34, 0]} c={color} />
    <Box s={[3, 3, 3]} p={[-5, 33, 0]} c="#7b7f88" />
    <Box s={[0.15, 12, 0.15]} p={[16, 28, 0]} c="#2a2a2a" />
    <Box s={[2, 2, 2]} p={[16, 21.5, 0]} c="#c8a27a" />
  </group>
);

K.block = ({ color = "#d8b47a", text }) => (
  <group>
    <Box s={[2.4, 2.4, 2.4]} p={[0, 1.2, 0]} c={color} />
    {text && <mesh position={[0, 1.4, 1.21]} material={texMat(text, { bg: color, w: 256, h: 128 })}><planeGeometry args={[2, 1]} /></mesh>}
  </group>
);

K.crate = ({ color = "#b07a45", text }) => (
  <group>
    <Box s={[2, 2, 2]} p={[0, 1, 0]} c={color} />
    <Box s={[2.05, 0.25, 2.05]} p={[0, 1.6, 0]} c={shade(color, 0.75)} />
    <Box s={[2.05, 0.25, 2.05]} p={[0, 0.4, 0]} c={shade(color, 0.75)} />
    {text && <mesh position={[0, 1, 1.03]} material={texMat(text, { bg: shade(color, 1.15), w: 256, h: 128 })}><planeGeometry args={[1.7, 0.8]} /></mesh>}
  </group>
);

K.money = () => (
  <group>
    {Array.from({ length: 9 }, (_, i) => (
      <group key={i} position={[(i % 3 - 1) * 1.7, 0, (Math.floor(i / 3) - 1) * 0.95]}>
        {Array.from({ length: 2 + ((i * 5) % 3) }, (_, j) => <Box key={j} s={[1.6, 0.32, 0.8]} p={[0, 0.17 + j * 0.34, 0]} c={j % 2 ? "#5fae5a" : "#6cc463"} />)}
      </group>
    ))}
  </group>
);

K.gold = () => (
  <group>
    {Array.from({ length: 10 }, (_, i) => {
      const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3;
      const idx = [0, 4, 7, 9][row];
      const n = 4 - row;
      return <Box key={i} s={[1.5, 0.6, 0.8]} p={[(i - idx - (n - 1) / 2) * 1.6, 0.3 + row * 0.6, 0]} m={mat("#f2c53d", { metal: 0.7, rough: 0.3 })} />;
    })}
  </group>
);

K.bag = ({ color = "#3a3f5c" }) => (
  // a duffel bag: a horizontal capsule with a zip, two straps and carry handles, so it never reads as a ball
  <group>
    <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} material={mat(color)} castShadow><capsuleGeometry args={[0.9, 1.5, 6, 16]} /></mesh>
    <mesh position={[0, 1.83, 0]} scale={[1, 0.25, 1]} material={mat("#d9b23a", { metal: 0.4, rough: 0.4 })}><boxGeometry args={[2.3, 0.2, 0.16]} /></mesh>
    {[-0.55, 0.55].map((x) => (
      <group key={x}>
        <mesh position={[x, 0.95, 0]} rotation={[0, Math.PI / 2, 0]} material={mat(shade(color, 0.6))}><torusGeometry args={[0.93, 0.07, 6, 24]} /></mesh>
        <mesh position={[x, 1.85, 0]} material={mat(shade(color, 0.6))}><torusGeometry args={[0.42, 0.08, 6, 16, Math.PI]} /></mesh>
      </group>
    ))}
  </group>
);

K.tree = ({ color = "#4f9a3c" }) => (
  <group>
    <Cyl rt={0.45} rb={0.6} h={3} p={[0, 1.5, 0]} c="#7a5230" seg={10} />
    <Ball rad={2.4} p={[0, 4.4, 0]} c={color} />
    <Ball rad={1.7} p={[1.2, 5.6, 0.4]} c={shade(color, 1.1)} />
  </group>
);

K.forest = ({ color = "#4f9a3c" }) => (
  <group>
    {Array.from({ length: 14 }, (_, i) => {
      const a = i * 2.39, r = 3 + (i % 5) * 3.2;
      return (
        <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} scale={0.8 + (i % 3) * 0.2}>
          <Cyl rt={0.4} h={2.5} p={[0, 1.25, 0]} c="#6d4a2b" seg={8} />
          <Cone rad={2} h={5.5} p={[0, 5, 0]} c={i % 2 ? color : shade(color, 0.85)} seg={10} />
        </group>
      );
    })}
  </group>
);

K.rock = ({ color = "#8b8580" }) => (
  <mesh position={[0, 1.4, 0]} scale={[1.4, 1, 1.1]} material={mat(color)} castShadow receiveShadow><dodecahedronGeometry args={[2, 0]} /></mesh>
);

K.mountain = ({ color = "#8a8f7c" }) => (
  <group>
    <Cone rad={40} h={45} p={[0, 22.5, 0]} c={color} seg={7} />
    <Cone rad={13} h={14} p={[0, 38.5, 0]} c="#f4f6fa" seg={7} />
    <Cone rad={26} h={28} p={[24, 14, 10]} c={shade(color, 0.9)} seg={6} />
  </group>
);

K.volcano = ({ color = "#6e5a4e" }) => (
  <group>
    <Cyl rt={8} rb={38} h={32} p={[0, 16, 0]} c={color} seg={10} />
    <mesh position={[0, 32.1, 0]} rotation={[-Math.PI / 2, 0, 0]} material={basic("#ff6a1a")}><circleGeometry args={[7, 20]} /></mesh>
  </group>
);

K.iceberg = () => (
  <group>
    <mesh position={[0, 4, 0]} scale={[1.6, 1, 1.2]} material={mat("#e9f6ff", { rough: 0.4 })} castShadow><dodecahedronGeometry args={[7, 0]} /></mesh>
    <mesh position={[3, 9, 1]} material={mat("#f6fbff", { rough: 0.4 })} castShadow><coneGeometry args={[4, 9, 5]} /></mesh>
  </group>
);

K.island = ({ color = "#e6cf8f" }) => (
  <group>
    <Cyl rt={14} rb={17} h={2.4} p={[0, 0.2, 0]} c={color} seg={24} />
    <Ball rad={6} p={[0, 1, 0]} c="#5aa64a" s={[1.6, 0.5, 1.4]} />
    <group position={[4, 1, -2]}><Cyl rt={0.4} h={7} p={[0, 3.5, 0]} c="#8a5a33" seg={8} /><Ball rad={2} p={[0, 7.2, 0]} c="#3f9a3a" s={[1.4, 0.5, 1.4]} /></group>
  </group>
);

K.sign = ({ text = "", color = "#ffffff" }) => (
  <group>
    <Cyl rt={0.18} h={4} p={[-2.4, 2, 0]} c="#5a5f68" seg={8} />
    <Cyl rt={0.18} h={4} p={[2.4, 2, 0]} c="#5a5f68" seg={8} />
    <Box s={[6.2, 2.6, 0.3]} p={[0, 4.4, 0]} c="#16131f" />
    <mesh position={[0, 4.4, 0.24]} material={texMat(text, { bg: color })}><planeGeometry args={[5.8, 2.2]} /></mesh>
  </group>
);

K.screen = ({ text = "", color = "#1d2b44" }) => (
  <group>
    <Box s={[6.6, 4, 0.4]} p={[0, 4, 0]} c="#16131f" />
    <mesh position={[0, 4, 0.3]} material={texMat(text, { bg: color, fg: "#7dffb2" })}><planeGeometry args={[6.1, 3.5]} /></mesh>
    <Cyl rt={0.25} h={2} p={[0, 1, 0]} c="#3a3a40" seg={8} />
    <Box s={[2.6, 0.2, 1.4]} p={[0, 0.1, 0]} c="#3a3a40" />
  </group>
);

K.phone = ({ text = "", color = "#1d2b44" }) => (
  <group rotation={[-0.35, 0, 0]} position={[0, 1.2, 0]}>
    <Box s={[1.4, 2.8, 0.18]} p={[0, 0, 0]} c="#16131f" />
    <mesh position={[0, 0, 0.1]} material={texMat(text || " ", { bg: color, fg: "#ffffff", w: 256, h: 512 })}><planeGeometry args={[1.25, 2.55]} /></mesh>
  </group>
);

K.flag = ({ color = "#c8302c" }) => (
  <group>
    <Cyl rt={0.12} h={9} p={[0, 4.5, 0]} c="#d8d8d8" seg={8} />
    <Box s={[3.6, 2.2, 0.08]} p={[1.85, 7.8, 0]} c={color} />
  </group>
);

K.clock = ({ color = "#f4efe4" }) => (
  <group position={[0, 4, 0]}>
    <Cyl rt={3} h={0.6} r={[Math.PI / 2, 0, 0]} c="#3a2a18" seg={32} />
    <Cyl rt={2.7} h={0.62} r={[Math.PI / 2, 0, 0]} c={color} seg={32} />
    <Box s={[0.22, 1.9, 0.1]} p={[0, 0.8, 0.36]} c="#16131f" />
    <Box s={[1.5, 0.22, 0.1]} p={[0.6, 0, 0.38]} c="#16131f" />
  </group>
);

K.barrel = ({ color = "#2c6aa8" }) => (
  <group>
    <Cyl rt={1} h={2.8} p={[0, 1.4, 0]} c={color} seg={18} />
    {[0.5, 2.3].map((y) => <Cyl key={y} rt={1.03} h={0.18} p={[0, y, 0]} c={shade(color, 0.7)} seg={18} />)}
  </group>
);

K.table = ({ color = "#9a6a3e" }) => (
  <group>
    <Box s={[4, 0.3, 2.4]} p={[0, 1.6, 0]} c={color} />
    {[[-1.8, -1], [1.8, -1], [-1.8, 1], [1.8, 1]].map(([x, z], i) => <Box key={i} s={[0.22, 1.5, 0.22]} p={[x, 0.75, z]} c={shade(color, 0.8)} />)}
  </group>
);

K.bed = ({ color = "#5b7fbf" }) => (
  <group>
    <Box s={[3.4, 0.9, 5.4]} p={[0, 0.45, 0]} c="#8a5d3b" />
    <Box s={[3.2, 0.5, 5]} p={[0, 1.15, 0]} c="#f4f1ea" />
    <Box s={[3.25, 0.55, 3.2]} p={[0, 1.25, 0.9]} c={color} />
    <Box s={[1.6, 0.4, 0.9]} p={[0, 1.55, -1.9]} c="#ffffff" />
    <Box s={[3.4, 2.2, 0.3]} p={[0, 1.1, -2.7]} c="#8a5d3b" />
  </group>
);

K.sofa = ({ color = "#c8573f" }) => (
  <group>
    <Box s={[5, 1, 2.2]} p={[0, 0.7, 0]} c={color} />
    <Box s={[5, 1.8, 0.6]} p={[0, 1.6, -0.8]} c={shade(color, 0.9)} />
    <Box s={[0.6, 1.4, 2.2]} p={[-2.5, 1.1, 0]} c={shade(color, 0.9)} />
    <Box s={[0.6, 1.4, 2.2]} p={[2.5, 1.1, 0]} c={shade(color, 0.9)} />
  </group>
);

K.door = ({ color = "#7a4a2a" }) => (
  <group>
    <Box s={[2.6, 5, 0.3]} p={[0, 2.5, 0]} c={color} />
    <Box s={[3.1, 5.4, 0.25]} p={[0, 2.7, -0.05]} c="#e9e2d2" />
    <Ball rad={0.14} p={[0.9, 2.4, 0.2]} c="#d4af37" />
  </group>
);

K.fire = ({ color = "#ff7a1a" }) => (
  <group>
    <mesh position={[0, 2, 0]} material={basic(color)}><coneGeometry args={[1.6, 4, 10]} /></mesh>
    <mesh position={[0.5, 1.4, 0.3]} material={basic("#ffd60a")}><coneGeometry args={[0.9, 2.6, 10]} /></mesh>
  </group>
);

K.planet = ({ color = "#3f7fd6" }) => (
  <group position={[0, 14, 0]}>
    <Ball rad={12} c={color} />
    <Ball rad={4} p={[5, 6, 9]} c="#5aa64a" s={[1.5, 0.6, 0.4]} />
    <Ball rad={4} p={[-7, -3, 8]} c="#5aa64a" s={[1, 1.2, 0.5]} />
  </group>
);

K.moon = ({ color = "#d9d6cf" }) => (
  <group position={[0, 10, 0]}>
    <Ball rad={8} c={color} />
    <Ball rad={1.6} p={[3, 2, 7]} c={shade(color, 0.8)} s={[1, 1, 0.3]} />
    <Ball rad={1.1} p={[-3, -2.5, 7.2]} c={shade(color, 0.8)} s={[1, 1, 0.3]} />
  </group>
);

K.animal = ({ color = "#c98a4b" }) => (
  <group>
    <mesh position={[0, 1.4, 0]} rotation={[0, 0, Math.PI / 2]} material={mat(color)} castShadow><capsuleGeometry args={[0.6, 1.8, 6, 12]} /></mesh>
    <Ball rad={0.6} p={[1.5, 2.1, 0]} c={color} />
    {[[-0.8, 0.35], [0.8, 0.35], [-0.8, -0.35], [0.8, -0.35]].map(([x, z], i) => <Box key={i} s={[0.25, 1, 0.25]} p={[x, 0.5, z]} c={shade(color, 0.8)} />)}
    <Box s={[0.15, 0.15, 0.9]} p={[-1.5, 1.8, 0]} r={[0, Math.PI / 2, 0.6]} c={color} />
  </group>
);

export const KINDS = Object.keys(K);
export { SIZE };

/** One object of the library */
export function Part({ kind, color, text, night }) {
  const C = K[kind] || K.crate;
  return <C color={color || undefined} text={text} night={night} />;
}

// ------------------------------------------------------------------ effects used by events
/** Smoke puffs rising from a point (fires, explosions, chimneys) */
export function Smoke({ t, at, scale = 1, dark = true, amount = 1 }) {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: dark ? "#4a4a50" : "#e8e8e8", roughness: 1, transparent: true, opacity: 0.85 }), [dark]);
  if (amount <= 0.01) return null;
  return (
    <group position={at} userData={{ noink: true }}>
      {Array.from({ length: 10 }, (_, i) => {
        const life = (t * 0.45 + i / 10) % 1;
        const r = (0.8 + life * 2.6) * scale;
        return (
          <mesh key={i} material={m} position={[Math.sin(i * 2.1 + t) * life * 2 * scale, life * 12 * scale, Math.cos(i * 1.7) * life * scale]} scale={r * amount * (1 - life * 0.4)}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Flying debris for explosions */
export function Debris({ k, at, scale = 1, color = "#8b8580" }) {
  if (k <= 0 || k >= 1) return null;
  return (
    <group position={at}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = i * 2.39, up = 0.6 + (i % 4) * 0.25;
        const d = k * 14 * scale;
        return (
          <mesh key={i} material={mat(i % 3 ? color : "#ff8a2a")} position={[Math.cos(a) * d, Math.max(0, up * d * 1.2 - k * k * 18 * scale), Math.sin(a) * d]} rotation={[k * 9 + i, k * 7, 0]} scale={scale * (1 - k * 0.5)}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        );
      })}
    </group>
  );
}

export { basic, shade, texMat };
