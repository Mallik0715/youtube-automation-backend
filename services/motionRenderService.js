// Shared 2.5D MotionShort renderer for both standalone MotionShorts and Story Series.
// Standalone narration keeps 1 hero character; Story Series renders separate cast characters facing & reacting together.
const path = require("path");
const fs = require("fs");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia } = require("@remotion/renderer");
const { voiceEnvelope } = require("./remotionRenderService");
const { pickMusicTrack } = require("./videoBuilderService");
const { runFfmpeg } = require("./dialogueVoiceService");

const ENTRY = path.join(__dirname, "../remotion/index.jsx");
const ASSETS = path.join(__dirname, "../assets");
const SFX_DIR = path.join(ASSETS, "sfx");

const SCENE_BACKDROP = {
  home: (n) => (n ? "night_room" : "interior"),
  room: (n) => (n ? "night_room" : "interior"),
  cabin: (n) => (n ? "night_room" : "interior"),
  street: (n) => (n ? "night_street" : "city"),
  gate: (n) => (n ? "night_street" : "city"),
  village: (n) => (n ? "night_street" : "city"),
  museum: (n) => (n ? "night_street" : "interior"),
  shore: () => "ocean",
  deck: () => "ocean",
  well: () => "ocean",
  forest: (n) => (n ? "night_street" : "hills"),
  tunnel: () => "night_room",
  temple: () => "night_room",
  office: () => "interior",
  meeting: () => "interior",
  cafe: () => "interior",
};

const CAST_LOOK = {
  A: { outfit: "suit", glasses: false },
  B: { outfit: "explorer", glasses: false },
  C: { outfit: "scientist", glasses: true },
  D: { outfit: "worker", glasses: false },
  E: { outfit: "pilot", glasses: false },
  F: { outfit: "king", glasses: true },
};
const EMOTIONS = { surprised: "shocked", worried: "worried", happy: "happy", angry: "angry", smug: "normal", neutral: "normal" };

function inferProp(text = "", prevProp = "newspaper") {
  const s = text.toLowerCase();
  if (/voicemail|phone|call|ring|text|app|buzz|signal/.test(s)) return "phone";
  if (/window|glass|curtain|outside|knock/.test(s)) return "window";
  if (/door|attic|stairs|lock|key|room/.test(s)) return "door";
  if (/ghost|dead|sister|shadow|dark|behind|creep/.test(s)) return "ghost";
  if (/submarine|deep|underwater/.test(s)) return "submarine";
  if (/ship|boat|navy|sail|ocean|lighthouse|sea/.test(s)) return "warship";
  if (/money|cash|million|dollar|bank|rich|diamond/.test(s)) return "money";
  if (/plane|flight|airport|sky/.test(s)) return "plane";
  if (/fire|burn|blast|boom|explode/.test(s)) return "explosion";
  if (/time|clock|3:07|minute|hour|night|pm|am/.test(s)) return "clock";
  return prevProp;
}

function buildCastState(ids, activeLine, idx) {
  const list = ids && ids.length ? ids : ["A", "B"];
  const slots = list.length === 1 ? [540] : list.length === 2 ? [275, 805] : [215, 540, 865];
  const spk = activeLine.speaker;
  const focus = activeLine.focus || (spk !== "N" && spk !== "V" ? spk : null);
  return list.map((id, i) => {
    const x = slots[i] ?? 540;
    const isSpeaking = spk === id;
    const isFocused = focus === id;
    const look = CAST_LOOK[id] || CAST_LOOK.A;
    const rawEmotion = isSpeaking || isFocused ? activeLine.emotion : activeLine.fx === "shake" ? "worried" : "neutral";
    const emotion = EMOTIONS[rawEmotion] || "normal";
    const pose = activeLine.fx === "shake" && (isSpeaking || isFocused || spk === "V")
      ? "panic"
      : isSpeaking
      ? emotion === "happy" ? "cheer" : idx % 2 === 1 ? "point" : "stand"
      : "stand";
    return {
      id,
      x,
      flipX: x > 540,
      outfit: look.outfit,
      glasses: look.glasses,
      hooded: isSpeaking ? !!activeLine.hooded : false,
      emotion,
      pose,
      isSpeaking,
    };
  });
}

