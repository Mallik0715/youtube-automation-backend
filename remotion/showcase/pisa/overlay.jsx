// 2D layer over the 3D world: word-synced captions, hook title, year / angle / stat cards, stickers, CTA.
import React from "react";
import { AbsoluteFill } from "remotion";
import { WORDS, BEAT, KEY, DURATION, W, leanAt, clamp01, ramp, easeOut, backOut, lerp } from "./timeline";

const INK = "#16131f";
const YEL = "#ffd60a";

// ------------------------------------------------------------------ captions
const HOT = new Set(["collapsed", "centuries", "digging", "underneath", "1173", "soft", "wet", "clay", "third", "sink", "war", "100", "pause", "saved",
  "harden", "taller", "curved", "banana", "1990", "five", "half", "degrees", "shut", "hundreds", "tonnes", "lead", "drilled", "soil", "45", "straighter",
  "stable", "200", "climb", "yes", "no"]);

const CHUNKS = (() => {
  const ws = [];
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i], nx = WORDS[i + 1];
    let text = w.text;
    if ((text === "a" || text === "two") && nx && nx.text === "hundred" && nx.beat === w.beat) {
      ws.push({ ...w, text: text === "a" ? "100" : "200", end: nx.end });
      i++;
      continue;
    }
    if (text === "forty-five") text = "45";
    ws.push({ ...w, text });
  }
  const out = [];
  let cur = null;
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    const long = w.text.length >= 9;
    if (!cur || cur.words.length >= 2 || cur.beat !== w.beat || w.start - cur.end > 0.28 || long || cur.long) {
      cur = { words: [], beat: w.beat, start: w.start, end: w.end, long };
      out.push(cur);
    }
    cur.words.push(w);
    cur.end = w.end;
  }
  // each chunk stays up until the next one (or briefly after its beat ends)
  out.forEach((c, i) => {
    const next = out[i + 1];
    c.until = next && next.beat === c.beat ? next.start : Math.min(c.end + 0.35, next ? next.start : DURATION);
  });
  return out;
})();

