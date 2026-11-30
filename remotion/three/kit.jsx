// Shared building blocks for the 3D scenes: the two-tone toon material, ink outlines, painted canvas textures,
// the gradient sky and glow sprites. Every scene builds its objects once and only moves them per frame, and
// nothing here uses Math.random, so any frame renders the same on every machine (Remotion renders frames
// out of order, in several tabs at once).
//
// The two-tone lighting and the sky-by-elevation ideas follow mromidev/claude-animated-shorts (MIT,
// Copyright (c) 2026 Mr omi), templates/bridge/shade.ts and world.ts, rewritten as small standalone shaders.
import * as THREE from "three";
import { INK } from "./look";

/** Deterministic 0..1 noise from a number */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Khronos PBR Neutral tone mapping, applied in our own shaders so the look never depends on the renderer setting
const TM = /* glsl */ `
vec3 neutralTM(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < 0.76) return c;
  float d = 0.24;
  float np = 1.0 - d * d / (peak + d - 0.76);
  c *= np / peak;
  float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}`;

const VERT = /* glsl */ `
uniform vec2 uUvRep;
varying vec3 vN; varying vec2 vUv; varying float vDepth;
void main() {
  vUv = uv * uUvRep;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

// albedo x mix(shade, lit, sunTerm), with a soft terminator and up-facing faces a little brighter (shade.ts TWO_TONE)
const FRAG = TM + /* glsl */ `
uniform vec3 uAlb; uniform sampler2D uMap; uniform float uUseMap;
uniform vec3 uEmit; uniform sampler2D uEmitMap; uniform float uUseEmitMap;
uniform vec3 uSun; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uLift;
uniform float uLambert; uniform float uSideK; uniform float uTerm; uniform float uSoft;
uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform float uFogK;
varying vec3 vN; varying vec2 vUv; varying float vDepth;
void main() {
  vec3 n = normalize(vN);
  vec3 alb = uAlb;
  if (uUseMap > 0.5) alb *= texture2D(uMap, vUv).rgb;
  float ndl = max(dot(n, uSun), 0.0);
  float term = smoothstep(0.0, uTerm, ndl);
  float skyK = mix(uSideK, 1.0, 0.5 + 0.5 * n.y);
  vec3 lit = uLit * mix(1.0, ndl, uLambert);
  vec3 shade = mix(uShade, uLit, uSoft);
  vec3 c = alb * mix(shade, lit, term) * skyK + uLift * (1.0 - term);
  vec3 e = uEmit;
  if (uUseEmitMap > 0.5) e *= texture2D(uEmitMap, vUv).rgb;
  c += e;
  c = mix(c, uFog, smoothstep(uFogNear, uFogFar, vDepth) * uFogK);
  gl_FragColor = vec4(neutralTM(c), 1.0);
  #include <colorspace_fragment>
}`;

// Inverted hull: the back faces pushed out by a fixed number of PIXELS (so lines are the same width near and far),
// thinning a little with distance and fading into the fog like everything else.
// uMode 0 = box (grow each axis), 1 = round (grow from the centre), 2 = cylinder (round in xz, box in y)
const INK_VERT = /* glsl */ `
uniform float uInkPx; uniform float uPxK; uniform float uMode;
varying float vDepth;
void main() {
  float d = -(modelViewMatrix * vec4(position, 1.0)).z;
  float w = uInkPx * mix(1.0, 0.6, smoothstep(25.0, 140.0, d)) * d * uPxK;
  vec3 dir;
  if (uMode < 0.5) dir = sign(position);
  else if (uMode < 1.5) dir = normalize(position);
  else {
    float l = length(position.xz);
    vec2 r = l > 1e-4 ? position.xz / l : vec2(0.0);
    dir = vec3(r.x, sign(position.y), r.y);
  }
  vec4 mv = modelViewMatrix * vec4(position + dir * w, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const INK_FRAG = TM + /* glsl */ `
uniform vec3 uInk; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar;
varying float vDepth;
void main() {
  gl_FragColor = vec4(neutralTM(mix(uInk, uFog, smoothstep(uFogNear, uFogFar, vDepth))), 1.0);
  #include <colorspace_fragment>
}`;

const SKY_VERT = /* glsl */ `
varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = TM + /* glsl */ `
uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
void main() {
  float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
  vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
  c = mix(c, c2, smoothstep(e.x, e.y, el));
  c = mix(c, c3, smoothstep(e.y, e.z, el));
  c = mix(c, c4, smoothstep(e.z, e.w, el));
  gl_FragColor = vec4(neutralTM(c), 1.0);
  #include <colorspace_fragment>
}`;

const texCache = new Map();
/** A texture painted with Canvas2D, cached by key (scenes rebuild when a shot changes, the paint is reused) */
export function paint(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

/** Soft round spot, white, for glows and light pools (tint it with the material colour) */
export const glowTex = () => paint("glow", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.45)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

export const discTex = () => paint("disc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 56, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

/**
 * One scene's toolkit: shared light uniforms (change them once, every material follows), material caches and
 * helpers that add meshes (with or without ink) to `root`.
 */
export class Kit {
  constructor(look) {
    this.look = look;
    this.root = new THREE.Group();
    this.U = {
      uSun: { value: new THREE.Vector3(...look.sun).normalize() },
      uLit: { value: new THREE.Vector3(...look.lit) },
      uShade: { value: new THREE.Vector3(...look.shade) },
      uLift: { value: new THREE.Vector3(...look.lift) },
      uLambert: { value: look.lambert },
      uSideK: { value: look.sideK },
      uTerm: { value: look.term },
      uFog: { value: new THREE.Color(look.fog) },
      uFogNear: { value: look.fogNear },
      uFogFar: { value: look.fogFar },
    };
    this.inkU = { uInkPx: { value: look.inkPx }, uPxK: { value: 0.0003 }, uInk: { value: new THREE.Color(INK) } };
    this.mats = new Map();
    this.inkMats = [];
  }

  /** Two-tone toon material. emit = glow colour (night windows, lamps), soft = 0..1 lift of the shaded side */
  mat(color, { map = null, emit = null, emitMap = null, soft = 0, fogK = 1, rep = [1, 1] } = {}) {
    const key = !map && !emitMap ? `${color}|${emit}|${soft}|${fogK}` : null;
    if (key && this.mats.has(key)) return this.mats.get(key);
    const m = new THREE.ShaderMaterial({
      uniforms: {
        ...this.U,
        uAlb: { value: new THREE.Color(color) },
        uMap: { value: map }, uUseMap: { value: map ? 1 : 0 },
        uEmit: { value: new THREE.Color(emit || "#000000") },
        uEmitMap: { value: emitMap }, uUseEmitMap: { value: emitMap ? 1 : 0 },
        uSoft: { value: soft }, uFogK: { value: fogK },
        uUvRep: { value: new THREE.Vector2(...rep) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    if (key) this.mats.set(key, m);
    return m;
  }

  inkMat(mode) {
    if (!this.inkMats[mode]) {
      this.inkMats[mode] = new THREE.ShaderMaterial({
        uniforms: { ...this.inkU, uMode: { value: mode }, uFog: this.U.uFog, uFogNear: this.U.uFogNear, uFogFar: this.U.uFogFar },
        vertexShader: INK_VERT,
        fragmentShader: INK_FRAG,
        side: THREE.BackSide,
      });
    }
    return this.inkMats[mode];
  }

  /** Keep the ink width in pixels right for this camera (call once per frame) */
  setCamera(cam, heightPx = 1920) {
    this.inkU.uPxK.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / heightPx;
  }

  /** Add a mesh at (x, y, z); ink: false | "box" | "round" | "cyl" */
  add(geo, mat, x, y, z, { ink = false, parent = this.root, rot = null } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (rot) g.rotation.set(...rot);
    g.add(new THREE.Mesh(geo, mat));
    if (ink) g.add(new THREE.Mesh(geo, this.inkMat({ box: 0, round: 1, cyl: 2 }[ink])));
    parent.add(g);
    return g;
  }

  box(w, h, d, color, x, y, z, opts = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), typeof color === "string" ? this.mat(color) : color, x, y, z, { ink: "box", ...opts });
  }

  /** A flat panel on a wall facing +z: an ink frame with the glass / board slightly in front */
  panel(w, h, mat, x, y, z, frame = 0.05) {
    this.box(w + frame * 2, h + frame * 2, 0.06, this.mat(INK, { soft: 1 }), x, y, z + 0.03, { ink: false });
    return this.box(w, h, 0.1, mat, x, y, z + 0.05, { ink: false });
  }

  /** Big gradient sky dome; keep it centred on the camera */
  sky(look) {
    const c = look.sky.c.map((h) => new THREE.Color(h));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: c[0] }, c1: { value: c[1] }, c2: { value: c[2] }, c3: { value: c[3] }, c4: { value: c[4] },
        e: { value: new THREE.Vector4(...look.sky.e.slice(1).map((d) => (d * Math.PI) / 180)) },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), m);
    s.renderOrder = -10;
    s.frustumCulled = false;
    this.root.add(s);
    return s;
  }

  /** Additive glow sprite (lamps, headlights, the moon's halo) */
  glow(color, size, x, y, z, opacity = 0.6, parent = this.root) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex(), color: new THREE.Color(color), transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    s.scale.set(size, size, 1);
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  }
}
