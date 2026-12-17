import React from "react";
import { Composition } from "remotion";
import { Skit } from "./Skit";
import { MotionShort } from "./MotionShort";
import { Pisa, PISA_FPS, PISA_FRAMES } from "./showcase/Pisa";
import { Lighthouse, LIGHTHOUSE_FPS, LIGHTHOUSE_FRAMES } from "./showcase/Lighthouse";
import { Keeper, KEEPER_FPS, KEEPER_FRAMES } from "./showcase/Keeper";
import { Abu, ABU_FPS, ABU_FRAMES } from "./showcase/Abu";
import { Citicorp, CITICORP_FRAMES } from "./showcase/citicorp";
import { Falkirk, FALKIRK_FRAMES } from "./showcase/falkirk";
import { Venice, VENICE_FRAMES } from "./showcase/venice";
import { Panama, PANAMA_FRAMES } from "./showcase/panama";
import { Titanic, TITANIC_FRAMES } from "./showcase/titanic";
import { Brooklyn, BROOKLYN_FRAMES } from "./showcase/brooklyn";
import { Hoover, HOOVER_FRAMES } from "./showcase/hoover";
import { Wobbly, WOBBLY_FRAMES } from "./showcase/wobbly";
import { Taipei, TAIPEI_FRAMES } from "./showcase/taipei";
import { Chicago, CHICAGO_FRAMES } from "./showcase/chicago";
import { AutoShort } from "./auto/AutoShort";
import { StoryShort } from "./story/StoryShort";

export const FPS = 30;

// Sample skit so `npm run studio` shows something without running the pipeline.
// Timings are estimated (~0.38s per word); real runs use the measured voice timings.
const demoLines = [
  { speaker: "B", emotion: "worried", text: "Why do I keep checking if she viewed my story?" },
  { speaker: "A", emotion: "smug", text: "Because your brain treats her attention like a slot machine." },
  { speaker: "B", emotion: "surprised", text: "A slot machine? I'm not gambling!" },
  { speaker: "A", emotion: "happy", text: "Random rewards hook you harder than steady ones. Every maybe feels like a jackpot." },
  { speaker: "B", emotion: "worried", text: "So the less she replies, the more I care?" },
  { speaker: "A", emotion: "neutral", text: "Exactly. Unpredictable is addictive. Consistent is safe." },
  { speaker: "B", emotion: "happy", text: "Okay, I'm muting her story right now." },
  { speaker: "A", emotion: "smug", text: "Says the guy refreshing it with his other hand." },
];
let t = 0.2;
const demo = demoLines.map(l => {
  const start = t;
  const end = start + l.text.split(" ").length * 0.38;
  t = end + 0.3;
  return { ...l, start, end };
});

// 3D street test (npm run test:3d): day, golden hour, then night, with the street drawn in three.js
const demo3dLines = [
  { speaker: "A", emotion: "neutral", text: "This street looked normal the first time I walked it." },
  { speaker: "B", emotion: "worried", text: "Then why does the bakery sign keep changing?" },
  { speaker: "A", emotion: "surprised", text: "Wait. Look at the sky.", details: ["sunset"] },
  { speaker: "B", emotion: "worried", text: "It is getting dark way too fast.", night: true },
  { speaker: "A", emotion: "smug", text: "Every light on this street just turned on at once.", night: true },
];
let t3 = 0.2;
const demo3d = demo3dLines.map(l => {
  const start = t3;
  const end = start + l.text.split(" ").length * 0.38;
  t3 = end + 0.3;
  return { ...l, start, end };
});

// Full 3D world test (npm run test:world): every set kind, the car, day / sunset / night, close-ups and movement
const storyLines = [
  { speaker: "N", focus: "A", cast: ["A"], scene: "street", emotion: "neutral", text: "Every morning the sheriff parked his car on Main Street." },
  { speaker: "A", cast: ["A", "B"], scene: "street", emotion: "worried", text: "Something about this town feels wrong today." },
  { speaker: "B", cast: ["A", "B"], scene: "street", emotion: "smug", text: "You say that every single day, sheriff." },
  { speaker: "N", focus: "B", cast: ["A", "B"], scene: "street", emotion: "worried", text: "Leo dived inside the car and turned the key." },
  { speaker: "N", focus: "A", cast: ["A", "B"], scene: "street", emotion: "scared", text: "The engine clicked once and died." },
  { speaker: "N", cast: ["A", "B"], scene: "road", inCar: true, details: ["sheriff"], emotion: "neutral", text: "So he drove out past the fields toward the old tree." },
  { speaker: "A", cast: ["A", "B"], scene: "road", inCar: true, details: ["sheriff"], emotion: "surprised", text: "Hold on. Did you see that?" },
  { speaker: "N", focus: "B", cast: ["A", "B"], scene: "park", details: ["sunset"], emotion: "neutral", move: "in", text: "By sunset they reached the park." },
  { speaker: "B", cast: ["A", "B"], scene: "park", details: ["sunset"], emotion: "happy", text: "It is just a tree. Relax." },
  { speaker: "N", focus: "B", cast: ["B"], scene: "bedroom", night: true, emotion: "worried", text: "That night, Leo could not sleep." },
  { speaker: "B", cast: ["B"], scene: "bedroom", night: true, emotion: "scared", positions: { B: "crouch" }, text: "Who is knocking at this hour?" },
  { speaker: "N", focus: "A", cast: ["A"], scene: "controlroom", night: true, emotion: "scared", prop: "radio", text: "In the basement, the radio turned on by itself." },
];
let ts = 0.2;
const story = storyLines.map(l => {
  const start = ts;
  const end = start + l.text.split(" ").length * 0.38;
  ts = end + 0.3;
  return { ...l, start, end };
});
const storyLooks = { A: { hat: "cowboy", mustache: true, sunglasses: true, shirt: "#c8b48a", sleeve: "#c8b48a", pants: "#5a4a3a", hairStyle: "bald" } };

