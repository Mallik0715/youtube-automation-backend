import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Background, FLOOR_Y, NIGHT_OVERLAY, backgroundKey } from "./Background";
import { Character, LOOKS } from "./Character";
import { Prop } from "./Props";
import { VECTOR_SCENES, VectorFront } from "./Scenes";
import { DoorOverlay, PhoneScreen, PeekShot, CarShot, FightCloud } from "./Actions";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { World3D } from "./world/World3D";
import { YearCard, Stat, HookTitle } from "./showcase/common/kit";
import { lineWords, allCards } from "./factCards";

// Character placement (px on the 1080x1920 canvas). The SVG is 400x900 units, feet at y=868.
const FEET_Y = FLOOR_Y + 330;
const LAYOUTS = {
  1: { scale: 1.15, lefts: [310] },
  2: { scale: 1.15, lefts: [40, 1080 - 40 - 400 * 1.15] },
  3: { scale: 0.98, lefts: [-10, 344, 698] },
};

const EASE = 0.12; // seconds for the mouth/gesture to ease in and out at line edges
const WORDS_PER_CAPTION = 3;
const SMALL_WORDS = new Set(["the", "a", "an", "to", "of", "in", "on", "at", "his", "her", "my", "your", "their", "and", "or", "but", "for", "with", "from", "is", "was"]);
const GHOST_RED = "#FF4D4D";
// Offscreen voice caption colours: ghosts red, radios green, apps/AI cyan
const VOICE_COLORS = { radio: "#7CFF6B", robot: "#5CE1E6" };
// Bundled Google font so captions look identical on Windows and on GitHub's Linux runners
// (Linux has no Arial Black and fell back to a thin font)
const { fontFamily: MONTSERRAT } = loadFont("normal", { weights: ["900"], subsets: ["latin"] });
const FONT = `${MONTSERRAT}, "Arial Black", "Segoe UI Black", sans-serif`;
export const DEFAULT_CAST = ["A", "B"];
export const PHASES = { A: 0, B: 1.6, C: 3.1, D: 0.8, E: 2.4, F: 4 };
// Objects a person holds instead of showing in a bubble: prop name -> [drawing in Character.jsx, how it's held]
//   look = up in front of them, looking at it · show = held out · carry = hanging at their side
export const HOLDABLE = {
  phone: ["phone", "look"], envelope: ["note", "look"], photo: ["photo", "look"], exam: ["exam", "look"],
  bill: ["bill", "look"], newspaper: ["newspaper", "look"], microphone: ["mic", "look"], radio: ["radio", "look"],
  cash: ["cash", "show"], key: ["key", "show"], gift: ["gift", "show"], coconut: ["coconut", "show"],
  water: ["bottle", "show"], medicine: ["pills", "show"], torch: ["torch", "show"], trophy: ["trophy", "show"],
  bag: ["bag", "carry"],
};
// Where the face is for a body position: [x, y] in the character's 400 x 900 drawing, and the screen y to put it at
const POSITION_HEAD = { under: [250, 800, 1120], crouch: [200, 380, 940], behind: [200, 380, 900], sitfloor: [200, 470, 980], lie: [-130, 790, 1100] };

// Feet close-up from floor level (from under the bed): two legs come down from the bed frame, the feet in
// slippers / shoes - turned the wrong way round if the script says so. Side view, the body faces right.
const SLIPPER = { blue: "#5B8FD9", red: "#D63C3C", pink: "#F28AB2", white: "#F2F2F2", black: "#2B2D33", brown: "#7A4A2A", green: "#3F8F5F", yellow: "#F2B83E", grey: "#8A9099", gray: "#8A9099" };
function FeetShot({ feet, look, who, t, frame, night }) {
  const pants = look?.pants || LOOKS[who]?.pants || "#3F3550";
  const skin = look?.skin || LOOKS[who]?.skin || "#E8B48A";
  const shoe = SLIPPER[feet.color] || (feet.slippers ? "#5B8FD9" : "#2B2D33");
  const step = Math.min(1, t / 0.6); // the second foot comes down a moment later
  const back = feet.backwards;
  const foot = (x, k) => {
    const lift = (1 - k) * 120;
    const dir = back ? -1 : 1; // toes point this way
    return (
      <g key={x} transform={`translate(${x} ${-lift})`}>
        {/* leg: calf bulge on the back of the leg (left), whichever way the foot points */}
        <path d={`M-46 0 L-46 900 Q-70 1000 -40 1120 L-30 1250 L34 1250 L40 1100 Q48 980 46 900 L46 0 Z`} fill={pants} stroke="#262626" strokeWidth="8" strokeLinejoin="round" />
        <rect x="-32" y="1240" width="62" height="70" fill={skin} stroke="#262626" strokeWidth="7" />
        <path d={`M${-40 * dir} 1300 Q${-60 * dir} 1300 ${-60 * dir} 1340 L${-60 * dir} 1372 L${190 * dir} 1372 Q${230 * dir} 1366 ${226 * dir} 1336 Q${210 * dir} 1300 ${120 * dir} 1296 Z`}
          fill={shoe} stroke="#262626" strokeWidth="8" strokeLinejoin="round" />
        {feet.slippers && <circle cx={170 * dir} cy="1318" r="26" fill="#FFFFFF" opacity="0.85" stroke="#262626" strokeWidth="5" />}
      </g>
    );
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920">
        <rect width="1080" height="1920" fill={night ? "#3A3550" : "#B98A62"} />
        <rect y="1380" width="1080" height="540" fill={night ? "#2A2640" : "#A47751"} />
        {[1450, 1560, 1700].map(y => <line key={y} x1="0" x2="1080" y1={y} y2={y} stroke="#000" strokeOpacity="0.18" strokeWidth="5" />)}
        <ellipse cx="560" cy="1400" rx="360" ry="40" fill="#000" opacity="0.3" />
        {foot(380, Math.min(1, step * 1.8))}
        {foot(700, Math.max(0, Math.min(1, step * 1.8 - 0.6)))}
        {/* we are under the bed: its frame across the top, darkness around the edges */}
        <rect width="1080" height="560" fill="#14111A" />
        <rect y="540" width="1080" height="40" fill="#6B4E3A" stroke="#262626" strokeWidth="6" />
        {[0, 1, 2, 3, 4].map(i => <rect key={i} x={i * 240} y="0" width="140" height="540" fill="#1E1A24" />)}
        <rect y="1760" width="1080" height="160" fill="#14111A" opacity="0.9" />
        <rect width="1080" height="1920" fill="url(#feetVignette)" />
        <defs>
          <radialGradient id="feetVignette" cx="0.5" cy="0.55" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.75" />
          </radialGradient>
        </defs>
        {back && <text x="540" y="1250" textAnchor="middle" fontSize="0">backwards</text>}
      </svg>
    </AbsoluteFill>
  );
}

// eating, drinking, typing, writing: [item drawn in Character.jsx, how it's held]
export const USE_ITEMS = { eat: ["sandwich", "mouth"], drink: ["cup", "mouth"], type: ["phone", "type"], write: ["notepad", "write"] };
export const SHOW_VERBS = /\b(handed|hands|gave|give|gives|offered|held out|holds out|showed|threw|paid|slipped|put)\b/i;
export const CARRYING = /\b(holding|held|carrying|carried|in (his|her|their) arms|hugging|hugged|picked up|cradling)\b/i;
export const LOOK_VERBS =/\b(read|reads|reading|counted|counting|stared at|looked at|checked|opened)\b/i;
export const smooth = (k) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, k)));

