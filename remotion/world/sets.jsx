// The 3D sets. Every scene name the scripts use maps to one of five builders (road, street, park, room, basement)
// with a variant (bedroom / kitchen / office..., forest / beach / snow...). A set returns where people stand
// (marks), a wide establishing view, its lights, and an update(t) for anything that moves.
// Convention: the action happens near the origin, the "audience" side is +z, ground is y = 0.
import * as THREE from "three";
import { cloneModel, pbr } from "./assets";
import { hash, std, mesh, tree, bush, car, building, fencePosts, telephonePole, cropMaterial, signBoard, skyFor, paint, airplane, volcano, palmTree, oceanWater } from "./props";

// scene name -> [builder, variant]
const SET_OF = {
  road: ["road", "fields"], highway: ["road", "fields"], desert: ["park", "desert"],
  street: ["street", "town"], village: ["street", "village"], gate: ["street", "village"], mall: ["street", "town"], city: ["street", "town"],
  park: ["park", "park"], forest: ["park", "forest"], camp: ["park", "forest"], cliff: ["park", "forest"],
  island: ["park", "beach"], shore: ["park", "beach"], beach: ["park", "beach"], ocean: ["park", "ship"], sea: ["park", "ship"],
  ship: ["park", "ship"], navy: ["park", "ship"], boat: ["park", "ship"], warship: ["park", "ship"], vessel: ["park", "ship"],
  snow: ["park", "snow"], deck: ["park", "ship"],
  airplane: ["airplane", "sky"], plane: ["airplane", "sky"], sky: ["airplane", "sky"], flight: ["airplane", "sky"], airport: ["airplane", "sky"],
  volcano: ["volcano", "eruption"], lava: ["volcano", "eruption"],
  bedroom: ["room", "bedroom"], room: ["room", "bedroom"], home: ["room", "living"], kitchen: ["room", "kitchen"],
  cabin: ["room", "cabin"], lighthouse: ["room", "cabin"], office: ["room", "office"], meeting: ["room", "office"],
  classroom: ["room", "office"], hospital: ["room", "hospital"], shop: ["room", "shop"], canteen: ["room", "kitchen"],
  cafe: ["room", "kitchen"], museum: ["room", "office"], bank: ["room", "office"], lift: ["room", "office"],
  corridor: ["room", "office"], train: ["room", "office"],
  controlroom: ["basement", "control"], basement: ["basement", "control"], lab: ["basement", "control"],
  workshop: ["basement", "control"], radio: ["basement", "control"], tunnel: ["basement", "tunnel"],
  drain: ["basement", "tunnel"], cave: ["basement", "cave"], icecave: ["basement", "cave"], underwater: ["park", "beach"],
};
export const setOf = (scene, inCar) => (inCar ? ["road", "fields"] : SET_OF[scene] || ["room", "bedroom"]);

const OUTDOOR = new Set(["road", "street", "park", "airplane", "volcano"]);
export const ASSETS = {
  road: { textures: ["asphalt_02", "leafy_grass"], hdris: ["citrus_orchard_road_puresky", "belfast_sunset_puresky", "blue_lagoon_night"], models: ["grass_medium_01"] },
  street: { textures: ["asphalt_02", "concrete_tiles", "red_brick_03", "painted_plaster_wall"], hdris: ["kloppenheim_02_puresky", "belfast_sunset_puresky", "blue_lagoon_night"], models: ["street_lamp_01", "painted_wooden_bench", "barrel_03"] },
  park: { textures: ["leafy_grass", "dirt"], hdris: ["citrus_orchard_road_puresky", "belfast_sunset_puresky", "blue_lagoon_night"], models: ["painted_wooden_bench", "street_lamp_01", "fern_02", "grass_medium_01"] },
  airplane: { textures: [], hdris: ["citrus_orchard_road_puresky", "belfast_sunset_puresky", "blue_lagoon_night"], models: [] },
  volcano: { textures: [], hdris: ["belfast_sunset_puresky", "citrus_orchard_road_puresky", "blue_lagoon_night"], models: [] },
  room: { textures: ["laminate_floor_02", "painted_plaster_wall", "wood_planks"], hdris: ["cayley_interior"], models: ["old_bed_frame", "drawer_cabinet", "desk_lamp_arm_01", "wooden_bookshelf_worn", "sofa_02", "modern_coffee_table_01", "metal_office_desk", "dining_chair_02", "potted_plant_02"] },
  basement: { textures: ["brushed_concrete", "concrete_tiles"], hdris: ["cayley_interior"], models: ["metal_office_desk", "wooden_crate_01", "barrel_03", "wooden_bookshelf_worn", "dining_chair_02"] },
};

/** Time of day from the line: night, "sunset" / "evening" details, or day */
export function timeOf(night, details = []) {
  if (night) return "night";
  return details.some((d) => /sunset|evening|golden/i.test(String(d))) ? "golden" : "day";
}

/** Where 1-3 people stand: around `c`, side by side along x, turned a little toward each other */
function marksAround(c, spread = 1.5) {
  // a tall 9:16 frame: people stand close together so a two-shot holds both
  spread = Math.min(spread, 0.95);
  return (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = c.x + (i - (n - 1) / 2) * spread;
      out.push(new THREE.Vector3(x, c.y, c.z + (n === 3 && i === 1 ? -0.5 : 0)));
    }
    return out;
  };
}

