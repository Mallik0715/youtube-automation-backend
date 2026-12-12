// Staging for story parts (remotion/story/StoryShort.jsx), shared with Node (services/autoRenderService.js
// uses sfxPlan for the sound mix). Everything comes from what the story script already says on each line:
// the place (scene), who is on screen (cast), who speaks (speaker / saidBy), who the camera shows (focus),
// emotion, pose, run, fx, sfx. Characters talk with moving mouths, turn to whoever is speaking, react
// (hop on a shock, tremble when scared), walk in when they run, hold a phone or a paper when the line is about
// one; the camera cuts like a cartoon: establishing wide shot per place, close-ups on the speaker, reaction
// shots on long lines, group shots for narration.
const CHAR = (c) => typeof c === "string" && /^[A-Z]$/.test(c) && c !== "N" && c !== "V";
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise1 = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 101) * 2 - 1, hash(i + 1 + seed * 101) * 2 - 1, u); };
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOut = (x) => { const k = clamp01(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const code = (s) => s.charCodeAt(0);

const HEAD = 1.41; // head centre of a standing character (toon drawing, size 1)
const SHOCK = new Set(["surprised", "scared", "shock"]);

// props a line can bring on: what the words mention -> what appears / is held
const PROP_WORDS = [
  { re: /\b(phone|text(ed|s)?|call(ed|ing|s)?|ring(ing|s)?|message|app|screen|missed calls?)\b/i, hold: "phone" },
  { re: /\b(letter|note|ticket|paper|newspaper|photo|map|envelope|list|report|file|card)\b/i, hold: "paper" },
  { re: /\b(bag|backpack|suitcase|briefcase|duffel)\b/i, prop: "bag" },
  { re: /\b(money|cash|dollars?|bills|\$\d|reward|million)\b/i, prop: "money" },
  { re: /\b(box|package|parcel|crate)\b/i, prop: "crate" },
  { re: /\b(gold|treasure|coins?)\b/i, prop: "gold" },
];
const PROP_SCALE = { bag: 0.26, money: 0.16, crate: 0.3, gold: 0.14 };

function segmentsOf(lines, duration) {
  const segs = [];
  lines.forEach((l, i) => {
    const cast = (Array.isArray(l.cast) ? l.cast : []).filter(CHAR);
    const key = `${l.scene || "home"}|${l.night ? 1 : 0}|${cast.join("")}`;
    const last = segs[segs.length - 1];
    if (l.speaker === "CARD" && last) { last.lines.push(i); return; }
    if (last && last.key === key) { last.lines.push(i); return; }
    segs.push({ key, scene: l.scene || "home", night: !!l.night, castCodes: cast, seated: (l.seated || []).filter(CHAR), lines: [i] });
  });
  segs.forEach((s, k) => {
    s.from = k === 0 ? 0 : lines[s.lines[0]].start - 0.05;
    s.to = k + 1 < segs.length ? lines[segs[k + 1].lines[0]].start - 0.05 : duration;
    const n = s.castCodes.length;
    const gap = n <= 2 ? 1.7 : n === 3 ? 1.5 : 1.3;
    s.cast = s.castCodes.map((who, i) => {
      const off = i - (n - 1) / 2;
      return { who, x: off * gap, z: -0.25 * off * off, seated: s.seated.includes(who) };
    });
  });
  return segs;
}

/** who talks on a line: a character's own line, or a narrated quote (saidBy) */
const talkerOf = (l, cast) => {
  const w = CHAR(l.speaker) ? l.speaker : CHAR(l.saidBy) ? l.saidBy : null;
  return w && cast.some((c) => c.who === w) ? w : null;
};
const focusOf = (l, cast) => {
  const t = talkerOf(l, cast);
  if (t) return t;
  if (CHAR(l.focus) && cast.some((c) => c.who === l.focus)) return l.focus;
  if (CHAR(l.thought) && cast.some((c) => c.who === l.thought)) return l.thought;
  return null;
};

function buildStage({ lines, duration }) {
  const segs = segmentsOf(lines, duration);
  const shots = [];
  const beats = []; // per line: talker, focus, emotions, holds, enters, props
  const props = [];
  segs.forEach((s, si) => {
    const emo = Object.fromEntries(s.cast.map((c) => [c.who, "neutral"]));
    const seen = new Set();
    let prevSubject = null, prevType = null, side = si % 2 ? -1 : 1;
    s.lines.forEach((li, k) => {
      const l = lines[li];
      const next = lines[li + 1];
      const from = k === 0 ? s.from : l.start - 0.05;
      const to = next ? Math.min(s.to, next.start - 0.05) : s.to;
      const talker = talkerOf(l, s.cast);
      const focus = focusOf(l, s.cast);
      const emotion = l.emotion || "neutral";
      const before = { ...emo };
      if (focus) emo[focus] = emotion;
      else if (emotion !== "neutral" && l.speaker === "N") for (const c of s.cast) emo[c.who] = emotion;
      const shock = focus && SHOCK.has(emotion) && !SHOCK.has(before[focus]) ? focus : null;
      // props named on this line
      const text = String(l.text || "");
      let hold = null;
      for (const p of PROP_WORDS) {
        if (!p.re.test(text)) continue;
        if (p.hold && !hold && (focus || talker)) hold = p.hold;
        if (p.prop && !seen.has(p.prop) && l.speaker !== "CARD") {
          seen.add(p.prop);
          const near = s.cast.find((c) => c.who === (focus || talker)) || s.cast[0] || { x: 0, z: 0 };
          const right = near.x <= 0 ? 1 : -1;
          const nth = props.filter((q) => q.seg === si).length;
          props.push({ kind: p.prop, from: l.start + 0.2, to: s.to, pos: [near.x + right * (0.75 + nth * 0.55), 0, near.z + 0.55 - nth * 0.15], scale: PROP_SCALE[p.prop] || 0.25, seg: si });
        }
      }
      const mover = focus || talker;
      const sideOf = (w) => ((s.cast.find((c) => c.who === w)?.x || 0) >= 0 ? 1 : -1);
      const walks = /\b(walk(ed|s)?|went|came|come|stepp?ed|moved|approach(ed)?|left|arrived?|back away|backed)\b/i.test(text);
      const runs = l.run || l.move || /\b(ran|run(ning)?|rushed|raced|sprint(ed)?|chased|fled)\b/i.test(text);
      const enter = mover && (runs || walks) ? { who: mover, from: l.start, side: sideOf(mover), dist: runs ? 5.5 : 2.2, dur: runs ? 1.1 : 1.4 } : null;
      beats.push({
        li, seg: si, from, to, start: l.start, end: l.end, talker, focus, emo: { ...emo }, shock, hold, holder: hold ? focus || talker : null,
        enter, sfx: l.sfx || null, wave: /point|shrug/.test(l.pose || "") ? (focus || talker) : null, fx: l.fx || null, card: l.speaker === "CARD",
        crouch: /\b(hid|hide|hiding|crouch(ed)?|ducked)\b/i.test(text) ? focus : null,
      });

      // ---------------- shots
      const len = to - from;
      const add = (type, subject, a, b, extra = {}) => {
        if (b - a < 0.25) return;
        side = -side;
        shots.push({ type, subject, from: a, to: b, seg: si, side, n: shots.length, ...extra });
        prevSubject = subject; prevType = type;
      };
      if (l.speaker === "CARD") { add("wide", null, from, to, { hold: true }); return; }
      let cursor = from;
      if (k === 0) {
        const est = Math.min(len, len > 3 ? 1.6 : len);
        add("wide", null, cursor, cursor + est);
        cursor += est;
        if (to - cursor < 0.6) { shots[shots.length - 1].to = to; return; }
      }
      // someone to cut to on long lines with no speaker: the cast in turn, the middle one first
      const pickCast = (n) => s.cast.length ? s.cast[(Math.floor(s.cast.length / 2) + n) % s.cast.length].who : null;
      if (l.choice) {
        const rest = to - cursor;
        if (rest > 5 && s.cast.length) {
          add("group", null, cursor, cursor + rest * 0.35);
          add("close", pickCast(0), cursor + rest * 0.35, cursor + rest * 0.65);
          add("group", null, cursor + rest * 0.65, to, { push: 1 });
        } else add("group", null, cursor, to, { push: 1 });
        return;
      }
      const subject = talker || focus;
      if (!subject) {
        const rest = to - cursor;
        const first = s.cast.length > 1 && prevType !== "group" ? "group" : "wide";
        if (rest > 3.6 && s.cast.length) {
          add(first, null, cursor, cursor + rest * 0.5);
          add("medium", pickCast(shots.length), cursor + rest * 0.5, to, { reaction: true });
        } else add(first, null, cursor, to);
        return;
      }
      let type = talker ? "close" : shock ? "close" : "medium";
      if (subject === prevSubject && type === prevType) type = type === "close" ? "medium" : "close";
      const rest = to - cursor;
      const listener = s.cast.filter((c) => c.who !== subject).sort((a, b) => Math.abs(a.x - (s.cast.find((c) => c.who === subject)?.x || 0)) - Math.abs(b.x - (s.cast.find((c) => c.who === subject)?.x || 0)))[0];
      if (rest > 4.4 && listener) {
        const cut = cursor + rest * 0.58;
        add(type, subject, cursor, cut, { punch: !!shock });
        add(talker ? "close" : "group", talker ? listener.who : null, cut, to, { reaction: true });
      } else add(type, subject, cursor, to, { punch: !!shock });
    });
  });
  return { segs, shots, beats, props, duration };
}

const segAt = (st, t) => st.segs.find((s) => t >= s.from && t < s.to) || st.segs[st.segs.length - 1];
const beatAt = (st, t) => {
  let b = st.beats[0];
  for (const x of st.beats) if (x.from <= t) b = x;
  return b;
};
const shotAt = (st, t) => {
  let s = st.shots[0];
  for (const x of st.shots) if (x.from <= t) s = x;
  return s;
};

/** where a cast member is and what they do at time t */
function actorState(st, seg, c, t) {
  const b = beatAt(st, t);
  const seed = code(c.who);
  let x = c.x, z = c.z, walk = 0, phase = 0;
  // walking into place when a scene starts (staggered), and walking / running in when the line says so
  const idx = seg.cast.indexOf(c);
  const walkIn = { from: seg.from + 0.1 + idx * 0.18, side: c.x >= 0 ? 1 : -1, dist: 1.8, dur: 1.3 };
  const en = st.beats.filter((q) => q.seg === b.seg && q.enter && q.enter.who === c.who && q.enter.from <= t).pop();
  for (const m of [walkIn, en && en.enter]) {
    if (!m || t < m.from - 0.001 && m !== walkIn) continue;
    const k = clamp01((t - m.from) / m.dur);
    if (k < 1) {
      x = lerp(c.x + m.side * m.dist, c.x, m === walkIn ? easeInOut(k) : easeOut(k));
      walk = 1;
      phase = Math.round(((((t - m.from) * (m.dist > 3 ? 2.6 : 1.8)) % 1) * 12)) / 12 * Math.PI * 2;
    }
  }
  const talking = b.talker === c.who && t >= b.start && t < b.end - 0.05;
  // mouth: quick open/close while talking, in 3 steps (so the drawn face caches well)
  const open = talking ? Math.round(clamp01(Math.abs(noise1(t * 9, seed)) * 1.8) * 2) / 2 : 0;
  const emotion = b.emo[c.who] || "neutral";
  // who to look at: the talker; the talker looks at whoever is nearest (or the focus)
  const others = seg.cast.filter((o) => o.who !== c.who);
  let target = null;
  if (b.talker && b.talker !== c.who) target = seg.cast.find((o) => o.who === b.talker);
  else if (b.talker === c.who) target = others.find((o) => o.who === b.focus) || others.slice().sort((p, q) => Math.abs(p.x - c.x) - Math.abs(q.x - c.x))[0];
  else if (b.focus && b.focus !== c.who) target = seg.cast.find((o) => o.who === b.focus);
  let facing = target ? (target.x >= x ? 1 : -1) : (c.x > 0.01 ? -1 : 1);
  if (walk) facing = x > c.x ? -1 : 1; // face where they are walking
  // shock: a hop with squash and stretch
  let hop = 0, squash = 1;
  const sh = st.beats.filter((q) => q.seg === b.seg && q.shock === c.who && q.start <= t).pop();
  if (sh) {
    const k = (t - sh.start - 0.05) / 0.42;
    if (k >= 0 && k < 1) { hop = Math.sin(Math.PI * k) * 0.32; squash = k < 0.15 ? 1 - 0.12 * Math.sin((k / 0.15) * Math.PI) : 1 + 0.06 * Math.sin(Math.PI * k); }
  }
  const scared = emotion === "scared" || emotion === "worried";
  const tremble = scared ? noise1(t * 22, seed + 3) * 0.025 : 0;
  // talking: a little bounce and lean toward the listener; listeners nod now and then
  const bounce = talking ? Math.abs(Math.sin(t * 7.5 + seed)) * 0.025 : 0;
  const lean = talking ? -facing * 0.045 : Math.sin(t * 1.3 + seed) * 0.012;
  // talkers gesture now and then (more when excited); a pointed / shrugged pose holds the arm up
  const every = /angry|happy|smug|surprised/.test(emotion) ? 2.0 : 3.2;
  const wave = (b.wave === c.who && t >= b.start) || (talking && ((t - b.start + seed * 0.13) % every) < 0.9) ? 1 : 0;
  const hold = b.holder === c.who && t >= b.start + 0.15 ? b.hold : null;
  const crouch = b.crouch === c.who;
  return { pos: [x + tremble, hop, z], walk, phase, open, emotion, facing, squash, bounce, lean, wave, hold, crouch, sit: c.seated, talking };
}

// ------------------------------------------------------------------ camera
function subjectPoint(seg, who, size = 1) {
  const c = seg.cast.find((o) => o.who === who);
  if (!c) return null;
  return [c.x, (c.seated ? HEAD - 0.42 : HEAD) * size, c.z];
}

function cameraAt(st, t, sizes = {}) {
  const s = shotAt(st, t);
  const seg = st.segs[s.seg];
  const k = clamp01((t - s.from) / Math.max(0.3, s.to - s.from));
  const e = easeInOut(k);
  const xs = seg.cast.map((c) => c.x);
  const span = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  const cx = xs.length ? (Math.max(...xs) + Math.min(...xs)) / 2 : 0;
  let pos, look, fov = 38;
  const az = s.side * 0.22;
  const at = (target, d, h, lookY, a) => {
    pos = [target[0] + Math.sin(a) * d, h, target[2] + Math.cos(a) * d];
    look = [target[0], lookY, target[2]];
  };
  if ((s.type === "close" || s.type === "medium") && s.subject) {
    const size = sizes[s.subject] || 1;
    const p = subjectPoint(seg, s.subject, size);
    const c = seg.cast.find((o) => o.who === s.subject);
    // look a little past the subject toward whoever they face, so the frame has room in front of them
    const others = seg.cast.filter((o) => o.who !== s.subject);
    const toward = others.length ? Math.sign(others.reduce((m, o) => m + (o.x - c.x), 0)) || 0 : 0;
    if (s.type === "close") {
      const d = lerp(2.75, 2.5, e) * size;
      at([p[0] + toward * 0.12, 0, p[2]], d, p[1] + 0.02, p[1] - 0.2 * size, az - toward * 0.18);
    } else {
      const d = lerp(3.6, 3.3, e) * Math.max(0.85, size);
      at([p[0] + toward * 0.25, 0, p[2]], d, 1.35, 1.0 * size, az - toward * 0.12);
    }
    if (s.punch) fov *= 1 + 0.12 * (1 - easeOut((t - s.from) / 0.35));
  } else if (s.type === "group") {
    const d = Math.max(4.4, span * 2.0 + 2.8) * lerp(1.04, s.push ? 0.88 : 0.97, e);
    at([cx, 0, 0], d, 1.55, 1.0, az * 0.6);
  } else {
    const d = Math.max(7.2, span * 2.3 + 5.2) * lerp(1.06, 0.95, e);
    at([cx, 0, 0], d, 2.7, 1.15, az * 0.8 + lerp(-0.05, 0.05, e) * s.side);
  }
  // hand-held drift; a jolt on fx "shake" lines
  pos[0] += noise1(t * 0.5, 1) * 0.04;
  pos[1] += noise1(t * 0.5, 2) * 0.03;
  const b = beatAt(st, t);
  if (b.fx === "shake" && t - b.start < 0.6 && t >= b.start) {
    const a = (1 - (t - b.start) / 0.6) * 0.12;
    pos[0] += noise1(t * 30, 5) * a; pos[1] += noise1(t * 30, 6) * a;
  }
  return { pos, look, fov, shot: s };
}

/** sounds on the picture's timeline: whoosh on place changes, pops on shocks, props and cuts */
function sfxPlan(st) {
  const out = [];
  st.segs.forEach((s, i) => { if (i > 0) out.push({ at: Math.max(0, s.from - 0.1), name: "whoosh", volume: 0.35 }); });
  st.beats.forEach((b) => { if (b.shock) out.push({ at: b.start + 0.05, name: "pop", volume: 0.35 }); });
  st.props.forEach((p) => out.push({ at: p.from, name: "pop", volume: 0.3 }));
  st.beats.forEach((b) => { if (b.enter) out.push({ at: b.enter.from, name: "whoosh", volume: 0.25 }); });
  st.beats.forEach((b) => { if (b.sfx) out.push({ at: b.start, name: b.sfx, volume: 0.5 }); });
  return out;
}

module.exports = { buildStage, actorState, cameraAt, segAt, beatAt, shotAt, sfxPlan, CHAR, HEAD };
