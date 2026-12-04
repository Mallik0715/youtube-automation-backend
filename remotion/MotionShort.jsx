// Studio 2.5D Motion-Graphics Short (zero Three.js / WebGL):
// 3-layer parallax, virtual 2.5D camera push/shake, bespoke animated SVG illustrations (no emojis),
// live voice-synced audio waveform, glassmorphic stat callouts, and kinetic word-by-word captions.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily: MONTSERRAT } = loadFont("normal", { weights: ["700", "900"], subsets: ["latin"] });
const FONT = `${MONTSERRAT}, "Arial Black", sans-serif`;

const PALETTES = {
  gold: { bg1: "#070B19", bg2: "#191E38", glow: "#F59E0B", accent: "#FBBF24", soft: "#FDE68A" },
  danger: { bg1: "#14060A", bg2: "#290A14", glow: "#EF4444", accent: "#F87171", soft: "#FCA5A5" },
  cyan: { bg1: "#050F1C", bg2: "#0B243D", glow: "#06B6D4", accent: "#38BDF8", soft: "#BAE6FD" },
  emerald: { bg1: "#04140E", bg2: "#092B1F", glow: "#10B981", accent: "#34D399", soft: "#A7F3D0" },
};

function StatPill({ text, accent, frame, fps }) {
  if (!text) return null;
  const pop = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, stiffness: 170 } });
  return (
    <div style={{
      marginBottom: 28, padding: "12px 32px", borderRadius: 999,
      background: "rgba(255,255,255,0.07)", border: `2px solid ${accent}66`,
      boxShadow: `0 0 30px ${accent}33`, color: "#FFFFFF",
      fontSize: 30, fontWeight: 900, letterSpacing: 3, textTransform: "uppercase",
      transform: `scale(${pop})`, opacity: pop,
    }}>
      {text}
    </div>
  );
}

function CounterVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 130 } });
  const target = line.number ?? 100;
  const prefix = line.prefix ?? "$";
  const suffix = line.suffix ?? "M";
  const val = Math.round(interpolate(Math.min(1, progress * 1.35), [0, 1], [0, target]));
  const pulse = 1 + Math.sin(frame * 0.16) * 0.025;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop * pulse})` }}>
      <StatPill text={line.stat || "24-HOUR CHALLENGE"} accent={palette.accent} frame={frame} fps={fps} />
      <div style={{
        fontSize: 148, fontWeight: 900, color: "#FFFFFF", lineHeight: 1,
        textShadow: `0 0 70px ${palette.glow}88, 0 12px 0 rgba(0,0,0,0.5)`, letterSpacing: -4,
      }}>
        {prefix}{val}{suffix}
      </div>
      <svg width="620" height="44" style={{ marginTop: 30 }}>
        <rect x="0" y="14" width="620" height="16" rx="8" fill="rgba(255,255,255,0.12)" />
        <rect x="0" y="14" width={620 * Math.min(1, progress * 1.35)} height="16" rx="8" fill={palette.accent} />
      </svg>
    </div>
  );
}

function SlashCardsVisual({ line, frame, fps, palette }) {
  const items = line.items || ["MANSIONS", "SUPERCARS", "CHARITY"];
  const icons = [
    <svg key="0" width="54" height="54" viewBox="0 0 54 54"><path d="M6 26 L27 8 L48 26 V46 H33 V32 H21 V46 H6 Z" fill="#FDE68A" /></svg>,
    <svg key="1" width="54" height="54" viewBox="0 0 54 54"><path d="M6 32 L12 20 H38 L47 28 L49 36 H5 Z" fill="#7DD3FC" /><circle cx="16" cy="38" r="6" fill="#0F172A" stroke="#FFF" strokeWidth="3" /><circle cx="38" cy="38" r="6" fill="#0F172A" stroke="#FFF" strokeWidth="3" /></svg>,
    <svg key="2" width="54" height="54" viewBox="0 0 54 54"><rect x="10" y="22" width="34" height="24" rx="4" fill="#F9A8D4" /><rect x="8" y="16" width="38" height="8" rx="3" fill="#F472B6" /><rect x="24" y="16" width="6" height="30" fill="#FFF" /></svg>,
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 800 }}>
      <StatPill text={line.stat || "STRICT RULES"} accent={palette.accent} frame={frame} fps={fps} />
      <div style={{ display: "flex", flexDirection: "column", gap: 24, width: "100%" }}>
        {items.slice(0, 3).map((label, i) => {
          const enter = spring({ frame: Math.max(0, frame - i * 6), fps, config: { damping: 13, stiffness: 150 } });
          const slash = interpolate(Math.max(0, frame - (i * 6 + 10)), [0, 9], [0, 1], { extrapolateRight: "clamp" });
          return (
            <div key={i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "24px 38px", borderRadius: 26,
              background: "rgba(255,255,255,0.06)", border: "2px solid rgba(248,113,113,0.4)",
              boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
              transform: `translateY(${(1 - enter) * 50}px) scale(${0.92 + 0.08 * enter})`, opacity: enter,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                {icons[i % icons.length]}
                <span style={{ fontSize: 40, fontWeight: 900, color: "#F9FAFB", letterSpacing: 1 }}>{label}</span>
              </div>
              <svg width="56" height="56" viewBox="0 0 56 56" style={{ opacity: slash, transform: `scale(${0.5 + 0.5 * slash})` }}>
                <line x1="10" y1="10" x2="46" y2="46" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" />
                <line x1="46" y1="10" x2="10" y2="46" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClockVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const angle = interpolate(progress, [0, 1], [0, 360]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "TIME RUNNING OUT"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="400" height="400" viewBox="0 0 400 400">
        <circle cx="200" cy="200" r="175" fill="rgba(239,68,68,0.08)" stroke="rgba(255,255,255,0.14)" strokeWidth="14" />
        <circle
          cx="200" cy="200" r="175" fill="none" stroke={palette.accent} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 175} strokeDashoffset={2 * Math.PI * 175 * (1 - progress)}
          transform="rotate(-90 200 200)"
        />
        <line x1="200" y1="200" x2="200" y2="75" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" transform={`rotate(${angle} 200 200)`} />
        <line x1="200" y1="200" x2="275" y2="200" stroke={palette.accent} strokeWidth="8" strokeLinecap="round" transform={`rotate(${angle * 0.25} 200 200)`} />
        <circle cx="200" cy="200" r="16" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function EarthVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 130 } });
  const drift = (frame * 1.8) % 160;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "1,670 KM/H SPIN"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="440" height="440" viewBox="0 0 440 440">
        <defs>
          <radialGradient id="earthGrad" cx="35%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="62%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#082F49" />
          </radialGradient>
          <clipPath id="globeClip"><circle cx="220" cy="220" r="158" /></clipPath>
        </defs>
        <circle cx="220" cy="220" r="178" fill="none" stroke={`${palette.accent}44`} strokeWidth="6" strokeDasharray="14 10" />
        <circle cx="220" cy="220" r="158" fill="url(#earthGrad)" stroke="#7DD3FC" strokeWidth="5" />
        <g clipPath="url(#globeClip)" transform={`translate(${drift - 80}, 0)`}>
          <path d="M120,150 Q175,115 225,145 Q245,195 190,220 Q135,205 120,150 Z" fill="#34D399" opacity="0.88" />
          <path d="M260,210 Q320,190 345,250 Q300,305 245,275 Z" fill="#34D399" opacity="0.88" />
          <path d="M40,240 Q90,220 115,270 Q80,310 35,280 Z" fill="#34D399" opacity="0.75" />
        </g>
        {/* Velocity arrow */}
        <path d="M 330 110 L 405 70" stroke="#FBBF24" strokeWidth="8" strokeLinecap="round" />
        <polygon points="415,64 388,65 400,86" fill="#FBBF24" />
      </svg>
    </div>
  );
}

function FloatVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const lift = interpolate(progress, [0, 1], [0, -145]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "0.00 G · WEIGHTLESS"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="780" height="400" viewBox="0 0 780 400">
        <line x1="40" y1="360" x2="740" y2="360" stroke={`${palette.accent}66`} strokeWidth="6" strokeLinecap="round" />
        {/* Floating Vector Car */}
        <g transform={`translate(130, ${275 + lift * 0.95}) rotate(${-14 * progress})`}>
          <path d="M0,34 L16,10 H82 L106,24 L112,38 H0 Z" fill="#38BDF8" stroke="#0F172A" strokeWidth="4" />
          <circle cx="24" cy="40" r="11" fill="#0F172A" stroke="#E2E8F0" strokeWidth="4" />
          <circle cx="88" cy="40" r="11" fill="#0F172A" stroke="#E2E8F0" strokeWidth="4" />
        </g>
        {/* Floating Person */}
        <g transform={`translate(390, ${255 + lift * 1.15 - Math.sin(frame * 0.14) * 10}) rotate(${12 * progress})`}>
          <circle cx="0" cy="-28" r="24" fill="#FDE68A" stroke="#0F172A" strokeWidth="4" />
          <rect x="-18" y="-2" width="36" height="52" rx="16" fill="#F97316" stroke="#0F172A" strokeWidth="4" />
        </g>
        {/* Floating House */}
        <g transform={`translate(565, ${265 + lift * 0.8}) rotate(${-9 * progress})`}>
          <polygon points="0,30 50,-10 100,30" fill="#F87171" stroke="#0F172A" strokeWidth="4" />
          <rect x="12" y="30" width="76" height="48" rx="4" fill="#E2E8F0" stroke="#0F172A" strokeWidth="4" />
        </g>
      </svg>
    </div>
  );
}

function SlamVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 10, stiffness: 180 } });
  const secs = Math.max(0, 5 - progress * 5).toFixed(1);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "GRAVITY RETURNS"} accent={palette.accent} frame={frame} fps={fps} />
      <div style={{ fontSize: 156, fontWeight: 900, color: palette.accent, textShadow: `0 0 70px ${palette.glow}88`, lineHeight: 1 }}>
        {secs}s
      </div>
      <svg width="440" height="120" viewBox="0 0 440 120" style={{ marginTop: 18 }}>
        {[120, 220, 320].map((x, i) => (
          <g key={i} transform={`translate(${x}, ${20 + ((frame * 5 + i * 18) % 40)})`}>
            <line x1="0" y1="0" x2="0" y2="42" stroke={palette.accent} strokeWidth="8" strokeLinecap="round" />
            <polyline points="-14,28 0,44 14,28" fill="none" stroke={palette.accent} strokeWidth="8" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </div>
  );
}

function CrowdVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "10,000 HIRED EXTRAS"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="780" height="360" viewBox="0 0 780 360">
        {[[40, 120, 90, 220], [140, 60, 110, 280], [260, 100, 95, 240], [370, 30, 120, 310], [505, 85, 100, 255], [620, 50, 115, 290]].map(([x, y, w, h], idx) => (
          <rect key={idx} x={x} y={y} width={w} height={h} rx="10" fill={`${palette.accent}18`} stroke={`${palette.accent}55`} strokeWidth="3" />
        ))}
        {Array.from({ length: 9 }, (_, i) => {
          const x = 90 + i * 74;
          const bob = Math.sin(frame * 0.25 + i * 0.9) * 8;
          return (
            <g key={i} transform={`translate(${x}, ${285 + bob})`}>
              <circle cx="0" cy="-38" r="18" fill={palette.accent} />
              <rect x="-15" y="-16" width="30" height="44" rx="14" fill={palette.glow} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function JetVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const x = interpolate(progress, [0, 1], [-100, 620]);
  const y = interpolate(progress, [0, 0.5, 1], [210, 105, 140]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "PRIVATE JET · $5M TIP"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="820" height="340" viewBox="0 0 820 340">
        <path d="M 40 240 Q 410 70 780 155" fill="none" stroke={`${palette.accent}55`} strokeWidth="6" strokeDasharray="16 14" />
        <g transform={`translate(${x}, ${y}) rotate(-10)`}>
          <path d="M0,25 L95,25 L130,5 L145,5 L125,25 L165,25 L180,15 L190,15 L182,30 L190,45 L180,45 L165,35 L125,35 L145,58 L130,58 L95,35 L0,35 Z" fill="#F8FAFC" />
          <circle cx="35" cy="30" r="5" fill={palette.accent} />
        </g>
      </svg>
    </div>
  );
}

function WaveVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 130 } });
  const shift = (frame * 5) % 240;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "MEGA-TIDE IMPACT"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="820" height="360" viewBox="0 0 820 360">
        <defs><clipPath id="waveBox"><rect x="30" y="30" width="760" height="300" rx="32" /></clipPath></defs>
        <rect x="30" y="30" width="760" height="300" rx="32" fill="rgba(6,182,212,0.12)" stroke={`${palette.accent}66`} strokeWidth="4" />
        <g clipPath="url(#waveBox)">
          <path d={`M ${-240 + shift} 180 Q ${-120 + shift} 120 ${shift} 180 T ${240 + shift} 180 T ${480 + shift} 180 T ${720 + shift} 180 T ${960 + shift} 180 V 350 H -240 Z`} fill="#0284C7" opacity="0.7" />
          <path d={`M ${-240 - shift * 0.7} 220 Q ${-120 - shift * 0.7} 165 ${-shift * 0.7} 220 T ${240 - shift * 0.7} 220 T ${480 - shift * 0.7} 220 T ${720 - shift * 0.7} 220 T ${960 - shift * 0.7} 220 V 350 H -240 Z`} fill="#38BDF8" opacity="0.85" />
        </g>
      </svg>
    </div>
  );
}

function FinaleVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 150 } });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "FINAL RESULT"} accent={palette.accent} frame={frame} fps={fps} />
      <div style={{ fontSize: 120, fontWeight: 900, color: palette.accent, textShadow: `0 0 70px ${palette.glow}88`, textAlign: "center", lineHeight: 1.05 }}>
        {line.headline || "CHALLENGE WON"}
      </div>
    </div>
  );
}

function RadarVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 130 } });
  const sweep = (frame * 5) % 360;
  const blip = 0.5 + 0.5 * Math.sin(frame * 0.25);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "SIGNAL DETECTED"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="420" height="420" viewBox="0 0 420 420">
        {[65, 115, 165].map((r, i) => (
          <circle key={i} cx="210" cy="210" r={r} fill="none" stroke={`${palette.accent}44`} strokeWidth="3" />
        ))}
        <line x1="210" y1="35" x2="210" y2="385" stroke={`${palette.accent}33`} strokeWidth="2" />
        <line x1="35" y1="210" x2="385" y2="210" stroke={`${palette.accent}33`} strokeWidth="2" />
        <g transform={`rotate(${sweep} 210 210)`}>
          <path d="M210,210 L210,45 A165,165 0 0,1 326,93 Z" fill={`${palette.accent}38`} />
          <line x1="210" y1="210" x2="210" y2="45" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="290" cy="140" r={10 + blip * 8} fill={palette.accent} opacity={0.35 + 0.65 * blip} />
        <circle cx="290" cy="140" r="7" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function VaultVisual({ line, progress, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const spin = interpolate(progress, [0, 1], [0, 180]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "LOCKED OUT"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="380" height="380" viewBox="0 0 380 380">
        <rect x="45" y="45" width="290" height="290" rx="44" fill="rgba(255,255,255,0.06)" stroke={palette.accent} strokeWidth="8" />
        <circle cx="190" cy="190" r="88" fill="rgba(0,0,0,0.45)" stroke="#E2E8F0" strokeWidth="8" />
        <g transform={`rotate(${spin} 190 190)`}>
          <line x1="190" y1="115" x2="190" y2="265" stroke={palette.accent} strokeWidth="10" strokeLinecap="round" />
          <line x1="115" y1="190" x2="265" y2="190" stroke={palette.accent} strokeWidth="10" strokeLinecap="round" />
        </g>
        <circle cx="190" cy="190" r="24" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function BrainVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 130 } });
  const nodes = [[140, 160], [210, 120], [280, 165], [175, 225], [250, 230], [210, 180]];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "NEURAL RESPONSE"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="420" height="380" viewBox="0 0 420 380">
        <path d="M130,265 C75,265 65,175 105,135 C115,85 175,70 210,95 C245,70 305,85 315,135 C355,175 345,265 290,265 Z"
          fill={`${palette.glow}22`} stroke={palette.accent} strokeWidth="7" strokeLinejoin="round" />
        {[[0, 1], [1, 2], [0, 3], [3, 5], [5, 4], [2, 4], [1, 5]].map(([a, b], idx) => (
          <line key={idx} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke={`${palette.accent}66`} strokeWidth="4" />
        ))}
        {nodes.map(([x, y], idx) => {
          const glow = 0.4 + 0.6 * Math.abs(Math.sin(frame * 0.22 + idx * 1.1));
          return <circle key={idx} cx={x} cy={y} r={8 + glow * 6} fill={palette.accent} opacity={glow} />;
        })}
      </svg>
    </div>
  );
}

function ShockwaveVisual({ line, frame, fps, palette }) {
  const pop = spring({ frame, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
      <StatPill text={line.stat || "CRITICAL IMPACT"} accent={palette.accent} frame={frame} fps={fps} />
      <svg width="420" height="420" viewBox="0 0 420 420">
        {[0, 1, 2].map((i) => {
          const r = 45 + ((frame * 4 + i * 50) % 155);
          const op = Math.max(0, 1 - r / 200);
          return <circle key={i} cx="210" cy="210" r={r} fill="none" stroke={palette.accent} strokeWidth="7" opacity={op} />;
        })}
        <circle cx="210" cy="210" r="46" fill={palette.accent} />
        <text x="210" y="226" textAnchor="middle" fontSize="48" fontWeight="900" fill="#070B19">!</text>
      </svg>
    </div>
  );
}

const VISUALS = {
  counter: CounterVisual,
  slash: SlashCardsVisual,
  clock: ClockVisual,
  earth: EarthVisual,
  float: FloatVisual,
  slam: SlamVisual,
  crowd: CrowdVisual,
  jet: JetVisual,
  wave: WaveVisual,
  finale: FinaleVisual,
  radar: RadarVisual,
  vault: VaultVisual,
  brain: BrainVisual,
  shockwave: ShockwaveVisual,
};

function VoiceWaveform({ level, accent }) {
  const bars = 16;
  return (
    <div style={{
      position: "absolute", bottom: 525, left: 0, right: 0, height: 64,
      display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
    }}>
      {Array.from({ length: bars }, (_, i) => {
        const dist = 1 - Math.abs(i - (bars - 1) / 2) / (bars / 2);
        const h = 10 + Math.max(0.06, level) * 52 * (0.45 + 0.55 * dist);
        return (
          <div key={i} style={{
            width: 8, height: h, borderRadius: 4,
            background: accent, opacity: 0.45 + level * 0.55,
          }} />
        );
      })}
    </div>
  );
}

function KineticCaptions({ line, t, frame, fps, accent }) {
  if (!line) return null;
  const words = line.text.split(/\s+/).filter(Boolean);
  const dur = Math.max(0.4, line.end - line.start);
  const p = Math.min(0.999, Math.max(0, (t - line.start) / dur));
  const activeIdx = Math.floor(p * words.length);
  const chunkStart = Math.floor(activeIdx / 3) * 3;
  const chunk = words.slice(chunkStart, chunkStart + 3);
  const pop = spring({ frame: frame % 9, fps, config: { damping: 14, stiffness: 220 } });

  return (
    <div style={{
      position: "absolute", left: 60, right: 60, bottom: 300, textAlign: "center",
      fontFamily: FONT, fontWeight: 900, fontSize: 78, lineHeight: 1.15, textTransform: "uppercase",
      WebkitTextStroke: "14px #05070D", paintOrder: "stroke fill",
      textShadow: "0 10px 24px rgba(0,0,0,0.65)",
      transform: `scale(${0.94 + 0.06 * pop})`,
    }}>
      {chunk.map((w, i) => {
        const isHot = chunkStart + i === activeIdx;
        return (
          <span key={i} style={{ color: isHot ? accent : "#FFFFFF", margin: "0 10px", display: "inline-block" }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

export function MotionShort({ lines = [], durationSeconds = 30, title = "WHAT IF...", mouth = null }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  let idx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (t >= lines[i].start) idx = i;
  }
  const line = lines[idx] || lines[0];
  const palette = PALETTES[line?.theme] || PALETTES.gold;
  const Visual = VISUALS[line?.visual] || CounterVisual;
  const lineStartFrame = Math.round((line?.start || 0) * fps);
  const localFrame = Math.max(0, frame - lineStartFrame);
  const lineDur = Math.max(0.5, (line?.end || 3) - (line?.start || 0));
  const lineProgress = Math.min(1, Math.max(0, (t - (line?.start || 0)) / lineDur));
  const totalProgress = Math.min(1, t / Math.max(1, durationSeconds));

  // Virtual 2.5D camera push + beat-entry slide + impact shake
  const enter = spring({ frame: localFrame, fps, config: { damping: 15, stiffness: 160 } });
  const enterY = (1 - enter) * 36;
  const camZoom = (1 + lineProgress * 0.055) * (0.96 + 0.04 * enter);
  const shakeK = line?.shake && localFrame < 10 ? (1 - localFrame / 10) : 0;
  const shakeX = shakeK ? Math.sin(localFrame * 3.1) * 18 * shakeK : 0;
  const shakeY = shakeK ? Math.cos(localFrame * 2.7) * 14 * shakeK : 0;
  const flash = line?.shake && localFrame < 4 ? (1 - localFrame / 4) * 0.25 : 0;

  const level = mouth ? (mouth[frame] || 0) : (0.35 + 0.35 * Math.abs(Math.sin(frame * 0.4)));
  const orbX = 540 + Math.sin(frame * 0.03) * 180;
  const orbY = 780 + Math.cos(frame * 0.025) * 140;

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(170deg, ${palette.bg1} 0%, ${palette.bg2} 100%)`,
      fontFamily: FONT, overflow: "hidden",
    }}>
      {/* Layer 1: Parallax grid + particles */}
      <div style={{
        position: "absolute", inset: -60, opacity: 0.08,
        backgroundImage: "linear-gradient(rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.25) 1px, transparent 1px)",
        backgroundSize: "72px 72px",
        transform: `translateY(${(frame * 1.3) % 72}px) scale(${1 + totalProgress * 0.05})`,
      }} />
      <div style={{
        position: "absolute", left: orbX - 400, top: orbY - 400, width: 800, height: 800,
        borderRadius: "50%", background: `radial-gradient(circle, ${palette.glow}38 0%, transparent 70%)`,
        filter: "blur(32px)",
      }} />
      {/* Layer 2: Virtual 2.5D Camera stage */}
      <div style={{
        position: "absolute", inset: 0,
        transform: `translate(${shakeX}px, ${shakeY + enterY}px) scale(${camZoom})`,
        opacity: Math.min(1, enter * 1.4),
      }}>
        <div style={{
          position: "absolute", left: 60, right: 60, top: 300, bottom: 600,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Visual line={line || {}} progress={lineProgress} frame={localFrame} fps={fps} palette={palette} />
        </div>
      </div>
      {/* Layer 3: Foreground UI (progress bar, hook title, waveform, captions, vignette) */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", boxShadow: "inset 0 0 180px rgba(0,0,0,0.55)" }} />
      {flash > 0 && <AbsoluteFill style={{ backgroundColor: `rgba(255,255,255,${flash})` }} />}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 10, background: "rgba(255,255,255,0.1)" }}>
        <div style={{ width: `${totalProgress * 100}%`, height: "100%", background: palette.accent }} />
      </div>
      {t < 3.6 && (
        <div style={{
          position: "absolute", top: 100, left: 60, right: 60, textAlign: "center",
          fontSize: 44, fontWeight: 900, color: "#FFFFFF", letterSpacing: 2,
          opacity: t > 3.0 ? Math.max(0, 1 - (t - 3.0) / 0.6) : 1,
        }}>
          {title}
        </div>
      )}
      <VoiceWaveform level={level} accent={palette.accent} />
      <KineticCaptions line={line} t={t} frame={frame} fps={fps} accent={palette.accent} />
    </AbsoluteFill>
  );
}
