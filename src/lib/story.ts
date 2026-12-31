/**
 * Shared, mutable scene state for the homepage film.
 * GSAP's master timeline writes to `S`; the WebGL scene reads it every frame.
 * Nothing here triggers React renders.
 */
export const INITIAL = {
  progress: 0,
  intro: 0,
  camX: 0,
  camY: 0,
  camZ: 9,
  tgtX: 0,
  tgtY: 0,
  tgtZ: 0,
  fov: 32,
  bX: 0,
  bY: 0,
  bZ: 0,
  bRotX: 0,
  bRotY: 0,
  bRotZ: 0,
  bScale: 1,
  /** index into WORLDS, fractions blend */
  world: 0,
  /** index into WORDS, fractions slide one word out and the next in */
  word: 0,
  /** how much the type behind the product ripples */
  wob: 0,
  /** strength of that type */
  ink: 1,
  explode: 0,
  lift: 0,
  /** 0 hidden, 0..1 forming on the tip, 1..2 falling to the pool */
  drop: 0,
  /** rings spreading after the drop lands, 0..1 */
  ripple: 0,
  poolY: -1.72,
  /** liquid body and beads: 0 hidden, 1 shown */
  body: 0,
  /** index into bead formations, fractions blend */
  form: 0,
  orbit: 0,
};

export type StoryState = typeof INITIAL;
export const S: StoryState = { ...INITIAL };

/** Sky top, horizon, and the liquid colour of each scene */
export const WORLDS = [
  { a: "#ff8a66", b: "#ffd9c4", liquid: "#ff9c78", name: "hero" },
  { a: "#ff7454", b: "#ffc6a6", liquid: "#ff8f66", name: "drop" },
  { a: "#ff6a13", b: "#ffb545", liquid: "#ff8a1f", name: "vitamin c" },
  { a: "#8d77ea", b: "#dccfff", liquid: "#a38cff", name: "niacinamide" },
  { a: "#3aa6de", b: "#c2eefb", liquid: "#74d0f4", name: "hyaluronic" },
  { a: "#ea4583", b: "#ffbdd0", liquid: "#ff6d9f", name: "peptides" },
  { a: "#ffd9cd", b: "#fff6f2", liquid: "#ffb99f", name: "anatomy" },
  { a: "#f0628e", b: "#ffc593", liquid: "#ff8f84", name: "buy" },
] as const;

/** Giant type rendered inside the scene so the glass and liquid can bend it */
export const WORDS = ["Velora", "10%", "5%", "2%", "2×", ""] as const;

/** How far beside the bottle the dropper lets go, and where that lands in the pool */
export const DROP_X = 1.3;
export const LAND_X = 0.3;

export const PLUM = "#3a1230";

export const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
export const drag = { active: false, rot: 0, vel: 0, lastX: 0 };

/** Screen position (px) of each exploded part, read by the HTML labels */
export const anchors: { x: number; y: number }[] = [];

/** Bridge so DOM-side code can request a frame from the on-demand canvas. */
export const sceneBus = {
  invalidate: () => {},
};

export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number, a: number, b: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