// ---------------- lights ----------------
function outdoorLights(time, root, sunDir, center) {
  const sunC = { day: "#fff1dc", golden: "#ffb36b", night: "#8fa8ff" }[time];
  const sun = new THREE.DirectionalLight(sunC, { day: 3.2, golden: 2.6, night: 0.35 }[time]);
  sun.position.copy(center).addScaledVector(sunDir, 60);
  if (time === "golden") sun.position.y = Math.max(sun.position.y, 10);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera; s.left = -18; s.right = 18; s.top = 18; s.bottom = -18; s.near = 1; s.far = 160;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  root.add(sun, sun.target);
  root.add(new THREE.HemisphereLight({ day: "#cfe3ff", golden: "#ffd3b0", night: "#30406e" }[time], { day: "#6b5a40", golden: "#5a4030", night: "#10121a" }[time], { day: 0.9, golden: 0.7, night: 0.35 }[time]));
  return sun;
}

function fogFor(time, near = 40, far = 420) {
  return new THREE.Fog({ day: "#cfdcea", golden: "#f0c49a", night: "#0b1022" }[time], near, far);
}

const ground = (w, d, mat, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m; };

/** Instanced grass clumps (Poly Haven grass_medium_01) scattered over an area, skipping a keep-out test */
function grassField(src, area, count, keepOut = () => false, seed = 1) {
  const g = new THREE.Group();
  if (!src) return g;
  let meshSrc = null;
  src.traverse((o) => { if (o.isMesh && !meshSrc) meshSrc = o; });
  if (!meshSrc) return g;
  const inst = new THREE.InstancedMesh(meshSrc.geometry, meshSrc.material, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) {
    p.set(area[0] + hash(seed + i * 1.37) * (area[1] - area[0]), 0, area[2] + hash(seed + i * 2.11) * (area[3] - area[2]));
    if (keepOut(p)) continue;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i * 4.3) * Math.PI * 2);
    const k = 0.8 + hash(i * 5.9) * 0.8;
    s.set(k, k, k);
    m.compose(p, q, s);
    inst.setMatrixAt(n++, m);
  }
  inst.count = n;
  inst.receiveShadow = true;
  g.add(inst);
  return g;
}

// ---------------- ROAD: a straight country road through fields ----------------
function buildRoad(A, time, variant, details) {
  const root = new THREE.Group();
  const sky = skyFor(time);
  root.add(sky.root);
  const L = 700;
  const road = ground(L, 7.2, pbr(A.textures.asphalt_02, { w: L, h: 7.2, tile: 4, color: "#b8b8b8" }));
  road.position.y = 0.005;
  root.add(road);
  // lane markings: double yellow centre, white edges
  const yellow = std("#e8b923", { roughness: 0.6 }), white = std("#f2f2ee", { roughness: 0.6 });
  for (const z of [-0.08, 0.08]) { const m = ground(L, 0.1, yellow, 0.012); m.position.z = z; root.add(m); }
  for (const z of [-3.35, 3.35]) { const m = ground(L, 0.14, white, 0.012); m.position.z = z; root.add(m); }
  // verges and fields
  const grassM = pbr(A.textures.leafy_grass, { w: L, h: 10, tile: 3, color: "#a8c878" });
  for (const z of [-8.6, 8.6]) { const g = ground(L, 10, grassM, 0); g.position.z = z; root.add(g); }
  const crops = cropMaterial("wheat"), crops2 = cropMaterial("green");
  const f1 = ground(L, 300, crops(L, 300), -0.01); f1.position.z = -163.5; root.add(f1);
  const f2 = ground(L, 300, crops2(L, 300), -0.01); f2.position.z = 163.5; root.add(f2);
  const fz = [-13.4, 13.4];
  for (const z of fz) { const f = fencePosts(160); f.position.z = z; root.add(f); }
  for (let x = -200; x <= 200; x += 42) { const p = telephonePole(); p.position.set(x, 0, -12); root.add(p); }
  // a big roadside tree near the action, more trees down the road
  const big = tree(3, 11, { leaf: "#4f8a2c" }); big.position.set(6.5, 0, 7.5); root.add(big);
  for (let i = 0; i < 10; i++) { const t = tree(10 + i, 7 + hash(i) * 4); t.position.set(-180 + i * 40 + hash(i * 3) * 15, 0, (i % 2 ? 1 : -1) * (16 + hash(i * 7) * 10)); root.add(t); }
  root.add(grassField(A.models.grass_medium_01, [-25, 25, 4, 12], 260, (p) => Math.abs(p.z) < 3.9, 3));
  root.add(grassField(A.models.grass_medium_01, [-25, 25, -12, -4], 200, (p) => Math.abs(p.z) < 3.9, 9));
  // the car driving along the near lane (+x), used for in-car lines
  const ride = car({ color: details.includes("car") ? "#1e1f24" : "#c0392b", kind: "suv", style: details.find((d) => /sheriff|police|taxi/.test(d)) || null });
  ride.root.position.set(0, 0, 1.75);
  root.add(ride.root);
  const sun = outdoorLights(time, root, sky.sunDir, new THREE.Vector3(0, 0, 3));
  let heads = null;
  if (time === "night") {
    heads = new THREE.SpotLight("#fff4d8", 60, 90, 0.45, 0.6, 1.4);
    heads.position.set(2.4, 0.8, 0); heads.target.position.set(30, 0, 0);
    ride.root.add(heads, heads.target);
    ride.lights.head.emissiveIntensity = 3; ride.lights.tail.emissiveIntensity = 2;
  }
  const marks = marksAround(new THREE.Vector3(1.5, 0, 5.4), 1.45);
  return {
    root, sky, sun, outdoor: true, env: { day: "citrus_orchard_road_puresky", golden: "belfast_sunset_puresky", night: "blue_lagoon_night" }[time],
    fog: fogFor(time, 60, 520), marks, ride, parkAt: new THREE.Vector3(-0.5, 0, 1.75),
    establish: { from: new THREE.Vector3(-16, 9, 22), to: new THREE.Vector3(4, 1, 2), drift: new THREE.Vector3(6, -2, -4) },
    update(t) {
      if (ride.root.userData.parked) ride.root.position.copy(ride.root.userData.parked);
      else if (ride.root.userData.driving) {
        ride.root.position.x = (t * 13) % 300 - 150;
        for (const w of ride.wheels) w.rotation.z = -t * 13 / 0.38;
      } else ride.root.position.x = -2.5;
      if (ride.root.userData.siren) ride.root.userData.siren.forEach((m, i) => (m.emissiveIntensity = (Math.floor(t * 4) + i) % 2 ? 3 : 0.2));
    },
  };
}

