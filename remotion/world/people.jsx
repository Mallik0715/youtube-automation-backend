// 3D cast in a simple cartoon style: a round white head with a painted face (dot eyes, small brows and mouth that
// change with the emotion and open with the real voice), a small body in the character's outfit colours, thin
// limbs with joints, hair / caps / glasses from the character's look. Built once per character, posed per frame.
// Units are metres; a character stands on y = 0 facing +z.
import * as THREE from "three";
import { std, hash } from "./props";

const HEAD_WHITE = "#f4f2ed";
const INK = "#1b1b1f";
const D = THREE.MathUtils.degToRad;

// ---------------- face (painted on the head sphere; front of the sphere = u 0.25, v 0.5) ----------------
const FX = 128, FY = 128; // face centre on the 512 x 256 canvas

function drawFace(g, f) {
  g.fillStyle = HEAD_WHITE;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
  const ex = 24, ey = FY - 10 + (f.lookDown || 0) * 4, px = (f.lookX || 0) * 3;
  const red = f.creepy;
  // eyes
  for (const s of [-1, 1]) {
    const x = FX + s * ex + px;
    if (f.blink) { g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - 6, ey + 1); g.lineTo(x + 6, ey + 1); g.stroke(); continue; }
    if (f.emotion === "happy" || f.emotion === "relieved") {
      g.lineWidth = 3.5; g.beginPath();
      if (f.emotion === "happy") g.arc(x, ey + 3, 6, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, ey - 2, 6, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke(); continue;
    }
    const big = f.emotion === "surprised" || f.emotion === "scared";
    g.fillStyle = red ? "#c4141c" : INK;
    g.beginPath(); g.ellipse(x, ey, big ? 6.5 : 5, big ? 9 : 7.5, 0, 0, Math.PI * 2); g.fill();
    if (big) { g.fillStyle = HEAD_WHITE; g.beginPath(); g.arc(x, ey, 2.2, 0, Math.PI * 2); g.fill(); }
    // half lids: unimpressed / smug / tired
    if (f.emotion === "smug" || f.emotion === "neutral" && f.deadpan) {
      g.fillStyle = HEAD_WHITE; g.fillRect(x - 8, ey - 11, 16, f.emotion === "smug" ? 9 : 6);
      g.fillStyle = INK; g.fillRect(x - 7, ey - (f.emotion === "smug" ? 2.5 : 5.5), 14, 2.6);
    }
  }
  // brows
  const B = { neutral: [0, 0], happy: [-3, -2], worried: [-7, 3], surprised: [-9, -7], smug: [1, 1], angry: [6, -5], crying: [-8, 4], scared: [-10, -5], relieved: [-2, -2] }[f.emotion] || [0, 0];
  g.lineWidth = 3.2;
  for (const s of [-1, 1]) {
    const x = FX + s * ex, y = ey - 15 + (f.browLift || 0);
    g.beginPath(); g.moveTo(x - s * 7, y + B[0]); g.lineTo(x + s * 7, y + B[1]); g.stroke();
  }
  // moustache / beard (hair colour)
  const my = FY + 24;
  if (f.beard) {
    g.fillStyle = f.hairColor; g.beginPath();
    g.moveTo(FX - 42, FY + 2); g.quadraticCurveTo(FX - 40, FY + 62, FX, FY + 64); g.quadraticCurveTo(FX + 40, FY + 62, FX + 42, FY + 2);
    g.quadraticCurveTo(FX + 30, my + 10, FX, my + 12); g.quadraticCurveTo(FX - 30, my + 10, FX - 42, FY + 2); g.fill();
  }
  // mouth
  const o = Math.min(1, f.open || 0);
  g.lineWidth = 3;
  if (f.creepy && o < 0.1 && ["neutral", "happy", "smug", "angry"].includes(f.emotion)) {
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(FX - 26, my - 4); g.quadraticCurveTo(FX, my + 18, FX + 26, my - 4); g.quadraticCurveTo(FX, my + 6, FX - 26, my - 4); g.fill(); g.stroke();
    for (let k = -18; k <= 18; k += 7) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(FX + k, my); g.lineTo(FX + k, my + 7); g.stroke(); }
  } else if (o > 0.08) {
    g.fillStyle = "#4a1a20";
    g.beginPath(); g.ellipse(FX, my + 2, 7 - o * 1.5, 2 + o * 7, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath();
    switch (f.emotion) {
      case "happy": case "relieved": g.arc(FX, my - 6, 8, Math.PI * 0.2, Math.PI * 0.8); break;
      case "surprised": g.fillStyle = "#4a1a20"; g.ellipse(FX, my + 1, 4, 5.5, 0, 0, Math.PI * 2); g.fill(); break;
      case "smug": g.moveTo(FX - 7, my + 1); g.quadraticCurveTo(FX + 3, my + 3, FX + 9, my - 4); break;
      case "angry": case "crying": g.arc(FX, my + 8, 8, Math.PI * 1.2, Math.PI * 1.8); break;
      case "worried": case "scared": g.moveTo(FX - 8, my + 1); g.quadraticCurveTo(FX - 4, my - 3, FX, my + 1); g.quadraticCurveTo(FX + 4, my + 5, FX + 8, my + 1); break;
      default: g.moveTo(FX - 6, my); g.lineTo(FX + 6, my);
    }
    g.stroke();
  }
  if (f.mustache) {
    g.fillStyle = f.hairColor === HEAD_WHITE ? INK : f.hairColor;
    g.beginPath();
    g.moveTo(FX - 16, my - 3); g.quadraticCurveTo(FX - 8, my - 13, FX, my - 7); g.quadraticCurveTo(FX + 8, my - 13, FX + 16, my - 3);
    g.quadraticCurveTo(FX + 8, my - 5, FX, my - 3); g.quadraticCurveTo(FX - 8, my - 5, FX - 16, my - 3); g.fill();
  }
  if (f.emotion === "crying") {
    g.strokeStyle = "#6fc6ff"; g.lineWidth = 3.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(FX + s * ex, ey + 9); g.lineTo(FX + s * (ex + 2), ey + 30); g.stroke(); }
  }
  if (f.emotion === "worried" || f.emotion === "scared") {
    g.fillStyle = "#9fd8ff"; g.beginPath(); g.ellipse(FX + 46, FY - 30, 3.5, 6, 0, 0, Math.PI * 2); g.fill();
  }
}

