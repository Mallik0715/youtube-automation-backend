// 2.5D Illustrated Story Explainer Short (zero Three.js / WebGL):
// Bright layered environments, expressive outlined cartoon characters synced to voice,
// story-matched props, callout pointer labels, << REW rewind cuts, and crisp outlined captions.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const FONT = `"Arial Black", "Segoe UI", system-ui, sans-serif`;
const INK = "#111827";

// ---------------- 1. LAYERED 2.5D BACKDROPS ----------------
function Backdrop({ kind = "hills", frame, danger }) {
  const drift = (frame * 0.6) % 1200;
  const waveShift = Math.sin(frame * 0.08) * 18;
  const isNight = kind === "night_room" || kind === "night_street";
  const sky = isNight
    ? "linear-gradient(180deg, #020617 0%, #0F172A 60%, #1E293B 100%)"
    : danger
    ? "linear-gradient(180deg, #475569 0%, #94A3B8 55%, #CBD5E1 100%)"
    : kind === "space"
    ? "linear-gradient(180deg, #090D1F 0%, #1E1B4B 65%, #312E81 100%)"
    : kind === "desert"
    ? "linear-gradient(180deg, #38BDF8 0%, #BAE6FD 48%, #FDE68A 100%)"
    : "linear-gradient(180deg, #60A5FA 0%, #BAE6FD 55%, #E0F2FE 100%)";

  return (
    <AbsoluteFill style={{ background: sky }}>
      {/* Sun, Moon, or Stars */}
      {kind === "space" ? (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 36 }).map((_, i) => {
            const x = ((i * 197) % 1020) + 30;
            const y = ((i * 263) % 1100) + 40;
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(frame * 0.06 + i));
            return <circle key={i} cx={x} cy={y} r={(i % 3) + 2} fill="#FFF" opacity={tw} />;
          })}
          <ellipse cx="540" cy="1820" rx="900" ry="380" fill="#1D4ED8" stroke={INK} strokeWidth="6" />
          <ellipse cx="540" cy="1850" rx="860" ry="340" fill="#22C55E" opacity="0.55" />
        </svg>
      ) : (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <circle cx="880" cy="240" r="85" fill={danger ? "#CBD5E1" : "#FDE047"} stroke={INK} strokeWidth="5" />
          {/* Drifting cartoon clouds */}
          {[0, 1, 2].map((i) => {
            const cx = ((i * 420 + drift) % 1360) - 180;
            const cy = 220 + i * 110;
            return (
              <g key={i} transform={`translate(${cx}, ${cy})`} opacity={danger ? 0.55 : 0.92}>
                <ellipse cx="0" cy="20" rx="85" ry="34" fill="#FFF" stroke={INK} strokeWidth="4" />
                <circle cx="-32" cy="4" r="34" fill="#FFF" />
                <circle cx="18" cy="-4" r="42" fill="#FFF" />
                <circle cx="54" cy="14" r="28" fill="#FFF" />
              </g>
            );
          })}
        </svg>
      )}

      {/* Midground + Ground Layers */}
      {kind === "ocean" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <rect x="0" y="960" width="1080" height="960" fill="#0284C7" stroke={INK} strokeWidth="6" />
          <path d={`M -40 ${1060 + waveShift * 0.4} Q 270 ${1020 - waveShift} 540 ${1060 + waveShift * 0.4} T 1120 ${1060 + waveShift * 0.4} V 1920 H -40 Z`} fill="#0EA5E9" stroke={INK} strokeWidth="5" />
          <path d={`M -40 ${1260 - waveShift * 0.5} Q 270 ${1220 + waveShift} 540 ${1260 - waveShift * 0.5} T 1120 ${1260 - waveShift * 0.5} V 1920 H -40 Z`} fill="#38BDF8" stroke={INK} strokeWidth="5" />
          <rect x="0" y="1380" width="1080" height="540" fill="#1E3A8A" opacity="0.28" />
        </svg>
      )}

      {kind === "desert" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <path d="M 0 980 Q 260 880 560 960 T 1080 930 V 1920 H 0 Z" fill="#F59E0B" stroke={INK} strokeWidth="5" />
          <path d="M 0 1120 Q 340 1050 680 1130 T 1080 1090 V 1920 H 0 Z" fill="#FBBF24" stroke={INK} strokeWidth="5" />
          <rect x="0" y="1280" width="1080" height="640" fill="#D97706" stroke={INK} strokeWidth="6" />
          <rect x="0" y="1380" width="1080" height="540" fill="#78350F" opacity="0.25" />
        </svg>
      )}

      {kind === "city" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          {[
            { x: 40, w: 160, h: 460, c: "#94A3B8" },
            { x: 220, w: 190, h: 580, c: "#64748B" },
            { x: 430, w: 150, h: 420, c: "#CBD5E1" },
            { x: 600, w: 210, h: 620, c: "#475569" },
            { x: 830, w: 190, h: 490, c: "#94A3B8" },
          ].map((b, idx) => (
            <g key={idx}>
              <rect x={b.x} y={1280 - b.h} width={b.w} height={b.h} fill={b.c} stroke={INK} strokeWidth="5" rx="6" />
              {[0, 1, 2, 3].map((r) => (
                <rect key={r} x={b.x + 28} y={1320 - b.h + r * 70} width={b.w - 56} height={32} fill="#FEF08A" stroke={INK} strokeWidth="3" rx="4" />
              ))}
            </g>
          ))}
          <rect x="0" y="1280" width="1080" height="640" fill="#475569" stroke={INK} strokeWidth="6" />
          <rect x="0" y="1280" width="1080" height="44" fill="#94A3B8" stroke={INK} strokeWidth="5" />
        </svg>
      )}

      {(kind === "hills" || !["ocean", "desert", "city", "space", "interior", "night_room", "night_street"].includes(kind)) && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <path d="M 0 1020 Q 280 860 560 990 T 1080 940 V 1920 H 0 Z" fill="#4ADE80" stroke={INK} strokeWidth="5" />
          <path d="M 0 1140 Q 320 1020 720 1120 T 1080 1080 V 1920 H 0 Z" fill="#22C55E" stroke={INK} strokeWidth="5" />
          {/* Pine trees */}
          {[90, 210, 840, 960].map((tx, i) => (
            <g key={i} transform={`translate(${tx}, ${1050 + (i % 2) * 35})`}>
              <rect x="-8" y="45" width="16" height="40" fill="#78350F" stroke={INK} strokeWidth="3" />
              <polygon points="0,-30 -36,48 36,48" fill="#15803D" stroke={INK} strokeWidth="4" />
            </g>
          ))}
          {/* Cutaway ground + strata (Gravity Dam style) */}
          <rect x="0" y="1280" width="1080" height="640" fill="#78716C" stroke={INK} strokeWidth="6" />
          <rect x="0" y="1280" width="1080" height="36" fill="#A8A29E" stroke={INK} strokeWidth="5" />
          <path d="M 60 1380 L 340 1440 L 620 1390 L 980 1460" stroke="#57534E" strokeWidth="5" fill="none" />
          <path d="M 120 1540 L 450 1500 L 790 1580 L 1040 1530" stroke="#44403C" strokeWidth="5" fill="none" />
        </svg>
      )}

      {kind === "interior" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <rect x="0" y="0" width="1080" height="1280" fill="#E2E8F0" />
          <rect x="120" y="260" width="840" height="520" rx="18" fill="#F8FAFC" stroke={INK} strokeWidth="6" />
          <rect x="640" y="320" width="240" height="200" rx="10" fill="#BAE6FD" stroke={INK} strokeWidth="5" />
          <line x1="760" y1="320" x2="760" y2="520" stroke={INK} strokeWidth="4" />
          <line x1="640" y1="420" x2="880" y2="420" stroke={INK} strokeWidth="4" />
          <rect x="0" y="1280" width="1080" height="640" fill="#B45309" stroke={INK} strokeWidth="6" />
          <rect x="0" y="1280" width="1080" height="40" fill="#D97706" stroke={INK} strokeWidth="5" />
        </svg>
      )}

      {kind === "night_room" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <rect x="0" y="0" width="1080" height="1280" fill="#0F172A" />
          <rect x="90" y="240" width="900" height="580" rx="18" fill="#1E293B" stroke="#020617" strokeWidth="6" />
          {/* Moonlit window */}
          <rect x="620" y="300" width="280" height="260" rx="10" fill="#020617" stroke="#475569" strokeWidth="6" />
          <circle cx="820" cy="365" r="34" fill="#E2E8F0" opacity="0.8" />
          <line x1="760" y1="300" x2="760" y2="560" stroke="#475569" strokeWidth="6" />
          <line x1="620" y1="430" x2="900" y2="430" stroke="#475569" strokeWidth="6" />
          <rect x="0" y="1280" width="1080" height="640" fill="#1E293B" stroke="#020617" strokeWidth="6" />
          <rect x="0" y="1280" width="1080" height="40" fill="#334155" stroke="#020617" strokeWidth="5" />
        </svg>
      )}

      {kind === "night_street" && (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <circle cx="860" cy="240" r="76" fill="#E2E8F0" stroke="#020617" strokeWidth="5" />
          {[
            { x: 40, w: 180, h: 520 },
            { x: 240, w: 200, h: 610 },
            { x: 640, w: 190, h: 560 },
            { x: 850, w: 190, h: 480 },
          ].map((b, i) => (
            <rect key={i} x={b.x} y={1280 - b.h} width={b.w} height={b.h} fill="#0F172A" stroke="#020617" strokeWidth="5" rx="6" />
          ))}
          <rect x="0" y="1280" width="1080" height="640" fill="#1E293B" stroke="#020617" strokeWidth="6" />
          <polygon points="520,580 390,1280 650,1280" fill="#FEF08A" opacity="0.18" />
          <rect x="514" y="560" width="12" height="720" fill="#475569" stroke="#020617" strokeWidth="4" />
          <circle cx="520" cy="560" r="24" fill="#FEF08A" stroke="#020617" strokeWidth="4" />
        </svg>
      )}
    </AbsoluteFill>
  );
}

