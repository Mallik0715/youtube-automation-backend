// 3D version of the "street" scene: a row of shops across the road, a back row of taller buildings, a skyline in
// the fog, trees, street lamps and a passing car, lit by the presets in look.js (day / golden / night).
// Laid out to match the 2D street (Scenes.jsx Street): shopfronts meet the ground at y≈1270 px, the near curb at
// y≈1380 px (FLOOR_Y), so the 2D characters stand on the pavement exactly where they do on the flat drawing.
//
// World units are metres: x right, y up, z towards the camera. The camera looks straight down -z from z = 20.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Kit, hash, paint, discTex, glowTex } from "./kit";
import { INK, lookFor } from "./look";

const W = 1080, H = 1920;
const CAM = { fov: 30, y: 2.34, z: 20, sway: 0.85, swayPeriod: 38 }; // sway: metres side to side, for parallax
const FZ = -6; // shopfronts
const ROAD = [0, -4.5]; // near curb .. far kerb

const SHOPS = [
  { w: 4.6, h: 7.0, c: "#C9B8E8", awn: "#34495E", sign: "PHONES" },
  { w: 5.0, h: 8.2, c: "#A8C99A", awn: "#D35400", sign: "MARKET" },
  { w: 5.0, h: 7.2, c: "#E8A87C", awn: "#C0392B", sign: "BAKERY" },
  { w: 4.6, h: 8.6, c: "#9CC5D8", awn: "#2C7DA0", sign: "BOOKS" },
  { w: 5.0, h: 7.6, c: "#E6D28A", awn: "#3F8F5F", sign: "CAFE" },
  { w: 4.4, h: 6.8, c: "#D9A3B5", awn: "#8E44AD", sign: "FLOWERS" },
  { w: 4.8, h: 7.8, c: "#F0C987", awn: "#2C3E50", sign: "TOYS" },
];
const SHOPS_X0 = -12.2; // BAKERY's right half and BOOKS fill the middle of the frame

const darker = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();

// ---------------- painted textures ----------------
const signTex = (text, color) => paint(`sign-${text}-${color}`, 512, 96, (g, w, h) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  g.font = "900 64px 'Arial Black', 'Segoe UI Black', Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 3);
});
const stripeTex = (color) => paint(`awning-${color}`, 256, 32, (g, w, h) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#ffffff" : color;
    g.fillRect((i * w) / 8, 0, w / 8 + 1, h);
  }
});
const glassTex = () => paint("glass", 128, 128, (g) => {
  g.fillStyle = "#DDF2FF";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,0.75)";
  for (const [x, wd] of [[18, 22], [56, 10]]) {
    g.beginPath();
    g.moveTo(x, 128); g.lineTo(x + wd, 128); g.lineTo(x + wd + 60, 0); g.lineTo(x + 60, 0);
    g.fill();
  }
});
const paveTex = () => paint("pavement", 128, 128, (g) => {
  g.fillStyle = "#C9C2B6";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#B3AC9F";
  g.lineWidth = 5;
  g.strokeRect(0, 0, 128, 128);
});
/** windows grid for the back-row buildings: day colours, or (night) a glow map with some windows lit */
const towerTex = (seed, cols, rows, wall, nightGlow) => paint(`tower-${seed}-${cols}-${rows}-${wall}-${nightGlow}`, cols * 32, rows * 32, (g, w, h) => {
  g.fillStyle = nightGlow ? "#000000" : wall;
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = hash(seed * 31 + r * 7 + c * 13) > 0.55;
    g.fillStyle = nightGlow ? (lit ? "#ffffff" : "#000000") : "#8FA6C4";
    g.fillRect(c * 32 + 9, r * 32 + 8, 14, 17);
  }
});

