import React from "react";
import { AbsoluteFill } from "remotion";

// On-screen actions driven by the narration (services/sceneDetails.js lineActions / lineMessage):
// a door in the room that opens / slams / gets knocked on, a phone screen with the text messages,
// the face peeking under the bed, a moving car with people inside, and a cartoon scuffle cloud.
const INK = "#262626";
const O = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round", strokeLinecap: "round" };
const ease = (k) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, k)));

/**
 * A door on the left wall of the room (canvas 1080x1920, floor line 1380).
 * door: { state: "open" | "closed", action: "open" | "close" | "knock" | null }, t = seconds into the line
 */
export function DoorOverlay({ door, t, night }) {
  if (!door) return null;
  const opening = door.action === "open" ? ease(t / 0.9) : door.state === "open" ? 1 : 0;
  const closing = door.action === "close" ? 1 - ease(t / 0.25) : null;
  const open = closing !== null ? closing : opening; // 0 = shut, 1 = wide open
  const knock = door.action === "knock" && t < 2.2 ? Math.max(0, Math.sin(t * 30)) * (Math.floor(t * 3) % 2 ? 0 : 1) : 0;
  const slam = door.action === "close" && t > 0.25 && t < 0.55 ? Math.sin((t - 0.25) * 60) * 8 : 0;
  const x = 40, y = 700, w = 240, h = 680;
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g transform={`translate(${slam} 0)`}>
        {/* frame and the dark (or lit) space behind the door */}
        <rect x={x - 22} y={y - 22} width={w + 44} height={h + 22} fill="#E8DCC0" {...O} />
        <rect x={x} y={y} width={w} height={h} fill={night ? "#07080E" : "#2B2530"} />
        {open > 0.05 && <path d={`M${x + w} ${y} L${x + w + 260 * open} ${y + h + 160} L${x + w} ${y + h + 160} Z`} fill={night ? "#FFE3A3" : "#FFF3D6"} opacity={0.12 * open} />}
        {/* the door itself, swinging into the room (narrower as it opens) */}
        <g transform={`translate(${x} ${y}) scale(${1 - 0.82 * open} 1) translate(${knock * 4} 0)`}>
          <rect x="0" y="0" width={w} height={h} fill="#9A6B47" {...O} />
          <rect x="26" y="40" width={w - 52} height={h * 0.38} rx="6" fill="#8A5A3C" {...O} strokeWidth="4" />
          <rect x="26" y={h * 0.48} width={w - 52} height={h * 0.46} rx="6" fill="#8A5A3C" {...O} strokeWidth="4" />
          <circle cx={w - 28} cy={h * 0.52} r="13" fill="#E8C35A" {...O} strokeWidth="4" />
        </g>
      </g>
      {door.action === "knock" && t < 2.4 && [0, 1].map(i => (
        <text key={i} x={x + w + 40} y={y + 220 + i * 90} fontSize="62" fontWeight="900" fill="#fff" stroke={INK} strokeWidth="10" paintOrder="stroke"
          fontFamily="Arial Black, sans-serif" opacity={t > i * 0.45 ? 1 : 0} transform={`rotate(${i ? 6 : -6} ${x + w + 120} ${y + 200 + i * 90})`}>KNOCK</text>
      ))}
    </svg>
  );
}

/**
 * Phone screen with the conversation: chat = [{ from, text }] (text null = "new message" notification).
 * The newest message pops in with a "typing..." moment first.
 */
