// Post-processing for the showcase shorts: cartoon ink outlines (the World3D InkPass), bloom on bright
// things (lamps, sparks) and neutral tone mapping. Mount once inside the ThreeCanvas.
// Things that must not get outlines (sky, clouds, water, labels, billboards, glows) go on the NOINK layer:
// any MeshBasic / Shader / transparent material, or anything under a group with userData.noink.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, RenderPass, EffectPass, BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "../../world/ink";

function markNoInk(root) {
  const walk = (o, inherited) => {
    const no = inherited || !!o.userData?.noink;
    if (o.isMesh || o.isInstancedMesh || o.isSprite || o.isPoints || o.isLine) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const skip = no || mats.some((m) => m && (m.isMeshBasicMaterial || m.isShaderMaterial || m.transparent));
      if (skip) o.layers.set(NOINK);
      else if (o.layers.mask === 1 << NOINK) o.layers.set(0);
    }
    for (const c of o.children) walk(c, no);
  };
  walk(root, false);
}

export function Post({ bloom = 0.55, ink = {} }) {
  const { gl, scene, camera, size } = useThree();
  const fx = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping;
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    const inkPass = new InkPass(scene, camera, { widthNear: 4.2, widthFar: 2.6, distNear: 8, distFar: 120, fadeNear: 220, fadeFar: 520, ...ink });
    const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: bloom, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(inkPass);
    composer.addPass(new EffectPass(camera, b, tone));
    return { composer, inkPass };
  }, [gl, scene, camera]);
  useEffect(() => { fx.composer.setSize(size.width, size.height); }, [fx, size.width, size.height]);
  useEffect(() => () => { fx.composer.dispose(); fx.inkPass.dispose(); }, [fx]);
  useFrame((_, delta) => {
    camera.layers.enable(NOINK);
    markNoInk(scene);
    fx.composer.render(delta);
  }, 1);
  return null;
}
