// Renders the automatic showcase-style short (remotion/auto/AutoShort.jsx) for a fact or series part:
// the AI director plans the 3D world, Remotion renders it silent, then FFmpeg mixes the narration, a soft music
// bed and sound effects timed to the cuts, cards and events (same timings as the video, from remotion/auto/plan.js).
const path = require("path");
const fs = require("fs");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia } = require("@remotion/renderer");
const { runFfmpeg } = require("./dialogueVoiceService");
const { chromiumOptionsFor } = require("./remotionGl");
const { directWorld, validatePlan } = require("./autoDirectorService");
const { buildTimeline, sfxPlan } = require("../remotion/auto/plan");
const story = require("../remotion/story/stage");
const { allCards } = require("../remotion/factCards");

const ENTRY = path.join(__dirname, "../remotion/index.jsx");
const ASSETS = path.join(__dirname, "../assets");
const FPS = 30;
const END_CARD_SECONDS = 2.8;

const sfxFile = (name) => [path.join(ASSETS, "showcase", "sfx", `${name}.mp3`), path.join(ASSETS, "sfx", `${name}.mp3`)].find((f) => fs.existsSync(f)) || null;

function musicTrack(mood) {
  const dirs = [mood && path.join(ASSETS, "music", mood), path.join(ASSETS, "music")].filter(Boolean);
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const tracks = fs.readdirSync(dir).filter((f) => f.endsWith(".mp3"));
    if (tracks.length) return path.join(dir, tracks.includes("warm_lofi.mp3") ? "warm_lofi.mp3" : tracks[0]);
  }
  return null;
}

/**
 * @param {{lines: object[]}} timed - narration lines with start/end (dialogueVoiceService)
 * @param {string} voicePath
 * @param {number} voiceDuration
 * Facts: the AI director builds the subject's world (AutoShort). Series parts: the characters act the scene out
 * in a set for each place (StoryShort, staged from the script itself - no AI call needed).
 * @param {{outputName?: string, hook?: string, endCard?: object, music?: string|false, title?: string, kind?: "fact"|"series", plan?: object, looks?: object}} [options]
 */
async function renderAuto(timed, voicePath, voiceDuration, options = {}) {
  const { outputName = "autoVideo.mp4", hook = null, endCard = null, music = null, title = "", kind = "fact" } = options;
  const storage = path.join(__dirname, "../storage");
  const workDir = path.join(storage, "skit");
  fs.mkdirSync(workDir, { recursive: true });
  const silent = path.join(workDir, "auto_silent.mp4");
  const output = path.join(storage, outputName);
  for (const f of [silent, output]) fs.rmSync(f, { force: true });

  const isStory = kind === "series";
  const total = voiceDuration + (endCard ? END_CARD_SECONDS : 0.8);
  const card = endCard ? { ...endCard, start: voiceDuration + 0.1 } : null;
  let lines, plan = null, inputProps, compId;
  if (isStory) {
    lines = timed.lines;
    compId = "StoryShort";
    inputProps = { lines, hook, endCard: card, looks: options.looks || null, durationSeconds: total };
  } else {
    lines = timed.lines.map((l) => ({ speaker: l.speaker, text: l.text, start: l.start, end: l.end, stat: l.stat || null, choice: l.choice || null }));
    plan = options.plan ? validatePlan(options.plan, lines.length) : await directWorld(lines, { title, kind });
    fs.writeFileSync(path.join(workDir, "world.json"), JSON.stringify(plan, null, 2));
    compId = "AutoShort";
    inputProps = { lines, plan, hook, endCard: card, durationSeconds: total };
  }
  const chromiumOptions = chromiumOptionsFor([], true);
  console.log(`🌍 ${isStory ? "Story" : "Automatic showcase"} render (WebGL: ${chromiumOptions.gl})`);
  console.log("📦 Bundling Remotion project...");
  const serveUrl = await bundle({ entryPoint: ENTRY, publicDir: ASSETS });
  const composition = await selectComposition({ serveUrl, id: compId, inputProps, chromiumOptions, timeoutInMilliseconds: 180000 });
  console.log(`🎬 Rendering ${composition.durationInFrames} frames...`);
  let last = -10;
  const started = Date.now();
  await renderMedia({
    composition, serveUrl, codec: "h264", crf: 18, muted: true, inputProps, chromiumOptions,
    concurrency: options.concurrency || null,
    timeoutInMilliseconds: 240000,
    outputLocation: silent,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= last + 10) { last = pct; console.log(`   ...${pct}% (${Math.round((Date.now() - started) / 1000)}s)`); }
    },
  });

  // ---- sound: same timeline as the picture
  const spoken = card ? card.start : total;
  const cueSfx = isStory ? story.sfxPlan(story.buildStage({ lines, duration: spoken })) : sfxPlan(buildTimeline({ lines, plan, duration: spoken }));
  const hookTo = Math.min(3.6, Math.max(2.6, (lines.find((l) => l.speaker !== "CARD") || { end: 2.6 }).end));
  const events = [
    ...cueSfx,
    ...allCards(lines).filter((c) => c.at > hookTo).map((c) => ({ at: c.at, name: "pop", volume: 0.3 })),
    ...(hook ? [{ at: 0.05, name: "pop", volume: 0.45 }] : []),
    ...(card ? [{ at: Math.max(0, card.start - 0.15), name: card.sfx || "pop", volume: card.sfx ? 0.6 : 0.45 }] : []),
  ].filter((e) => sfxFile(e.name));

  const args = ["-y", "-i", silent, "-i", voicePath];
  const track = music === false || music === "none" ? null : musicTrack(typeof music === "string" ? music : null);
  if (track) { console.log("🎵 Music:", path.basename(track)); args.push("-stream_loop", "-1", "-i", track); }
  else args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");
  events.forEach((e) => args.push("-i", sfxFile(e.name)));
  console.log(`🔊 ${events.length} sound effects`);
  const fade = Math.max(0, total - 1.2).toFixed(2);
  const filters = [
    "[1:a]aresample=44100,apad[voice]",
    `[2:a]aresample=44100,volume=${track ? 0.09 : 0},afade=t=in:d=0.8,afade=t=out:st=${fade}:d=1.2[music]`,
    ...events.map((e, i) => { const ms = Math.round(e.at * 1000); return `[${3 + i}:a]aresample=44100,adelay=${ms}|${ms},volume=${e.volume}[s${i}]`; }),
  ];
  const mix = ["[voice]", "[music]", ...events.map((_, i) => `[s${i}]`)];
  filters.push(`${mix.join("")}amix=inputs=${mix.length}:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);
  args.push("-filter_complex", filters.join(";"), "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-t", total.toFixed(2), "-movflags", "+faststart", output);
  await runFfmpeg(args);
  console.log(`✅ Video created in ${((Date.now() - started) / 60000).toFixed(1)} min:`, output);
  return output;
}

module.exports = { renderAuto };
