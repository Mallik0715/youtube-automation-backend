// Shared building blocks for the hand-directed showcase shorts: timing helpers, camera shots,
// word-synced captions and the pop-in card UI. Each video keeps its own world + direction.
import React from "react";

// ------------------------------------------------------------------ easing
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x) => { const k = clamp01(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const ramp = (t, a, b, f = smooth) => f(clamp01((t - a) / Math.max(1e-3, b - a)));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const backOut = (x) => { const k = clamp01(x), c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise1 = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 101) * 2 - 1, hash(i + 1 + seed * 101) * 2 - 1, u); };

// ------------------------------------------------------------------ narration timing
/** Wraps a timing file from scripts/showcase/tts.py */
export function makeTiming(TIMING, tail = 0.7) {
  const BEAT = Object.fromEntries(TIMING.beats.map((b) => [b.id, b]));
  const WORDS = TIMING.words;
  const W = (id, word, n = 0) => {
    const c = (s) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");
    let hits = WORDS.filter((w) => w.beat === id && c(w.text) === c(word));
    // edge-tts sometimes reports "In 1978" or "2-inch" as one boundary: match a part of it
    if (!hits[n]) hits = WORDS.filter((w) => w.beat === id && w.text.split(/\s+/).some((p) => c(p) === c(word)));
    if (!hits[n]) throw new Error(`word ${word} not in beat ${id}`);
    return hits[n].start;
  };
  return { DURATION: TIMING.duration + tail, BEAT, WORDS, W };
}

// ------------------------------------------------------------------ shots + camera
/**
 * shots: [{from, fov, a:{pos,look}, b:{pos,look}} | {from, fov, orbit:{center,r,h,a0,a1}, look}]
 * optional: shake:[from,to], follow:(t)=>[dx,dy,dz] added to pos+look (tracking shots)
 */
export function makeCamera(shots, duration) {
  const shotAt = (t) => {
    let i = 0;
    while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
    const s = shots[i];
    const end = i + 1 < shots.length ? shots[i + 1].from : duration;
    return { shot: s, index: i, k: (t - s.from) / (end - s.from), start: s.from, end };
  };
  const cameraAt = (t) => {
    const { shot: s, k } = shotAt(t);
    const e = easeInOut(k * 0.85 + 0.075);
    let pos, look;
    if (s.orbit) {
      const o = s.orbit, a = lerp(o.a0, o.a1, smooth(k));
      pos = [o.center[0] + Math.sin(a) * o.r, o.h, o.center[2] + Math.cos(a) * o.r];
      look = s.look;
    } else {
      pos = lerp3(s.a.pos, s.b.pos, e);
      look = lerp3(s.a.look, s.b.look, e);
    }
    if (s.follow) {
      const f = s.follow(t);
      pos = [pos[0] + f[0], pos[1] + f[1], pos[2] + f[2]];
      look = [look[0] + f[0], look[1] + f[1], look[2] + f[2]];
    }
    const d = 0.06;
    pos = [pos[0] + noise1(t * 0.6, 1) * d, pos[1] + noise1(t * 0.6, 2) * d, pos[2]];
    if (s.shake) {
      const amp = ramp(t, s.shake[0], s.shake[0] + 0.25) * (1 - ramp(t, s.shake[1] - 0.2, s.shake[1])) * (s.shakeAmp || 0.22);
      look = [look[0] + noise1(t * 22, 3) * amp * 2, look[1] + noise1(t * 22, 4) * amp * 2, look[2]];
      pos = [pos[0] + noise1(t * 25, 5) * amp, pos[1] + noise1(t * 25, 6) * amp, pos[2]];
    }
    const punch = 1 - easeOut((t - s.from) / 0.45);
    return { pos, look, fov: s.fov * (1 + 0.035 * punch), shot: s };
  };
  return { shotAt, cameraAt };
}

