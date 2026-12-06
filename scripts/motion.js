// 3D Absurd True Story Short generator & renderer (Three.js World3D + toon.jsx characters).
// Usage:
//   npm run motion                                  -> renders built-in Open-Loop 3D ship demo
//   npm run motion -- --topic "How Pepsi ..."       -> generates 3D script via GEMINI_API_KEY and renders
//   npm run motion -- --upload                      -> next story from motionTopics.js -> render -> upload to YouTube & IG
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { generateDialogueVoices } = require("../services/dialogueVoiceService");
const { renderSkit } = require("../services/remotionRenderService");
const { getNextTopic } = require("../services/motionTopics");

const DEMO = {
  scene: "ship",
  music: false,
  hook: "THE *NAVY* THAT RENAMED LEFT",
  outputName: "motion_open_loop_demo.mp4",
  endCard: { title: "FOLLOW FOR A WEIRD", subtitle: "TRUE STORY EVERY DAY", sfx: "pop" },
  seo: {
    title: "The Navy That Officially Renamed Left #shorts",
    description: "Britain's Royal Navy once officially renamed the left side of its ships in 1844.\n\n#shorts #history #truestory #navy",
    tags: ["royal navy", "port and starboard", "absurd history", "true story", "shorts"],
  },
  looks: {
    A: { name: "Captain", skin: "#F3BE7C", hair: "#22180F", shirt: "#163566", shirtDark: "#0F2447", pants: "#162033", shoes: "#111", top: "suit", bottom: "pants", cap: "#14243D", mustache: true },
    B: { name: "Sailor", skin: "#F3BE7C", hair: "#3B2818", shirt: "#1B3F7A", shirtDark: "#122B54", pants: "#162033", shoes: "#111", top: "shirt", bottom: "pants", cap: "#14243D" },
  },
  lines: [
    { speaker: "N", focus: "B", cast: ["A", "B"], scene: "ship", emotion: "surprised", move: "in", fx: "shake", sfx: "boom", text: "Britain's Royal Navy once officially renamed the left side of its ships!" },
    { speaker: "N", focus: "B", cast: ["A", "B"], scene: "ship", emotion: "confused", text: "On a ship, your left depends on which way you're facing." },
    { speaker: "N", focus: "B", cast: ["A", "B"], scene: "ship", emotion: "worried", move: "pace", sfx: "whoosh", text: "Shout larboard and starboard across a stormy deck, and they sound identical!" },
    { speaker: "N", focus: "A", cast: ["A", "B"], scene: "ship", emotion: "angry", pose: "point", text: "Half the crew turned left into incoming cannons while orders went the wrong way!" },
    { speaker: "N", focus: "A", cast: ["A", "B"], scene: "beach", emotion: "smug", move: "in", sfx: "pop", text: "So in 1844, the Royal Navy officially swapped larboard for port." },
    { speaker: "N", focus: "B", cast: ["A", "B"], scene: "ship", emotion: "happy", sfx: "pop", text: "An entire navy renamed left because it sounded too much like right! Follow for more!" },
  ],
};

async function generatePlan(topic) {
  const { askGeminiJSON } = require("../services/geminiClient");
  const system = `You write 45-58 second viral 3D animated Shorts / Instagram Reels (Three.js World3D + toon characters) strictly about:
- Absurd True Stories (bizarre real history, unbelievable true events — NEVER invent facts, numbers, or fake quotes).

A British storyteller narrator ("N") speaks EVERY line while the on-screen 3D characters act out the story!
Use the 2-SECOND OPEN-LOOP + RETENTION + CTA formula (10-12 beats, ~125-145 words total, MUST stay under 58 seconds):
1. Beat 1 (0-2.5s): Start at the UNANSWERED CLIMAX / ABSURD RESULT (fx:"shake", sfx:"boom", emotion:"surprised"). Put 1-2 *starred* words in "hook".
2. Beat 2: Fast rewind ("Back in 1989...", "Here's how...") setting year, place, and stakes.
3. Beats 3-9: Escalating story beats acted out by characters ("focus": "A"|"B") moving ("move": "in"|"pace"|"out") with rich expressions:
   - "confused" (dizzy spiral eyes!), "worried" (sweat drop!), "surprised", "angry", "smug", "happy".
   Include ONE vivid everyday analogy!
4. Payoff + CTA: Resolves Beat 1 and closes with a quick binary comment question + follow hook.

Allowed "scene" values: ship, beach, park, forest, desert, street, city, office, home, room, airplane, volcano, museum, controlroom, tunnel.
Return ONLY valid JSON:
{
  "scene": "primary scene from allowed list",
  "hook": "SHORT CAPS HOOK WITH *STARRED* HIGHLIGHT WORD",
  "seoTitle": "Catchy YouTube Shorts title under 60 chars #shorts",
  "description": "2-sentence IG/YT caption + #shorts #history #truestory",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "endCard": { "title": "FOLLOW FOR A WEIRD", "subtitle": "TRUE STORY EVERY DAY", "sfx": "pop" },
  "lines": [
    {
      "speaker": "N",
      "focus": "A|B",
      "cast": ["A", "B"],
      "scene": "scene from allowed list",
      "night": false,
      "move": "in|pace|out or null",
      "emotion": "neutral|happy|worried|confused|surprised|smug|angry|scared",
      "fx": "shake or null",
      "sfx": "boom|whoosh|pop|stinger or null",
      "text": "Engaging storyteller line (vary naturally from 5 words to 2 sentences)."
    }
  ]
}`;
  const { data } = await askGeminiJSON({ system, user: `Topic: ${topic}`, maxTokens: 4500, temperature: 0.75 });
  const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return {
    scene: data.scene || "street",
    music: false,
    hook: data.hook || topic.toUpperCase(),
    endCard: data.endCard || { title: "FOLLOW FOR A WEIRD", subtitle: "TRUE STORY EVERY DAY", sfx: "pop" },
    outputName: `motion_${slug}.mp4`,
    seo: {
      title: String(data.seoTitle || `${topic} #shorts`).slice(0, 100),
      description: data.description || `${topic}\n\n#shorts #history #truestory`,
      tags: Array.isArray(data.tags) ? data.tags : ["shorts", "history", "truestory"],
    },
    lines: (data.lines || []).map((l) => ({ speaker: "N", cast: ["A", "B"], scene: data.scene || "street", ...l })),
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

  const { voicePath, duration, lines } = await generateDialogueVoices({ scene: plan.scene, lines: plan.lines }, workDir);
  const timed = { scene: plan.scene, lines };
  const video = await renderSkit(timed, voicePath, duration, {
    outputName: plan.outputName,
    hook: plan.hook,
    endCard: plan.endCard,
    music: plan.music,
    looks: plan.looks || null,
  });

  if (UPLOAD) {
    const { uploadToYouTube } = require("../services/uploadService");
    const url = await uploadToYouTube(video, plan.seo.title, plan.seo.description, plan.seo.tags);
    console.log("🎉 Uploaded to YouTube:", url);
    const instagram = require("../services/instagramService");
    if (instagram.isConfigured()) {
      try {
        const reel = await instagram.uploadReel(video, plan.seo.description);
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
