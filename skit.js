// Animated two-character skit pipeline (Remotion). Separate from pipeline.js so the
// existing stock-footage channel keeps working unchanged.
//
//   npm run skit                         -> render a test video locally, no upload, topic progress untouched
//   npm run skit -- --topic "Why ..."    -> test with a specific topic
//   npm run skit -- --demo               -> built-in sample skit, no Groq call (test voices + render)
//   npm run skit -- --upload             -> next topic, render, upload to YouTube (advances topic progress)
//
// Story series (scripted, no Groq needed - see series/):
//   npm run series                       -> render the next series part locally, progress untouched
//   npm run series -- --part 3           -> render part 3 of the first series
//   npm run series -- --series dont-answer-after-9 --part 2
//   npm run series -- --upload           -> render + upload the next part (advances series progress)
require("dotenv").config();
const fs = require("fs");
const path = require("path");

const argv = process.argv.slice(2);
const UPLOAD = argv.includes("--upload");
const DEMO = argv.includes("--demo") && !UPLOAD;
const SERIES_MODE = argv.includes("--series") || argv.includes("--part");
// Fact shorts are written ahead of time (npm run write:facts), so uploading one needs no AI key
const FACT_MODE = argv.includes("--fact");
const flagValue = (name) => {
  const i = argv.lastIndexOf(name); // last: "npm run series" already passes a bare --series
  const v = i !== -1 ? argv[i + 1] : null;
  return v && !v.startsWith("--") ? v : null;
};
const SERIES_ID = flagValue("--series");
const PART = flagValue("--part") ? parseInt(flagValue("--part"), 10) : null;
const topicFlag = argv.indexOf("--topic");
const TOPIC_ARG = topicFlag !== -1 ? argv[topicFlag + 1] : null;