function Captions({ t, font }) {
  const c = CHUNKS.find((x) => t >= x.start - 0.03 && t < x.until);
  if (!c) return null;
  const k = clamp01((t - c.start + 0.03) / 0.16);
  const s = lerp(0.72, 1, backOut(k));
  return (
    <div style={{ position: "absolute", top: 1180, left: 40, right: 40, display: "flex", justifyContent: "center", transform: `scale(${s})`, opacity: Math.min(1, k * 2.5) }}>
      <div style={{ fontFamily: font, fontWeight: 900, fontSize: 104, lineHeight: 1.05, textAlign: "center", letterSpacing: -1 }}>
        {c.words.map((w, i) => {
          const clean = w.text.toLowerCase().replace(/[^a-z0-9-]/g, "");
          const hot = HOT.has(clean);
          const spoken = t >= w.start - 0.02;
          return (
            <span key={i} style={{
              color: hot ? YEL : "#ffffff",
              WebkitTextStroke: `16px ${INK}`,
              paintOrder: "stroke fill",
              textShadow: "0 10px 0 rgba(0,0,0,0.35)",
              opacity: spoken ? 1 : 0.55,
              marginRight: i < c.words.length - 1 ? 24 : 0,
              display: "inline-block",
            }}>{w.text.replace(/[.,!?]$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ generic animated card
function Card({ t, from, to, x, y, children, anchor = "center", tilt = 0, style }) {
  if (t < from || t > to) return null;
  const kin = backOut(clamp01((t - from) / 0.32));
  const kout = 1 - easeOut(clamp01((t - (to - 0.22)) / 0.22));
  const s = Math.max(0, kin * kout);
  const tx = anchor === "center" ? "-50%" : anchor === "right" ? "-100%" : "0%";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${tx}, 0) scale(${s}) rotate(${tilt * (1 - kin) * 2 + tilt}deg)`, transformOrigin: "50% 50%", ...style }}>
      {children}
    </div>
  );
}

const box = {
  background: "#ffffff",
  border: `7px solid ${INK}`,
  borderRadius: 34,
  boxShadow: `0 12px 0 ${INK}`,
  padding: "18px 34px",
  color: INK,
};

function YearCard({ t, from, to, year, sub, x = 540, y = 210 }) {
  return (
    <Card t={t} from={from} to={to} x={x} y={y} tilt={-2}>
      <div style={{ ...box, display: "flex", alignItems: "center", gap: 22, padding: "14px 34px 14px 20px" }}>
        <div style={{ background: "#ff4d3a", color: "#fff", borderRadius: 20, padding: "6px 16px", fontSize: 34, fontWeight: 900, letterSpacing: 2 }}>YEAR</div>
        <div>
          <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 0.95, letterSpacing: -2, fontVariantNumeric: "tabular-nums" }}>{year}</div>
          {sub && <div style={{ fontSize: 30, fontWeight: 800, color: "#6b6575", letterSpacing: 1 }}>{sub}</div>}
        </div>
      </div>
    </Card>
  );
}

function Gauge({ t, from, to, x = 250, y = 200, label = "LEAN" }) {
  const lean = leanAt(t);
  const a = (-90 + lean * 9) * (Math.PI / 180); // exaggerated needle so 5.5 reads clearly
  return (
    <Card t={t} from={from} to={to} x={x} y={y}>
      <div style={{ ...box, padding: "18px 26px 14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <svg width="230" height="128" viewBox="0 0 230 128">
          <path d="M 15 118 A 100 100 0 0 1 215 118" fill="none" stroke="#e8e3ee" strokeWidth="22" />
          <path d="M 15 118 A 100 100 0 0 1 215 118" fill="none" stroke="#ff4d3a" strokeWidth="22" strokeDasharray={`${(lean / 20) * 314} 400`} />
          <line x1="115" y1="118" x2="115" y2="12" stroke="#b8b2c2" strokeWidth="4" strokeDasharray="8 8" />
          <line x1="115" y1="118" x2={115 + Math.cos(a) * 98} y2={118 + Math.sin(a) * 98} stroke={INK} strokeWidth="9" strokeLinecap="round" />
          <circle cx="115" cy="118" r="12" fill={INK} />
        </svg>
        <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{lean.toFixed(1)}°</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: "#6b6575", letterSpacing: 3 }}>{label}</div>
      </div>
    </Card>
  );
}

function Stat({ t, from, to, x = 540, y = 210, top, big, color = INK, icon = null, tilt = 2 }) {
  return (
    <Card t={t} from={from} to={to} x={x} y={y} tilt={tilt}>
      <div style={{ ...box, display: "flex", alignItems: "center", gap: 20 }}>
        {icon}
        <div>
          <div style={{ fontSize: 30, fontWeight: 900, color: "#6b6575", letterSpacing: 3 }}>{top}</div>
          <div style={{ fontSize: 66, fontWeight: 900, lineHeight: 1, color, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>{big}</div>
        </div>
      </div>
    </Card>
  );
}

function Sticker({ t, from, to, x, y, glyph, bg = YEL }) {
  if (t < from || t > to) return null;
  const k = backOut(clamp01((t - from) / 0.28));
  const bob = Math.sin((t - from) * 7) * 6;
  return (
    <div style={{ position: "absolute", left: x - 62, top: y - 62 + bob, width: 124, height: 124, borderRadius: 62, background: bg, border: `7px solid ${INK}`,
      boxShadow: `0 8px 0 ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84, fontWeight: 900, color: INK, transform: `scale(${k})` }}>
      {glyph}
    </div>
  );
}

const Check = () => (
  <div style={{ width: 92, height: 92, borderRadius: 46, background: "#22c55e", border: `6px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width="54" height="54" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>
);
const Banana = () => (
  <svg width="120" height="100" viewBox="0 0 120 100">
    <path d="M14 20 C 20 70, 70 92, 110 70 C 92 74, 50 70, 30 22 Z" fill="#ffd60a" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M14 20 L 10 10 L 20 14" fill="#6b4b2a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);
const Weight = () => (
  <svg width="96" height="96" viewBox="0 0 96 96">
    <circle cx="48" cy="22" r="11" fill="none" stroke={INK} strokeWidth="7" />
    <path d="M22 34 H74 L86 86 H10 Z" fill="#59606b" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <text x="48" y="72" textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff" fontFamily="Montserrat">Pb</text>
  </svg>
);
const Drill = () => (
  <svg width="96" height="96" viewBox="0 0 96 96">
    <rect x="10" y="14" width="40" height="30" rx="6" fill="#f6b91a" stroke={INK} strokeWidth="6" />
    <path d="M50 22 H70 L86 29 L70 36 H50 Z" fill="#a9b2bc" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <rect x="22" y="44" width="16" height="36" rx="5" fill="#3b3f4a" stroke={INK} strokeWidth="5" />
  </svg>
);
const Hourglass = () => (
  <svg width="84" height="96" viewBox="0 0 84 96">
    <path d="M14 8 H70 M14 88 H70" stroke={INK} strokeWidth="8" strokeLinecap="round" />
    <path d="M20 10 C 20 36, 42 40, 42 48 C 42 56, 20 60, 20 86 H64 C 64 60, 42 56, 42 48 C 42 40, 64 36, 64 10 Z" fill="#fff" stroke={INK} strokeWidth="6" />
    <path d="M28 82 C 30 70, 42 64, 42 60 C 42 64, 54 70, 56 82 Z" fill="#f6b91a" />
  </svg>
);

// ------------------------------------------------------------------ hook + CTA
function Hook({ t, font }) {
  const to = BEAT.start.start - 0.1;
  if (t > to) return null;
  const k = backOut(clamp01((t - 0.05) / 0.35));
  const out = 1 - easeOut(clamp01((t - (to - 0.25)) / 0.25));
  const line = (txt, hot, d) => {
    const kk = backOut(clamp01((t - d) / 0.3));
    return (
      <div style={{ transform: `scale(${kk})`, display: "inline-block" }}>
        {txt.map((w, i) => (
          <span key={i} style={{ color: hot === i ? YEL : "#fff", WebkitTextStroke: `16px ${INK}`, paintOrder: "stroke fill", marginRight: 22, textShadow: "0 9px 0 rgba(0,0,0,0.35)" }}>{w}</span>
        ))}
      </div>
    );
  };
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: font, fontWeight: 900, fontSize: 98, lineHeight: 1.08, transform: `scale(${k * out})` }}>
      {line(["WHY", "PISA", "NEVER"], -1, 0.05)}
      <br />
      {line(["FELL", "OVER"], 0, 0.3)}
    </div>
  );
}

function CTA({ t, font }) {
  const from = BEAT.cta.start;
  if (t < from) return null;
  const k = backOut(clamp01((t - from) / 0.4));
  const yes = backOut(clamp01((t - W("cta", "yes") + 0.05) / 0.3));
  const no = backOut(clamp01((t - W("cta", "no") + 0.05) / 0.3));
  const pulse = 1 + Math.sin(t * 8) * 0.03;
  return (
    <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, fontFamily: font }}>
      <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 74, fontWeight: 900, padding: "22px 44px", textAlign: "center", lineHeight: 1.05 }}>
        Would you<br /><span style={{ color: "#ff4d3a" }}>climb it?</span>
      </div>
      <div style={{ display: "flex", gap: 36 }}>
        <div style={{ ...box, background: "#22c55e", color: "#fff", fontSize: 70, fontWeight: 900, padding: "12px 54px", transform: `scale(${yes * pulse})`, WebkitTextStroke: `3px ${INK}` }}>YES</div>
        <div style={{ ...box, background: "#ff4d3a", color: "#fff", fontSize: 70, fontWeight: 900, padding: "12px 62px", transform: `scale(${no * pulse})`, WebkitTextStroke: `3px ${INK}` }}>NO</div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ whole overlay
export function Overlay({ t, font }) {
  const b = BEAT;
  const warK = ramp(t, b.war.start + 0.2, b.war.end - 0.3, (x) => x);
  const soil = ramp(t, KEY.pulled - 0.4, b.drill.end, (x) => x);
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      {/* soft vignette + caption readability gradient */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,10,30,0.38) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0) 86%)" }} />

      <Hook t={t} font={font} />

      {/* dig: a question pops over the engineer */}
      <Sticker t={t} from={b.dig.start + 0.25} to={KEY.dig - 0.05} x={735} y={560} glyph="?" />

      <YearCard t={t} from={W("start", "1173") - 0.1} to={b.sink.start - 0.05} year="1173" sub="PISA · ITALY" />
      <YearCard t={t} from={b.sink.start} to={b.war.start - 0.05} year="1178" sub="3RD FLOOR" />
      <Sticker t={t} from={KEY.sinkWord - 0.1} to={b.sink.end + 0.1} x={820} y={640} glyph="!" bg="#ff4d3a" />

      <YearCard t={t} from={b.war.start} to={b.war.end} year={Math.round(lerp(1178, 1272, warK))} sub="WORK STOPPED" />
      <Card t={t} from={b.war.start + 0.2} to={b.war.end} x={540} y={430}><Hourglass /></Card>

      <Stat t={t} from={b.settle.start} to={b.settle.end + 0.05} top="THE PAUSE" big="SAVED IT" icon={<Check />} color="#16a34a" />

      <YearCard t={t} from={b.banana.start} to={KEY.so - 0.1} year="1272" sub="BUILDING RESTARTS" />
      <Stat t={t} from={KEY.so} to={b.banana.end + 0.05} top="IT'S ACTUALLY" big="CURVED" icon={<Banana />} color="#c08a00" tilt={-3} />

      <YearCard t={t} from={b.closed.start} to={b.lead.start - 0.05} year="1990" sub="TOWER CLOSED" x={700} y={200} />
      <Gauge t={t} from={b.closed.start + 0.15} to={b.lead.start - 0.05} x={230} y={190} />

      <Stat t={t} from={b.lead.start + 0.1} to={b.lead.end + 0.05} top="LEAD WEIGHTS" big="100s OF TONNES" icon={<Weight />} />

      <Stat t={t} from={b.drill.start + 0.1} to={b.drill.end + 0.05} top="SOIL REMOVED" big={`${Math.round(38 * soil)} m³`} icon={<Drill />} tilt={-2} />

      <Gauge t={t} from={b.back.start} to={b.stable.start - 0.05} x={250} y={190} />
      <Stat t={t} from={W("back", "about") - 0.1} to={b.stable.start - 0.05} x={700} y={215} top="STRAIGHTENED" big="≈45 cm" color="#16a34a" />

      <Stat t={t} from={b.stable.start + 0.1} to={b.stable.end + 0.05} top="STABLE FOR" big="200+ YEARS" icon={<Check />} color="#16a34a" />

      <CTA t={t} font={font} />

      <Captions t={t} font={font} />

      {/* retention progress bar */}
      <div style={{ position: "absolute", left: 0, top: 0, height: 12, width: `${(t / DURATION) * 100}%`, background: YEL, boxShadow: `0 3px 0 ${INK}` }} />
    </AbsoluteFill>
  );
}
