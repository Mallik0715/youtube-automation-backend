// Horror Series - "The 3:07 AM Voicemail": supernatural thriller. Scenes: home, street, cabin.
// Planted clue: Leo's sister Mira's watch stopped at 3:07 AM (Part 2) -> the voicemail isn't coming from her grave, it's coming from inside his own attic (Part 4).
const { L, V, CARD, seg } = require("./helpers");

module.exports = {
  id: "the-3am-voicemail",
  title: "The 3:07 AM Voicemail",
  music: "suspense",
  hashtags: ["#shorts", "#horror", "#scarystories", "#thriller", "#animation"],
  description: "At 3:07 AM, Leo gets a voicemail from his sister's phone. She passed away two years ago.",
  parts: [
    {
      title: "The Voicemail",
      hook: "My dead sister's phone just left me a *voicemail* at 3:07 AM",
      segments: [
        seg("home", true, ["A", "B"], [
          V("C", "Leo... don't look at the window.", { fx: "shake", sfx: "stinger" }),
          L("B", "surprised", "Max! That was Mira's voice! Her phone has been buried with her for two years!"),
          L("A", "worried", "Play it again. Slowly."),
          V("C", "It's standing right behind you.", { sfx: "boom", fx: "shake" }),
        ]),
        seg("home", true, ["A", "B"], [
          CARD("10 MINUTES EARLIER", null, "whoosh"),
          L("B", "neutral", "I was asleep on the couch when my phone buzzed."),
          L("A", "worried", "Look at the caller ID. 'Unknown'... wait. No, that's her old number."),
          CARD("3:07 AM", "shake", "knock"),
          L("B", "surprised", "Did you hear that?! Three knocks on the glass!", { fx: "shake" }),
          L("A", "worried", "Nobody's on the porch, Leo. We're on the second floor."),
          L("B", "worried", "Should I open the curtains or run? Comment below and follow for Part 2!"),
        ]),
      ],
    },
    {
      title: "The Window",
      hook: "There were *handprints* on the outside of my second-floor window",
      segments: [
        seg("home", true, ["A", "B"], [
          L("B", "worried", "Okay, I'm pulling the curtain back on three."),
          L("A", "surprised", "Wait—there's nothing there. Just rain."),
          L("B", "surprised", "Look closer at the glass, Max. Those are handprints.", { fx: "shake", sfx: "stinger" }),
          L("A", "worried", "And they're on the OUTSIDE. Nobody can climb a flat brick wall."),
        ]),
        seg("street", true, ["A", "B"], [
          L("B", "worried", "Wait... look down at the sidewalk."),
          L("A", "surprised", "Someone's standing under the streetlight. Holding a phone.", { sfx: "thunder" }),
          V("C", "You shouldn't have looked.", { fx: "shake" }),
        ]),
      ],
    },
    {
      title: "The Signal",
      hook: "We traced the 3:07 AM voicemail. It came from *inside* the house",
      segments: [
        seg("home", true, ["A", "B"], [
          L("A", "neutral", "I called my friend at the phone company. He traced the cell tower ping."),
          L("B", "worried", "Well? Where was it sent from? The cemetery?"),
          L("A", "surprised", "No, Leo. It bounced off your own Wi-Fi router.", { fx: "shake", sfx: "boom" }),
          L("B", "surprised", "That's impossible. It's just the two of us in here."),
          L("A", "worried", "What's behind that locked door at the top of the stairs?"),
        ]),
      ],
    },
    {
      title: "The Attic",
      hook: "Someone has been living in my *attic*—and using my sister's phone",
      segments: [
        seg("room", true, ["A", "B", "D"], [
          L("B", "surprised", "There's a mattress up here. And food wrappers.", { sfx: "footsteps" }),
          L("A", "worried", "Leo! Look on the desk. That's Mira's cracked phone."),
          L("D", "neutral", "You weren't supposed to come up here before 3:07.", { hooded: true, fx: "shake", sfx: "stinger" }),
          L("B", "surprised", "Who are you?! How did you get my sister's phone?!"),
          L("D", "smug", "She didn't need it anymore. And tonight... neither do you.", { hooded: true }),
        ]),
      ],
    },
    {
      title: "3:08 AM",
      hook: "We escaped the attic—until the *real* Mira called",
      segments: [
        seg("street", true, ["A", "B"], [
          L("B", "surprised", "Don't stop running! Keep going until we hit the main road!", { sfx: "footsteps" }),
          L("A", "worried", "The cops are three minutes out! He's trapped inside!"),
          L("B", "surprised", "Wait... my phone is buzzing again.", { fx: "shake" }),
          V("C", "Good job, Leo. Now look behind you.", { sfx: "boom", fx: "shake" }),
          L("A", "worried", "If the intruder is locked inside... who just sent that?"),
        ]),
      ],
    },
  ],
};

