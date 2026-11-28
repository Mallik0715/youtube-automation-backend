// One frame from the middle of every line of a series part (no voice needed) -> a contact sheet.
//   node scripts/partStills.js <seriesId> <part> [a|b]   -> storage/stills/part_sheet.png
// Fast way to check what a part will look like before it is posted.
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill } = require("@remotion/renderer");
const { addProps } = require("../services/propService");
const ss = require("../services/seriesService");

const ENTRY = path.join(__dirname, "../remotion/index.jsx");
const ASSETS = path.join(__dirname, "../assets");

async function main() {
  const [id, n, branch] = process.argv.slice(2);
  let part = ss.getPart(id, parseInt(n, 10), branch || null);
  if (part.number > 1) { part = ss.addVoteIntro(part, null); part = ss.addPreviously(part); }
  let t = 0.2;
  const lines = part.dialogue.lines.map(l => {
    const d = Math.max(1.6, l.text.split(/\s+/).length / 2.7);
    const out = { ...l, start: t, end: t + d };
    t += d + 0.25;
    return out;
  });
  const timed = addProps(lines);
  const inputProps = { scene: part.dialogue.scene, lines: timed, durationSeconds: t + 0.5, hook: part.hook, endCard: null, audio: null, mouth: null, looks: part.looks, backgrounds: [] };
  const serveUrl = await bundle({ entryPoint: ENTRY, publicDir: ASSETS });
  const composition = await selectComposition({ serveUrl, id: "Skit", inputProps });
  const outDir = path.join(__dirname, "../storage/stills");
  fs.mkdirSync(outDir, { recursive: true });
  const outs = [];
  for (let i = 0; i < timed.length; i++) {
    const l = timed[i];
    const frame = Math.round(((l.start + l.end) / 2) * 30);
    const out = path.join(outDir, `line_${i}.png`);
    await renderStill({ composition, serveUrl, inputProps, frame, output: out, scale: 0.25 });
    outs.push(out);
    console.log(i, l.text.slice(0, 60));
  }
  const ffmpeg = require("../services/videoBuilderService").FFMPEG || "ffmpeg";
  const cols = Math.min(7, outs.length);
  const rows = Math.ceil(outs.length / cols);
  const pad = Array.from({ length: cols * rows - outs.length }, () => outs[outs.length - 1]);
  const all = [...outs, ...pad];
  const filter = all.map((_, i) => `[${i}]`).join("") + `xstack=inputs=${all.length}:layout=` +
    all.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join("|");
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...all.flatMap(o => ["-i", o]), "-filter_complex", filter, path.join(outDir, "part_sheet.png")]);
  console.log(path.join(outDir, "part_sheet.png"));
}
main().catch(e => { console.error(e); process.exit(1); });
