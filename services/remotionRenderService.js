const path = require("path");
const fs = require("fs");
const { addProps } = require("./propService");
const { spawn } = require("child_process");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia } = require("@remotion/renderer");
const { pickMusicTrack, FFMPEG } = require("./videoBuilderService");
const { runFfmpeg } = require("./dialogueVoiceService");
const { world3d, threeScenes, chromiumOptionsFor } = require("./remotionGl");
const { factCards } = require("../remotion/factCards");

const ENTRY = path.join(__dirname, "../remotion/index.jsx");
// assets/ is served to the video, so it can load assets/backgrounds/<key>.jpg
const ASSETS = path.join(__dirname, "../assets");
const SFX_DIR = path.join(ASSETS, "sfx");
const END_CARD_SECONDS = 2.6;
const FPS = 30;

// Mood-specific tracks live in assets/music/<mood>/*.mp3 (e.g. assets/music/suspense).
// Returns null when there are none, so the caller can fall back to a generated bed.
function pickMoodTrack(mood) {
  const dir = path.join(ASSETS, "music", mood);
  if (!fs.existsSync(dir)) return null;
  const tracks = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith(".mp3"));
  return tracks.length ? path.join(dir, tracks[Math.floor(Math.random() * tracks.length)]) : null;
}

// Low, slowly pulsing drone with a little air - a stand-in until real suspense tracks are added
const GENERATED_SUSPENSE =
  "aevalsrc='0.5*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.12*t))+0.35*sin(2*PI*82.4*t)*(0.5+0.5*sin(2*PI*0.07*t+2))+0.12*sin(2*PI*116.5*t)*(0.5+0.5*sin(2*PI*0.21*t))':s=44100";

function availableBackgrounds() {
  const dir = path.join(ASSETS, "backgrounds");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(".jpg") && !f.includes(".raw.")).map(f => f.slice(0, -4));
}

/**
 * Loudness of the voice track for every video frame (0..1), so mouths open with the real audio.
 * Normalised against the loud parts of the track; near-silence is gated to 0 so mouths close in pauses.
 */
function voiceEnvelope(voicePath, frames) {
  const RATE = 6000;
  const perFrame = RATE / FPS;
  return new Promise((resolve, reject) => {
    const proc = spawn(FFMPEG, ["-v", "error", "-i", voicePath, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "pipe:1"]);
    const chunks = [];
    proc.stdout.on("data", c => chunks.push(c));
    proc.on("error", reject);
    proc.on("close", code => {
      if (code !== 0) return reject(new Error(`ffmpeg envelope exited ${code}`));
      const buf = Buffer.concat(chunks);
      const samples = buf.length / 2;
      const rms = [];
      for (let f = 0; f < frames; f++) {
        let sum = 0;
        let n = 0;
        for (let i = Math.floor(f * perFrame); i < Math.min(samples, Math.floor((f + 1) * perFrame)); i++) {
          const v = buf.readInt16LE(i * 2) / 32768;
          sum += v * v;
          n++;
        }
        rms.push(n ? Math.sqrt(sum / n) : 0);
      }
      const loud = rms.filter(v => v > 0.01).sort((a, b) => a - b);
      const ref = loud.length ? loud[Math.floor(loud.length * 0.9)] : 1;
      resolve(rms.map(v => {
        const x = v / ref;
        return x < 0.08 ? 0 : Math.round(Math.min(1, x) * 100) / 100;
      }));
    });
  });
}

// Sound effects: which file, when (seconds), how loud. Shocks, scene changes and cliffhangers get
// sounds automatically; script lines can ask for one with `sfx`.
const SFX_VOLUME = { boom: 0.55, whoosh: 0.4, stinger: 0.75, knock: 0.9, thunder: 0.7, footsteps: 0.6, pop: 0.35 };

function sfxEvents(lines, endCard, hook, world = false) {
  const events = [];
  if (world) {
    // 3D videos: a soft whoosh on every camera cut and a pop on every number / year card (remotion/factCards.js)
    lines.forEach((l, i) => { if (i > 0 && l.speaker !== "CARD") events.push({ name: "whoosh", at: Math.max(0, l.start - 0.12), volume: 0.14 }); });
    const hookEnd = Math.min(3.6, Math.max(2.6, (lines.find(l => l.speaker !== "CARD") || { end: 2.6 }).end));
    factCards(lines).filter(c => c.at > hookEnd).forEach(c => events.push({ name: "pop", at: c.at, volume: 0.32 }));
  }
  if (hook) events.push({ name: "pop", at: 0.05 });
  lines.forEach((l, i) => {
    const prev = lines[i - 1];
    if (prev && (prev.scene !== l.scene || !!prev.night !== !!l.night)) events.push({ name: "whoosh", at: Math.max(0, l.start - 0.3) });
    if (l.fx === "shake") events.push({ name: "boom", at: l.start });
    if (l.sfx) events.push({ name: l.sfx, at: l.start });
    if (l.prop && !l.propHold) events.push({ name: "pop", at: l.propAt });
  });
  if (endCard?.sfx) events.push({ name: endCard.sfx, at: Math.max(0, endCard.start - 0.15) });
  return events.filter(e => fs.existsSync(path.join(SFX_DIR, `${e.name}.mp3`)));
}