function seriesToMotionLines(timed, hook) {
  let prevProp = inferProp(hook || "");
  let lastCast = timed.cast || ["A", "B"];
  return (timed.lines || []).map((l, idx) => {
    const backdropFn = SCENE_BACKDROP[l.scene || timed.scene] || (() => (l.night ? "night_room" : "interior"));
    const backdrop = backdropFn(!!l.night);
    const segCast = Array.isArray(l.cast) && l.cast.length ? l.cast : lastCast;
    lastCast = segCast;

    if (l.card) {
      return {
        ...l,
        text: "",
        backdrop,
        prop: prevProp,
        badge: l.card,
        rewind: /EARLIER|BEFORE|AGO/i.test(l.card),
        shake: l.fx === "shake",
        theme: l.night ? "danger" : "normal",
        cast: buildCastState(segCast, { ...l, speaker: "N" }, idx),
      };
    }

    const prop = inferProp(l.text, prevProp);
    prevProp = prop;
    const callout = l.speaker === "V"
      ? l.voiceOf === "robot" ? "AI VOICE" : l.voiceOf === "radio" ? "RADIO" : "EERIE VOICE"
      : undefined;

    return {
      ...l,
      backdrop,
      prop,
      callout,
      theme: l.night ? "danger" : "normal",
      shake: l.fx === "shake",
      cast: buildCastState(segCast, l, idx),
    };
  });
}

async function renderMotionSeries(timed, voicePath, duration, { outputName, hook = "", endCard = null, music = null } = {}) {
  const workDir = path.dirname(voicePath);
  const totalSeconds = duration + 0.8;
  const frames = Math.ceil(totalSeconds * 30);
  const mouth = await voiceEnvelope(voicePath, frames);
  const lines = seriesToMotionLines(timed, hook);
  const title = (hook || "STORY TIME").replace(/\*/g, "").toUpperCase();
  const ctaText = endCard?.a && endCard?.b ? "VOTE A OR B IN THE COMMENTS!" : "COMMENT & FOLLOW FOR THE NEXT PART!";

  const inputProps = { lines, durationSeconds: totalSeconds, title, mouth, ctaText };
  const serveUrl = await bundle({ entryPoint: ENTRY, publicDir: ASSETS });
  const comp = await selectComposition({ serveUrl, id: "MotionShort", inputProps });
  const silent = path.join(workDir, "motion_silent.mp4");

  console.log(`🎬 Rendering ${comp.durationInFrames} frames (2.5D MotionShort multi-character series)...`);
  await renderMedia({ composition: comp, serveUrl, codec: "h264", crf: 20, pixelFormat: "yuv420p", muted: true, inputProps, outputLocation: silent });

  const out = path.join(__dirname, "../storage", outputName || "motion_series.mp4");
  const moodDir = music ? path.join(ASSETS, "music", music) : null;
  const moodTracks = moodDir && fs.existsSync(moodDir) ? fs.readdirSync(moodDir).filter((f) => f.endsWith(".mp3")) : [];
  const track = moodTracks.length ? path.join(moodDir, moodTracks[0]) : pickMusicTrack();

  const args = ["-y", "-i", silent, "-i", voicePath];
  if (track) args.push("-stream_loop", "-1", "-i", track);
  else args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");

  const sfxEv = lines.filter((l) => l.sfx && fs.existsSync(path.join(SFX_DIR, `${l.sfx}.mp3`)));
  const sfxF = sfxEv.map((e, idx) => {
    args.push("-i", path.join(SFX_DIR, `${e.sfx}.mp3`));
    const ms = Math.round((e.start || 0) * 1000);
    return `[${3 + idx}:a]adelay=${ms}|${ms},volume=0.5[s${idx}]`;
  });

  const mix = ["[voice]", "[ducked]", ...sfxEv.map((_, idx) => `[s${idx}]`)];
  args.push(
    "-filter_complex",
    [
      "[1:a]apad,asplit=2[voice][sc]",
      "[2:a]volume=0.16[mus]",
      "[mus][sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=350[ducked]",
      ...sfxF,
      `${mix.join("")}amix=inputs=${mix.length}:duration=longest:normalize=0[aout]`,
    ].join(";"),
    "-map", "0:v", "-map", "[aout]",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-ar", "44100",
    "-t", totalSeconds.toFixed(2),
    "-movflags", "+faststart",
    out
  );

  await runFfmpeg(args);
  console.log("✅ 2.5D Multi-Character Series video created:", out);
  return out;
}

module.exports = { renderMotionSeries };
