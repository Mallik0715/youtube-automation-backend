const fs = require("fs");
const path = require("path");
const { segmentDetails, stickyBefore, lineLight, lineMove, linePosition, lineFeet, lineActions, lineMessage } = require("./sceneDetails");

// Series scripts live in series/ (hand-written .js files, or .json files saved by the series writer page).
// series/queue.json is the upload order (file names). Progress is tracked by series id, so series can be
// added, reordered or removed in the queue without ever repeating an uploaded part.
const SERIES_DIR = path.join(__dirname, "../series");
const QUEUE_FILE = path.join(SERIES_DIR, "queue.json");

/** Loads one series by file name (no extension). JSON is read fresh each time (the writer page edits it). */
function loadSeriesFile(name) {
  const json = path.join(SERIES_DIR, `${name}.json`);
  const s = fs.existsSync(json) ? JSON.parse(fs.readFileSync(json, "utf8")) : require(path.join(SERIES_DIR, `${name}.js`));
  return { ...s, file: name };
}

function readQueue() {
  return JSON.parse(fs.readFileSync(QUEUE_FILE, "utf8"));
}

function writeQueue(names) {
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(names, null, 2) + "\n", "utf8");
}

/** The series in upload order */
function queueSeries() {
  // Daily series are posted when the creator pushes a part, never by the queue
  return readQueue().map(loadSeriesFile).filter(s => !s.daily);
}

/** Every series script in series/, queued or not (helpers and non-series files are skipped) */
function allSeries() {
  return fs.readdirSync(SERIES_DIR)
    .filter(f => /\.(js|json)$/.test(f) && f !== "queue.json")
    .map(f => f.replace(/\.(js|json)$/, ""))
    .filter((n, i, arr) => arr.indexOf(n) === i)
    .map(n => { try { return loadSeriesFile(n); } catch { return null; } })
    .filter(s => s && Array.isArray(s.parts));
}

// Everything that can upload: the queue plus the creator's daily series
const SERIES = [...queueSeries(), ...allSeries().filter(s => s.daily)];

// Committed back by the workflow, like topic_progress.json
const PROGRESS_FILE = path.join(__dirname, "series_progress.json");
const CARD_SECONDS = 1.6;

/** @param {string|null} json - progress file contents to use instead of the local file (e.g. GitHub's copy) */
function loadProgress(json = null) {
  let data = {};
  try { data = JSON.parse(json || fs.readFileSync(PROGRESS_FILE, "utf8")); } catch {}
  // videos: "<seriesId>:<part>" -> YouTube video id, so the next part can count the A/B votes
  const progress = { seriesId: data.seriesId || null, part: data.part || 0, done: data.done || [], videos: data.videos || {}, branches: data.branches || {} };
  // Older progress files stored the queue position ("series": 1) - convert to ids using the original order
  if (!progress.seriesId && typeof data.series === "number") {
    const list = queueSeries();
    progress.seriesId = list[data.series]?.id || null;
    progress.done = [...new Set([...progress.done, ...list.slice(0, data.series).map(s => s.id)])];
  }
  return progress;
}

function saveProgress(progress) {
  const { seriesId, part, done, videos, branches } = progress;
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({ seriesId, part, done, videos, branches }), "utf8");
}

function findSeries(id) {
  const series = id ? allSeries().find(s => s.id === id) : queueSeries()[0];
  if (!series) throw new Error(`Unknown series "${id}". Available: ${allSeries().map(s => s.id).join(", ")}`);
  return { series };
}

/**
 * "Daily" series (series.daily = true): the creator writes each part on the writer page and pushes it;
 * it uploads as soon as it arrives, outside the queue. Returns the first part with no upload yet.
 */
function nextDailyPart(progress) {
  for (const s of allSeries().filter(x => x.daily)) {
    for (let i = 0; i < s.parts.length; i++) {
      if (!progress.videos[`${s.id}:${i + 1}`]) return { series: s, part: i };
    }
  }
  return null;
}

