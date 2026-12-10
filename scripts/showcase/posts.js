// Hand-directed showcase shorts (remotion/showcase): what to post for each, and the queue the
// scheduled fact runs take from. When a queued one hasn't been posted yet, the next fact slot renders and
// posts it instead of an automatic fact (.github/workflows/facts.yml -> scripts/showcase/next.js).
// To queue a new one: register its composition in remotion/Root.jsx, add it here and to QUEUE.
const POSTS = {
  abu: {
    comp: "Abu",
    // the automatic fact on the same story is skipped (services/factService.js nextFact)
    topic: "abu-simbel",
    file: "storage/showcase_abu.mp4",
    title: "They Cut a 3,000-Year-Old Temple Into 1,000 Pieces #shorts",
    description: [
      "In the 1960s, a new dam on the Nile was about to drown the Abu Simbel temples. So engineers sawed them apart and rebuilt them on higher ground.",
      "",
      "Carved for Pharaoh Ramesses II more than 3,000 years ago",
      "1964-1968: cut into more than 1,000 blocks, many weighing about 20 tonnes, every one numbered",
      "Rebuilt about 65 m higher and 200 m back, inside a man-made hill",
      "Twice a year the sunrise still reaches the statues deep inside",
      "",
      "Would you have moved it, or let it drown? 👇",
      "",
      "#shorts #abusimbel #egypt #history #engineering #ancientegypt #facts",
    ].join("\n"),
    tags: ["abu simbel", "abu simbel temple move", "ancient egypt", "ramesses ii", "engineering", "history", "facts", "shorts"],
    caption: [
      "This 3,000-year-old temple was about to drown 🌊 So engineers sawed it into 1,000+ blocks and rebuilt it 65 m higher.",
      "",
      "Move it, or let it drown? 👇",
      "",
      "#reels #abusimbel #egypt #ancientegypt #history #engineering #facts #didyouknow",
    ].join("\n"),
  },
  pisa: {
    comp: "Pisa",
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
  keeper: {
    comp: "Keeper",
    file: "storage/showcase_keeper.mp4",
    title: "The Light Went Dark… And a Boat Is Heading for the Rocks #shorts",
    description: [
      "Night one. A storm. The lighthouse lamp dies at midnight, and a tiny fishing boat is drifting toward the rocks.",
      "The radio is dead. The spare bulb is 200 steps up. The old rowboat is on the beach. Five minutes.",
      "",
      "A: Climb the stairs and fix the light",
      "B: Row out to the boat",
      "What would you do? Comment A or B 👇",
      "",
      "#shorts #story #whatwouldyoudo #lighthouse #storm #animation",
    ].join("\n"),
    tags: ["what would you do", "lighthouse story", "animated story", "choose your path", "storm", "shorts"],
    caption: [
      "The light just went dark… and a boat is heading for the rocks 🌊 Five minutes.",
      "",
      "A: Climb the stairs and fix the light",
      "B: Row out to the boat",
      "What would you do? Comment A or B 👇",
      "",
      "#reels #story #whatwouldyoudo #lighthouse #storm #animation",
    ].join("\n"),
  },
  lighthouse: {
    comp: "Lighthouse",
    file: "storage/showcase_lighthouse.mp4",
    title: "They Moved a Whole Lighthouse Before the Ocean Took It #shorts",
    description: [
      "The Cape Hatteras Lighthouse was about to fall into the ocean. So in 1999, engineers picked it up and rolled it inland.",
      "",
      "1870: built about 460 m (1,500 ft) from the sea",
      "By the 1990s: storms had eaten the beach and the waves were almost at its base",
      "60 m tall, about 4,800 tons of brick",
      "Cut from its foundation, lifted by hydraulic jacks, pushed along steel rails",
      "23 days, 2,900 ft (about 884 m) inland",
      "",
      "Would you have moved it, or let it fall? 👇",
      "",
      "#shorts #lighthouse #capehatteras #engineering #history #outerbanks #facts",
    ].join("\n"),
    tags: ["cape hatteras lighthouse", "lighthouse move", "engineering", "history", "outer banks", "north carolina", "facts", "shorts"],
    caption: [
      "This lighthouse was about to fall into the ocean 🌊 So in 1999 they cut it free, jacked it up and rolled it 2,900 ft inland in 23 days.",
      "",
      "Move it, or let it fall? 👇",
      "",
      "#reels #lighthouse #capehatteras #engineering #history #outerbanks #facts #didyouknow",
    ].join("\n"),
  },
};

// Posting order for the scheduled slots (Pisa is already on YouTube)
const QUEUE = ["abu", "lighthouse", "keeper"];

module.exports = { POSTS, QUEUE };
