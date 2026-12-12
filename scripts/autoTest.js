// Renders an automatic showcase short locally without uploading.
//   node scripts/autoTest.js                      -> re-renders the last voiced run in storage/skit (dialogue.json + voice.mp3)
//   node scripts/autoTest.js --fact <id>          -> voices and renders that fact
//   node scripts/autoTest.js --series <id> --part <n>
//   --stills 1,5.5,12   -> only still frames (storage/stills/auto_<t>.jpg) instead of the whole video
//   --plan file.json    -> use a saved world plan instead of asking the director
require("dotenv").config();
const fs = require("fs");
const path = require("path");

const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };

async function source() {
  const { generateDialogueVoices } = require("../services/dialogueVoiceService");
  const work = path.join(__dirname, "../storage/skit");
  if (flag("--fact") || flag("--series")) {
    const part = flag("--fact") ? require("../services/factService").factPart(flag("--fact")) : require("../services/seriesService").getPart(flag("--series"), Number(flag("--part") || 1));
    fs.rmSync(work, { recursive: true, force: true });
    fs.mkdirSync(work, { recursive: true });
    const { voicePath, duration, lines } = await generateDialogueVoices(part.dialogue, work);
    fs.writeFileSync(path.join(work, "dialogue.json"), JSON.stringify({ title: part.seriesTitle, hook: part.hook, endCard: part.endCard, series: flag("--series"), part: Number(flag("--part") || 1), lines }, null, 2));
    return { lines, voicePath, duration, hook: part.hook, endCard: part.endCard, title: part.seriesTitle, looks: part.looks, kind: flag("--fact") ? "fact" : "series", name: flag("--fact") || `${flag("--series")}_${flag("--part") || 1}` };
  }
  const d = JSON.parse(fs.readFileSync(path.join(work, "dialogue.json"), "utf8"));
  const voicePath = path.join(work, "voice.mp3");
  const duration = Math.max(...d.lines.map((l) => l.end)) + 0.3;
  let hook = d.hook, endCard = d.endCard, title = d.title;
  if (d.fact && !hook) {
    const p = require("../services/factService").factPart(d.fact);
    hook = p.hook; endCard = p.endCard; title = p.seriesTitle;
  }
  let looks = null;
  if (d.series && !hook) {
    const p = require("../services/seriesService").getPart(d.series, d.part);
    hook = p.hook; endCard = p.endCard; title = p.seriesTitle; looks = p.looks;
  }
  return { lines: d.lines, voicePath, duration, hook, endCard, title, looks, kind: d.fact ? "fact" : "series", name: d.fact || (d.series ? `${d.series}_${d.part}` : "last") };
}

(async () => {
  const src = await source();
  const plan = flag("--plan") ? JSON.parse(fs.readFileSync(flag("--plan"), "utf8")) : null;
  const stills = flag("--stills");
  if (stills) {
    const { bundle } = require("@remotion/bundler");
    const { selectComposition, renderStill } = require("@remotion/renderer");
    const { chromiumOptionsFor } = require("../services/remotionGl");
    const { directWorld, validatePlan } = require("../services/autoDirectorService");
    const total = src.duration + (src.endCard ? 2.8 : 0.8);
    const endCard = src.endCard ? { ...src.endCard, start: src.duration + 0.1 } : null;
    let inputProps, compId;
    if (src.kind === "series") {
      compId = "StoryShort";
      inputProps = { lines: src.lines, hook: src.hook, endCard, looks: src.looks || null, durationSeconds: total };
    } else {
      const lines = src.lines.map((l) => ({ speaker: l.speaker, text: l.text, start: l.start, end: l.end, stat: l.stat || null, choice: l.choice || null }));
      const world = plan ? validatePlan(plan, lines.length) : await directWorld(lines, { title: src.title, kind: src.kind });
      fs.writeFileSync(path.join(__dirname, "../storage/skit/world.json"), JSON.stringify(world, null, 2));
      compId = "AutoShort";
      inputProps = { lines, plan: world, hook: src.hook, endCard, durationSeconds: total };
    }
    const chromiumOptions = chromiumOptionsFor([], true);
    const serveUrl = await bundle({ entryPoint: path.join(__dirname, "../remotion/index.jsx"), publicDir: path.join(__dirname, "../assets") });
    const composition = await selectComposition({ serveUrl, id: compId, inputProps, chromiumOptions });
    const out = path.join(__dirname, "../storage/stills");
    fs.mkdirSync(out, { recursive: true });
    for (const s of stills.split(",").map(Number)) {
      const file = path.join(out, `auto_${s}.jpg`);
      await renderStill({ composition, serveUrl, inputProps, chromiumOptions, frame: Math.min(composition.durationInFrames - 1, Math.round(s * 30)), output: file, imageFormat: "jpeg", jpegQuality: 85, timeoutInMilliseconds: 180000 });
      console.log("📸", path.basename(file));
    }
    return;
  }
  const { renderAuto } = require("../services/autoRenderService");
  await renderAuto({ lines: src.lines }, src.voicePath, src.duration, { outputName: `auto_${src.name}.mp4`, hook: src.hook, endCard: src.endCard, title: src.title, kind: src.kind, plan, looks: src.looks });
})().then(() => process.exit(0)).catch((e) => { console.error("❌", e); process.exit(1); });