export function PhoneScreen({ chat, t }) {
  if (!chat || !chat.length) return null;
  // a notification followed by the same person's message is one bubble
  const msgs = chat.filter((m, i) => m.text || !(chat[i + 1] && chat[i + 1].from === m.from));
  const last = msgs[msgs.length - 1];
  const showLast = t > 0.5;
  const slide = ease(t / 0.35);
  const color = (from) => (/unknown|hidden|private/i.test(from) ? "#3A3D45" : "#2E7DF6");
  return (
    <div style={{
      position: "absolute", left: 230, top: 760 + (1 - slide) * 950, width: 620, height: 980, pointerEvents: "none",
      filter: "drop-shadow(0 28px 44px rgba(0,0,0,0.55))",
    }}>
      <svg viewBox="0 0 620 980" width="620" height="980">
        {/* phone outer frame + subtle side buttons */}
        <rect x="0" y="200" width="8" height="72" rx="4" fill="#2B2F3A" />
        <rect x="0" y="290" width="8" height="72" rx="4" fill="#2B2F3A" />
        <rect x="612" y="240" width="8" height="105" rx="4" fill="#2B2F3A" />
        <rect x="8" y="6" width="604" height="968" rx="74" fill="#181A20" stroke={INK} strokeWidth="10" />
        <rect x="28" y="26" width="564" height="928" rx="56" fill="#0F1117" />
        {/* status bar + Dynamic Island */}
        <text x="64" y="68" fontSize="24" fontWeight="700" fill="#E5E7EB" fontFamily="Arial, sans-serif">9:41</text>
        <rect x="235" y="42" width="150" height="34" rx="17" fill="#000" />
        <circle cx="355" cy="59" r="7" fill="#1E293B" />
        <rect x="500" y="50" width="44" height="20" rx="5" fill="none" stroke="#E5E7EB" strokeWidth="3" />
        <rect x="504" y="54" width="32" height="12" rx="2" fill="#34D399" />
        <rect x="546" y="56" width="4" height="8" rx="2" fill="#E5E7EB" />
        {/* chat header */}
        <rect x="28" y="92" width="564" height="96" fill="#171A23" />
        <line x1="28" y1="188" x2="592" y2="188" stroke="#262A36" strokeWidth="2" />
        <circle cx="88" cy="140" r="30" fill={color(last.from)} />
        <text x="88" y="151" textAnchor="middle" fontSize="32" fontWeight="900" fill="#fff" fontFamily="Arial, sans-serif">{last.from.slice(0, 1).toUpperCase()}</text>
        <text x="134" y="137" fontSize="34" fontWeight="700" fill="#F9FAFB" fontFamily="Arial, sans-serif">{last.from}</text>
        <text x="134" y="166" fontSize="21" fontWeight="600" fill="#9CA3AF" fontFamily="Arial, sans-serif">iMessage · now</text>
      </svg>
      <div style={{
        position: "absolute", left: 52, right: 52, top: 205, bottom: 56,
        display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 16,
        fontFamily: "Arial, Helvetica, sans-serif", fontSize: 36, lineHeight: 1.24,
      }}>
        {msgs.map((m, i) => {
          const isLast = i === msgs.length - 1;
          if (isLast && !showLast) {
            return <div key={i} style={{ alignSelf: "flex-start", background: "#262A36", color: "#E5E7EB", borderRadius: 28, padding: "14px 26px", fontSize: 44, letterSpacing: 6 }}>{".".repeat(1 + Math.floor(t * 8) % 3)}</div>;
          }
          return (
            <div key={i} style={{ alignSelf: "flex-start", maxWidth: "88%" }}>
              {(i === 0 || msgs[i - 1].from !== m.from) && <div style={{ fontSize: 24, color: "#9CA3AF", margin: "0 0 6px 10px", fontWeight: 700 }}>{m.from}</div>}
              <div style={{
                background: color(m.from), color: "#fff", borderRadius: 28, padding: "18px 26px", fontWeight: 600,
                boxShadow: "0 6px 16px rgba(0,0,0,0.3)",
                transform: isLast ? `scale(${0.82 + 0.18 * ease((t - 0.5) / 0.2)})` : undefined, transformOrigin: "0% 100%",
              }}>
                {m.text || "📩 New message"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Under-the-bed view with a face peeking in sideways from the edge of the bed: children = the face */
export function PeekShot({ t, night, children }) {
  const k = ease(t / 1.4);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        <rect width="1080" height="1920" fill={night ? "#2A2640" : "#A47751"} />
        <rect width="1080" height="640" fill="#14111A" />
        {[0, 1, 2, 3, 4].map(i => <rect key={i} x={i * 240} y="0" width="140" height="620" fill="#1E1A24" />)}
        <rect y="620" width="1080" height="44" fill="#6B4E3A" stroke={INK} strokeWidth="6" />
      </svg>
      {/* the face slides down past the edge of the bed, upside down, looking straight at us */}
      <div style={{ position: "absolute", left: 140, top: -1900 + 1200 * k, width: 800, height: 1800 }}>
        {children}
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
}

/** Side view of a car on the road; seats = the people inside (rendered characters), scenery scrolls past */
export function CarShot({ frame, night, seats }) {
  const scroll = (frame * 22) % 1080;
  return (
    <AbsoluteFill style={{ backgroundColor: night ? "#141C3F" : "#8FD0F5" }}>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        <rect width="1080" height="1100" fill={night ? "#141C3F" : "#8FD0F5"} />
        {[0, 1].map(k => (
          <g key={k} transform={`translate(${-scroll + k * 1080} 0)`}>
            {[60, 300, 520, 780, 980].map((x, i) => (
              night
                ? <rect key={i} x={x} y={760 - (i % 3) * 120} width="150" height={420 + (i % 3) * 120} fill="#232B52" />
                : <g key={i}><rect x={x + 60} y="820" width="30" height="300" fill="#8A5A3C" /><circle cx={x + 75} cy="780" r="110" fill="#5DB65E" stroke={INK} strokeWidth="6" /></g>
            ))}
            {night && [100, 400, 700, 950].map(x => <rect key={x} x={x} y="840" width="30" height="40" fill="#FFD86B" />)}
          </g>
        ))}
        <rect y="1100" width="1080" height="820" fill="#5E6670" />
        {[0, 1].map(k => <g key={k} transform={`translate(${-(frame * 40) % 1080 + k * 1080} 0)`}>{[0, 270, 540, 810].map(x => <rect key={x} x={x} y="1560" width="150" height="22" fill="#F2F2F2" />)}</g>)}
      </svg>
      {/* people inside, then the car body over them (they show through the windows) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${Math.sin(frame * 0.5) * 3}px)` }}>
        {/* only the part above the doors can be seen */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1080, overflow: "hidden" }}>{seats}</div>
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <path d="M60 1180 L60 1000 Q70 900 200 880 L330 700 Q370 650 450 650 L760 650 Q830 650 870 710 L960 880 Q1040 900 1040 1000 L1040 1180 Z M370 870 L450 730 Q470 700 500 700 L590 700 L590 870 Z M630 870 L630 700 L740 700 Q780 700 800 740 L860 870 Z"
            fill="#C0392B" fillRule="evenodd" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
          <path d="M370 870 L450 730 Q470 700 500 700 L590 700 L590 870 Z M630 870 L630 700 L740 700 Q780 700 800 740 L860 870 Z" fill="#BFE3F5" opacity="0.25" />
          <line x1="610" y1="700" x2="610" y2="1170" stroke={INK} strokeWidth="6" />
          {[260, 860].map(x => (
            <g key={x} transform={`translate(${x} 1190) rotate(${frame * 25})`}>
              <circle r="105" fill={INK} /><circle r="48" fill="#9AA5AA" stroke={INK} strokeWidth="6" />
              <line x1="-48" y1="0" x2="48" y2="0" stroke={INK} strokeWidth="6" />
            </g>
          ))}
          <rect x="980" y="960" width="50" height="36" rx="8" fill="#FFE082" stroke={INK} strokeWidth="5" />
          {night && <path d="M1030 978 L1080 930 L1080 1030 Z" fill="#FFF3B0" opacity="0.5" />}
        </svg>
      </div>
    </AbsoluteFill>
  );
}

/** Cartoon scuffle: a dust cloud with stars, arms and legs flying out of it */
export function FightCloud({ x, y, frame }) {
  const puff = (i) => 60 + Math.sin(frame * 0.8 + i) * 14;
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <g transform={`translate(${x} ${y})`}>
        {[[-120, 0], [-40, -90], [80, -60], [130, 40], [20, 80], [-90, 90]].map(([dx, dy], i) => (
          <circle key={i} cx={dx} cy={dy} r={puff(i) + 40} fill="#E8E2D6" stroke={INK} strokeWidth="7" />
        ))}
        <circle cx="0" cy="0" r="120" fill="#E8E2D6" />
        {[0, 1, 2].map(i => {
          const a = frame * 0.3 + i * 2.1;
          return <path key={i} transform={`translate(${Math.cos(a) * 110} ${Math.sin(a) * 90 - 40}) rotate(${frame * 9})`}
            d="M0 -26 L7 -8 L26 -8 L11 4 L17 23 L0 12 L-17 23 L-11 4 L-26 -8 L-7 -8 Z" fill="#FFE27A" stroke={INK} strokeWidth="5" />;
        })}
        <rect x={-170 + Math.sin(frame * 1.3) * 30} y="-20" width="80" height="26" rx="13" fill="#F4C9A6" stroke={INK} strokeWidth="5" transform={`rotate(${frame * 7})`} />
        <rect x={110} y={40 + Math.cos(frame * 1.1) * 20} width="80" height="26" rx="13" fill="#3B4A6B" stroke={INK} strokeWidth="5" />
      </g>
    </svg>
  );
}