function layoutFor(cast) {
  const layout = LAYOUTS[Math.min(3, Math.max(1, cast.length))];
  const w = 400 * layout.scale;
  const top = FEET_Y - 868 * layout.scale;
  return cast.map((who, i) => ({
    who,
    left: layout.lefts[i],
    top,
    w,
    h: 900 * layout.scale,
    head: { x: layout.lefts[i] + 200 * layout.scale, y: top + 210 * layout.scale },
  }));
}

// Who acts out a line: the speaker, or for narrator lines ("N") the character the camera focuses on
export const actorOf = (l) => (l.speaker === "N" ? l.focus || null : l.speaker);

export function talkAmount(lines, who, t) {
  for (const l of lines) {
    if (l.speaker === who && t >= l.start && t <= l.end) {
      return Math.max(0, Math.min(1, (t - l.start) / EASE, (l.end - t) / EASE));
    }
  }
  return 0;
}

// Latest line this character has started, or their first upcoming one
export function stateLine(lines, who, t) {
  const own = lines.filter(l => actorOf(l) === who);
  const started = own.filter(l => l.start <= t);
  return started.length ? started[started.length - 1] : own[0];
}

// Hooded until the hooded line (current or next one of theirs) is over
export function isHooded(lines, who, t) {
  const next = lines.find(l => actorOf(l) === who && l.end >= t);
  return !!next?.hooded;
}

// Slower ease for arm gestures than for the mouth, so arms glide instead of snapping
const GESTURE_EASE = 0.3;
export function gestureAmount(lines, who, t) {
  for (const l of lines) {
    if (actorOf(l) === who && t >= l.start - GESTURE_EASE && t <= l.end + GESTURE_EASE) {
      const k = Math.min(1, (t - (l.start - GESTURE_EASE)) / GESTURE_EASE, (l.end + GESTURE_EASE - t) / GESTURE_EASE);
      return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, k)); // smoothstep-like
    }
  }
  return 0;
}

export const castOf = (l) => l.cast || DEFAULT_CAST;
// Same background and lighting
export const samePlace = (a, b) => !!a && !!b && a.scene === b.scene && !!a.night === !!b.night;
// Same place and same people on screen -> the camera can glide; otherwise it's a new scene
export const sameSetting = (a, b, scene) =>
  !!a && !!b && (a.scene || scene) === (b.scene || scene) && !!a.night === !!b.night && castOf(a).join() === castOf(b).join();

// First line index of the run of lines sharing line i's setting
export function settingStart(lines, i, scene) {
  let j = i;
  while (j > 0 && sameSetting(lines[j - 1], lines[j], scene)) j--;
  return j;
}

// Shot for line i. Like edited cartoons: open each setting on a wide shot, then cut to the speaker
// alone ("single") line by line, coming back to the wide shot every few lines to re-establish.
// Offscreen voices and title cards use the wide shot.
function shotType(lines, i, scene) {
  const line = lines[i];
  if (!castOf(line).includes(actorOf(line))) return "wide";
  if (line.act?.interact && castOf(line).length > 1) return "wide"; // hugging, grabbing, pushing: both in shot
  if (line.choice) return "single"; // the hero, close up, deciding
  const k = i - settingStart(lines, i, scene);
  return k === 0 || k % 4 === 3 ? "wide" : "single";
}

// Pose for a line: explicit line.pose, otherwise picked from the emotion (varied by line so it isn't repetitive)
function autoPose(line, i) {
  if (!line) return "neutral";
  if (line.pose) return line.pose;
  // An object pops up for this line: point at it (unless the moment is a big shock)
  if (line.prop && line.fx !== "shake") return "point";
  // Narration: characters actively act out the story rather than standing stiffly
  if (line.speaker === "N" && (line.emotion || "neutral") === "neutral") return ["point", "shrug", "hips"][i % 3];
  switch (line.emotion) {
    case "smug": return i % 2 ? "crossed" : "hips";
    case "surprised": return line.fx === "shake" ? "shock" : i % 2 ? "shrug" : "shock";
    case "happy": return i % 2 ? "shrug" : "neutral";
    // Hand-on-head every time gets repetitive: alternate with arms folded tight and a helpless shrug
    case "worried": return ["worried", "crossed", "shrug"][i % 3];
    case "angry": return i % 2 ? "point" : "hips";
    case "crying": return i % 2 ? "worried" : "crossed";
    case "scared": return i % 2 ? "shock" : "crossed";
    case "relieved": return i % 2 ? "shrug" : "neutral";
    default: return ["neutral", "point", "hips"][i % 3];
  }
}

export function poseState(lines, who, t) {
  const own = [];
  lines.forEach((l, i) => { if (actorOf(l) === who) own.push(i); });
  const started = own.filter(i => lines[i].start <= t);
  const cur = started.length ? started[started.length - 1] : own[0];
  if (cur === undefined) return { pose: "neutral", prevPose: "neutral", poseK: 1 };
  const prev = started.length > 1 ? started[started.length - 2] : null;
  const k = Math.max(0, Math.min(1, (t - lines[cur].start) / 0.3));
  return {
    pose: autoPose(lines[cur], cur),
    prevPose: prev === null ? autoPose(lines[cur], cur) : autoPose(lines[prev], prev),
    poseK: 0.5 - 0.5 * Math.cos(Math.PI * k),
  };
}

export function currentLineIndex(lines, t) {
  let idx = 0;
  lines.forEach((l, i) => { if (l.start <= t) idx = i; });
  return idx;
}

function shakeOffset(line, t, strength = 22) {
  if (line?.fx !== "shake") return { x: 0, y: 0 };
  const k = t - line.start;
  if (k < 0 || k > 0.7) return { x: 0, y: 0 };
  const amp = strength * (1 - k / 0.7);
  return { x: Math.sin(k * 90) * amp, y: Math.cos(k * 70) * amp * 0.7 };
}

// The word being spoken punches up a little (same feel as the hand-made showcase shorts)
function wordPop(dt) {
  const k = Math.max(0, 1 - Math.abs(dt - 0.06) / 0.14);
  return { display: "inline-block", transform: `scale(${1 + 0.14 * k}) rotate(${-2 * k}deg)` };
}

// Whip blur + small zoom right at every camera cut
function whipAt(lines, t) {
  let d = Infinity;
  for (let i = 1; i < lines.length; i++) d = Math.min(d, Math.abs(t - lines[i].start));
  const k = Math.max(0, 1 - d / 0.1);
  return { blur: 12 * k, zoom: 1 + 0.04 * k };
}

// The big hook title stays through the first line (2.6-3.6 s)
export const hookEndOf = (lines) => {
  const first = lines.find(l => l.speaker !== "CARD");
  return Math.min(3.6, Math.max(2.6, first ? first.end : 2.6));
};

