// 2D layer for the lighthouse short: captions, hook title, year/stat cards, CTA, lightning flash.
import React from "react";
import { AbsoluteFill } from "remotion";
import { makeChunks, Captions, Card, box, YearCard, Stat, Sticker, Check, HookTitle, Frame, ProgressBar, INK, clamp01, backOut, ramp, lerp } from "../common/kit";
import { WORDS, BEAT, KEY, DURATION, W, tripDay, skyAt } from "./timeline";

const HOT = new Set(["lighthouse", "fall", "ocean", "picked", "rolled", "sea", "storm", "beach", "waves", "base", "brick", "tons", "cut", "free",
  "steel", "beams", "hydraulic", "jacks", "lifted", "rails", "days", "piece", "safe", "moved"]);
const CHUNKS = makeChunks(WORDS, DURATION);

const Tower = () => (
  <svg width="70" height="96" viewBox="0 0 70 96">
    <path d="M24 86 L28 22 H42 L46 86 Z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M26 64 L44 46 L45 58 L26 76 Z M28 36 L42 24 L42.6 34 L27.5 46 Z" fill={INK} />
    <rect x="26" y="10" width="18" height="12" rx="3" fill="#ffd60a" stroke={INK} strokeWidth="5" />
    <path d="M18 88 H52" stroke={INK} strokeWidth="6" strokeLinecap="round" />
  </svg>
);
const Ruler = () => (
  <svg width="96" height="60" viewBox="0 0 96 60">
    <rect x="6" y="14" width="84" height="32" rx="6" fill="#ffd60a" stroke={INK} strokeWidth="5" />
    {[18, 30, 42, 54, 66, 78].map((x, i) => <path key={x} d={`M${x} 16 V${i % 2 ? 28 : 34}`} stroke={INK} strokeWidth="4" />)}
  </svg>
);

function CTA({ t, font }) {
  const from = BEAT.cta.start;
  if (t < from) return null;
  const k = backOut(clamp01((t - from) / 0.4));
  const a = backOut(clamp01((t - KEY.moved + 0.05) / 0.3));
  const b = backOut(clamp01((t - KEY.fall + 0.05) / 0.3));
  const pulse = 1 + Math.sin(t * 8) * 0.03;
  return (
    <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, fontFamily: font }}>
      <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 72, fontWeight: 900, padding: "22px 44px", textAlign: "center", lineHeight: 1.05 }}>
        Move it, or<br /><span style={{ color: "#ff4d3a" }}>let it fall?</span>
      </div>
      <div style={{ display: "flex", gap: 30 }}>
        <div style={{ ...box, background: "#22c55e", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${a * pulse})`, WebkitTextStroke: `3px ${INK}` }}>MOVE IT</div>
        <div style={{ ...box, background: "#ff4d3a", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${b * pulse})`, WebkitTextStroke: `3px ${INK}` }}>LET IT FALL</div>
      </div>
    </div>
  );
}

export function Overlay({ t, font }) {
  const b = BEAT;
  const stormK = ramp(t, b.erode.start + 0.2, b.erode.end, (x) => x);
  const tripK = ramp(t, b.trip.start + 0.3, b.trip.end - 0.2, (x) => x);
  const flash = skyAt(t).flash;
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      <Frame />
      {flash > 0 && <AbsoluteFill style={{ background: "#eef3ff", opacity: flash * 0.45 }} />}

      <HookTitle t={t} font={font} lines={[["THEY", "MOVED", "A"], ["WHOLE", "LIGHTHOUSE"]]} hot={["MOVED"]} to={b.built.start - 0.1} size={86} />
      <Sticker t={t} from={W("hook", "fall") - 0.1} to={b.move.start - 0.05} x={850} y={700} glyph="!" bg="#ff4d3a" />

      <YearCard t={t} from={W("built", "1870") - 0.1} to={b.erode.start - 0.05} year="1870" sub="NORTH CAROLINA, USA" />
      <Stat t={t} from={KEY.metres - 0.7} to={b.erode.start - 0.05} y={440} top="TO THE SEA" big="≈460 m" icon={<Ruler />} tilt={-2} />

      <YearCard t={t} from={b.erode.start} to={b.close.start - 0.05} year={Math.round(lerp(1870, 1990, stormK))} sub="STORM AFTER STORM" />
      <YearCard t={t} from={b.close.start} to={b.heavy.start - 0.05} year="1990s" sub="THE SEA IS AT THE DOOR" />
      <Sticker t={t} from={W("close", "waves") - 0.1} to={b.close.end + 0.1} x={850} y={640} glyph="!" bg="#ff4d3a" />

      <Stat t={t} from={KEY.sixty - 0.1} to={b.heavy.end + 0.05} top="HEIGHT" big="60 m" icon={<Tower />} />
      <Stat t={t} from={KEY.weighs - 0.1} to={b.heavy.end + 0.05} y={430} top="WEIGHT" big="4,800 TONS" tilt={-2} />

      <Stat t={t} from={b.cut.start + 0.1} to={b.cut.end + 0.05} top="STEP 1" big="CUT IT FREE" color="#e0461b" />
      <Stat t={t} from={b.lift.start + 0.1} to={b.lift.end + 0.05} top="STEP 2" big="JACK IT UP" color="#c08a00" tilt={-2} />
      <Stat t={t} from={b.rails.start + 0.1} to={b.rails.end + 0.05} top="STEP 3" big="ROLL IT" color="#16a34a" />
      <Stat t={t} from={KEY.pushed - 0.1} to={b.rails.end + 0.05} y={430} top="PER PUSH" big="≈1.5 m" tilt={-2} />

      <YearCard t={t} from={b.trip.start} to={b.safe.start - 0.05} tag="DAY" tagColor="#2b82e4" year={`${tripDay(t)} / 23`} sub="SUMMER 1999" />
      <Stat t={t} from={b.trip.start + 0.2} to={b.safe.start - 0.05} y={430} top="MOVED INLAND" big={`${Math.round(884 * tripK)} m`} icon={<Ruler />} tilt={-2} />

      <Stat t={t} from={b.trip.start + 1.6} to={b.safe.start - 0.05} y={660} top="BUT..." big="WILL IT CRACK?" color="#e0241b" tilt={3} />
      <Stat t={t} from={KEY.piece - 0.2} to={b.safe.end + 0.05} top="ARRIVED" big="IN ONE PIECE" icon={<Check />} color="#16a34a" />

      <CTA t={t} font={font} />
      <Captions t={t} font={font} chunks={CHUNKS} hot={HOT} />
      <ProgressBar t={t} duration={DURATION} />
    </AbsoluteFill>
  );
}