// ---------------- STREET: a small-town main street ----------------
const SHOP_NAMES = ["BAKERY", "HARDWARE", "DINER", "BARBER", "BOOKS", "PHARMACY", "GROCERY", "CAFE", "TOYS", "FLOWERS"];
function buildStreet(A, time, variant, details) {
  const root = new THREE.Group();
  const sky = skyFor(time);
  root.add(sky.root);
  const L = 160;
  const road = ground(L, 8, pbr(A.textures.asphalt_02, { w: L, h: 8, tile: 4, color: "#b0b0b0" })); road.position.y = 0.004; root.add(road);
  for (const z of [-0.06, 0.06]) { const m = ground(L, 0.1, std("#e8b923"), 0.012); m.position.z = z; root.add(m); }
  const walkM = pbr(A.textures.concrete_tiles, { w: L, h: 3.4, tile: 2, color: "#d8d4cc" });
  for (const z of [-5.7, 5.7]) {
    const s = mesh(new THREE.BoxGeometry(L, 0.15, 3.4), walkM, 0, 0.075, z, root);
    s.castShadow = false;
    mesh(new THREE.BoxGeometry(L, 0.16, 0.18), std("#b8b2a6"), 0, 0.08, z > 0 ? 4.0 : -4.0, root);
  }
  const brick = (w, h) => pbr(A.textures.red_brick_03, { w, h, tile: 1.1 });
  const plaster = (w, h, c) => pbr(A.textures.painted_plaster_wall, { w, h, tile: 3, color: c });
  const palette = ["#e8d6b0", "#cfe0e8", "#e9c9b0", "#d8e4c4", "#efe3c2"];
  const awnings = ["#b3261e", "#1f6b3a", "#1d4e89", "#7a3b8f", "#c2681e"];
  let x = -34, i = 0;
  while (x < 34) {
    const w = 7 + hash(i * 3.1) * 3, h = 6.5 + hash(i * 5.7) * 3.5;
    const isBrick = hash(i * 7.3) > 0.45;
    const b = building({ w, h, d: 9, wall: isBrick ? brick(w, h) : plaster(w, h, palette[i % palette.length]), sign: SHOP_NAMES[i % SHOP_NAMES.length],
      signColors: { fg: awnings[i % awnings.length] }, awning: hash(i * 9.1) > 0.4 ? awnings[(i + 2) % awnings.length] : null, seed: i, nightGlow: time === "night" });
    b.position.set(x + w / 2, 0.15, -7.4);
    root.add(b);
    x += w + 0.05; i++;
  }
  const lamps = [];
  for (const lx of [-12, 0, 12]) {
    const lamp = cloneModel(A.models.street_lamp_01, { height: 4.6, x: lx + 3, z: -4.6 });
    root.add(lamp);
    if (time === "night") {
      const p = new THREE.PointLight("#ffd79a", 25, 16, 1.6); p.position.set(lx + 3, 4.2, -4.3); root.add(p); lamps.push(p);
    }
  }
  const bench = cloneModel(A.models.painted_wooden_bench, { height: 0.9, x: -5.5, z: -6.2 }); bench.position.y = 0.15; root.add(bench);
  root.add(cloneModel(A.models.barrel_03, { height: 0.9, x: 7.5, z: -6.6, y: 0.15 }));
  for (const tx of [-9, 9]) { const t = tree(20 + tx, 6.5, { leaf: "#5a8f33" }); t.position.set(tx, 0.15, -5.0); root.add(t); }
  // taller city skyline buildings behind the main street row
  const skylineColors = ["#7c8798", "#8f7e72", "#69778a", "#9c8d7b", "#5d6b7a"];
  for (let i = 0; i < 7; i++) {
    const h = 14 + hash(i * 4.7) * 14;
    const b = building({ w: 9, h, d: 9, wall: std(skylineColors[i % skylineColors.length]), seed: 80 + i, nightGlow: time === "night" });
    b.position.set(-30 + i * 10.5, 0, -24 - (i % 2) * 5);
    root.add(b);
  }
  const crowd = [
    { x: -6.5, y: 0.15, z: -5.2, dir: 1, speed: 0.9 },
    { x: 6.2, y: 0.15, z: -5.6, dir: -1, speed: 0.7 },
    { x: -12.5, y: 0.15, z: -5.1, dir: 1, speed: 1.1 },
  ];
  // parked cars along the far curb, one driving past
  const colors = ["#2f5d8a", "#8a2f2f", "#d9d4c7", "#3c3f45", "#2e6b4f"];
  for (let k = 0; k < 4; k++) { const c = car({ color: colors[k], kind: k % 2 ? "sedan" : "suv" }); c.root.position.set(-26 + k * 15 + hash(k) * 3, 0, -2.9); root.add(c.root); }
  const style = details.find((d) => /sheriff|police|taxi/.test(d)) || null;
  const passer = car({ color: "#c0392b", kind: "sedan", style });
  passer.root.position.set(0, 0, 1.8); root.add(passer.root);
  const sun = outdoorLights(time, root, sky.sunDir, new THREE.Vector3(0, 0, -4));
  const marks = marksAround(new THREE.Vector3(0.5, 0.15, -5.4), 1.4);
  return {
    root, sky, sun, outdoor: true, env: { day: "kloppenheim_02_puresky", golden: "belfast_sunset_puresky", night: "blue_lagoon_night" }[time],
    fog: fogFor(time, 30, 260), marks, ride: passer, crowd,
    establish: { from: new THREE.Vector3(-14, 6, 9), to: new THREE.Vector3(1, 2.2, -6), drift: new THREE.Vector3(8, -2, -1.5) },
    parkAt: new THREE.Vector3(0.6, 0, -2.6),
    update(t) {
      const ud = passer.root.userData;
      if (ud.driving) { passer.root.position.set((t * 11) % 120 - 60, 0, 1.8); }
      else if (ud.parked) passer.root.position.copy(ud.parked);
      else passer.root.position.set(200, 0, 1.8); // out of the way: a car crossing between camera and cast blocks the shot
      for (const w of passer.wheels) w.rotation.z = -t * 9 / 0.38;
      if (passer.root.userData.siren) passer.root.userData.siren.forEach((m, j) => (m.emissiveIntensity = (Math.floor(t * 4) + j) % 2 ? 3 : 0.2));
    },
  };
}

