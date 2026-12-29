import { evaluateDayPhaseLighting } from "./sceneAnchors";
import type { WeatherCondition } from "./weatherEngine";

export type DioramaHorizonAssetId = "horizon_cascade_ridge";

export type DioramaPropAssetId =
  | "tree_autumn_maple"
  | "tree_evergreen_pine"
  | "tree_autumn_russet"
  | "bush_autumn_shrub"
  | "lamp_courtyard_bollard"
  | "fg_wrought_iron_lamp"
  | "fg_autumn_maple_bough";

export type DioramaPropPbrProfile =
  | "foliage_canopy"
  | "pine_spire"
  | "shrub_mound"
  | "iron_lantern";

export type DioramaLayerGroup =
  | "back_flora"
  | "mid_flora"
  | "courtyard_lamps"
  | "fg_boughs";

export interface DioramaPropSwayDef {
  /** Horizontal bend amplitude in normalized UV space (0 for rigid iron posts) */
  readonly amplitude: number;
  readonly frequencyHz: number;
  readonly phase: number;
  /** Bending stiffness exponent from root (v=1) to crown (v=0): higher = stiffer trunk */
  readonly stiffness: number;
  /** High-frequency outer leaf flutter multiplier */
  readonly flutter: number;
}

export interface DioramaContactShadowDef {
  readonly rxNorm: number;
  readonly ryNorm: number;
  readonly opacity: number;
  readonly offsetYNorm: number;
}

export interface DioramaCastShadowDef {
  /** Multiplier applied to sprite display width for projected ground shadow */
  readonly widthFactor: number;
  /** Base length multiplier at midday/afternoon before sun elevation stretch */
  readonly lengthFactor: number;
  readonly opacity: number;
}

export interface DioramaAttachedLightDef {
  /** Lantern glass center inside sprite local UVs (0..1) */
  readonly localU: number;
  readonly localV: number;
  readonly colorHex: string;
  readonly haloSizeNorm: number;
  readonly coneHeightNorm: number;
  readonly lightRadiusNorm: number;
  readonly lightIntensity: number;
  readonly groundReflectV: number;
  readonly duskNightOnly: boolean;
}

export interface DioramaPropPlacement {
  readonly propId: string;
  readonly assetId: DioramaPropAssetId;
  readonly group: DioramaLayerGroup;
  readonly pbrProfile: DioramaPropPbrProfile;
  readonly xNorm: number;
  readonly yNorm: number;
  readonly originX: number;
  readonly originY: number;
  readonly heightNorm: number;
  readonly depth: number;
  /** Pointer parallax depth weight (< 1 = behind schoolhouse, > 1 = in front) */
  readonly parallaxFactor: number;
  readonly flipX?: boolean;
  /** Optional atmospheric depth tint (e.g. misty slate on distant pines) */
  readonly tintHex?: string;
  readonly alpha?: number;
  readonly sway: DioramaPropSwayDef;
  readonly contactShadow?: DioramaContactShadowDef;
  readonly castShadow?: DioramaCastShadowDef;
  readonly attachedLight?: DioramaAttachedLightDef;
}

export interface DioramaGodRayDef {
  readonly rayId: string;
  readonly xNorm: number;
  readonly yNorm: number;
  readonly widthNorm: number;
  readonly heightNorm: number;
  readonly rotationRad: number;
  readonly intensityMul: number;
}

export interface DioramaFarHorizonDef {
  readonly assetId: DioramaHorizonAssetId;
  readonly depth: number;
  readonly parallaxFactor: number;
  readonly yCenterNorm: number;
  readonly heightNorm: number;
  readonly dofBlurBase: number;
  readonly aerialHazeBase: number;
}

export interface DioramaMistRibbonDef {
  readonly mistId: string;
  readonly depth: number;
  readonly yNorm: number;
  readonly heightNorm: number;
  readonly parallaxFactor: number;
  readonly driftSpeedPx: number;
  readonly baseAlpha: number;
}

export interface WindowPortalQuadDef {
  readonly u0: number;
  readonly u1: number;
  readonly vTop0: number;
  readonly vTop1: number;
  readonly vBot0: number;
  readonly vBot1: number;
  readonly protectWoodMullions?: boolean;
  readonly feather?: number;
}

export interface WindowPortalKeepoutRect {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  readonly feather?: number;
}

export interface WindowGazeAnchorDef {
  readonly focusX: number;
  readonly focusY: number;
  readonly zoom: number;
}

export interface WindowPortalDefinition {
  readonly portalId: string;
  readonly cutoutMode: "clean_rect" | "wood_mullion_guard";
  readonly panes: readonly WindowPortalQuadDef[];
  readonly keepouts?: readonly WindowPortalKeepoutRect[];
  readonly gazeCamera: WindowGazeAnchorDef;
  readonly dropScale: number;
  readonly rainRegion: {
    readonly u0: number;
    readonly u1: number;
    readonly v0: number;
    readonly v1: number;
  };
  readonly blindsSupported: boolean;
}

export interface WindowContemplationOutcome {
  readonly durationMinutes: number;
  readonly stressDelta: number;
  readonly focusDelta: number;
  readonly thought: string;
}

export interface SceneDioramaDefinition {
  readonly viewId: string;
  readonly hasSkyCutoutBase: boolean;
  readonly farHorizon?: DioramaFarHorizonDef;
  readonly mistRibbons: readonly DioramaMistRibbonDef[];
  readonly baseWindStrength: number;
  readonly props: readonly DioramaPropPlacement[];
  readonly godRays: readonly DioramaGodRayDef[];
  readonly enableAutumnLeaves: boolean;
  readonly windowPortal?: WindowPortalDefinition;
}

export interface DioramaSunShadowState {
  readonly visible: boolean;
  /** Horizontal skew/offset direction driven by sun azimuth (-1 east -> +1 west) */
  readonly skewX: number;
  /** Projected shadow length multiplier (longer at dawn/sunset, compact at noon) */
  readonly scaleY: number;
  readonly opacity: number;
}

export interface DioramaReflectionProbe {
  readonly skyTopRgb: readonly [number, number, number];
  readonly skyHorizonRgb: readonly [number, number, number];
  readonly sunGlowRgb: readonly [number, number, number];
  readonly sunX: number;
  readonly baseReflectStrength: number;
}

export interface DioramaSkyAtmosphere {
  readonly topHex: string;
  readonly midHex: string;
  readonly horizonHex: string;
  readonly cloudHex: string;
  readonly topRgb: readonly [number, number, number];
  readonly midRgb: readonly [number, number, number];
  readonly horizonRgb: readonly [number, number, number];
  readonly cloudRgb: readonly [number, number, number];
  readonly sunGlowRgb: readonly [number, number, number];
  readonly sunUv: readonly [number, number];
  readonly sunStrength: number;
  readonly isMoon: boolean;
  readonly cloudAlpha: number;
  readonly starAlpha: number;
  readonly godRayAlpha: number;
  readonly godRayHex: string;
  readonly mistHex: string;
  readonly mistRgb: readonly [number, number, number];
  readonly mistDensity: number;
  readonly rimColorRgb: readonly [number, number, number];
  readonly rimStrength: number;
  readonly windowEmissiveAlpha: number;
  readonly lampNightStrength: number;
  readonly bloomThreshold: number;
  readonly bloomIntensity: number;
  readonly bloomTintRgb: readonly [number, number, number];
  readonly reflectionProbe: DioramaReflectionProbe;
  readonly sunShadow: DioramaSunShadowState;
}

export interface DioramaOpticalPlaneMetrics {
  readonly lodMaxResolution: number;
  readonly dofBlurAmount: number;
  readonly aerialHazeAmount: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) =>
    Math.round(clamp(c, 0, 255))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  return rgbToHex(lerp(r1, r2, t), lerp(g1, g2, t), lerp(b1, b2, t));
}

function hexToRgb01(hex: string): readonly [number, number, number] {
  const [r, g, b] = parseHexRgb(hex);
  return [r / 255, g / 255, b / 255];
}

/**
 * Pure deterministic solver for per-plane Distance LOD texture resolution,
 * Optical Depth-of-Field blur radius (Circle of Confusion around the schoolhouse
 * focal plane), and Aerial Perspective atmospheric haze amount.
 */