// ---------------- held things ----------------
function heldMesh(item) {
  const o = new THREE.Group();
  const box = (w, h, d, c, y = 0, extra = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, extra)); m.position.y = y; m.castShadow = true; o.add(m); return m; };
  switch (item) {
    case "phone": box(0.075, 0.15, 0.012, "#1c1d22", 0.06, { roughness: 0.3 }); { const s = box(0.065, 0.13, 0.002, "#9fe3ff", 0.06, { emissive: "#6fc8ff", emissiveIntensity: 0.6 }); s.position.z = 0.008; } break;
    case "cup": { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.11, 16), std("#f1ede4")); m.position.y = 0.05; o.add(m); } break;
    case "bottle": { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), std("#8fd0f5", { transparent: true, opacity: 0.8 })); m.position.y = 0.09; o.add(m); } break;
    case "cash": box(0.16, 0.07, 0.02, "#5dbb3f", 0.03); break;
    case "bag": box(0.34, 0.26, 0.12, "#4a3326", -0.16); break;
    case "key": box(0.02, 0.07, 0.01, "#f2c14e", 0.03, { metalness: 0.8, roughness: 0.3 }); break;
    case "gift": box(0.2, 0.18, 0.2, "#e25b5b", 0.06); break;
    case "coconut": { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), std("#7a4a2a")); m.position.y = 0.06; o.add(m); } break;
    case "torch": { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 10), std("#2b2d33", { metalness: 0.6 })); m.rotation.x = Math.PI / 2; m.position.z = 0.08; o.add(m); } break;
    case "mic": { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), std("#9aa5aa", { metalness: 0.6 })); m.position.y = 0.12; o.add(m); box(0.025, 0.14, 0.025, "#222", 0.04); } break;
    case "radio": box(0.16, 0.11, 0.06, "#4e5a4a", 0.05); break;
    case "trophy": box(0.12, 0.18, 0.12, "#e8b93a", 0.09, { metalness: 0.9, roughness: 0.25 }); break;
    case "sandwich": box(0.14, 0.05, 0.1, "#e8c27a", 0.03); break;
    case "dog": { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), std("#c98b4e")); b.rotation.z = Math.PI / 2; b.position.y = 0.02; o.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), std("#c98b4e")); h.position.set(0.2, 0.1, 0); o.add(h); } break;
    default: box(0.16, 0.21, 0.004, "#fffdf5", 0.08); // paper: note, photo, bill, newspaper, exam, notepad
  }
  return o;
}