// ---------------- PARK / NATURE (park, forest, beach, snow, desert) ----------------
function buildPark(A, time, variant, details) {
  const root = new THREE.Group();
  const sky = skyFor(time);
  root.add(sky.root);
  const groundM = variant === "snow" ? std("#f4f7fb", { roughness: 0.9 })
    : variant === "beach" || variant === "desert" ? pbr(A.textures.dirt, { w: 400, h: 400, tile: 4, color: variant === "desert" ? "#f0cf94" : "#f3dfb0" })
      : pbr(A.textures.leafy_grass, { w: 400, h: 400, tile: 3, color: "#a8cc78" });
  if (variant !== "ship") root.add(ground(400, 400, groundM));
  if (variant === "park") {
    const path = ground(3.2, 400, pbr(A.textures.dirt, { w: 3.2, h: 400, tile: 3, color: "#d9c29a" }), 0.006);
    path.rotation.z = Math.PI / 2; path.position.z = -0.6; root.add(path);
    root.add(cloneModel(A.models.painted_wooden_bench, { height: 0.9, x: -3.6, z: -2.9 }));
    root.add(cloneModel(A.models.street_lamp_01, { height: 4.4, x: 4.6, z: -2.6 }));
  }
  let water = null;
  let crowd = [];
  if (variant === "ship") {
    water = oceanWater(800, 800);
    water.root.position.set(0, -0.55, 0);
    root.add(water.root);
    // 3D wooden ship deck floating on the sea (warm oak planks, bulwark rails, mast, ropes, barrels)
    const deckWood = std("#d29653", { roughness: 0.78 });
    const darkWood = std("#8c582b", { roughness: 0.85 });
    mesh(new THREE.BoxGeometry(11.6, 0.7, 7.6), darkWood, 0, -0.36, 0, root);
    for (let i = -8; i <= 8; i++) {
      mesh(new THREE.BoxGeometry(11.4, 0.06, 0.39), i % 2 ? std("#c48645", { roughness: 0.8 }) : deckWood, 0, 0.0, i * 0.42, root);
    }
    // Bulwark rails & posts
    mesh(new THREE.BoxGeometry(11.6, 0.85, 0.22), darkWood, 0, 0.42, -3.7, root);
    for (const px of [-5, -2.5, 0, 2.5, 5]) mesh(new THREE.BoxGeometry(0.18, 1.05, 0.26), darkWood, px, 0.52, -3.7, root);
    mesh(new THREE.BoxGeometry(11.8, 0.14, 0.34), deckWood, 0, 1.05, -3.7, root);
    // Main mast + spar + canvas sail + rigging lines
    mesh(new THREE.CylinderGeometry(0.26, 0.34, 8.5, 12), darkWood, 0.3, 4.25, -2.2, root);
    mesh(new THREE.CylinderGeometry(0.1, 0.12, 6.2, 10), darkWood, 0.3, 5.8, -2.0, root).rotation.z = Math.PI / 2;
    mesh(new THREE.BoxGeometry(5.2, 3.2, 0.06), std("#f5efe2", { roughness: 0.9 }), 0.3, 4.2, -1.9, root);
    const ropeMat = std("#5c4430", { roughness: 0.9 });
    for (const rx of [-3.4, -2.0, 2.6, 4.0]) {
      const rope = mesh(new THREE.CylinderGeometry(0.025, 0.025, 6.5, 6), ropeMat, (rx + 0.3) * 0.5, 3.2, -2.9, root);
      rope.rotation.z = Math.atan2(rx - 0.3, 6.0);
    }
    if (A.models.barrel_03) {
      root.add(cloneModel(A.models.barrel_03, { height: 0.85, x: -3.2, z: -2.5 }));
      root.add(cloneModel(A.models.barrel_03, { height: 0.85, x: 2.9, z: -2.4 }));
    }
  }
  if (variant === "beach") {
    water = oceanWater(800, 300);
    water.root.position.set(0, 0.42, -156);
    root.add(water.root);
    for (let i = 0; i < 6; i++) {
      const p = palmTree(10 + i, 5.5 + hash(i * 3.1) * 2.5);
      p.position.set(-14 + i * 5.8, 0, -2.5 - hash(i * 1.7) * 2.5);
      if (Math.abs(p.position.x) < 3.5) p.position.x += p.position.x < 0 ? -4 : 4;
      root.add(p);
    }
    crowd = [
      { x: -5.2, y: 0, z: -1.8, dir: 1, speed: 0.6 },
      { x: 5.8, y: 0, z: -2.2, dir: -1, speed: 0.5 },
      { x: -9.0, y: 0, z: -3.0, dir: 1, speed: 0.8 },
    ];
  }
  const nTrees = { park: 9, forest: 26, beach: 0, ship: 0, snow: 8, desert: 0 }[variant] ?? 8;
  for (let i = 0; i < nTrees; i++) {
    const a = hash(i * 2.3) * Math.PI * 1.2 + Math.PI * 0.9, r = (variant === "forest" ? 7 : 10) + hash(i * 4.1) * 35;
    const t = tree(30 + i, 7 + hash(i * 6.2) * 6, { leaf: variant === "snow" ? "#e6eef2" : variant === "forest" ? "#3d7027" : "#4f8f2f" });
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (t.position.z > -3 && Math.abs(t.position.x) < 8) continue;
    root.add(t);
  }
  if (variant !== "desert" && variant !== "snow" && variant !== "ship") {
    for (let i = 0; i < 10; i++) { const b = bush(60 + i, 0.6 + hash(i) * 0.6, "#4f7f2c"); b.position.set(-14 + i * 3.1, 0, -6 - hash(i * 3) * 6); root.add(b); }
    root.add(grassField(A.models.grass_medium_01, [-20, 20, -14, 10], 420, (p) => Math.abs(p.z + 0.6) < 1.8 && variant === "park", 5));
    if (A.models.fern_02) for (let i = 0; i < 6; i++) root.add(cloneModel(A.models.fern_02, { height: 0.7, x: -9 + i * 3.4, z: -4.5 - hash(i) * 2 }));
  }
  const sun = outdoorLights(time, root, sky.sunDir, new THREE.Vector3(0, 0, 0));
  if (time === "night" && variant === "park") { const p = new THREE.PointLight("#ffd79a", 22, 14, 1.6); p.position.set(4.6, 4.1, -2.4); root.add(p); }
  return {
    root, sky, sun, outdoor: true, env: { day: "citrus_orchard_road_puresky", golden: "belfast_sunset_puresky", night: "blue_lagoon_night" }[time],
    fog: fogFor(time, 30, variant === "forest" ? 140 : 300), marks: marksAround(new THREE.Vector3(0, 0, 0), 1.45),
    crowd,
    establish: { from: new THREE.Vector3(10, 8, 14), to: new THREE.Vector3(0, 1.2, -1), drift: new THREE.Vector3(-6, -2, -3) },
    update(t) { if (water) water.update(t); },
  };
}

