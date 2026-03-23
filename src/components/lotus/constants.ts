export interface PetalTierConfig {
  readonly count: number;
  readonly angleOffset: number;
  readonly idStart: number;
  readonly idStep: number;
  readonly tierValue: number;
  readonly radiusOffset: number;
  readonly heightOffset: number;
  readonly baseTilt: number;
  readonly bloomTilt: number;
  readonly swayAmp: number;
  readonly swayFreq: number;
  readonly swayPhaseStep: number;
  readonly swayPhaseOffset: number;
  readonly geometry: {
    readonly length: number;
    readonly maxWidth: number;
    readonly cupDepth: number;
    readonly bellyOut: number;
    readonly tipCurveIn: number;
  };
}

/** Density-sorted monospace glyph ramp ordered from lightest to heaviest ink weight. */
export const ASCII_GLYPHS = " .`:-=+*#%@";

export const ATLAS_CELL_SIZE = {
  width: 64,
  height: 88,
} as const;

export const CAMERA_CONFIG = {
  fov: 32,
  near: 0.1,
  far: 40,
  basePosition: { x: 0, y: 1.55, z: 6.15 },
  lookAt: { x: 0, y: 0.62, z: 0 },
  scrollLiftY: 1.45,
  scrollZoomZ: 0.65,
  parallaxX: 0.55,
  parallaxY: 0.35,
} as const;

export const PETAL_TIERS = {
  inner: {
    count: 5,
    angleOffset: Math.PI * 0.1,
    idStart: 0.68,
    idStep: 0.036,
    tierValue: 0.85,
    radiusOffset: 0.22,
    heightOffset: 0.14,
    baseTilt: 0.14,
    bloomTilt: 0.2,
    swayAmp: 0.025,
    swayFreq: 1.1,
    swayPhaseStep: 1.1,
    swayPhaseOffset: 0,
    geometry: {
      length: 1.85,
      maxWidth: 0.78,
      cupDepth: 0.24,
      bellyOut: 0.26,
      tipCurveIn: 0.22,
    },
  },
  mid: {
    count: 7,
    angleOffset: 0,
    idStart: 0.42,
    idStep: 0.034,
    tierValue: 0.55,
    radiusOffset: 0.3,
    heightOffset: 0.08,
    baseTilt: 0.52,
    bloomTilt: 0.3,
    swayAmp: 0.03,
    swayFreq: 0.9,
    swayPhaseStep: 0.8,
    swayPhaseOffset: 1.0,
    geometry: {
      length: 2.05,
      maxWidth: 0.96,
      cupDepth: 0.24,
      bellyOut: 0.44,
      tipCurveIn: 0.18,
    },
  },
  outer: {
    count: 9,
    angleOffset: Math.PI / 9,
    idStart: 0.16,
    idStep: 0.026,
    tierValue: 0.25,
    radiusOffset: 0.38,
    heightOffset: 0.02,
    baseTilt: 0.96,
    bloomTilt: 0.28,
    swayAmp: 0.035,
    swayFreq: 0.75,
    swayPhaseStep: 0.7,
    swayPhaseOffset: 2.0,
    geometry: {
      length: 2.15,
      maxWidth: 1.06,
      cupDepth: 0.18,
      bellyOut: 0.56,
      tipCurveIn: 0.08,
    },
  },
} as const satisfies Record<string, PetalTierConfig>;

export const STAMEN_COUNT = 14;

export const SEMANTIC_IDS = {
  water: 0.05,
  core: 0.95,
} as const;

export function getResponsiveAsciiCellSize(widthPx: number): number {
  if (widthPx < 640) return 6.8;
  if (widthPx < 1100) return 8.2;
  return 9.2;
}

export function getResponsiveLotusScale(widthPx: number): number {
  if (widthPx < 640) return 0.72;
  if (widthPx < 1024) return 0.88;
  return 1.02;
}
