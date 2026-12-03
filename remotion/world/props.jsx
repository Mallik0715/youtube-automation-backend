// Things built in code for the 3D sets: stylised leafy trees, cars (any colour, police / sheriff / taxi), building
// fronts with shop signs, fences, telephone poles, crop fields, painted signs and the sky (day / sunset / night).
// Deterministic: no Math.random (Remotion renders frames out of order in several tabs).
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });

export function shadowed(o, cast = true, receive = true) {
  o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
}
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

const canvasCache = new Map();
/** Canvas2D-painted texture, cached by key */
export function paint(key, w, h, draw, srgb = true) {
  if (canvasCache.has(key)) return canvasCache.get(key);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  canvasCache.set(key, t);
  return t;
}

/** A painted sign board: text on a coloured board with a border (shop signs, "SHERIFF", road signs) */
export function signBoard(text, { w = 2.4, h = 0.7, bg = "#f4ead2", fg = "#b3261e", border = "#3a2a1e", sub = null, depth = 0.08 } = {}) {
  const tex = paint(`sign|${text}|${sub}|${bg}|${fg}|${border}|${w}|${h}`, 1024, Math.round(1024 * h / w), (g, W, H) => {
    g.fillStyle = border; g.fillRect(0, 0, W, H);
    g.fillStyle = bg; g.fillRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    const size = Math.min(H * (sub ? 0.42 : 0.58), (W * 0.86) / Math.max(4, text.length) * 1.7);
    g.font = `900 ${size}px Georgia, 'Times New Roman', serif`;
    g.fillText(text, W / 2, sub ? H * 0.38 : H * 0.53);
    if (sub) { g.font = `700 ${H * 0.24}px Arial, sans-serif`; g.fillStyle = "#2b6b2b"; g.fillText(sub, W / 2, H * 0.74); }
  });
  const o = new THREE.Group();
  mesh(new THREE.BoxGeometry(w, h, depth), std(border), 0, 0, 0, o);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, h * 0.96), std("#ffffff", { map: tex, roughness: 0.6 }));
  face.position.z = depth / 2 + 0.002;
  o.add(face);
  return o;
}

// ---------------- trees ----------------
const leafTex = () => paint("leaves", 256, 256, (g) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = hash(i * 1.3) * 256, y = hash(i * 2.7) * 256, r = 3 + hash(i * 3.1) * 7, v = 90 + hash(i * 4.9) * 120;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, hash(i) * 3, 0, Math.PI * 2); g.fill();
  }
}, false);

/** Lumpy leaf clump: an icosphere pushed in and out so the silhouette reads as bunches of leaves */
function clumpGeo(r, seed) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, 4).deleteAttribute("normal").deleteAttribute("uv"));
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const k = 1 + 0.16 * Math.sin(n.x * 7 + seed) * Math.sin(n.y * 6 + seed * 2) * Math.sin(n.z * 8 + seed * 3)
      + 0.07 * Math.sin(n.x * 19 + n.z * 17 + seed);
    v.copy(n).multiplyScalar(r * k);
    if (v.y < -r * 0.35) v.y = -r * 0.35 + (v.y + r * 0.35) * 0.4; // flatter underside
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Broadleaf tree about `h` metres tall: tapered trunk, a few branches, a crown of leafy clumps */
export function tree(seed = 1, h = 9, { leaf = "#4f8f2f", bark = "#6b5440" } = {}) {
  const o = new THREE.Group();
  const barkM = std(bark, { roughness: 0.95 });
  const trunkH = h * 0.45;
  mesh(new THREE.CylinderGeometry(h * 0.035, h * 0.055, trunkH, 12), barkM, 0, trunkH / 2, 0, o);
  const top = new THREE.Vector3(0, trunkH, 0);
  const tips = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + hash(seed + i) * 0.8;
    const len = h * (0.22 + hash(seed * 3 + i) * 0.12);
    const dir = new THREE.Vector3(Math.cos(a) * 0.75, 0.75 + hash(seed + i * 7) * 0.4, Math.sin(a) * 0.75).normalize();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.012, h * 0.028, len, 8), barkM);
    b.position.copy(top).addScaledVector(dir, len / 2);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    b.castShadow = true;
    o.add(b);
    tips.push(top.clone().addScaledVector(dir, len));
  }
  const map = leafTex();
  const shades = [leaf, new THREE.Color(leaf).offsetHSL(0.02, 0.05, 0.08).getStyle(), new THREE.Color(leaf).offsetHSL(-0.02, 0, -0.07).getStyle()];
  const mats = shades.map((c) => std(c, { roughness: 0.85, bumpMap: map, bumpScale: 1.5 }));
  let k = 0;
  const addClump = (p, r) => mesh(clumpGeo(r, seed + k), mats[k++ % 3], p.x, p.y, p.z, o);
  for (const t of tips) addClump(t, h * (0.17 + hash(seed + k) * 0.06));
  for (let i = 0; i < 7; i++) {
    const a = hash(seed * 5 + i) * Math.PI * 2, rr = h * 0.18 * hash(seed * 7 + i);
    addClump(new THREE.Vector3(Math.cos(a) * rr, trunkH + h * (0.25 + hash(seed + i * 3) * 0.25), Math.sin(a) * rr), h * (0.15 + hash(seed * 9 + i) * 0.08));
  }
  return o;
}

