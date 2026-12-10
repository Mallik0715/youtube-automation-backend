// True-story fact shorts ("Seventy-four soldiers knocked down a bridge by walking across it").
// Each fact is a one-part story in series/facts/<id>.json, in the same format as the series (so the validator,
// voices, 3D world and uploader all work unchanged), with kind "fact": no A/B choice, a "follow for more" ending.
// series/facts/topics.json is the list, in upload order: { id, title, facts } - "facts" are the documented facts the
// script may use (the AI is told not to invent anything beyond them).
// The script formula follows mromidev/claude-animated-shorts SKILL.md: hook, setting, escalation, snap,
// "Luckily... / Unluckily...", one everyday analogy, the consequence, a callback twist.
const fs = require("fs");
const path = require("path");
const { buildPart } = require("./seriesService");
const { validateSeries, SCENES, CHARACTERS, EMOTIONS, SFX } = require("./seriesValidator");
const { buildLook, SPEC_HELP } = require("./characterBuilder");

const FACTS_DIR = path.join(__dirname, "../series/facts");
const TOPICS_FILE = path.join(FACTS_DIR, "topics.json");
const PROGRESS_FILE = path.join(__dirname, "series_progress.json");
const key = (id) => `fact-${id}:1`;

const topics = () => JSON.parse(fs.readFileSync(TOPICS_FILE, "utf8"));
const factFile = (id) => path.join(FACTS_DIR, `${id}.json`);
const progress = () => { try { return JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf8")); } catch { return { videos: {} }; } };

function loadFact(id) {
  return { ...JSON.parse(fs.readFileSync(factFile(id), "utf8")), file: `facts/${id}` };
}

/** Topics a hand-made showcase short covers (scripts/showcase/posts.js): never also posted as an automatic fact */
function showcaseTopics() {
  try {
    return new Set(Object.values(require("../scripts/showcase/posts").POSTS).map((p) => p.topic).filter(Boolean));
  } catch {
    return new Set();
  }
}

/** The next written fact that isn't on YouTube yet (topics.json order), or null */
function nextFact() {
  const videos = progress().videos || {};
  const skip = showcaseTopics();
  const t = topics().find((x) => fs.existsSync(factFile(x.id)) && !videos[key(x.id)] && !skip.has(x.id));
  return t ? t.id : null;
}

/** Everything the renderer / uploader needs for one fact (same shape as a series part) */
function factPart(id) {
  const s = loadFact(id);
  return buildPart({ ...s, id: `fact-${id}` }, 0);
}

function recordFact(id, videoId) {
  const p = progress();
  p.videos = { ...(p.videos || {}), [key(id)]: videoId };
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p));
}
function recordFactInstagram(id, mediaId) {
  const p = progress();
  p.videos = { ...(p.videos || {}), [`ig:${key(id)}`]: mediaId };
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p));
}

// ---------------- writing ----------------
const FORMULA = `Write a 45-60 second high-retention viral YouTube Short (Zack D. Films / fast-paced explainer style). Beat formula:
1. Hook (0-3s): pattern-interrupt opening line that creates instant curiosity or stakes ("You have 24 hours to...", "In 1983, a plane ran out of fuel at 41,000 feet...").
2. Setting: crisp 1-sentence setup (year, place, stakes) — no fluff.
3. Escalation: 3-4 rapid, punchy beats (6-12 words each) where every beat raises the stakes or flips expectations.
4. The snap: the exact moment everything goes wrong (or right) — pair with "fx": "shake" and "sfx": "boom".
5. Optional deadpan double line, only if TRUE: "Luckily, ... / Unluckily, ...".
6. Explanation: the core idea explained through one vivid, everyday analogy.
7. Consequence: what changed because of it.
8. Callback twist: a punchy final line that pays off the hook.
Never describe what the viewer already sees. Short, punchy sentences. Family-friendly: deaths may be stated plainly, never graphic.
USE ONLY THE FACTS GIVEN. Do not invent numbers, names, dates, quotes or details that are not in the facts. If a fact is not given, leave it out.`;