// "Engineers *sawed apart* a 3,000-year-old temple!" -> 2-3 lines of up to 3 words, starred words in yellow
function hookLines(text) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const hot = [];
  let inStar = false;
  const clean = words.map(w => {
    const starts = w.startsWith("*"), ends = /\*[^a-z0-9]*$/i.test(w);
    const c = w.replace(/\*/g, "").toUpperCase();
    if (starts || inStar) hot.push(c);
    if (starts && !ends) inStar = true;
    if (ends) inStar = false;
    return c;
  });
  // short lines so the title can be big: wrap at ~13 characters
  const lines = [];
  for (const w of clean) {
    const cur = lines[lines.length - 1];
    if (cur && (cur.join(" ") + " " + w).length <= 13) cur.push(w);
    else lines.push([w]);
  }
  const longest = Math.max(...lines.map(l => l.join(" ").length));
  const size = Math.max(60, Math.min(lines.length > 3 ? 84 : 96, Math.floor(980 / (longest * 0.74))));
  return { lines, hot, size };
}

function ProgressBar({ t, duration }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: "rgba(0,0,0,0.35)" }}>
      <div style={{ width: `${Math.min(100, (t / duration) * 100)}%`, height: "100%", background: "#FFC93C" }} />
    </div>
  );
}

function Captions({ lines, t, frame, fps, words: perCaption = WORDS_PER_CAPTION, bottom = false }) {
  const line = lines.find(l => l.speaker !== "CARD" && !l.choice && t >= l.start && t <= l.end + 0.15);
  if (!line) return null;

  // Each word gets time in proportion to its length; spelled-out numbers become digits ("3,000"), *stars* go
  const lw = lineWords(line);
  const words = lw.map(w => w.text);
  const startOf = lw.map(w => w.start);
  let wordIdx = 0;
  startOf.forEach((s, i) => { if (s <= t) wordIdx = i; });
  // Chunks of up to 3 words that never run across a full stop or comma ("TIME." / "THEN HE...")
  const chunks = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push(i);
    if (/[.,!?;:…]$/.test(w)) { chunks.push(cur); cur = []; return; }
    if (cur.length === perCaption) {
      // Don't leave "the" / "a" / "to"... dangling at the end of a chunk: carry it over to the next
      const tail = cur.length > 1 && SMALL_WORDS.has(words[cur[cur.length - 1]].toLowerCase()) ? cur.pop() : null;
      chunks.push(cur);
      cur = tail === null ? [] : [tail];
    }
  });
  if (cur.length) chunks.push(cur);
  const chunkIdx = chunks.find(c => c.includes(wordIdx));
  const chunkStart = chunkIdx[0];
  const chunk = chunkIdx.map(i => words[i]);

  const chunkFrame = Math.round(startOf[chunkStart] * fps);
  const pop = spring({ frame: frame - chunkFrame, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: 8 });
  const offscreen = line.speaker === "V";
  const ghostColor = VOICE_COLORS[line.voiceOf] || VOICE_COLORS[line.fx] || GHOST_RED;
  const ghost = offscreen && line.fx === "echo";
  // Narrator-only mode: a character's line (saidBy) is captioned in their colour with their name;
  // a message read by the narrator (via) gets a MESSAGE / RADIO / PHONE label
  const who = line.saidBy || (LOOKS[line.speaker] ? line.speaker : null);
  const accent = offscreen ? ghostColor : LOOKS[who]?.accent || "#FFC93C";
  const label = line.thought ? `${line.thoughtName || LOOKS[line.thought]?.name || ""} · thinks`
    : line.saidBy ? line.saidByName || LOOKS[line.saidBy]?.name
    : line.via ? (line.via === "robot" ? "Message" : line.via === "radio" ? "Radio" : LOOKS[line.via] ? `Phone · ${line.viaName || LOOKS[line.via].name}` : "Voice")
    : null;
  const labelColor = line.thought ? "#C58BFF" : line.via ? "#5CE1E6" : accent;
  // The offscreen voice trembles
  const tremble = ghost ? `translate(${Math.sin(frame * 1.3) * 4}px, ${Math.cos(frame * 1.7) * 3}px)` : "";

  return (
    <div style={{
      position: "absolute", top: bottom ? 1360 : 430, left: 70, right: 70, textAlign: "center",
      transform: `${tremble} scale(${0.75 + 0.25 * pop})`,
      fontFamily: FONT,
      fontWeight: 900, fontSize: bottom ? 86 : 108, lineHeight: 1.1, textTransform: "uppercase",
      fontStyle: offscreen || line.via || line.thought ? "italic" : "normal",
      WebkitTextStroke: bottom ? "11px #000" : "14px #000", paintOrder: "stroke fill",
      textShadow: offscreen ? `0 0 30px ${ghostColor}` : "0 8px 0 rgba(0,0,0,0.35)",
    }}>
      {label && (
        <div style={{
          position: "absolute", left: 0, right: 0, top: -70, fontSize: 52, fontStyle: "normal",
          color: labelColor, WebkitTextStroke: "9px #000", letterSpacing: 2,
        }}>{label}</div>
      )}
      {chunk.map((w, i) => (
        <span key={i} style={{ ...(bottom ? wordPop(t - startOf[chunkStart + i]) : null), marginRight: i < chunk.length - 1 ? "0.3em" : 0, color: offscreen ? (chunkStart + i === wordIdx ? "#fff" : ghostColor) : chunkStart + i === wordIdx ? (line.thought ? "#C58BFF" : line.via ? "#5CE1E6" : accent) : bottom && lw[chunkStart + i].num ? "#FFD60A" : "#fff" }}>
          {w}
        </span>
      ))}
    </div>
  );
}

// "Previously" recap: old-film look (vignette, flicker, a few scratches) and a rewind badge
function Flashback({ t, frame }) {
  const pop = Math.min(1, t / 0.25);
  const flicker = 0.06 + 0.04 * Math.abs(Math.sin(frame * 1.7));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(30,15,0,0.65) 100%)" }} />
      <AbsoluteFill style={{ background: "#fff", opacity: flicker * 0.5 }} />
      {[0, 1].map(i => (
        <div key={i} style={{ position: "absolute", top: 0, bottom: 0, width: 3, background: "rgba(255,255,255,0.35)", left: ((frame * (37 + i * 53)) % 1080) }} />
      ))}
      <div style={{
        position: "absolute", top: 1560, left: 0, right: 0, display: "flex", justifyContent: "center",
        transform: `scale(${0.6 + 0.4 * pop})`, opacity: pop,
      }}>
        <div style={{
          fontFamily: FONT, fontWeight: 900, fontSize: 54, letterSpacing: 6, color: "#fff",
          background: "rgba(20,20,28,0.85)", border: "5px solid #FFC93C", borderRadius: 50, padding: "10px 40px",
        }}>⏪ PREVIOUSLY</div>
      </div>
    </AbsoluteFill>
  );
}

function TitleCard({ line, t, frame, fps }) {
  const startFrame = Math.round(line.start * fps);
  const pop = spring({ frame: frame - startFrame, fps, config: { damping: 9, stiffness: 160 } });
  const s = shakeOffset(line, t, 30);
  return (
    <AbsoluteFill style={{ backgroundColor: "#050508", alignItems: "center", justifyContent: "center" }}>
      <div style={{
        transform: `translate(${s.x}px, ${s.y}px) scale(${0.6 + 0.4 * pop})`,
        fontFamily: FONT, fontWeight: 900,
        fontSize: 170, color: "#fff", letterSpacing: 6, textShadow: `0 0 50px ${GHOST_RED}, 0 0 12px ${GHOST_RED}`,
      }}>
        {line.text}
      </div>
    </AbsoluteFill>
  );
}

