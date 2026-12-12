// The AI director for the automatic showcase videos (remotion/auto/AutoShort.jsx). It reads the narration of a
// fact or series part and plans a small 3D world for it from the object library (remotion/auto/plan.js):
// which objects stand where, what each line shows, what happens (rise, sink, fall, flood...), labelled callouts
// and the people on screen. Everything is validated; if the AI fails, a plan is built from keywords instead,
// so a video is never left without its subject on screen.
const { SIZE, KINDS, GROUNDS, SKIES, SHOT_TYPES, EVENTS, PLACES, LOOKS } = require("../remotion/auto/plan");

const KIND_HELP = `house building skyscraper tower lighthouse temple pyramid statue dam wall bridge castle dome factory tank
ship boat car truck train plane rocket crane block crate money gold bag tree forest rock mountain volcano iceberg island
sign(text) screen(text) phone(text) flag clock barrel table bed sofa door fire planet moon animal`;

const SYSTEM = `You are the art director of a top YouTube Shorts channel. Every video is a bright 3D cartoon world (like a
hand-made explainer) that SHOWS what the narration is about - the actual subject, never generic people in a room.
You plan that world from a fixed library of objects, then say what each narration line shows.

OBJECT KINDS (only these): ${KIND_HELP}
Sizes are real-world-ish (a house is 7 m, a skyscraper 74 m, a person 2 m); "size" scales it (0.3-2, usually 1).
GROUND: ${GROUNDS.join(" | ")}   (room = indoors: furniture, people, a window)
SKY: ${SKIES.join(" | ")}
PLACE of an object: ${PLACES.join(" | ")} | "near:<id>" (next to another object) | "on:<id>" (on top of it)
SHOT per line: ${SHOT_TYPES.join(" | ")}
EVENT per line (optional, something HAPPENS to one object): ${EVENTS.join(" | ")}
  rise = gets built from the ground, sink = goes down (into water/ground), lift = raised into the air, move = slides to "to"
  (a place or "near:<id>"), fall = topples over, explode, burn, flood = water rises around target for a moment (it drains after the next line), multiply = becomes many
  copies ("count"), grow/shrink, spin, shake, glow (highlight), vanish.
PEOPLE (optional, max 2 per line): look ${LOOKS.join(" | ")}, "near": <object id>, emotion neutral|happy|shocked|worried|angry, wave true/false.

Rules:
- 3-9 objects. The MAIN subject gets place "center" and is the biggest. Use the narration's real things: a temple story has a
  temple, statues, a dam, water, cranes, numbered blocks; a heist has a vault (building), money, a car, a bag...
- Give objects short ids (e.g. "temple", "dam") and a "label" only if a callout name helps ("ABU SIMBEL").
- block/crate/sign/screen/phone may carry short "text" (a number, a word, a message). Colours are optional hex.
- Exactly one beat per narration line, in order. Every beat: "focus" = 1-2 object ids the camera frames.
  "show" = objects that appear on this line (an object first appears when a beat shows, focuses, labels or targets it).
  Use "hide" when something is gone. Add an "event" whenever the line describes an action or change - most lines should.
  "label" = { "on": id, "text": 1-3 word callout } on lines that name or measure something (e.g. "20 TONNES", "1964").
- Vary the shot from line to line. The first line is the hook: make it the most dramatic picture of the story.
Return ONLY JSON:
{"ground": "...", "sky": "...", "objects": [{"id","kind","place","size","color","text","label"}],
 "beats": [{"focus": [...], "show": [...], "hide": [...], "shot": "...", "event": {"kind","target","to","count"}, "label": {"on","text"}, "cast": [{"look","near","emotion","wave"}]}]}`;

