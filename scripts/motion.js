// Studio 2.5D Motion-Graphics Short generator & renderer (zero Three.js / WebGL).
// Usage:
//   npm run motion                                  -> renders built-in Open-Loop flagship sample
//   npm run motion -- --topic "What If ..."         -> generates Open-Loop script via GEMINI_API_KEY and renders
//   npm run motion -- --upload                      -> next topic from topicService.js -> render -> upload to YouTube
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderMedia } = require("@remotion/renderer");
const { generateDialogueVoices, runFfmpeg } = require("../services/dialogueVoiceService");
const { voiceEnvelope } = require("../services/remotionRenderService");
const { pickMusicTrack } = require("../services/videoBuilderService");
const { getNextTopic, peekNextTopic } = require("../services/motionTopics");

const VOICE = { voice: process.env.TTS_VOICE_N || "en-US-AndrewMultilingualNeural", rate: "+16%", pitch: "+0Hz" };

const DEMO = {
  title: "A HAND GRABBED HIM BACK",
  outputName: "motion_open_loop_demo.mp4",
  seo: {
    title: "A Diver Reached Into a Sunken Ship... #shorts",
    description: "Sixty hours underwater in pitch-black darkness—how Harrison Okene survived the impossible.\n\n#shorts #survival #truestory #ocean",
    tags: ["harrison okene", "sunken ship survival", "true story", "shorts", "ocean mystery"],
  },
  lines: [
    { speaker: "N", voice: VOICE, theme: "danger", visual: "radar", stat: "100 FT UNDERWATER", sfx: "boom", shake: true, text: "A rescue diver reached into a pitch-black sunken ship—and a freezing hand grabbed him back." },
    { speaker: "N", voice: VOICE, theme: "cyan", visual: "clock", stat: "60 HOURS TRAPPED", sfx: "whoosh", text: "Sixty hours earlier, Harrison's tugboat flipped and sank to the ocean floor." },
    { speaker: "N", voice: VOICE, theme: "danger", visual: "slash", stat: "ZERO ESCAPE", items: ["NO LIGHT", "NO FOOD", "SHARKS OUTSIDE"], sfx: "stinger", text: "He survived in a tiny four-foot air pocket—with freezing water rising to his chest." },
    { speaker: "N", voice: VOICE, theme: "cyan", visual: "wave", stat: "OXYGEN RUNNING OUT", sfx: "whoosh", text: "Every breath turned the air toxic, and sharks circled just outside the door." },
    { speaker: "N", voice: VOICE, theme: "danger", visual: "shockwave", stat: "ONE LAST CHANCE", sfx: "boom", shake: true, text: "When he heard divers outside, he swam into the dark and touched a helmet." },
    { speaker: "N", voice: VOICE, theme: "emerald", visual: "finale", stat: "THE MIRACLE", headline: "SURVIVED 60 HOURS", sfx: "pop", text: "The diver thought he found a body—until that hand grabbed him back." },
  ],
};

async function generatePlan(topic) {
  const { askGeminiJSON } = require("../services/geminiClient");
  const system = `You write 50-58 second viral 2.5D animated YouTube Shorts / Instagram Reels for a channel specializing strictly in:
- Absurd True Stories (bizarre real history, unbelievable true events, real-life twists — NEVER invent facts, numbers, or fake quotes).

Use the 2-SECOND OPEN-LOOP + RETENTION + CTA formula (10-12 lines, ~140-160 words total):
1. Line 1 (0-2.5s): Start at the UNANSWERED CLIMAX / ABSURD RESULT so the viewer HAS to watch until the end (shake:true, sfx:"boom"). No "Hey guys" or slow intros.
2. Line 2: Fast rewind ("Here's how it happened...", "In 1989...") setting the real year, place, and stakes.
3. Lines 3-8: Escalating beats (8-14 words each, conversational spoken style, zero AI/corporate phrasing) — what went wrong, why it got worse, and ONE vivid everyday analogy.
4. Line 9-10: The payoff that answers Line 1.
5. Final Line (CTA): One quick binary comment question + specific reason to follow (never generic "follow for more" — e.g., "Smartest deal ever or total madness? Comment below and follow for tomorrow's absurd true story.").

Return JSON:
{
  "title": "SHORT CAPS HOOK TITLE (max 5 words)",
  "seoTitle": "Catchy YouTube Shorts title under 60 chars #shorts",
  "description": "2-sentence description + hashtags",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "lines": [
    {
      "theme": "gold|danger|cyan|emerald",
      "visual": "counter|slash|clock|earth|float|slam|crowd|jet|wave|radar|vault|brain|shockwave|finale",
      "stat": "2-4 WORD STAT PILL",
      "headline": "optional 2-3 word finale headline",
      "sfx": "boom|whoosh|pop|stinger",
      "shake": false,
      "text": "Punchy 8-14 word spoken line."
    }
  ]
}`;
  const { data } = await askGeminiJSON({ system, user: `Topic: ${topic}`, maxTokens: 4500, temperature: 0.75 });
  const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return {
    title: data.title || topic.toUpperCase(),
    outputName: `motion_${slug}.mp4`,
    seo: {
      title: String(data.seoTitle || `${topic} #shorts`).slice(0, 100),
      description: data.description || `${topic}\n\n#shorts #facts`,
      tags: Array.isArray(data.tags) ? data.tags : ["shorts", "facts"],
    },
    lines: (data.lines || []).map((l) => ({ speaker: "N", voice: VOICE, ...l })),
  };
}