export function resolveDioramaPropOpticalMetrics(input: {
  readonly group: DioramaLayerGroup;
  readonly depth: number;
  readonly weather: WeatherCondition;
  readonly enableMipmapsAndLod: boolean;
  readonly enableDepthOfField: boolean;
  readonly dofStrength: number;
  readonly aerialHazeStrength: number;
}): DioramaOpticalPlaneMetrics {
  const lodMaxResolution = input.enableMipmapsAndLod
    ? input.group === "back_flora"
      ? 384
      : 640
    : 960;

  let baseDof = 0;
  if (input.group === "back_flora") {
    baseDof = input.depth < 2.6 ? 0.56 : 0.28;
  } else if (input.group === "fg_boughs") {
    baseDof = 0.52;
  }
  const dofBlurAmount = input.enableDepthOfField
    ? clamp(baseDof * input.dofStrength, 0, 1.45)
    : 0;

  const weatherHazeBoost =
    input.weather === "light_rain"
      ? 1.35
      : input.weather === "overcast"
        ? 1.18
        : 1.0;

  let baseHaze = 0;
  if (input.group === "back_flora") {
    baseHaze = input.depth < 2.6 ? 0.36 : 0.22;
  } else if (input.group === "mid_flora") {
    baseHaze = input.depth < 9.0 ? 0.08 : 0.03;
  }

  const aerialHazeAmount = input.enableMipmapsAndLod
    ? clamp(baseHaze * weatherHazeBoost * input.aerialHazeStrength, 0, 0.72)
    : 0;

  return {
    lodMaxResolution,
    dofBlurAmount,
    aerialHazeAmount,
  };
}

/**
 * Pure deterministic sun-angle cast shadow solver driven by the 24-hour clock & weather.
 * Shadows swing smoothly from west-pointing at dawn through compact midday to long
 * east-pointing amber shadows at golden hour, softening under overcast clouds and
 * fading out cleanly during rain or night.
 */
export function evaluateDioramaSunShadow(
  minuteOfDay: number,
  weather: WeatherCondition,
): DioramaSunShadowState {
  const hour = (((minuteOfDay % 1440) + 1440) % 1440) / 60;
  // Daylight sun arc from 06:00 to 19:30
  if (hour < 5.75 || hour > 19.6) {
    return { visible: false, skewX: 0, scaleY: 0.4, opacity: 0 };
  }

  const sunProgress = clamp((hour - 6.0) / 13.0, 0, 1); // 0 = sunrise, 0.5 = solar noon, 1 = sunset
  const elevation = Math.sin(sunProgress * Math.PI); // 0 at horizon, 1 at solar noon
  const skewX = lerp(-1.15, 1.15, sunProgress);
  const scaleY = lerp(0.92, 0.34, Math.pow(elevation, 0.65));

  const weatherMul =
    weather === "light_rain" ? 0.12 : weather === "overcast" ? 0.38 : 1.0;
  const twilightFade =
    clamp((hour - 5.75) / 0.85, 0, 1) * clamp((19.6 - hour) / 0.9, 0, 1);
  const opacity = clamp(0.46 * weatherMul * twilightFade, 0, 0.52);

  return {
    visible: opacity > 0.03,
    skewX,
    scaleY,
    opacity,
  };
}

interface DioramaSkyKeyframe {
  readonly hour: number;
  readonly topHex: string;
  readonly midHex: string;
  readonly horizonHex: string;
  readonly cloudHex: string;
  readonly cloudAlpha: number;
  readonly clearStarAlpha: number;
  readonly overcastStarAlpha: number;
  readonly godRayAlpha: number;
  readonly godRayHex: string;
  readonly rimColorRgb: readonly [number, number, number];
  readonly rimStrength: number;
  readonly windowEmissiveAlpha: number;
  readonly lampNightStrength: number;
  readonly mistHex: string;
  readonly mistDensity: number;
  readonly bloomThreshold: number;
  readonly bloomIntensity: number;
  readonly bloomTintRgb: readonly [number, number, number];
  readonly sunGlowHex: string;
  readonly solarStrength: number;
}

