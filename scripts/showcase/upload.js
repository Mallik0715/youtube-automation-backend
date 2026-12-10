// Post a rendered showcase short.
//   node scripts/showcase/upload.js pisa              -> YouTube (public Short)
//   node scripts/showcase/upload.js pisa --instagram  -> Instagram Reel only (needs INSTAGRAM_USER_ID / INSTAGRAM_ACCESS_TOKEN)
//   node scripts/showcase/upload.js pisa --record     -> YouTube + Instagram, saved in services/series_progress.json
require("dotenv").config();
const path = require("path");
const { uploadToYouTube } = require("../../services/uploadService");
const fs = require("fs");
const instagram = require("../../services/instagramService");
const { POSTS } = require("./posts");

const PROGRESS = path.join(__dirname, "../../services/series_progress.json");
function record(key, id) {
  const p = JSON.parse(fs.readFileSync(PROGRESS, "utf8"));
  p.videos = { ...(p.videos || {}), [key]: id };
  fs.writeFileSync(PROGRESS, JSON.stringify(p));
}

(async () => {
  const name = (process.argv.slice(2).find((a) => !a.startsWith("--")) || "pisa").toLowerCase();
  const post = POSTS[name];
  if (!post) throw new Error(`unknown post: ${name}`);
  const file = path.join(__dirname, "../..", post.file);
  if (process.argv.includes("--instagram")) {
    const { permalink, id } = await instagram.uploadReel(file, post.caption);
    console.log("🔗", permalink || id);
    return;
  }
  const url = await uploadToYouTube(file, post.title, post.description, post.tags);
  console.log("🔗", url);
  // --record: a scheduled slot - save it in the progress file and post the Reel too
  if (process.argv.includes("--record")) {
    record(`showcase:${name}`, new URL(url).searchParams.get("v") || url);
    if (instagram.isConfigured()) {
      try {
        const reel = await instagram.uploadReel(file, post.caption);
        record(`ig:showcase:${name}`, reel.id);
      } catch (err) {
        console.warn(`⚠️ Instagram upload failed (YouTube upload is done): ${err.message}`);
      }
    }
  }
})().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
