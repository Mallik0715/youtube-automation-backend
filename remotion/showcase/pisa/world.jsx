// The 3D Piazza dei Miracoli: tower (built floor by floor, leaning, curved), soil cross-section, cathedral,
// baptistery, walls, trees, clouds, lead counterweights, soil-extraction drills, barrier and toon characters.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Pen, drawToonCharacter } from "../../world/toon";
import * as TX from "./textures";
import {
  floorsAt, leanAt, curveAt, clayAt, scaffoldAt, leadAt, showLead, LEAD_COUNT, drillAt, ghostAt, axisLineAt,
  barrierAt, skyAt, clamp01, easeOut, backOut, lerp, ramp, BEAT,
} from "./timeline";

const DEG = Math.PI / 180;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ materials (shared)
const M = {};
function mats() {
  if (M.marble) return M;
  M.marble = new THREE.MeshStandardMaterial({ map: TX.marble(), roughness: 0.62, color: "#ffffff" });
  M.marbleDark = new THREE.MeshStandardMaterial({ map: TX.marble(), roughness: 0.7, color: "#ddd3bf" });
  M.column = new THREE.MeshStandardMaterial({ color: "#f7f1e3", roughness: 0.45 });
  M.door = new THREE.MeshStandardMaterial({ color: "#3d3129", roughness: 0.9 });
  M.stone = new THREE.MeshStandardMaterial({ color: "#9b9488", roughness: 0.95 });
  M.lead = new THREE.MeshStandardMaterial({ color: "#8a94a3", roughness: 0.4, metalness: 0.35 });
  M.concrete = new THREE.MeshStandardMaterial({ color: "#c9c4b8", roughness: 0.9 });
  M.wood = new THREE.MeshStandardMaterial({ color: "#9a6b3f", roughness: 0.85 });
  M.yellow = new THREE.MeshStandardMaterial({ color: "#f6b91a", roughness: 0.5 });
  M.steel = new THREE.MeshStandardMaterial({ color: "#a9b2bc", roughness: 0.3, metalness: 0.8 });
  M.roofLead = new THREE.MeshStandardMaterial({ color: "#8d97a6", roughness: 0.55, metalness: 0.2 });
  M.terracotta = new THREE.MeshStandardMaterial({ color: "#c8673f", roughness: 0.8 });
  M.wall = new THREE.MeshStandardMaterial({ color: "#d9b98f", roughness: 0.95 });
  M.ghost = new THREE.MeshBasicMaterial({ color: "#ff4d3a", transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false });
  M.axis = new THREE.MeshBasicMaterial({ color: "#ffd60a", depthTest: false, transparent: true, toneMapped: false });
  M.ref = new THREE.MeshBasicMaterial({ color: "#ffffff", depthTest: false, transparent: true, opacity: 0.9, toneMapped: false });
  for (const n of [12, 24, 8]) {
    M[`core${n}`] = new THREE.MeshStandardMaterial({ map: TX.galleryCore(n), roughness: 0.7 });
    M[`band${n}`] = new THREE.MeshStandardMaterial({ map: TX.arcadeBand(n), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });
  }
  M.base = new THREE.MeshStandardMaterial({ map: TX.baseWall(15), roughness: 0.65 });
  return M;
}

// ------------------------------------------------------------------ tower
export const FLOORS = [
  { kind: "base", h: 6.4 },
  { kind: "gallery", h: 4.0 }, { kind: "gallery", h: 4.0 }, { kind: "gallery", h: 4.0 },
  { kind: "gallery", h: 4.0 }, { kind: "gallery", h: 4.0 }, { kind: "gallery", h: 4.0 },
  { kind: "belfry", h: 3.6 },
];
export const BASE_R = 4.0;

function Ring({ n, r, y0, y1, cr, mat }) {
  const h = y1 - y0;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return (
      <mesh key={i} position={[Math.sin(a) * r, y0 + h / 2, Math.cos(a) * r]} material={mat} castShadow>
        <cylinderGeometry args={[cr, cr * 1.08, h, 10]} />
      </mesh>
    );
  });
}