// ---------------- 2. EXPRESSIVE CARTOON CHARACTER ----------------
const OUTFITS = {
  worker: { shirt: "#F97316", accent: "#FACC15", hat: "hardhat", hair: "#451A03" },
  sailor: { shirt: "#1E3A8A", accent: "#FFFFFF", hat: "sailor", hair: "#1F2937" },
  soldier: { shirt: "#3F6212", accent: "#84CC16", hat: "helmet", hair: "#451A03" },
  scientist: { shirt: "#F8FAFC", accent: "#06B6D4", hat: "none", hair: "#7C2D12", glasses: true },
  pilot: { shirt: "#1E293B", accent: "#FBBF24", hat: "cap", hair: "#1F2937" },
  suit: { shirt: "#1E293B", accent: "#EF4444", hat: "none", hair: "#1F2937" },
  king: { shirt: "#7E22CE", accent: "#FACC15", hat: "crown", hair: "#451A03" },
  explorer: { shirt: "#0F766E", accent: "#F59E0B", hat: "cap", hair: "#78350F" },
  hood: { shirt: "#0F172A", accent: "#475569", hat: "hood", hair: "#020617" },
};

function CartoonCharacter({ character = {}, mouthOpen = 0, frame, localFrame = 0 }) {
  const isHooded = !!character.hooded;
  const outfit = isHooded ? OUTFITS.hood : OUTFITS[character.outfit] || OUTFITS.suit;
  const emotion = character.emotion || "normal";
  const pose = character.pose || "stand";
  const isSpeaking = character.isSpeaking !== false;
  const activeMouth = isSpeaking ? mouthOpen : 0;
  const walking = localFrame < 14 || pose === "panic";
  const stride = walking ? Math.sin(frame * 0.45) * 14 : 0;
  const talkBob = isSpeaking ? -Math.min(7, activeMouth * 9) : 0;
  const bounce = (pose === "jump" || pose === "panic"
    ? Math.abs(Math.sin(frame * 0.28)) * -28
    : walking
    ? Math.abs(Math.sin(frame * 0.45)) * -8
    : Math.sin(frame * 0.12) * 4) + talkBob;
  const tilt = pose === "panic" ? Math.sin(frame * 0.35) * 7 : pose === "point" ? 5 : isSpeaking ? Math.sin(frame * 0.25) * 2.5 : 0;
  const gesture = isSpeaking ? Math.sin(frame * 0.35) * (8 + activeMouth * 16) : 0;
  const leftArmY = pose === "cheer" || pose === "panic" ? -50 + Math.sin(frame * 0.32) * 18 : 68 + Math.sin(frame * 0.12) * 5 - gesture * 0.4;
  const rightArmY = pose === "point" ? 2 + gesture * 0.6 : pose === "cheer" || pose === "panic" ? -50 - Math.sin(frame * 0.32) * 18 : 68 - Math.sin(frame * 0.12) * 5 - gesture;
  const rightArmX = pose === "point" ? 108 : isSpeaking ? 92 : 84;
  const blink = frame % 95 >= 91;
  const mouthH = Math.max(4, Math.min(20, 4 + activeMouth * 18));

  return (
    <g transform={`translate(0, ${bounce}) rotate(${tilt})`}>
      {/* Shadow */}
      <ellipse cx="0" cy="182" rx="56" ry="12" fill="rgba(0,0,0,0.26)" />
      {/* Legs with walking stride */}
      <line x1="-18" y1="115" x2={-22 - stride} y2={175 - Math.max(0, -stride * 0.4)} stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <line x1="18" y1="115" x2={22 + stride} y2={175 - Math.max(0, stride * 0.4)} stroke={INK} strokeWidth="10" strokeLinecap="round" />
      {/* Boots */}
      <ellipse cx={-26 - stride} cy={176 - Math.max(0, -stride * 0.4)} rx="16" ry="8" fill="#1F2937" stroke={INK} strokeWidth="4" />
      <ellipse cx={26 + stride} cy={176 - Math.max(0, stride * 0.4)} rx="16" ry="8" fill="#1F2937" stroke={INK} strokeWidth="4" />

      {/* Arms */}
      <path d={`M -44 35 Q -78 ${(35 + leftArmY) * 0.55} -86 ${leftArmY}`} stroke={INK} strokeWidth="10" strokeLinecap="round" fill="none" />
      <circle cx="-86" cy={leftArmY} r="10" fill={isHooded ? "#1E293B" : "#FDBA74"} stroke={INK} strokeWidth="4" />
      <path d={`M 44 35 Q ${(44 + rightArmX) * 0.55} ${(35 + rightArmY) * 0.55} ${rightArmX} ${rightArmY}`} stroke={INK} strokeWidth="10" strokeLinecap="round" fill="none" />
      <circle cx={rightArmX} cy={rightArmY} r="10" fill={isHooded ? "#1E293B" : "#FDBA74"} stroke={INK} strokeWidth="4" />

      {/* Torso */}
      <rect x="-46" y="14" width="92" height="106" rx="26" fill={outfit.shirt} stroke={INK} strokeWidth="6" />
      <rect x="-12" y="18" width="24" height="96" rx="6" fill={outfit.accent} opacity="0.9" />

      {/* Head */}
      <circle cx="0" cy="-36" r="52" fill={isHooded ? "#020617" : "#FED7AA"} stroke={INK} strokeWidth="6" />
      {!isHooded && (
        <>
          <circle cx="-26" cy="-24" r="8" fill="#FB7185" opacity="0.5" />
          <circle cx="26" cy="-24" r="8" fill="#FB7185" opacity="0.5" />
        </>
      )}

      {/* Eyes with natural blink + hooded glow */}
      {isHooded ? (
        <>
          <circle cx="-17" cy="-40" r="7" fill="#EF4444" />
          <circle cx="17" cy="-40" r="7" fill="#EF4444" />
        </>
      ) : blink ? (
        <>
          <line x1="-24" y1="-42" x2="-10" y2="-42" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="10" y1="-42" x2="24" y2="-42" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        </>
      ) : emotion === "shocked" || emotion === "panic" ? (
        <>
          <circle cx="-17" cy="-42" r="10" fill="#FFF" stroke={INK} strokeWidth="4" />
          <circle cx="17" cy="-42" r="10" fill="#FFF" stroke={INK} strokeWidth="4" />
          <circle cx="-17" cy="-42" r="4" fill={INK} />
          <circle cx="17" cy="-42" r="4" fill={INK} />
        </>
      ) : emotion === "angry" ? (
        <>
          <line x1="-28" y1="-56" x2="-8" y2="-48" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="28" y1="-56" x2="8" y2="-48" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <circle cx="-17" cy="-40" r="5" fill={INK} />
          <circle cx="17" cy="-40" r="5" fill={INK} />
        </>
      ) : (
        <>
          <circle cx="-17" cy="-42" r="6" fill={INK} />
          <circle cx="17" cy="-42" r="6" fill={INK} />
        </>
      )}

      {/* Glasses for scientist / Mira */}
      {!isHooded && (outfit.glasses || character.glasses) && (
        <g stroke={INK} strokeWidth="4" fill="rgba(255,255,255,0.2)">
          <circle cx="-17" cy="-42" r="14" />
          <circle cx="17" cy="-42" r="14" />
          <line x1="-3" y1="-42" x2="3" y2="-42" />
        </g>
      )}

      {/* Mouth synced to active speaker voice */}
      {!isHooded && (emotion === "shocked" ? (
        <ellipse cx="0" cy="-14" rx="13" ry={Math.max(isSpeaking ? 10 : 8, mouthH)} fill="#7F1D1D" stroke={INK} strokeWidth="4" />
      ) : (
        <rect x="-14" y="-18" width="28" height={mouthH} rx="8" fill="#7F1D1D" stroke={INK} strokeWidth="4" />
      ))}

      {/* Sweat drop when worried/shocked */}
      {!isHooded && (emotion === "shocked" || emotion === "worried") && (
        <path d="M 48 -68 Q 58 -52 48 -42 Q 38 -52 48 -68 Z" fill="#38BDF8" stroke={INK} strokeWidth="3" />
      )}

      {/* Hair (for hatless characters) */}
      {outfit.hat === "none" && !isHooded && (
        <path d="M -50 -52 Q -30 -100 0 -86 Q 32 -102 50 -52 Q 20 -72 0 -68 Q -22 -72 -50 -52 Z" fill={outfit.hair} stroke={INK} strokeWidth="4" />
      )}

      {/* Hats & Hood */}
      {outfit.hat === "hood" && (
        <path d="M -58 -20 Q -58 -108 0 -108 Q 58 -108 58 -20 Q 42 -66 0 -66 Q -42 -66 -58 -20 Z" fill="#0F172A" stroke={INK} strokeWidth="5" />
      )}
      {outfit.hat === "hardhat" && (
        <g>
          <path d="M -52 -66 Q 0 -116 52 -66 Z" fill="#FACC15" stroke={INK} strokeWidth="5" />
          <rect x="-60" y="-68" width="120" height="14" rx="7" fill="#EAB308" stroke={INK} strokeWidth="5" />
        </g>
      )}
      {outfit.hat === "sailor" && (
        <g>
          <rect x="-40" y="-98" width="80" height="24" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="-48" y="-76" width="96" height="14" rx="6" fill="#1E3A8A" stroke={INK} strokeWidth="5" />
        </g>
      )}
      {outfit.hat === "helmet" && (
        <path d="M -54 -62 Q 0 -118 54 -62 Z" fill="#4D7C0F" stroke={INK} strokeWidth="5" />
      )}
      {outfit.hat === "cap" && (
        <g>
          <path d="M -48 -66 Q 0 -110 48 -66 Z" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <rect x="-10" y="-70" width="70" height="12" rx="6" fill="#334155" stroke={INK} strokeWidth="4" />
        </g>
      )}
      {outfit.hat === "crown" && (
        <polygon points="-38,-72 -38,-108 -14,-88 0,-114 14,-88 38,-108 38,-72" fill="#FACC15" stroke={INK} strokeWidth="5" />
      )}
    </g>
  );
}