// ---------------- ROOM (bedroom, living room, kitchen, office, hospital, shop, cabin) ----------------
const WALL_COLORS = { bedroom: "#b9cfe0", living: "#e8dcc4", kitchen: "#f0ead8", office: "#dfe3e6", hospital: "#e3efe9", shop: "#efe6d2", cabin: "#ffffff" };
function buildRoom(A, time, variant, details) {
  const root = new THREE.Group();
  const W = 6, Dp = 5, H = 2.8;
  const floor = ground(W, Dp, pbr(A.textures.laminate_floor_02, { w: W, h: Dp, tile: 2 }));
  root.add(floor);
  const wallM = variant === "cabin" ? pbr(A.textures.wood_planks, { w: W, h: H, tile: 2.4 }) : pbr(A.textures.painted_plaster_wall, { w: W, h: H, tile: 3, color: WALL_COLORS[variant] || "#e0d8c8" });
  const back = mesh(new THREE.BoxGeometry(W, H, 0.12), wallM, 0, H / 2, -Dp / 2, root);
  const left = mesh(new THREE.BoxGeometry(0.12, H, Dp), wallM, -W / 2, H / 2, 0, root);
  const right = mesh(new THREE.BoxGeometry(0.12, H, Dp), wallM, W / 2, H / 2, 0, root);
  mesh(new THREE.BoxGeometry(W, 0.1, Dp), std("#f2f0ea"), 0, H, 0, root).castShadow = false;
  mesh(new THREE.BoxGeometry(W, 0.1, 0.03), std("#f4f1ea"), 0, 0.05, -Dp / 2 + 0.07, root); // skirting
  // window in the back wall with the sky behind it
  const winSky = paint(`winsky-${time}`, 64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    const c = { day: ["#6aa6e8", "#cfe6ff"], golden: ["#7f6aa8", "#ffc88a"], night: ["#05081a", "#1a2450"] }[time];
    gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const win = mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: winSky }), 1.3, 1.65, -Dp / 2 + 0.07, root);
  win.castShadow = false;
  const frame = std("#f6f4ee");
  for (const [w2, h2, x2, y2] of [[1.76, 0.08, 1.3, 2.34], [1.76, 0.08, 1.3, 0.96], [0.08, 1.4, 0.42, 1.65], [0.08, 1.4, 2.18, 1.65], [0.05, 1.3, 1.3, 1.65]]) mesh(new THREE.BoxGeometry(w2, h2, 0.08), frame, x2, y2, -Dp / 2 + 0.1, root);
  // door on the right wall
  mesh(new THREE.BoxGeometry(0.08, 2.1, 0.95), std("#8a5a3c", { roughness: 0.6 }), W / 2 - 0.08, 1.05, -0.6, root);
  mesh(new THREE.SphereGeometry(0.04, 10, 8), std("#d8b45a", { metalness: 0.8, roughness: 0.3 }), W / 2 - 0.15, 1.0, -0.25, root);
  const M = A.models;
  const put = (id, o) => { if (M[id]) root.add(cloneModel(M[id], o)); };
  if (variant === "bedroom") {
    put("old_bed_frame", { height: 0.9, x: -1.6, z: -1.3, rotY: Math.PI / 2 });
    mesh(new THREE.BoxGeometry(1.95, 0.22, 1.35), std("#f4f4f4"), -1.6, 0.52, -1.3, root);
    mesh(new THREE.BoxGeometry(1.4, 0.06, 1.4), std("#5b7db1", { roughness: 0.9 }), -1.25, 0.65, -1.3, root);
    mesh(new THREE.BoxGeometry(0.4, 0.14, 0.9), std("#ffffff"), -2.4, 0.7, -1.3, root);
    put("drawer_cabinet", { height: 0.75, x: -2.6, z: -2.1 });
    put("desk_lamp_arm_01", { height: 0.45, x: -2.6, z: -2.1, y: 0.75 });
    put("wooden_bookshelf_worn", { height: 1.9, x: 2.55, z: 1.2, rotY: -Math.PI / 2 });
    const rug = ground(2.2, 1.5, std("#c26b5a", { roughness: 1 }), 0.006); rug.position.set(0.3, 0.006, 0.4); root.add(rug);
  } else if (variant === "living" || variant === "cabin") {
    put("sofa_02", { height: 0.85, x: -0.4, z: -1.8 });
    put("modern_coffee_table_01", { height: 0.42, x: -0.4, z: -0.6 });
    put("wooden_bookshelf_worn", { height: 1.9, x: -2.6, z: -1.6, rotY: Math.PI / 2 });
    put("potted_plant_02", { height: 1.1, x: 2.4, z: -2.0 });
  } else if (variant === "kitchen") {
    const counterM = std("#d9d4c8", { roughness: 0.4 }), cab = std("#5f7f8f", { roughness: 0.6 });
    mesh(new THREE.BoxGeometry(3.6, 0.9, 0.65), cab, -0.9, 0.45, -2.1, root);
    mesh(new THREE.BoxGeometry(3.7, 0.05, 0.7), counterM, -0.9, 0.92, -2.1, root);
    mesh(new THREE.BoxGeometry(0.8, 1.9, 0.7), std("#e8e8e8", { roughness: 0.3, metalness: 0.2 }), 1.7, 0.95, -2.1, root);
    put("dining_chair_02", { height: 0.9, x: 1.2, z: 0.4, rotY: -0.6 });
  } else if (variant === "office" || variant === "shop") {
    put("metal_office_desk", { height: 0.76, x: -1.2, z: -1.7 });
    put("dining_chair_02", { height: 0.9, x: -1.2, z: -0.9, rotY: Math.PI });
    put("wooden_bookshelf_worn", { height: 1.9, x: 2.55, z: -1.2, rotY: -Math.PI / 2 });
    put("potted_plant_02", { height: 1.1, x: -2.6, z: -2.1 });
    mesh(new THREE.BoxGeometry(0.55, 0.36, 0.04), std("#111", { emissive: "#5fb3ff", emissiveIntensity: 0.5 }), -1.2, 1.0, -1.9, root);
  } else if (variant === "hospital") {
    mesh(new THREE.BoxGeometry(2.0, 0.55, 0.95), std("#f6f6f6"), -1.6, 0.6, -1.4, root);
    mesh(new THREE.BoxGeometry(2.0, 0.05, 0.95), std("#9cc7e0"), -1.4, 0.9, -1.4, root);
    put("drawer_cabinet", { height: 0.75, x: -2.6, z: -2.1 });
  }
  // light: daylight through the window (+ shadows), a warm ceiling / lamp light, soft fill
  const sunC = { day: "#fff1dc", golden: "#ffb36b", night: "#6f86d8" }[time];
  const sun = new THREE.DirectionalLight(sunC, { day: 2.4, golden: 2.0, night: 0.25 }[time]);
  sun.position.set(2.2, 4, -6); sun.target.position.set(0, 0, 0.6);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 0.5; sc.far = 20; sun.shadow.bias = -0.0005;
  root.add(sun, sun.target);
  const warm = new THREE.PointLight("#ffd9a8", time === "night" ? 9 : 4, 9, 1.8);
  warm.position.set(-0.2, 2.45, 0.4); root.add(warm);
  if (time === "night") { const lamp = new THREE.PointLight("#ffb766", 3.5, 4, 2); lamp.position.set(-2.5, 1.3, -1.9); root.add(lamp); }
  root.add(new THREE.HemisphereLight(time === "night" ? "#3a4670" : "#fff6ea", "#5a4a3a", time === "night" ? 0.35 : 0.75));
  return {
    root, sun, outdoor: false, env: "cayley_interior", envIntensity: time === "night" ? 0.15 : 0.45,
    background: "#1a1a1a", fog: null, marks: marksAround(new THREE.Vector3(0.2, 0, 0.5), 1.3), walls: { back, left, right },
    establish: { from: new THREE.Vector3(2.4, 2.3, 4.6), to: new THREE.Vector3(-0.6, 0.9, -1.0), drift: new THREE.Vector3(-1.5, -0.3, -0.6) },
    bounds: { x: [-W / 2 + 0.3, W / 2 - 0.3], z: [-Dp / 2 + 0.3, 9], y: [0.3, H - 0.25] },
    // hiding places: lying under the bed, head out toward the room
    spots: variant === "bedroom" || variant === "hospital" ? { bed: new THREE.Vector3(-1.6, 0.06, -2.15) } : {},
    update() {},
  };
}

