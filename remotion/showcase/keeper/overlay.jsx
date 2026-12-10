// 2D layer for "The Last Keeper": captions, hook title, night/clock/countdown cards, A/B choice.
import React from "react";
import { AbsoluteFill } from "remotion";
import { makeChunks, Captions, box, YearCard, Stat, Sticker, HookTitle, Frame, ProgressBar, INK, YEL, clamp01, backOut, easeOut } from "../common/kit";
import { WORDS, BEAT, KEY, DURATION, skyAt } from "./timeline";

const HOT = new Set(["dark", "rocks", "thirty", "storm", "decade", "midnight", "dies", "flickers", "light", "black", "fishing", "boat", "drifting",
  "dead", "down", "bulb", "top", "steps", "rowboat", "five", "minutes"]);
const CHUNKS = makeChunks(WORDS, DURATION);

const X = () => (
  <div style={{ width: 92, height: 92, borderRadius: 46, background: "#e0241b", border: `6px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width="50" height="50" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
  </div>
);
const Clock = () => (
  <svg width="92" height="92" viewBox="0 0 92 92">
    <circle cx="46" cy="46" r="38" fill="#fff" stroke={INK} strokeWidth="7" />
    <path d="M46 46 V18" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M46 46 V22" stroke="#e0241b" strokeWidth="4" strokeLinecap="round" transform="rotate(-6 46 46)" />
    <circle cx="46" cy="46" r="5" fill={INK} />
  </svg>
);

function Countdown({ t, from, to }) {
  if (t < from || t > to) return null;
  const left = Math.max(0, 300 - Math.floor((t - from) * 7)); // ticks visibly fast: tension, not real time
  const k = backOut(clamp01((t - from) / 0.3));
  const beat = 1 + 0.06 * Math.max(0, Math.sin((t - from) * Math.PI * 2.4));
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, "0");
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ ...box, background: "#16131f", color: "#ff4d3a", borderColor: "#ff4d3a", boxShadow: "0 12px 0 #7a1410", fontSize: 150, fontWeight: 900, padding: "6px 46px", transform: `scale(${k * beat})`, fontVariantNumeric: "tabular-nums", letterSpacing: 2 }}>
        {mm}:{ss}
      </div>
    </div>
  );
}

function Choice({ t, font }) {
  if (t < BEAT.cta.start) return null;
  const a = backOut(clamp01((t - KEY.a + 0.05) / 0.3));
  const b = backOut(clamp01((t - KEY.b + 0.05) / 0.3));
  const q = backOut(clamp01((t - KEY.what + 0.05) / 0.35));
  const pulse = 1 + Math.sin(t * 8) * 0.025;
  const opt = (letter, text, bg, k, active) => (
    <div style={{ ...box, display: "flex", alignItems: "center", gap: 22, padding: "16px 30px", transform: `scale(${k * (active ? pulse * 1.04 : 1)})`, opacity: k > 0 ? 1 : 0, width: 860, boxSizing: "border-box" }}>
      <div style={{ width: 96, height: 96, borderRadius: 24, background: bg, border: `6px solid ${INK}`, color: "#fff", fontSize: 70, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", WebkitTextStroke: `3px ${INK}` }}>{letter}</div>
      <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.05 }}>{text}</div>
    </div>
  );
  const onA = t >= KEY.a && t < KEY.b, onB = t >= KEY.b && t < KEY.what;
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, fontFamily: font }}>
      {opt("A", "Climb the stairs & fix the light", "#f59e0b", a, onA)}
      {opt("B", "Row out to the boat", "#3b82f6", b, onB)}
      <div style={{ ...box, background: YEL, fontSize: 62, fontWeight: 900, padding: "14px 40px", transform: `scale(${q}) rotate(-2deg)`, opacity: q > 0 ? 1 : 0 }}>What would you do?</div>
    </div>
  );
}

export function Overlay({ t, font }) {
  const b = BEAT;
  const flash = skyAt(t).flash;
  const black = t >= KEY.dies - 0.05 && t < KEY.dies + 0.25 ? 1 - easeOut((t - KEY.dies + 0.05) / 0.3) : 0;
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      <Frame />
      {flash > 0 && <AbsoluteFill style={{ background: "#eef3ff", opacity: flash * 0.5 }} />}
      {black > 0 && <AbsoluteFill style={{ background: "#000", opacity: black * 0.85 }} />}

      <HookTitle t={t} font={font} lines={[["THE", "LIGHT", "JUST"], ["WENT", "DARK"]]} hot={["DARK"]} to={b.keeper.start - 0.1} size={92} />

      <YearCard t={t} from={b.keeper.start} to={b.storm.start - 0.05} tag="NIGHT" tagColor="#3b82f6" year="1" sub="THE LAST KEEPER" />
      <Stat t={t} from={W9(t)} to={b.storm.start - 0.05} y={430} top="KEEPER FOR" big="30 YEARS" tilt={-2} />
      <Stat t={t} from={b.storm.start + 0.6} to={b.dies.start - 0.05} top="TONIGHT" big="WORST STORM" color="#e0241b" />
      <Stat t={t} from={b.dies.start + 0.1} to={KEY.dies + 0.6} top="TIME" big="12:00 AM" icon={<Clock />} tilt={-2} />
      <Sticker t={t} from={KEY.sees} to={b.sees.end + 0.1} x={820} y={640} glyph="!" bg="#ff4d3a" />
      <Stat t={t} from={KEY.radio - 0.1} to={b.dead.end + 0.05} top="RADIO" big="DEAD" icon={<X />} color="#e0241b" />
      <Stat t={t} from={KEY.phone - 0.1} to={b.dead.end + 0.05} y={430} top="PHONE LINE" big="DOWN" icon={<X />} color="#e0241b" tilt={-2} />
      <Stat t={t} from={KEY.steps - 0.2} to={b.stairs.end + 0.05} y={430} top="TO THE TOP" big="200 STEPS" color="#c08a00" tilt={-2} />
      <Countdown t={t} from={KEY.five - 0.15} to={b.cta.start - 0.05} />

      <Choice t={t} font={font} />
      <Captions t={t} font={font} chunks={CHUNKS} hot={HOT} />
      <ProgressBar t={t} duration={DURATION} />
    </AbsoluteFill>
  );
}

// "thirty years" card lands on the word
const THIRTY = WORDS.find((w) => w.beat === "keeper" && w.text.toLowerCase().startsWith("thirty"));
function W9() { return THIRTY ? THIRTY.start - 0.1 : BEAT.keeper.start + 2; }