/** Asks the AI for one fact script. topic: { id, title, facts } */
async function writeFact(topic, onLog = () => {}) {
  const { ask, normalizeSegments, SCENE_HINTS } = require("./seriesWriterService");
  const system = `${FORMULA}
A narrator tells the story while 3D cartoon characters act it out. ONLY the narrator speaks.
Return JSON only:
{"title": "short series-style title for the video, max 40 chars",
 "hook": "on-screen headline, max 10 words, wrap 1-3 key words in *stars*",
 "description": "1-2 sentence YouTube description",
 "hashtags": ["#shorts", "#truestory", 3 more],
 "tags": [5 search phrases],
 "characters": [1-4 people who appear: {"code": "A", "name": "...", "role": "...", "look": {...}}],
 "segments": [{"scene": "...", "night": false, "cast": ["A"], "lines": [ ... ]}]}
- Character codes A, B, C, D in order. Each character's ${SPEC_HELP}
- segment = one place, 1-3 segments. scene must be one of: ${SCENES.map((s) => `${s} (${SCENE_HINTS[s] || s})`).join(", ")}.
- cast = codes on screen in that place, 1-3, left to right.
- Narrator line: {"speaker": "N", "text": "...", "focus": "A", "emotion": "surprised"} - focus = who the camera shows (in that segment's cast).
- 0-2 quote lines (max 10 words, only a real documented quote): {"speaker": "A", "emotion": "...", "text": "..."}.
- emotion: one of ${EMOTIONS.join(", ")}. Optional "fx": "shake" (max 2) and "sfx": one of ${SFX.join(", ")}.
- Length: 10-14 lines, 120-150 words in total.
- Describe actions plainly so the picture can act them out: walked, ran, drove the car, climbed, fell, hugged, pointed, typed, stared at the screen, the lights went out, storm / fog / rain.`;
  const user = `Story: ${topic.title}\nFacts (use only these):\n${topic.facts}`;
  let feedback = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await ask(system, user + feedback, 5000, onLog);
    const chars = (Array.isArray(r.characters) ? r.characters : []).filter((c) => c && CHARACTERS.includes(c.code)).slice(0, 4);
    const series = {
      id: `fact-${topic.id}`, kind: "fact", title: String(r.title || topic.title).slice(0, 60), interactive: false, branching: false,
      description: r.description || topic.title, sources: topic.source || "", hashtags: Array.isArray(r.hashtags) ? r.hashtags.slice(0, 6) : ["#shorts", "#truestory"],
      tags: Array.isArray(r.tags) ? r.tags.slice(0, 8) : [], music: "suspense",
      characters: chars, names: Object.fromEntries(chars.map((c) => [c.code, c.name])),
      looks: Object.fromEntries(chars.map((c) => [c.code, buildLook(c.look || {}, c.name)])),
      parts: [{ title: String(r.title || topic.title).slice(0, 40), hook: r.hook || topic.title, segments: normalizeSegments(r.segments) }],
    };
    const check = validateSeries(series).parts[0];
    const problems = [...check.errors, ...(check.seconds > 64 ? [`too long (~${check.seconds}s) - cut to about 130 words`] : []), ...(check.seconds < 35 ? [`too short (~${check.seconds}s) - about 130 words`] : [])];
    if (!problems.length) return series;
    onLog(`   ${topic.id}: ${problems.join("; ")}${attempt < 3 ? " - asking the AI to fix it" : ""}`);
    if (attempt === 3) throw new Error(`${topic.id}: ${problems.join("; ")}`);
    feedback = `\n\nYour previous answer had these problems, fix them: ${problems.join("; ")}`;
  }
}

function saveFact(topicId, series) {
  fs.mkdirSync(FACTS_DIR, { recursive: true });
  fs.writeFileSync(factFile(topicId), JSON.stringify(series, null, 2) + "\n");
}

module.exports = { topics, loadFact, nextFact, factPart, recordFact, recordFactInstagram, writeFact, saveFact, factFile, FACTS_DIR };
