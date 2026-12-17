// Render the hand-directed showcase shorts (remotion/showcase).
//   node scripts/showcase/render.js                     -> full video  storage/showcase_pisa.mp4
//   node scripts/showcase/render.js --stills 1.5,8,22   -> PNG stills at those seconds in storage/showcase_stills
//   --comp=Pisa  picks the composition (default Pisa)
//   --out=storage/new_showcase  writes <out>/<comp>.mp4 instead of storage/showcase_<comp>.mp4
const path = require("path");
const fs = require("fs");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia, renderStill } = require("@remotion/renderer");
const { glBackend } = require("../../services/remotionGl");

const ROOT = path.join(__dirname, "../..");
const arg = (name) => {
  const i = process.argv.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i === -1) return null;
  const a = process.argv[i];
  return a.includes("=") ? a.split("=")[1] : process.argv[i + 1];
};

(async () => {
  const id = arg("comp") || "Pisa";
  const stills = arg("stills");
  const chromiumOptions = { gl: glBackend() };
  console.log(`📦 bundling (WebGL ${chromiumOptions.gl})...`);
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "remotion/index.jsx"), publicDir: path.join(ROOT, "assets") });
  const composition = await selectComposition({ serveUrl, id, chromiumOptions, timeoutInMilliseconds: 180000 });

  if (stills) {
    const dir = path.join(ROOT, "storage/showcase_stills");
    fs.mkdirSync(dir, { recursive: true });
    for (const s of stills.split(",").map(Number)) {
      const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
      const output = path.join(dir, `${id}_${String(s).replace(".", "_")}.png`);
      await renderStill({ composition, serveUrl, output, frame, chromiumOptions, timeoutInMilliseconds: 180000, scale: Number(arg("scale") || 0.5) });
      console.log("🖼️ ", output);
    }
    return;
  }

  const outDir = arg("out");
  if (outDir) fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
  const output = outDir ? path.join(ROOT, outDir, `${id}.mp4`) : path.join(ROOT, `storage/showcase_${id.toLowerCase()}.mp4`);
  const t0 = Date.now();
  let last = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    crf: 16,
    x264Preset: "slow",
    pixelFormat: "yuv420p",
    audioBitrate: "256k",
    outputLocation: output,
    chromiumOptions,
    concurrency: Number(arg("concurrency") || 4),
    timeoutInMilliseconds: 240000,
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 20);
      if (p !== last) { last = p; console.log(`  ${Math.round(progress * 100)}%  (${((Date.now() - t0) / 1000).toFixed(0)}s)`); }
    },
  });
  console.log(`✅ ${output}  in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