// ---------------- BASEMENT / CONTROL ROOM / TUNNEL / CAVE ----------------
function buildBasement(A, time, variant, details) {
  const root = new THREE.Group();
  const W = variant === "tunnel" ? 4 : 7, Dp = variant === "tunnel" ? 30 : 6, H = variant === "cave" ? 3.6 : 2.7;
  const conc = (w, h, c = "#b5b2ac") => pbr(A.textures.brushed_concrete, { w, h, tile: 2.5, color: c });
  const tint = variant === "cave" ? "#7d6f60" : "#b5b2ac";
  root.add(ground(W, Dp, conc(W, Dp, tint)));
  mesh(new THREE.BoxGeometry(W, H, 0.15), conc(W, H, tint), 0, H / 2, -Dp / 2, root);
  mesh(new THREE.BoxGeometry(0.15, H, Dp), conc(Dp, H, tint), -W / 2, H / 2, 0, root);
  mesh(new THREE.BoxGeometry(0.15, H, Dp), conc(Dp, H, tint), W / 2, H / 2, 0, root);
  mesh(new THREE.BoxGeometry(W, 0.12, Dp), conc(W, Dp, "#8f8c86"), 0, H, 0, root).castShadow = false;
  // pipes along the ceiling
  const pipe = std("#6d6f72", { metalness: 0.7, roughness: 0.4 });
  for (const z of [-Dp / 2 + 0.4, -Dp / 2 + 0.7]) { const p = mesh(new THREE.CylinderGeometry(0.06, 0.06, W, 10), pipe, 0, H - 0.25, z, root); p.rotation.z = Math.PI / 2; }
  const M = A.models;
  const put = (id, o) => { if (M[id]) root.add(cloneModel(M[id], o)); };
  const screens = [];
  if (variant === "control") {
    put("metal_office_desk", { height: 0.76, x: -1.2, z: -2.3 });
    put("dining_chair_02", { height: 0.9, x: -1.2, z: -1.4, rotY: Math.PI });
    const wave = (k) => paint(`screen-${k}`, 256, 160, (g, w, h) => {
      g.fillStyle = "#03140c"; g.fillRect(0, 0, w, h);
      g.strokeStyle = k === 1 ? "#ff5050" : "#4cff8a"; g.lineWidth = 3; g.beginPath();
      for (let x = 0; x < w; x += 4) g.lineTo(x, h / 2 + Math.sin(x * 0.08 + k) * 30 * Math.sin(x * 0.013 + k * 2));
      g.stroke(); g.fillStyle = "#4cff8a"; g.font = "bold 20px monospace"; g.fillText(k === 1 ? "NO SIGNAL" : `FREQ ${88 + k * 3}.${k}`, 12, 26);
    });
    for (let k = 0; k < 3; k++) {
      const s = mesh(new THREE.BoxGeometry(0.6, 0.4, 0.05), new THREE.MeshStandardMaterial({ color: "#111", emissive: "#ffffff", emissiveMap: wave(k), emissiveIntensity: 1.1 }), -1.85 + k * 0.65, 1.05, -2.55, root);
      screens.push(s);
    }
    put("wooden_bookshelf_worn", { height: 1.9, x: 3.2, z: -1.0, rotY: -Math.PI / 2 });
  }
  put("wooden_crate_01", { height: 0.6, x: 2.2, z: -2.3 });
  put("wooden_crate_01", { height: 0.6, x: 2.5, z: -1.6, rotY: 0.5 });
  put("barrel_03", { height: 0.9, x: -3.0, z: 0.8 });
  // a hanging bulb: the main light, warm and flickering a little
  const bulb = new THREE.PointLight("#ffcf8a", 14, 10, 1.7);
  bulb.position.set(0.2, H - 0.55, -0.4);
  bulb.castShadow = true; bulb.shadow.mapSize.set(512, 512); bulb.shadow.bias = -0.002;
  root.add(bulb);
  mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#ffd79a", emissiveIntensity: 4 }), 0.2, H - 0.5, -0.4, root);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 4), std("#111"), 0.2, H - 0.25, -0.4, root);
  root.add(new THREE.HemisphereLight("#7d8aa8", "#2a2420", 0.3));
  if (variant === "control") { const glow = new THREE.PointLight("#5fffa0", 2.5, 4, 2); glow.position.set(-1.2, 1.1, -1.8); root.add(glow); }
  return {
    root, outdoor: false, env: "cayley_interior", envIntensity: 0.12, background: "#050505", fog: variant === "tunnel" ? new THREE.Fog("#050505", 4, 24) : null,
    marks: marksAround(new THREE.Vector3(0.3, 0, 0.4), 1.3),
    establish: { from: new THREE.Vector3(2.8, 2.1, 4.2), to: new THREE.Vector3(-0.8, 1.0, -1.6), drift: new THREE.Vector3(-1.2, -0.3, -0.5) },
    bounds: { x: [-W / 2 + 0.3, W / 2 - 0.3], z: [-Dp / 2 + 0.3, 9], y: [0.3, H - 0.25] },
    update(t) { bulb.intensity = 14 * (0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 7.1)); },
  };
}