// The hook headline: stays on screen so anyone scrolling past mid-video knows why to stay.
// Wrap a word in *stars* to highlight it in yellow.
function HookBanner({ text, frame, fps }) {
  const t = frame / fps;
  if (t > 3.7) return null;
  const opacity = t > 3.0 ? Math.max(0, 1 - (t - 3.0) / 0.6) : 1;
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 180 } });
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <div style={{
      position: "absolute", top: 110, left: 50, right: 50, textAlign: "center", opacity,
      transform: `scale(${0.6 + 0.4 * pop})`, transformOrigin: "50% 0%",
      fontFamily: FONT, fontWeight: 900, fontSize: 64, lineHeight: 1.12, textTransform: "uppercase",
      WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,0.4)",
    }}>
      {(() => {
        // *stars* can wrap one word or several: "*same Tuesday*"
        let inside = false;
        return words.map((w, i) => {
          const opens = w.startsWith("*");
          if (opens) inside = true;
          const hot = inside;
          if (w.replace(/[.,!?'"…]+$/, "").endsWith("*")) inside = false;
          return (
            <span key={i} style={{ color: hot ? "#FFD84A" : "#fff" }}>
              {w.replace(/\*/g, "")}{i < words.length - 1 ? " " : ""}
            </span>
          );
        });
      })()}
    </div>
  );
}

function EndCard({ card, t, frame, fps }) {
  const k = t - card.start;
  if (k < 0) return null;
  const fade = interpolate(k, [0, 0.4], [0, 1], { extrapolateRight: "clamp" });
  const pop = spring({ frame: frame - Math.round(card.start * fps), fps, config: { damping: 10, stiffness: 140 } });
  const pulse = 1 + 0.04 * Math.sin(k * 6);
  return (
    <AbsoluteFill style={{ backgroundColor: `rgba(5,5,10,${0.88 * fade})`, alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{
        transform: `scale(${(0.5 + 0.5 * pop) * pulse})`,
        fontFamily: FONT, fontWeight: 900, fontSize: 118, lineHeight: 1.05, padding: "0 50px",
        color: "#FFC93C", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textAlign: "center",
      }}>
        {card.title}
      </div>
      {card.subtitle && (
        <div style={{
          opacity: fade, fontFamily: FONT, fontWeight: 900,
          fontSize: 56, color: "#fff", textAlign: "center", padding: "0 60px",
        }}>
          {card.subtitle}
        </div>
      )}
    </AbsoluteFill>
  );
}

// End of an interactive part: the question and two options, highlighted as the narrator reads them
// The A/B ending in the style of the hand-made story short: white cards, coloured letter badges, a pulsing
// "What would you do?" - each option pops in as the narrator reads it
function ChoiceCard3D({ line, t }) {
  const { question, a, b } = line.choice;
  const words = (s) => s.split(/\s+/).filter(Boolean).length;
  const total = words(line.text) || 1;
  const dur = line.end - line.start;
  const at = (marker, fallback) => {
    const i = line.text.indexOf(marker);
    return line.start + dur * ((i >= 0 ? words(line.text.slice(0, i)) : fallback) / total);
  };
  const aAt = at("A:", words(question));
  const bAt = at("B:", words(question) + 1 + words(a) + 1);
  const ctaAt = at("Comment A or B", total - 4);
  const pop = (from) => backOutK(Math.max(0, Math.min(1, (t - from + 0.05) / 0.3)));
  const pulse = 1 + Math.sin(t * 8) * 0.025;
  const INKC = "#16131f";
  const card = { background: "#fff", border: `7px solid ${INKC}`, borderRadius: 34, boxShadow: `0 12px 0 ${INKC}`, color: INKC };
  const opt = (letter, text, bg, k, active) => (
    <div style={{ ...card, display: "flex", alignItems: "center", gap: 22, padding: "16px 30px", width: 900, boxSizing: "border-box",
      transform: `scale(${k * (active ? pulse * 1.04 : 1)})`, opacity: k > 0 ? 1 : 0 }}>
      <div style={{ flex: "0 0 auto", width: 96, height: 96, borderRadius: 24, background: bg, border: `6px solid ${INKC}`, color: "#fff", fontSize: 70, fontWeight: 900,
        display: "flex", alignItems: "center", justifyContent: "center", WebkitTextStroke: `3px ${INKC}` }}>{letter}</div>
      <div style={{ fontSize: 52, fontWeight: 900, lineHeight: 1.05, textTransform: "none" }}>{text}</div>
    </div>
  );
  const q = pop(line.start);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,5,12,0.55) 0%, rgba(5,5,12,0.15) 45%, rgba(5,5,12,0) 60%)", opacity: Math.min(1, (t - line.start) / 0.3) }} />
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <div style={{ ...card, background: "#FFD60A", fontSize: 62, fontWeight: 900, padding: "14px 40px", maxWidth: 920, textAlign: "center", lineHeight: 1.08,
          transform: `scale(${q}) rotate(-2deg)`, opacity: q > 0 ? 1 : 0 }}>{question}</div>
        {opt("A", a, "#f59e0b", pop(aAt), t >= aAt && t < bAt)}
        {opt("B", b, "#3b82f6", pop(bAt), t >= bAt && t < ctaAt)}
        <div style={{ fontSize: 66, fontWeight: 900, color: "#fff", WebkitTextStroke: `12px ${INKC}`, paintOrder: "stroke fill",
          transform: `scale(${pop(ctaAt) * (t >= ctaAt ? 1 + 0.05 * Math.sin((t - ctaAt) * 7) : 1)})`, opacity: t >= ctaAt - 0.05 ? 1 : 0 }}>Comment A or B</div>
      </div>
    </AbsoluteFill>
  );
}
const backOutK = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

