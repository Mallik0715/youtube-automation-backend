// Shared 2D overlay for the single-folder showcase shorts: hook title, a declarative list of cards,
// the two-button CTA, captions and the progress bar.
import React from "react";
import { AbsoluteFill } from "remotion";
import { makeChunks, Captions, box, YearCard, Stat, Sticker, Check, HookTitle, Frame, ProgressBar, INK, clamp01, backOut } from "./kit";

export { Check };

/** question box + two answer buttons; a/b: {text, at (seconds), color} */
export function CTA({ t, font, from, q, accent = "#2b82e4", a, b, top = 200 }) {
  if (t < from) return null;
  const k = backOut(clamp01((t - from) / 0.4));
  const ka = backOut(clamp01((t - a.at + 0.05) / 0.3));
  const kb = backOut(clamp01((t - b.at + 0.05) / 0.3));
  const pulse = 1 + Math.sin(t * 8) * 0.03;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, fontFamily: font }}>
      <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 70, fontWeight: 900, padding: "22px 44px", textAlign: "center", lineHeight: 1.05, maxWidth: 920 }}>
        {q[0]}<br /><span style={{ color: accent }}>{q[1]}</span>
      </div>
      <div style={{ display: "flex", gap: 30 }}>
        <div style={{ ...box, background: a.color || "#22c55e", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${ka * pulse})`, WebkitTextStroke: `3px ${INK}` }}>{a.text}</div>
        <div style={{ ...box, background: b.color || "#ff4d3a", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${kb * pulse})`, WebkitTextStroke: `3px ${INK}` }}>{b.text}</div>
      </div>
    </div>
  );
}

/**
 * cards: [{kind:"year"|"stat"|"sticker", from, to, ...props}] (y defaults: first card 210, second simultaneous one 430)
 */
export function Cards({ t, list }) {
  return list.map((c, i) => {
    const { kind, ...p } = c;
    if (kind === "year") return <YearCard key={i} t={t} {...p} />;
    if (kind === "sticker") return <Sticker key={i} t={t} x={850} y={700} glyph="!" bg="#ff4d3a" {...p} />;
    return <Stat key={i} t={t} {...p} />;
  });
}

/** whole overlay from data */
export function makeOverlay({ WORDS, DURATION, hot, hook, cards, cta, extra = null }) {
  const CHUNKS = makeChunks(WORDS, DURATION);
  const HOT = new Set(hot);
  return function Overlay({ t, font }) {
    return (
      <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
        <Frame />
        {hook && <HookTitle t={t} font={font} {...hook} />}
        <Cards t={t} list={cards} />
        {extra && extra({ t, font })}
        {cta && <CTA t={t} font={font} {...cta} />}
        <Captions t={t} font={font} chunks={CHUNKS} hot={HOT} />
        <ProgressBar t={t} duration={DURATION} />
      </AbsoluteFill>
    );
  };
}

// small inline icons for stat cards
export const Icon = {
  warn: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M42 8 L78 74 H6 Z" fill="#ffd60a" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><rect x="38" y="30" width="8" height="24" rx="3" fill={INK} /><circle cx="42" cy="63" r="5" fill={INK} /></svg>
  ),
  cross: () => (
    <div style={{ width: 92, height: 92, borderRadius: 46, background: "#ff4d3a", border: `6px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="50" height="50" viewBox="0 0 24 24"><path d="M5 5 L19 19 M19 5 L5 19" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
    </div>
  ),
  clock: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" fill="#fff" stroke={INK} strokeWidth="6" /><path d="M42 20 V42 L58 52" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" /></svg>
  ),
  wind: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M8 30 H54 a10 10 0 1 0 -10 -10 M8 46 H66 a10 10 0 1 1 -10 10 M8 62 H38" stroke="#2b82e4" strokeWidth="7" strokeLinecap="round" fill="none" /></svg>
  ),
  drop: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M42 8 C 30 30, 16 44, 16 56 a26 26 0 0 0 52 0 C 68 44, 54 30, 42 8 Z" fill="#3b9cff" stroke={INK} strokeWidth="6" /></svg>
  ),
  fire: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M42 6 C 50 24, 68 32, 66 54 a24 24 0 0 1 -48 0 C 18 40, 30 34, 32 20 C 38 30, 42 30, 42 6 Z" fill="#ff7a1a" stroke={INK} strokeWidth="6" strokeLinejoin="round" /></svg>
  ),
  snow: () => (
    <svg width="84" height="84" viewBox="0 0 84 84">{[0, 60, 120].map((r) => <path key={r} d="M42 10 V74" stroke="#3b9cff" strokeWidth="7" strokeLinecap="round" transform={`rotate(${r} 42 42)`} />)}</svg>
  ),
  kettle: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M18 34 H62 L66 72 H14 Z" fill="#e5e7eb" stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M28 34 a14 12 0 0 1 28 0" fill="none" stroke={INK} strokeWidth="6" /><path d="M62 44 L78 34" stroke={INK} strokeWidth="6" strokeLinecap="round" /><path d="M30 22 q4 -8 0 -14 M44 22 q4 -8 0 -14" stroke="#9ca3af" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
  ),
  eye: () => (
    <svg width="84" height="84" viewBox="0 0 84 84"><path d="M6 42 C 22 18, 62 18, 78 42 C 62 66, 22 66, 6 42 Z" fill="#fff" stroke={INK} strokeWidth="6" /><circle cx="42" cy="42" r="12" fill={INK} /></svg>
  ),
};