// ---------------- 3. STORY-MATCHED ILLUSTRATED PROPS ----------------
function StoryProp({ prop = "newspaper", frame }) {
  const bob = Math.sin(frame * 0.1) * 8;
  const pulse = 1 + Math.sin(frame * 0.14) * 0.03;

  switch (prop) {
    case "warship":
    case "ship":
      return (
        <g transform={`translate(0, ${bob})`}>
          <polygon points="-220,30 220,30 175,110 -185,110" fill="#475569" stroke={INK} strokeWidth="6" />
          <rect x="-120" y="-50" width="160" height="80" rx="8" fill="#64748B" stroke={INK} strokeWidth="6" />
          <rect x="-70" y="-110" width="60" height="60" rx="6" fill="#334155" stroke={INK} strokeWidth="5" />
          {/* Cannon */}
          <rect x="40" y="-22" width="120" height="18" rx="6" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <circle cx="-18" cy="-76" r="10" fill="#EF4444" stroke={INK} strokeWidth="4" />
        </g>
      );
    case "submarine":
      return (
        <g transform={`translate(0, ${bob})`}>
          <ellipse cx="0" cy="40" rx="220" ry="62" fill="#334155" stroke={INK} strokeWidth="6" />
          <rect x="-40" y="-60" width="85" height="60" rx="10" fill="#475569" stroke={INK} strokeWidth="6" />
          <path d="M 10 -60 V -95 H 35" stroke={INK} strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="-100" cy="40" r="14" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="-40" cy="40" r="14" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="20" cy="40" r="14" fill="#38BDF8" stroke={INK} strokeWidth="4" />
        </g>
      );
    case "soda_can":
      return (
        <g transform={`scale(${pulse})`}>
          <rect x="-75" y="-120" width="150" height="240" rx="24" fill="#DC2626" stroke={INK} strokeWidth="7" />
          <rect x="-75" y="-28" width="150" height="56" fill="#1D4ED8" stroke={INK} strokeWidth="5" />
          <circle cx="0" cy="0" r="42" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <path d="M -38 -6 Q 0 -22 38 -6" stroke="#DC2626" strokeWidth="10" fill="none" />
          <path d="M -38 8 Q 0 24 38 8" stroke="#1D4ED8" strokeWidth="10" fill="none" />
          <rect x="-60" y="-134" width="120" height="18" rx="8" fill="#CBD5E1" stroke={INK} strokeWidth="5" />
        </g>
      );
    case "money":
    case "vault":
      return (
        <g transform={`scale(${pulse})`}>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${(i - 1) * 52}, ${Math.abs(i - 1) * 18})`}>
              <rect x="-70" y="-42" width="140" height="84" rx="10" fill="#22C55E" stroke={INK} strokeWidth="6" />
              <circle cx="0" cy="0" r="24" fill="#86EFAC" stroke={INK} strokeWidth="4" />
              <text x="0" y="10" textAnchor="middle" fill={INK} fontSize="34" fontWeight="900">$</text>
            </g>
          ))}
        </g>
      );
    case "plane":
    case "rocket":
      return (
        <g transform={`translate(${Math.sin(frame * 0.08) * 18}, ${bob}) rotate(-8)`}>
          <ellipse cx="0" cy="0" rx="180" ry="38" fill="#F8FAFC" stroke={INK} strokeWidth="6" />
          <polygon points="-20,-10 50,-110 85,-10" fill="#3B82F6" stroke={INK} strokeWidth="6" />
          <polygon points="-160,0 -200,-68 -130,-10" fill="#EF4444" stroke={INK} strokeWidth="6" />
          <ellipse cx="115" cy="-8" rx="34" ry="14" fill="#38BDF8" stroke={INK} strokeWidth="4" />
        </g>
      );
    case "bird":
    case "emu":
      return (
        <g transform={`translate(${Math.sin(frame * 0.16) * 20}, ${Math.abs(Math.sin(frame * 0.24)) * -18})`}>
          <ellipse cx="0" cy="20" rx="68" ry="52" fill="#78350F" stroke={INK} strokeWidth="6" />
          <path d="M 35 -10 Q 52 -95 45 -135" stroke="#92400E" strokeWidth="22" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="-140" r="24" fill="#78350F" stroke={INK} strokeWidth="5" />
          <polygon points="68,-144 102,-136 68,-128" fill="#F59E0B" stroke={INK} strokeWidth="4" />
          <circle cx="56" cy="-146" r="5" fill="#FFF" />
          <line x1="-18" y1="70" x2="-24" y2="145" stroke="#F59E0B" strokeWidth="9" strokeLinecap="round" />
          <line x1="20" y1="70" x2="26" y2="145" stroke="#F59E0B" strokeWidth="9" strokeLinecap="round" />
        </g>
      );
    case "explosion":
    case "fire":
      return (
        <g transform={`scale(${1 + Math.sin(frame * 0.35) * 0.08})`}>
          <polygon points="0,-150 42,-58 142,-92 78,-8 158,56 54,68 62,158 -12,86 -98,144 -72,46 -160,12 -74,-44 -116,-132 -28,-74" fill="#F97316" stroke={INK} strokeWidth="6" />
          <polygon points="0,-88 26,-32 84,-52 44,-4 92,34 30,42 36,96 -8,52 -58,86 -42,26 -94,6 -44,-28 -68,-78 -16,-44" fill="#FACC15" stroke={INK} strokeWidth="5" />
        </g>
      );
    case "tower":
    case "building":
      return (
        <g>
          <rect x="-80" y="-140" width="160" height="280" rx="10" fill="#CBD5E1" stroke={INK} strokeWidth="6" />
          <polygon points="-96,-140 0,-210 96,-140" fill="#EF4444" stroke={INK} strokeWidth="6" />
          {[0, 1, 2, 3].map((r) => (
            <rect key={r} x="-46" y={-105 + r * 56} width="92" height="30" rx="5" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          ))}
        </g>
      );
    case "clock":
    case "dial":
      return (
        <g transform={`scale(${pulse})`}>
          <circle cx="0" cy="0" r="120" fill="#FFFFFF" stroke={INK} strokeWidth="8" />
          <circle cx="0" cy="0" r="98" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="4" />
          <line x1="0" y1="0" x2="0" y2="-70" stroke="#EF4444" strokeWidth="8" strokeLinecap="round" transform={`rotate(${frame * 6})`} />
          <line x1="0" y1="0" x2="54" y2="0" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <circle cx="0" cy="0" r="12" fill={INK} />
        </g>
      );
    case "trophy":
    case "crown":
      return (
        <g transform={`scale(${pulse})`}>
          <path d="M -85 -110 H 85 L 62 15 Q 0 55 -62 15 Z" fill="#FACC15" stroke={INK} strokeWidth="6" />
          <rect x="-18" y="34" width="36" height="58" fill="#EAB308" stroke={INK} strokeWidth="5" />
          <rect x="-64" y="92" width="128" height="30" rx="8" fill="#78350F" stroke={INK} strokeWidth="6" />
        </g>
      );
    case "phone":
      return (
        <g transform={`rotate(${Math.sin(frame * 0.7) * 5}) scale(${pulse})`}>
          <rect x="-85" y="-155" width="170" height="310" rx="26" fill="#1E293B" stroke={INK} strokeWidth="7" />
          <rect x="-68" y="-130" width="136" height="240" rx="14" fill="#0F172A" stroke="#475569" strokeWidth="4" />
          <circle cx="0" cy="-60" r="32" fill="#EF4444" stroke="#FFF" strokeWidth="4" />
          <rect x="-46" y="0" width="92" height="18" rx="6" fill="#F8FAFC" />
          <rect x="-34" y="34" width="68" height="14" rx="5" fill="#94A3B8" />
          <circle cx="0" cy="134" r="10" fill="#64748B" />
        </g>
      );
    case "window":
    case "door":
      return (
        <g transform={`scale(${pulse})`}>
          <rect x="-110" y="-150" width="220" height="300" rx="10" fill="#0F172A" stroke={INK} strokeWidth="7" />
          <rect x="-90" y="-130" width="84" height="122" fill="#1E293B" stroke="#475569" strokeWidth="4" />
          <rect x="6" y="-130" width="84" height="122" fill="#1E293B" stroke="#475569" strokeWidth="4" />
          <rect x="-90" y="8" width="84" height="122" fill="#1E293B" stroke="#475569" strokeWidth="4" />
          <rect x="6" y="8" width="84" height="122" fill="#1E293B" stroke="#475569" strokeWidth="4" />
          {/* Eerie handprint / eyes */}
          <circle cx="-48" cy="-68" r="10" fill="#EF4444" />
          <circle cx="-22" cy="-68" r="10" fill="#EF4444" />
        </g>
      );
    case "ghost":
      return (
        <g transform={`translate(0, ${bob * 1.4})`}>
          <path d="M -80 120 V -40 Q -80 -130 0 -130 Q 80 -130 80 -40 V 120 L 45 95 L 0 125 L -45 95 Z" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
          <circle cx="-26" cy="-50" r="13" fill={INK} />
          <circle cx="26" cy="-50" r="13" fill={INK} />
          <ellipse cx="0" cy="-10" rx="16" ry="22" fill={INK} />
        </g>
      );
    default: // newspaper / contract / map
      return (
        <g transform={`rotate(${Math.sin(frame * 0.08) * 3})`}>
          <rect x="-130" y="-150" width="260" height="300" rx="14" fill="#FEFCE8" stroke={INK} strokeWidth="6" />
          <rect x="-100" y="-120" width="200" height="44" rx="6" fill="#EF4444" stroke={INK} strokeWidth="4" />
          <rect x="-100" y="-56" width="200" height="18" rx="4" fill="#94A3B8" />
          <rect x="-100" y="-22" width="170" height="18" rx="4" fill="#94A3B8" />
          <rect x="-100" y="12" width="190" height="18" rx="4" fill="#94A3B8" />
          <rect x="-100" y="54" width="200" height="68" rx="8" fill="#BAE6FD" stroke={INK} strokeWidth="4" />
        </g>
      );
  }
}

// ---------------- 4. GRAVITY DAM CALLOUT LABEL & << REW ----------------
function CalloutLabel({ text, frame, fps }) {
  if (!text) return null;
  const pop = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 12, stiffness: 180 } });
  return (
    <div style={{
      position: "absolute", top: 360, right: 70,
      transform: `scale(${pop})`, opacity: pop,
      display: "flex", flexDirection: "column", alignItems: "flex-start",
    }}>
      <div style={{
        background: "#FFFFFF", color: INK, border: `5px solid ${INK}`,
        borderRadius: 18, padding: "14px 26px", fontSize: 34, fontWeight: 900,
        letterSpacing: 1, textTransform: "uppercase",
        boxShadow: "0 10px 0 rgba(17,24,39,0.22)",
      }}>
        {text}
      </div>
      <svg width="90" height="85" style={{ marginLeft: 30, marginTop: -2 }}>
        <path d="M 35 0 Q 20 45 6 76" stroke="#FFFFFF" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M 35 0 Q 20 45 6 76" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function RewindOverlay({ frame }) {
  if (frame > 10) return null;
  return (
    <AbsoluteFill style={{
      background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 4px, rgba(15,23,42,0.22) 4px, rgba(15,23,42,0.22) 10px)",
      pointerEvents: "none",
    }}>
      <div style={{
        position: "absolute", top: 90, left: 60,
        background: "#111827", color: "#FFFFFF", border: "4px solid #FFF",
        borderRadius: 12, padding: "10px 22px", fontSize: 34, fontWeight: 900,
      }}>
        {"<< REW"}
      </div>
    </AbsoluteFill>
  );
}

// ---------------- 5. CRISP OUTLINED CAPTIONS ----------------
function KineticCaptions({ line, localTime }) {
  const words = (line.text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const dur = Math.max(0.4, (line.end ?? 2) - (line.start ?? 0));
  const activeIdx = Math.min(words.length - 1, Math.floor((localTime / dur) * words.length));
  const chunkStart = Math.floor(activeIdx / 4) * 4;
  const chunk = words.slice(chunkStart, chunkStart + 4);

  return (
    <div style={{
      position: "absolute", left: 54, right: 54, bottom: 160,
      display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "12px 24px",
    }}>
      {chunk.map((w, i) => {
        const isActive = chunkStart + i === activeIdx;
        return (
          <span key={chunkStart + i} style={{
            fontSize: 64, fontWeight: 900, lineHeight: 1.15,
            color: isActive ? "#FACC15" : "#FFFFFF",
            WebkitTextStroke: "9px #111827",
            paintOrder: "stroke fill",
            textShadow: "0 6px 0 #111827, 0 12px 24px rgba(0,0,0,0.45)",
            transform: isActive ? "scale(1.08)" : "scale(1)",
            display: "inline-block",
          }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

// ---------------- 6. MAIN COMPOSITION ----------------
export const MotionShort = ({ lines = [], title = "ABSURD TRUE STORY", mouth = [], ctaText = null }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let activeIdx = lines.findIndex((l) => t >= l.start && t <= l.end);
  if (activeIdx === -1) {
    for (let i = lines.length - 1; i >= 0; i--) {
      if (t >= (lines[i].start ?? 0)) { activeIdx = i; break; }
    }
    if (activeIdx === -1) activeIdx = 0;
  }
  const active = lines[activeIdx] || lines[lines.length - 1] || { text: "", start: 0, end: 2 };
  const localTime = Math.max(0, t - (active.start ?? 0));
  const localFrame = Math.round(localTime * fps);
  const mouthOpen = mouth[frame] ?? 0;

  const isHook = activeIdx === 0;
  const isFinal = activeIdx === lines.length - 1 && lines.length > 2;
  const shakeX = active.shake && localFrame < 12 ? Math.sin(localFrame * 2.4) * (12 - localFrame) : 0;
  const shakeY = active.shake && localFrame < 12 ? Math.cos(localFrame * 2.9) * (9 - localFrame * 0.7) : 0;

  const enterSpring = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 120 } });
  const hasCast = Array.isArray(active.cast) && active.cast.length > 0;
  const speakerMember = hasCast ? active.cast.find((c) => c.isSpeaking) : null;
  const camOrigin = hasCast
    ? speakerMember ? `${Math.round((speakerMember.x / 1080) * 100)}% 60%` : "50% 58%"
    : activeIdx % 2 === 1 ? "62% 56%" : "36% 58%";
  const camScale = interpolate(localFrame, [0, 85], [1, hasCast && speakerMember ? 1.09 : 1.07], { extrapolateRight: "clamp" });

  // Single-narrator stage coordinates
  const pose = active.character?.pose || "stand";
  const baseCharX = pose === "point" ? 335 : pose === "panic" ? 260 + Math.sin(frame * 0.16) * 42 : 280;
  const charX = interpolate(enterSpring, [0, 1], [120, baseCharX]);
  const propX = interpolate(enterSpring, [0, 1], [920, 700]);
  const propScale = 0.85 + 0.15 * enterSpring;
  const isNight = active.backdrop === "night_room" || active.backdrop === "night_street" || active.theme === "danger";

  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden", backgroundColor: "#0F172A" }}>
      <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px) scale(${camScale})`, transformOrigin: camOrigin }}>
        <Backdrop kind={active.backdrop || "hills"} frame={frame} danger={active.theme === "danger"} />

        {/* Stage: either Multi-Character Series Cast or Single-Character Narrated Explainer */}
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          {hasCast ? (
            <>
              {active.prop && (
                <g transform={`translate(540, 690) scale(${0.62 * (0.85 + 0.15 * enterSpring)})`}>
                  <StoryProp prop={active.prop} frame={frame} />
                </g>
              )}
              {active.cast.map((member, idx) => {
                const stepForward = member.isSpeaking ? 1.42 : 1.24;
                const dir = member.flipX ? -1 : 1;
                const sway = member.isSpeaking ? 0 : Math.sin(frame * 0.06 + idx * 2) * 4;
                return (
                  <g
                    key={member.id || idx}
                    transform={`translate(${member.x + sway}, 1110) scale(${dir * stepForward}, ${stepForward})`}
                    opacity={member.isSpeaking || !speakerMember ? 1 : 0.9}
                  >
                    <CartoonCharacter character={member} mouthOpen={mouthOpen} frame={frame} localFrame={localFrame} />
                  </g>
                );
              })}
            </>
          ) : (
            <>
              <g transform={`translate(${propX}, 1080) scale(${propScale})`}>
                <StoryProp prop={active.prop || "newspaper"} frame={frame} />
              </g>
              <g transform={`translate(${charX}, 1110) scale(1.45)`}>
                <CartoonCharacter character={active.character} mouthOpen={mouthOpen} frame={frame} localFrame={localFrame} />
              </g>
            </>
          )}

          {/* Impact starburst on shock/shake beats */}
          {active.shake && localFrame < 9 && (
            <g transform={`translate(540, 720) scale(${1 + localFrame * 0.08})`} opacity={1 - localFrame / 9}>
              <polygon points="0,-90 22,-25 90,-40 35,8 78,70 0,32 -78,70 -35,8 -90,-40 -22,-25" fill="#FACC15" stroke={INK} strokeWidth="5" />
            </g>
          )}
        </svg>

        {/* Moody vignette for horror / night / danger scenes */}
        {isNight && (
          <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, transparent 45%, rgba(2,6,23,0.58) 100%)", pointerEvents: "none" }} />
        )}

        {/* Top Hook Title or Year/Stat Badge */}
        {isHook && (
          <div style={{
            position: "absolute", top: 110, left: 60, right: 60, textAlign: "center",
            fontSize: 56, fontWeight: 900, color: "#FFFFFF", lineHeight: 1.12,
            WebkitTextStroke: "8px #111827", paintOrder: "stroke fill",
            textShadow: "0 8px 0 #111827",
          }}>
            {title}
          </div>
        )}

        {!isHook && !isFinal && active.badge && (
          <div style={{
            position: "absolute", top: 120, left: "50%", transform: "translateX(-50%)",
            background: "#111827", color: "#FACC15", border: "4px solid #FFFFFF",
            borderRadius: 999, padding: "12px 30px", fontSize: 32, fontWeight: 900,
            letterSpacing: 1.5, textTransform: "uppercase", boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
          }}>
            {active.badge}
          </div>
        )}

        {!isFinal && <CalloutLabel text={active.callout} frame={localFrame} fps={fps} />}

        {isFinal && (
          <div style={{
            position: "absolute", top: 120, left: 70, right: 70,
            background: "#FACC15", color: INK, border: `5px solid ${INK}`,
            borderRadius: 24, padding: "22px 28px", textAlign: "center",
            fontSize: 34, fontWeight: 900, boxShadow: "0 10px 0 #111827",
          }}>
            {active.ctaText || ctaText || "FOLLOW FOR A WEIRD TRUE STORY EVERY DAY"}
          </div>
        )}
      </AbsoluteFill>

      {active.rewind && <RewindOverlay frame={localFrame} />}
      <KineticCaptions line={active} localTime={localTime} />
    </AbsoluteFill>
  );
};