(async () => {
  const UPLOAD = process.argv.includes("--upload");
  const i = process.argv.indexOf("--topic");
  const topicArg = i !== -1 ? process.argv[i + 1] : null;
  const topic = topicArg || (UPLOAD ? getNextTopic() : null);
  const plan = topic ? await generatePlan(topic) : DEMO;

  const workDir = path.join(__dirname, "../storage/skit");
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });

  const { voicePath, duration, lines } = await generateDialogueVoices({ scene: "office", lines: plan.lines }, workDir);
  const totalSeconds = duration + 0.6;
  const frames = Math.ceil(totalSeconds * 30);
  const mouth = await voiceEnvelope(voicePath, frames);

  const inputProps = { lines, durationSeconds: totalSeconds, title: plan.title, mouth };
  const serveUrl = await bundle({ entryPoint: path.join(__dirname, "../remotion/index.jsx"), publicDir: path.join(__dirname, "../assets") });
  const comp = await selectComposition({ serveUrl, id: "MotionShort", inputProps });
  const silent = path.join(workDir, "motion_silent.mp4");

  console.log(`🎬 Rendering ${comp.durationInFrames} frames (2.5D MotionShort)...`);
  await renderMedia({ composition: comp, serveUrl, codec: "h264", crf: 20, pixelFormat: "yuv420p", muted: true, inputProps, outputLocation: silent });

  const out = path.join(__dirname, "../storage", plan.outputName);
  const track = pickMusicTrack();
  const args = ["-y", "-i", silent, "-i", voicePath];
  if (track) args.push("-stream_loop", "-1", "-i", track);
  else args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");

  const sfxDir = path.join(__dirname, "../assets/sfx");
  const sfxEv = lines.filter((l) => l.sfx && fs.existsSync(path.join(sfxDir, `${l.sfx}.mp3`)));
  const sfxF = sfxEv.map((e, idx) => {
    args.push("-i", path.join(sfxDir, `${e.sfx}.mp3`));
    const ms = Math.round(e.start * 1000);
    return `[${3 + idx}:a]adelay=${ms}|${ms},volume=0.45[s${idx}]`;
  });

  const mix = ["[voice]", "[ducked]", ...sfxEv.map((_, idx) => `[s${idx}]`)];
  args.push(
    "-filter_complex",
    [
      "[1:a]apad,asplit=2[voice][sc]",
      "[2:a]volume=0.18[mus]",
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
  console.log("✅ Studio 2.5D video created:", out);

  if (UPLOAD) {
    const { uploadToYouTube } = require("../services/uploadService");
    const url = await uploadToYouTube(out, plan.seo.title, plan.seo.description, plan.seo.tags);
    console.log("🎉 Uploaded to YouTube:", url);
    const instagram = require("../services/instagramService");
    if (instagram.isConfigured()) {
      try {
        const reel = await instagram.uploadReel(out, `${plan.seo.description}`);
        console.log("🎉 Uploaded to Instagram:", reel.permalink || reel.id);
      } catch (err) {
        console.warn("⚠️ Instagram upload failed:", err.message);
      }
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
