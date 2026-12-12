// Stage sets for story parts (remotion/story/StoryShort.jsx). Characters stand on a line around x = 0, z = 0;
// every set is built behind and around them at human scale (a person is ~1.65 tall), open toward the camera
// (+z), in the same flat-colour cartoon style as the showcase shorts (ink outlines come from the Post pass).
import React from "react";
import { Part, mat, basic, texMat } from "../auto/parts";
import { hash } from "../showcase/common/kit";

const Box = ({ s, p, c, r = [0, 0, 0], m }) => (
  <mesh position={p} rotation={r} material={m || mat(c)} castShadow receiveShadow><boxGeometry args={s} /></mesh>
);
const Cyl = ({ rt, rb = rt, h, p, c, seg = 14 }) => (
  <mesh position={p} material={mat(c)} castShadow><cylinderGeometry args={[rt, rb, h, seg]} /></mesh>
);
const Ball = ({ r, p, c, s = [1, 1, 1] }) => (
  <mesh position={p} scale={s} material={mat(c)} castShadow><sphereGeometry args={[r, 16, 12]} /></mesh>
);
const P = ({ kind, p, s = 1, r = 0, color, text, night }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}><Part kind={kind} color={color} text={text} night={night} /></group>
);

// ------------------------------------------------------------------ small furniture (human scale)
const Chair = ({ p, r = 0, c = "#8a5a36" }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.55, 0.08, 0.55]} p={[0, 0.5, 0]} c={c} />
    <Box s={[0.55, 0.65, 0.08]} p={[0, 0.85, -0.24]} c={c} />
    {[[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]].map(([x, z], i) => <Box key={i} s={[0.06, 0.5, 0.06]} p={[x, 0.25, z]} c={c} />)}
  </group>
);
const Desk = ({ p, r = 0, c = "#b07a4a", screen = true, night }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.8, 0.08, 0.8]} p={[0, 0.76, 0]} c={c} />
    <Box s={[0.08, 0.76, 0.75]} p={[-0.85, 0.38, 0]} c={c} />
    <Box s={[0.08, 0.76, 0.75]} p={[0.85, 0.38, 0]} c={c} />
    {screen && (
      <group position={[0, 0.8, -0.15]}>
        <Box s={[0.08, 0.3, 0.08]} p={[0, 0.15, 0]} c="#2a2d36" />
        <Box s={[0.85, 0.5, 0.05]} p={[0, 0.55, 0]} c="#1d2030" />
        <mesh position={[0, 0.55, 0.03]} material={basic(night ? "#7fd8ff" : "#9fdcff")}><planeGeometry args={[0.76, 0.42]} /></mesh>
      </group>
    )}
  </group>
);
const Table = ({ p, w = 1.4, d = 0.9, c = "#a56f43", round = false }) => (
  <group position={p}>
    {round ? <Cyl rt={w / 2} h={0.07} p={[0, 0.74, 0]} c={c} seg={24} /> : <Box s={[w, 0.07, d]} p={[0, 0.74, 0]} c={c} />}
    {round ? <Cyl rt={0.06} h={0.74} p={[0, 0.37, 0]} c="#3a3d47" /> : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Box key={i} s={[0.07, 0.74, 0.07]} p={[x * (w / 2 - 0.08), 0.37, z * (d / 2 - 0.08)]} c={c} />)}
  </group>
);
const Lamp = ({ p, on = true }) => (
  <group position={p}>
    <Cyl rt={0.18} rb={0.22} h={0.05} p={[0, 0.03, 0]} c="#3a3d47" />
    <Cyl rt={0.03} h={1.5} p={[0, 0.78, 0]} c="#3a3d47" />
    <mesh position={[0, 1.6, 0]} material={on ? mat("#fff2c4", { emissive: "#ffd27a", glow: 1.2 }) : mat("#e8dcc0")}><cylinderGeometry args={[0.16, 0.28, 0.32, 16, 1, true]} /></mesh>
  </group>
);
const Plant = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl rt={0.22} rb={0.17} h={0.4} p={[0, 0.2, 0]} c="#c8673f" />
    <Ball r={0.35} p={[0, 0.7, 0]} c="#4f9a3c" />
    <Ball r={0.25} p={[0.18, 0.95, 0.05]} c="#5aa846" />
  </group>
);
const Shelf = ({ p, r = 0, c = "#8a5a36" }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.6, 2, 0.35]} p={[0, 1, 0]} c={c} />
    {[0.45, 1.05, 1.6].map((y, i) => (
      <group key={y}>
        <Box s={[1.45, 0.05, 0.3]} p={[0, y, 0.05]} c="#6e4428" />
        {[0, 1, 2, 3, 4].map((k) => <Box key={k} s={[0.14, 0.32, 0.22]} p={[-0.55 + k * 0.27, y + 0.18, 0.08]} c={["#e05a47", "#2b82e4", "#f2b83e", "#3fae6a", "#8e44ad"][(k + i) % 5]} />)}
      </group>
    ))}
  </group>
);
const Window = ({ p, w = 1.6, h = 1.3, night, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <mesh material={basic(night ? "#1b2a5c" : "#bfe6ff")}><planeGeometry args={[w, h]} /></mesh>
    {night && <mesh position={[w * 0.25, h * 0.22, 0.005]} material={basic("#fff6c9")}><circleGeometry args={[0.12, 16]} /></mesh>}
    <Box s={[w + 0.14, 0.1, 0.12]} p={[0, h / 2, 0.03]} c="#ffffff" />
    <Box s={[w + 0.14, 0.1, 0.12]} p={[0, -h / 2, 0.03]} c="#ffffff" />
    <Box s={[0.1, h, 0.12]} p={[-w / 2, 0, 0.03]} c="#ffffff" />
    <Box s={[0.1, h, 0.12]} p={[w / 2, 0, 0.03]} c="#ffffff" />
    <Box s={[0.06, h, 0.08]} p={[0, 0, 0.03]} c="#ffffff" />
  </group>
);
const Frame = ({ p, w = 0.8, h = 0.6, c = "#f2b83e" }) => (
  <group position={p}>
    <Box s={[w + 0.1, h + 0.1, 0.05]} p={[0, 0, 0]} c="#6e4428" />
    <mesh position={[0, 0, 0.03]} material={mat(c)}><planeGeometry args={[w, h]} /></mesh>
  </group>
);
const Door = ({ p, c = "#8a5a36", r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.05, 2.15, 0.08]} p={[0, 1.08, 0]} c={c} />
    <Box s={[1.2, 0.1, 0.12]} p={[0, 2.2, 0]} c="#ffffff" />
    <Ball r={0.05} p={[0.38, 1.05, 0.07]} c="#d9b23a" />
  </group>
);
const Counter = ({ p, w = 3, c = "#d9d2c3", top = "#6e4428" }) => (
  <group position={p}>
    <Box s={[w, 1, 0.7]} p={[0, 0.5, 0]} c={c} />
    <Box s={[w + 0.1, 0.07, 0.8]} p={[0, 1.03, 0]} c={top} />
  </group>
);
const Rug = ({ p, w = 3.4, d = 2.2, c = "#c8573f" }) => (
  <mesh position={[p[0], 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} material={mat(c)} receiveShadow><planeGeometry args={[w, d]} /></mesh>
);
const Bench = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.8, 0.07, 0.45]} p={[0, 0.48, 0]} c="#9c6a3a" />
    <Box s={[1.8, 0.4, 0.06]} p={[0, 0.78, -0.2]} c="#9c6a3a" />
    <Box s={[0.07, 0.48, 0.4]} p={[-0.8, 0.24, 0]} c="#3a3d47" />
    <Box s={[0.07, 0.48, 0.4]} p={[0.8, 0.24, 0]} c="#3a3d47" />
  </group>
);
const LampPost = ({ p, night }) => (
  <group position={p}>
    <Cyl rt={0.07} rb={0.1} h={4} p={[0, 2, 0]} c="#2f3540" />
    <Box s={[0.7, 0.06, 0.06]} p={[0.3, 3.95, 0]} c="#2f3540" />
    <mesh position={[0.6, 3.82, 0]} material={night ? basic("#ffe6a3") : mat("#f4f1e6")}><sphereGeometry args={[0.18, 12, 10]} /></mesh>
    {night && <pointLight position={[0.6, 3.6, 0]} intensity={30} distance={9} decay={1.6} color="#ffd98a" />}
  </group>
);
const Palm = ({ p, s = 1, lean = 0.15 }) => (
  <group position={p} scale={s} rotation={[0, 0, lean]}>
    <Cyl rt={0.13} rb={0.2} h={4.2} p={[0, 2.1, 0]} c="#9c6a3a" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position={[Math.cos(i) * 0.9, 4.15, Math.sin(i) * 0.9]} rotation={[Math.sin(i) * 0.5, -i, -0.35]} material={mat("#3f9a3c")} castShadow>
        <boxGeometry args={[2, 0.06, 0.5]} />
      </mesh>
    ))}
    <Ball r={0.18} p={[0.15, 4, 0.1]} c="#6e4428" />
  </group>
);
const Tent = ({ p, c = "#e05a47", r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <mesh position={[0, 0.9, 0]} rotation={[0, Math.PI / 4, 0]} material={mat(c)} castShadow><coneGeometry args={[1.7, 1.8, 4]} /></mesh>
    <mesh position={[0, 0.6, 1.0]} material={mat("#2a1f1a")}><planeGeometry args={[0.6, 1.1]} /></mesh>
  </group>
);
const Campfire = ({ p, t }) => (
  <group position={p}>
    {[0, 1, 2].map((i) => <Box key={i} s={[0.9, 0.12, 0.12]} p={[0, 0.06, 0]} r={[0, i * 1.05, 0]} c="#6e4428" />)}
    <group scale={0.22 + 0.02 * Math.sin(t * 9)}><Part kind="fire" /></group>
    <pointLight position={[0, 0.8, 0]} intensity={14} distance={7} decay={1.6} color="#ffb060" />
  </group>
);
const Pedestal = ({ p, item = "#7fd8ff" }) => (
  <group position={p}>
    <Box s={[0.6, 1.1, 0.6]} p={[0, 0.55, 0]} c="#efe8d8" />
    <mesh position={[0, 1.42, 0]} material={mat("#ffffff", { opacity: 0.35 })}><boxGeometry args={[0.5, 0.6, 0.5]} /></mesh>
    <mesh position={[0, 1.3, 0]} material={mat(item, { emissive: item, glow: 0.6, metal: 0.3, rough: 0.2 })}><octahedronGeometry args={[0.13]} /></mesh>
  </group>
);
const Rocks = ({ n = 7, spread = 10, c = "#8f8577", z = -5, seed = 1 }) => Array.from({ length: n }, (_, i) => (
  <mesh key={i} position={[(hash(i + seed) - 0.5) * spread * 2, 0.3, z - hash(i + 7 + seed) * 4]} scale={[0.8 + hash(i + 3) * 1.4, 0.5 + hash(i + 5) * 1.2, 0.8 + hash(i + 9)]} material={mat(c)} castShadow>
    <dodecahedronGeometry args={[1, 0]} />
  </mesh>
));
const Trees = ({ n = 10, z = -6, spread = 12, s = 0.9, seed = 2 }) => Array.from({ length: n }, (_, i) => (
  <P key={i} kind="tree" p={[(hash(i + seed) - 0.5) * spread * 2, 0, z - hash(i + 4 + seed) * 6]} s={s * (0.8 + hash(i + 11) * 0.5)} color={i % 2 ? "#4f9a3c" : "#3f8a35"} />
));

// ------------------------------------------------------------------ shells
function Room({ wall = "#e9dcc6", side = "#e3d3b8", floor = "#b98a5e", w = 14, back = -3.4, h = 4.2, children }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, back + 9]} material={mat(floor)} receiveShadow><planeGeometry args={[w, 18]} /></mesh>
      <Box s={[w, h, 0.2]} p={[0, h / 2, back - 0.1]} c={wall} />
      <Box s={[0.2, h, 18]} p={[-w / 2, h / 2, back + 9]} c={side} />
      <Box s={[0.2, h, 18]} p={[w / 2, h / 2, back + 9]} c={side} />
      <Box s={[w, 0.16, 0.06]} p={[0, 0.08, back + 0.03]} c="#ffffff" />
      {children}
    </group>
  );
}
function Outdoor({ ground = "#7fbf5a", children }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat(ground)} receiveShadow><planeGeometry args={[600, 600]} /></mesh>
      {children}
    </group>
  );
}