// ------------------------------------------------------------------ captions
const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE = { hundred: 100, thousand: 1000, million: 1e6 };
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");
const numWord = (s) => {
  const c = clean(s);
  if (c in SMALL || c in SCALE) return true;
  const [a, b] = c.split("-");
  return !!(b && a in SMALL && b in SMALL);
};
function numValue(words) {
  let total = 0, cur = 0;
  for (const w of words) {
    const c = clean(w);
    if (c === "and") continue;
    if (c in SCALE) {
      cur = (cur || 1) * SCALE[c];
      if (SCALE[c] >= 1000) { total += cur; cur = 0; }
    } else if (c.includes("-")) {
      const [a, b] = c.split("-");
      cur += SMALL[a] + SMALL[b];
    } else cur += SMALL[c];
  }
  return total + cur;
}

/** Turns spoken number words into numerals ("four thousand eight hundred" -> "4,800") */
export function numberize(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!numWord(w.text) && !(clean(w.text) === "a" && words[i + 1] && clean(words[i + 1].text) in SCALE)) {
      out.push(w);
      continue;
    }
    let j = i;
    const group = [];
    while (j < words.length && words[j].beat === w.beat) {
      const c = clean(words[j].text);
      if (numWord(words[j].text) || (j === i && c === "a")) group.push(words[j++]);
      else if (c === "and" && words[j + 1] && numWord(words[j + 1].text) && group.length) group.push(words[j++]);
      else break;
    }
    const value = numValue(group.map((g) => (clean(g.text) === "a" ? "one" : g.text)));
    if (group.length === 1 && value < 10) {
      out.push(w);
      continue;
    }
    const tail = /[.,!?]$/.test(group[group.length - 1].text) ? group[group.length - 1].text.slice(-1) : "";
    out.push({ ...w, text: value.toLocaleString("en-US") + tail, end: group[group.length - 1].end });
    i = j - 1;
  }
  return out;
}

export function makeChunks(WORDS, duration) {
  const ws = numberize(WORDS);
  const out = [];
  let cur = null;
  for (const w of ws) {
    const long = w.text.length >= 9;
    if (!cur || cur.words.length >= 2 || cur.beat !== w.beat || w.start - cur.end > 0.28 || long || cur.long) {
      cur = { words: [], beat: w.beat, start: w.start, end: w.end, long };
      out.push(cur);
    }
    cur.words.push(w);
    cur.end = w.end;
  }
  out.forEach((c, i) => {
    const next = out[i + 1];
    c.until = next && next.beat === c.beat ? next.start : Math.min(c.end + 0.35, next ? next.start : duration);
  });
  return out;
}

export const INK = "#16131f";
export const YEL = "#ffd60a";