function Floor({ kind, h, ghost }) {
  const m = mats();
  const G = ghost ? m.ghost : null;
  if (kind === "base") {
    return (
      <group>
        <mesh position={[0, h / 2, 0]} material={G || m.base} castShadow receiveShadow>
          <cylinderGeometry args={[4.0, 4.05, h, 48, 1, false]} />
        </mesh>
        {!ghost && <Ring n={15} r={4.04} y0={0.3} y1={h - 0.6} cr={0.2} mat={m.column} />}
        {!ghost && (
          <mesh position={[0, 1.35, 3.98]} material={m.door}>
            <boxGeometry args={[1.5, 2.7, 0.3]} />
          </mesh>
        )}
        <mesh position={[0, h - 0.2, 0]} material={G || m.marbleDark} castShadow>
          <cylinderGeometry args={[4.4, 4.3, 0.4, 48]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={G || m.marbleDark} receiveShadow>
          <cylinderGeometry args={[4.35, 4.45, 0.5, 48]} />
        </mesh>
      </group>
    );
  }
  const belfry = kind === "belfry";
  const coreR = belfry ? 2.85 : 3.55, colR = belfry ? 3.12 : 4.08, n = belfry ? 12 : 24, slabR = belfry ? 3.35 : 4.4;
  const bandH = belfry ? 0.8 : 0.95;
  return (
    <group>
      <mesh position={[0, 0.16, 0]} material={G || m.marbleDark} castShadow receiveShadow>
        <cylinderGeometry args={[slabR, slabR - 0.05, 0.32, 48]} />
      </mesh>
      <mesh position={[0, h / 2, 0]} material={G || m[belfry ? "core8" : "core12"]} castShadow receiveShadow>
        <cylinderGeometry args={[coreR, coreR, h, 40]} />
      </mesh>
      {!ghost && <Ring n={n} r={colR} y0={0.32} y1={h - bandH + 0.05} cr={belfry ? 0.12 : 0.13} mat={m.column} />}
      {!ghost && (
        <mesh position={[0, h - bandH / 2, 0]} material={m[`band${n}`]} castShadow>
          <cylinderGeometry args={[colR + 0.1, colR + 0.1, bandH, 64, 1, true]} />
        </mesh>
      )}
      {belfry && (
        <group>
          <mesh position={[0, h + 0.14, 0]} material={G || m.marbleDark} castShadow>
            <cylinderGeometry args={[3.4, 3.35, 0.28, 40]} />
          </mesh>
          <mesh position={[0, h + 0.28, 0]} scale={[1, 0.3, 1]} material={G || m.roofLead} castShadow>
            <sphereGeometry args={[2.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Nested floor chain: each storey sits on the one below; upper storeys bend back (the curve) */
function Chain({ i, floors, curve, ghost, axis }) {
  if (i >= FLOORS.length) return null;
  const f = clamp01(floors - i);
  if (f <= 0) return null;
  const F = FLOORS[i];
  const grow = f >= 1 ? 1 : backOut(f);
  const sy = Math.max(0.02, grow);
  const bend = i >= 3 ? curve * DEG : 0;
  return (
    <group rotation={[0, 0, bend]}>
      <group scale={[1, sy, 1]}>
        <Floor kind={F.kind} h={F.h} ghost={ghost} />
        {axis > 0 && (
          <mesh position={[0, F.h / 2, 0]} material={M.axis} renderOrder={20}>
            <cylinderGeometry args={[0.24, 0.24, F.h, 12]} />
          </mesh>
        )}
      </group>
      <group position={[0, F.h * Math.min(1, sy), 0]}>
        <Chain i={i + 1} floors={floors} curve={curve} ghost={ghost} axis={axis} />
      </group>
    </group>
  );
}

export function Tower({ t, cut, ghost = false, leanOverride = null }) {
  mats();
  const lean = leanOverride ?? leanAt(t);
  const floors = ghost ? 8 : floorsAt(t);
  const axis = ghost ? 0 : axisLineAt(t);
  M.axis.opacity = 0.95 * axis;
  const sink = Math.sin(lean * DEG) * (BASE_R + 0.8);
  return (
    <group>
      <group position={[0, -sink * 0.5, 0]} rotation={[0, 0, -lean * DEG]}>
        {!ghost && (
          // foundation: in the cross-section only its back half exists, with a flat cut face
          <group>
            <mesh position={[0, -1.6, 0]} material={M.stone} castShadow receiveShadow>
              <cylinderGeometry args={[4.8, 4.8, 3.2, 40, 1, false, cut ? Math.PI / 2 : 0, cut ? Math.PI : Math.PI * 2]} />
            </mesh>
            {cut && (
              <mesh position={[0, -1.6, 0.001]} material={M.stone}>
                <planeGeometry args={[9.6, 3.2]} />
              </mesh>
            )}
          </group>
        )}
        <Chain i={0} floors={floors} curve={curveAt(t)} ghost={ghost} axis={axis} />
        {axis > 0 &&
          // dashed straight line continuing the lower floors' axis: the yellow curve bends away from it
          Array.from({ length: 12 }, (_, j) => (
            <mesh key={j} position={[0, 1.5 + j * 3, 0]} material={M.ref} renderOrder={19}>
              <boxGeometry args={[0.38, 1.8, 0.38]} />
            </mesh>
          ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ ground + cross-section
const LAYERS = [
  { key: "top", y0: -3.2, y1: -0.35, base: "#8b5a35", dots: ["#6f4425", "#a87448", "#5b3820"] },
  { key: "silt", y0: -8, y1: -3.2, base: "#caa36b", dots: ["#b38a52", "#dcbb85", "#a57c48"] },
  { key: "clay", y0: -17, y1: -8, base: "#7e93a6", dots: ["#6b8094", "#95a9bb", "#5d7184"], clay: true },
  { key: "sand", y0: -30, y1: -17, base: "#c08f50", dots: ["#a87a3f", "#d8a866", "#8f6531"] },
];

export function Ground({ t, cut }) {
  mats();
  const clay = clayAt(t);
  const lawnMat = useMemo(() => new THREE.MeshStandardMaterial({ map: TX.lawn(), roughness: 0.95 }), []);
  const paveMat = useMemo(() => new THREE.MeshStandardMaterial({ map: TX.paving(), roughness: 0.9 }), []);
  const layerMats = useMemo(() => LAYERS.map((L) => new THREE.MeshStandardMaterial({ map: TX.soil(L.key, L.base, L.dots), roughness: 1 })), []);
  // settled clay: darker, denser
  layerMats[2].color.set(new THREE.Color("#ffffff").lerp(new THREE.Color("#a7a1b8"), clay));
  return (
    <group>
      {/* back half (always): lawn top */}
      <mesh position={[0, -0.2, -150]} material={lawnMat} receiveShadow>
        <boxGeometry args={[600, 0.4, 300]} />
      </mesh>
      {/* front half: hidden in the cross-section shots */}
      {!cut && (
        <mesh position={[0, -0.2, 150]} material={lawnMat} receiveShadow>
          <boxGeometry args={[600, 0.4, 300]} />
        </mesh>
      )}
      {/* paving around the tower and the path to the cathedral */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={paveMat} receiveShadow>
        <circleGeometry args={[9.5, 64, 0, cut ? Math.PI : Math.PI * 2]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-40, 0.015, -14]} material={paveMat} receiveShadow>
        <planeGeometry args={[110, 7]} />
      </mesh>
      {!cut && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 40]} material={paveMat} receiveShadow>
          <planeGeometry args={[6, 64]} />
        </mesh>
      )}
      {/* soil layers: only seen through the cut face */}
      {cut &&
        LAYERS.map((L, i) => (
          <mesh key={L.key} position={[0, (L.y0 + L.y1) / 2, -40]} material={layerMats[i]}>
            <boxGeometry args={[240, L.y1 - L.y0, 80]} />
          </mesh>
        ))}
      {cut && <ClayWater t={t} clay={clay} />}
    </group>
  );
}

/** water droplets inside the soft clay that drift up and out as it settles */
function ClayWater({ t, clay }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7fd3ff", roughness: 0.15, emissive: "#2a8fd0", emissiveIntensity: 0.35, transparent: true }), []);
  const settling = t >= BEAT.settle.start && t < BEAT.banana.start;
  mat.opacity = 1 - (settling ? clamp01((clay - 0.75) * 4) : 0);
  if (mat.opacity <= 0.01 || t < BEAT.start.start) return null;
  return Array.from({ length: 34 }, (_, i) => {
    const x = (hash(i) - 0.5) * 40;
    const baseY = -16 + hash(i + 50) * 7.5;
    const rise = settling ? clay * (8 + hash(i + 9) * 4) : 0;
    const y = baseY + rise + Math.sin(t * 2 + i) * 0.15;
    if (y > -0.6) return null;
    return (
      <mesh key={i} position={[x, y, 0.35]} material={mat}>
        <sphereGeometry args={[0.32 + hash(i + 3) * 0.2, 10, 8]} />
      </mesh>
    );
  });
}

// ------------------------------------------------------------------ sky, light, clouds
export function skyState(t) {
  const s = skyAt(t);
  let elev, az = 0.62;
  if (s.timelapse >= 0) {
    elev = Math.sin(s.sunAngle) * 1.1;
    az = Math.cos(s.sunAngle) * 1.3;
  } else elev = s.sunAngle;
  const day = clamp01(elev * 2.2 + 0.15);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(Math.max(elev, 0.05)), Math.max(0.08, Math.sin(Math.max(elev, 0.05))), Math.cos(az) * Math.cos(Math.max(elev, 0.05)) * 0.8 + 0.25).normalize();
  const g = s.golden;
  const top = new THREE.Color("#0b1530").lerp(new THREE.Color("#2f86e6"), day).lerp(new THREE.Color("#3c7fd6"), g * 0.6);
  const horizon = new THREE.Color("#1d2a4c").lerp(new THREE.Color("#bfe6ff"), day).lerp(new THREE.Color("#ffd29a"), g * 0.75);
  const sunCol = new THREE.Color("#fff3df").lerp(new THREE.Color("#ffc27a"), g);
  return { dir, day, top, horizon, sunCol, golden: g, timelapse: s.timelapse };
}

const SKY_VERT = `varying vec3 vW; void main(){ vW = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float day;
varying vec3 vW;
void main(){
  float h = clamp(vW.y, -0.2, 1.0);
  vec3 c = mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55));
  float s = max(dot(normalize(vW), normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 18.0) * 0.28) * day;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export function Sky({ sky }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, day: { value: 1 } },
  }), []);
  mat.uniforms.top.value.copy(sky.top);
  mat.uniforms.horizon.value.copy(sky.horizon);
  mat.uniforms.sunDir.value.copy(sky.dir);
  mat.uniforms.sunCol.value.copy(sky.sunCol);
  mat.uniforms.day.value = sky.day;
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}

export function Lights({ sky }) {
  const p = sky.dir.clone().multiplyScalar(120);
  const ambient = lerp(0.18, 0.45, sky.day);
  return (
    <group>
      <hemisphereLight args={["#d4ecff", "#5f8f3e", lerp(0.25, 1.25, sky.day)]} />
      <ambientLight intensity={ambient} color={sky.golden > 0.3 ? "#ffe2c0" : "#ffffff"} />
      <directionalLight
        position={[p.x, p.y, p.z]}
        intensity={lerp(0.12, 3.1, sky.day)}
        color={sky.day < 0.2 ? "#9db6ff" : sky.sunCol}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={1}
        shadow-camera-far={320}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </group>
  );
}

const CLOUDS = Array.from({ length: 16 }, (_, i) => {
  const a = -0.9 + (i / 16) * 3.4 + hash(i) * 0.2; // spread around the back + side
  const r = 260 + hash(i + 7) * 160;
  return { x: Math.sin(a) * r * -1, z: -Math.cos(a) * r, y: 70 + hash(i + 3) * 70, s: 10 + hash(i + 5) * 10, n: 5 + Math.floor(hash(i + 9) * 4), seed: i };
});

export function Clouds({ t, sky }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.35, fog: false }), []);
  mat.emissiveIntensity = lerp(0.03, 0.42, sky.day);
  mat.color.set(sky.golden > 0 ? new THREE.Color("#ffffff").lerp(new THREE.Color("#ffe1c4"), sky.golden) : "#ffffff");
  const drift = sky.timelapse >= 0 ? sky.timelapse * 160 : t * 1.4;
  return CLOUDS.map((c) => (
    <group key={c.seed} position={[c.x + drift, c.y, c.z]} scale={c.s}>
      {Array.from({ length: c.n }, (_, j) => (
        <mesh key={j} material={mat} position={[(j - c.n / 2) * 0.85 + hash(c.seed * 10 + j) * 0.4, Math.sin(j * 1.7) * 0.25 + (j % 2) * 0.3, hash(c.seed + j) * 0.6]} scale={[1, 0.8, 0.9]}>
          <sphereGeometry args={[0.7 + hash(c.seed * 3 + j) * 0.55, 14, 10]} />
        </mesh>
      ))}
    </group>
  ));
}

// ------------------------------------------------------------------ piazza buildings + greenery
function Duomo() {
  const m = mats();
  const facade = useMemo(() => {
    const mm = new THREE.MeshStandardMaterial({ map: TX.galleryCore(24).clone(), roughness: 0.7 });
    mm.map.repeat.set(1.2, 1);
    mm.map.needsUpdate = true;
    return mm;
  }, []);
  return (
    <group position={[-50, 0, -40]}>
      {/* aisles */}
      <mesh position={[0, 7, 0]} material={facade} castShadow receiveShadow><boxGeometry args={[62, 14, 26]} /></mesh>
      {/* nave */}
      <mesh position={[0, 15, 0]} material={facade} castShadow receiveShadow><boxGeometry args={[62, 16, 13]} /></mesh>
      <mesh position={[0, 25.2, 0]} rotation={[Math.PI / 6, 0, Math.PI / 2]} material={m.roofLead} castShadow>
        <cylinderGeometry args={[7.6, 7.6, 62, 3]} />
      </mesh>
      {/* transept */}
      <mesh position={[8, 13, 0]} material={facade} castShadow receiveShadow><boxGeometry args={[12, 22, 46]} /></mesh>
      <mesh position={[8, 26, 0]} rotation={[Math.PI / 6, 0, 0]} material={m.roofLead} castShadow>
        <cylinderGeometry args={[7, 7, 46, 3]} />
      </mesh>
      {/* dome at the crossing */}
      <mesh position={[8, 30, 0]} material={m.marble} castShadow><cylinderGeometry args={[5.2, 5.4, 5, 24]} /></mesh>
      <mesh position={[8, 32.5, 0]} scale={[1, 0.85, 1]} material={m.roofLead} castShadow>
        <sphereGeometry args={[5.3, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* west facade gable */}
      <mesh position={[-31.2, 24, 0]} rotation={[0, 0, 0]} material={m.marble} castShadow>
        <boxGeometry args={[0.8, 16, 13.2]} />
      </mesh>
    </group>
  );
}

function Baptistery() {
  const m = mats();
  return (
    <group position={[-112, 0, -40]}>
      <mesh position={[0, 8, 0]} material={m.base} castShadow receiveShadow><cylinderGeometry args={[12, 12.2, 16, 48]} /></mesh>
      <mesh position={[0, 16.4, 0]} material={m.marbleDark}><cylinderGeometry args={[12.6, 12.4, 0.8, 48]} /></mesh>
      <mesh position={[0, 21, 0]} material={m.core24} castShadow><cylinderGeometry args={[10.6, 11.6, 9, 48]} /></mesh>
      <mesh position={[0, 25.5, 0]} scale={[1, 0.95, 1]} material={m.terracotta} castShadow>
        <sphereGeometry args={[10.8, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 36.6, 0]} material={m.roofLead}><cylinderGeometry args={[1.6, 2.4, 2.6, 16]} /></mesh>
    </group>
  );
}

function CityWall() {
  const m = mats();
  const merlons = [];
  for (let x = -300; x <= 300; x += 5) merlons.push(x);
  return (
    <group position={[0, 0, -95]}>
      <mesh position={[0, 5, 0]} material={m.wall} receiveShadow castShadow><boxGeometry args={[600, 10, 2.4]} /></mesh>
      {merlons.map((x) => (
        <mesh key={x} position={[x, 10.9, 0]} material={m.wall}><boxGeometry args={[2.6, 1.8, 2.4]} /></mesh>
      ))}
    </group>
  );
}

function Hills() {
  const mats2 = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#7aa86a", roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: "#93b9a6", roughness: 1 }),
  ], []);
  return [
    [-380, -520, 220, 60, 0], [-80, -560, 260, 75, 1], [260, -520, 230, 55, 0], [520, -450, 200, 70, 1], [-620, -380, 220, 50, 1],
  ].map(([x, z, r, h, k], i) => (
    <mesh key={i} position={[x, -6, z]} scale={[1, h / r, 0.7]} material={mats2[k]}>
      <sphereGeometry args={[r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  ));
}

const TREES = (() => {
  const out = [];
  for (let i = 0; i < 26; i++) {
    const x = -150 + i * 12 + hash(i) * 5;
    out.push({ x, z: -84 + hash(i + 2) * 4, kind: i % 3 ? "cypress" : "round", s: 0.9 + hash(i + 4) * 0.4 });
  }
  for (const [x, z] of [[34, -20], [40, -8], [36, 8], [46, 22], [-24, 26], [-34, 34], [52, -32], [28, 40]]) out.push({ x, z, kind: "cypress", s: 1 + hash(x) * 0.3 });
  for (const [x, z] of [[60, 0], [66, 18], [-60, 30], [70, -40]]) out.push({ x, z, kind: "round", s: 1.2 });
  return out;
})();

function Trees({ cut }) {
  const leaf = useMemo(() => [new THREE.MeshStandardMaterial({ color: "#2f6b2a", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#4f9a3a", roughness: 0.9 })], []);
  const bark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6b4b30" }), []);
  return TREES.filter((tr) => !(cut && tr.z > -1)).map((tr, i) => (
    <group key={i} position={[tr.x, 0, tr.z]} scale={tr.s}>
      <mesh position={[0, 1, 0]} material={bark} castShadow><cylinderGeometry args={[0.25, 0.35, 2, 8]} /></mesh>
      {tr.kind === "cypress" ? (
        <mesh position={[0, 6, 0]} scale={[1, 3.2, 1]} material={leaf[0]} castShadow><sphereGeometry args={[1.6, 14, 12]} /></mesh>
      ) : (
        <group>
          <mesh position={[0, 4.6, 0]} material={leaf[1]} castShadow><sphereGeometry args={[3, 16, 12]} /></mesh>
          <mesh position={[1.6, 3.8, 0.6]} material={leaf[1]} castShadow><sphereGeometry args={[2.1, 14, 10]} /></mesh>
          <mesh position={[-1.5, 4, -0.4]} material={leaf[1]} castShadow><sphereGeometry args={[2.2, 14, 10]} /></mesh>
        </group>
      )}
    </group>
  ));
}

export function Piazza({ cut }) {
  return (
    <group>
      <Duomo />
      <Baptistery />
      <CityWall />
      <Hills />
      <Trees cut={cut} />
    </group>
  );
}

// ------------------------------------------------------------------ story props
export function Scaffold({ t }) {
  if (!scaffoldAt(t)) return null;
  const m = mats();
  const top = Math.max(2, Math.min(36, floorsAt(t) >= 1 ? 6.4 + (Math.min(floorsAt(t), 7) - 1) * 4 + 1.5 : floorsAt(t) * 6.4 + 1));
  const lean = leanAt(t) * DEG;
  const poles = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    poles.push(
      <mesh key={i} position={[Math.sin(a) * 5.4, top / 2, Math.cos(a) * 5.4]} material={m.wood} castShadow>
        <cylinderGeometry args={[0.09, 0.09, top, 6]} />
      </mesh>
    );
  }
  const rings = [];
  for (let y = 2; y < top; y += 3) {
    rings.push(
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.wood}>
        <torusGeometry args={[5.4, 0.07, 6, 40]} />
      </mesh>
    );
  }
  return <group rotation={[0, 0, -lean]}>{poles}{rings}</group>;
}

/** lead ingots stacked on a concrete collar on the high (north, -x) side */
export function Lead({ t, cut }) {
  if (!showLead(t)) return null;
  const m = mats();
  const n = leadAt(t);
  const items = [];
  for (let i = 0; i < LEAD_COUNT; i++) {
    const layer = Math.floor(i / 10), j = i % 10;
    const a = Math.PI * (0.72 + (j / 9) * 0.56) + (layer % 2) * 0.03;
    const r = 6.3;
    const x = Math.cos(a) * r, z = -Math.sin(a) * r;
    if (cut && z > 0.4) continue;
    const k = clamp01(n - i);
    if (k <= 0) continue;
    const fall = 1 - easeOut(Math.min(1, k * 1.25));
    const y = 0.75 + layer * 0.5 + 0.25 + fall * 14;
    items.push(
      <mesh key={i} position={[x, y, z]} rotation={[0, -a + Math.PI / 2, (1 - k) * 0.4]} material={m.lead} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.48, 0.85]} />
      </mesh>
    );
  }
  return (
    <group>
      <mesh position={[0, 0.38, 0]} material={m.concrete} castShadow receiveShadow>
        <cylinderGeometry args={[7.3, 7.3, 0.75, 48, 1, true, cut ? Math.PI / 2 : 0, cut ? Math.PI : Math.PI * 2]} />
      </mesh>
      <mesh position={[0, 0.74, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.concrete} receiveShadow>
        <ringGeometry args={[5.2, 7.3, 48, 1, cut ? 0 : 0, cut ? Math.PI : Math.PI * 2]} />
      </mesh>
      {items}
    </group>
  );
}

/** inclined augers that pull soil out from under the north side, and the growing spoil heap */
export function Drills({ t }) {
  const soilMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7d5a3a", roughness: 1 }), []);
  const d = drillAt(t);
  if (!d.on) return null;
  const m = mats();
  const augers = [];
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const entry = new THREE.Vector3(-15.5 - k * 1.4, 0, 0.5 + k * 0.3);
    const tip = new THREE.Vector3(-4.5 + k * 1.2, -4.6 - k * 0.6, 0.5 + k * 0.3);
    const dir = tip.clone().sub(entry);
    const len = dir.length();
    dir.normalize();
    const reach = len * d.in;
    const mid = entry.clone().addScaledVector(dir, reach / 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    augers.push(
      <group key={k}>
        <mesh position={mid} quaternion={q} material={m.steel} castShadow>
          <cylinderGeometry args={[0.2, 0.2, Math.max(0.01, reach), 10]} />
        </mesh>
        {/* spinning flights */}
        {Array.from({ length: 12 }, (_, j) => {
          const s = ((j / 12 + t * 1.6) % 1) * reach;
          const p = entry.clone().addScaledVector(dir, s);
          return (
            <mesh key={j} position={p} quaternion={q} material={m.steel}>
              <torusGeometry args={[0.36, 0.06, 6, 14]} />
            </mesh>
          );
        })}
      </group>
    );
    // soil crumbs travelling up the auger
    if (d.soil > 0) {
      for (let j = 0; j < 10; j++) {
        const s = 1 - ((j / 10 + t * 0.9 + k * 0.13) % 1);
        const p = entry.clone().addScaledVector(dir, s * reach);
        parts.push(
          <mesh key={`${k}-${j}`} position={[p.x, p.y + 0.3, p.z + 0.25]} material={soilMat}>
            <sphereGeometry args={[0.22 + hash(j + k * 10) * 0.12, 8, 6]} />
          </mesh>
        );
      }
    }
  }
  const heap = 0.3 + d.soil * 2.4;
  return (
    <group>
      {augers}
      {parts}
      {/* drilling rig on the surface */}
      <group position={[-18.5, 0, -2]}>
        <mesh position={[0, 0.9, 0]} material={m.yellow} castShadow><boxGeometry args={[3.2, 1.8, 2.2]} /></mesh>
        <mesh position={[0.9, 3.4, 0]} rotation={[0, 0, -0.62]} material={m.yellow} castShadow><boxGeometry args={[0.35, 5, 0.35]} /></mesh>
        <mesh position={[-0.6, 2.1, 0]} material={m.steel}><boxGeometry args={[1.2, 0.8, 1.6]} /></mesh>
      </group>
      <mesh position={[-22.5, heap / 2, -3.5]} material={soilMat} castShadow>
        <coneGeometry args={[heap * 1.3, heap, 18]} />
      </mesh>
    </group>
  );
}

export function Barrier({ t }) {
  const tapeMat = useMemo(() => new THREE.MeshStandardMaterial({ map: TX.tape(), roughness: 0.6, side: THREE.DoubleSide }), []);
  const signMat = useMemo(() => new THREE.MeshBasicMaterial({ map: TX.labelTex("CLOSED", { bg: "#ffde2e", accent: "#e0241b", sub: "CHIUSO · 1990" }), transparent: true, toneMapped: false }), []);
  if (!barrierAt(t)) return null;
  const m = mats();
  const k = ramp(t, BEAT.closed.start, BEAT.closed.start + 0.01);
  return (
    <group position={[0, 0, 6.6]} scale={[1, k, 1]}>
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.55, 0]} material={m.concrete} castShadow><cylinderGeometry args={[0.12, 0.16, 1.1, 10]} /></mesh>
          <mesh position={[0, 0.05, 0]} material={m.lead}><cylinderGeometry args={[0.32, 0.36, 0.1, 14]} /></mesh>
        </group>
      ))}
      {[0.95, 0.55].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.sin(t * 3 + y) * 0.01]} material={tapeMat}>
          <planeGeometry args={[5.2, 0.16]} />
        </mesh>
      ))}
      <mesh position={[0, 2.75, -2.35]} material={signMat}>
        <planeGeometry args={[2.6, 0.65]} />
      </mesh>
    </group>
  );
}

export function Shovel({ at }) {
  const m = mats();
  return (
    <group position={at} rotation={[0.18, 0.4, -0.2]}>
      <mesh position={[0, 0.85, 0]} material={m.wood} castShadow><cylinderGeometry args={[0.035, 0.035, 1.4, 8]} /></mesh>
      <mesh position={[0, 1.58, 0]} rotation={[0, 0, Math.PI / 2]} material={m.wood}><cylinderGeometry args={[0.04, 0.04, 0.26, 8]} /></mesh>
      <mesh position={[0, 0.12, 0]} material={m.steel} castShadow><boxGeometry args={[0.28, 0.36, 0.035]} /></mesh>
    </group>
  );
}

// ------------------------------------------------------------------ labels (3D signboards facing camera)
const _o = new THREE.Object3D();
export function Label({ text, sub, at, to, k, camPos, accent }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: TX.labelTex(text, { sub, accent }), transparent: true, depthTest: false, toneMapped: false }), [text, sub, accent]);
  const lineMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1b26", depthTest: false, toneMapped: false }), []);
  if (k <= 0.001) return null;
  _o.position.set(...at);
  _o.lookAt(camPos[0], camPos[1], camPos[2]);
  const s = backOut(k);
  const dist = Math.hypot(camPos[0] - at[0], camPos[1] - at[1], camPos[2] - at[2]);
  const w = dist * 0.16;
  // pointer line from the label to the thing it names
  const a = new THREE.Vector3(...at), b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <group>
      <mesh position={mid} quaternion={q} material={lineMat} renderOrder={29} scale={[1, k, 1]}>
        <cylinderGeometry args={[w * 0.012, w * 0.012, dir.length(), 6]} />
      </mesh>
      <mesh position={b} material={lineMat} renderOrder={29} scale={k}>
        <sphereGeometry args={[w * 0.035, 10, 8]} />
      </mesh>
      <mesh position={at} quaternion={_o.quaternion.clone()} scale={[w * s, w * 0.25 * s, 1]} material={mat} renderOrder={30}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ toon characters (billboard cards)
export const LOOKS = {
  engineer: { skin: "#f2c08a", shirt: "#ff7a1a", pants: "#27324b", shoes: "#1c1c1c", hat: "hardhat", vest: true, hair: "#2b1d14" },
  builder: { skin: "#eab37f", shirt: "#9c6a3a", pants: "#5a4632", shoes: "#3b2a1c", cap: "#6a3d22", hair: "#3a2414" },
  builder2: { skin: "#c98d5c", shirt: "#6f8a43", pants: "#4a3c2c", shoes: "#2e2218", hair: "#1c140e", mustache: true },
  tourist: { skin: "#ffd9b8", shirt: "#ff4f8b", pants: "#2d6cdf", shoes: "#ffffff", hair: "#d9a13b", bun: true, bottom: "pants" },
  tourist2: { skin: "#8d5a3b", shirt: "#16b3a5", pants: "#efe8d8", shoes: "#2a2a2a", hair: "#151010", glasses: true },
};
const SU = 0.00205;
const CHAR_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const charTex = new Map();
function toonTexture(who, st) {
  const key = `${who}|${st.emotion}|${st.blink}|${st.wave}|${st.facing}|${st.walk}|${st.phase}`;
  if (charTex.has(key)) return charTex.get(key);
  const k = 1.7;
  const c = document.createElement("canvas");
  c.width = 600 * k;
  c.height = 1000 * k;
  const g = c.getContext("2d");
  g.setTransform(k, 0, 0, k, 0, 0);
  drawToonCharacter(new Pen(g), LOOKS[who], {
    emotion: st.emotion, blink: st.blink, wave: st.wave, facing: st.facing, walk: st.walk, walkPhase: st.phase, seed: (who.length % 5) + 2, light: -2.2,
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  charTex.set(key, tex);
  return tex;
}

export function Actor({ who, at, t, emotion, wave = 0, walk = null, camPos, since = 0 }) {
  const blobMat = useMemo(() => new THREE.MeshBasicMaterial({ map: TX.blob(), transparent: true, depthWrite: false }), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false }), []);
  const local = t - since;
  // gentle idle: blink every ~3s, breathing bob, tiny pop when the shot starts
  const blink = (local + who.length * 0.37) % 3.1 < 0.12;
  const walking = walk && local < 2.2;
  const pos = walking ? [at[0] + walk[0] * local, at[1], at[2] + walk[1] * local] : at;
  const phase = walking ? Math.round(((local * 5) % (Math.PI * 2)) / (Math.PI * 2) * 12) / 12 * Math.PI * 2 : 0;
  const waveQ = wave ? Math.round((0.75 + 0.25 * Math.sin(local * 5)) * 4) / 4 : 0;
  const facing = camPos[0] > pos[0] ? 1 : -1;
  mat.map = toonTexture(who, { emotion, blink, wave: waveQ, facing, walk: walking ? 1 : 0, phase });
  mat.needsUpdate = true;
  const yaw = Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]);
  const pop = backOut(clamp01(local / 0.35));
  const breathe = 1 + Math.sin(local * 2.4 + who.length) * 0.012;
  return (
    <group position={pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={blobMat} scale={[1.3, 0.8, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh geometry={CHAR_GEO} material={mat} rotation={[0, yaw, 0]} scale={[pop, pop * breathe, 1]} />
    </group>
  );
}