// ------------------------------------------------------------------ the sets
// indoor: no sky; ground: what the far floor is (for fog / sky colour); props: where story objects can sit
export const SETS = {
  home: { indoor: true, build: ({ night }) => (
    <Room>
      <Window p={[-2.6, 1.9, -3.38]} night={night} />
      <Frame p={[1.2, 2.2, -3.38]} c="#7fbfe8" />
      <Frame p={[2.4, 1.9, -3.38]} w={0.5} h={0.7} c="#f2b83e" />
      <P kind="sofa" p={[0.2, 0, -2.4]} s={0.42} color="#4f7fbf" />
      <Rug p={[0, 0, -0.4]} />
      <Lamp p={[-1.6, 0, -2.6]} on={night} />
      <Plant p={[3.6, 0, -2.6]} />
      <Shelf p={[-4.6, 0, -2.9]} />
      <Door p={[4.8, 0, -3.35]} />
    </Room>
  ) },
  bedroom: { indoor: true, build: ({ night }) => (
    <Room wall="#cfe0f2" side="#c3d6ea" floor="#a87a50">
      <Window p={[2.2, 1.9, -3.38]} night={night} />
      <P kind="bed" p={[-2.6, 0, -1.7]} s={0.45} r={Math.PI / 2} color="#7aa2d9" />
      <Lamp p={[-0.9, 0, -2.9]} on={night} />
      <Frame p={[-2.6, 2.3, -3.38]} c="#ffb3c7" />
      <Shelf p={[4.4, 0, -2.9]} c="#e9e3d6" />
      <Rug p={[0.8, 0, -0.2]} c="#8e6bbf" w={2.6} d={1.8} />
    </Room>
  ) },
  room: { indoor: true, build: (o) => SETS.home.build(o) },
  kitchen: { indoor: true, build: ({ night }) => (
    <Room wall="#f2efe6" side="#e9e3d6" floor="#d9d2c3">
      <Counter p={[-1.8, 0, -2.9]} w={4} c="#ffffff" top="#3a3d47" />
      <Box s={[0.9, 2.1, 0.7]} p={[1.2, 1.05, -2.95]} c="#e8eef2" />
      <Window p={[-1.8, 2.2, -3.38]} w={1.4} h={0.9} night={night} />
      <Table p={[0.6, 0, -0.9]} w={1.3} d={0.8} />
      <Chair p={[1.6, 0, -0.9]} r={-Math.PI / 2} />
      <Plant p={[3.6, 0, -2.6]} s={0.8} />
    </Room>
  ) },
  office: { indoor: true, build: ({ night }) => (
    <Room wall="#dfe6ec" side="#d3dbe2" floor="#7b8794">
      <Window p={[-3, 2, -3.38]} w={2.4} h={1.5} night={night} />
      <Window p={[0.2, 2, -3.38]} w={2.4} h={1.5} night={night} />
      <Desk p={[3.4, 0, -2.2]} night={night} />
      <Desk p={[-3.6, 0, -1.4]} r={0.4} night={night} />
      <Chair p={[3.4, 0, -1.5]} r={Math.PI} c="#2a2d36" />
      <Plant p={[4.9, 0, -2.8]} />
      <Shelf p={[2.6, 0, -3.1]} c="#c9cfd6" />
    </Room>
  ) },
  meeting: { indoor: true, build: ({ night }) => (
    <Room wall="#e4e0f0" side="#d8d3e8" floor="#5f6673">
      <Box s={[2.6, 1.5, 0.06]} p={[0, 2.1, -3.36]} c="#1d2030" />
      <mesh position={[0, 2.1, -3.32]} material={basic("#9fdcff")}><planeGeometry args={[2.4, 1.3]} /></mesh>
      <Table p={[0, 0, -1.8]} w={3.6} d={1.1} c="#3a3d47" />
      {[-1.2, 0, 1.2].map((x) => <Chair key={x} p={[x, 0, -2.6]} c="#2a2d36" />)}
      <Window p={[3.8, 2, -3.38]} w={1.8} h={1.4} night={night} />
    </Room>
  ) },
  controlroom: { indoor: true, build: ({ night }) => (
    <Room wall="#2a3140" side="#232a37" floor="#3a3f4c">
      {[-3, -1, 1, 3].map((x, i) => (
        <group key={x}>
          <Box s={[1.7, 1.1, 0.06]} p={[x, 2.2, -3.36]} c="#10131c" />
          <mesh position={[x, 2.2, -3.32]} material={basic(["#7dffb2", "#9fdcff", "#ffb36b", "#7dffb2"][i])}><planeGeometry args={[1.55, 0.95]} /></mesh>
        </group>
      ))}
      <Counter p={[0, 0, -2.4]} w={7} c="#3a4252" top="#1d2030" />
      {[-2.5, -0.8, 0.9, 2.6].map((x, i) => <mesh key={x} position={[x, 1.07, -2.4]} material={basic(["#ff4d3a", "#22c55e", "#ffd60a", "#2b82e4"][i])}><boxGeometry args={[0.2, 0.04, 0.2]} /></mesh>)}
    </Room>
  ) },
  radio: { indoor: true, build: ({ night }) => (
    <Room wall="#d9c7a6" side="#cdbb98" floor="#8a6a48">
      <Desk p={[0, 0, -2.6]} screen={false} />
      <Box s={[1, 0.55, 0.45]} p={[0, 1.08, -2.7]} c="#4a4f3a" />
      {[-0.3, 0, 0.3].map((x) => <Cyl key={x} rt={0.06} h={0.05} p={[x, 1.1, -2.46]} c="#d9b23a" />)}
      <Cyl rt={0.02} h={1.6} p={[0.4, 2.1, -2.8]} c="#2f3540" />
      <Window p={[-3, 2, -3.38]} night={night} />
      <P kind="clock" p={[2.6, 2.2, -3.3]} s={0.12} />
    </Room>
  ) },
  cafe: { indoor: true, build: ({ night }) => (
    <Room wall="#f1d9b8" side="#e8cba3" floor="#8a5a36">
      <Counter p={[-3.2, 0, -2.6]} w={3.2} c="#6e4428" top="#d9d2c3" />
      <Box s={[3.4, 0.9, 0.06]} p={[-3.2, 2.6, -3.36]} c="#2a221b" />
      <mesh position={[-3.2, 2.6, -3.32]} material={texMat("MENU", { bg: "#2a221b", fg: "#ffffff" })}><planeGeometry args={[3.2, 0.8]} /></mesh>
      <Table p={[2.2, 0, -1.6]} w={0.9} round />
      <Chair p={[2.9, 0, -1.6]} r={-Math.PI / 2} />
      <Table p={[3.8, 0, -2.6]} w={0.9} round />
      <Window p={[1.2, 2, -3.38]} w={2.6} h={1.5} night={night} />
      <Plant p={[5.2, 0, -2.8]} />
    </Room>
  ) },
  canteen: { indoor: true, build: ({ night }) => (
    <Room wall="#e6efe0" side="#d9e5d1" floor="#b9bfb3">
      {[-2.4, 2.4].map((x) => <group key={x}><Table p={[x, 0, -1.8]} w={2.4} d={0.9} c="#d9d2c3" /><Bench p={[x, 0, -2.6]} /></group>)}
      <Counter p={[0, 0, -3]} w={3} c="#c9cfd6" top="#8b9099" />
      <Window p={[-4, 2.2, -3.38]} night={night} />
    </Room>
  ) },
  classroom: { indoor: true, build: () => (
    <Room wall="#f2efe6" side="#e9e3d6" floor="#b98a5e">
      <Box s={[4, 1.6, 0.06]} p={[0, 2, -3.36]} c="#2f5d46" />
      <mesh position={[0, 2, -3.32]} material={texMat("A + B = ?", { bg: "#2f5d46", fg: "#ffffff" })}><planeGeometry args={[3.8, 1.4]} /></mesh>
      {[-3, 3].map((x) => <group key={x}><Desk p={[x, 0, -1.6]} screen={false} /><Chair p={[x, 0, -0.9]} r={Math.PI} /></group>)}
    </Room>
  ) },
  hospital: { indoor: true, build: ({ night }) => (
    <Room wall="#e8f3f2" side="#dceceb" floor="#cfd8dc">
      <P kind="bed" p={[-2.6, 0, -1.8]} s={0.45} r={Math.PI / 2} color="#ffffff" />
      <Box s={[0.5, 1.4, 0.4]} p={[-0.9, 0.7, -2.8]} c="#c9cfd6" />
      <mesh position={[-0.9, 1.25, -2.59]} material={basic("#7dffb2")}><planeGeometry args={[0.4, 0.25]} /></mesh>
      <Window p={[2.4, 2, -3.38]} night={night} />
      <Chair p={[1.2, 0, -2.2]} c="#7aa2d9" />
    </Room>
  ) },
  shop: { indoor: true, build: () => (
    <Room wall="#f7e6c4" side="#efdab2" floor="#c9b79c">
      <Shelf p={[-3.6, 0, -3]} c="#e9e3d6" /><Shelf p={[-1.8, 0, -3]} c="#e9e3d6" />
      <Counter p={[2.6, 0, -2.2]} w={2.6} c="#2b82e4" top="#ffffff" />
    </Room>
  ) },
  museum: { indoor: true, build: () => (
    <Room wall="#efe8d8" side="#e4dbc6" floor="#a39a8c" w={16} h={5}>
      <Frame p={[-3.4, 2.4, -3.38]} w={1.4} h={1} c="#c98f55" />
      <Frame p={[3.4, 2.4, -3.38]} w={1.2} h={1.5} c="#7fbfe8" />
      <Pedestal p={[0, 0, -2.4]} />
      <Pedestal p={[-4.6, 0, -1.6]} item="#ff4d3a" />
      {[-6, 6].map((x) => <Cyl key={x} rt={0.3} h={5} p={[x, 2.5, -2.8]} c="#ffffff" />)}
    </Room>
  ) },
  corridor: { indoor: true, build: ({ night }) => (
    <Room wall="#d6dbe0" side="#cbd1d7" floor="#8b9099" w={9}>
      {[-3, 0, 3].map((x) => <Door key={x} p={[x, 0, -3.35]} c="#6f7f8f" />)}
      {[-1.5, 1.5].map((x) => <mesh key={x} position={[x, 3.6, -3.3]} material={basic(night ? "#ffe6a3" : "#ffffff")}><boxGeometry args={[0.8, 0.08, 0.2]} /></mesh>)}
    </Room>
  ) },
  lift: { indoor: true, build: () => (
    <Room wall="#b8c0c8" side="#a9b2bb" floor="#5f6673" w={5} h={3.4} back={-1.8}>
      <Box s={[1.2, 2.3, 0.05]} p={[-0.62, 1.15, -1.86]} c="#d3d9df" m={mat("#d3d9df", { metal: 0.6, rough: 0.3 })} />
      <Box s={[1.2, 2.3, 0.05]} p={[0.62, 1.15, -1.86]} c="#d3d9df" m={mat("#d3d9df", { metal: 0.6, rough: 0.3 })} />
      <Box s={[0.3, 0.7, 0.04]} p={[1.9, 1.3, -1.86]} c="#2a2d36" />
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[1.9, 1.05 + i * 0.15, -1.83]} material={basic(i === 2 ? "#ffd60a" : "#ffffff")}><circleGeometry args={[0.04, 10]} /></mesh>)}
      <mesh position={[0, 3.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={basic("#fff6dc")}><planeGeometry args={[1.6, 0.6]} /></mesh>
    </Room>
  ) },
  train: { indoor: true, build: ({ night }) => (
    <Room wall="#c9d6e3" side="#b9c8d6" floor="#5f6673" w={10} h={3}>
      {[-3.4, -1.1, 1.2, 3.5].map((x) => <Window key={x} p={[x, 1.7, -3.38]} w={1.6} h={0.9} night={night} />)}
      {[-3.4, 1.2].map((x) => (
        <group key={x}>
          <Box s={[2, 0.5, 0.6]} p={[x + 1.1, 0.25, -2.9]} c="#2b5fa0" />
          <Box s={[2, 0.9, 0.15]} p={[x + 1.1, 0.95, -3.15]} c="#2b5fa0" />
        </group>
      ))}
      <Box s={[10, 0.06, 0.06]} p={[0, 2.5, -1.2]} c="#c9cfd6" />
    </Room>
  ) },
  cabin: { indoor: true, build: ({ night, t }) => (
    <Room wall="#c49a6c" side="#b48a5e" floor="#7a5a40">
      {[0.5, 1.1, 1.7, 2.3, 2.9, 3.5].map((y) => <Box key={y} s={[14, 0.05, 0.05]} p={[0, y, -3.36]} c="#9c7650" />)}
      <Box s={[1.8, 1.6, 0.6]} p={[3, 0.8, -3.1]} c="#7d7369" />
      <mesh position={[3, 0.55, -2.79]} material={basic("#1a1210")}><planeGeometry args={[0.9, 0.6]} /></mesh>
      <group position={[3, 0.3, -2.95]} scale={0.12 + 0.01 * Math.sin((t || 0) * 9)}><Part kind="fire" /></group>
      <pointLight position={[3, 0.9, -2.2]} intensity={8} distance={5} decay={1.6} color="#ffb060" />
      <Window p={[-2.4, 2, -3.38]} night={night} />
      <Table p={[-0.6, 0, -2.3]} w={1.4} d={0.8} />
      <Chair p={[-1.6, 0, -2.3]} r={Math.PI / 2} />
      <Rug p={[0.4, 0, -0.4]} c="#a8503a" />
    </Room>
  ) },
  // ------------------------------------------------ outdoors
  street: { ground: "city", build: ({ night }) => (
    <Outdoor ground="#8b9099">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 4.5]} material={mat("#4a4e57")}><planeGeometry args={[600, 5]} /></mesh>
      {Array.from({ length: 30 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-60 + i * 4, 0.02, 4.5]} material={basic("#f4f1e6")}><planeGeometry args={[1.6, 0.14]} /></mesh>)}
      <Box s={[600, 0.12, 0.3]} p={[0, 0.06, 1.9]} c="#c9cfd6" />
      {[-9, -3, 3, 9, 15, -15].map((x, i) => <P key={x} kind={i % 3 === 1 ? "building" : "house"} p={[x, 0, -7.5 - (i % 2) * 1.5]} s={i % 3 === 1 ? 0.42 : 0.72} color={["#c98f55", "#9fb3c8", "#d6c7b0", "#e0a07a", "#aab0b8", "#c9b79c"][i]} night={night} />)}
      <LampPost p={[-3.6, 0, 1.4]} night={night} />
      <LampPost p={[4.4, 0, 1.4]} night={night} />
      <P kind="car" p={[6.5, 0, 4.2]} s={0.62} r={Math.PI / 2} color="#e05a47" />
      <Plant p={[2.2, 0, -1.4]} />
    </Outdoor>
  ) },
  park: { ground: "grass", build: ({ night }) => (
    <Outdoor>
      <Trees n={12} z={-5} />
      <Bench p={[2.4, 0, -1.6]} />
      <LampPost p={[-3.4, 0, -1]} night={night} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={mat("#d9c7a6")}><planeGeometry args={[3, 60]} /></mesh>
    </Outdoor>
  ) },
  forest: { ground: "grass", build: () => (
    <Outdoor ground="#5e9a45">
      <Trees n={22} z={-3.5} spread={14} s={0.85} />
      {[-4.5, 4.8].map((x, i) => <P key={x} kind="tree" p={[x, 0, -0.8 - i]} s={0.8} color="#3f8a35" />)}
      <Rocks n={4} z={-2.5} spread={6} />
    </Outdoor>
  ) },
  camp: { ground: "grass", build: ({ t }) => (
    <Outdoor ground="#5e9a45">
      <Trees n={18} z={-5} spread={14} />
      <Tent p={[-3.2, 0, -2.4]} r={0.4} />
      <Campfire p={[1.4, 0, 1.2]} t={t || 0} />
    </Outdoor>
  ) },
  island: { ground: "sand", build: ({ t }) => (
    <Outdoor ground="#f1dcaa">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -60]} material={mat("#2f86c9", { rough: 0.25 })}><planeGeometry args={[600, 100]} /></mesh>
      {Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[(hash(i) - 0.5) * 50 + Math.sin((t || 0) + i) * 0.6, -0.02, -11 - hash(i + 3) * 20]} rotation={[-Math.PI / 2, 0, 0]} material={basic("#e6f6ff", 0.7)}><planeGeometry args={[3, 0.18]} /></mesh>)}
      <Palm p={[-3.8, 0, -2.2]} />
      <Palm p={[4.2, 0, -3]} s={1.2} lean={-0.2} />
      <Rocks n={3} z={-3} spread={7} c="#b8a88c" />
    </Outdoor>
  ) },
  shore: { ground: "sand", build: (o) => SETS.island.build(o) },
  deck: { ground: "water", build: ({ t }) => (
    <Outdoor ground="#2f86c9">
      <group position={[0, Math.sin((t || 0) * 0.8) * 0.05, 0]}>
        <Box s={[12, 0.5, 9]} p={[0, -0.25, -1.5]} c="#9c6a3a" />
        {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.03, 0.02, 9]} p={[-5.5 + i, 0.01, -1.5]} c="#7a5230" />)}
        {[-6, 6].map((x) => <Box key={x} s={[0.08, 1, 9]} p={[x, 0.5, -1.5]} c="#ffffff" />)}
        <Box s={[12, 1, 0.08]} p={[0, 0.5, -6]} c="#ffffff" />
        <Cyl rt={0.12} h={7} p={[2.5, 3.5, -4]} c="#7a5230" />
        <P kind="barrel" p={[-3.6, 0, -4]} s={0.35} />
        <P kind="crate" p={[-4.6, 0, -3.6]} s={0.4} />
      </group>
    </Outdoor>
  ) },
  cave: { indoor: true, dark: true, build: ({ t }) => (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat("#6b6157")} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      <Rocks n={16} z={-3.5} spread={9} c="#7d7369" />
      <Rocks n={10} z={-6} spread={12} c="#5f574e" seed={5} />
      {[-6, 6].map((x) => <mesh key={x} position={[x, 3, -1]} scale={[2, 4, 6]} material={mat("#6b6157")}><dodecahedronGeometry args={[1, 0]} /></mesh>)}
      <Campfire p={[2.6, 0, 0.6]} t={t || 0} />
    </group>
  ) },
  tunnel: { indoor: true, dark: true, build: (o) => SETS.cave.build(o) },
  well: { ground: "grass", build: ({ night }) => (
    <Outdoor ground="#8fa86a">
      <group position={[2.6, 0, -1.6]}>
        <Cyl rt={0.9} h={0.9} p={[0, 0.45, 0]} c="#9a9184" seg={18} />
        <Cyl rt={0.75} h={0.05} p={[0, 0.9, 0]} c="#10131c" seg={18} />
        {[-0.85, 0.85].map((x) => <Box key={x} s={[0.1, 1.8, 0.1]} p={[x, 1.4, 0]} c="#6e4428" />)}
        <mesh position={[0, 2.5, 0]} rotation={[0, 0, 0]} material={mat("#a8503a")}><coneGeometry args={[1.3, 0.7, 4]} /></mesh>
      </group>
      <Trees n={10} z={-6} />
      <P kind="house" p={[-5, 0, -6]} s={0.7} night={night} />
    </Outdoor>
  ) },
  village: { ground: "grass", build: ({ night }) => (
    <Outdoor ground="#8fa86a">
      {[-7, -1.5, 4.5, 10].map((x, i) => <P key={x} kind="house" p={[x, 0, -6.5 - (i % 2)]} s={0.72} color={["#c98f55", "#e0a07a", "#d6c7b0", "#b07a4a"][i]} night={night} />)}
      <Trees n={8} z={-11} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.5]} material={mat("#c9b79c")}><planeGeometry args={[600, 3]} /></mesh>
    </Outdoor>
  ) },
  gate: { ground: "grass", build: ({ night }) => (
    <Outdoor ground="#8fa86a">
      {[-2.4, 2.4].map((x) => <Box key={x} s={[0.7, 4, 0.7]} p={[x, 2, -2.6]} c="#9a9184" />)}
      <Box s={[5.6, 0.6, 0.8]} p={[0, 4.2, -2.6]} c="#a8503a" />
      <Box s={[14, 1.6, 0.4]} p={[-9.4, 0.8, -2.6]} c="#9a9184" />
      <Box s={[14, 1.6, 0.4]} p={[9.4, 0.8, -2.6]} c="#9a9184" />
      <P kind="house" p={[0, 0, -9]} s={0.7} night={night} />
      <Trees n={8} z={-8} />
    </Outdoor>
  ) },
  temple: { ground: "sand", build: () => (
    <Outdoor ground="#e2c486">
      <P kind="temple" p={[0, 0, -9]} s={0.7} />
      {[-3, 3].map((x) => <Cyl key={x} rt={0.35} h={4} p={[x, 2, -2.8]} c="#e6c48a" />)}
    </Outdoor>
  ) },
  lighthouse: { ground: "sand", build: ({ night }) => (
    <Outdoor ground="#d9c7a6">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -40]} material={mat("#2f86c9", { rough: 0.25 })}><planeGeometry args={[600, 60]} /></mesh>
      <P kind="lighthouse" p={[-4, 0, -9]} s={0.45} night={night} />
      <Rocks n={6} z={-3} spread={8} />
    </Outdoor>
  ) },
  cliff: { ground: "grass", build: () => (
    <Outdoor ground="#7fbf5a">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -30, -60]} material={mat("#2f86c9")}><planeGeometry args={[600, 100]} /></mesh>
      <Box s={[600, 30, 0.5]} p={[0, -15, -6]} c="#8f8577" />
      <Rocks n={4} z={-4.5} spread={8} />
    </Outdoor>
  ) },
  desert: { ground: "sand", build: () => (
    <Outdoor ground="#f1dcaa">
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[(i - 4) * 18, -5, -30 - hash(i) * 30]} scale={[16, 8, 10]} material={mat("#e2c486")}><sphereGeometry args={[1, 16, 10]} /></mesh>)}
      <Rocks n={4} z={-3} spread={8} c="#c98f55" />
    </Outdoor>
  ) },
  snow: { ground: "snow", build: () => (
    <Outdoor ground="#f2f6fb">
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[(i - 3) * 22, 12, -45 - hash(i) * 20]} material={mat("#e8eef6")}><coneGeometry args={[18, 30, 7]} /></mesh>)}
      <Trees n={8} z={-5} s={0.8} />
      <Rocks n={4} z={-3} spread={8} c="#c9d3de" />
    </Outdoor>
  ) },
  icecave: { indoor: true, build: () => (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat("#dbefff")} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      <Rocks n={16} z={-3.5} spread={9} c="#a9d8f5" />
      <Rocks n={10} z={-6} spread={12} c="#7fbfe8" seed={5} />
    </group>
  ) },
  underwater: { indoor: true, water: true, build: ({ t }) => (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat("#d9c7a6")} receiveShadow><planeGeometry args={[80, 80]} /></mesh>
      <Rocks n={10} z={-4} spread={10} c="#6f8f7a" />
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[(hash(i) - 0.5) * 14, (((t || 0) * 0.6 + hash(i + 3) * 6) % 6), -2 - hash(i + 5) * 4]} material={basic("#e6f6ff", 0.6)}><sphereGeometry args={[0.08, 8, 6]} /></mesh>)}
      {Array.from({ length: 6 }, (_, i) => <mesh key={`w${i}`} position={[-6 + i * 2.4, 0.9, -3.4]} material={mat("#3fae6a")}><boxGeometry args={[0.12, 1.8, 0.12]} /></mesh>)}
    </group>
  ) },
};

export const SET_ALIAS = { apartment: "home", house: "home", livingroom: "home", lab: "controlroom", station: "controlroom", platform: "street", road: "street", beach: "island", boat: "deck", ship: "deck", school: "classroom", woods: "forest", hotel: "corridor", store: "shop" };
export const setFor = (scene) => SETS[scene] ? scene : SETS[SET_ALIAS[scene]] ? SET_ALIAS[scene] : "home";

export function StorySet({ scene, night, t }) {
  const key = setFor(scene);
  return SETS[key].build({ night, t });
}