function smoothstep01(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function lerpRgbTuple(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

const NIGHT_DIORAMA_KEYFRAME: Omit<DioramaSkyKeyframe, "hour"> = {
  topHex: "#0c1328",
  midHex: "#182442",
  horizonHex: "#2a3a5e",
  cloudHex: "#3a4d74",
  cloudAlpha: 0.32,
  clearStarAlpha: 0.82,
  overcastStarAlpha: 0.14,
  godRayAlpha: 0.06,
  godRayHex: "#7ea6e8",
  rimColorRgb: [0.48, 0.66, 0.98],
  rimStrength: 0.44,
  windowEmissiveAlpha: 0.92,
  lampNightStrength: 1.0,
  mistHex: "#2e4166",
  mistDensity: 0.44,
  bloomThreshold: 0.52,
  bloomIntensity: 0.62,
  bloomTintRgb: [1.0, 0.88, 0.7],
  sunGlowHex: "#a8c6f8",
  solarStrength: 0.0,
};

const DIORAMA_SKY_KEYFRAMES: readonly DioramaSkyKeyframe[] = [
  { hour: 0.0, ...NIGHT_DIORAMA_KEYFRAME },
  { hour: 4.5, ...NIGHT_DIORAMA_KEYFRAME },
  {
    hour: 5.75,
    topHex: "#1e2a4a",
    midHex: "#48486a",
    horizonHex: "#8d6d76",
    cloudHex: "#9b7e88",
    cloudAlpha: 0.41,
    clearStarAlpha: 0.32,
    overcastStarAlpha: 0.05,
    godRayAlpha: 0.18,
    godRayHex: "#d8b498",
    rimColorRgb: [0.78, 0.72, 0.74],
    rimStrength: 0.48,
    windowEmissiveAlpha: 0.58,
    lampNightStrength: 0.78,
    mistHex: "#7a7482",
    mistDensity: 0.49,
    bloomThreshold: 0.59,
    bloomIntensity: 0.52,
    bloomTintRgb: [1.0, 0.88, 0.72],
    sunGlowHex: "#e6b48c",
    solarStrength: 0.0,
  },
  {
    hour: 6.5,
    topHex: "#344468",
    midHex: "#786c88",
    horizonHex: "#e3a67c",
    cloudHex: "#f0be9a",
    cloudAlpha: 0.48,
    clearStarAlpha: 0.04,
    overcastStarAlpha: 0.0,
    godRayAlpha: 0.34,
    godRayHex: "#ffcf96",
    rimColorRgb: [1.0, 0.78, 0.56],
    rimStrength: 0.52,
    windowEmissiveAlpha: 0.34,
    lampNightStrength: 0.56,
    mistHex: "#d8b49c",
    mistDensity: 0.52,
    bloomThreshold: 0.64,
    bloomIntensity: 0.44,
    bloomTintRgb: [1.0, 0.88, 0.74],
    sunGlowHex: "#ffbe82",
    solarStrength: 0.82,
  },
  {
    hour: 8.5,
    topHex: "#536d88",
    midHex: "#8da3b5",
    horizonHex: "#ccd4d8",
    cloudHex: "#e6e9ec",
    cloudAlpha: 0.38,
    clearStarAlpha: 0.0,
    overcastStarAlpha: 0.0,
    godRayAlpha: 0.28,
    godRayHex: "#fff2d6",
    rimColorRgb: [1.0, 0.93, 0.78],
    rimStrength: 0.32,
    windowEmissiveAlpha: 0.06,
    lampNightStrength: 0.0,
    mistHex: "#bcc8d2",
    mistDensity: 0.24,
    bloomThreshold: 0.72,
    bloomIntensity: 0.28,
    bloomTintRgb: [1.0, 0.96, 0.88],
    sunGlowHex: "#fff0cf",
    solarStrength: 0.72,
  },
  {
    hour: 12.5,
    topHex: "#556f8a",
    midHex: "#91a6b7",
    horizonHex: "#d2d8da",
    cloudHex: "#e8ebee",
    cloudAlpha: 0.36,
    clearStarAlpha: 0.0,
    overcastStarAlpha: 0.0,
    godRayAlpha: 0.3,
    godRayHex: "#fff3da",
    rimColorRgb: [1.0, 0.94, 0.8],
    rimStrength: 0.34,
    windowEmissiveAlpha: 0.06,
    lampNightStrength: 0.0,
    mistHex: "#c0ccd6",
    mistDensity: 0.22,
    bloomThreshold: 0.72,
    bloomIntensity: 0.28,
    bloomTintRgb: [1.0, 0.96, 0.88],
    sunGlowHex: "#fff1d4",
    solarStrength: 0.74,
  },
  {
    hour: 15.75,
    topHex: "#5b6d85",
    midHex: "#a0a8b0",
    horizonHex: "#dfd4c4",
    cloudHex: "#eadfd4",
    cloudAlpha: 0.4,
    clearStarAlpha: 0.0,
    overcastStarAlpha: 0.0,
    godRayAlpha: 0.38,
    godRayHex: "#ffdfa8",
    rimColorRgb: [1.0, 0.9, 0.72],
    rimStrength: 0.46,
    windowEmissiveAlpha: 0.1,
    lampNightStrength: 0.0,
    mistHex: "#c8c4be",
    mistDensity: 0.28,
    bloomThreshold: 0.68,
    bloomIntensity: 0.34,
    bloomTintRgb: [1.0, 0.93, 0.82],
    sunGlowHex: "#ffe1ab",
    solarStrength: 0.8,
  },
  {
    hour: 17.75,
    topHex: "#2d3556",
    midHex: "#8c5756",
    horizonHex: "#eb9652",
    cloudHex: "#f4ad72",
    cloudAlpha: 0.54,
    clearStarAlpha: 0.0,
    overcastStarAlpha: 0.0,
    godRayAlpha: 0.46,
    godRayHex: "#ffb062",
    rimColorRgb: [1.0, 0.68, 0.38],
    rimStrength: 0.72,
    windowEmissiveAlpha: 0.64,
    lampNightStrength: 0.8,
    mistHex: "#cf9878",
    mistDensity: 0.48,
    bloomThreshold: 0.58,
    bloomIntensity: 0.56,
    bloomTintRgb: [1.0, 0.82, 0.62],
    sunGlowHex: "#ff9b4e",
    solarStrength: 0.94,
  },
  {
    hour: 18.85,
    topHex: "#1d2542",
    midHex: "#564156",
    horizonHex: "#9a655e",
    cloudHex: "#9c706a",
    cloudAlpha: 0.46,
    clearStarAlpha: 0.22,
    overcastStarAlpha: 0.04,
    godRayAlpha: 0.22,
    godRayHex: "#d89c78",
    rimColorRgb: [0.84, 0.68, 0.64],
    rimStrength: 0.56,
    windowEmissiveAlpha: 0.82,
    lampNightStrength: 0.94,
    mistHex: "#6e6070",
    mistDensity: 0.46,
    bloomThreshold: 0.54,
    bloomIntensity: 0.59,
    bloomTintRgb: [1.0, 0.85, 0.66],
    sunGlowHex: "#e09a72",
    solarStrength: 0.42,
  },
  {
    hour: 19.35,
    topHex: "#121b34",
    midHex: "#273050",
    horizonHex: "#464b68",
    cloudHex: "#545d78",
    cloudAlpha: 0.38,
    clearStarAlpha: 0.56,
    overcastStarAlpha: 0.1,
    godRayAlpha: 0.09,
    godRayHex: "#9ab0d8",
    rimColorRgb: [0.58, 0.66, 0.88],
    rimStrength: 0.47,
    windowEmissiveAlpha: 0.9,
    lampNightStrength: 0.98,
    mistHex: "#3c4869",
    mistDensity: 0.45,
    bloomThreshold: 0.52,
    bloomIntensity: 0.61,
    bloomTintRgb: [1.0, 0.87, 0.69],
    sunGlowHex: "#a8c6f8",
    solarStrength: 0.0,
  },
  { hour: 20.3, ...NIGHT_DIORAMA_KEYFRAME },
  { hour: 24.0, ...NIGHT_DIORAMA_KEYFRAME },
];

/**
 * Computes rich, C1-continuous 24-hour sky gradient, drifting cloud veil, star
 * visibility, volumetric god-ray intensity, sunset/night foliage rim highlight,
 * lit school windows, and lantern strength for any multi-layer diorama scene.
 */
export function evaluateDioramaSkyAtmosphere(
  minuteOfDay: number,
  weather: WeatherCondition,
): DioramaSkyAtmosphere {
  const dayPhase = evaluateDayPhaseLighting(minuteOfDay, weather, false);
  const hour = (((minuteOfDay % 1440) + 1440) % 1440) / 60;
  const sunShadow = evaluateDioramaSunShadow(minuteOfDay, weather);

  let k0 = DIORAMA_SKY_KEYFRAMES[0];
  let k1 = DIORAMA_SKY_KEYFRAMES[DIORAMA_SKY_KEYFRAMES.length - 1];
  for (let i = 0; i < DIORAMA_SKY_KEYFRAMES.length - 1; i += 1) {
    const cur = DIORAMA_SKY_KEYFRAMES[i];
    const next = DIORAMA_SKY_KEYFRAMES[i + 1];
    if (hour >= cur.hour && hour <= next.hour) {
      k0 = cur;
      k1 = next;
      break;
    }
  }
  const span = Math.max(0.0001, k1.hour - k0.hour);
  const t = smoothstep01((hour - k0.hour) / span);

  let topHex = lerpHex(k0.topHex, k1.topHex, t);
  let midHex = lerpHex(k0.midHex, k1.midHex, t);
  let horizonHex = lerpHex(k0.horizonHex, k1.horizonHex, t);
  const cloudHex = lerpHex(k0.cloudHex, k1.cloudHex, t);
  let cloudAlpha = lerp(k0.cloudAlpha, k1.cloudAlpha, t);
  let starAlpha =
    weather === "clear"
      ? lerp(k0.clearStarAlpha, k1.clearStarAlpha, t)
      : lerp(k0.overcastStarAlpha, k1.overcastStarAlpha, t);
  let godRayAlpha = lerp(k0.godRayAlpha, k1.godRayAlpha, t);
  const godRayHex = lerpHex(k0.godRayHex, k1.godRayHex, t);
  const rimColorRgb = lerpRgbTuple(k0.rimColorRgb, k1.rimColorRgb, t);
  let rimStrength = lerp(k0.rimStrength, k1.rimStrength, t);
  let windowEmissiveAlpha = lerp(
    k0.windowEmissiveAlpha,
    k1.windowEmissiveAlpha,
    t,
  );
  let lampNightStrength = lerp(k0.lampNightStrength, k1.lampNightStrength, t);

  let mistHex = lerpHex(k0.mistHex, k1.mistHex, t);
  let mistDensity = lerp(k0.mistDensity, k1.mistDensity, t);
  let bloomThreshold = lerp(k0.bloomThreshold, k1.bloomThreshold, t);
  let bloomIntensity = lerp(k0.bloomIntensity, k1.bloomIntensity, t);
  const bloomTintRgb = lerpRgbTuple(k0.bloomTintRgb, k1.bloomTintRgb, t);
  const sunGlowHex = lerpHex(k0.sunGlowHex, k1.sunGlowHex, t);

  // Invisible zero-crossing sun-to-moon handoff at 05:45 (5.75h) and 19:21 (19.35h)
  const isMoon = hour >= 19.35 || hour < 5.75;
  let sunStrength: number;
  if (isMoon) {
    const moonFadeIn =
      hour >= 19.35 ? smoothstep01((hour - 19.35) / 0.95) : 1.0;
    const moonFadeOut =
      hour < 5.75 ? smoothstep01((5.75 - hour) / 1.0) : 1.0;
    const moonBase = weather === "clear" ? 0.58 : 0.16;
    sunStrength = moonBase * Math.min(moonFadeIn, moonFadeOut);
  } else {
    sunStrength = lerp(k0.solarStrength, k1.solarStrength, t);
  }

  if (weather === "overcast") {
    topHex = lerpHex(topHex, "#46505c", 0.55);
    midHex = lerpHex(midHex, "#6d7680", 0.55);
    horizonHex = lerpHex(horizonHex, "#9aa2aa", 0.52);
    cloudAlpha = clamp(cloudAlpha + 0.24, 0, 0.8);
    godRayAlpha *= 0.28;
    rimStrength *= 0.55;
    windowEmissiveAlpha = Math.max(windowEmissiveAlpha, 0.32);
    lampNightStrength = Math.max(lampNightStrength, 0.28);

    mistHex = lerpHex(mistHex, "#929da8", 0.52);
    mistDensity = clamp(mistDensity + 0.24, 0, 0.9);
    sunStrength *= 0.34;
    bloomIntensity = Math.max(bloomIntensity, 0.36);
  } else if (weather === "light_rain") {
    topHex = lerpHex(topHex, "#2d3846", 0.66);
    midHex = lerpHex(midHex, "#4e5c6b", 0.64);
    horizonHex = lerpHex(horizonHex, "#788592", 0.58);
    cloudAlpha = clamp(cloudAlpha + 0.32, 0, 0.88);
    starAlpha = 0;
    godRayAlpha *= 0.12;
    rimStrength *= 0.48;
    windowEmissiveAlpha = Math.max(windowEmissiveAlpha, 0.56);
    lampNightStrength = Math.max(lampNightStrength, 0.55);

    mistHex = lerpHex(mistHex, "#6d7d8e", 0.62);
    mistDensity = clamp(mistDensity + 0.36, 0, 0.96);
    sunStrength *= 0.16;
    bloomThreshold = Math.min(bloomThreshold, 0.58);
    bloomIntensity = clamp(bloomIntensity + 0.14, 0, 0.75);
  }

  // Real 24h celestial arc UV coordinates for sun (05:45-19:21) or moon (night)
  let sunU: number;
  let sunV: number;
  if (isMoon) {
    const nightHour = hour >= 19.35 ? hour - 19.35 : hour + 4.65;
    const moonProgress = clamp(nightHour / 10.4, 0, 1);
    sunU = lerp(0.18, 0.82, moonProgress);
    sunV = lerp(0.32, 0.12, Math.sin(moonProgress * Math.PI));
  } else {
    const sunProgress = clamp((hour - 5.75) / 13.6, 0, 1);
    sunU = lerp(0.84, 0.16, sunProgress);
    sunV = lerp(0.42, 0.11, Math.sin(sunProgress * Math.PI));
  }

  const topRgb = hexToRgb01(topHex);
  const midRgb = hexToRgb01(midHex);
  const horizonRgb = hexToRgb01(horizonHex);
  const cloudRgb = hexToRgb01(cloudHex);
  const sunGlowRgb = hexToRgb01(sunGlowHex);
  const mistRgb = hexToRgb01(mistHex);

  const pw = dayPhase.phaseWeights;
  const twilightReflectMix = clamp(
    pw.sunset + pw.night + pw.dawn * 0.4,
    0,
    1,
  );
  const baseReflectStrength =
    weather === "light_rain"
      ? 0.92
      : weather === "overcast"
        ? 0.56
        : lerp(0.44, 0.68, twilightReflectMix);

  return {
    topHex,
    midHex,
    horizonHex,
    cloudHex,
    topRgb,
    midRgb,
    horizonRgb,
    cloudRgb,
    sunGlowRgb,
    sunUv: [sunU, sunV],
    sunStrength,
    isMoon,
    cloudAlpha,
    starAlpha,
    godRayAlpha,
    godRayHex,
    mistHex,
    mistRgb,
    mistDensity,
    rimColorRgb,
    rimStrength,
    windowEmissiveAlpha,
    lampNightStrength,
    bloomThreshold,
    bloomIntensity,
    bloomTintRgb,
    reflectionProbe: {
      skyTopRgb: topRgb,
      skyHorizonRgb: horizonRgb,
      sunGlowRgb,
      sunX: sunU,
      baseReflectStrength,
    },
    sunShadow,
  };
}

/**
 * Multi-layer 2.5D PBR Diorama definitions.
 * Alderbrook High — Front Courtyard serves as the flagship 7-plane showcase:
 *   Depth 1     : Dynamic 24h Sky Dome + Drifting Cloud Wisps
 *   Depth 2-3.4 : Far Douglas-Fir Pines & Back Autumn Maples (physically behind school roof)
 *   Depth 4-5   : Clean Sky-Cutout Alderbrook High Schoolhouse + Lit Window Emissive
 *   Depth 6     : Dynamic Sun-Angle Cast Shadows + Grounded Contact AO
 *   Depth 7-15  : Flanking Courtyard Maples, Russet Trees, Evergreens & Ornamental Shrubs
 *   Depth 18-24 : Standalone Cast-Iron Courtyard Bollard Lanterns (Normal + Glass Emissive + Lights)
 *   Depth 26-29 : Sunlit God Rays + FG Streetlamp & Maple Bough + Tumbling Autumn Leaves
 */
export const SCENE_DIORAMAS: Readonly<Record<string, SceneDioramaDefinition>> =
  {
    view_school_entrance: {
      viewId: "view_school_entrance",
      hasSkyCutoutBase: true,
      farHorizon: {
        assetId: "horizon_cascade_ridge",
        depth: 1.55,
        parallaxFactor: 0.44,
        yCenterNorm: 0.44,
        heightNorm: 0.96,
        dofBlurBase: 0.85,
        aerialHazeBase: 0.46,
      },
      mistRibbons: [
        {
          mistId: "mist_far_mountain_valley",
          depth: 1.85,
          yNorm: 0.52,
          heightNorm: 0.34,
          parallaxFactor: 0.62,
          driftSpeedPx: 5.5,
          baseAlpha: 0.38,
        },
        {
          mistId: "mist_mid_forest_edge",
          depth: 3.65,
          yNorm: 0.61,
          heightNorm: 0.28,
          parallaxFactor: 0.94,
          driftSpeedPx: -7.2,
          baseAlpha: 0.28,
        },
        {
          mistId: "mist_low_courtyard_lawn",
          depth: 7.4,
          yNorm: 0.74,
          heightNorm: 0.22,
          parallaxFactor: 1.12,
          driftSpeedPx: 9.6,
          baseAlpha: 0.18,
        },
      ],
      baseWindStrength: 0.92,
      enableAutumnLeaves: true,
      props: [
        // ============================================================
        // PLANE 1 (DEPTH 2.0 - 2.5): FAR EVERGREEN PINE RIDGE (BEHIND SCHOOL)
        // ============================================================
        {
          propId: "diorama_school_far_pine_1",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.085,
          yNorm: 0.675,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.72,
          depth: 2.0,
          parallaxFactor: 0.78,
          tintHex: "#a8b5bd",
          alpha: 0.92,
          sway: {
            amplitude: 0.011,
            frequencyHz: 0.28,
            phase: 0.4,
            stiffness: 1.85,
            flutter: 0.4,
          },
        },
        {
          propId: "diorama_school_far_pine_2",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.195,
          yNorm: 0.672,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.82,
          depth: 2.2,
          parallaxFactor: 0.81,
          flipX: true,
          tintHex: "#9aaab4",
          alpha: 0.88,
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.25,
            phase: 1.7,
            stiffness: 1.9,
            flutter: 0.35,
          },
        },
        {
          propId: "diorama_school_far_pine_3",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.295,
          yNorm: 0.655,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.66,
          depth: 2.1,
          parallaxFactor: 0.8,
          tintHex: "#95a5b0",
          alpha: 0.84,
          sway: {
            amplitude: 0.01,
            frequencyHz: 0.31,
            phase: 2.9,
            stiffness: 1.95,
            flutter: 0.3,
          },
        },
        {
          propId: "diorama_school_far_pine_4",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.745,
          yNorm: 0.668,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.74,
          depth: 2.15,
          parallaxFactor: 0.8,
          flipX: true,
          tintHex: "#9aaab4",
          alpha: 0.86,
          sway: {
            amplitude: 0.012,
            frequencyHz: 0.27,
            phase: 4.1,
            stiffness: 1.85,
            flutter: 0.35,
          },
        },
        {
          propId: "diorama_school_far_pine_5",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.855,
          yNorm: 0.676,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.78,
          depth: 2.3,
          parallaxFactor: 0.82,
          tintHex: "#a8b5bd",
          alpha: 0.92,
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.29,
            phase: 5.3,
            stiffness: 1.85,
            flutter: 0.4,
          },
        },

        // ============================================================
        // PLANE 2 (DEPTH 2.8 - 3.4): BACK AUTUMN TREES BEHIND SCHOOL WINGS
        // ============================================================
        {
          propId: "diorama_school_back_russet_left",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.165,
          yNorm: 0.682,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.64,
          depth: 3.0,
          parallaxFactor: 0.9,
          tintHex: "#d5cabd",
          sway: {
            amplitude: 0.017,
            frequencyHz: 0.38,
            phase: 0.9,
            stiffness: 1.65,
            flutter: 0.7,
          },
        },
        {
          propId: "diorama_school_back_maple_right",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.825,
          yNorm: 0.684,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.62,
          depth: 3.1,
          parallaxFactor: 0.91,
          flipX: true,
          tintHex: "#d8cbbd",
          sway: {
            amplitude: 0.016,
            frequencyHz: 0.35,
            phase: 2.4,
            stiffness: 1.7,
            flutter: 0.65,
          },
        },
        {
          propId: "diorama_school_back_russet_far_right",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.935,
          yNorm: 0.692,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.68,
          depth: 3.3,
          parallaxFactor: 0.93,
          tintHex: "#dfd3c5",
          sway: {
            amplitude: 0.018,
            frequencyHz: 0.4,
            phase: 3.8,
            stiffness: 1.6,
            flutter: 0.72,
          },
        },

        // ============================================================
        // PLANE 4 (DEPTH 8.0 - 13.5): MID-GROUND FLANKING TREES & SHRUBS
        // (IN FRONT OF SCHOOL LAWN & PLANTING BEDS — WITH GROUND SHADOWS)
        // ============================================================
        {
          propId: "diorama_school_mid_maple_left",
          assetId: "tree_autumn_maple",
          group: "mid_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.055,
          yNorm: 0.735,
          originX: 0.5,
          originY: 0.93,
          heightNorm: 0.78,
          depth: 9.2,
          parallaxFactor: 1.18,
          sway: {
            amplitude: 0.022,
            frequencyHz: 0.42,
            phase: 1.3,
            stiffness: 1.55,
            flutter: 0.85,
          },
          contactShadow: {
            rxNorm: 0.095,
            ryNorm: 0.024,
            opacity: 0.52,
            offsetYNorm: 0.004,
          },
          castShadow: {
            widthFactor: 0.76,
            lengthFactor: 0.42,
            opacity: 0.44,
          },
        },
        {
          propId: "diorama_school_mid_russet_right",
          assetId: "tree_autumn_russet",
          group: "mid_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.955,
          yNorm: 0.74,
          originX: 0.5,
          originY: 0.93,
          heightNorm: 0.76,
          depth: 9.4,
          parallaxFactor: 1.2,
          flipX: true,
          sway: {
            amplitude: 0.023,
            frequencyHz: 0.45,
            phase: 4.5,
            stiffness: 1.52,
            flutter: 0.9,
          },
          contactShadow: {
            rxNorm: 0.09,
            ryNorm: 0.024,
            opacity: 0.5,
            offsetYNorm: 0.004,
          },
          castShadow: {
            widthFactor: 0.72,
            lengthFactor: 0.42,
            opacity: 0.42,
          },
        },
        {
          propId: "diorama_school_mid_pine_wing_left",
          assetId: "tree_evergreen_pine",
          group: "mid_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.205,
          yNorm: 0.708,
          originX: 0.5,
          originY: 0.95,
          heightNorm: 0.32,
          depth: 8.2,
          parallaxFactor: 1.08,
          tintHex: "#cfd8d4",
          sway: {
            amplitude: 0.015,
            frequencyHz: 0.46,
            phase: 2.1,
            stiffness: 1.7,
            flutter: 0.55,
          },
          contactShadow: {
            rxNorm: 0.044,
            ryNorm: 0.013,
            opacity: 0.44,
            offsetYNorm: 0.003,
          },
          castShadow: {
            widthFactor: 0.62,
            lengthFactor: 0.36,
            opacity: 0.34,
          },
        },
        {
          propId: "diorama_school_mid_pine_wing_right",
          assetId: "tree_evergreen_pine",
          group: "mid_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.798,
          yNorm: 0.708,
          originX: 0.5,
          originY: 0.95,
          heightNorm: 0.31,
          depth: 8.2,
          parallaxFactor: 1.08,
          flipX: true,
          tintHex: "#cfd8d4",
          sway: {
            amplitude: 0.015,
            frequencyHz: 0.44,
            phase: 5.0,
            stiffness: 1.7,
            flutter: 0.55,
          },
          contactShadow: {
            rxNorm: 0.044,
            ryNorm: 0.013,
            opacity: 0.44,
            offsetYNorm: 0.003,
          },
          castShadow: {
            widthFactor: 0.62,
            lengthFactor: 0.36,
            opacity: 0.34,
          },
        },
        // Courtyard ornamental autumn shrubs planted cleanly in the two brick-pillar mulch beds
        {
          propId: "diorama_school_shrub_bed_left",
          assetId: "bush_autumn_shrub",
          group: "mid_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.285,
          yNorm: 0.808,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.145,
          depth: 12.2,
          parallaxFactor: 1.16,
          sway: {
            amplitude: 0.016,
            frequencyHz: 0.58,
            phase: 0.6,
            stiffness: 1.4,
            flutter: 0.9,
          },
          contactShadow: {
            rxNorm: 0.056,
            ryNorm: 0.016,
            opacity: 0.56,
            offsetYNorm: 0.002,
          },
          castShadow: {
            widthFactor: 0.85,
            lengthFactor: 0.32,
            opacity: 0.38,
          },
        },
        {
          propId: "diorama_school_shrub_bed_right",
          assetId: "bush_autumn_shrub",
          group: "mid_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.722,
          yNorm: 0.808,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.145,
          depth: 12.2,
          parallaxFactor: 1.16,
          flipX: true,
          sway: {
            amplitude: 0.016,
            frequencyHz: 0.55,
            phase: 3.1,
            stiffness: 1.4,
            flutter: 0.9,
          },
          contactShadow: {
            rxNorm: 0.056,
            ryNorm: 0.016,
            opacity: 0.56,
            offsetYNorm: 0.002,
          },
          castShadow: {
            widthFactor: 0.85,
            lengthFactor: 0.32,
            opacity: 0.38,
          },
        },
        {
          propId: "diorama_school_shrub_lawn_left",
          assetId: "bush_autumn_shrub",
          group: "mid_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.12,
          yNorm: 0.77,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.125,
          depth: 11.4,
          parallaxFactor: 1.14,
          tintHex: "#e6dcd0",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.52,
            phase: 1.9,
            stiffness: 1.45,
            flutter: 0.8,
          },
          contactShadow: {
            rxNorm: 0.048,
            ryNorm: 0.014,
            opacity: 0.48,
            offsetYNorm: 0.002,
          },
        },
        {
          propId: "diorama_school_shrub_lawn_right",
          assetId: "bush_autumn_shrub",
          group: "mid_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.885,
          yNorm: 0.77,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.125,
          depth: 11.4,
          parallaxFactor: 1.14,
          flipX: true,
          tintHex: "#e6dcd0",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.54,
            phase: 4.4,
            stiffness: 1.45,
            flutter: 0.8,
          },
          contactShadow: {
            rxNorm: 0.048,
            ryNorm: 0.014,
            opacity: 0.48,
            offsetYNorm: 0.002,
          },
        },

        // ============================================================
        // PLANE 5 (DEPTH 19 - 27): STANDALONE COURTYARD BOLLARD LAMPS & FG STREETLAMP
        // ============================================================
        {
          propId: "diorama_school_bollard_left",
          assetId: "lamp_courtyard_bollard",
          group: "courtyard_lamps",
          pbrProfile: "iron_lantern",
          xNorm: 0.391,
          yNorm: 0.822,
          originX: 0.5,
          originY: 0.95,
          heightNorm: 0.165,
          depth: 19.2,
          parallaxFactor: 1.24,
          sway: { amplitude: 0, frequencyHz: 0, phase: 0, stiffness: 2, flutter: 0 },
          contactShadow: {
            rxNorm: 0.022,
            ryNorm: 0.008,
            opacity: 0.62,
            offsetYNorm: 0.001,
          },
          castShadow: {
            widthFactor: 0.52,
            lengthFactor: 0.55,
            opacity: 0.45,
          },
          attachedLight: {
            localU: 0.5,
            localV: 0.27,
            colorHex: "#ffbe68",
            haloSizeNorm: 0.076,
            coneHeightNorm: 0.19,
            lightRadiusNorm: 0.19,
            lightIntensity: 0.74,
            groundReflectV: 0.88,
            duskNightOnly: true,
          },
        },
        {
          propId: "diorama_school_bollard_right",
          assetId: "lamp_courtyard_bollard",
          group: "courtyard_lamps",
          pbrProfile: "iron_lantern",
          xNorm: 0.614,
          yNorm: 0.822,
          originX: 0.5,
          originY: 0.95,
          heightNorm: 0.165,
          depth: 19.2,
          parallaxFactor: 1.24,
          flipX: true,
          sway: { amplitude: 0, frequencyHz: 0, phase: 0, stiffness: 2, flutter: 0 },
          contactShadow: {
            rxNorm: 0.022,
            ryNorm: 0.008,
            opacity: 0.62,
            offsetYNorm: 0.001,
          },
          castShadow: {
            widthFactor: 0.52,
            lengthFactor: 0.55,
            opacity: 0.45,
          },
          attachedLight: {
            localU: 0.5,
            localV: 0.27,
            colorHex: "#ffbe68",
            haloSizeNorm: 0.076,
            coneHeightNorm: 0.19,
            lightRadiusNorm: 0.19,
            lightIntensity: 0.74,
            groundReflectV: 0.88,
            duskNightOnly: true,
          },
        },
        {
          propId: "diorama_school_fg_wrought_lamp_left",
          assetId: "fg_wrought_iron_lamp",
          group: "courtyard_lamps",
          pbrProfile: "iron_lantern",
          xNorm: 0.048,
          yNorm: 1.02,
          originX: 0.5,
          originY: 0.98,
          heightNorm: 0.74,
          depth: 27.0,
          parallaxFactor: 1.75,
          sway: { amplitude: 0, frequencyHz: 0, phase: 0, stiffness: 2, flutter: 0 },
          attachedLight: {
            localU: 0.5,
            localV: 0.26,
            colorHex: "#ffc56e",
            haloSizeNorm: 0.145,
            coneHeightNorm: 0.46,
            lightRadiusNorm: 0.36,
            lightIntensity: 1.05,
            groundReflectV: 0.92,
            duskNightOnly: true,
          },
        },

        // ============================================================
        // PLANE 6 (DEPTH 28): FOREGROUND OVERHANGING AUTUMN MAPLE BOUGH
        // ============================================================
        {
          propId: "diorama_school_fg_maple_bough_right",
          assetId: "fg_autumn_maple_bough",
          group: "fg_boughs",
          pbrProfile: "foliage_canopy",
          xNorm: 1.025,
          yNorm: -0.02,
          originX: 0.06,
          originY: 0.08,
          heightNorm: 0.35,
          depth: 28.0,
          parallaxFactor: 1.92,
          flipX: true,
          sway: {
            amplitude: 0.025,
            frequencyHz: 0.44,
            phase: 1.1,
            stiffness: 1.35,
            flutter: 0.85,
          },
        },
      ],
      godRays: [
        {
          rayId: "ray_courtyard_left",
          xNorm: 0.26,
          yNorm: 0.34,
          widthNorm: 0.26,
          heightNorm: 0.92,
          rotationRad: -0.34,
          intensityMul: 0.9,
        },
        {
          rayId: "ray_courtyard_center",
          xNorm: 0.52,
          yNorm: 0.32,
          widthNorm: 0.3,
          heightNorm: 0.95,
          rotationRad: -0.32,
          intensityMul: 1.0,
        },
        {
          rayId: "ray_courtyard_right",
          xNorm: 0.78,
          yNorm: 0.36,
          widthNorm: 0.24,
          heightNorm: 0.88,
          rotationRad: -0.3,
          intensityMul: 0.82,
        },
      ],
    },

    // =========================================================================
    // LIVING INTERIOR WINDOW PORTAL 1: CEDARWAY MOTEL — ROOM 206
    // =========================================================================
    view_home_bedroom: {
      viewId: "view_home_bedroom",
      hasSkyCutoutBase: true,
      farHorizon: {
        assetId: "horizon_cascade_ridge",
        depth: 1.55,
        parallaxFactor: 0.42,
        yCenterNorm: 0.38,
        heightNorm: 0.58,
        dofBlurBase: 0.96,
        aerialHazeBase: 0.58,
      },
      mistRibbons: [
        {
          mistId: "mist_motel_window_valley",
          depth: 1.85,
          yNorm: 0.43,
          heightNorm: 0.24,
          parallaxFactor: 0.62,
          driftSpeedPx: 4.4,
          baseAlpha: 0.34,
        },
      ],
      baseWindStrength: 0.76,
      enableAutumnLeaves: true,
      props: [
        {
          propId: "portal_motel_pine_left_far",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.378,
          yNorm: 0.57,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.42,
          depth: 2.15,
          parallaxFactor: 0.72,
          tintHex: "#9fb0b8",
          alpha: 0.92,
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.3,
            phase: 0.5,
            stiffness: 1.8,
            flutter: 0.42,
          },
        },
        {
          propId: "portal_motel_pine_mid_left",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.438,
          yNorm: 0.568,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.46,
          depth: 2.35,
          parallaxFactor: 0.76,
          flipX: true,
          tintHex: "#a8b8be",
          alpha: 0.94,
          sway: {
            amplitude: 0.015,
            frequencyHz: 0.27,
            phase: 1.9,
            stiffness: 1.75,
            flutter: 0.45,
          },
        },
        {
          propId: "portal_motel_maple_left",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.398,
          yNorm: 0.58,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.34,
          depth: 2.75,
          parallaxFactor: 0.84,
          tintHex: "#d8cbb8",
          sway: {
            amplitude: 0.02,
            frequencyHz: 0.42,
            phase: 1.2,
            stiffness: 1.55,
            flutter: 0.82,
          },
        },
        {
          propId: "portal_motel_pine_right_far",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.535,
          yNorm: 0.57,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.36,
          depth: 2.25,
          parallaxFactor: 0.74,
          tintHex: "#96a8b2",
          alpha: 0.88,
          sway: {
            amplitude: 0.012,
            frequencyHz: 0.32,
            phase: 3.1,
            stiffness: 1.85,
            flutter: 0.38,
          },
        },
        {
          propId: "portal_motel_russet_right",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.588,
          yNorm: 0.585,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.35,
          depth: 2.85,
          parallaxFactor: 0.85,
          flipX: true,
          tintHex: "#d4c4b2",
          sway: {
            amplitude: 0.019,
            frequencyHz: 0.39,
            phase: 4.4,
            stiffness: 1.6,
            flutter: 0.78,
          },
        },
        {
          propId: "portal_motel_lower_shrub_center",
          assetId: "bush_autumn_shrub",
          group: "back_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.482,
          yNorm: 0.578,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.16,
          depth: 3.05,
          parallaxFactor: 0.88,
          tintHex: "#b8b0a6",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.52,
            phase: 2.2,
            stiffness: 1.45,
            flutter: 0.72,
          },
        },
      ],
      godRays: [],
      windowPortal: {
        portalId: "portal_motel_room_206",
        cutoutMode: "clean_rect",
        panes: [
          // Left aluminum sliding glass pane (preserves curtains, top/bottom rails & center divider)
          {
            u0: 0.352,
            u1: 0.474,
            vTop0: 0.179,
            vTop1: 0.179,
            vBot0: 0.537,
            vBot1: 0.537,
            protectWoodMullions: false,
            feather: 0.0025,
          },
          // Right aluminum sliding glass pane
          {
            u0: 0.491,
            u1: 0.605,
            vTop0: 0.182,
            vTop1: 0.182,
            vBot0: 0.534,
            vBot1: 0.534,
            protectWoodMullions: false,
            feather: 0.0025,
          },
        ],
        gazeCamera: {
          focusX: 0.478,
          focusY: 0.362,
          zoom: 1.72,
        },
        dropScale: 1.16,
        rainRegion: {
          u0: 0.34,
          u1: 0.62,
          v0: 0.15,
          v1: 0.56,
        },
        blindsSupported: true,
      },
    },

    // =========================================================================
    // LIVING INTERIOR WINDOW PORTAL 4: ALDERBROOK HIGH — MAIN HALLWAY
    // =========================================================================
    view_school_hallway: {
      viewId: "view_school_hallway",
      hasSkyCutoutBase: true,
      farHorizon: {
        assetId: "horizon_cascade_ridge",
        depth: 1.55,
        parallaxFactor: 0.42,
        yCenterNorm: 0.31,
        heightNorm: 0.54,
        dofBlurBase: 0.94,
        aerialHazeBase: 0.56,
      },
      mistRibbons: [
        {
          mistId: "mist_hallway_clerestory_veil",
          depth: 1.85,
          yNorm: 0.36,
          heightNorm: 0.22,
          parallaxFactor: 0.58,
          driftSpeedPx: 4.6,
          baseAlpha: 0.32,
        },
      ],
      baseWindStrength: 0.74,
      enableAutumnLeaves: true,
      props: [
        {
          propId: "portal_hallway_pine_1",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.228,
          yNorm: 0.49,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.42,
          depth: 2.2,
          parallaxFactor: 0.74,
          tintHex: "#a2b2b8",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.3,
            phase: 0.5,
            stiffness: 1.82,
            flutter: 0.42,
          },
        },
        {
          propId: "portal_hallway_maple_1",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.288,
          yNorm: 0.51,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.34,
          depth: 2.75,
          parallaxFactor: 0.84,
          tintHex: "#e2cfb8",
          sway: {
            amplitude: 0.02,
            frequencyHz: 0.41,
            phase: 1.6,
            stiffness: 1.56,
            flutter: 0.82,
          },
        },
        {
          propId: "portal_hallway_pine_2",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.34,
          yNorm: 0.5,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.36,
          depth: 2.35,
          parallaxFactor: 0.76,
          flipX: true,
          tintHex: "#9aaab2",
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.28,
            phase: 2.8,
            stiffness: 1.84,
            flutter: 0.4,
          },
        },
        {
          propId: "portal_hallway_russet_far",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.405,
          yNorm: 0.52,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.32,
          depth: 2.85,
          parallaxFactor: 0.85,
          tintHex: "#dac4b0",
          sway: {
            amplitude: 0.018,
            frequencyHz: 0.39,
            phase: 4.1,
            stiffness: 1.6,
            flutter: 0.76,
          },
        },
        {
          propId: "portal_hallway_shrub_low",
          assetId: "bush_autumn_shrub",
          group: "back_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.265,
          yNorm: 0.515,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.16,
          depth: 3.05,
          parallaxFactor: 0.88,
          tintHex: "#cec0b0",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.5,
            phase: 2.2,
            stiffness: 1.46,
            flutter: 0.7,
          },
        },
      ],
      godRays: [],
      windowPortal: {
        portalId: "portal_school_hallway",
        cutoutMode: "wood_mullion_guard",
        panes: [
          // Clerestory Bank 1 — Left pane above lockers
          {
            u0: 0.205,
            u1: 0.252,
            vTop0: 0.048,
            vTop1: 0.114,
            vBot0: 0.396,
            vBot1: 0.408,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Clerestory Bank 1 — Center pane
          {
            u0: 0.268,
            u1: 0.308,
            vTop0: 0.134,
            vTop1: 0.186,
            vBot0: 0.412,
            vBot1: 0.422,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Clerestory Bank 1 — Right pane
          {
            u0: 0.32,
            u1: 0.351,
            vTop0: 0.202,
            vTop1: 0.24,
            vBot0: 0.426,
            vBot1: 0.435,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Clerestory Bank 2 — Far-left windows past brick pilaster
          {
            u0: 0.386,
            u1: 0.426,
            vTop0: 0.285,
            vTop1: 0.335,
            vBot0: 0.45,
            vBot1: 0.462,
            protectWoodMullions: true,
            feather: 0.0025,
          },
        ],
        gazeCamera: {
          focusX: 0.288,
          focusY: 0.258,
          zoom: 1.72,
        },
        dropScale: 1.12,
        rainRegion: {
          u0: 0.195,
          u1: 0.435,
          v0: 0.04,
          v1: 0.47,
        },
        blindsSupported: false,
      },
    },

    // =========================================================================
    // LIVING INTERIOR WINDOW PORTAL 2: ALDERBROOK HIGH — SENIOR CLASSROOM
    // =========================================================================
    view_school_classroom: {
      viewId: "view_school_classroom",
      hasSkyCutoutBase: true,
      farHorizon: {
        assetId: "horizon_cascade_ridge",
        depth: 1.55,
        parallaxFactor: 0.44,
        yCenterNorm: 0.35,
        heightNorm: 0.64,
        dofBlurBase: 0.9,
        aerialHazeBase: 0.52,
      },
      mistRibbons: [
        {
          mistId: "mist_classroom_window_ridge",
          depth: 1.85,
          yNorm: 0.42,
          heightNorm: 0.26,
          parallaxFactor: 0.6,
          driftSpeedPx: 5.0,
          baseAlpha: 0.3,
        },
      ],
      baseWindStrength: 0.72,
      enableAutumnLeaves: true,
      props: [
        {
          propId: "portal_classroom_pine_w1",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.065,
          yNorm: 0.635,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.52,
          depth: 2.25,
          parallaxFactor: 0.74,
          tintHex: "#a8b6bc",
          sway: {
            amplitude: 0.015,
            frequencyHz: 0.3,
            phase: 0.7,
            stiffness: 1.8,
            flutter: 0.45,
          },
        },
        {
          propId: "portal_classroom_maple_w1",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.04,
          yNorm: 0.65,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.48,
          depth: 2.85,
          parallaxFactor: 0.85,
          tintHex: "#e0cfba",
          sway: {
            amplitude: 0.021,
            frequencyHz: 0.42,
            phase: 1.4,
            stiffness: 1.55,
            flutter: 0.85,
          },
        },
        {
          propId: "portal_classroom_maple_w2",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.248,
          yNorm: 0.615,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.45,
          depth: 2.8,
          parallaxFactor: 0.84,
          flipX: true,
          tintHex: "#e4d2bc",
          sway: {
            amplitude: 0.02,
            frequencyHz: 0.4,
            phase: 2.6,
            stiffness: 1.58,
            flutter: 0.82,
          },
        },
        {
          propId: "portal_classroom_pine_w3",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.382,
          yNorm: 0.585,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.44,
          depth: 2.35,
          parallaxFactor: 0.76,
          tintHex: "#a2b2ba",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.29,
            phase: 3.8,
            stiffness: 1.82,
            flutter: 0.42,
          },
        },
        {
          propId: "portal_classroom_russet_w3",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.345,
          yNorm: 0.6,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.36,
          depth: 2.9,
          parallaxFactor: 0.86,
          tintHex: "#dcc8b4",
          sway: {
            amplitude: 0.018,
            frequencyHz: 0.44,
            phase: 4.7,
            stiffness: 1.6,
            flutter: 0.78,
          },
        },
        {
          propId: "portal_classroom_maple_w4",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.486,
          yNorm: 0.56,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.37,
          depth: 2.75,
          parallaxFactor: 0.83,
          tintHex: "#dfd0bc",
          sway: {
            amplitude: 0.019,
            frequencyHz: 0.38,
            phase: 5.5,
            stiffness: 1.62,
            flutter: 0.76,
          },
        },
        {
          propId: "portal_classroom_shrub_low",
          assetId: "bush_autumn_shrub",
          group: "back_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.16,
          yNorm: 0.64,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.2,
          depth: 3.05,
          parallaxFactor: 0.88,
          tintHex: "#cec2b2",
          sway: {
            amplitude: 0.015,
            frequencyHz: 0.5,
            phase: 2.0,
            stiffness: 1.48,
            flutter: 0.7,
          },
        },
      ],
      godRays: [],
      windowPortal: {
        portalId: "portal_school_classroom",
        cutoutMode: "wood_mullion_guard",
        panes: [
          // Window 1 (far left)
          {
            u0: 0.0,
            u1: 0.124,
            vTop0: 0.0,
            vTop1: 0.024,
            vBot0: 0.608,
            vBot1: 0.585,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Window 2 (second from left — skips Brick Pier 1 cleanly)
          {
            u0: 0.197,
            u1: 0.294,
            vTop0: 0.064,
            vTop1: 0.095,
            vBot0: 0.568,
            vBot1: 0.548,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Window 3 (third from left — skips Brick Pier 2 cleanly)
          {
            u0: 0.351,
            u1: 0.42,
            vTop0: 0.119,
            vTop1: 0.141,
            vBot0: 0.533,
            vBot1: 0.518,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Window 4 (back window — skips Brick Pier 3 cleanly)
          {
            u0: 0.458,
            u1: 0.508,
            vTop0: 0.159,
            vTop1: 0.173,
            vBot0: 0.509,
            vBot1: 0.498,
            protectWoodMullions: true,
            feather: 0.0025,
          },
        ],
        gazeCamera: {
          focusX: 0.255,
          focusY: 0.33,
          zoom: 1.56,
        },
        dropScale: 1.1,
        rainRegion: {
          u0: 0.0,
          u1: 0.52,
          v0: 0.0,
          v1: 0.62,
        },
        blindsSupported: false,
      },
    },

    // =========================================================================
    // LIVING INTERIOR WINDOW PORTAL 3: ALDERBROOK HIGH — RIDGE LIBRARY
    // =========================================================================
    view_school_library: {
      viewId: "view_school_library",
      hasSkyCutoutBase: true,
      farHorizon: {
        assetId: "horizon_cascade_ridge",
        depth: 1.55,
        parallaxFactor: 0.44,
        yCenterNorm: 0.37,
        heightNorm: 0.56,
        dofBlurBase: 0.96,
        aerialHazeBase: 0.6,
      },
      mistRibbons: [
        {
          mistId: "mist_library_courtyard_veil",
          depth: 1.85,
          yNorm: 0.44,
          heightNorm: 0.24,
          parallaxFactor: 0.62,
          driftSpeedPx: -4.2,
          baseAlpha: 0.38,
        },
      ],
      baseWindStrength: 0.68,
      enableAutumnLeaves: true,
      props: [
        {
          propId: "portal_library_pine_bay1",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.555,
          yNorm: 0.585,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.44,
          depth: 2.2,
          parallaxFactor: 0.74,
          tintHex: "#a0b0b8",
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.28,
            phase: 0.6,
            stiffness: 1.82,
            flutter: 0.4,
          },
        },
        {
          propId: "portal_library_maple_bay2_left",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.642,
          yNorm: 0.58,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.39,
          depth: 2.65,
          parallaxFactor: 0.82,
          tintHex: "#dfd0be",
          sway: {
            amplitude: 0.019,
            frequencyHz: 0.4,
            phase: 1.7,
            stiffness: 1.58,
            flutter: 0.8,
          },
        },
        {
          propId: "portal_library_russet_bay2_right",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.715,
          yNorm: 0.585,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.36,
          depth: 2.5,
          parallaxFactor: 0.79,
          flipX: true,
          tintHex: "#d6c4b4",
          sway: {
            amplitude: 0.017,
            frequencyHz: 0.36,
            phase: 2.9,
            stiffness: 1.65,
            flutter: 0.74,
          },
        },
        {
          propId: "portal_library_pine_bay3",
          assetId: "tree_evergreen_pine",
          group: "back_flora",
          pbrProfile: "pine_spire",
          xNorm: 0.785,
          yNorm: 0.565,
          originX: 0.5,
          originY: 0.96,
          heightNorm: 0.42,
          depth: 2.25,
          parallaxFactor: 0.74,
          flipX: true,
          tintHex: "#9eacb4",
          sway: {
            amplitude: 0.013,
            frequencyHz: 0.31,
            phase: 3.9,
            stiffness: 1.85,
            flutter: 0.38,
          },
        },
        {
          propId: "portal_library_russet_bay3",
          assetId: "tree_autumn_russet",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.835,
          yNorm: 0.56,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.41,
          depth: 2.85,
          parallaxFactor: 0.85,
          tintHex: "#e0cab4",
          sway: {
            amplitude: 0.02,
            frequencyHz: 0.43,
            phase: 4.8,
            stiffness: 1.56,
            flutter: 0.82,
          },
        },
        {
          propId: "portal_library_maple_bay4",
          assetId: "tree_autumn_maple",
          group: "back_flora",
          pbrProfile: "foliage_canopy",
          xNorm: 0.955,
          yNorm: 0.555,
          originX: 0.5,
          originY: 0.94,
          heightNorm: 0.42,
          depth: 2.8,
          parallaxFactor: 0.84,
          flipX: true,
          tintHex: "#e2d0bc",
          sway: {
            amplitude: 0.019,
            frequencyHz: 0.39,
            phase: 5.6,
            stiffness: 1.6,
            flutter: 0.78,
          },
        },
        {
          propId: "portal_library_courtyard_shrub",
          assetId: "bush_autumn_shrub",
          group: "back_flora",
          pbrProfile: "shrub_mound",
          xNorm: 0.678,
          yNorm: 0.585,
          originX: 0.5,
          originY: 0.92,
          heightNorm: 0.16,
          depth: 3.05,
          parallaxFactor: 0.88,
          tintHex: "#c6beb4",
          sway: {
            amplitude: 0.014,
            frequencyHz: 0.52,
            phase: 1.5,
            stiffness: 1.46,
            flutter: 0.68,
          },
        },
      ],
      godRays: [],
      windowPortal: {
        portalId: "portal_school_library",
        cutoutMode: "wood_mullion_guard",
        panes: [
          // Bay 1 upper transom + lower mullioned panes
          {
            u0: 0.506,
            u1: 0.599,
            vTop0: 0.158,
            vTop1: 0.152,
            vBot0: 0.244,
            vBot1: 0.239,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          {
            u0: 0.506,
            u1: 0.599,
            vTop0: 0.278,
            vTop1: 0.273,
            vBot0: 0.543,
            vBot1: 0.546,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Bay 2 upper transom + clear open center picture window
          {
            u0: 0.624,
            u1: 0.731,
            vTop0: 0.146,
            vTop1: 0.138,
            vBot0: 0.235,
            vBot1: 0.229,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          {
            u0: 0.624,
            u1: 0.731,
            vTop0: 0.268,
            vTop1: 0.262,
            vBot0: 0.546,
            vBot1: 0.549,
            protectWoodMullions: false,
            feather: 0.0025,
          },
          // Bay 3 upper transom + lower panes stopping cleanly above carrel top
          {
            u0: 0.755,
            u1: 0.872,
            vTop0: 0.132,
            vTop1: 0.121,
            vBot0: 0.225,
            vBot1: 0.217,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          {
            u0: 0.755,
            u1: 0.872,
            vTop0: 0.258,
            vTop1: 0.25,
            vBot0: 0.476,
            vBot1: 0.476,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          // Bay 4 far-right upper transom + lower panes above PC carrel
          {
            u0: 0.914,
            u1: 0.999,
            vTop0: 0.112,
            vTop1: 0.104,
            vBot0: 0.21,
            vBot1: 0.203,
            protectWoodMullions: true,
            feather: 0.0025,
          },
          {
            u0: 0.914,
            u1: 0.999,
            vTop0: 0.244,
            vTop1: 0.238,
            vBot0: 0.476,
            vBot1: 0.476,
            protectWoodMullions: true,
            feather: 0.0025,
          },
        ],
        keepouts: [
          // Preserve the two green library banker's lamp shades overlapping Bay 1 bottom
          {
            u0: 0.502,
            u1: 0.592,
            v0: 0.486,
            v1: 0.556,
            feather: 0.004,
          },
        ],
        gazeCamera: {
          focusX: 0.725,
          focusY: 0.34,
          zoom: 1.56,
        },
        dropScale: 1.12,
        rainRegion: {
          u0: 0.495,
          u1: 1.0,
          v0: 0.09,
          v1: 0.56,
        },
        blindsSupported: false,
      },
    },
  };

export function getSceneDiorama(viewId: string): SceneDioramaDefinition | null {
  return SCENE_DIORAMAS[viewId] ?? null;
}

export function getWindowPortalForView(
  viewId: string,
): WindowPortalDefinition | null {
  return SCENE_DIORAMAS[viewId]?.windowPortal ?? null;
}

/**
 * Pure deterministic window-gaze contemplation outcome (15m breather + stress relief +
 * room/time/weather-specific slice-of-life inner reflection).
 */
export function evaluateWindowContemplation(input: {
  readonly viewId: string;
  readonly minuteOfDay: number;
  readonly weather: WeatherCondition;
}): WindowContemplationOutcome {
  const dayPhase = evaluateDayPhaseLighting(input.minuteOfDay, input.weather, false);
  const isRain = input.weather === "light_rain";
  const isNight = dayPhase.phaseWeights.night > 0.5;
  const isSunset = dayPhase.phaseWeights.sunset > 0.42;

  let thought: string;
  if (input.viewId === "view_school_classroom") {
    if (isRain) {
      thought =
        "Raindrops race down the tall classroom sashes while wet autumn leaves cling to the brick ledge outside.";
    } else if (isSunset) {
      thought =
        "Low amber light slants across the empty wooden desks while the hillside maples glow deep copper outside.";
    } else if (isNight) {
      thought =
        "The quiet hillside pines sway softly in the dark beyond the chalk-dusted classroom windows.";
    } else {
      thought =
        "Cool October breeze rustles the golden maples beyond the classroom glass. Taking a breath clears your head.";
    }
  } else if (input.viewId === "view_school_hallway") {
    if (isRain) {
      thought =
        "Rain beads across the tall corridor glass above the lockers while fluorescent light hums softly down the waxed hall.";
    } else if (isSunset) {
      thought =
        "Warm October sunset slants through the hallway clerestory windows, throwing long amber stripes across the terrazzo floor.";
    } else if (isNight) {
      thought =
        "The corridor is hushed after hours, with only the dark pines swaying beyond the high glass and warm light glowing from the Library doors.";
    } else {
      thought =
        "Between bells, watching the campus evergreens sway above the steel lockers makes the long corridor feel strangely peaceful.";
    }
  } else if (input.viewId === "view_school_library") {
    if (isRain) {
      thought =
        "Beads of rain blur the misty autumn courtyard beyond the walnut window frames. The library feels warm and timeless.";
    } else if (isSunset) {
      thought =
        "Golden dusk filters through the tall library mullions while crisp maple leaves drift slowly across the lawn.";
    } else if (isNight) {
      thought =
        "Night mist hangs low between the campus pines outside the quiet library glass.";
    } else {
      thought =
        "Autumn mist curls softly around the courtyard trees outside the reading tables. Fifteen quiet minutes well spent.";
    }
  } else {
    if (isRain) {
      thought =
        "Rain streaks across the cool aluminum pane of Room 206 while misty Douglas firs sway against the Cascade ridge.";
    } else if (isSunset) {
      thought =
        "The Cascade skyline melts into warm amber beyond the motel curtains, making the small room feel calmer.";
    } else if (isNight) {
      thought =
        "Night air chills the motel glass while distant pines stir quietly beneath the dark mountain ridge.";
    } else {
      thought =
        "Crisp Pacific Northwest air and slow-moving pines outside Room 206. A brief pause before diving back in.";
    }
  }

  return {
    durationMinutes: 15,
    stressDelta: isRain ? -12 : -10,
    focusDelta: 6,
    thought,
  };
}