/** Bush / hedge clump */
export function bush(seed = 1, r = 0.7, color = "#4a7f2c") {
  const m = new THREE.Mesh(clumpGeo(r, seed), std(color, { roughness: 0.9, bumpMap: leafTex(), bumpScale: 1.2 }));
  m.position.y = r * 0.55;
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------------- cars ----------------
const CAR_PAINT = { sheriff: "#f4f4f0", police: "#f4f4f0", taxi: "#f2c12e" };
/**
 * A car facing +x, wheels on y = 0, about 4.5 m long. kind: "sedan" | "suv" | "pickup", style: null | "sheriff" |
 * "police" | "taxi". Returns { root, seats: {driver, passenger} (local positions), wheels, lights }.
 */
export function car({ color = "#c0392b", kind = "suv", style = null } = {}) {
  const root = new THREE.Group();
  const paintC = CAR_PAINT[style] || color;
  const body = std(paintC, { roughness: 0.32, metalness: 0.35 });
  const L = kind === "sedan" ? 4.5 : 4.7, W = 1.86;
  // lower body: side profile up to the belt line (hood, doors, boot), extruded across the width with a soft bevel
  const sill = 0.32, belt = kind === "sedan" ? 0.95 : 1.05, roof = kind === "sedan" ? 1.42 : 1.72;
  const x0 = -L / 2, x1 = L / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, sill);
  s.lineTo(x1, sill);
  s.lineTo(x1 + 0.04, belt - 0.22);
  s.quadraticCurveTo(x1, belt - 0.02, x1 - 0.55, belt);
  s.lineTo(x0 + 0.3, belt + 0.02);
  s.quadraticCurveTo(x0, belt, x0 - 0.02, belt - 0.2);
  s.lineTo(x0, sill);
  const geo = new THREE.ExtrudeGeometry(s, { depth: W - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3, curveSegments: 8 });
  geo.translate(0, 0, -(W - 0.16) / 2);
  mesh(geo, body, 0, 0, 0, root);
  // cabin: tinted glass all round (people inside show through), a painted roof and pillars
  const g0 = kind === "pickup" ? x0 + 1.9 : x0 + (kind === "sedan" ? 1.0 : 0.25), g1 = kind === "pickup" ? x1 - 1.35 : x1 - 1.25;
  const slopeF = 0.75, slopeB = kind === "sedan" ? 0.55 : 0.12;
  const cs = new THREE.Shape();
  cs.moveTo(g0, belt); cs.lineTo(g1, belt); cs.lineTo(g1 - slopeF, roof); cs.lineTo(g0 + slopeB, roof); cs.lineTo(g0, belt);
  const cw = W - 0.24;
  const cgeo = new THREE.ExtrudeGeometry(cs, { depth: cw, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  cgeo.translate(0, 0, -cw / 2);
  const glass = new THREE.MeshStandardMaterial({ color: "#2a3a44", roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const win = new THREE.Mesh(cgeo, glass);
  win.renderOrder = 2;
  root.add(win);
  const roofM = mesh(new THREE.BoxGeometry(g1 - slopeF - g0 - slopeB + 0.06, 0.06, cw + 0.08), body, (g1 - slopeF + g0 + slopeB) / 2, roof + 0.02, 0, root);
  roofM.castShadow = true;
  const pillar = (xa, xb) => {
    const len = Math.hypot(xb - xa, roof - belt);
    for (const z of [-cw / 2 - 0.02, cw / 2 + 0.02]) {
      const p = mesh(new THREE.BoxGeometry(0.08, len, 0.05), body, (xa + xb) / 2, (belt + roof) / 2, z, root);
      p.rotation.z = Math.atan2(xa - xb, roof - belt);
    }
  };
  pillar(g1, g1 - slopeF); pillar(g0, g0 + slopeB); pillar((g0 + g1) / 2 + 0.1, (g0 + g1) / 2 + 0.1);
  // dark lower trim and bumpers
  const trim = std("#22252a", { roughness: 0.6 });
  mesh(new THREE.BoxGeometry(L + 0.12, 0.18, W - 0.02), trim, 0, sill + 0.02, 0, root);
  // wheels
  const tyre = std("#16171a", { roughness: 0.9 }), rim = std("#b9bec4", { roughness: 0.3, metalness: 0.8 });
  const wheels = [];
  for (const wx of [x0 + 0.85, x1 - 0.85]) for (const wz of [-W / 2 + 0.12, W / 2 - 0.12]) {
    const w = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 24), tyre, 0, 0, 0, w).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rim, 0, 0, 0, w).rotation.x = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    root.add(w);
    wheels.push(w);
  }
  // lights
  const head = new THREE.MeshStandardMaterial({ color: "#fffbe8", emissive: "#fff3c4", emissiveIntensity: 0.4 });
  const tail = new THREE.MeshStandardMaterial({ color: "#8a1010", emissive: "#ff2020", emissiveIntensity: 0.4 });
  for (const z of [-W / 2 + 0.28, W / 2 - 0.28]) {
    mesh(new THREE.BoxGeometry(0.06, 0.12, 0.34), head, x1 + 0.06, belt - 0.2, z, root);
    mesh(new THREE.BoxGeometry(0.06, 0.12, 0.3), tail, x0 - 0.05, belt - 0.1, z, root);
  }
  if (style === "sheriff" || style === "police") {
    // two-tone door band, roof light bar, a star / shield on the doors
    const band = std(style === "sheriff" ? "#1f7a3a" : "#1b2f5e", { roughness: 0.4, metalness: 0.3 });
    mesh(new THREE.BoxGeometry(L * 0.98, 0.34, W + 0.012), band, 0, sill + 0.24, 0, root);
    const bar = new THREE.Group();
    mesh(new THREE.BoxGeometry(0.3, 0.12, 1.3), std("#222"), 0, 0, 0, bar);
    const red = new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: "#ff0000", emissiveIntensity: 0.6 });
    const blue = new THREE.MeshStandardMaterial({ color: "#2a6bff", emissive: "#0040ff", emissiveIntensity: 0.6 });
    mesh(new THREE.BoxGeometry(0.26, 0.1, 0.55), red, 0, 0.09, -0.33, bar);
    mesh(new THREE.BoxGeometry(0.26, 0.1, 0.55), blue, 0, 0.09, 0.33, bar);
    bar.position.set(x0 + (kind === "sedan" ? 1.9 : 1.6), roof + 0.14, 0);
    root.add(bar);
    root.userData.siren = [red, blue];
    const star = paint(`badge-${style}`, 256, 256, (g) => {
      g.fillStyle = style === "sheriff" ? "#d9a520" : "#e8e8e8";
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 50 : 118; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
      g.fill();
      g.fillStyle = "#3a2a10"; g.font = "900 34px Arial"; g.textAlign = "center"; g.fillText(style === "sheriff" ? "SHERIFF" : "POLICE", 128, 140);
    });
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshStandardMaterial({ map: star, transparent: true, roughness: 0.4 }));
      p.position.set(0.15, belt - 0.25, sz * (W / 2 + 0.01));
      p.rotation.y = sz > 0 ? 0 : Math.PI;
      root.add(p);
    }
  }
  if (style === "taxi") { const tx = signBoard("TAXI", { w: 0.7, h: 0.24, bg: "#fff8d0", fg: "#222", border: "#222" }); tx.position.set(x0 + 2, roof + 0.18, 0); tx.rotation.y = Math.PI / 2; root.add(tx); }
  // seats (character hip positions, local to the car) - the driver sits on the left (-z) side
  const seatY = 0.52;
  return {
    root, wheels, glass: win, length: L,
    seats: { driver: new THREE.Vector3(0.05, seatY, -0.42), passenger: new THREE.Vector3(0.05, seatY, 0.42) },
    lights: { head, tail },
  };
}

