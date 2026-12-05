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
  title: "WHEN PEPSI OWNED A NAVY",
  outputName: "motion_open_loop_demo.mp4",
  seo: {
    title: "How Pepsi Briefly Owned the 6th Largest Navy #shorts",
    description: "In 1989, the Soviet Union paid Pepsi in actual warships. Here's how a soda company built a navy.\n\n#shorts #history #truestory #absurdhistory",
    tags: ["pepsi navy", "absurd history", "true story", "shorts", "weird history"],
  },
  lines: [
    { speaker: "N", voice: VOICE, backdrop: "ocean", prop: "warship", callout: "17 SUBMARINES", character: { outfit: "suit", emotion: "shocked", pose: "panic" }, sfx: "boom", shake: true, text: "In 1989, Pepsi owned seventeen submarines, a cruiser, and a destroyer—making a soda company the sixth largest navy on Earth." },
    { speaker: "N", voice: VOICE, backdrop: "interior", prop: "soda_can", badge: "YEAR 1959", rewind: true, character: { outfit: "suit", emotion: "normal", pose: "stand" }, sfx: "whoosh", text: "Wait—how does a soft drink brand end up with warships? It started when the Soviet Union fell in love with Pepsi." },
    { speaker: "N", voice: VOICE, backdrop: "interior", prop: "money", callout: "WORTHLESS CASH", theme: "danger", character: { outfit: "suit", emotion: "worried", pose: "stand" }, sfx: "stinger", text: "There was just one problem: Soviet money wasn't accepted anywhere outside the country." },
    { speaker: "N", voice: VOICE, backdrop: "city", prop: "newspaper", badge: "VODKA TRADE", character: { outfit: "worker", emotion: "normal", pose: "point" }, sfx: "pop", text: "At first, they paid Pepsi in vodka—like trading your lunchbox snacks for homework answers." },
    { speaker: "N", voice: VOICE, backdrop: "ocean", prop: "submarine", badge: "YEAR 1989", callout: "SOVIET FLEET", character: { outfit: "sailor", emotion: "shocked", pose: "jump" }, sfx: "boom", shake: true, text: "By 1989, Pepsi wanted billions more in syrup, so the Soviets handed over twenty real military vessels instead." },
    { speaker: "N", voice: VOICE, backdrop: "ocean", prop: "trophy", callout: "SCRAP METAL", character: { outfit: "suit", emotion: "happy", pose: "cheer" }, sfx: "pop", text: "Pepsi sold the fleet for scrap metal—smartest deal ever or total madness? Comment below and follow for tomorrow's true story!" },
  ],
};

async function generatePlan(topic) {
  const { askGeminiJSON } = require("../services/geminiClient");
  const system = `You write 50-58 second viral 2.5D Illustrated Story Explainers for YouTube Shorts / Instagram Reels specializing strictly in:
- Absurd True Stories (bizarre real history, unbelievable true events — NEVER invent facts, numbers, or fake quotes).

Use the 2-SECOND OPEN-LOOP + RETENTION + CTA formula (10-12 beats, ~125-145 words total — MUST stay under 58 seconds):
1. Beat 1 (0-2.5s): Start at the UNANSWERED CLIMAX / ABSURD RESULT (shake:true, sfx:"boom"). No "Hey guys" or slow intros.
2. Beat 2: Fast rewind ("Wait—how did...", "In 1989...") with rewind:true setting the real year, place, and stakes.
3. Beats 3-11: Mix narrator ("N") beats with natural character lines ("A", "B", "C") or eerie/radio/robot offscreen lines ("V" with voiceOf:"C"|"robot"|"radio" and fx:"echo"|"robot"|"radio"). Vary line length naturally—short 3-word reactions OR 2-sentence beats, conversational spoken style, zero AI/corporate phrasing, plus ONE vivid everyday analogy. Use rewind:true whenever a plan fails and resets.
4. Payoff: Resolves Beat 1.
5. Final Beat (CTA): One quick binary comment question + specific reason to follow (never generic "follow for more").

CRITICAL VISUAL MATCHING: Every beat's visuals MUST match what is being spoken in that exact beat!
Return ONLY valid JSON:
{
  "title": "SHORT CAPS HOOK TITLE (max 5 words)",
  "seoTitle": "Catchy YouTube Shorts title under 60 chars #shorts",
  "description": "2-sentence IG/YT caption + #shorts #history #truestory",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "lines": [
    {
      "speaker": "N|A|B|C|V",
      "voiceOf": "only when speaker is V: C|robot|radio",
      "fx": "only when speaker is V: echo|robot|radio",
      "backdrop": "ocean|desert|city|hills|space|interior|night_room|night_street",
      "prop": "warship|ship|submarine|soda_can|money|vault|plane|rocket|bird|emu|explosion|fire|tower|building|clock|dial|trophy|crown|newspaper|phone|window|door|ghost",
      "callout": "2-3 WORD POINTER LABEL (optional, use on 4-6 key beats)",
      "badge": "YEAR 1989 or 20,000 EMUS (optional top pill)",
      "rewind": false,
      "theme": "normal|danger",
      "character": {
        "outfit": "worker|sailor|soldier|scientist|pilot|suit|king|explorer",
        "emotion": "normal|happy|shocked|worried|angry",
        "pose": "stand|point|jump|cheer|panic"
      },
      "sfx": "boom|whoosh|pop|stinger",
      "shake": false,
      "text": "Natural spoken line or dialogue (vary length from 3 words to 2 sentences)."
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
    lines: (data.lines || []).map((l) => {
      const spk = l.speaker || "N";
      return spk === "N" ? { speaker: "N", voice: VOICE, ...l } : { speaker: spk, ...l };
    }),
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
