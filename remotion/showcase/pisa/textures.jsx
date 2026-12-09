// Procedural canvas textures for the Pisa set (no downloads: everything is painted here)
import * as THREE from "three";

const cache = new Map();
function paint(key, w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}
const rnd = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

/** warm white marble with faint grey-green banding (Pisa's walls have thin dark stripes) */
export const marble = () => paint("marble", 512, 512, (g, w, h) => {
  g.fillStyle = "#f4eddc";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${150 + rnd(i) * 60},${140 + rnd(i + 3) * 50},${120 + rnd(i + 7) * 40},${0.04 + rnd(i + 9) * 0.05})`;
    g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 4) * 30, 1 + rnd(i + 5) * 3);
  }
  // masonry courses
  g.strokeStyle = "rgba(120,105,85,0.18)";
  g.lineWidth = 2;
  for (let y = 0; y < h; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    for (let x = (y / 32) % 2 ? 0 : 40; x < w; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
  }
});

/** inner wall of a gallery storey: marble with dark arched doorways */
export const galleryCore = (n) => paint(`core${n}`, 1024, 256, (g, w, h) => {
  g.drawImage(marble().image, 0, 0, w, h);
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * cw;
    if (i % 3 === 1) {
      g.fillStyle = "#4a3f36";
      g.beginPath();
      g.moveTo(cx - cw * 0.22, h);
      g.lineTo(cx - cw * 0.22, h * 0.45);
      g.arc(cx, h * 0.45, cw * 0.22, Math.PI, 0);
      g.lineTo(cx + cw * 0.22, h);
      g.fill();
    } else {
      g.fillStyle = "rgba(160,140,115,0.35)";
      g.fillRect(cx - cw * 0.08, h * 0.2, cw * 0.16, h * 0.5);
    }
  }
  g.fillStyle = "rgba(90,75,60,0.25)";
  g.fillRect(0, 0, w, h * 0.06);
});

/** arcade band: white arches whose openings are transparent (alphaTest) */
export const arcadeBand = (n) => paint(`band${n}`, 1024, 128, (g, w, h) => {
  g.fillStyle = "#f6efdf";
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "destination-out";
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * cw, r = cw * 0.4;
    g.beginPath();
    g.moveTo(cx - r, h);
    g.lineTo(cx - r, h * 0.62);
    g.arc(cx, h * 0.62, r, Math.PI, 0);
    g.lineTo(cx + r, h);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "rgba(120,100,80,0.35)";
  g.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * cw, r = cw * 0.4;
    g.beginPath(); g.arc(cx, h * 0.62, r + 3, Math.PI, 0); g.stroke();
  }
});

/** ground storey: tall blind arches */
export const baseWall = (n) => paint(`base${n}`, 1536, 512, (g, w, h) => {
  g.drawImage(marble().image, 0, 0, w, h);
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * cw, r = cw * 0.36;
    g.fillStyle = "rgba(190,172,145,0.55)";
    g.beginPath();
    g.moveTo(cx - r, h);
    g.lineTo(cx - r, h * 0.32);
    g.arc(cx, h * 0.32, r, Math.PI, 0);
    g.lineTo(cx + r, h);
    g.fill();
    // diamond lozenge inside the arch, a Pisan Romanesque detail
    g.fillStyle = "rgba(110,120,105,0.55)";
    g.beginPath();
    g.moveTo(cx, h * 0.2); g.lineTo(cx + r * 0.35, h * 0.33); g.lineTo(cx, h * 0.46); g.lineTo(cx - r * 0.35, h * 0.33);
    g.fill();
  }
});

export const lawn = () => paint("lawn", 512, 512, (g, w, h) => {
  g.fillStyle = "#6fbf3f";
  g.fillRect(0, 0, w, h);
  // mowing stripes
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,200,0.07)" : "rgba(0,60,0,0.06)";
    g.fillRect(i * 64, 0, 64, h);
  }
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = rnd(i) > 0.5 ? "rgba(40,110,30,0.25)" : "rgba(180,230,110,0.22)";
    g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 4);
  }
}, { repeat: [60, 60] });

export const paving = () => paint("paving", 256, 256, (g, w, h) => {
  g.fillStyle = "#ece3cf";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(150,130,100,0.35)";
  g.lineWidth = 2;
  for (let y = 0; y < h; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
  }
}, { repeat: [10, 10] });

/** speckled soil for a cross-section layer */
export const soil = (key, base, dots, n = 1400) => paint(`soil-${key}`, 512, 256, (g, w, h) => {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[i % dots.length];
    const r = 1 + rnd(i + 11) * 4;
    g.beginPath();
    g.ellipse(rnd(i + 1) * w, rnd(i + 2) * h, r * 1.4, r, rnd(i + 3) * 3, 0, Math.PI * 2);
    g.fill();
  }
}, { repeat: [8, 1] });

/** striped red/white barrier tape */
export const tape = () => paint("tape", 256, 32, (g, w, h) => {
  for (let i = -2; i < 12; i++) {
    g.fillStyle = i % 2 ? "#ffffff" : "#e0241b";
    g.beginPath();
    g.moveTo(i * 24, 0); g.lineTo(i * 24 + 24, 0); g.lineTo(i * 24 + 24 + 16, h); g.lineTo(i * 24 + 16, h);
    g.fill();
  }
}, { repeat: [4, 1] });

/** rounded label card texture: pill with text */
export function labelTex(text, { bg = "#ffffff", fg = "#1d1b26", accent = "#ff4d3a", sub = null } = {}) {
  return paint(`label-${text}-${bg}-${sub}`, 1024, 256, (g, w, h) => {
    const r = 56, pad = 14;
    g.fillStyle = "rgba(0,0,0,0.25)";
    rr(g, pad + 6, pad + 10, w - pad * 2, h - pad * 2, r); g.fill();
    g.fillStyle = bg;
    rr(g, pad, pad, w - pad * 2, h - pad * 2, r); g.fill();
    g.lineWidth = 10; g.strokeStyle = "#1d1b26"; g.stroke();
    g.fillStyle = accent;
    rr(g, pad + 28, h / 2 - 34, 22, 68, 11); g.fill();
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${sub ? 92 : 112}px "Montserrat", "Arial Black", sans-serif`;
    g.fillText(text, w / 2 + 16, sub ? h / 2 - 22 : h / 2 + 6, w - 160);
    if (sub) {
      g.font = `700 56px "Montserrat", "Arial", sans-serif`;
      g.fillStyle = "#6b6575";
      g.fillText(sub, w / 2 + 16, h / 2 + 58, w - 160);
    }
  }, { srgb: true });
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** soft round contact shadow */
export const blob = () => paint("blob", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(20,30,10,0.55)");
  gr.addColorStop(0.6, "rgba(20,30,10,0.25)");
  gr.addColorStop(1, "rgba(20,30,10,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});