const required = [...(DEMO || SERIES_MODE || FACT_MODE ? [] : ["GROQ_API_KEY"]), ...(UPLOAD ? ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"] : [])];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`❌ Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const { getNextTopic, peekNextTopic } = require("./services/topicService");
// dialogueScriptService is loaded lazily below: it creates a Groq client, which throws without GROQ_API_KEY (not needed for series)
const { generateDialogueVoices } = require("./services/dialogueVoiceService");
const { renderSkit } = require("./services/remotionRenderService");

// Fact and series videos use the showcase format: facts get an AI-built 3D world of their subject
// (remotion/auto), story parts get their characters acting each scene out in a 3D set (remotion/story). AUTO_SHOWCASE=0 goes back to the old two-character skit.
const AUTO_SHOWCASE = process.env.AUTO_SHOWCASE !== "0";
async function renderPart(timed, voicePath, duration, part, outputName, kind) {
  if (!AUTO_SHOWCASE) {
    return renderSkit(timed, voicePath, duration, { outputName, hook: part.hook, endCard: part.endCard, music: part.music, looks: part.looks });
  }
  const { renderAuto } = require("./services/autoRenderService");
  return renderAuto(timed, voicePath, duration, { outputName, hook: part.hook, endCard: part.endCard, music: part.music, title: part.seriesTitle, kind, looks: part.looks });
}

const DEMO_DIALOGUE = {
  scene: "cafe",
  lines: [
    { speaker: "B", emotion: "worried", text: "Why do I keep checking if she viewed my story?" },
    { speaker: "A", emotion: "smug", text: "Because your brain treats her attention like a slot machine." },
    { speaker: "B", emotion: "surprised", text: "A slot machine? I'm not gambling!" },
    { speaker: "A", emotion: "happy", text: "Random rewards hook you harder than steady ones. Every maybe feels like a jackpot." },
    { speaker: "B", emotion: "worried", text: "So the less she replies, the more I care?" },
    { speaker: "A", emotion: "neutral", text: "Exactly. Unpredictable is addictive. Consistent is safe." },
    { speaker: "B", emotion: "happy", text: "Okay, I'm muting her story right now." },
    { speaker: "A", emotion: "smug", text: "Says the guy refreshing it with his other hand." },
  ],
};

function freshWorkDir() {
  // Fresh working folder every run so stale line audio is never reused
  const workDir = path.join(__dirname, "storage", "skit");
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  return workDir;
}

async function runSeries() {
  const { getNextPart, getPart, recordUpload, uploadedVideoId, uploadedBranch, recordInstagram, instagramMediaId, addVoteIntro, addPreviously, pickBranch } = require("./services/seriesService");
  // --instagram-only --series X --part N: re-make a part that is already on YouTube and post it only as a
  // Reel (e.g. when its Instagram upload failed). Same story branch as the YouTube video.
  const IG_ONLY = argv.includes("--instagram-only");
  if (IG_ONLY && (!SERIES_ID || !PART)) throw new Error("--instagram-only needs --series <id> --part <number>");
  const instagram = require("./services/instagramService");
  // --daily-only (runs started by a push): only the creator's own day-by-day parts, never the queue
  let part = PART ? getPart(SERIES_ID, PART, IG_ONLY ? uploadedBranch(SERIES_ID, PART) : null) : getNextPart({ advance: UPLOAD, dailyOnly: argv.includes("--daily-only") });
  if (!part) {
    console.log("🏁 Every part of every series is already uploaded. Add a new series in series/ to continue.");
    return;
  }

  // Interactive series: open with how viewers voted on the previous part (real comment counts).
  // Local testing: --votes 12,5 pretends A got 12 and B got 5.
  if (part.follows) {
    let votes = null;
    const fake = flagValue("--votes");
    if (IG_ONLY) {
      // keep the opening the YouTube video had: no new vote count, no branch change
    } else if (fake) {
      const [a, b] = fake.split(",").map(n => parseInt(n, 10) || 0);
      votes = { a, b };
    } else {
      const { countVotes, findVideoByTitle } = require("./services/voteService");
      // Saved id from our own upload, or (older uploads) look the previous part up by its title
      const prevId = uploadedVideoId(part.seriesId, part.number - 1) ||
        await findVideoByTitle(getPart(part.seriesId, part.number - 1).seo.title);
      votes = await countVotes(prevId);
      // Instagram Reel comments count too (when the previous part was also posted there)
      const igVotes = instagram.isConfigured() ? await instagram.countInstagramVotes(instagramMediaId(part.seriesId, part.number - 1)) : null;
      if (igVotes) votes = { a: (votes?.a || 0) + igVotes.a, b: (votes?.b || 0) + igVotes.b };
      if (votes) console.log(`🗳️  Total votes: A ${votes.a} · B ${votes.b}`);
    }
    // Branching series: the story goes the way most viewers voted (default from the script when too few votes)
    if (part.branching && !IG_ONLY) {
      // ...unless the creator already picked the option for this part on the writer page
      const branch = part.decided || pickBranch(votes, part.follows);
      if (branch !== part.follows) part = getPart(part.seriesId, part.number, branch);
      console.log(`🔀 Story continues with option ${branch.toUpperCase()}`);
    }
    part = addVoteIntro(part, votes);
    console.log("🗳️ ", part.voteIntro);
  }
  // Day 2 on: a short "Previously..." flashback before anything else
  part = addPreviously(part);
  if (part.previously) console.log("⏪ Previously:", part.previously.text);
  console.log(`========== SERIES: ${part.seriesTitle} - Part ${part.number}/${part.total}: ${part.partTitle} ==========`);

  const workDir = freshWorkDir();
  const { voicePath, duration, lines } = await generateDialogueVoices(part.dialogue, workDir);
  const timed = { scene: part.dialogue.scene, lines };
  fs.writeFileSync(path.join(workDir, "dialogue.json"), JSON.stringify({ series: part.seriesId, part: part.number, ...timed }, null, 2));

  const outputName = `series_${part.seriesId}_part${part.number}.mp4`;
  const video = await renderPart(timed, voicePath, duration, part, outputName, "series");

  if (IG_ONLY) {
    if (!instagram.isConfigured()) throw new Error("INSTAGRAM_USER_ID / INSTAGRAM_ACCESS_TOKEN are not set");
    const reel = await instagram.uploadReel(video, instagram.captionFor(part));
    recordInstagram(part.seriesId, part.number, reel.id);
    console.log("🎉 Posted to Instagram only:", reel.permalink || reel.id);
    return;
  }
  if (!UPLOAD) {
    console.log("📝 Title would be:", part.seo.title);
    console.log("🧪 Test run - not uploaded. Watch it here:", video);
    return;
  }
  const { uploadToYouTube } = require("./services/uploadService");
  const url = await uploadToYouTube(video, part.seo.title, part.seo.description, part.seo.tags);
  // Remembered so the next part can count this part's A/B comments
  recordUpload(part.seriesId, part.number, new URL(url).searchParams.get("v"), part.branching ? part.follows : null);
  console.log("🎉 SUCCESS! Part uploaded:", url);

  // Same video as an Instagram Reel. A failure here never undoes or blocks the YouTube upload.
  if (instagram.isConfigured()) {
    try {
      const reel = await instagram.uploadReel(video, instagram.captionFor(part));
      recordInstagram(part.seriesId, part.number, reel.id);
    } catch (err) {
      console.warn(`⚠️ Instagram upload failed (YouTube upload is done): ${err.message}`);
    }
  }
}

// True-story fact shorts (services/factService.js): the next written fact, or --fact-id <id>
async function runFact() {
  const { nextFact, factPart, recordFact, recordFactInstagram } = require("./services/factService");
  const id = flagValue("--fact-id") || nextFact();
  if (!id) {
    console.log("🏁 No written fact left to upload. Add topics to series/facts/topics.json and run npm run write:facts.");
    return;
  }
  const part = factPart(id);
  console.log(`========== FACT: ${part.seriesTitle} (${id}) ==========`);
  const workDir = freshWorkDir();
  const { voicePath, duration, lines } = await generateDialogueVoices(part.dialogue, workDir);
  const timed = { scene: part.dialogue.scene, lines };
  fs.writeFileSync(path.join(workDir, "dialogue.json"), JSON.stringify({ fact: id, ...timed }, null, 2));
  const video = await renderPart(timed, voicePath, duration, part, `fact_${id}.mp4`, "fact");
  if (!UPLOAD) {
    console.log("📝 Title would be:", part.seo.title);
    console.log("🧪 Test run - not uploaded. Watch it here:", video);
    return;
  }
  const { uploadToYouTube } = require("./services/uploadService");
  const url = await uploadToYouTube(video, part.seo.title, part.seo.description, part.seo.tags);
  recordFact(id, new URL(url).searchParams.get("v"));
  console.log("🎉 SUCCESS! Fact uploaded:", url);
  const instagram = require("./services/instagramService");
  if (instagram.isConfigured()) {
    try {
      const reel = await instagram.uploadReel(video, instagram.captionFor(part));
      recordFactInstagram(id, reel.id);
    } catch (err) {
      console.warn(`⚠️ Instagram upload failed (YouTube upload is done): ${err.message}`);
    }
  }
}

async function run() {
  if (argv.includes("--fact")) return runFact();
  if (SERIES_MODE || process.env.SKIT_MODE === "series") return runSeries();
  console.log("========== SKIT PIPELINE START ==========");
  const topic = TOPIC_ARG || (UPLOAD ? getNextTopic() : peekNextTopic());
  console.log("🎯 Topic:", topic);

  const { generateDialogue } = require("./services/dialogueScriptService");
  const dialogue = DEMO ? DEMO_DIALOGUE : await generateDialogue(topic);

  const workDir = freshWorkDir();
  const { voicePath, duration, lines } = await generateDialogueVoices(dialogue, workDir);
  const timed = { scene: dialogue.scene, lines };
  // Saved so the exact skit can be inspected or re-rendered
  fs.writeFileSync(path.join(workDir, "dialogue.json"), JSON.stringify({ topic, ...timed }, null, 2));

  const video = await renderSkit(timed, voicePath, duration);

  if (!UPLOAD) {
    console.log("🧪 Test run - not uploaded. Watch it here:", video);
    return;
  }

  const { generateSEO } = require("./services/seoService");
  const { dialogueToScript } = require("./services/dialogueScriptService");
  const { uploadToYouTube } = require("./services/uploadService");
  const seo = await generateSEO(topic, dialogueToScript(dialogue));
  const url = await uploadToYouTube(video, seo.title, seo.description, seo.tags);
  console.log("🎉 SUCCESS! Video uploaded:", url);
}

run()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("❌ Skit pipeline error:", err);
    process.exit(1);
  });