export function Captions({ t, font, chunks, hot, top = 1180 }) {
  const c = chunks.find((x) => t >= x.start - 0.03 && t < x.until);
  if (!c) return null;
  const k = clamp01((t - c.start + 0.03) / 0.16);
  const s = lerp(0.72, 1, backOut(k));
  return (
    <div style={{ position: "absolute", top, left: 40, right: 40, display: "flex", justifyContent: "center", transform: `scale(${s})`, opacity: Math.min(1, k * 2.5) }}>
      <div style={{ fontFamily: font, fontWeight: 900, fontSize: 104, lineHeight: 1.05, textAlign: "center", letterSpacing: -1 }}>
        {c.words.map((w, i) => {
          const isHot = hot.has(clean(w.text)) || /^[0-9,.]+s?$/.test(w.text.replace(/[.,!?]$/, ""));
          const pop = 1 + 0.12 * Math.max(0, 1 - Math.abs(t - w.start - 0.06) / 0.14);
          return (
            <span key={i} style={{
              color: isHot ? YEL : "#ffffff",
              WebkitTextStroke: `16px ${INK}`,
              paintOrder: "stroke fill",
              textShadow: "0 10px 0 rgba(0,0,0,0.35)",
              opacity: t >= w.start - 0.02 ? 1 : 0.55,
              marginRight: i < c.words.length - 1 ? 34 : 0,
              display: "inline-block",
              transform: `scale(${pop}) rotate(${(pop - 1) * (i % 2 ? 12 : -12)}deg)`,
            }}>{w.text.replace(/[.!?]$/, "").replace(/,$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ cards
export function Card({ t, from, to, x, y, children, anchor = "center", tilt = 0, style }) {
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

export const box = {
  background: "#ffffff",
  border: `7px solid ${INK}`,
  borderRadius: 34,
  boxShadow: `0 12px 0 ${INK}`,
  padding: "18px 34px",
  color: INK,
};

export function YearCard({ t, from, to, year, sub, x = 540, y = 210, tag = "YEAR", tagColor = "#ff4d3a" }) {
  return (
    <Card t={t} from={from} to={to} x={x} y={y} tilt={-2}>
      <div style={{ ...box, display: "flex", alignItems: "center", gap: 22, padding: "14px 34px 14px 20px" }}>
        <div style={{ background: tagColor, color: "#fff", borderRadius: 20, padding: "6px 16px", fontSize: 34, fontWeight: 900, letterSpacing: 2 }}>{tag}</div>
        <div>
          <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 0.95, letterSpacing: -2, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{year}</div>
          {sub && <div style={{ fontSize: 30, fontWeight: 800, color: "#6b6575", letterSpacing: 1, whiteSpace: "nowrap" }}>{sub}</div>}
        </div>
      </div>
    </Card>
  );
}

export function Stat({ t, from, to, x = 540, y = 210, top, big, color = INK, icon = null, tilt = 2 }) {
  return (
    <Card t={t} from={from} to={to} x={x} y={y} tilt={tilt}>
      <div style={{ ...box, display: "flex", alignItems: "center", gap: 20 }}>
        {icon}
        <div>
          <div style={{ fontSize: 30, fontWeight: 900, color: "#6b6575", letterSpacing: 3, whiteSpace: "nowrap" }}>{top}</div>
          <div style={{ fontSize: 66, fontWeight: 900, lineHeight: 1, color, letterSpacing: -1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{big}</div>
        </div>
      </div>
    </Card>
  );
}

export function Sticker({ t, from, to, x, y, glyph, bg = YEL }) {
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

export const Check = () => (
  <div style={{ width: 92, height: 92, borderRadius: 46, background: "#22c55e", border: `6px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width="54" height="54" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>
);

/** Big two-line hook title; words listed in `hot` are yellow */
export function HookTitle({ t, font, lines, hot = [], to, top = 150, size = 98 }) {
  if (t > to) return null;
  const k = backOut(clamp01((t - 0.05) / 0.35));
  const out = 1 - easeOut(clamp01((t - (to - 0.25)) / 0.25));
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontFamily: font, fontWeight: 900, fontSize: size, lineHeight: 1.08, transform: `scale(${k * out})` }}>
      {lines.map((ws, li) => {
        const kk = backOut(clamp01((t - 0.05 - li * 0.25) / 0.3));
        return (
          <React.Fragment key={li}>
            <div style={{ transform: `scale(${kk})`, display: "inline-block" }}>
              {ws.map((w, i) => (
                <span key={i} style={{ color: hot.includes(w) ? YEL : "#fff", WebkitTextStroke: `16px ${INK}`, paintOrder: "stroke fill", marginRight: 22, textShadow: "0 9px 0 rgba(0,0,0,0.35)" }}>{w}</span>
              ))}
            </div>
            <br />
          </React.Fragment>
        );
      })}
    </div>
  );
}

export function Frame({ t, duration }) {
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,10,30,0.38) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0) 86%)" }} />
    </>
  );
}

export function ProgressBar({ t, duration }) {
  return <div style={{ position: "absolute", left: 0, top: 0, height: 12, width: `${(t / duration) * 100}%`, background: YEL, boxShadow: `0 3px 0 ${INK}` }} />;
}