// ---------------- buildings ----------------
/**
 * A two / three storey building front, w metres wide, facing +z, with windows, a door and optionally a shop sign
 * and awning. wall: material for the facade.
 */
export function building({ w = 8, h = 7, d = 8, wall, trim = "#e9e2d2", sign = null, signColors = {}, awning = null, seed = 1, nightGlow = false }) {
  const o = new THREE.Group();
  mesh(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, -d / 2, o);
  const trimM = std(trim, { roughness: 0.6 });
  mesh(new THREE.BoxGeometry(w + 0.2, 0.3, 0.35), trimM, 0, h - 0.1, 0.1, o);       // cornice
  mesh(new THREE.BoxGeometry(w + 0.04, 0.18, 0.12), trimM, 0, 3.3, 0.05, o);        // floor line
  const glassDay = new THREE.MeshStandardMaterial({ color: "#2c3e50", roughness: 0.06, metalness: 0.7 });
  const lit = new THREE.MeshStandardMaterial({ color: "#3a2c18", emissive: "#ffc66b", emissiveIntensity: 1.2 });
  // ground floor: shop window + door
  mesh(new THREE.BoxGeometry(w * 0.55, 2.0, 0.08), nightGlow ? lit : glassDay, -w * 0.12, 1.3, 0.02, o);
  mesh(new THREE.BoxGeometry(w * 0.55 + 0.16, 2.16, 0.05), trimM, -w * 0.12, 1.3, 0.0, o);
  mesh(new THREE.BoxGeometry(1.1, 2.3, 0.08), std("#5a3b28", { roughness: 0.6 }), w * 0.32, 1.15, 0.02, o);
  // upper windows
  const cols = Math.max(2, Math.floor(w / 2.2));
  for (let r = 0; 3.9 + r * 1.8 + 1.4 < h; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * (w / cols), y = 4.6 + r * 1.8;
    const on = nightGlow && hash(seed * 13 + r * 5 + c) > 0.45;
    mesh(new THREE.BoxGeometry(1.0, 1.25, 0.06), on ? lit : glassDay, x, y, 0.03, o);
    mesh(new THREE.BoxGeometry(1.16, 1.41, 0.04), trimM, x, y, 0.0, o);
    mesh(new THREE.BoxGeometry(1.24, 0.08, 0.2), trimM, x, y - 0.68, 0.08, o);
  }
  if (awning) {
    const stripes = paint(`awning-${awning}`, 256, 32, (g, W2, H2) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f6f2e8" : awning; g.fillRect(i * W2 / 8, 0, W2 / 8 + 1, H2); } });
    const a = mesh(new THREE.BoxGeometry(w * 0.72, 0.06, 1.3), std("#ffffff", { map: stripes, roughness: 0.8 }), -w * 0.05, 2.75, 0.62, o);
    a.rotation.x = 0.35;
  }
  if (sign) {
    const s = signBoard(sign, { w: Math.min(w * 0.7, 4.2), h: 0.75, ...signColors });
    s.position.set(-w * 0.05, 3.15 + (awning ? 0.15 : 0), 0.08);
    o.add(s);
  }
  return o;
}

// ---------------- roadside ----------------
export function fencePosts(len, { spacing = 3, h = 1.1, color = "#7a6a55" } = {}) {
  const o = new THREE.Group();
  const m = std(color, { roughness: 0.95 });
  for (let x = -len / 2; x <= len / 2; x += spacing) mesh(new THREE.BoxGeometry(0.1, h, 0.1), m, x, h / 2, 0, o);
  for (const y of [h * 0.45, h * 0.85]) mesh(new THREE.BoxGeometry(len, 0.03, 0.02), std("#8f8f8f", { metalness: 0.6, roughness: 0.4 }), 0, y, 0.05, o);
  return o;
}

export function telephonePole() {
  const o = new THREE.Group();
  const m = std("#5e4b3a", { roughness: 0.95 });
  mesh(new THREE.CylinderGeometry(0.12, 0.16, 9, 8), m, 0, 4.5, 0, o);
  mesh(new THREE.BoxGeometry(0.12, 0.14, 2.2), m, 0, 8.4, 0, o);
  return o;
}

/** Crop field: a big plane painted with rows (wheat / green / ploughed) */
export function cropMaterial(kind = "wheat") {
  const pal = { wheat: ["#c9a94a", "#b8933a", "#d8bd62"], green: ["#6c9a3a", "#5c8a2e", "#7caa48"], plough: ["#7a5c40", "#6a4c34", "#866a4c"] }[kind];
  const t = paint(`crop-${kind}`, 512, 512, (g, W, H) => {
    for (let x = 0; x < W; x += 8) { g.fillStyle = pal[(x / 8) % 2 ? 0 : 1]; g.fillRect(x, 0, 8, H); }
    for (let i = 0; i < 2000; i++) { g.fillStyle = pal[2]; g.globalAlpha = 0.25; g.fillRect(hash(i) * W, hash(i * 3) * H, 2, 6); }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (w, h) => { const c = t.clone(); c.repeat.set(w / 6, h / 6); c.needsUpdate = true; return std("#ffffff", { map: c, roughness: 0.95 }); };
}

// ---------------- sky ----------------
const cloudTex = () => paint("cloud", 256, 128, (g) => {
  for (let i = 0; i < 14; i++) {
    const x = 50 + hash(i * 3.3) * 156, y = 55 + hash(i * 5.1) * 30, r = 26 + hash(i * 7.7) * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.6, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
});

/**
 * Sky dome for the time of day ("day" | "golden" | "night"), with drifting clouds (day) or stars and a moon (night).
 * Returns { root, sunDir, update(t) }.
 */
export function skyFor(time) {
  const root = new THREE.Group();
  const sunDir = new THREE.Vector3();
  const clouds = [];
  if (time === "night") {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ float e = clamp(normalize(vP).y, 0.0, 1.0); vec3 c = mix(vec3(0.07,0.09,0.2), vec3(0.01,0.015,0.05), pow(e, 0.5)); gl_FragColor = vec4(c, 1.0); }",
    });
    root.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m));
    const pts = [];
    for (let i = 0; i < 700; i++) {
      const a = hash(i * 1.7) * Math.PI * 2, e = 0.08 + hash(i * 2.9) * 1.3;
      pts.push(Math.cos(a) * Math.cos(e) * 850, Math.sin(e) * 850, Math.sin(a) * Math.cos(e) * 850);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 1.6, sizeAttenuation: false, fog: false })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 16), new THREE.MeshBasicMaterial({ color: "#f4f1de", fog: false }));
    moon.position.set(-250, 380, -700);
    root.add(moon);
    sunDir.set(-0.3, 0.6, -0.6).normalize();
  } else {
    const sky = new Sky();
    sky.scale.setScalar(4500);
    const u = sky.material.uniforms;
    const golden = time === "golden";
    u.turbidity.value = golden ? 8 : 4;
    u.rayleigh.value = golden ? 2.5 : 1.2;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.8;
    const elev = golden ? 4 : 42, az = golden ? 200 : 150;
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(az));
    u.sunPosition.value.copy(sunDir);
    root.add(sky);
    const map = cloudTex();
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: golden ? "#ffd2b0" : "#ffffff", fog: false, depthWrite: false, transparent: true, opacity: 0.92 }));
      const a = hash(i * 3.7) * Math.PI * 2, dist = 500 + hash(i * 1.9) * 250;
      s.position.set(Math.cos(a) * dist, 90 + hash(i * 5.3) * 140, Math.sin(a) * dist);
      const sc = 120 + hash(i * 8.1) * 120;
      s.scale.set(sc, sc * 0.45, 1);
      s.userData.a = a; s.userData.d = dist;
      clouds.push(s);
      root.add(s);
    }
  }
  return {
    root, sunDir,
    update(t, cam) {
      root.position.copy(cam.position);
      for (const c of clouds) {
        const a = c.userData.a + t * 0.004;
        c.position.x = Math.cos(a) * c.userData.d;
        c.position.z = Math.sin(a) * c.userData.d;
      }
    },
  };
}

