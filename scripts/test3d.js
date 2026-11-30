// Renders the Street3DTest composition (remotion/Root.jsx) and reports how fast 3D renders on this machine.
//   npm run test:3d          -> storage/test3d.mp4 + speed report
//   npm run test:3d:stills   -> storage/test3d_day.png, _golden.png, _night.png (a few seconds, to check the look)
// REMOTION_GL=angle|swangle overrides the WebGL backend (see services/remotionGl.js).
const path = require("path");
const fs = require("fs");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia, renderStill } = require("@remotion/renderer");
const { chromiumOptionsFor } = require("../services/remotionGl");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "storage");
const stills = process.argv.includes("--stills");
const comp = (process.argv.find(a => a.startsWith("--comp=")) || "--comp=Street3DTest").slice(7);
const tag = comp === "Street3DTest" ? "test3d" : `test_${comp}`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const chromiumOptions = chromiumOptionsFor(["street"]);
  console.log(`🧊 3D test, WebGL backend: ${chromiumOptions.gl}`);
  console.log("📦 Bundling...");
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "remotion/index.jsx"), publicDir: path.join(ROOT, "assets") });
  const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions, timeoutInMilliseconds: 180000 });

  if (stills) {
    const lines = composition.props.lines;
    const at = (i) => Math.round(((lines[i].start + lines[i].end) / 2) * composition.fps);
    const picks = comp === "Street3DTest" ? [["day", 0], ["golden", 2], ["night", 4]] : lines.map((l, i) => [String(i + 1).padStart(2, "0"), i]);
    for (const [name, i] of picks) {
      const output = path.join(OUT, `${tag}_${name}.png`);
      await renderStill({ composition, serveUrl, frame: at(i), output, chromiumOptions, timeoutInMilliseconds: 180000 });
      console.log("🖼️ ", output);
    }
    return;
  }

  const output = path.join(OUT, `${tag}.mp4`);
  console.log(`🎬 Rendering ${composition.durationInFrames} frames...`);
  const t0 = Date.now();
  let last = -10;
  await renderMedia({
    composition, serveUrl, codec: "h264", crf: 20, muted: true, outputLocation: output, chromiumOptions, timeoutInMilliseconds: 180000,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= last + 10) { last = pct; console.log(`   ...${pct}%`); }
    },
  });
  const secs = (Date.now() - t0) / 1000;
  const fps = composition.durationInFrames / secs;
  console.log(`✅ ${output}`);
  console.log(`⏱️  ${composition.durationInFrames} frames in ${secs.toFixed(1)} s = ${fps.toFixed(1)} frames/s`);
  console.log(`   A 60 s short (1800 frames) would take about ${(1800 / fps / 60).toFixed(1)} min to render here.`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
