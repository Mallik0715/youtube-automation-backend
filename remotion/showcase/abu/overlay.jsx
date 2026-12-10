// 2D layer for the Abu Simbel short: captions, hook title, year/stat cards, CTA.
import React from "react";
import { AbsoluteFill } from "remotion";
import { makeChunks, Captions, box, YearCard, Stat, Sticker, Check, HookTitle, Frame, ProgressBar, INK, clamp01, backOut } from "../common/kit";
import { WORDS, BEAT, KEY, DURATION, W } from "./timeline";

const HOT = new Set(["temple", "drown", "sawed", "pieces", "dam", "nile", "flood", "abu", "simbel", "ramesses", "four", "giant", "statues", "water",
  "coming", "save", "sliced", "blocks", "tonnes", "numbered", "cranes", "lifted", "hill", "higher", "back", "jigsaw", "puzzle", "shelf", "twice", "sunrise", "lights"]);
const CHUNKS = makeChunks(WORDS, DURATION);

const Puzzle = () => (
  <svg width="84" height="84" viewBox="0 0 84 84">
    <path d="M10 22 H30 a8 8 0 1 1 16 0 H62 V40 a8 8 0 1 0 0 16 V74 H44 a8 8 0 1 1 -16 0 H10 Z" fill="#ffd60a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);
const Sun = () => (
  <svg width="84" height="84" viewBox="0 0 84 84">
    {Array.from({ length: 8 }, (_, i) => <path key={i} d="M42 6 V18" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" transform={`rotate(${i * 45} 42 42)`} />)}
    <circle cx="42" cy="42" r="17" fill="#ffd60a" stroke={INK} strokeWidth="5" />
  </svg>
);
const Hash = () => (
  <div style={{ width: 84, height: 84, borderRadius: 20, background: "#16131f", color: "#ffd60a", fontSize: 62, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>#</div>
);

function CTA({ t, font }) {
  const from = BEAT.cta.start;
  if (t < from) return null;
  const k = backOut(clamp01((t - from) / 0.4));
  const a = backOut(clamp01((t - KEY.moved + 0.05) / 0.3));
  const b = backOut(clamp01((t - KEY.drown2 + 0.05) / 0.3));
  const pulse = 1 + Math.sin(t * 8) * 0.03;
  return (
    <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, fontFamily: font }}>
      <div style={{ ...box, transform: `scale(${k}) rotate(-2deg)`, fontSize: 72, fontWeight: 900, padding: "22px 44px", textAlign: "center", lineHeight: 1.05 }}>
        Move it, or<br /><span style={{ color: "#2b82e4" }}>let it drown?</span>
      </div>
      <div style={{ display: "flex", gap: 30 }}>
        <div style={{ ...box, background: "#22c55e", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${a * pulse})`, WebkitTextStroke: `3px ${INK}` }}>MOVE IT</div>
        <div style={{ ...box, background: "#2b82e4", color: "#fff", fontSize: 60, fontWeight: 900, padding: "12px 40px", transform: `scale(${b * pulse})`, WebkitTextStroke: `3px ${INK}` }}>LET IT DROWN</div>
      </div>
    </div>
  );
}

export function Overlay({ t, font }) {
  const b = BEAT;
  return (
    <AbsoluteFill style={{ fontFamily: font, pointerEvents: "none" }}>
      <Frame />

      <HookTitle t={t} font={font} lines={[["THIS", "TEMPLE", "WAS"], ["ABOUT", "TO", "DROWN"]]} hot={["DROWN"]} to={b.cut.start - 0.08} size={88} />
      <Sticker t={t} from={KEY.drown - 0.05} to={b.cut.start - 0.05} x={850} y={720} glyph="!" bg="#ff4d3a" />
      <Stat t={t} from={KEY.sawed - 0.1} to={b.egypt.start - 0.05} top="SO THEY" big="SAWED IT UP" color="#e0461b" />

      <YearCard t={t} from={W("egypt", "1960s") - 0.1} to={b.temple.start - 0.05} tag="EGYPT" tagColor="#c08a00" year="1960s" sub="A NEW DAM ON THE NILE" />
      <Stat t={t} from={KEY.three - 0.1} to={b.statues.start - 0.05} top="CARVED" big="3,000+ YEARS AGO" />
      <Stat t={t} from={KEY.four - 0.1} to={b.rising.start - 0.05} top="PHARAOH RAMESSES II" big="4 GIANT STATUES" tilt={-2} />
      <Stat t={t} from={b.rising.start + 0.1} to={b.world.start - 0.05} top="THE LAKE" big="IS RISING" color="#2b82e4" />
      <Sticker t={t} from={KEY.coming - 0.05} to={b.world.start - 0.05} x={850} y={640} glyph="!" bg="#ff4d3a" />
      <Stat t={t} from={b.world.start + 0.1} to={b.saw.start - 0.05} top="THROUGH UNESCO" big="THE WORLD HELPS" color="#16a34a" icon={<Check />} />

      <YearCard t={t} from={KEY.y1964 - 0.1} to={b.blocks.start - 0.05} year="1964" sub="THE CUTTING BEGINS" />
      <Stat t={t} from={KEY.thousand - 0.1} to={b.blocks.start - 0.05} y={430} top="MORE THAN" big="1,000 BLOCKS" color="#e0461b" tilt={-2} />
      <Stat t={t} from={KEY.twenty - 0.1} to={b.lift.start - 0.05} top="MANY WEIGHED" big="≈20 TONNES" />
      <Stat t={t} from={KEY.numbered - 0.1} to={b.lift.start - 0.05} y={430} top="EVERY ONE" big="NUMBERED" icon={<Hash />} tilt={-2} />
      <Stat t={t} from={b.lift.start + 0.1} to={b.rebuild.start - 0.05} top="BLOCK BY BLOCK" big="UP THE HILL" color="#c08a00" />

      <Stat t={t} from={KEY.higher - 0.4} to={b.puzzle.start - 0.05} top="HIGHER" big="65 m" color="#c08a00" />
      <Stat t={t} from={KEY.back - 0.3} to={b.puzzle.start - 0.05} y={430} top="FURTHER BACK" big="200 m" tilt={-2} />
      <Stat t={t} from={b.puzzle.start + 0.1} to={b.sun.start - 0.05} top="LIKE A" big="GIANT JIGSAW" icon={<Puzzle />} />
      <Stat t={t} from={KEY.shelf - 0.1} to={b.sun.start - 0.05} y={430} top="SAFE ABOVE" big="THE FLOOD" icon={<Check />} color="#16a34a" tilt={-2} />
      <Stat t={t} from={KEY.twice - 0.1} to={b.cta.start - 0.05} top="TWICE A YEAR" big="SUN REACHES INSIDE" icon={<Sun />} color="#c08a00" />

      <CTA t={t} font={font} />
      <Captions t={t} font={font} chunks={CHUNKS} hot={HOT} />
      <ProgressBar t={t} duration={DURATION} />
    </AbsoluteFill>
  );
}
