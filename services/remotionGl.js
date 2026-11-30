// Settings for scenes drawn in 3D (remotion/three).
//
// THREE_SCENES=street            -> the street is drawn in three.js instead of 2D (comma-separated list)
// REMOTION_GL=angle|swangle|...  -> override the WebGL backend Chrome uses
//
// 3D needs WebGL in the headless Chrome Remotion renders with. "angle" uses the graphics card (Windows / Mac);
// GitHub's Linux runners have no graphics card, so there "swangle" draws on the CPU (slower, same picture).

/** The full 3D world (remotion/world) is the default; WORLD3D=0 goes back to the 2D drawings */
function world3d() {
  return process.env.WORLD3D !== "0";
}

function threeScenes() {
  return (process.env.THREE_SCENES || "").split(",").map(s => s.trim()).filter(Boolean);
}

function glBackend() {
  return process.env.REMOTION_GL || (process.platform === "linux" ? "swangle" : "angle");
}

/** chromiumOptions for selectComposition / renderMedia / renderStill; {} when nothing is drawn in 3D */
function chromiumOptionsFor(scenes, world = false) {
  return scenes.length || world ? { gl: glBackend() } : {};
}

module.exports = { world3d, threeScenes, glBackend, chromiumOptionsFor };