// ---------------- the world ----------------
function buildStreet(look, parkedCar) {
  const k = new Kit(look);
  const R = k.root;
  const night = look.night;

  const sky = k.sky(look);

  // --- ground: near pavement, curb, road, far kerb ---
  k.add(new THREE.PlaneGeometry(90, 30), k.mat("#ffffff", { map: paveTex(), rep: [60, 20] }), 0, 0.15, 15.3, { rot: [-Math.PI / 2, 0, 0] });
  k.box(90, 0.15, 0.3, "#A39C90", 0, 0.075, 0.15);
  k.add(new THREE.PlaneGeometry(90, 4.6), k.mat("#5E6670"), 0, 0, -2.25, { rot: [-Math.PI / 2, 0, 0] });
  const dash = k.mat("#EDEDE4", { soft: 1 });
  for (let x = -42; x <= 42; x += 3.5) k.add(new THREE.BoxGeometry(1.5, 0.01, 0.14), dash, x, 0.006, -2.25);
  k.box(90, 0.12, 1.5, "#BDB6AA", 0, 0.06, -5.25);

  // --- the shops ---
  const glassDay = k.mat("#ffffff", { map: glassTex() });
  const winDark = k.mat("#2B3560");
  const winLit = k.mat("#3a3020", { emit: night ? look.window : null });
  const shopGlass = night ? k.mat("#000000", { emit: look.shopWindow }) : k.mat("#CDEAF7", { map: glassTex() });
  const door = k.mat("#6B4F3A");
  const edges = [];
  let x = SHOPS_X0;
  SHOPS.forEach((s, i) => {
    const cx = x + s.w / 2;
    edges.push({ x, hL: SHOPS[i - 1]?.h ?? 0, hR: s.h });
    k.box(s.w, s.h, 6, s.c, cx, s.h / 2, FZ - 3);
    k.box(s.w + 0.12, 0.35, 0.45, darker(s.c, 0.78), cx, s.h - 0.12, FZ + 0.1); // cornice
    // ground floor: shop window, door, awning, sign
    k.panel(s.w - 1.9, 1.75, shopGlass, cx - 0.6, 1.35, FZ);
    k.panel(0.9, 2.15, door, cx + s.w / 2 - 0.75, 1.2, FZ);
    k.box(s.w - 0.3, 0.1, 1.4, k.mat("#ffffff", { map: stripeTex(s.awn) }), cx, 2.72, FZ + 0.66, { rot: [0.38, 0, 0] });
    k.box(s.w - 0.9, 0.62, 0.12, "#ffffff", cx, 3.32, FZ + 0.06);
    k.add(new THREE.PlaneGeometry(s.w - 1.1, 0.5), k.mat("#ffffff", { map: signTex(s.sign, s.awn), soft: 1 }), cx, 3.32, FZ + 0.125);
    // upper floors
    for (let y = 4.55, r = 0; y + 0.75 < s.h - 0.55; y += 1.7, r++) {
      for (const side of [-1, 1]) {
        const lit = hash(i * 17 + r * 5 + side) > 0.3;
        k.panel(1.1, 1.15, night ? (lit ? winLit : winDark) : glassDay, cx + side * s.w * 0.24, y, FZ);
      }
    }
    x += s.w;
  });
  edges.push({ x, hL: SHOPS[SHOPS.length - 1].h, hR: 0 });
  // ink seams between neighbouring shops, like the outlines on the 2D buildings
  const inkFlat = k.mat(INK, { soft: 1 });
  for (const e of edges) {
    const h = Math.max(e.hL, e.hR);
    k.box(0.07, h, 0.05, inkFlat, e.x, h / 2, FZ + 0.02, { ink: false });
  }

  // --- back row of taller buildings, then a skyline in the fog ---
  const towerWall = night ? "#3B4470" : ["#D6CFC4", "#C8D3E0", "#E3D7C3", "#BFCBD9"];
  for (let i = 0, tx = -38; tx < 38; i++) {
    const w = 6 + hash(i + 3) * 4;
    const h = 13 + hash(i + 11) * 13;
    const z = -32 - hash(i + 23) * 12;
    const cols = Math.max(2, Math.round(w / 1.6)), rows = Math.max(4, Math.round(h / 1.9));
    const wall = night ? towerWall : towerWall[i % towerWall.length];
    const map = towerTex(i, cols, rows, night ? "#3B4470" : wall, false);
    const m = night
      ? k.mat("#ffffff", { map, emit: look.window, emitMap: towerTex(i, cols, rows, "", true) })
      : k.mat("#ffffff", { map });
    k.box(w, h, 8, m, tx + w / 2, h / 2, z);
    tx += w + 1.5 + hash(i + 41) * 3;
  }
  const skyline = night ? "#232B52" : darker(look.fog, 0.92);
  for (let i = 0, sx = -320; sx < 320; i++) {
    const w = 20 + hash(i + 101) * 25;
    const h = 25 + hash(i + 131) * 50;
    k.box(w, h, 20, k.mat(skyline, { soft: 0.8, fogK: 0.5 }), sx + w / 2, h / 2, -190 - hash(i + 151) * 40, { ink: false });
    sx += w + 4;
  }

  // --- trees on the far kerb, at two shop seams ---
  const trunk = k.mat("#7A5236"), leaf = k.mat("#6FAE5A"), leaf2 = k.mat("#5E9B4C");
  for (const e of [edges[2], edges[5]]) {
    k.add(new THREE.CylinderGeometry(0.13, 0.17, 2.8, 10), trunk, e.x, 1.4 + 0.12, -5.0, { ink: "cyl" });
    for (const [dx, dy, r, m] of [[0, 3.55, 1.15, leaf], [-0.7, 3.05, 0.9, leaf2], [0.65, 3.15, 0.85, leaf2]]) {
      k.add(new THREE.IcosahedronGeometry(r, 1), m, e.x + dx, dy, -5.0, { ink: "round" });
    }
  }

  // --- street lamps on the near pavement ---
  const pole = k.mat("#3D4550");
  const bulb = night ? k.mat("#000000", { emit: look.lamp }) : k.mat("#5A6470");
  const pool = new THREE.MeshBasicMaterial({ map: glowTex(), color: look.lamp || "#ffffff", transparent: true,
    opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const lx of [-2.5, 2.5]) {
    k.add(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 10), pole, lx, 0.15 + 2.2, 0.9, { ink: "cyl" });
    k.box(0.55, 0.2, 0.55, pole, lx, 4.62, 0.9);
    k.box(0.36, 0.1, 0.36, bulb, lx, 4.47, 0.9, { ink: false });
    if (night) {
      k.glow(look.lamp, 2.8, lx, 4.35, 0.95, 0.6);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), pool);
      p.rotation.x = -Math.PI / 2;
      p.position.set(lx, 0.16, 1.6);
      R.add(p);
    }
  }

  // --- a car: passing by, or parked when the line mentions one ---
  const car = new THREE.Group();
  const paintC = parkedCar ? "#1E1F24" : "#E25B5B";
  k.box(3.6, 0.7, 1.6, paintC, 0, 0.62, 0, { parent: car });
  k.box(2.0, 0.62, 1.45, "#BFD9E6", -0.15, 1.28, 0, { parent: car });
  const tyre = k.mat("#2B2D33");
  for (const wx of [-1.15, 1.15]) for (const wz of [-0.72, 0.72]) {
    k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 16), tyre, wx, 0.34, wz, { ink: "cyl", parent: car, rot: [Math.PI / 2, 0, 0] });
  }
  if (night) k.glow("#FFF3B0", 1.8, 1.9, 0.7, 0.3, 0.7, car);
  car.position.set(0.6, 0, -1.5);
  R.add(car);

  // --- sky dressing: clouds by day, moon and stars at night, a low sun at golden hour ---
  const clouds = [];
  if (!night) {
    const cm = k.mat(look.cloud, { soft: 0.7, fogK: 0.15 });
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      g.position.set(-560 + i * 180 + hash(i + 7) * 80, 150 + hash(i + 9) * 130, -760);
      g.scale.set(1, 0.55, 1);
      for (let j = 0; j < 4; j++) {
        k.add(new THREE.IcosahedronGeometry(30 + hash(i * 4 + j) * 26, 1), cm, (j - 1.5) * 38, hash(i * 3 + j) * 16, 0, { ink: "round", parent: g });
      }
      g.userData.x0 = g.position.x;
      clouds.push(g);
      R.add(g);
    }
  } else {
    const pts = [];
    for (let i = 0; i < 160; i++) pts.push(-700 + hash(i * 3.1) * 1400, 40 + hash(i * 5.7) * 600, -1100);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#ffffff", size: 2.5, sizeAttenuation: false, fog: false }));
    stars.renderOrder = -9;
    R.add(stars);
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: "#F4F1DE", fog: false, depthWrite: false }));
    moon.scale.set(55, 55, 1);
    moon.position.set(150, 330, -1000);
    moon.renderOrder = -8;
    R.add(moon);
    k.glow("#9fb0ff", 260, 150, 330, -1001, 0.22);
  }
  if (look.sunDisc) {
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: look.sunDisc, fog: false, depthWrite: false }));
    sun.scale.set(80, 80, 1);
    sun.position.set(-380, 70, -1000);
    sun.renderOrder = -8;
    R.add(sun);
    k.glow("#ffb070", 520, -380, 70, -1001, 0.5);
  }

  return {
    root: R,
    update(t, cam) {
      cam.position.set(CAM.sway * Math.sin((2 * Math.PI * t) / CAM.swayPeriod), CAM.y, CAM.z);
      cam.rotation.set(0, 0, 0);
      if (cam.fov !== CAM.fov) { cam.fov = CAM.fov; cam.updateProjectionMatrix(); }
      k.setCamera(cam, H);
      sky.position.copy(cam.position);
      if (!parkedCar) car.position.x = (((t * 9 + 52) % 100) + 100) % 100 - 50;
      for (const c of clouds) c.position.x = c.userData.x0 + t * 2.2;
    },
  };
}

function StreetWorld({ frame, fps, look, parkedCar }) {
  const { camera } = useThree();
  const world = useMemo(() => buildStreet(look, parkedCar), [look, parkedCar]);
  world.update(frame / fps, camera);
  return <primitive object={world.root} dispose={null} />;
}

export function Street3D({ frame, night = false, details = [] }) {
  const { fps } = useVideoConfig();
  const look = lookFor(night, details);
  const parkedCar = details.some((d) => String(d).toLowerCase() === "car");
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={W}
        height={H}
        flat
        camera={{ fov: CAM.fov, near: 0.1, far: 4000, position: [0, CAM.y, CAM.z] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <StreetWorld frame={frame} fps={fps} look={look} parkedCar={parkedCar} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
}