export const Root = () => (
  <>
  <Composition
    id="Story3DTest"
    component={Skit}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={Math.ceil((ts + 0.5) * FPS)}
    defaultProps={{ scene: "street", lines: story, durationSeconds: ts + 0.5, audio: null, world3d: true, looks: storyLooks }}
  />
  <Composition
    id="Street3DTest"
    component={Skit}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={Math.ceil((t3 + 0.5) * FPS)}
    defaultProps={{ scene: "street", lines: demo3d, durationSeconds: t3 + 0.5, audio: null, threeScenes: ["street"] }}
  />
  <Composition
    id="Skit"
    component={Skit}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS * 10}
    defaultProps={{ scene: "cafe", lines: demo, durationSeconds: t + 0.5, audio: null }}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(FPS, Math.ceil(props.durationSeconds * FPS)),
    })}
  />
  <Composition
    id="MotionShort"
    component={MotionShort}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS * 10}
    defaultProps={{ lines: [], durationSeconds: 10, title: "SPEND $100M IN 24 HOURS" }}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(FPS, Math.ceil(props.durationSeconds * FPS)),
    })}
  />
  <Composition id="Pisa" component={Pisa} fps={PISA_FPS} width={1080} height={1920} durationInFrames={PISA_FRAMES} />
  <Composition id="Lighthouse" component={Lighthouse} fps={LIGHTHOUSE_FPS} width={1080} height={1920} durationInFrames={LIGHTHOUSE_FRAMES} />
  <Composition id="Keeper" component={Keeper} fps={KEEPER_FPS} width={1080} height={1920} durationInFrames={KEEPER_FRAMES} />
  <Composition id="Abu" component={Abu} fps={ABU_FPS} width={1080} height={1920} durationInFrames={ABU_FRAMES} />
  {/* Batch 2 hand-made showcase shorts (one folder each: remotion/showcase/<id>/) */}
  <Composition id="Citicorp" component={Citicorp} fps={30} width={1080} height={1920} durationInFrames={CITICORP_FRAMES} />
  <Composition id="Chicago" component={Chicago} fps={30} width={1080} height={1920} durationInFrames={CHICAGO_FRAMES} />
  <Composition id="Taipei" component={Taipei} fps={30} width={1080} height={1920} durationInFrames={TAIPEI_FRAMES} />
  <Composition id="Wobbly" component={Wobbly} fps={30} width={1080} height={1920} durationInFrames={WOBBLY_FRAMES} />
  <Composition id="Hoover" component={Hoover} fps={30} width={1080} height={1920} durationInFrames={HOOVER_FRAMES} />
  <Composition id="Brooklyn" component={Brooklyn} fps={30} width={1080} height={1920} durationInFrames={BROOKLYN_FRAMES} />
  <Composition id="Titanic" component={Titanic} fps={30} width={1080} height={1920} durationInFrames={TITANIC_FRAMES} />
  <Composition id="Panama" component={Panama} fps={30} width={1080} height={1920} durationInFrames={PANAMA_FRAMES} />
  <Composition id="Venice" component={Venice} fps={30} width={1080} height={1920} durationInFrames={VENICE_FRAMES} />
  <Composition id="Falkirk" component={Falkirk} fps={30} width={1080} height={1920} durationInFrames={FALKIRK_FRAMES} />
  {/* Automatic showcase-style shorts: world built by the AI director (services/autoDirectorService.js) */}
  <Composition
    id="AutoShort"
    component={AutoShort}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS * 10}
    defaultProps={{ lines: [], plan: { objects: [], beats: [] }, hook: null, endCard: null, durationSeconds: 10 }}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(FPS, Math.ceil(props.durationSeconds * FPS)),
    })}
  />
  <Composition
    id="StoryShort"
    component={StoryShort}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS * 10}
    defaultProps={{ lines: [], hook: null, endCard: null, looks: null, durationSeconds: 10 }}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(FPS, Math.ceil(props.durationSeconds * FPS)),
    })}
  />
  </>
);
