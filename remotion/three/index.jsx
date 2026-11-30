// 3D versions of scenes. A scene listed here is drawn in three.js instead of 2D, but only when the render
// asks for it (THREE_SCENES=street in the environment, or inputProps.threeScenes) - see services/remotionGl.js.
import { Street3D } from "./Street3D";

export const THREE_SCENES = {
  street: Street3D,
};