const id = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
// near-black colours become silhouettes under the ink outlines (worst at night), so lift them to a dark slate
function hex(c) {
  if (!/^#[0-9a-f]{6}$/i.test(String(c || ""))) return null;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (lum >= 100) return c;
  const k = 100 / Math.max(lum, 1);
  const lift = (v) => Math.min(255, Math.round(Math.max(v * k, v + 38))).toString(16).padStart(2, "0");
  return `#${lift(r)}${lift(g)}${lift(b)}`;
}

/** Keeps only what the renderer understands, so a creative answer can never crash a render */
function validatePlan(raw, lineCount) {
  const objects = [];
  const seen = new Set();
  for (const o of Array.isArray(raw?.objects) ? raw.objects.slice(0, 12) : []) {
    const kind = String(o.kind || "").toLowerCase();
    let oid = id(o.id) || kind;
    if (!SIZE[kind]) continue;
    while (seen.has(oid)) oid += "2";
    seen.add(oid);
    const place = String(o.place || "").toLowerCase();
    objects.push({
      id: oid, kind,
      place: PLACES.includes(place) || /^(near|on):[a-z0-9_-]+$/.test(place) ? place : objects.length ? PLACES[1 + (objects.length % 6)] : "center",
      size: Math.max(0.3, Math.min(2, Number(o.size) || 1)),
      color: hex(o.color),
      text: o.text ? String(o.text).slice(0, 16) : null,
      label: o.label ? String(o.label).slice(0, 26) : null,
    });
  }
  if (!objects.length) return null;
  if (!objects.some((o) => o.place === "center")) objects[0].place = "center";
  const ids = new Set(objects.map((o) => o.id));
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(id).filter((x) => ids.has(x));
  const beats = [];
  for (let i = 0; i < lineCount; i++) {
    const b = (Array.isArray(raw.beats) ? raw.beats[i] : null) || {};
    const ev = b.event && EVENTS.includes(String(b.event.kind || "").toLowerCase()) && (ids.has(id(b.event.target)) || b.event.kind === "flood")
      ? { kind: String(b.event.kind).toLowerCase(), target: id(b.event.target), to: b.event.to ? String(b.event.to).toLowerCase() : null, count: Number(b.event.count) || null } : null;
    const label = b.label && ids.has(id(b.label.on)) && b.label.text ? { on: id(b.label.on), text: String(b.label.text).slice(0, 26) } : null;
    beats.push({
      focus: list(b.focus).slice(0, 2),
      show: list(b.show),
      hide: list(b.hide),
      shot: SHOT_TYPES.includes(b.shot) ? b.shot : null,
      event: ev,
      label,
      cast: (Array.isArray(b.cast) ? b.cast : []).slice(0, 2).map((c) => ({
        look: LOOKS.includes(c.look) ? c.look : null, near: ids.has(id(c.near)) ? id(c.near) : objects[0].id,
        emotion: ["neutral", "happy", "shocked", "worried", "angry"].includes(c.emotion) ? c.emotion : "neutral", wave: !!c.wave,
      })),
    });
  }
  return {
    ground: GROUNDS.includes(raw.ground) ? raw.ground : "grass",
    sky: SKIES.includes(raw.sky) ? raw.sky : "day",
    objects,
    beats,
  };
}

// Keyword fallback: the things the narration names, laid out around the first one
const WORDS = {
  temple: "temple", temples: "temple", statue: "statue", statues: "statue", pyramid: "pyramid", dam: "dam", lake: null, tower: "tower",
  lighthouse: "lighthouse", bridge: "bridge", castle: "castle", church: "dome", cathedral: "dome", factory: "factory", tank: "tank", ship: "ship",
  boat: "boat", car: "car", cars: "car", truck: "truck", train: "train", plane: "plane", aircraft: "plane", jet: "plane", rocket: "rocket",
  crane: "crane", cranes: "crane", block: "block", blocks: "block", box: "crate", crate: "crate", money: "money", cash: "money", dollars: "money",
  gold: "gold", bag: "bag", tree: "tree", forest: "forest", rock: "rock", mountain: "mountain", volcano: "volcano", iceberg: "iceberg",
  island: "island", sign: "sign", computer: "screen", screen: "screen", phone: "phone", flag: "flag", clock: "clock", barrel: "barrel",
  table: "table", bed: "bed", sofa: "sofa", couch: "sofa", door: "door", fire: "fire", earth: "planet", planet: "planet", moon: "moon",
  dog: "animal", cat: "animal", horse: "animal", pig: "animal", cow: "animal", house: "house", home: "house", building: "building",
  buildings: "building", skyscraper: "skyscraper", hotel: "building", bank: "building", wall: "wall",
};

function fallbackPlan(lines) {
  const objects = [];
  const firstLine = {};
  lines.forEach((l, i) => {
    for (const w of String(l.text || "").toLowerCase().match(/[a-z]+/g) || []) {
      const kind = WORDS[w];
      if (kind && !objects.find((o) => o.kind === kind) && objects.length < 7) {
        objects.push({ id: kind, kind, place: objects.length ? PLACES[1 + (objects.length % 6)] : "center", size: 1, color: null, text: null, label: null });
        firstLine[kind] = i;
      }
    }
  });
  if (!objects.length) objects.push({ id: "house", kind: "house", place: "center", size: 1, color: null, text: null, label: null }, { id: "tree", kind: "tree", place: "left", size: 1, color: null, text: null, label: null });
  const beats = lines.map((l, i) => {
    const here = objects.filter((o) => firstLine[o.id] === i).map((o) => o.id);
    const focus = here.length ? here.slice(0, 2) : [objects[i % objects.length].id];
    return { focus, show: here, hide: [], shot: SHOT_TYPES[i % SHOT_TYPES.length], event: null, label: null, cast: i % 3 === 1 ? [{ look: LOOKS[i % LOOKS.length], near: focus[0], emotion: "neutral", wave: false }] : [] };
  });
  return { ground: "grass", sky: "day", objects, beats };
}

/**
 * Plans the 3D world for one video.
 * @param {{text: string, speaker?: string}[]} lines - the narration lines in order (CARD lines included, they get a beat too)
 * @param {{title?: string, kind?: string}} [context]
 */
async function directWorld(lines, { title = "", kind = "fact" } = {}) {
  const numbered = lines.map((l, i) => `${i + 1}. ${l.speaker === "CARD" ? "[on-screen card] " : ""}${l.text}`).join("\n");
  try {
    const { ask } = require("./seriesWriterService");
    const raw = await ask(SYSTEM, `${kind === "fact" ? "True story" : "Story series part"}: ${title}\n\nNarration (${lines.length} lines):\n${numbered}`, 2600 + lines.length * 180);
    const plan = validatePlan(raw, lines.length);
    if (!plan) throw new Error("no usable objects in the plan");
    console.log(`🎬 World: ${plan.ground}/${plan.sky}, ${plan.objects.map((o) => `${o.id}(${o.kind})`).join(", ")}`);
    plan.beats.forEach((b, i) => console.log(`   ${i + 1}. ${b.shot || "auto"} on ${b.focus.join("+") || "-"}${b.event ? ` · ${b.event.kind} ${b.event.target}` : ""}${b.label ? ` · "${b.label.text}"` : ""}`));
    return plan;
  } catch (err) {
    console.warn("⚠️ World director failed, building the world from keywords:", err.message);
    return fallbackPlan(lines);
  }
}

module.exports = { directWorld, validatePlan, fallbackPlan, SYSTEM };