/** 3D cartoon passenger/propeller airplane with spinning props in root.userData.props */
export function airplane({ color = "#f4f6f9", accent = "#d63c3c", scale = 1 } = {}) {
  const root = new THREE.Group();
  const bodyM = std(color, { roughness: 0.35, metalness: 0.25 });
  const accentM = std(accent, { roughness: 0.4 });
  const glassM = std("#1e354a", { roughness: 0.1, metalness: 0.6 });
  const darkM = std("#22252b", { roughness: 0.5 });

  // fuselage (capsule along X)
  const fuse = mesh(new THREE.CapsuleGeometry(0.95, 7.2, 6, 16), bodyM, 0, 0, 0, root);
  fuse.rotation.z = Math.PI / 2;
  // nose cone + cockpit windshield
  const nose = mesh(new THREE.ConeGeometry(0.92, 1.8, 16), bodyM, 4.4, 0, 0, root);
  nose.rotation.z = -Math.PI / 2;
  const cockpit = mesh(new THREE.BoxGeometry(1.1, 0.52, 1.05), glassM, 3.0, 0.55, 0, root);
  cockpit.rotation.z = -0.25;
  // stripe along fuselage
  mesh(new THREE.BoxGeometry(7.0, 0.18, 1.94), accentM, -0.2, 0.05, 0, root);
  // cabin windows
  for (let wx = -2.4; wx <= 1.8; wx += 0.7) {
    mesh(new THREE.BoxGeometry(0.32, 0.26, 1.95), glassM, wx, 0.24, 0, root);
  }
  // main wings (swept slightly)
  for (const s of [-1, 1]) {
    const wing = mesh(new THREE.BoxGeometry(2.1, 0.14, 5.2), bodyM, 0.1, -0.18, s * 3.1, root);
    wing.rotation.y = s * 0.18;
    mesh(new THREE.BoxGeometry(0.4, 0.16, 5.0), accentM, -0.65, -0.17, s * 3.1, root).rotation.y = s * 0.18;
  }
  // tail fin + horizontal stabilizers
  const fin = mesh(new THREE.BoxGeometry(1.6, 2.0, 0.16), accentM, -3.4, 1.15, 0, root);
  fin.rotation.z = 0.25;
  mesh(new THREE.BoxGeometry(1.1, 0.12, 3.2), bodyM, -3.5, 0.28, 0, root);

  // twin wing engines + spinning propellers
  const props = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.2, 12), darkM, 0.9, -0.35, s * 2.2, root).rotation.z = Math.PI / 2;
    const hub = new THREE.Group();
    hub.position.set(1.55, -0.35, s * 2.2);
    mesh(new THREE.BoxGeometry(0.06, 1.5, 0.14), std("#18191d"), 0, 0, 0, hub);
    mesh(new THREE.BoxGeometry(0.06, 0.14, 1.5), std("#18191d"), 0, 0, 0, hub);
    root.add(hub);
    props.push(hub);
  }
  root.scale.setScalar(scale);
  root.userData.props = props;
  return root;
}

