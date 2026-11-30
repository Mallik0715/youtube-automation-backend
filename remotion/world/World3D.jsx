// The whole story stage in 3D: picks the set for each line (setOf), places and animates the cast from the script
// (same rules as the 2D Skit: who talks, emotions, poses, walking in / out, jumps, hugs, holding things, sitting,
// hiding, driving) and directs the camera with a new shot every line (and every ~3 s inside long lines).
// Overlays (captions, phone chats, cards) stay in Skit.jsx on top of this.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { loadAll } from "./assets";
import { ASSETS, buildSet, setOf, timeOf } from "./sets";
import { makePerson } from "./people";
import { hash } from "./props";
import { LOOKS } from "../Character";
import {
  DEFAULT_CAST, PHASES, HOLDABLE, USE_ITEMS, SHOW_VERBS, CARRYING, LOOK_VERBS, smooth, actorOf, castOf,
  samePlace, sameSetting, talkAmount, stateLine, isHooded, gestureAmount, settingStart, poseState, currentLineIndex,
} from "../Skit";

const W = 1080, H = 1920;
const SEG = 3.2; // seconds per camera angle inside a long line
const BLINK = { A: [97, 20], B: [118, 61], C: [131, 7], D: [109, 44], E: [103, 33], F: [127, 90] };
const SLIPPER = { blue: "#5B8FD9", red: "#D63C3C", pink: "#F28AB2", white: "#F2F2F2", black: "#2B2D33", brown: "#7A4A2A", green: "#3F8F5F", yellow: "#F2B83E", grey: "#8A9099", gray: "#8A9099" };
const INTERACT_POSE = { hug: ["hug", "hug"], grab: ["reach", "shock"], push: ["push", "shock"], fight: ["push", "push"] };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
// "dived inside the car", "turned the key", "the engine died": from that line on (same place) they sit in the car
const CAR_IN = /\b(in(to)? (the|his|her|their|leo's|a|my) car|car door|passenger (door|seat)|driver'?s seat|dived inside|jumped in(to)?|got in|climbed in|turned the key|the engine|backseat|back seat|dashboard|steering wheel)\b/i;
const CAR_OUT = /\b(got out|jumped out|climbed out|stepped out|out of the car|ran from the car)\b/i;

/** Which sets (and so which assets) a video needs */
export function setsUsed(lines, scene) {
  const kinds = new Set();
  for (const l of lines) kinds.add(setOf(l.scene || scene, !!l.inCar)[0]);
  return [...kinds];
}

// ---------------- camera director ----------------
const SHOTS_TALK = ["close", "ots", "medium", "close", "low"];
const SHOTS_NARR = ["medium", "wide", "close", "drone"];
const SHOTS_CAR = ["carSide", "carChase", "carFront", "carSide", "carDrone"];

function pickShot(lines, idx, seg, scene, runStart, freshPlace, parked = false) {
  const line = lines[idx];
  const r = hash(idx * 7.13 + seg * 13.7 + 3);
  if (line.inCar) return seg === 0 && idx === runStart ? "carChase" : SHOTS_CAR[Math.floor(r * SHOTS_CAR.length)];
  if (parked) return ["carSide", "carFront", "carSide", "wide", "carFront"][Math.floor(r * 5)];
  if (line.feet) return "feet";
  if (freshPlace && idx === runStart && seg === 0) return "establish";
  const cast = castOf(line);
  const actor = actorOf(line);
  if (actor && cast.includes(actor)) {
    if (["scared", "surprised", "angry"].includes(line.emotion) && r < 0.45) return "low";
    if (line.act?.jump || line.act?.climb || line.move) return "wide";
    const list = line.speaker === "N" ? SHOTS_NARR : SHOTS_TALK;
    return cast.length < 2 && list[Math.floor(r * list.length)] === "ots" ? "close" : list[Math.floor(r * list.length)];
  }
  return ["wide", "establish", "drone", "medium"][Math.floor(r * 4)];
}

function shotCamera(kind, ctx, p, seedA) {
  const { set, heads, feet, actor, listener, facing, ride, center } = ctx;
  const cam = { pos: v3(0, 1.5, 6), look: center.clone(), fov: 38 };
  const side = (seedA - 0.5) * 2; // -1..1, varies the angle per shot
  const ahead = (from, dir, dist, up, look, fov) => { cam.pos.copy(from).addScaledVector(dir, dist); cam.pos.y += up; cam.look.copy(look); cam.fov = fov; };
  const audience = (who) => { const f = facing[who] || v3(0, 0, 1); return f.clone().lerp(v3(0, 0, 1), 0.45).normalize().applyAxisAngle(v3(0, 1, 0), side * 0.35); };
  switch (kind) {
    case "establish": {
      const e = set.establish;
      cam.pos.copy(e.from).addScaledVector(e.drift, p); cam.look.copy(e.to); cam.fov = 42; break;
    }
    case "drone": {
      const a = side * 1.2 + p * 0.25;
      cam.pos.set(center.x + Math.sin(a) * 9, center.y + 7 - p * 1.2, center.z + Math.cos(a) * 9); cam.look.copy(center); cam.fov = 40; break;
    }
    case "wide": {
      const d = v3(Math.sin(side * 0.4), 0, Math.cos(side * 0.4));
      ahead(center, d, 7.6 - p * 0.7, 0.4, v3(center.x, center.y + 0.1, center.z), 40); break;
    }
    case "medium": {
      const d = v3(Math.sin(side * 0.5), 0, Math.cos(side * 0.5));
      ahead(center, d, 4.4 - p * 0.4, 0.05, v3(center.x, center.y + 0.35, center.z), 38); break;
    }
    case "close": {
      const h = heads[actor] || center;
      ahead(h, audience(actor), 2.5 - p * 0.22, 0.02, h.clone().add(v3(0, 0.13, 0)), 32); break;
    }
    case "low": {
      const h = heads[actor] || center;
      ahead(h, audience(actor), 2.7 - p * 0.25, -0.95, h.clone().add(v3(0, 0.25, 0)), 42); break;
    }
    case "ots": {
      const a = heads[actor] || center, l = heads[listener] || center;
      const back = l.clone().sub(a).setY(0).normalize();
      const right = v3(-back.z, 0, back.x);
      cam.pos.copy(l).addScaledVector(back, 1.25).addScaledVector(right, side >= 0 ? 0.75 : -0.75); cam.pos.y += 0.15;
      cam.look.copy(a).add(v3(0, 0.14, 0)); cam.fov = 34; break;
    }
    case "feet": {
      const f = feet[ctx.feetOf] || center.clone().setY(0);
      ahead(f, audience(ctx.feetOf), 1.1, 0.16, f.clone().add(v3(0, 0.12, 0)), 48); break;
    }
    case "carSide": case "carFront": case "pov": case "carChase": case "carDrone": {
      const C = ride.root.position;
      const driverHead = ride.root.localToWorld(ride.seats.driver.clone().add(v3(0, 0.78, 0)));
      if (kind === "carSide") { cam.pos.set(C.x + 0.7 - p * 0.3, 1.25, C.z - 3.6); cam.look.copy(driverHead).add(v3(0, 0.12, 0)); cam.fov = 30; }
      if (kind === "carFront") { cam.pos.set(C.x + 5.2, 1.35, C.z - 0.7 + side * 0.4); cam.look.copy(driverHead); cam.fov = 26; }
      if (kind === "pov") { cam.pos.copy(driverHead).add(v3(0.2, 0.0, 0)); cam.look.set(C.x + 40, 0.9, C.z - 0.4); cam.fov = 55; }
      if (kind === "carChase") { cam.pos.set(C.x - 10 + p * 1.5, 2.6, C.z + 1.4 + side * 1.5); cam.look.set(C.x + 3, 0.9, C.z); cam.fov = 40; }
      if (kind === "carDrone") { cam.pos.set(C.x - 12, 14, C.z + 11); cam.look.set(C.x + 6, 0, C.z); cam.fov = 40; }
      break;
    }
  }
  // indoor: keep the camera inside the room
  if (set.bounds) {
    const b = set.bounds;
    cam.pos.x = Math.min(b.x[1], Math.max(b.x[0], cam.pos.x));
    cam.pos.y = Math.min(b.y[1], Math.max(b.y[0], cam.pos.y));
    cam.pos.z = Math.max(b.z[0], cam.pos.z);
  }
  return cam;
}

// ---------------- the stage (inside the canvas) ----------------
function Stage({ lines, scene, frame, fps, looks, mouth, assets }) {
  const { camera, scene: three, gl } = useThree();
  const t = frame / fps;
  const cache = useMemo(() => ({ sets: new Map(), people: new Map(), env: new Map(), stage: new THREE.Group() }), []);
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]);

  const idx = currentLineIndex(lines, t);
  const line = lines[idx];
  const next = lines[idx + 1];
  const sceneName = line.scene || scene;
  const details = (line.details || []).map((d) => String(d).toLowerCase());
  const [kind, variant] = setOf(sceneName, !!line.inCar);
  const time = timeOf(line.night, details) === "night" || line.light === "dark" ? "night" : timeOf(line.night, details);
  const setKey = `${kind}|${variant}|${time}|${details.filter((d) => /car|sheriff|police|taxi/.test(d)).join(",")}`;
  let set = cache.sets.get(setKey);
  if (!set) { set = buildSet(kind, variant, time, details, assets[kind]); cache.sets.set(setKey, set); }

  // swap the set into the stage
  if (cache.stage.userData.key !== setKey) {
    cache.stage.clear();
    cache.stage.add(set.root);
    cache.stage.userData.key = setKey;
    three.fog = set.fog;
    three.background = set.outdoor ? null : new THREE.Color(set.background || "#111");
    let env = cache.env.get(set.env);
    if (!env && assets[kind].hdris[set.env]) { env = pmrem.fromEquirectangular(assets[kind].hdris[set.env]).texture; cache.env.set(set.env, env); }
    three.environment = env || null;
    three.environmentIntensity = set.envIntensity ?? (time === "night" ? 0.25 : 0.6);
    gl.toneMappingExposure = time === "night" ? 1.15 : 1.0;
  }
  set.update(t);

  // ---- who is here and where ----
  const cast = castOf(line).filter((w) => LOOKS[w] || looks?.[w]);
  const person = (who) => {
    let pp = cache.people.get(who);
    if (!pp) { pp = makePerson(who, looks?.[who] ? { ...(LOOKS[who] || LOOKS.A), ...looks[who] } : LOOKS[who]); cache.people.set(who, pp); }
    return pp;
  };
  for (const pp of cache.people.values()) pp.root.removeFromParent();

  const runStart = settingStart(lines, idx, scene);
  const freshPlace = runStart === 0 || !samePlace(lines[runStart - 1], line);
  const arrive = runStart > 0 && freshPlace ? Math.min(1, (t - lines[runStart].start) / 1.0) : 1;
  const lineEnd = next ? next.start : line.end + 0.3;
  const level = mouth ? Math.max(mouth[frame] || 0, 0.6 * (mouth[frame - 1] || 0)) : null;
  const seated = line.seated || [];

  // holding (same rules as Skit.jsx)
  const holdInfo = (() => {
    const use = line.act?.use;
    const item = use ? USE_ITEMS[use] : line.chat ? (line.prop === "phone" ? ["phone", "look"] : null)
      : line.prop === "dog" ? (CARRYING.test(line.text) ? ["dog", "hug"] : null) : line.prop && HOLDABLE[line.prop];
    const who = actorOf(line);
    if (!item || !who || !cast.includes(who) || line.recap) return null;
    const at = use ? line.start : line.propAt ?? line.start;
    if (t < at) return null;
    const keeps = next && next.prop === line.prop && next.propHold && actorOf(next) === who;
    const kIn = line.propHold ? 1 : smooth((t - at) / 0.45);
    const kOut = keeps ? 1 : 1 - smooth((t - (lineEnd - 0.35)) / 0.35);
    const style = use ? item[1] : item[1] === "hug" ? "hug" : SHOW_VERBS.test(line.text) ? (item[1] === "carry" ? "carry" : "show") : LOOK_VERBS.test(line.text) ? "look" : item[1];
    return { who, item: item[0], style, k: Math.min(kIn, kOut) };
  })();

  // movement from the script
  const mover = line.move && !line.recap && cast.includes(actorOf(line)) ? actorOf(line) : null;
  const jumper = !line.recap && (line.act?.jump || line.act?.climb) && cast.includes(actorOf(line)) ? actorOf(line) : null;
  const moveT = t - line.start, moveDur = Math.max(0.6, lineEnd - line.start);
  const walkRamp = (k) => (k <= 0 || k >= 1 ? 0 : Math.min(1, k * 6 + 0.4, (1 - k) * 5));
  const toucher = line.act?.interact && cast.length > 1 && cast.includes(actorOf(line)) ? actorOf(line) : null;
  const touched = toucher ? cast[cast.indexOf(toucher) + (cast.indexOf(toucher) < cast.length - 1 ? 1 : -1)] : null;
  const touchK = toucher ? smooth((t - line.start) / 0.7) : 0;

  const marks = set.marks(Math.max(1, cast.length));
  const center = v3(0, 0, 0);
  marks.forEach((m) => center.add(m));
  center.divideScalar(marks.length || 1);
  const heads = {}, feet = {}, facing = {};
  const ride = set.ride;
  // in a car: the script says they drive (inCar), or the narration put them in a parked car earlier in this place
  let parkedIn = false;
  if (ride && !line.inCar && (kind === "street" || kind === "road")) {
    for (let j = runStart; j <= idx; j++) {
      const txt = lines[j].text || "";
      if (CAR_OUT.test(txt)) parkedIn = false;
      else if (CAR_IN.test(txt)) parkedIn = true;
    }
  }
  const inCar = (!!line.inCar || parkedIn) && ride;
  if (ride) { ride.root.userData.driving = !!line.inCar && !!ride; ride.root.userData.parked = parkedIn ? set.parkAt : null; set.update(t); }
  // who sits in it: up to two people, never the creepy one (it stays outside, looking in)
  const riders = inCar ? cast.filter((w) => !(looks?.[w]?.creepy || LOOKS[w]?.creepy)).slice(0, 2) : [];

  cast.forEach((who, i) => {
    const pp = person(who);
    const st = stateLine(lines, who, t);
    const ps = poseState(lines, who, t);
    const own = st && st.start <= t ? t - st.start : 9;
    const [blinkP, blinkO] = BLINK[who] || [100 + (who.charCodeAt(0) % 30), who.charCodeAt(0) % 50];
    const posKind = String(line.positions?.[who] || (line.act?.bend && who === actorOf(line) ? "bend" : "")).split(":")[0];
    const touchPose = toucher && touchK > 0.2 ? (who === toucher ? INTERACT_POSE[line.act.interact][0] : who === touched ? INTERACT_POSE[line.act.interact][1] : null) : null;
    const held = holdInfo && holdInfo.who === who ? holdInfo : null;
    const state = {
      t: t + (PHASES[who] || 0), phase: PHASES[who] || 0,
      emotion: st?.emotion || "neutral", talk: talkAmount(lines, who, t), voice: line.speaker === who ? level : null,
      gesture: gestureAmount(lines, who, t), blink: (frame + blinkO) % blinkP < 4,
      pose: touchPose || ps.pose, prevPose: touchPose ? ps.pose : ps.prevPose, poseK: touchPose ? Math.min(1, (touchK - 0.2) / 0.5) : ps.poseK,
      listening: actorOf(line) !== who && cast.includes(actorOf(line)), hooded: isHooded(lines, who, t), since: own,
      hold: held?.item || null, holdK: held?.k || 0, holdStyle: held?.style || "look", lookDown: held && ["look", "type", "write"].includes(held.style) ? held.k : 0,
      shoeColor: line.feet?.of === who ? SLIPPER[line.feet.color] || (line.feet.slippers ? "#5B8FD9" : null) : null,
      feetBackwards: line.feet?.of === who && !!line.feet.backwards,
      sit: seated.includes(who), crouch: posKind === "crouch" || posKind === "behind", sitFloor: posKind === "sitfloor",
      lie: posKind === "lie" || posKind === "under", bend: posKind === "bend", walk: 0, walkPhase: frame * 0.4 + (PHASES[who] || 0),
    };
    const root = pp.root;
    if (inCar && riders.includes(who)) {
      const seatIdx = riders.length > 1 ? 1 - riders.indexOf(who) : 0; // the second person drives
      // in the car: driver / passenger seat, facing forward (+x)
      ride.root.add(root);
      root.position.copy(seatIdx === 0 ? ride.seats.driver : ride.seats.passenger).add(v3(0, -0.5, 0));
      root.rotation.set(0, Math.PI / 2, 0);
      state.sit = true; state.driving = seatIdx === 0; state.gesture *= 0.4;
      facing[who] = v3(1, 0, 0);
    } else {
      cache.stage.add(root);
      const m = marks[i].clone();
      // face the group centre, turned a little toward the audience (+z)
      let dir = cast.length > 1 ? center.clone().sub(m).setY(0) : v3(0, 0, 1);
      if (dir.lengthSq() < 1e-4) dir = v3(0, 0, 1);
      dir.normalize().lerp(v3(0, 0, 1), cast.length > 1 ? 0.4 : 1).normalize();
      const sideSign = i < (cast.length - 1) / 2 ? -1 : 1;
      // arriving at a new place: walk in from the side
      if (arrive < 1) { m.x += sideSign * 2.2 * (1 - smooth(arrive)); state.walk = Math.min(1, (1 - arrive) * 3); dir = v3(-sideSign, 0, 0.3).normalize(); }
      if (who === jumper) {
        if (line.act.jump) { const k = (moveT - 0.25) / 1.0; m.x += sideSign * 3 * smooth(k); m.y += k > 0 && k < 1 ? 1.1 * Math.sin(Math.PI * k) : 0; }
        if (line.act.climb) { const k = moveT / Math.max(1.2, moveDur); m.y += 2.4 * smooth(k); state.climb = k > 0 && k < 1; dir = v3(0, 0, -1); }
      }
      if (who === mover && !jumper) {
        if (line.move === "in") { const k = moveT / Math.min(1.5, moveDur * 0.7); m.x += sideSign * 4.5 * (1 - smooth(k)); state.walk = Math.max(state.walk, walkRamp(k)); if (k < 1) dir = v3(-sideSign, 0, 0.2).normalize(); }
        if (line.move === "out") { const k = (moveT - 0.3) / 1.8; m.x += sideSign * 5.5 * smooth(k); if (k > 0 && k < 1) { state.walk = walkRamp(k); dir = v3(sideSign, 0, 0.2).normalize(); } }
        if (line.move === "pace") { const k = moveT / 1.1; m.x -= sideSign * 0.6 * smooth(k); state.walk = Math.max(state.walk, walkRamp(k)); }
        state.run = !!line.run;
      }
      if (toucher && (who === toucher || who === touched)) {
        const a = marks[cast.indexOf(toucher)], b = marks[cast.indexOf(touched)];
        const gap = a.distanceTo(b) - (line.act.interact === "hug" ? 0.45 : 0.7);
        const d2 = b.clone().sub(a).setY(0).normalize();
        if (line.act.interact === "hug") m.addScaledVector(d2, (who === toucher ? 1 : -1) * Math.max(0, gap / 2) * touchK);
        else if (who === toucher) m.addScaledVector(d2, Math.max(0, gap) * touchK);
        if (line.act.interact === "push" && who === touched) m.addScaledVector(d2, 0.9 * smooth((t - line.start - 0.6) / 0.35));
        dir = (who === toucher ? d2 : d2.clone().negate());
        state.walk = Math.max(state.walk, touchK > 0.05 && touchK < 0.95 ? 1 : 0);
      }
      const posObj = String(line.positions?.[who] || "").split(":")[1];
      const hideAt = posKind === "under" && set.spots?.[posObj || "bed"];
      if (hideAt) { m.copy(hideAt); dir = v3(0, 0, 1); } // lying under it, head toward the room (+z)
      else if (state.lie) { m.z += 0.3; }
      root.position.copy(m);
      root.rotation.set(0, Math.atan2(dir.x, dir.z) + (state.lie ? Math.PI : 0), 0);
      facing[who] = dir;
    }
    pp.update(state);
    root.updateMatrixWorld(true);
    heads[who] = pp.headWorld();
    feet[who] = root.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.05, 0));
  });

  // ---- camera ----
  const seg = Math.max(0, Math.floor((t - line.start) / SEG));
  const segStart = line.start + seg * SEG;
  const segEnd = Math.min(lineEnd, segStart + SEG);
  const p = Math.max(0, Math.min(1, (t - segStart) / Math.max(0.3, segEnd - segStart)));
  let kindShot = pickShot(lines, idx, seg, scene, runStart, freshPlace, parkedIn);
  const prevKind = seg > 0 ? pickShot(lines, idx, seg - 1, scene, runStart, freshPlace) : idx > 0 ? pickShot(lines, idx - 1, 0, scene, runStart, freshPlace) : null;
  if (kindShot === prevKind && kindShot !== "establish") kindShot = { close: "medium", medium: "close", ots: "medium", low: "close", wide: "medium", drone: "wide", carSide: "carChase", carChase: "carSide", carFront: "pov", pov: "carFront", carDrone: "carSide" }[kindShot] || kindShot;
  const headC = v3(0, 0, 0);
  const names = Object.keys(heads);
  names.forEach((w) => headC.add(heads[w]));
  if (names.length) headC.divideScalar(names.length); else headC.set(center.x, 1.4, center.z);
  const actor = cast.includes(actorOf(line)) ? actorOf(line) : cast[0];
  const listener = cast.find((w) => w !== actor) || actor;
  const camShot = shotCamera(kindShot, { set, heads, feet, actor, listener, facing, ride, center: headC, feetOf: line.feet?.of || actor }, p, hash(idx * 3.3 + seg * 5.1));
  if (line.fx === "shake") {
    const k = Math.max(0, 1 - (t - line.start) / 1.2);
    camShot.pos.add(v3(Math.sin(t * 61) * 0.06 * k, Math.sin(t * 47) * 0.05 * k, 0));
  }
  camera.position.copy(camShot.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(camShot.look);
  if (camera.fov !== camShot.fov) { camera.fov = camShot.fov; camera.updateProjectionMatrix(); }
  if (set.sky) set.sky.update(t, camera);
  // a room's front-facing walls hide nothing, but a side wall right behind the camera is see-through
  if (set.walls) {
    set.walls.left.visible = camera.position.x > -2.9;
    set.walls.right.visible = camera.position.x < 2.9;
  }
  return <primitive object={cache.stage} dispose={null} />;
}

/** Loads the assets this video needs (once), then renders the stage */
export function World3D({ lines, scene, frame, fps, looks, mouth }) {
  const kinds = useMemo(() => setsUsed(lines, scene), [lines, scene]);
  const [assets, setAssets] = useState(null);
  const [handle] = useState(() => delayRender("3D world assets", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    let alive = true;
    Promise.all(kinds.map((k) => loadAll(ASSETS[k]).then((a) => [k, a]))).then((list) => {
      if (!alive) return;
      setAssets(Object.fromEntries(list));
      continueRender(handle);
    });
    return () => { alive = false; };
  }, [kinds, handle]);
  if (!assets) return <AbsoluteFill style={{ background: "#000" }} />;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, near: 0.05, far: 6000, position: [0, 1.6, 6] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}>
        <Stage lines={lines} scene={scene} frame={frame} fps={fps} looks={looks} mouth={mouth} assets={assets} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
}