// ---------------- poses ----------------
// Arm angles in degrees: [forward raise, sideways raise, elbow bend] for the right (r) and left (l) arm.
const POSES = {
  neutral: { r: [4, 8, -12], l: [4, 8, -12] },
  point: { r: [-82, 6, -4], l: [4, 8, -12] },
  hips: { r: [12, 38, -105], l: [12, 38, -105] },
  crossed: { r: [-28, -14, -112], l: [-30, -18, -108] },
  shrug: { r: [-20, 52, -95], l: [-20, 52, -95] },
  shock: { r: [-10, 150, -20], l: [-10, 150, -20] },
  worried: { r: [-150, 18, -70], l: [4, 8, -12] },
  hug: { r: [-75, -20, -60], l: [-75, -20, -60] },
  reach: { r: [-80, 4, -6], l: [4, 8, -12] },
  push: { r: [-82, -6, -14], l: [-82, -6, -14] },
};
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/**
 * Builds one character from its look (Character.jsx LOOKS merged with the series' look). Returns
 * { root, head, headTop(), update(state) } - state is described at update().
 */
export function makePerson(who, look) {
  const size = look.size || 1;
  const root = new THREE.Group();
  root.rotation.order = "YXZ"; // turn first, then lie down along their own facing
  const body = new THREE.Group(); // pivots at the hips
  body.position.y = 0.86;
  root.add(body);
  root.scale.setScalar(size * (look.headScale && look.headScale > 1 ? 0.92 : 1));

  const shirtC = look.shirt || "#5577aa", pantsC = look.pants || "#333844", sleeveC = look.sleeve || shirtC;
  const shirt = std(shirtC, { roughness: 0.85 }), pants = std(pantsC, { roughness: 0.9 }), sleeve = std(sleeveC, { roughness: 0.85 });
  const shoe = std(look.shoes || "#1a1a1a", { roughness: 0.6 });
  const hand = std(HEAD_WHITE, { roughness: 0.6 });
  const bw = look.build === "broad" ? 1.15 : look.build === "slim" ? 0.92 : 1;
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // torso + pelvis
  const coat = look.top === "coat" || look.top === "raincoat";
  const torso = add(body, new THREE.CapsuleGeometry(0.15, coat ? 0.42 : 0.26, 6, 14), shirt, 0, coat ? 0.2 : 0.27, 0);
  torso.scale.set(1.05 * bw, 1, 0.78);
  const pelvis = add(body, new THREE.CapsuleGeometry(0.12, 0.06, 4, 12), coat ? shirt : pants, 0, 0.02, 0);
  pelvis.scale.set(1.15 * bw, 1, 0.8);
  if (look.top === "overalls") add(body, new THREE.BoxGeometry(0.2, 0.24, 0.05), std(look.overalls || "#7a5c3a"), 0, 0.18, 0.11);
  if (look.top === "shirt" || look.top === "suit" || look.top === "jacket") add(body, new THREE.ConeGeometry(0.06, 0.12, 3), std("#ffffff"), 0, 0.46, 0.1).rotation.x = Math.PI;
  if (look.top === "suit" || look.tie) add(body, new THREE.BoxGeometry(0.035, 0.2, 0.02), std(look.top === "suit" ? "#c0392b" : "#2b3a67"), 0, 0.33, 0.125);
  if (look.top === "hoodie") { const h = add(body, new THREE.TorusGeometry(0.11, 0.045, 8, 18, Math.PI * 1.3), std(look.shirtDark || shirtC), 0, 0.5, -0.06); h.rotation.set(Math.PI / 2 + 0.3, 0, -Math.PI * 0.15); }
  if (look.top === "shawl") add(body, new THREE.CapsuleGeometry(0.16, 0.08, 4, 12), std(look.shawl || "#a8503a"), 0, 0.38, 0).scale.set(1.1, 0.7, 0.85);

  // legs: hip -> knee -> foot
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.075 * bw, 0, 0); body.add(hip);
    if (look.bottom === "skirt") { if (s < 0) add(body, new THREE.ConeGeometry(0.24, 0.5, 16, 1, true), pants, 0, -0.18, 0); }
    add(hip, new THREE.CylinderGeometry(0.038, 0.034, 0.42, 8), look.bottom === "shorts" ? pants : pants, 0, -0.21, 0);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    add(knee, new THREE.CylinderGeometry(0.033, 0.03, 0.4, 8), look.bottom === "shorts" ? hand : pants, 0, -0.2, 0);
    const f = add(knee, new THREE.BoxGeometry(0.09, 0.06, 0.18), shoe, 0, -0.41, 0.04);
    return { hip, knee, foot: f };
  });

  // arms: shoulder -> elbow -> hand
  const arms = { r: null, l: null };
  for (const [key, s] of [["r", -1], ["l", 1]]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.19 * bw, 0.5, 0); body.add(sh);
    add(sh, new THREE.CylinderGeometry(0.032, 0.03, 0.3, 8), sleeve, 0, -0.15, 0);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    add(el, new THREE.CylinderGeometry(0.03, 0.028, 0.27, 8), sleeve, 0, -0.135, 0);
    const h = add(el, new THREE.SphereGeometry(0.045, 12, 10), hand, 0, -0.29, 0);
    arms[key] = { sh, el, hand: h, s };
  }

  // head (face painted on a canvas, redrawn when the expression changes)
  const neck = new THREE.Group(); neck.position.y = 0.6; body.add(neck);
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 256;
  const faceTex = new THREE.CanvasTexture(canvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const headK = look.headScale || 1;
  const R = 0.21 * headK;
  const headMesh = add(neck, new THREE.SphereGeometry(R, 40, 28), std("#ffffff", { map: faceTex, roughness: 0.55 }), 0, R * 0.95, 0);
  headMesh.scale.set(1, 0.96, 0.97);
  // rotate so the painted face (u 0.25) looks along +z
  headMesh.rotation.y = 0;
  const hairC = look.hair || "#2a1e14";
  const hairM = std(hairC, { roughness: 0.8 });
  const head = headMesh;
  const capOn = (phi = 1.25, k = 1.04, mat = hairM, tilt = 0.18) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(R * k, 32, 16, 0, Math.PI * 2, 0, phi), mat);
    m.rotation.x = -tilt; m.castShadow = true; head.add(m); return m;
  };
  const style = look.hairStyle || ({ A: "spiky", B: "sidepart", C: "bun", D: "short", E: "curly", F: "slick" }[who] || "short");
  if (!look.cap && style !== "bald") {
    if (style === "hijab") { capOn(2.1, 1.08, hairM, 0.5); }
    else capOn(style === "buzz" ? 1.05 : 1.2, 1.035);
    if (style === "spiky" || style === "messy") for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(R * 0.2, R * 0.5, 6), hairM);
      const a = (i / 7) * Math.PI * 2;
      c.position.set(Math.cos(a) * R * 0.45, R * 0.92, Math.sin(a) * R * 0.45 - R * 0.1);
      c.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); c.castShadow = true; head.add(c);
    }
    if (style === "curly") for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(R * 0.3, 10, 8), hairM);
      const a = (i / 12) * Math.PI * 2;
      b.position.set(Math.cos(a) * R * 0.85, R * 0.45 + (i % 2) * R * 0.2, Math.sin(a) * R * 0.85 - R * 0.15); head.add(b);
    }
    if (style === "bun" || look.bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(R * 0.38, 14, 10), hairM); b.position.set(0, R * 1.02, -R * 0.25); head.add(b); }
    if (style === "ponytail") { const p = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.2, R * 0.9, 4, 10), hairM); p.position.set(0, -R * 0.1, -R * 1.05); p.rotation.x = 0.35; head.add(p); }
    if (style === "long" || style === "bob") {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.06, R * (style === "long" ? 1.9 : 1.1), 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), hairM);
      p.position.set(0, -R * (style === "long" ? 0.55 : 0.15), 0); p.rotation.y = Math.PI; head.add(p);
    }
  }
  if (look.cap) {
    const cm = std(look.cap, { roughness: 0.7 });
    capOn(1.3, 1.05, cm, 0.05);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.75, R * 0.75, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), cm);
    brim.position.set(0, R * 0.42, R * 0.62); brim.castShadow = true; head.add(brim);
  }
  if (look.hat === "cowboy") {
    const hm = std(look.hatColor || "#6b4a2b", { roughness: 0.8 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.72, R * 0.6, 20), hm); crown.position.y = R * 1.05; head.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.5, R * 1.5, 0.015, 28), hm); brim.position.y = R * 0.78; head.add(brim);
  }
  if (look.glasses || look.sunglasses) {
    const gm = std(INK, { roughness: 0.3, metalness: 0.4 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(look.sunglasses ? new THREE.CircleGeometry(R * 0.2, 18) : new THREE.TorusGeometry(R * 0.2, R * 0.03, 8, 20), look.sunglasses ? std("#20160c", { metalness: 0.6, roughness: 0.15 }) : gm);
      ring.position.set(s * R * 0.3, R * 0.12, R * 0.97); head.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(R * 0.2, R * 0.03, R * 0.03), gm); bridge.position.set(0, R * 0.16, R * 0.99); head.add(bridge);
  }
  if (look.earrings) for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(R * 0.07, 8, 6), std("#f2c14e", { metalness: 0.9, roughness: 0.2 })); e.position.set(s * R, -R * 0.2, 0); head.add(e); }
  // hood (cloaked figures)
  const hood = new THREE.Mesh(new THREE.SphereGeometry(R * 1.18, 24, 16, 0, Math.PI * 2, 0, 2.0), std("#1e1e28", { roughness: 0.95, side: THREE.DoubleSide }));
  hood.rotation.x = -0.5; hood.visible = false; head.add(hood);
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.3, 18, 1, true), std("#1e1e28", { roughness: 0.95, side: THREE.DoubleSide }));
  cloak.position.y = -0.05; cloak.visible = false; body.add(cloak);

  // held item (right hand)
  let heldName = null, heldObj = null;

  let faceKey = "";
  const faceBase = { creepy: !!look.creepy, mustache: !!look.mustache, beard: !!look.beard, hairColor: hairC, deadpan: true };

  /**
   * state: { t, emotion, talk 0..1, voice 0..1|null, blink, pose, prevPose, poseK, gesture 0..1, walk 0..1, walkPhase,
   *   run, sit, crouch, lie, bend, hold, holdK, holdStyle, lookDown, hooded, since, phase, listening, climb, tremble }
   */
  function update(st) {
    const ph = st.phase || 0;
    // ---- face ----
    const level = st.talk > 0.05 ? (st.voice ?? 0.5 + 0.3 * Math.sin(st.t * 27 + ph)) : 0;
    const open = Math.round(st.talk * Math.min(1, level * 1.25) * 6) / 6;
    const f = { ...faceBase, emotion: st.emotion || "neutral", blink: !!st.blink, open, lookDown: st.lookDown || 0, browLift: -Math.round(level * st.talk * 3) };
    const key = JSON.stringify(f);
    if (key !== faceKey) { faceKey = key; drawFace(canvas.getContext("2d"), f); faceTex.needsUpdate = true; }

    // ---- body ----
    const walk = st.walk || 0, wp = st.walkPhase || 0;
    const swing = Math.sin(wp) * walk * (st.run ? 0.75 : 0.45);
    const breath = Math.sin(st.t * 1.6 + ph) * 0.006;
    let hipY = 0.86 + breath + Math.abs(Math.cos(wp)) * walk * (st.run ? 0.05 : 0.025);
    let lean = walk * (st.run ? 0.2 : 0.06) + (st.bend ? 0.9 : 0) + (st.emotion === "angry" ? 0.06 : st.emotion === "scared" ? -0.05 : 0);
    const tremble = st.emotion === "scared" ? Math.sin(st.t * 60 + ph) * 0.01 : 0;

    // legs
    let lt = [swing, -swing], lk = [Math.max(0, -swing) * 1.2 + 0.05, Math.max(0, swing) * 1.2 + 0.05];
    if (st.sit) { lt = [-1.5, -1.5]; lk = [1.5, 1.5]; hipY = 0.5; }
    if (st.crouch) { lt = [-1.7, -1.5]; lk = [2.2, 2.1]; hipY = 0.42; lean += 0.35; }
    if (st.sitFloor) { lt = [-1.45, -1.3]; lk = [0.6, 0.9]; hipY = 0.12; }
    if (st.climb) { const c = Math.sin(st.t * 6); lt = [-0.6 - c * 0.4, -0.6 + c * 0.4]; lk = [0.9 + c * 0.4, 0.9 - c * 0.4]; }
    legs.forEach((L, i) => { L.hip.rotation.x = -lt[i]; L.knee.rotation.x = lk[i]; });

    body.position.set(tremble, hipY, 0);
    body.rotation.x = lean;
    root.rotation.z = 0;

    // arms: pose blend + walking swing + talking gesture + holding
    const P = POSES[st.pose] || POSES.neutral, Q = POSES[st.prevPose] || P;
    const k = st.poseK ?? 1;
    let r = lerp3(Q.r, P.r, k), l = lerp3(Q.l, P.l, k);
    if (walk > 0) { r = lerp3(r, [-swing * 45, 8, -20 - walk * 30], walk); l = lerp3(l, [swing * 45, 8, -20 - walk * 30], walk); }
    if (st.gesture > 0 && !["crossed", "shock", "hug", "push", "reach"].includes(st.pose)) {
      const beat = Math.sin(st.t * 3.2 + ph) * 8 + level * 18;
      r = lerp3(r, [-38 - beat, 14, -62 - level * 20], st.gesture * (st.pose === "point" ? 0.3 : 1));
    }
    if (st.climb) { const c = Math.sin(st.t * 6); r = [-160 + c * 15, 10, -20]; l = [-160 - c * 15, 10, -20]; }
    if (st.sit && st.driving) { r = [-55, 4, -35]; l = [-55, 4, -35]; }
    if (st.hold && st.holdK > 0) {
      const target = st.holdStyle === "show" ? [-70, 2, -10] : st.holdStyle === "carry" ? [5, 8, -5]
        : st.holdStyle === "mouth" ? [-30, -8, -140] : st.holdStyle === "hug" ? [-50, -18, -85] : [-35, -6, -95];
      r = lerp3(r, target, st.holdK);
    }
    for (const [key2, a] of [["r", r], ["l", l]]) {
      const A = arms[key2];
      A.sh.rotation.set(D(a[0]), 0, D(a[1]) * -A.s);
      A.el.rotation.x = D(a[2]);
    }
    // held item
    const want = st.hold && st.holdK > 0.3 ? st.hold : null;
    if (want !== heldName) {
      if (heldObj) arms.r.el.remove(heldObj);
      heldObj = want ? heldMesh(want) : null;
      if (heldObj) { heldObj.position.set(0, -0.3, 0.03); arms.r.el.add(heldObj); }
      heldName = want;
    }
    if (heldObj) heldObj.scale.setScalar(Math.min(1, (st.holdK - 0.3) / 0.3));

    // head: nods while listening, small emphasis while talking, tilt by emotion
    const nod = st.listening ? Math.pow(Math.max(0, Math.sin(st.t * 1.15 + ph * 3)), 12) * 0.12 : 0;
    const emph = st.talk * level * Math.sin(st.t * 5.4 + ph) * 0.06;
    neck.rotation.set(nod + (st.lookDown || 0) * 0.35 - (st.bend ? 0.3 : 0), Math.sin(st.t * 0.4 + ph) * 0.05, emph + ({ worried: -0.05, smug: 0.06, crying: -0.12, relieved: 0.08 }[st.emotion] || 0));
    if (look.creepy && Math.floor(st.t * 30 + ph * 20) % 67 < 4) neck.rotation.z += 0.45;

    // shoes from the script ("blue slippers"), toes the wrong way round ("pointed backward")
    shoe.color.set(st.shoeColor || look.shoes || "#1a1a1a");
    for (const L of legs) { L.foot.position.z = st.feetBackwards ? -0.04 : 0.04; }
    hood.visible = cloak.visible = !!st.hooded;
    torso.visible = !st.hooded;

    // lying down
    if (st.lie) { root.rotation.x = -Math.PI / 2 * Math.min(1, st.lieK ?? 1); } else root.rotation.x = 0;
  }

  return {
    root, head,
    /** world position of the face (for the camera) */
    headWorld: (v = new THREE.Vector3()) => head.getWorldPosition(v),
    update,
  };
}