/** Which series uploads now, and from which part (0-based). null once the whole queue is done. */
function currentPosition(progressJson = null) {
  const progress = loadProgress(progressJson);
  const list = queueSeries();
  const done = new Set(progress.done);
  let cur = list.find(s => s.id === progress.seriesId);
  let part = progress.part;
  if (!cur || part >= cur.parts.length) {
    if (cur) done.add(cur.id);
    cur = list.find(s => !done.has(s.id) && s.id !== progress.seriesId);
    part = 0;
  }
  return { progress, list, done, series: cur || null, part };
}

/**
 * The part to make next. With advance=true, progress moves on (use only for real uploads).
 * Returns null once every part of every queued series is done - never re-uploads old parts.
 */
function getNextPart({ advance = false, dailyOnly = false } = {}) {
  // 1) The creator's own day-by-day series go first: a part they pushed uploads straight away
  const daily = nextDailyPart(loadProgress());
  if (daily) return buildPart(daily.series, daily.part); // recorded by recordUpload once it's up
  if (dailyOnly) return null;
  // 2) Otherwise the queue, top to bottom - skipping parts that are already on the channel
  let pos = currentPosition();
  while (pos.series && pos.progress.videos[`${pos.series.id}:${pos.part + 1}`]) {
    pos = currentPosition(JSON.stringify({ ...pos.progress, seriesId: pos.series.id, part: pos.part + 1, done: [...pos.done] }));
  }
  const { progress, done, series, part } = pos;
  if (!series) return null;
  if (advance) saveProgress({ ...progress, seriesId: series.id, part: part + 1, done: [...done] });
  return buildPart(series, part);
}

/** The queue with each series' status, for the writer page */
function queueStatus(progressJson = null) {
  const { list, done, series: cur, part } = currentPosition(progressJson);
  return list.map(s => ({
    id: s.id, file: s.file, title: s.title, parts: s.parts.length,
    status: done.has(s.id) ? "done" : cur && s.id === cur.id ? "current" : "waiting",
    uploaded: done.has(s.id) ? s.parts.length : cur && s.id === cur.id ? part : 0,
  }));
}

/** @param {string} seriesId @param {number} partNumber - 1-based @param {"a"|"b"|null} branch */
function getPart(seriesId, partNumber, branch = null) {
  const { series } = findSeries(seriesId);
  if (partNumber < 1 || partNumber > series.parts.length) {
    throw new Error(`${series.id} has parts 1-${series.parts.length}`);
  }
  return buildPart(series, partNumber - 1, branch);
}

/**
 * Remembers the YouTube id of an uploaded part (kept in series_progress.json, committed by the workflow),
 * and for branching series which way the story went.
 */
function recordUpload(seriesId, number, videoId, branch = null) {
  const progress = loadProgress();
  progress.videos[`${seriesId}:${number}`] = videoId;
  if (branch) progress.branches[`${seriesId}:${number}`] = branch;
  saveProgress(progress);
}

/** Remembers the Instagram Reel of an uploaded part, so the next part can count its votes too */
function recordInstagram(seriesId, number, mediaId) {
  const progress = loadProgress();
  progress.videos[`ig:${seriesId}:${number}`] = mediaId;
  saveProgress(progress);
}

function instagramMediaId(seriesId, number) {
  return loadProgress().videos[`ig:${seriesId}:${number}`] || null;
}

/** Which option won the vote: the majority with at least MIN_VOTES votes, otherwise the script's default */
function pickBranch(votes, fallback) {
  const total = votes ? votes.a + votes.b : 0;
  if (total >= MIN_VOTES && votes.a !== votes.b) return votes.a > votes.b ? "a" : "b";
  return fallback || "a";
}

