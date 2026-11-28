// Makes each location match what the narration says happens there.
// A scene (segment) is scanned for words like "storm", "footprints", "a ship", "black car", "safe"...
// and the drawn location adds those things (remotion/Scenes.jsx). Some details stay once they exist
// (a shelter built on Day 2 is still there on Day 5). Single lines can also change the light:
// "the lights went out" -> dark, "the lights turned warm" -> warm glow.

const DETAILS = [
  ["storm", /\b(storms?|thunder|lightning|hurricane)\b/i],
  ["fog", /\b(fog|foggy|mist|misty|haze)\b/i],
  ["bell", /\b(bells?|rang|rings|ringing|chimed?)\b/i],
  ["rain", /\b(rain|raining|rained|downpour)\b/i],
  ["ship", /\b(ships?|coast guard|on the horizon)\b/i],
  ["boat", /\b(a boat|boat, far|far out at sea|a motor)\b/i],
  ["smoke", /\b(smoke|signal fire)\b/i],
  ["fire", /\b(fire|campfire|bonfire)\b/i],
  ["footprints", /\bfootprints?\b/i],
  ["shelter", /\bshelter\b/i],
  ["car", /\b(black car|a car|the car|car outside|car's)\b/i],
  ["safe", /\b(safe code|the safe|a safe)\b/i],
  ["papers", /\b(papers|documents|contract)\b/i],
  ["coins", /\bcoins?\b/i],
  ["dinner", /\b(dinner|breakfast|lunch|ate|eating)\b/i],
  ["flooded", /\bflood(ed|ing)?\b/i],
  ["stolen", /\b(was stolen|been stolen|stole the|empty case|case was empty|the diamond was gone)\b/i],
  ["newspaper", /\bnewspapers?\b/i],
  ["panel", /\b(loose panel|behind a panel|hidden panel)\b/i],
  ["microphone", /\b(microphone|tape player)\b/i],
];
// Once these appear in a place they stay there for the rest of the series
const STICKY = new Set(["shelter"]);

const LIGHT = [
  ["dark", /\b(lights? went out|lights? (?:cut|died|failed)|power (?:went|cut)|pitch dark|in the dark)\b/i],
  ["warm", /\b(lights? turned warm|warm light|lights? glowed)\b/i],
];

const textOf = (seg) => (seg.lines || []).map(l => l.text || l.card || "").join(" ");

// "the fog lifted" / "the storm passed": mentioned, but gone
const GONE = {
  fog: /\b(fog|mist)\s+(lifted|cleared|was gone|had gone|disappeared|faded)\b/i,
  storm: /\bstorm\s+(passed|ended|was over|stopped)\b/i,
};

function detailsFor(text) {
  return DETAILS.filter(([k, re]) => re.test(text) && !(GONE[k] && GONE[k].test(text))).map(([k]) => k);
}

/** Details that earlier parts already established for each place, e.g. { island: ["shelter"] } */
function stickyBefore(series, partIndex) {
  const out = {};
  for (const part of series.parts.slice(0, partIndex)) {
    for (const seg of [...(part.ifA || []), ...(part.ifB || []), ...(part.segments || [])]) {
      for (const k of detailsFor(textOf(seg))) {
        if (STICKY.has(k)) (out[seg.scene] = out[seg.scene] || new Set()).add(k);
      }
    }
  }
  return out;
}

// Mentioned anywhere in a part -> shown in every place of that part where it fits
// ("Outside his window, a black car." then the street scene: the car is parked there)
const PART_WIDE = { car: ["street", "bedroom"] };

/** The details a segment's location shows: its own words + the part's + anything sticky from before */
function segmentDetails(seg, sticky, partSegments = []) {
  const own = detailsFor(textOf(seg));
  const partWords = detailsFor(partSegments.map(textOf).join(" "));
  const wide = partWords.filter(k => (PART_WIDE[k] || []).includes(seg.scene));
  return [...new Set([...own, ...wide, ...((sticky[seg.scene] && [...sticky[seg.scene]]) || [])])];
}

// Movement in a line, acted out by the character the line is about:
//   out  - walks off screen ("walked away", "left", "ran out")
//   in   - walks into the shot ("walked in", "came over", "arrived")
//   pace - walks / runs on (a tracking shot in close-up): "followed", "ran", "climbed", "walked"
const MOVES = [
  ["out", /\b(walked away|walked out|walked off|ran away|ran off|ran out|stormed out|turned and left|left without|he left|she left)\b/i],
  ["in", /\b(walked back into|walked back in|walked in|walked into|walked over|walked up|came in|came over|came back|stepped in|stepped inside|stepped out|ran in|ran over|ran up|ran to|arrived|burst in|walked to|went back to)\b/i],
  ["pace", /\b(walked|walking|ran|running|followed|following|paced|climbed|hurried|rushed|raced|crept|went to|went alone)\b/i],
];
const RUNNING = /\b(ran|running|rushed|raced|sprinted|hurried|ran for)\b/i;

/** How the line's character moves: { move: "in"|"out"|"pace"|null, run: boolean } */
function lineMove(text) {
  const t = text || "";
  for (const [k, re] of MOVES) if (re.test(t)) return { move: k, run: RUNNING.test(t) };
  return { move: null, run: false };
}

// Body positions: "slid under the bed" -> lies under a bed with just the head out; "hid behind the sofa"
// -> crouches behind it; "fainted" -> lies on the floor... A position lasts until the narration gets them
// out of it ("crawled out", "stood up", "ran"...).
const POSITIONS = [
  ["under", /\b(?:under|underneath|beneath)\s+(?:the|a|his|her|their)?\s*(bed|table|desk|car|truck|bench|counter)\b/i],
  ["behind", /\b(?:hid|hides|hiding|ducked|crouched|crept|stayed|waited|pressed himself|pressed herself)\b[^.]*?\bbehind\s+(?:the|a|his|her)?\s*(\w+)/i],
  ["lie", /\b(fainted|collapsed|passed out|lay down|lying on the|lay on the|fell asleep|was asleep|lay still|unconscious)\b/i],
  ["sitfloor", /\b(sat on the floor|sank to the floor|slid down the wall|hugged (?:his|her) knees|curled up)\b/i],
  ["crouch", /\b(crouched|crouching|knelt|kneeling|ducked|squatted|dropped to (?:his|her) knees)\b/i],
];
const GETS_OUT = /\b(crawled out|climbed out|got out|rolled out|came out|stood up|got up|jumped up|jumped out|sprang up|woke up|scrambled|ran|walked|stepped out)\b/i;
const COVERS = { sofa: "sofa", couch: "sofa", car: "car", truck: "car", bush: "bush", bushes: "bush", tree: "bush", hedge: "bush",
  desk: "desk", table: "desk", counter: "desk", door: "door", wall: "door", corner: "door", curtain: "door", curtains: "door" };

/** Position a line puts its character in: { position: "under:bed" | "behind:sofa" | "lie" | ... } or { clear: true } */
function linePosition(text) {
  const t = text || "";
  for (const [k, re] of POSITIONS) {
    const m = t.match(re);
    if (!m) continue;
    if (k === "under") return { position: `under:${m[1].toLowerCase()}` };
    if (k === "behind") return { position: `behind:${COVERS[(m[1] || "").toLowerCase()] || "box"}` };
    return { position: k };
  }
  return GETS_OUT.test(t) ? { clear: true } : {};
}

// A close-up of someone's feet ("Two feet stopped beside the bed", "the toes pointed backward")
const FEET = /\b(feet|foot|slippers?|toes|heels|shoes|boots)\b/i;
const BACKWARDS = /\b(backwards?|the wrong way|reversed|twisted round)\b/i;
function lineFeet(text) {
  const t = text || "";
  if (!FEET.test(t)) return null;
  const color = (t.match(/\b(blue|red|pink|white|black|brown|green|yellow|grey|gray)\s+(?:slippers?|shoes|boots)\b/i) || [])[1] || null;
  return { backwards: BACKWARDS.test(t), color: color && color.toLowerCase(), slippers: /slipper/i.test(t) };
}

// ---------- Actions in a line, acted out on screen ----------
const ACT = {
  knock: /\b(knock|knocks|knocked|knocking|banged on the door|pounded on the door)\b/i,
  doorClose: /\b(slammed|shut|closed|locked)\b[^.]*\bdoor\b|\bdoor\b[^.]*\b(slammed|shut|closed|clicked shut)\b/i,
  doorOpen: /\b(opened|unlocked|kicked open|pushed open|burst through|threw open)\b[^.]*\bdoor\b|\bdoor\b[^.]*\b(creaked|swung|opened|burst|flew) open\b|\bdoor\b[^.]*\b(creaked|opened)\b/i,
  message: /\b(text|texts|texted|message|messages|messaged|notification|dm|email|whatsapp)\b/i,
  bend: /\b(bent down|bending down|bends down|leaned down|stooped|crouched down to look|looked under|peered under|peeked under|bending low|bent over|bending to look|started bending)\b/i,
  jump: /\b(jumped|jumps|leapt|leaped|dove|dived)\b[^.]*\b(out|through|off|over|from|into)\b/i,
  climb: /\b(climbed|climbing|climbs|scaled|clambered)\b/i,
  fall: /\b(fell|falls|tripped|slipped|stumbled)\b(?! asleep)/i,
  hug: /\b(hugged|hugs|hugging|embraced|held (?:him|her|them) tight|wrapped (?:his|her) arms)\b/i,
  grab: /\b(grabbed|grabs|seized|yanked|pulled|caught) (?:his|her|their|him|them|\w+'s)\b/i,
  push: /\b(pushed|shoved|shoves|pushes)\b/i,
  fight: /\b(punched|slapped|fought|fighting|wrestled|tackled|attacked|struggled with|hit (?:him|her))\b/i,
  eat: /\b(ate|eats|eating|bit into|took a bite|chewed|munched)\b/i,
  drink: /\b(drank|drinks|drinking|sipped|sips|gulped|took a sip)\b/i,
  type: /\b(typed|typing|types|texted back|replied|scrolled|scrolling)\b/i,
  write: /\b(wrote|writes|writing|scribbled|signed|jotted)\b/i,
  drive: /\b(drove|drives|driving|behind the wheel|sped (?:off|away|down)|got in the car|got into the car|in the car|in (?:his|her|their|mom's|dad's) car|pulled up)\b/i,
  leaveCar: /\b(got out of the car|stepped out of the car|parked|stopped the car)\b/i,
};

/** Everything a line acts out, e.g. { door: "open", bend: true, interact: "hug", use: "drink", drive: true } */
function lineActions(text) {
  const t = text || "";
  const a = {};
  if (ACT.knock.test(t)) a.door = "knock";
  else if (ACT.doorClose.test(t)) a.door = "close";
  else if (ACT.doorOpen.test(t)) a.door = "open";
  if (ACT.bend.test(t)) a.bend = true;
  if (ACT.jump.test(t)) a.jump = true;
  else if (ACT.climb.test(t)) a.climb = true;
  if (ACT.fall.test(t)) a.fall = true;
  for (const k of ["hug", "fight", "push", "grab"]) if (ACT[k].test(t)) { a.interact = k; break; }
  for (const k of ["eat", "drink", "type", "write"]) if (ACT[k].test(t)) { a.use = k; break; }
  if (ACT.drive.test(t)) a.drive = true;
  if (ACT.leaveCar.test(t)) a.leaveCar = true;
  return a;
}

/**
 * A text message read out in a line -> shown on a phone screen. Returns { from, text } or null.
 *   "A text from Mom." -> { from: "Mom", text: null }   (new message notification)
 *   "The text said: Run to the window." -> { from: <last sender>, text: "Run to the window." }
 */
function lineMessage(text, via = null, viaName = null) {
  const t = text || "";
  if (!via && !ACT.message.test(t)) return null;
  let from = null;
  if (/\b(unknown|hidden|private|blocked|strange) number\b/i.test(t)) from = "Unknown number";
  else { const m = t.match(/\bfrom (?:his |her |their )?([A-Z][\w.]*(?: [A-Z][\w.]*)?)/); if (m) from = m[1].replace(/[.,!?;:]+$/, ""); }
  if (via && viaName) from = viaName;
  const colon = t.indexOf(":");
  const said = t.match(/\b(?:said|read|says|reads)[:,]?\s+(.+)$/i);
  let body = said ? said[1] : colon >= 0 ? t.slice(colon + 1) : via ? t : null;
  body = body ? body.trim().replace(/^["']|["']$/g, "") : null;
  return { from, text: body || null };
}

/** Lighting change for one line: "dark" | "warm" | null */
function lineLight(text) {
  for (const [k, re] of LIGHT) if (re.test(text || "")) return k;
  return null;
}

module.exports = { segmentDetails, stickyBefore, lineLight, lineMove, linePosition, lineFeet, lineActions, lineMessage, detailsFor };
