// Showcase-style info cards for the automatic videos, read straight from the narration:
//   "From 1964 to 1968..."              -> a YEAR card on "1964"
//   "more than one thousand huge blocks" -> "MORE THAN / 1,000 HUGE BLOCKS" on "one"
//   "New York's 59-storey Citicorp"      -> "59 STOREY"
// Shared by the video (remotion/Skit.jsx draws the cards and the captions) and the sound mix
// (services/remotionRenderService.js puts a pop on every card), so both use the same times.
// Plain CommonJS so both Node and the Remotion bundle can load it.

const UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE = { hundred: 100, thousand: 1000, million: 1e6, billion: 1e9 };
const SMALL = new Set(["the", "a", "an", "to", "of", "in", "on", "at", "and", "or", "but", "for", "with", "from", "is", "was",
  "were", "it", "that", "this", "by", "as", "than", "into", "his", "her", "their", "its", "times", "more", "later", "after", "before",
  "point", "had", "has", "have", "high", "wide", "tall", "long", "deep", "old", "away", "apart", "he", "she", "they", "we", "you", "i", "him", "them", "over", "per", "each", "ago", "exactly", "making", "until", "january", "february", "march", "april", "may", "june", "july", "august",
  "september", "october", "november", "december"]);
const NOUNS = new Set(["feet", "foot", "people", "men", "women", "children", "bc", "ad", "percent", "storey", "story", "tonne", "ton",
  "metre", "meter", "mile", "kilometre", "kilometer", "pound", "dollar", "bitcoin", "times", "oxygen"]);
const LEADS = ["more than", "less than", "about", "nearly", "almost", "over", "around", "only", "just", "under", "roughly"];

const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
const isNumWord = (w) => {
  const b = bare(w);
  return b in UNITS || b in TENS || b in SCALE || b.split("-").every((p) => p in UNITS || p in TENS) && b.includes("-");
};

function numValue(ws) {
  let total = 0, cur = 0;
  for (const raw of ws) {
    for (const p of bare(raw).split("-")) {
      if (p in UNITS) cur += UNITS[p];
      else if (p in TENS) cur += TENS[p];
      else if (p === "hundred") cur = (cur || 1) * 100;
      else if (p in SCALE) { total += (cur || 1) * SCALE[p]; cur = 0; }
    }
  }
  return total + cur;
}

/**
 * The words of one line with the time each is spoken (in proportion to word length, the same way the
 * captions always have), with spelled-out numbers turned into digits: "three thousand" -> "3,000".
 * @returns {{text: string, start: number, num: boolean}[]}
 */
function lineWords(line) {
  const raw = String(line.text || "").replace(/\*/g, "").split(/\s+/).filter(Boolean);
  const weight = raw.map((w) => w.length + 2);
  const total = weight.reduce((a, b) => a + b, 0) || 1;
  const startOf = [];
  let acc = 0;
  for (const w of weight) { startOf.push(line.start + (line.end - line.start) * (acc / total)); acc += w; }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i];
    const aScale = bare(w) === "a" && raw[i + 1] && bare(raw[i + 1]) in SCALE;
    if (/^[\d.,]+$/.test(w) && raw[i + 1] && ["million", "billion"].includes(bare(raw[i + 1]))) {
      const nx = raw[i + 1];
      out.push({ text: `${w} ${bare(nx)}` + (/[.,!?;:]$/.test(nx) ? nx.slice(-1) : ""), start: startOf[i], num: true });
      i += 1;
      continue;
    }
    if (!isNumWord(w) && !aScale) {
      out.push({ text: w, start: startOf[i], num: /\d/.test(w) });
      continue;
    }
    let j = i;
    const group = [];
    while (j < raw.length) {
      const b = bare(raw[j]);
      if (isNumWord(raw[j]) || (j === i && b === "a")) group.push(raw[j++]);
      else if (b === "and" && group.length && raw[j + 1] && isNumWord(raw[j + 1])) group.push(raw[j++]);
      else break;
      if (/[.,!?;:]$/.test(raw[j - 1])) break;
    }
    // spoken years: "eighteen eighty-nine" -> 1889, "twenty thirteen" -> 2013
    const parts = group.map((g) => numValue([g]));
    const spokenYear = group.length === 2 && parts[0] >= 10 && parts[0] <= 20 && parts[1] >= 10 && parts[1] < 100
      && !group.some((g) => bare(g) in SCALE);
    if (spokenYear) {
      const last = group[group.length - 1];
      out.push({ text: String(parts[0] * 100 + parts[1]) + (/[.,!?;:]$/.test(last) ? last.slice(-1) : ""), start: startOf[i], num: true });
      i = j - 1;
      continue;
    }
    // "the nineteen eighties" -> "1980s"
    const decade = raw[j] && /^(twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)[.,!?;:]?$/i.test(raw[j]);
    if (decade && group.length === 1 && parts[0] >= 10 && parts[0] <= 20) {
      const d = TENS[bare(raw[j]).replace(/ies$/, "y")];
      out.push({ text: `${parts[0] * 100 + d}s` + (/[.,!?;:]$/.test(raw[j]) ? raw[j].slice(-1) : ""), start: startOf[i], num: true });
      i = j;
      continue;
    }
    const value = numValue(group.map((g) => (bare(g) === "a" ? "one" : g)));
    // "one man", "two of them": small numbers read better as words
    if (group.length === 1 && value < 10) { out.push({ text: w, start: startOf[i], num: false }); continue; }
    const last = group[group.length - 1];
    const tail = /[.,!?;:]$/.test(last) ? last.slice(-1) : "";
    out.push({ text: fmt(value) + tail, start: startOf[i], num: true });
    i = j - 1;
  }
  return out;
}