/**
 * Renders the animated skit with Remotion (silent), then mixes voice + music + sound effects with FFmpeg.
 * @param {{scene: string, lines: object[]}} timedDialogue - lines with start/end from dialogueVoiceService
 * @param {string} voicePath
 * @param {number} voiceDuration - seconds
 * @param {{outputName?: string, hook?: string, endCard?: {title: string, subtitle?: string}, music?: string}} [options]
 *   music: a mood folder under assets/music (e.g. "suspense"); omitted = any track in assets/music
 */
async function renderSkit(timedDialogue, voicePath, voiceDuration, options = {}) {
  const { outputName = "skitVideo.mp4", hook = null, endCard = null, music = null, looks = null } = options;
  const storage = path.join(__dirname, "../storage");
  const silentVideo = path.join(storage, "skit", "skit_silent.mp4");
  const outputVideo = path.join(storage, outputName);
  for (const f of [silentVideo, outputVideo]) if (fs.existsSync(f)) fs.unlinkSync(f);

  const totalSeconds = voiceDuration + (endCard ? END_CARD_SECONDS : 0.6);
  const frames = Math.ceil(totalSeconds * FPS);
  const backgrounds = availableBackgrounds();
  const card = endCard ? { ...endCard, start: voiceDuration } : null;
  // Objects the lines mention pop up on screen as they're said (services/propService.js)
  timedDialogue = { ...timedDialogue, lines: addProps(timedDialogue.lines) };
  const inputProps = {
    scene: timedDialogue.scene,
    lines: timedDialogue.lines,
    durationSeconds: totalSeconds,
    hook,
    endCard: card,
    audio: null,
    mouth: await voiceEnvelope(voicePath, frames),
    looks,
    backgrounds,
    threeScenes: options.threeScenes ?? threeScenes(),
    world3d: options.world3d ?? world3d(),
  };
  const chromiumOptions = chromiumOptionsFor(inputProps.threeScenes, inputProps.world3d);
  if (inputProps.world3d) console.log(`🌍 3D world on (WebGL: ${chromiumOptions.gl})`);
  console.log(`🖼️  ${backgrounds.length} painted background(s) available`);
  if (inputProps.threeScenes.length) console.log(`🧊 3D scenes: ${inputProps.threeScenes.join(", ")} (WebGL: ${chromiumOptions.gl})`);

  console.log("📦 Bundling Remotion project...");
  const serveUrl = await bundle({ entryPoint: ENTRY, publicDir: ASSETS });

  const composition = await selectComposition({ serveUrl, id: "Skit", inputProps, chromiumOptions, timeoutInMilliseconds: 180000 });
  console.log(`🎬 Rendering ${composition.durationInFrames} frames (first run downloads a headless Chrome)...`);

  let lastLogged = -10;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    crf: 20,
    muted: true,
    inputProps,
    chromiumOptions,
    // 3D frames load models and build sets the first time a tab meets them
    timeoutInMilliseconds: 180000,
    outputLocation: silentVideo,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLogged + 10) {
        lastLogged = pct;
        console.log(`   ...${pct}%`);
      }
    },
  });

  const args = ["-y", "-i", silentVideo, "-i", voicePath];
  let musicFilter;
  const track = music === false || music === "none" ? null : typeof music === "string" ? (pickMoodTrack(music) || pickMusicTrack()) : pickMusicTrack();
  if (track && music !== false && music !== "none") {
    console.log("🎵 Music:", path.basename(track));
    args.push("-stream_loop", "-1", "-i", track);
    musicFilter = "[2:a]volume=0.10[music]";
  } else {
    args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");
    musicFilter = "[2:a]anull[music]";
  }

  const events = sfxEvents(timedDialogue.lines, card, hook, inputProps.world3d);
  console.log(`🔊 ${events.length} sound effect(s)`);
  const sfxFilters = events.map((e, i) => {
    args.push("-i", path.join(SFX_DIR, `${e.name}.mp3`));
    const ms = Math.round(e.at * 1000);
    return `[${3 + i}:a]adelay=${ms}|${ms},volume=${e.volume ?? SFX_VOLUME[e.name] ?? 0.6}[s${i}]`;
  });
  const mixInputs = ["[voice]", "[music]", ...events.map((_, i) => `[s${i}]`)];

  args.push(
    // Voice is padded so music keeps playing under the end card; -t sets the real length
    "-filter_complex",
    [musicFilter, "[1:a]apad[voice]", ...sfxFilters,
      `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=longest:normalize=0[aout]`].join(";"),
    "-map", "0:v", "-map", "[aout]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-ar", "44100",
    "-t", totalSeconds.toFixed(2),
    "-movflags", "+faststart",
    outputVideo
  );
  await runFfmpeg(args);

  console.log("✅ Video created:", outputVideo);
  return outputVideo;
}

module.exports = { renderSkit, voiceEnvelope };