function ChoiceCard({ line, t, frame, fps }) {
  const k = t - line.start;
  const { question, a, b } = line.choice;
  const fade = interpolate(k, [0, 0.35], [0, 1], { extrapolateRight: "clamp" });
  // Rough timing of when the narrator reaches each option (word share of the line)
  const words = (s) => s.split(/\s+/).filter(Boolean).length;
  const total = words(line.text);
  const dur = line.end - line.start;
  const wordsBefore = (marker, fallback) => {
    const i = line.text.indexOf(marker);
    return i >= 0 ? words(line.text.slice(0, i)) : fallback;
  };
  const aAt = line.start + dur * (wordsBefore("A:", words(question)) / total);
  const bAt = line.start + dur * (wordsBefore("B:", words(question) + 1 + words(a) + 1) / total);
  const ctaAt = line.start + dur * ((line.text.indexOf("Comment A or B") >= 0 ? line.text.slice(0, line.text.indexOf("Comment A or B")).split(/\s+/).filter(Boolean).length : total - 4) / total);
  const optionStyle = (at, color) => {
    const p = spring({ frame: frame - Math.round(at * fps), fps, config: { damping: 12, stiffness: 170 } });
    return {
      opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 60}px) scale(${0.9 + 0.1 * p})`,
      display: "flex", alignItems: "center", gap: 28, margin: "0 60px", padding: "30px 36px",
      background: "rgba(10,10,22,0.78)", border: `6px solid ${color}`, borderRadius: 34,
    };
  };
  const badge = (letter, color) => (
    <div style={{
      flex: "0 0 auto", width: 110, height: 110, borderRadius: 55, background: color, color: "#111",
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72,
    }}>{letter}</div>
  );
  const qPop = spring({ frame: frame - Math.round(line.start * fps), fps, config: { damping: 11, stiffness: 160 } });
  const ctaPulse = t >= ctaAt ? 1 + 0.05 * Math.sin((t - ctaAt) * 7) : 0;
  // While the narrator reads an option, that box glows; afterwards both stay lit
  const glow = (from, to, color) => (t >= from && t < to ? `0 0 ${30 + 14 * Math.sin(t * 9)}px ${color}` : "none");
  return (
    <AbsoluteFill style={{ fontFamily: FONT, fontWeight: 900, textTransform: "uppercase", color: "#fff" }}>
      {/* Dark at the top and bottom for the text, clear in the middle so the hero stays visible, deciding */}
      <AbsoluteFill style={{
        opacity: fade,
        background: "linear-gradient(180deg, rgba(5,5,12,0.92) 0%, rgba(5,5,12,0.55) 26%, rgba(5,5,12,0.1) 40%, rgba(5,5,12,0.15) 58%, rgba(5,5,12,0.85) 68%, rgba(5,5,12,0.94) 100%)",
      }} />
      <div style={{
        position: "absolute", top: 150, left: 0, right: 0,
        transform: `scale(${0.6 + 0.4 * qPop})`, textAlign: "center", padding: "0 60px",
        fontSize: 100, lineHeight: 1.08, color: "#FFC93C", WebkitTextStroke: "12px #000", paintOrder: "stroke fill",
      }}>{question}</div>
      <div style={{ position: "absolute", top: 1290, left: 0, right: 0, display: "flex", flexDirection: "column", gap: 36 }}>
        <div style={{ ...optionStyle(aAt, "#4FC3F7"), boxShadow: glow(aAt, bAt, "#4FC3F7") }}>{badge("A", "#4FC3F7")}<div style={{ fontSize: 58, lineHeight: 1.12 }}>{a}</div></div>
        <div style={{ ...optionStyle(bAt, "#FF7A59"), boxShadow: glow(bAt, ctaAt, "#FF7A59") }}>{badge("B", "#FF7A59")}<div style={{ fontSize: 58, lineHeight: 1.12 }}>{b}</div></div>
        <div style={{
          opacity: ctaPulse ? 1 : 0, transform: `scale(${ctaPulse || 1})`, textAlign: "center",
          fontSize: 70, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill",
        }}>Comment A or B</div>
      </div>
    </AbsoluteFill>
  );
}

/**
 * @param {{scene: string, lines: object[], durationSeconds: number, hook?: string|null,
 *          endCard?: {title: string, subtitle?: string, start: number}|null, audio?: string|null,
 *          mouth?: number[]|null, backgrounds?: string[]}} props
 *   Each line: speaker (A-F, V = offscreen voice, CARD = title card), text, emotion, start, end,
 *   and optionally scene / night / cast / fx ("shake" | "echo" | "radio" | "robot") / hooded / pose.
 *   mouth: voice loudness per frame (0..1) for real lip sync. backgrounds: painted background keys available.
 *   audio: optional file in the public dir, for previewing with sound in Remotion Studio
 */
export function Skit({ scene, lines, hook, endCard, audio, mouth = null, backgrounds = [], looks = null, threeScenes = [], world3d = false }) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const cards = React.useMemo(() => (world3d ? allCards(lines) : []), [lines, world3d]);
  const cardOn = cards.some(c => t >= c.at && t <= c.until && c.at > hookEndOf(lines));

  const idx = currentLineIndex(lines, t);
  const choiceLine = lines.find(l => l.choice);
  const line = lines[idx];
  const sceneName = line.scene || scene;
  const night = !!line.night;
  const cast = line.cast || DEFAULT_CAST;
  const people = layoutFor(cast);

  // Slow push-in through each shot so the picture is never completely still
  const next = lines[idx + 1];
  const shotEnd = next ? next.start : line.end + 1;
  const progress = Math.max(0, Math.min(1, (t - line.start) / Math.max(0.1, shotEnd - line.start)));
  const z = 1 + (line.speaker === "N" ? 0.06 : 0.035) * progress;
  const shot = shotType(lines, idx, scene);

  // Fade through black when the place or lighting changes
  const runStart = settingStart(lines, idx, scene);
  let nextRun = idx + 1;
  while (nextRun < lines.length && sameSetting(lines[nextRun - 1], lines[nextRun], scene)) nextRun++;
  const fadeIn = runStart > 0 && !samePlace(lines[runStart - 1], line)
    ? interpolate(t - lines[runStart].start, [0, 0.3], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;
  const fadeOut = nextRun < lines.length && !samePlace(lines[nextRun], line)
    ? interpolate(lines[nextRun].start - t, [0, 0.2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;
  const blackout = Math.max(fadeIn, fadeOut);

  // Same place, new cast: everyone glides to their new spot and newcomers walk in
  const prevRun = runStart > 0 && samePlace(lines[runStart - 1], line) ? lines[runStart - 1] : null;
  const prevPeople = prevRun ? layoutFor(castOf(prevRun)) : [];
  const enter = prevRun
    ? smooth((t - lines[runStart].start) / 1.0)
    : 1;
  // New place: everyone walks a few steps into the shot as the picture fades in
  const arrive = runStart > 0 && !prevRun ? Math.min(1, (t - lines[runStart].start) / 0.9) : 1;
  const shake = shakeOffset(line, t);

  // Facing: left half looks right, right half looks left; the middle one looks at whoever spoke last
  const lastOther = (who) => [...lines].reverse().find(l => l.start <= t && actorOf(l) !== who && cast.includes(actorOf(l)));
  const facesLeft = (who, i) => {
    if (cast.length === 1) return false;
    if (cast.length === 3 && i === 1) {
      const other = lastOther(who);
      return other ? cast.indexOf(actorOf(other)) === 0 : false;
    }
    return i >= cast.length / 2;
  };

  // Real lip sync: loudness of the voice track this frame, lightly smoothed
  const level = mouth ? Math.max(mouth[frame] || 0, 0.6 * (mouth[frame - 1] || 0)) : null;

  const seatedHere = line.seated || [];
  const deskScenes = ["office", "meeting"];

  // Handling things: when a line brings up an object a person would hold, the character the line is
  // about reaches for it and holds it (instead of it popping up in a bubble)
  const lineEnd = next ? next.start : line.end + 0.3;
  const holdInfo = (() => {
    // "holding his dog" / "carried the dog": the dog is in their arms instead of running around
    const use = line.act?.use;
    const item = use ? USE_ITEMS[use]
      : line.chat ? null // the message is shown on the phone screen instead
      : line.prop === "dog" ? (CARRYING.test(line.text) ? ["dog", "hug"] : null) : line.prop && HOLDABLE[line.prop];
    const who = actorOf(line);
    if (!item || !who || !cast.includes(who) || seatedHere.includes(who) || line.recap) return null;
    const at = use ? line.start : line.propAt ?? line.start;
    if (t < at) return null;
    const keeps = next && next.prop === line.prop && next.propHold && actorOf(next) === who;
    const kIn = line.propHold ? 1 : smooth((t - at) / 0.45);
    const kOut = keeps ? 1 : 1 - smooth((t - (lineEnd - 0.35)) / 0.35);
    const style = use ? item[1] : item[1] === "hug" ? "hug" : SHOW_VERBS.test(line.text) ? (item[1] === "carry" ? "carry" : "show")
      : LOOK_VERBS.test(line.text) ? "look" : item[1];
    return { who, item: item[0], style, k: Math.min(kIn, kOut) };
  })();

  // Walking from the script: "walked in" / "walked away" / "followed..." (services/sceneDetails.js)
  const mover = line.move && !line.recap && cast.includes(actorOf(line)) && !seatedHere.includes(actorOf(line)) ? actorOf(line) : null;
  // Leaving only makes sense as their last line in this place; otherwise they just walk on
  const jumper = !line.recap && (line.act?.jump || line.act?.climb) && cast.includes(actorOf(line)) ? actorOf(line) : null;
  const moveKind = jumper ? (line.act.jump ? "jump" : "climb")
    : mover && line.move === "out" && idx + 1 < nextRun ? "pace" : mover ? line.move : null;
  const moverWho = jumper || mover;
  const moveT = t - line.start;
  const moveDur = Math.max(0.6, lineEnd - line.start);
  const walkRamp = (k) => (k <= 0 || k >= 1 ? 0 : Math.min(1, k * 6 + 0.4, (1 - k) * 5));
  const toucher = line.act?.interact && cast.length > 1 && cast.includes(actorOf(line)) ? actorOf(line) : null;
  const touched = toucher ? cast[cast.indexOf(toucher) + (cast.indexOf(toucher) < cast.length - 1 ? 1 : -1)] : null;
  const touchK = toucher ? smooth((t - line.start) / 0.7) : 0;
  const INTERACT_POSE = { hug: ["hug", "hug"], grab: ["reach", "shock"], push: ["push", "shock"], fight: ["push", "push"] };
  // How long a body position has lasted (falling over animates from standing)
  const posSince = (who) => {
    const pos = line.positions?.[who];
    if (!pos) return 9;
    let j = idx;
    while (j > 0 && lines[j - 1].positions?.[who] === pos && lines[j - 1].scene === line.scene) j--;
    return t - lines[j].start;
  };
  // Creepy characters glitch now and then (colour split + jump sideways)
  const glitch = (who) => {
    if (!looks?.[who]?.creepy) return {};
    const g = (frame + (PHASES[who] || 0) * 13) % 53;
    if (g > 4) return {};
    return { filter: "drop-shadow(9px 0 0 rgba(255,0,60,0.75)) drop-shadow(-9px 0 0 rgba(0,240,255,0.75))", marginLeft: (g % 2 ? 14 : -10) };
  };
  const renderCharacter = (who, i, walk = 0, posOverride = null) => {
    const ps = poseState(lines, who, t);
    const touchPose = toucher && touchK > 0.2 ? (who === toucher ? INTERACT_POSE[line.act.interact][0] : who === touched ? INTERACT_POSE[line.act.interact][1] : null) : null;
    const seated = seatedHere.includes(who);
    const own = stateLine(lines, who, t);
    const held = holdInfo && holdInfo.who === who ? holdInfo : null;
    const running = who === moverWho && line.run;
    const pos = posOverride || line.positions?.[who] || (line.act?.bend && who === actorOf(line) ? "bend" : null);
    return (
      <Character
        who={who}
        lookOverride={looks?.[who] || null}
        frame={frame}
        talk={talkAmount(lines, who, t)}
        gesture={gestureAmount(lines, who, t)}
        emotion={stateLine(lines, who, t)?.emotion || "neutral"}
        hooded={isHooded(lines, who, t)}
        voice={line.speaker === who ? level : null}
        pose={touchPose || ps.pose}
        prevPose={touchPose ? ps.pose : ps.prevPose}
        poseK={touchPose ? Math.min(1, (touchK - 0.2) / 0.5) : ps.poseK}
        listening={actorOf(line) !== who && cast.includes(actorOf(line))}
        seated={seated}
        since={own && own.start <= t ? t - own.start : 9}
        walk={walk}
        run={running}
        walkPhase={frame * (running ? 0.62 : 0.4) + (PHASES[who] || 0)}
        hold={held ? held.item : null}
        holdStyle={held ? held.style : "look"}
        holdK={held ? held.k : 0}
        position={pos}
        posSince={posSince(who)}
        desk={seated && deskScenes.includes(sceneName) ? (shot === "single" ? "wide" : "narrow") : false}
      />
    );
  };

  const bakedNight = !VECTOR_SCENES[sceneName] && backgrounds.includes(backgroundKey(sceneName, night));
  // 3D scenes light their own night, so they only need a touch of darkening to sit the characters in it
  const overlay = threeScenes.includes(sceneName) ? 0.12 : NIGHT_OVERLAY[sceneName] ?? 0.3;
  const nightOverlay = night && !bakedNight && (
    <AbsoluteFill style={{
      background: `radial-gradient(ellipse at 50% 60%, rgba(30,40,90,${overlay * 0.6}) 0%, rgba(8,10,30,${Math.min(0.9, overlay * 1.5)}) 100%)`,
      mixBlendMode: "multiply",
    }} />
  );

  const hiderUnder = Object.entries(line.positions || {}).find(([w, ps]) => String(ps).startsWith("under") && w !== actorOf(line));
  let stage;
  if (world3d) {
    // the whole stage in 3D (remotion/world): set, cast and camera from the script
    stage = (
      <AbsoluteFill style={(() => {
        const w = whipAt(lines, t);
        return { filter: `saturate(1.1) contrast(1.05)${w.blur > 0.2 ? ` blur(${w.blur.toFixed(1)}px)` : ""}`, transform: `scale(${w.zoom})` };
      })()}>
        <World3D lines={lines} scene={scene} frame={frame} fps={fps} looks={looks} mouth={mouth} />
      </AbsoluteFill>
    );
  } else if (line.act?.bend && hiderUnder && cast.includes(actorOf(line))) {
    // "something started bending down to look underneath": its face appears at the edge of the bed
    stage = (
      <PeekShot t={t - line.start} night={night}>
        {renderCharacter(actorOf(line), cast.indexOf(actorOf(line)), 0, "peek")}
      </PeekShot>
    );
  } else if (line.inCar && line.speaker !== "CARD") {
    // Driving: side view of the car on the road, the people inside seen through the windows
    const seats = cast.slice(0, 2).map((who, k) => (
      <div key={who} style={{ position: "absolute", left: (k === 0 ? 745 : 480) - 200 * 0.9, top: 790 - 150 * 0.9, width: 360, height: 810 }}>
        {renderCharacter(who, k, 0, "carseat")}
      </div>
    ));
    stage = <CarShot frame={frame} night={night} seats={seats} />;
  } else if (line.feet && line.speaker !== "CARD") {
    // "Two feet stopped beside the bed": a close-up of the feet, seen from where the hero hides
    stage = <FeetShot feet={line.feet} look={looks?.[line.feet.of] || null} who={line.feet.of} t={t - line.start} frame={frame} night={night} />;
  } else if (shot === "single") {
    // The speaker alone, bigger, with the background panned to suggest the camera turned to face them
    const actor = actorOf(line);
    const i = cast.indexOf(actor);
    const left = facesLeft(actor, i);
    // Knees-up framing: head around 45% down the screen, legs run off the bottom (seated: same head height)
    const S = 2.0;
    const w = 400 * S;
    // Walking in close-up: "in" walks into frame from behind, "out" walks off ahead,
    // "pace" is a tracking shot - they walk while the place slides past behind them
    const forward = left ? -1 : 1;
    let walkX = 0, walk = 0, track = 0, liftY = 0;
    if (actor === jumper) {
      // jumping: a crouch, then up and away in an arc / climbing: hand over hand up out of the shot
      if (moveKind === "jump") { const k = (moveT - 0.25) / 1.0; walkX = forward * 1100 * smooth(k); liftY = k > 0 && k < 1 ? -520 * Math.sin(Math.PI * k) : 0; }
      if (moveKind === "climb") { const k = moveT / Math.max(1.2, moveDur); liftY = -900 * smooth(k); walk = walkRamp(k); }
    }
    if (actor === mover && !jumper) {
      if (moveKind === "in") { const k = moveT / Math.min(1.4, moveDur * 0.7); walkX = -forward * 950 * (1 - smooth(k)); walk = walkRamp(k); }
      if (moveKind === "out") { const k = (moveT - 0.3) / 1.7; walkX = forward * 1000 * smooth(k); walk = k > 0 ? walkRamp(Math.min(k, 0.99)) : 0; }
      if (moveKind === "pace") { const k = moveT / moveDur; track = Math.min(230, moveT * (line.run ? 170 : 95)); walk = walkRamp(k); }
    }
    // Lying under a bed, crouching behind something...: frame the close-up on where the face is
    const posKind = String(line.positions?.[actor] || "").split(":")[0];
    const posHead = POSITION_HEAD[posKind] || null;
    const charLeft = posHead ? 540 - (left ? 400 - posHead[0] : posHead[0]) * S + walkX : 540 - w / 2 + (left ? 70 : -70) + walkX;
    const seatedHere1 = (line.seated || []).includes(actor);
    // A shorter (child) character: raise them so the face stays where a close-up puts faces
    const sizeK = looks?.[actor]?.size || 1;
    const charTop = posHead ? posHead[2] - posHead[1] * S : 860 - 150 * S - (seatedHere1 ? 150 * S : 0) - (858 - 230) * (1 - sizeK) * S;
    stage = (
      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px) scale(${z})`, transformOrigin: "50% 45%" }}>
        <AbsoluteFill style={{ transform: `translateX(${(left ? -110 : 110) - forward * track}px) scale(1.25)`, transformOrigin: "50% 50%" }}>
          <Background scene={sceneName} frame={frame} night={night} images={backgrounds} details={line.details || []} threeScenes={threeScenes} />
          <DoorOverlay door={line.door} t={t - line.start} night={night} />
        </AbsoluteFill>
        <div style={{
          position: "absolute", left: charLeft, top: charTop + liftY, width: w, height: 900 * S,
          transform: left ? "scaleX(-1)" : undefined, ...glitch(actor),
        }}>
          {renderCharacter(actor, i, walk)}
        </div>
        {/* foreground moves further than the background: depth */}
        <AbsoluteFill style={{ transform: `translateX(${(left ? -230 : 230) - forward * track * 1.8}px) scale(1.42)`, transformOrigin: "50% 60%" }}>
          <VectorFront scene={sceneName} frame={frame} night={night} details={line.details || []} />
        </AbsoluteFill>
        {nightOverlay}
      </AbsoluteFill>
    );
  } else {
    stage = (
      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px) scale(${z})`, transformOrigin: "50% 55%" }}>
        <Background scene={sceneName} frame={frame} night={night} images={backgrounds} details={line.details || []} threeScenes={threeScenes} />
        <DoorOverlay door={line.door} t={t - line.start} night={night} />
        {people.map((p, i) => {
          const before = prevPeople.find(q => q.who === p.who);
          // Newcomers on the edges walk in from their side; a newcomer in the middle fades in and
          // steps up into place (so they never walk across anyone). Everyone else slides to their new spot.
          const isNew = !before && !!prevRun;
          const middle = cast.length === 3 && i === 1;
          const startLeft = before ? before.left : isNew && !middle ? (i === 0 ? -p.w - 40 : 1080 + 40) : p.left;
          const rise = isNew && middle ? (1 - enter) * 120 : 0;
          const opacity = isNew && middle ? Math.min(1, enter * 1.4) : 1;
          const startW = before ? before.w : p.w;
          const pLeft = startLeft + (p.left - startLeft) * enter;
          const w = startW + (p.w - startW) * enter;
          const top = (before ? before.top : p.top) + (p.top - (before ? before.top : p.top)) * enter;
          const h = (before ? before.h : p.h) + (p.h - (before ? before.h : p.h)) * enter;
          const moving = !!prevRun && enter < 1 && Math.abs(p.left - startLeft) > 20;
          const fromSide = i < cast.length / 2 ? -1 : 1;
          const arriveX = arrive < 1 ? fromSide * 170 * (1 - smooth(arrive)) : 0;
          let walk = moving ? Math.min(1, (1 - enter) * 4) : arrive < 1 ? Math.min(1, (1 - arrive) * 3) : 0;
          // The script moves this person: walks in from their side, walks off, or steps forward
          let moveX = 0, flip = facesLeft(p.who, i);
          let moveY = 0;
          if (p.who === jumper) {
            const side = i < cast.length / 2 ? -1 : 1;
            if (moveKind === "jump") { const k = (moveT - 0.25) / 1.0; moveX = side * 900 * smooth(k); moveY = k > 0 && k < 1 ? -420 * Math.sin(Math.PI * k) : 0; flip = side < 0; }
            if (moveKind === "climb") { const k = moveT / Math.max(1.2, moveDur); moveY = -1000 * smooth(k); walk = walkRamp(k); }
          }
          // Two people meet: a hug brings both together, a grab / push sends the doer over to the other
          if (toucher && (p.who === toucher || p.who === touched)) {
            const a = people.find(q => q.who === toucher), b = people.find(q => q.who === touched);
            const gap = Math.abs(b.left - a.left) - (line.act.interact === "hug" ? 230 : 330);
            const dir = Math.sign(b.left - a.left);
            if (line.act.interact === "hug") moveX += (p.who === toucher ? dir : -dir) * Math.max(0, gap / 2) * touchK;
            else if (p.who === toucher) moveX += dir * Math.max(0, gap) * touchK;
            if (line.act.interact === "push" && p.who === touched) moveX += dir * 220 * smooth((t - line.start - 0.6) / 0.35);
            if (line.act.interact === "fight") moveX += (p.who === toucher ? dir : -dir) * Math.max(0, gap / 2) * touchK + Math.sin(frame * 1.4) * 14;
            walk = Math.max(walk, touchK > 0.05 && touchK < 0.95 ? 1 : 0);
          }
          if (p.who === mover && !jumper) {
            const side = i < cast.length / 2 ? -1 : 1;
            if (moveKind === "in") { const k = moveT / Math.min(1.5, moveDur * 0.7); moveX = side * 800 * (1 - smooth(k)); walk = Math.max(walk, walkRamp(k)); }
            if (moveKind === "out") { const k = (moveT - 0.3) / 1.8; moveX = side * 900 * smooth(k); if (k > 0 && k < 1) { walk = walkRamp(k); flip = side < 0; } }
            if (moveKind === "pace") { const k = moveT / 1.1; moveX = -side * 110 * smooth(k); walk = Math.max(walk, walkRamp(k)); }
          }
          return (
            <div key={p.who} style={{
              position: "absolute", left: pLeft + arriveX + moveX, top: top + rise + moveY, width: w, height: h, opacity,
              transform: flip ? "scaleX(-1)" : undefined, ...glitch(p.who),
            }}>
              {renderCharacter(p.who, i, walk)}
            </div>
          );
        })}
        <VectorFront scene={sceneName} frame={frame} night={night} details={line.details || []} />
        {toucher && line.act.interact === "fight" && touchK > 0.6 && (() => {
          const a = people.find(q => q.who === toucher), b = people.find(q => q.who === touched);
          return <FightCloud x={(a.head.x + b.head.x) / 2} y={a.head.y + 260} frame={frame} />;
        })()}
        {nightOverlay}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      {line.recap
        ? <AbsoluteFill style={{ filter: "sepia(0.6) saturate(0.75) contrast(0.95) brightness(0.92)" }}>{stage}</AbsoluteFill>
        : stage}
      {line.recap && <Flashback t={t - line.start} frame={frame} />}
      {/* the script changes the light: "the lights went out" / "the lights turned warm" */}
      {line.light === "dark" && <AbsoluteFill style={{ backgroundColor: "#03040a", opacity: Math.min(0.82, (t - line.start) / 0.15) * (0.9 + 0.1 * Math.sin(frame * 0.7)) }} />}
      {line.light === "warm" && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,200,110,0.35), rgba(255,140,40,0.2))", mixBlendMode: "screen", opacity: Math.min(1, (t - line.start) / 0.8) }} />}
      {blackout > 0 && <AbsoluteFill style={{ backgroundColor: `rgba(0,0,0,${blackout})` }} />}
      {line.chat && line.speaker !== "CARD" && <PhoneScreen chat={line.chat} t={t - line.start} />}
      {line.prop && line.speaker !== "CARD" && !(line.chat && ["phone", "envelope"].includes(line.prop))
        && !(line.door && line.prop === "door") && !(line.inCar && line.prop === "car") && !(world3d && line.prop === "car") && (() => {
        // Where the object pops up: beside the character in a close shot (on the side they face),
        // between the two people in a two-shot, above whoever the line is about in a three-shot
        const until = next ? next.start : line.end + 0.3;
        let x = 540, y = 900, size = 300;
        if (shot === "single") {
          const a = actorOf(line);
          x = facesLeft(a, cast.indexOf(a)) ? 260 : 820; y = 960; size = 330;
        } else if (cast.length === 1) {
          x = 880; size = 280;
        } else if (cast.length >= 3) {
          const p = people.find(q => q.who === actorOf(line)) || people[1];
          x = Math.min(900, Math.max(180, p.head.x)); y = 760; size = 240;
        }
        return <Prop name={line.prop} at={line.propAt ?? line.start} until={until} t={t} frame={frame} fps={fps} x={x} y={y} size={size} held={!!holdInfo} />;
      })()}
      <Captions lines={lines} t={t} frame={frame} fps={fps} words={world3d ? 2 : WORDS_PER_CAPTION} bottom={!!world3d} />
      {world3d && line.speaker !== "CARD" && !cardOn && t > hookEndOf(lines) && (() => {
        const em = line.emotion;
        const mark = em === "surprised" || em === "scared" || line.fx === "shake" ? "!" : (em === "worried" || em === "confused" || em === "dizzy" || /\?/.test(line.text || "")) ? "?" : null;
        if (!mark) return null;
        const pop = spring({ frame: Math.max(0, Math.round((t - line.start) * fps)), fps, config: { damping: 10, stiffness: 210 } });
        const bg = mark === "!" ? "#F6C945" : "#FFFFFF";
        return (
          <div style={{
            position: "absolute", top: 470, left: "50%",
            transform: `translate(-50%, 0) scale(${pop})`,
            width: 86, height: 86, borderRadius: "50%", backgroundColor: bg, border: "6px solid #241726",
            boxShadow: "0 8px 0 rgba(36,23,38,0.28)", display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: FONT, fontSize: 56, fontWeight: 900, color: "#241726",
          }}>
            {mark}
          </div>
        );
      })()}
      {line.speaker === "CARD" && t <= line.end + 0.3 && <TitleCard line={line} t={t} frame={frame} fps={fps} />}
      {world3d && (() => {
        // Showcase-style: the hook stomps in big, then a card pops for every year / number the narrator says
        const hookEnd = hookEndOf(lines);
        const visible = cards.filter(c => t >= c.at && t <= c.until && c.at > hookEnd);
        return (
          <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
            {hook && <HookTitle t={t} font={FONT} lines={hookLines(hook).lines} hot={hookLines(hook).hot} to={hookEnd} size={hookLines(hook).size} />}
            {visible.map((c, k) => c.kind === "year"
              ? <YearCard key={`${c.at}`} t={t} from={c.at} to={c.until} year={c.big} tag="YEAR" y={c.row ? 430 : 230} />
              : c.kind === "part"
              ? <YearCard key={`${c.at}`} t={t} from={c.at} to={c.until} year={c.top || c.big} sub={c.top ? c.big : ""} tag="STORY" tagColor="#3b82f6" y={230} />
              : c.kind === "story"
              ? <Stat key={`${c.at}`} t={t} from={c.at} to={c.until} top={c.top || "\u00a0"} big={c.big} color={c.danger ? "#e0241b" : "#16131f"} y={230} tilt={-2} />
              : <Stat key={`${c.at}`} t={t} from={c.at} to={c.until} top={c.top || " "} big={c.big} y={c.row ? 430 : 230} tilt={c.row ? -2 : 2} />)}
          </div>
        );
      })()}
      {hook && !world3d && line.speaker !== "CARD" && !(choiceLine && t >= choiceLine.start) && !(endCard && t >= endCard.start) && <HookBanner text={hook} frame={frame} fps={fps} />}
      {choiceLine && t >= choiceLine.start && (world3d
        ? <ChoiceCard3D line={choiceLine} t={t} />
        : <ChoiceCard line={choiceLine} t={t} frame={frame} fps={fps} />)}
      {endCard && !endCard.choice && <EndCard card={endCard} t={t} frame={frame} fps={fps} />}
      {world3d && <ProgressBar t={t} duration={durationInFrames / fps} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
}
