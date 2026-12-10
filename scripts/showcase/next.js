// Prints the composition id of the next queued showcase short that isn't on YouTube yet (nothing if none).
// Used by .github/workflows/facts.yml: a ready hand-made short takes the slot before an automatic fact.
const fs = require("fs");
const path = require("path");
const { POSTS, QUEUE } = require("./posts");

let videos = {};
try { videos = JSON.parse(fs.readFileSync(path.join(__dirname, "../../services/series_progress.json"), "utf8")).videos || {}; } catch {}
const name = QUEUE.find((n) => POSTS[n] && !videos[`showcase:${n}`]);
if (name) process.stdout.write(POSTS[name].comp);