/** 3D volcano cone with emissive glowing lava crater & streams (blooms under BloomEffect) */
export function volcano({ scale = 1 } = {}) {
  const root = new THREE.Group();
  const rockM = std("#3f3532", { roughness: 0.92, flatShading: true });
  const rimM = std("#2b2320", { roughness: 0.95, flatShading: true });
  const lavaM = new THREE.MeshStandardMaterial({
    color: "#ff6b1a",
    emissive: "#ff4500",
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });

  mesh(new THREE.ConeGeometry(16, 14, 14, 1, true), rockM, 0, 7, 0, root);
  const peak = mesh(new THREE.CylinderGeometry(3.8, 7.5, 5.5, 14), rimM, 0, 11.2, 0, root);
  peak.castShadow = true;
  // glowing lava pool inside crater
  const pool = mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.4, 14), lavaM, 0, 13.85, 0, root);
  // glowing lava streams down the front slope
  for (const [ang, len] of [[-0.2, 10.5], [0.25, 8.8], [-0.55, 7.5]]) {
    const stream = new THREE.Mesh(new THREE.BoxGeometry(1.1, len, 0.45), lavaM);
    stream.position.set(Math.sin(ang) * 6.5, 8.8, Math.cos(ang) * 6.5);
    stream.rotation.y = ang;
    stream.rotation.x = -0.62;
    root.add(stream);
  }
  root.scale.setScalar(scale);
  root.userData.lava = lavaM;
  root.userData.pool = pool;
  return root;
}