/** YouTube id of an uploaded part, or null */
function uploadedVideoId(seriesId, number) {
  const id = loadProgress().videos[`${seriesId}:${number}`] || null;
  // placeholders for parts posted before ids were saved are not real video ids
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Which option a posted part continued with ("a" / "b"), so a re-post tells the same story */
function uploadedBranch(seriesId, number) {
  return loadProgress().branches[`${seriesId}:${number}`] || null;
}

const LETTER_WORD = { a: "A", b: "B" };
const MIN_VOTES = 3;

/**
 * Interactive series: opens the part with what viewers actually voted on the previous part.
 *   votes = { a, b } counted from real comments, or null when they couldn't be read.
 * Never claims a vote result that isn't true - with too few votes it just says which option the hero chose.
 */
function addVoteIntro(part, votes) {
  if (!part.previousChoice || !part.follows) return part;
  const prev = part.previousChoice;
  const hero = part.hero;
  const chosen = part.follows; // "a" | "b" - the option this part's story continues with
  let text;
  const total = votes ? votes.a + votes.b : 0;
  if (total >= MIN_VOTES && votes.a !== votes.b) {
    const top = votes.a > votes.b ? "a" : "b";
    const pct = Math.round((Math.max(votes.a, votes.b) / total) * 100);
    text = `${pct} percent of you said ${LETTER_WORD[top]}: ${prev[top]}.` +
      (top === chosen ? ` And that's exactly what ${hero} did.` : ` But ${hero} chose ${LETTER_WORD[chosen]}.`);
  } else if (total >= MIN_VOTES) {
    text = `You were split right down the middle. ${hero} chose ${LETTER_WORD[chosen]}: ${prev[chosen]}.`;
  } else {
    text = `Last time, we asked: ${prev.question.replace(/^\w/, c => c.toLowerCase())} ${hero} chose ${LETTER_WORD[chosen]}: ${prev[chosen]}.`;
  }
  const first = part.dialogue.lines[0];
  const intro = {
    scene: first.scene, night: first.night, cast: first.cast, seated: first.seated, details: first.details,
    speaker: "N", text, emotion: "neutral", fx: null, voiceOf: null, hooded: false, pose: null, focus: null, sfx: null, voice: null,
  };
  return { ...part, voteIntro: text, dialogue: { ...part.dialogue, lines: [intro, ...part.dialogue.lines] } };
}

// "Previously..." for the part after `prevIndex`: the previous part's recap (or its hook as a fallback),
// shown as a flashback in the place where that part ended
function previouslyOf(series, prevIndex) {
  const prev = series.parts[prevIndex];
  const text = prev.recap || (prev.hook || prev.title || "").replace(/\*/g, "").replace(/^(Day|Part)\s*\d+\s*[:.]\s*/i, "");
  if (!text) return null;
  const segs = prev.segments && prev.segments.length ? prev.segments : prev.ifA || [];
  const last = segs[segs.length - 1] || {};
  return { text, scene: last.scene || null, night: !!last.night, cast: last.cast || null, seated: last.seated || [] };
}

/** Opens a part (Day 2 on) with a short narrated recap of the previous part, played as a flashback */
function addPreviously(part) {
  const p = part.previously;
  if (!p || part.dialogue.lines.some(l => l.recap)) return part;
  const first = part.dialogue.lines[0];
  const hero = HERO_CODES[part.hero] || null;
  const cast = p.cast || first.cast;
  const line = {
    scene: p.scene || first.scene, night: p.night, cast, seated: p.seated,
    speaker: "N", text: `Previously: ${p.text}`, emotion: "worried", fx: null, voiceOf: null, hooded: false,
    pose: null, focus: null, sfx: null, voice: null, recap: true, prop: false,
  };
  return { ...part, dialogue: { ...part.dialogue, lines: [line, ...part.dialogue.lines] } };
}

// Flattens segments into one list of lines, each carrying its own scene/lighting/cast
// Only the narrator speaks: characters act their lines silently and messages are read by the narrator.
// Set NARRATOR_ONLY=0 to bring back character voices.
const NARRATOR_ONLY = process.env.NARRATOR_ONLY !== "0";

// Character codes by name (remotion/Character.jsx LOOKS)
const HERO_CODES = { Max: "A", Leo: "B", Mira: "C", Bruno: "D", Zara: "E", Victor: "F" };

/**
 * Branching series (series.branching): from part 2 on, a part opens with the consequence of the option
 * viewers voted for on the previous part - part.ifA or part.ifB - then continues with part.segments.
 * branch: "a" | "b" (the winning vote); default part.follows.
 */
function buildPart(series, partIndex, branch = null) {
  const part = series.parts[partIndex];
  const total = series.parts.length;
  const number = partIndex + 1;
  const isLast = number === total;
  const pick = series.branching && partIndex > 0 ? (part.decided || branch || part.follows || "a") : null;
  const segments = pick ? [...((pick === "a" ? part.ifA : part.ifB) || []), ...part.segments] : part.segments;
  // Names the story uses for each character code (captions of their lines show it)
  const names = { ...Object.fromEntries((series.characters || []).map(c => [c.code, c.name])), ...(series.names || {}) };

  const lines = [];
  // Each location shows what its narration mentions (storm, footprints, a ship, the black car...)
  const sticky = stickyBefore(series, partIndex);
  for (const seg of segments) {
    const details = segmentDetails(seg, sticky, segments);
    for (const line of seg.lines) {
      const base = { scene: seg.scene, night: !!seg.night, cast: seg.cast, seated: seg.seated || [], details, light: lineLight(line.text), ...lineMove(line.text), stat: line.stat || null };
      if (line.card) {
        lines.push({ ...base, speaker: "CARD", text: line.card, seconds: line.seconds || CARD_SECONDS, fx: line.fx || null, sfx: line.sfx || null });
      } else if (NARRATOR_ONLY && line.speaker !== "N") {
        // Narrator-only: the storyteller reads every line. A character's line is still acted out by that
        // character (camera on them, their face and pose), and its caption carries their name.
        // Phone / radio / app messages are read plainly too (the phone or radio pops up on screen).
        const isVoice = line.speaker === "V";
        lines.push({
          ...base,
          speaker: "N",
          text: line.text,
          emotion: line.emotion || "neutral",
          fx: line.fx === "shake" ? "shake" : null,
          voiceOf: null,
          focus: isVoice ? null : line.speaker,
          saidBy: isVoice ? null : line.speaker, // caption shows this character's name
          saidByName: isVoice ? null : names[line.speaker] || null,
          via: isVoice ? line.voiceOf || null : null, // "robot" (text/app), "radio", or who's on the phone
          viaName: isVoice ? names[line.voiceOf] || null : null,
          voice: null,
          hooded: !!line.hooded,
          pose: line.pose || null,
          prop: line.prop ?? null,
          sfx: line.sfx || null,
        });
      } else {
        lines.push({
          ...base,
          speaker: line.speaker,
          text: line.text,
          emotion: line.emotion || "neutral",
          fx: line.fx || null,
          voiceOf: line.voiceOf || null,
          focus: line.focus || null, // narrator lines: who the camera shows acting it out
          thought: line.thought || null, // a character's thought (caption: "<name> · thinks")
          thoughtName: line.thought ? names[line.thought] || null : null,
          // A series can recast a character's voice (e.g. Max, whose usual voice sounds like the narrator's)
          voice: (series.voices || {})[line.voiceOf || line.speaker] || null,
          hooded: !!line.hooded,
          pose: line.pose || null, // neutral | point | hips | crossed | shrug | shock | worried
          prop: line.prop ?? null, // object shown on screen; null = picked from the words, false = none
          sfx: line.sfx || null,   // knock | thunder | footsteps | boom | whoosh (plays as the line starts)
        });
      }
    }
  }

  // "PART 6 / THE BAG" card on the second spoken line (the first one sits under the hook title), like the
  // "NIGHT 1" card in the hand-made story short
  if (series.kind !== "fact") {
    const spoken = lines.filter(l => l.speaker !== "CARD");
    const second = spoken[1] || spoken[0];
    const title = String(series.title || "").toUpperCase();
    if (second && !second.stat) second.stat = title && title.length <= 18 ? { top: `PART ${number}`, big: title, part: true } : { top: "", big: `PART ${number}`, part: true };
  }

  // Body positions from the narration ("slid under the bed"...): kept on the following lines in the same
  // place until the narration gets them out again. Lines about feet get a feet close-up.
  let positions = {}, place = null, lastFeet = null, door = null, chat = [], lastSender = null, inCar = false;
  for (const l of lines) {
    if (l.scene !== place) { positions = {}; place = l.scene; lastFeet = null; door = null; chat = []; inCar = false; }
    const actor = l.focus || (l.speaker !== "N" && l.speaker !== "V" && l.speaker !== "CARD" ? l.speaker : null);
    // Actions: doors, bending down, jumping, hugging, eating, driving... (services/sceneDetails.js)
    const act = l.speaker === "CARD" ? {} : lineActions(l.text);
    l.act = act;
    // A door, once mentioned, stays in the room - open or shut
    if (act.door) door = { state: act.door === "close" ? "closed" : act.door === "open" ? "open" : (door?.state || "closed"), action: act.door };
    l.door = door ? { ...door, action: act.door || null } : null;
    // Text messages appear on a phone screen; earlier messages in the same place stay in the chat
    const msg = l.speaker === "CARD" ? null : lineMessage(l.text, l.via, l.viaName);
    if (msg) {
      const from = msg.from || lastSender || "Unknown";
      lastSender = from;
      chat = [...chat, { from, text: msg.text }].slice(-4);
      l.chat = chat;
    }
    // In a car until they get out (drives the car shot)
    if (act.drive) inCar = true;
    if (act.leaveCar) inCar = false;
    l.inCar = inCar;
    const pos = act.fall ? { position: "lie" } : linePosition(l.text);
    if (actor && pos.position) positions = { ...positions, [actor]: pos.position };
    if (actor && pos.clear && positions[actor]) { positions = { ...positions }; delete positions[actor]; }
    l.positions = positions;
    const feet = l.speaker === "CARD" ? null : lineFeet(l.text);
    if (feet) {
      lastFeet = { ...(lastFeet || {}), ...Object.fromEntries(Object.entries(feet).filter(([, v]) => v)), backwards: feet.backwards || !!lastFeet?.backwards };
      l.feet = { ...lastFeet, of: actor };
    }
  }

  // Interactive series: the narrator asks viewers to choose, and the A/B card stays up to the end
  const choice = part.choice || null;
  if (choice) {
    const last = lines[lines.length - 1];
    lines.push({
      scene: last.scene, night: last.night, cast: last.cast, seated: last.seated, details: last.details, positions: last.positions,
      speaker: "N", emotion: "neutral", fx: null, voiceOf: null, hooded: false, prop: false,
      // The camera stays on the hero, weighing it up, between the question and the options
      focus: (last.cast || []).includes(series.heroCode || HERO_CODES[series.hero]) ? series.heroCode || HERO_CODES[series.hero] : null,
      pose: "shrug",
      sfx: "stinger",
      // Honest call to action: only a branching series lets the votes decide what happens next
      text: series.choiceStyle === "wwyd"
        ? `A: ${choice.a}. B: ${choice.b}. ${choice.question} Comment A or B.` +
          (isLast ? "" : series.branching ? ` The most votes decide ${series.unit ? `${series.unit} ${number + 1}` : "what happens next"}.` : "")
        : `${choice.question} A: ${choice.a}. Or B: ${choice.b}. Comment A or B. ` +
          (isLast ? "Drop your theory below." : `Part ${number + 1} shows if you think like ${series.hero || "him"}.`),
      choice,
    });
  }

  // The hook headline sits on screen the whole video and leads the YouTube title:
  // curiosity first, series + part number last (people who want Part 1 can still find it)
  const hook = (pick && part[`hook${pick.toUpperCase()}`]) || part.hook || part.title;
  // *stars* only mark the on-screen yellow highlight - never let them reach YouTube
  const seoTitle = series.kind === "fact" ? `${hook.replace(/\*/g, "")} | ${series.title}` : `${hook.replace(/\*/g, "")} | ${series.title} Pt ${number}`;
  return {
    seriesId: series.id,
    seriesTitle: series.title,
    number,
    total,
    partTitle: part.title,
    hero: series.hero || "he",
    // Interactive series: which option of the previous part's choice this part continues with
    follows: series.interactive && partIndex > 0 ? pick || part.follows || null : null,
    // The creator picked which option happened (votes are still counted for the opening line, but do not change it)
    decided: partIndex > 0 && (part.decided === "a" || part.decided === "b") ? part.decided : null,
    branching: !!series.branching,
    choice: part.choice || null,
    hashtags: series.hashtags || [],
    looks: series.looks || null, // per-series look tweaks (e.g. skin and hair colour) by character code
    previousChoice: series.interactive && partIndex > 0 ? series.parts[partIndex - 1].choice || null : null,
    previously: partIndex > 0 ? previouslyOf(series, partIndex - 1) : null,
    music: series.music || null,
    dialogue: { scene: segments[0].scene, lines },
    hook,
    // Mysteries end on a cliffhanger card + stinger; comedy sketches ask viewers to tag a friend (shares)
    endCard: choice
      ? { choice, title: "", sfx: null } // the choice card is already on screen; this just holds it a moment longer
      : series.kind === "comedy"
      ? { title: "TAG SOMEONE WHO DOES THIS", subtitle: "Follow for more", sfx: null }
      : series.kind === "fact"
      ? { title: "FOLLOW FOR MORE TRUE STORIES", subtitle: "Which one should we do next?", sfx: "stinger" }
      : isLast
        ? { title: "SEASON 2?", subtitle: "Comment \"YES\" if you want it", sfx: "stinger" }
        : { title: "WHAT HAPPENS NEXT?", subtitle: `Part ${number + 1} is up next. Follow so you don't miss it`, sfx: "stinger" },
    seo: {
      // YouTube caps titles at 100 chars: drop the #shorts tag (it is in the description too) before cutting words
      title: `${seoTitle} #shorts`.length <= 100 ? `${seoTitle} #shorts` : seoTitle.slice(0, 100),
      description: series.kind === "fact"
        ? `${series.description}\n\nA true story.${series.sources ? ` Source: ${series.sources}` : ""}\nFollow for more true stories.\n\n${series.hashtags.join(" ")}`
        : `${series.description}\n\nPart ${number} of ${total}: ${part.title}` +
          (isLast ? "\n\nThe end... or is it?" : `\nPart ${number + 1} is coming next - follow so you don't miss it.`) +
          `\n\n${series.hashtags.join(" ")}`,
      tags: series.kind === "fact"
        ? [...(series.tags || []), "true story", "history", "animated story", "cartoon", "facts", series.title]
        : [...(series.tags || []), "mystery", "animated story", "cartoon", "short story", "psychology", series.title, `part ${number}`],
    },
  };
}

module.exports = {
  getNextPart, getPart, recordUpload, uploadedVideoId, uploadedBranch, recordInstagram, instagramMediaId, addVoteIntro, addPreviously, pickBranch, SERIES,
  queueSeries, allSeries, readQueue, writeQueue, queueStatus, loadSeriesFile, buildPart, SERIES_DIR,
};