// ---------------- AIRPLANE (sky / flight) ----------------
function buildAirplane(A, time) {
  const root = new THREE.Group();
  const sky = skyFor(time);
  root.add(sky.root);
  // cloud floor below
  const cloudMat = std("#eef5fc", { roughness: 0.95 });
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(5 + hash(i * 3.1) * 6, 10, 8), cloudMat);
    c.scale.set(2.2, 0.55, 1.6);
    c.position.set(-60 + (i % 6) * 24 + hash(i) * 8, -10 - hash(i * 2.2) * 6, -25 + Math.floor(i / 6) * 22);
    root.add(c);
    clouds.push(c);
  }
  const plane = airplane({ color: "#f7f9fc", accent: "#d63c3c", scale: 1.1 });
  plane.position.set(0, 1.8, -3.5);
  plane.rotation.y = -0.35;
  root.add(plane);
  // observation deck / wing platform for characters if shown
  const deck = ground(12, 6, std("#5b6370", { roughness: 0.8 }), 0);
  deck.position.set(0, 0, 1.5);
  deck.visible = false;
  root.add(deck);
  const sun = outdoorLights(time, root, sky.sunDir, new THREE.Vector3(0, 1.8, -3.5));
  return {
    root, sky, sun, outdoor: true, env: { day: "citrus_orchard_road_puresky", golden: "belfast_sunset_puresky", night: "blue_lagoon_night" }[time],
    fog: fogFor(time, 45, 320), marks: marksAround(new THREE.Vector3(0, 0, 2.2), 1.3),
    establish: { from: new THREE.Vector3(9, 4.5, 9), to: new THREE.Vector3(0, 1.8, -3.5), drift: new THREE.Vector3(-4, -0.8, -2) },
    update(t) {
      plane.position.y = 1.8 + Math.sin(t * 1.4) * 0.28;
      plane.rotation.z = Math.sin(t * 0.9) * 0.06;
      for (const p of plane.userData.props || []) p.rotation.x = t * 28;
      for (const c of clouds) {
        c.position.x -= 0.08;
        if (c.position.x < -75) c.position.x = 75;
      }
    },
  };
}

