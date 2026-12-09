// Post a rendered showcase short.
//   node scripts/showcase/upload.js pisa              -> YouTube (public Short)
//   node scripts/showcase/upload.js pisa --instagram  -> Instagram Reel only (needs INSTAGRAM_USER_ID / INSTAGRAM_ACCESS_TOKEN)
require("dotenv").config();
const path = require("path");
const { uploadToYouTube } = require("../../services/uploadService");
const { uploadReel } = require("../../services/instagramService");

const POSTS = {
  pisa: {
    file: "storage/showcase_pisa.mp4",
    title: "Why the Leaning Tower of Pisa Never Fell Over #shorts",
    description: [
      "The Leaning Tower of Pisa should have collapsed centuries ago. Instead, engineers saved it by digging underneath it.",
      "",
      "1173: building starts on soft, wet clay",
      "1178: it starts sinking at the third floor",
      "A war pauses work for almost 100 years, and the clay settles",
      "1990: it leans 5.5 degrees and is closed",
      "Lead counterweights + 38 m³ of soil removed = about 45 cm straighter",
      "",
      "Would you climb it? Yes or no in the comments 👇",
      "",
      "#shorts #pisa #leaningtower #history #engineering #italy #facts",
    ].join("\n"),
    tags: ["leaning tower of pisa", "pisa", "history", "engineering", "italy", "facts", "how it was saved", "shorts"],
    caption: [
      "This tower should have collapsed centuries ago 🇮🇹 Here's how engineers saved the Leaning Tower of Pisa by digging underneath it.",
      "",
      "Would you climb it? Yes or no 👇",
      "",
      "#reels #pisa #leaningtower #history #engineering #italy #facts #didyouknow",
    ].join("\n"),
  },
};

(async () => {
  const name = process.argv.slice(2).find((a) => !a.startsWith("--")) || "pisa";
  const post = POSTS[name];
  if (!post) throw new Error(`unknown post: ${name}`);
  const file = path.join(__dirname, "../..", post.file);
  if (process.argv.includes("--instagram")) {
    const { permalink, id } = await uploadReel(file, post.caption);
    console.log("🔗", permalink || id);
  } else {
    console.log("🔗", await uploadToYouTube(file, post.title, post.description, post.tags));
  }
})().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