/** Palm tree for beach/island scenes */
export function palmTree(seed = 1, h = 6.5) {
  const root = new THREE.Group();
  const trunkM = std("#7a5a3a", { roughness: 0.9 });
  const leafM = std("#4a8f34", { roughness: 0.75, side: THREE.DoubleSide });
  const lean = (hash(seed * 2.1) - 0.5) * 0.25;
  const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.28, h, 8), trunkM, lean * 1.5, h / 2, 0, root);
  trunk.rotation.z = -lean * 0.4;
  const top = new THREE.Group();
  top.position.set(lean * 2.4, h, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash(seed + i);
    const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.8), leafM);
    frond.position.set(Math.cos(a) * 1.3, -0.2, Math.sin(a) * 1.3);
    frond.rotation.order = "YXZ";
    frond.rotation.y = -a + Math.PI / 2;
    frond.rotation.x = 1.05;
    frond.castShadow = true;
    top.add(frond);
  }
  root.add(top);
  return root;
}

/** Animated 3D ocean surface with wave ripples + shoreline foam */
export function oceanWater(w = 600, d = 300) {
  const geo = new THREE.PlaneGeometry(w, d, 48, 24);
  geo.rotateX(-Math.PI / 2);
  const baseY = new Float32Array(geo.attributes.position.count);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) baseY[i] = pos.getY(i);
  const mat = new THREE.MeshLambertMaterial({ color: "#1c87b5" });
  const sea = new THREE.Mesh(geo, mat);
  sea.receiveShadow = true;
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.4), new THREE.MeshBasicMaterial({ color: "#e8f7ff", transparent: true, opacity: 0.75 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(0, 0.04, d / 2 - 0.5);
  const group = new THREE.Group();
  group.add(sea, foam);
  return {
    root: group,
    update(t) {
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        pos.setY(i, baseY[i] + Math.sin(x * 0.18 + t * 2.2) * 0.16 + Math.cos(z * 0.25 + t * 1.8) * 0.14);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      foam.position.z = d / 2 - 0.5 + Math.sin(t * 2.0) * 0.45;
    },
  };
}
