// Loading the CC0 assets in assets/world (scripts/fetchWorldAssets.js): glTF models, PBR textures and HDR skies.
// Everything is cached per browser tab; scenes clone what they need.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { staticFile } from "remotion";

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

const gltf = new GLTFLoader();
const tex = new THREE.TextureLoader();
const hdr = new HDRLoader();

/** A Poly Haven model's scene (shared: use cloneModel() to place it) */
export const loadModel = (id) => once(`m:${id}`, () =>
  gltf.loadAsync(staticFile(`world/models/${id}/${id}.gltf`)).then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g.scene;
  }).catch(() => null));

const texture = (file, srgb) => once(`t:${file}`, () =>
  tex.loadAsync(staticFile(`world/textures/${file}`)).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }).catch(() => null));

/** PBR texture set (diffuse / normal / roughness) for a Poly Haven texture id */
export const loadTextureSet = (id) => once(`ts:${id}`, () =>
  Promise.all([texture(`${id}_diff.jpg`, true), texture(`${id}_nor.jpg`, false), texture(`${id}_rough.jpg`, false)])
    .then(([map, normalMap, roughnessMap]) => ({ map, normalMap, roughnessMap })));

export const loadHDR = (id) => once(`h:${id}`, () =>
  hdr.loadAsync(staticFile(`world/hdri/${id}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }).catch(() => null));

/** Everything a list of sets needs, resolved into one object { models, textures, hdris } */
export async function loadAll({ models = [], textures = [], hdris = [] }) {
  const [m, t, h] = await Promise.all([
    Promise.all(models.map(loadModel)),
    Promise.all(textures.map(loadTextureSet)),
    Promise.all(hdris.map(loadHDR)),
  ]);
  return {
    models: Object.fromEntries(models.map((id, i) => [id, m[i]])),
    textures: Object.fromEntries(textures.map((id, i) => [id, t[i]])),
    hdris: Object.fromEntries(hdris.map((id, i) => [id, h[i]])),
  };
}

/** Place a copy of a loaded model, scaled so its height is `height` metres (or by `scale`), feet on y = 0 */
export function cloneModel(src, { height = null, scale = 1, x = 0, y = 0, z = 0, rotY = 0 } = {}) {
  const o = new THREE.Group();
  if (!src) return o;
  const c = src.clone(true);
  const box = new THREE.Box3().setFromObject(c);
  const k = height ? height / Math.max(0.001, box.max.y - box.min.y) : scale;
  c.scale.setScalar(k);
  c.position.y = -box.min.y * k;
  o.add(c);
  o.position.set(x, y, z);
  o.rotation.y = rotY;
  return o;
}

/** A PBR material from a texture set, tiled every `tile` metres over a surface of w x h metres */
export function pbr(set, { w = 1, h = 1, tile = 2, color = "#ffffff", rough = 1, normalScale = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  if (set?.map) {
    const rep = (t) => { const c = t.clone(); c.repeat.set(w / tile, h / tile); c.needsUpdate = true; return c; };
    m.map = rep(set.map);
    if (set.normalMap) { m.normalMap = rep(set.normalMap); m.normalScale.set(normalScale, normalScale); }
    if (set.roughnessMap) m.roughnessMap = rep(set.roughnessMap);
  }
  return m;
}