// 10000000 -> "10 million" (fits on a card and reads the way it was said)
const fmt = (v) => (v >= 1e9 ? `${+(v / 1e9).toFixed(2)} billion` : v >= 1e6 ? `${+(v / 1e6).toFixed(2)} million` : v.toLocaleString("en-US"));

const plain = (w) => w.replace(/[.,!?;:"“”()]+$/g, "").replace(/^["“(]+/, "");

/**
 * Up to two cards for one narrator line: a number with what it counts ("1,000 HUGE BLOCKS") and/or a year.
 * @returns {{kind: "year"|"stat", at: number, top: string, big: string}[]}
 */
function cardsForLine(line) {
  if (!line || line.speaker === "CARD" || line.choice || line.recap) return [];
  const ws = lineWords(line);
  const cards = [];
  let year = null, stat = null;
  for (let i = 0; i < ws.length; i++) {
    const w = plain(ws[i].text);
    // years: 1964, 1960s (but not "1,000")
    if (!year && /^(1[5-9][0-9]{2}|20[0-9]{2})s?$/.test(w) && !/^\d+-/.test(w)) {
      const prev = bare(ws[i - 1]?.text || "");
      if (["in", "by", "from", "until", "since", "during", "of", "to", "the", "and", "around"].includes(prev) || /s$/.test(w) || i === 0 || /,$/.test(ws[i].text)) {
        year = { kind: "year", at: ws[i].start, top: "YEAR", big: w };
        // "from 1964 to 1968" -> one card "1964–1968"
        const to = bare(ws[i + 1]?.text || ""), y2 = plain(ws[i + 2]?.text || "");
        if (["to", "until", "and"].includes(to) && /^(1[0-9]{3}|20[0-9]{2})$/.test(y2)) { year.big = `${w}–${y2}`; i += 2; }
        continue;
      }
    }
    if (stat) continue;
    // "59-storey" / "65-metre"
    const hy = w.match(/^([\d,.]+)-([a-z]+)$/i);
    if (hy) { stat = { kind: "stat", at: ws[i].start, top: "", big: `${hy[1]} ${hy[2]}`.toUpperCase() }; continue; }
    if (!/^[\d,.]+( million| billion)?%?$/.test(w) || !ws[i].num && !/\d/.test(w)) continue;
    if (/[.,!?;:]$/.test(ws[i].text)) continue; // "won 3.5 to 2.5, making history": nothing counted
    const value = parseFloat(w.replace(/,/g, ""));
    if (!(value >= 2) || /^(1[0-9]{3}|20[0-9]{2})s?$/.test(w)) continue;
    // "two hours and forty minutes": only part of the number, skip it; "Taipei 101": a name, not an amount
    if (bare(ws[i - 1]?.text || "") === "and" || /^[A-Z]/.test(ws[i - 1]?.text || "") && i > 0 && !/[.!?]$/.test(ws[i - 2]?.text || "x")) continue;
    // what the number counts: the next 1-2 words ("huge blocks", "metres higher" -> "METRES")
    const unit = [];
    for (let k = i + 1; k < ws.length && unit.length < 3; k++) {
      const u = plain(ws[k].text);
      if (/^[A-Z][a-z]/.test(u) && !NOUNS.has(u.toLowerCase())) break; // a name: "20 Fenchurch Street"
      if (!u || SMALL.has(u.toLowerCase()) || /\d/.test(u) || (!unit.length && /ed$/i.test(u))) break;
      unit.push(u);
      if (/[.,!?;:]$/.test(ws[k].text)) break;
      // a noun ends the unit; stop after an adjective + noun or a single plural
      if (/s$/i.test(u) && !/ss$/i.test(u) || unit.length === 3) break;
    }
    // end the label on the thing being counted: "25 feet high rushed" -> "25 FEET"
    const ends = unit.map((u, k) => (/[^s]s$/i.test(u) || NOUNS.has(u.toLowerCase()) ? k : -1)).filter((k) => k >= 0);
    unit.splice(ends.length ? ends[0] + 1 : 1);
    if (!unit.length && !/%$/.test(w)) continue;
    // keep the label short enough to fit: "16 WATERTIGHT COMPARTMENTS" -> "16 COMPARTMENTS"
    while (unit.length > 1 && `${w} ${unit.join(" ")}`.length > 18) unit.shift();
    const before = ws.slice(Math.max(0, i - 2), i).map((x) => bare(x.text)).join(" ");
    const lead = LEADS.find((l) => before.endsWith(l)) || "";
    stat = { kind: "stat", at: ws[i].start, top: lead.toUpperCase(), big: `${w} ${unit.join(" ")}`.trim().toUpperCase() };
  }
  if (stat) cards.push(stat);
  if (year) cards.push(year);
  return cards.sort((a, b) => a.at - b.at);
}

/** Every card in the video, with when it leaves (end of its line) and which row it sits in */
function factCards(lines) {
  const out = [];
  lines.forEach((l, i) => {
    const until = lines[i + 1] ? lines[i + 1].start - 0.05 : l.end + 0.4;
    cardsForLine(l).forEach((c, k) => out.push({ ...c, at: Math.max(l.start, c.at - 0.08), until, row: k }));
  });
  return out;
}

const DANGER = /\b(DEAD|DOWN|GONE|LOCKED|NO |NONE|ZERO|LOST|DYING|DANGER|BROKEN|TRAPPED|MISSING|STOLEN|LATE|EMPTY|DARK|OUT)\b/;

/**
 * Everything that pops up in an automatic video: the script's own story cards ("stat": {top, big}) on row 0,
 * then the number / year cards read from the narration (pushed to row 1 on a line that has a story card).
 */
function allCards(lines) {
  const story = [];
  lines.forEach((l, i) => {
    if (!l.stat || !l.stat.big || l.speaker === "CARD" || l.choice) return;
    const until = lines[i + 1] ? lines[i + 1].start - 0.05 : l.end + 0.4;
    const big = String(l.stat.big).toUpperCase(), top = String(l.stat.top || "").toUpperCase();
    story.push({ kind: l.stat.part ? "part" : "story", at: l.start + 0.15, until, row: 0, top, big, danger: DANGER.test(`${top} ${big} `), line: i });
  });
  const withStory = new Set(story.map((c) => c.line));
  const facts = [];
  lines.forEach((l, i) => {
    const until = lines[i + 1] ? lines[i + 1].start - 0.05 : l.end + 0.4;
    const cs = cardsForLine(l);
    if (withStory.has(i)) cs.splice(0); // the story card already says it
    cs.forEach((c, k) => facts.push({ ...c, at: Math.max(l.start, c.at - 0.08), until, row: withStory.has(i) ? 1 : k }));
  });
  return [...story, ...facts];
}

module.exports = { lineWords, cardsForLine, factCards, allCards };
