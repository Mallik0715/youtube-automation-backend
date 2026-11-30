// Writes the fact scripts listed in series/facts/topics.json that don't have a file yet (services/factService.js).
//   npm run write:facts               -> all missing
//   npm run write:facts -- --limit 10 -> the next 10
require("dotenv").config();
const { topics, writeFact, saveFact, factFile } = require("../services/factService");
const fs = require("fs");

const i = process.argv.indexOf("--limit");
const limit = i !== -1 ? parseInt(process.argv[i + 1], 10) : Infinity;

(async () => {
  const todo = topics().filter((t) => !fs.existsSync(factFile(t.id))).slice(0, limit);
  console.log(`📝 ${todo.length} fact script(s) to write`);
  let ok = 0, failed = 0;
  for (const t of todo) {
    try {
      const s = await writeFact(t, (m) => { if (/unavailable|busy/.test(m)) return; console.log(m); });
      saveFact(t.id, s);
      ok++;
      console.log(`✅ ${t.id}: "${s.parts[0].hook}"`);
    } catch (e) {
      failed++;
      console.log(`❌ ${t.id}: ${e.message}`);
    }
  }
  console.log(`done: ${ok} written, ${failed} failed`);
})();