// ---------------- VOLCANO (eruption / lava) ----------------
function buildVolcano(A, time) {
  const root = new THREE.Group();
  const sky = skyFor(time === "day" ? "golden" : time);
  root.add(sky.root);
  root.add(ground(400, 400, std("#3b302d", { roughness: 0.95 })));
  const vol = volcano({ scale: 1.35 });
  vol.position.set(0, 0, -26);
  root.add(vol);
  const glow = new THREE.PointLight("#ff5511", 28, 45, 1.6);
  glow.position.set(0, 18, -24);
  root.add(glow);
  const sun = outdoorLights(time === "day" ? "golden" : time, root, sky.sunDir, new THREE.Vector3(0, 0, 0));
  return {
    root, sky, sun, outdoor: true, env: { day: "belfast_sunset_puresky", golden: "belfast_sunset_puresky", night: "blue_lagoon_night" }[time],
    fog: fogFor(time === "day" ? "golden" : time, 28, 220), marks: marksAround(new THREE.Vector3(0, 0, 1.2), 1.4),
    establish: { from: new THREE.Vector3(14, 11, 26), to: new THREE.Vector3(0, 9, -24), drift: new THREE.Vector3(-5, 0.5, -3) },
    update(t) {
      if (vol.userData.lava) vol.userData.lava.emissiveIntensity = 1.9 + 0.5 * Math.sin(t * 4.5);
      glow.intensity = 24 + 8 * Math.sin(t * 4.5);
    },
  };
}

const BUILDERS = { road: buildRoad, street: buildStreet, park: buildPark, room: buildRoom, basement: buildBasement, airplane: buildAirplane, volcano: buildVolcano };

/** Build a set: kind/variant from setOf(), assets from loadAll(ASSETS[kind]) */
export function buildSet(kind, variant, time, details, assets) {
  const s = BUILDERS[kind](assets, time, variant, details.map((d) => String(d).toLowerCase()));
  s.kind = kind;
  s.time = time;
  return s;
}
export { OUTDOOR };
