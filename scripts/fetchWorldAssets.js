// Downloads the CC0 assets the 3D world uses (remotion/world) from Poly Haven into assets/world/.
// Run once locally (npm run fetch:world); CI runs it before rendering (cached). Already-downloaded files are skipped.
// All Poly Haven assets are CC0 (public domain): https://polyhaven.com/license
const fs = require("fs");
const path = require("path");
const axios = require("axios");

const OUT = path.join(__dirname, "../assets/world");
const MODELS = [
  "old_bed_frame", "sofa_02", "metal_office_desk", "wooden_bookshelf_worn", "drawer_cabinet", "potted_plant_02",
  "painted_wooden_bench", "wooden_crate_01", "desk_lamp_arm_01", "dining_chair_02", "modern_coffee_table_01",
  "street_lamp_01", "grass_medium_01", "wooden_ladder", "barrel_03", "fern_02",
];
const TEXTURES = [
  "asphalt_02", "leafy_grass", "laminate_floor_02", "painted_plaster_wall", "brushed_concrete", "wood_planks",
  "red_brick_03", "dirt", "beige_wall_001", "concrete_tiles",
];
const HDRIS = ["citrus_orchard_road_puresky", "belfast_sunset_puresky", "kloppenheim_02_puresky", "cayley_interior", "blue_lagoon_night"];
const TEX_MAPS = { Diffuse: "diff", nor_gl: "nor", Rough: "rough" };

const api = (id) => axios.get(`https://api.polyhaven.com/files/${id}`, { timeout: 30000, headers: { "User-Agent": "story-shorts-renderer" } }).then(r => r.data);

async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await axios.get(url, { responseType: "arraybuffer", timeout: 120000, headers: { "User-Agent": "story-shorts-renderer" } });
      fs.writeFileSync(file, Buffer.from(r.data));
      return true;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 2000 * attempt));
    }
  }
}

async function main() {
  let n = 0;
  for (const id of MODELS) {
    const g = (await api(id)).gltf["1k"].gltf;
    const dir = path.join(OUT, "models", id);
    if (await download(g.url, path.join(dir, `${id}.gltf`))) n++;
    for (const [rel, f] of Object.entries(g.include || {})) if (await download(f.url, path.join(dir, rel))) n++;
    console.log("model", id);
  }
  for (const id of TEXTURES) {
    const d = await api(id);
    for (const [k, short] of Object.entries(TEX_MAPS)) {
      if (d[k] && (await download(d[k]["1k"].jpg.url, path.join(OUT, "textures", `${id}_${short}.jpg`)))) n++;
    }
    console.log("texture", id);
  }
  for (const id of HDRIS) {
    const d = await api(id);
    if (await download(d.hdri["1k"].hdr.url, path.join(OUT, "hdri", `${id}.hdr`))) n++;
    console.log("hdri", id);
  }
  fs.writeFileSync(path.join(OUT, "CREDITS.txt"),
    "3D models, textures and HDRIs from Poly Haven (https://polyhaven.com), CC0 public domain.\n" +
    [...MODELS, ...TEXTURES, ...HDRIS].map(id => `- ${id}`).join("\n") + "\n");
  console.log(`✅ world assets ready (${n} file(s) downloaded)`);
}

main().catch(e => { console.error("❌", e.message); process.exit(1); });
