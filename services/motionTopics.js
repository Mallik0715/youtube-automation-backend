// Curated queue of 100 Absurd True Stories for MotionShort.
// Progress is stored in services/motion_progress.json (committed back by GitHub Actions).
const fs = require("fs");
const path = require("path");

const PROGRESS_PATH = path.join(__dirname, "motion_progress.json");

const topics = [
  "How Pepsi Briefly Owned the 6th Largest Navy in the World",
  "The Day Australia Went to War Against 20,000 Emus — And Lost",
  "The Pope Who Dug Up a Dead Predecessor and Put Him on Trial",
  "How a Single Metric Typo Destroyed a 125 Million Dollar NASA Orbiter",
  "The 1904 Olympic Marathon Where Runners Were Chased by Wild Dogs",
  "How One Man Sold the Eiffel Tower Twice to Scrap Metal Dealers",
  "The Great Molasses Flood That Swept Through Boston at 35 MPH",
  "Why the CIA Spent 20 Million Dollars Turning a Cat Into a Spy",
  "The Town That Elected a Dog as Mayor for Four Straight Terms",
  "How Liechtenstein Sent 80 Soldiers to War and Came Back With 81",
  "The Man Who Survived Being Struck by Lightning Seven Separate Times",
  "Why Napoleon Was Once Attacked by Hundreds of Rabbits",
  "The Austrian Army That Accidentally Fought and Defeated Itself",
  "How a Typo in a Cookbook Made Millions Think Spinach Had 10x More Iron",
  "The Flight Attendant Who Fell 33,000 Feet Without a Parachute and Lived",
  "Why Julius Caesar Was Kidnapped by Pirates and Demanded a Higher Ransom",
  "The 1908 New York to Paris Car Race That Took 169 Days",
  "How a Fake French Aristocrat Conned Millions With a Fake Country",
  "The Emperor Who Declared War on the Ocean and Ordered Soldiers to Stab Waves",
  "How a Stray Dog Became a Decorated Sergeant in World War I",
  "The Man Who Built a Fake Town to Hide a Lockheed Aircraft Factory",
  "Why London's 1814 Beer Flood Swept Away an Entire Street",
  "The Violinist Who Played So Fast People Thought He Made a Deal With the Devil",
  "How a Simple Spelling Error Created the Word 'Dord' in the Dictionary",
  "The Banker Who Stole 21 Million Dollars Using Only Pencils and Erasers",
  "Why Finland's Deadliest Sniper Used Only Iron Sights in Minus 40 Weather",
  "The Man Who Refused to Leave an Airport Terminal for 18 Years",
  "How a Japanese Soldier Kept Fighting World War II for 29 Years",
  "The 1958 Nuclear Bomb the US Air Force Lost Off the Coast of Georgia",
  "Why Medieval Towns Put Rats and Pigs on Trial With Real Lawyers",
  "How a Goat Helped Discover Coffee After Dancing All Night",
  "The Inventor of the Pringles Can Who Was Buried Inside One",
  "Why Coca-Cola Was Originally Green and Sold as a Brain Tonic",
  "The Thief Who Stole the Mona Lisa and Kept It Under His Bed for Two Years",
  "How One Lighthouse Keeper Saved 22 Ships During a Hurricane Alone",
  "The 1974 Joke Where a Man Dragged 70 Tires Into an Active Volcano",
  "Why Ancient Romans Used Crushed Mouse Brains as Toothpaste",
  "The Man Who Shipped Himself From Australia to London in a Wooden Crate",
  "How a Pigeon Named Cher Ami Saved 194 Trapped Soldiers in 1918",
  "The 1923 Jockey Who Won a Horse Race After Suffering a Fatal Heart Attack",
  "Why the Shortest War in History Lasted Only 38 Minutes",
  "How a Teenager Landed a Cessna in the Middle of Red Square in 1987",
  "The Woman Who Bought a 10-Dollar Painting That Turned Out to Be a Lost Masterpiece",
  "Why Apollo 11 Astronauts Had to Clear Customs Upon Returning From the Moon",
  "The Russian Bear That Officially Enlisted in the Polish Army and Carried Ammo",
  "How a Fake Ghost Town on a Map Became a Real Gas Station and Store",
  "The Man Who Accidentally Deleted Toy Story 2 — And the Mom Who Saved It",
  "Why Potatoes Were Once Banned in France Until a Clever Guard Trick",
  "The Diver Who Survived 60 Hours Trapped in a Sunken Ship Air Pocket",
  "How a Single Stray Bullet Ended Up Hitting a Tree 20 Years Later",
  "The 1962 Laughing Epidemic in Tanzania That Lasted Over a Year",
  "Why the Eiffel Tower Grows Up to Six Inches Taller Every Summer",
  "How a Dentist Invented Cotton Candy With a Candy Maker in 1897",
  "The Pilot Who Got Sucked Halfway Out of a Cockpit Window and Survived",
  "Why Vikings Used Reindeer Urine to Spot Glow-in-the-Dark Lichen",
  "The Man Who Walked Across a Tightrope Between the Twin Towers Eight Times",
  "How a Lost Wedding Ring Showed Up Wrapped Around a Carrot 16 Years Later",
  "The 1930s Balloonist Who Reached the Stratosphere Using a Kitchen Pot Helmet",
  "Why Ketchup Was Sold as Medicine for Indigestion in the 1830s",
  "The Submarine That Sank Itself Because Someone Flushed the Toilet Wrong",
  "How a Parrot Helped Solve a Murder Case by Repeating the Victim's Last Words",
  "The 1954 Meteorite That Crashed Through a Roof and Hit a Sleeping Woman",
  "Why the Leaning Tower of Pisa Only Survived Earthquakes Because of Soft Soil",
  "How a Teenager Built a Working Nuclear Reactor in His Mom's Backyard Shed",
  "The Man Who Survived 438 Days Adrift Across the Pacific Ocean",
  "Why Ancient Greeks Avoided Beans Because They Thought They Held Souls",
  "How a Typo in a Stock Order Cost a Japanese Firm 225 Million Dollars in Seconds",
  "The 1986 Balloonfest in Cleveland That Released 1.5 Million Balloons at Once",
  "Why NASA Engineers Used Duct Tape and a Sock to Save Apollo 13",
  "The British Spy Who Fooled the Axis With a Fake Dead Courier",
  "How a Stray Cat Lived Through Three Separate World War II Ship Sinkings",
  "The Man Who Was Arrested for Driving a Motorized Barstool Down the Street",
  "Why Diamonds Were Once Worthless Until One Ad Campaign Changed Everything",
  "How a Simple Post-It Note Glue Failure Created a Billion-Dollar Product",
  "The 1903 Wright Brothers Flight That Was Shorter Than a Boeing 747 Wingspan",
  "Why a Town in Norway Built Giant Mirrors on a Mountain for Winter Sunlight",
  "How a Blind Man Taught Himself to Navigate Using Echolocation Like a Bat",
  "The Chef Who Accidentally Invented Potato Chips Out of Pure Spite",
  "Why the US Government Once Tried to Import Camels Into Texas",
  "How a Dog Walked 2,800 Miles Across America to Find Its Family",
  "The 1979 Skylab Space Station That Crashed Into Australia and Got a Littering Ticket",
  "Why Medieval Knights Had to Train to Fight Giant Snails in Manuscripts",
  "How One Man Traded a Single Red Paperclip Up to an Entire House",
  "The 1966 Sea Turtle Rescue That Led to the Discovery of a Lost Underwater City",
  "Why Bubble Wrap Was Originally Invented to Be 3D Plastic Wallpaper",
  "How a Librarian Hid 5,000 Rare Books Inside a Fake Wall During Wartime",
  "The Man Who Pretended to Be a Surgeon on a Navy Ship Using Medical Textbooks",
  "Why Pineapple Was So Expensive in 1700s Europe That People Rented Them for Parties",
  "How a Single Miscalculated Bridge Resonance Made Tacoma Narrows Twist Like Ribbon",
  "The Woman Who Lived for 40 Years Not Knowing She Had a Twin Inside Her",
  "Why the First Webcam Ever Built Was Just to Check a Coffee Pot",
  "How a Fire in a Circus Tent Inspired a Deaf Boy to Invent Fireproof Paint",
  "The 1920s Endurance Dance Marathons Where People Slept While Moving",
  "Why a Japanese Train Company Apologized for Leaving 20 Seconds Early",
  "How a Diver Found a 2,000-Year-Old Mechanical Computer Off a Greek Island",
  "The Man Who Built a Full-Size Submarine in His Basement Using Scrap Steel",
  "Why a Small Belgian Village Accidentally Became the World Capital of Diamonds",
  "How One Wrong Turn in 1914 Triggered the Start of World War I",
  "The 1992 Rubber Duck Spill That Helped Scientists Map Global Ocean Currents",
  "Why the First Email Ever Sent Was Just Random Letters on a Keyboard",
];

function readProgress() {
  try {
    const data = JSON.parse(fs.readFileSync(PROGRESS_PATH, "utf8"));
    return Number.isInteger(data.index) ? data.index : 0;
  } catch {
    return 0;
  }
}

function writeProgress(index) {
  fs.writeFileSync(PROGRESS_PATH, JSON.stringify({ index }));
}

function getNextTopic({ advance = true } = {}) {
  const index = readProgress() % topics.length;
  const topic = topics[index];
  if (advance) writeProgress((index + 1) % topics.length);
  return topic;
}

function peekNextTopic() {
  return getNextTopic({ advance: false });
}

module.exports = { topics, getNextTopic, peekNextTopic };
