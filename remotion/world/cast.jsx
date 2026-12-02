// 2D billboard character cards + contact blobs on the NOINK layer (ported from claude-animated-shorts/templates/bridge/cast.ts)
import * as THREE from "three";
import { Pen, drawToonCharacter, fxContact } from "./toon";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00205; // 1000 design units -> ~2.05m tall character
const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const BLOB_GEO = new THREE.PlaneGeometry(1, 1);

const makeEntry = (w, h) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  constructor() {
    this.live = new Map();
    this.free = [];
    this.reqs = [];
  }
  req(key, w, h, k, draw) {
    const r = { key: `${w}x${h}|${key}`, w, h, k, draw, tex: null };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d");
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

export class ActorCard {
  constructor(parent) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY_GEO, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);

    this.blobMat = blobMaterial(blank);
    this.blob = new THREE.Mesh(BLOB_GEO, this.blobMat);
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = 0.015;
    this.blob.scale.set(0.66, 0.36, 1);
    this.blob.renderOrder = 0.5;
    this.blob.layers.set(NOINK);

    this.root = new THREE.Group();
    this.root.add(this.mesh, this.blob);
    parent.add(this.root);
    this.req = null;
    this.blobReq = null;
  }

  headWorld(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    const y = this.root.userData?.inCar ? 0.82 : 1.48;
    return out.set(0, y, 0).applyMatrix4(this.root.matrixWorld);
  }

  queue(pool, who, look, state, camPos, sunDir, blobRgb) {
    const d = this.root.getWorldPosition(new THREE.Vector3()).distanceTo(camPos);
    const [cw, ch, k] = d < 3.2 ? [1200, 2000, 2.0] : d < 6.5 ? [720, 1200, 1.2] : [420, 700, 0.7];
    const openQ = Math.round((state.voice ?? (state.talk > 0.2 ? 0.55 : 0)) * 8) / 8;
    const walkQ = Math.round((state.walk || 0) * 4) / 4;
    const phaseQ = walkQ > 0 ? Math.round(((state.walkPhase || 0) / (Math.PI * 2)) * 12) % 12 : 0;
    const waveQ = state.gesture > 0.2 ? Math.round(Math.sin((state.t || 0) * 6) * 4) / 4 : 0;
    const holdQ = state.hold && state.holdK > 0.15 ? state.hold : "";
    const facing = state.facingSign || 1;
    const seed = (who.charCodeAt(0) % 7) + 1;
    const lightAngle = sunDir ? Math.atan2(-sunDir.y, sunDir.x) : -2.09;
    const lightQ = Math.round(lightAngle * 4) / 4;

    const key = [
      who,
      state.emotion || "neutral",
      openQ,
      state.blink ? 1 : 0,
      walkQ,
      phaseQ,
      state.sit ? 1 : 0,
      state.crouch ? 1 : 0,
      waveQ,
      holdQ,
      facing,
      lightQ,
    ].join(":");

    this.req = pool.req(key, cw, ch, k, (p) =>
      drawToonCharacter(p, look, {
        emotion: state.emotion,
        open: openQ,
        blink: !!state.blink,
        walk: walkQ,
        walkPhase: state.walkPhase || 0,
        sit: !!state.sit,
        crouch: !!state.crouch,
        wave: waveQ,
        hold: holdQ,
        holdK: state.holdK || 0,
        light: lightQ,
        facing,
        seed,
      })
    );

    const bCol = `#${blobRgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")}`;
    this.blobReq = pool.req(`blob|${bCol}`, 128, 128, 1, (p) => fxContact(p, bCol));
  }

  bind(camPos, actorShadow = false) {
    if (this.req?.tex) {
      this.mat.map = this.req.tex;
      this.dmat.map = this.req.tex;
    }
    if (this.blobReq?.tex) {
      const bt = this.blobReq.tex;
      if (bt.generateMipmaps) {
        bt.generateMipmaps = false;
        bt.minFilter = THREE.LinearFilter;
        bt.needsUpdate = true;
      }
      this.blobMat.map = bt;
    }
    this.mesh.castShadow = actorShadow;
    // Yaw-only billboard toward camera
    const wp = this.root.getWorldPosition(new THREE.Vector3());
    const yaw = Math.atan2(camPos.x - wp.x, camPos.z - wp.z) - this.root.rotation.y;
    this.mesh.rotation.set(0, yaw, 0);
    this.blob.visible = !this.root.userData?.inCar;
  }
}

