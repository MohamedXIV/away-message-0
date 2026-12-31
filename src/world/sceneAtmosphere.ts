import { evaluateDayPhaseLighting } from "./sceneAnchors";
import type { WeatherCondition } from "./weatherEngine";

export type ForegroundRgbaAssetId =
  | "fg_wrought_iron_lamp"
  | "fg_autumn_maple_bough"
  | "fg_evergreen_cedar_bough";

export interface FoliageZoneDef {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  /** Higher weight means stronger sway at canopy tops; 0..1 */
  readonly strength: number;
  /** Optional hue guard so brick/sky/walls inside bounding box stay stationary */
  readonly guardMode: "foliage_colors" | "pine_and_autumn" | "unconstrained";
  /** Vertical anchor where sway tapers to zero (e.g., trunk base or wall roofline) */
  readonly anchorV: number;
}

export interface GlassPaneDef {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  readonly feather: number;
  /** Exclude dark interior mullions/frames inside the pane rectangle */
  readonly excludeDarkMullions: boolean;
  /** Droplet scale multiplier (closer indoor windows = slightly larger drops) */
  readonly dropScale: number;
}

export interface WetGroundZoneDef {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  /** Top edge perspective taper (horizon = tighter ripples, bottom = wider) */
  readonly perspectiveStrength: number;
  readonly reflectionStrength: number;
}

export interface SceneLampFixtureDef {
  readonly lampId: string;
  readonly u: number;
  readonly v: number;
  readonly colorHex: string;
  /** Glow halo size normalized to stage width */
  readonly haloSizeNorm: number;
  /** Volumetric cone height normalized to stage height */
  readonly coneHeightNorm: number;
  readonly coneSpreadRad: number;
  readonly coneAngleRad: number;
  readonly lightRadiusNorm: number;
  readonly lightIntensity: number;
  /** Only active at dawn/sunset/night or heavy rain */
  readonly duskNightOnly: boolean;
  /** Optional reflection vertical band center on wet ground */
  readonly groundReflectV?: number;
  /** Controlled by a mutable room prop (e.g. motel walkway bulkhead switch) */
  readonly controlledByPropId?: string;
  readonly activeStateTag?: string;
}

export interface ForegroundRgbaPropDef {
  readonly propId: string;
  readonly assetId: ForegroundRgbaAssetId;
  /** Anchor position in normalized stage space (0..1) */
  readonly xNorm: number;
  readonly yNorm: number;
  /** Pivot origin (0..1) around which gentle wind rotation occurs */
  readonly originX: number;
  readonly originY: number;
  /** Target height normalized to stage height */
  readonly heightNorm: number;
  readonly flipX?: boolean;
  /** Pointer parallax multiplier relative to background (1.4..2.4) */
  readonly parallaxFactor: number;
  /** Wind sway angle amplitude in radians (0 for rigid lamp posts) */
  readonly swayAmplitudeRad: number;
  readonly swayFrequencyHz: number;
  readonly swayPhaseOffset: number;
  readonly depth: number;
  /** Optional attached lantern head in local normalized sprite coords */
  readonly attachedLantern?: {
    readonly localU: number;
    readonly localV: number;
    readonly colorHex: string;
    readonly haloSizeNorm: number;
    readonly lightRadiusNorm: number;
    readonly lightIntensity: number;
    readonly groundReflectV: number;
  };
}

export interface SceneAtmosphereProfile {
  readonly viewId: string;
  readonly indoor: boolean;
  readonly baseWindStrength: number;
  readonly glassDropScale: number;
  readonly foliageZones: readonly FoliageZoneDef[];
  readonly glassPanes: readonly GlassPaneDef[];
  readonly wetGroundZones: readonly WetGroundZoneDef[];
  readonly lamps: readonly SceneLampFixtureDef[];
  readonly foregroundProps: readonly ForegroundRgbaPropDef[];
}

export interface ResolvedAtmosphereUniforms {
  readonly viewId: string;
  readonly windStrength: number;
  readonly rainIntensity: number;
  readonly nightFactor: number;
  readonly blindsClosed: boolean;
  readonly qualityTier: "high" | "lite";
  readonly glassDropScale: number;
  readonly activeLamps: readonly (SceneLampFixtureDef & {
    readonly effectiveIntensity: number;
  })[];
}

export interface SemanticMaskSample {
  readonly foliage: number;
  readonly glass: number;
  readonly wetGround: number;
  readonly reflection: number;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) {
    return x >= edge1 ? 1 : 0;
  }
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function rectWeight(
  u: number,
  v: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  feather: number,
): number {
  const f = Math.max(0.002, feather);
  const left = smoothstep(u0 - f, u0 + f, u);
  const right = 1 - smoothstep(u1 - f, u1 + f, u);
  const top = smoothstep(v0 - f, v0 + f, v);
  const bottom = 1 - smoothstep(v1 - f, v1 + f, v);
  return left * right * top * bottom;
}

export const SCENE_ATMOSPHERE_PROFILES: Readonly<
  Record<string, SceneAtmosphereProfile>
> = {
  view_home_bedroom: {
    viewId: "view_home_bedroom",
    indoor: true,
    baseWindStrength: 0.72,
    glassDropScale: 1.08,
    foliageZones: [
      // Pines and autumn trees visible outside Room 206 sliding window
      {
        u0: 0.354,
        u1: 0.602,
        v0: 0.22,
        v1: 0.48,
        strength: 0.78,
        guardMode: "pine_and_autumn",
        anchorV: 0.5,
      },
    ],
    glassPanes: [
      // Left sliding window pane (stops cleanly before vertical center mullion)
      {
        u0: 0.353,
        u1: 0.472,
        v0: 0.178,
        v1: 0.562,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.12,
      },
      // Right sliding window pane
      {
        u0: 0.488,
        u1: 0.601,
        v0: 0.178,
        v1: 0.562,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.12,
      },
    ],
    wetGroundZones: [],
    lamps: [],
    foregroundProps: [],
  },

  view_home_hallway: {
    viewId: "view_home_hallway",
    indoor: false,
    baseWindStrength: 0.85,
    glassDropScale: 0.95,
    foliageZones: [
      // Misty pine ridge & autumn maple forest beyond motel railing
      {
        u0: 0.56,
        u1: 1.0,
        v0: 0.18,
        v1: 0.57,
        strength: 0.92,
        guardMode: "pine_and_autumn",
        anchorV: 0.58,
      },
      // Potted walkway foliage near room doors
      {
        u0: 0.03,
        u1: 0.43,
        v0: 0.62,
        v1: 0.96,
        strength: 0.55,
        guardMode: "foliage_colors",
        anchorV: 0.96,
      },
    ],
    glassPanes: [
      // Upper frosted room window left
      {
        u0: 0.0,
        u1: 0.078,
        v0: 0.0,
        v1: 0.24,
        feather: 0.008,
        excludeDarkMullions: true,
        dropScale: 1.0,
      },
    ],
    wetGroundZones: [
      // Rain-slick motel parking lot beyond railing
      {
        u0: 0.62,
        u1: 1.0,
        v0: 0.57,
        v1: 0.98,
        perspectiveStrength: 0.85,
        reflectionStrength: 0.9,
      },
      // Damp concrete second-floor walkway floor
      {
        u0: 0.26,
        u1: 0.67,
        v0: 0.55,
        v1: 1.0,
        perspectiveStrength: 0.65,
        reflectionStrength: 0.55,
      },
    ],
    lamps: [
      {
        lampId: "lamp_walkway_bulkhead_1",
        u: 0.485,
        v: 0.175,
        colorHex: "#ffdc9e",
        haloSizeNorm: 0.095,
        coneHeightNorm: 0.34,
        coneSpreadRad: 1.35,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.36,
        lightIntensity: 0.92,
        duskNightOnly: false,
        groundReflectV: 0.72,
        controlledByPropId: "prop_home_hallway_light",
        activeStateTag: "on",
      },
      {
        lampId: "lamp_walkway_bulkhead_2",
        u: 0.506,
        v: 0.285,
        colorHex: "#ffd694",
        haloSizeNorm: 0.068,
        coneHeightNorm: 0.24,
        coneSpreadRad: 1.25,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.24,
        lightIntensity: 0.62,
        duskNightOnly: false,
        groundReflectV: 0.64,
        controlledByPropId: "prop_home_hallway_light",
        activeStateTag: "on",
      },
      {
        lampId: "lamp_walkway_bulkhead_3",
        u: 0.517,
        v: 0.338,
        colorHex: "#ffd28c",
        haloSizeNorm: 0.048,
        coneHeightNorm: 0.18,
        coneSpreadRad: 1.15,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.16,
        lightIntensity: 0.42,
        duskNightOnly: false,
        controlledByPropId: "prop_home_hallway_light",
        activeStateTag: "on",
      },
    ],
    foregroundProps: [
      {
        propId: "fg_walkway_cedar_bough",
        assetId: "fg_evergreen_cedar_bough",
        xNorm: 1.03,
        yNorm: -0.02,
        originX: 0.96,
        originY: 0.08,
        heightNorm: 0.36,
        parallaxFactor: 1.85,
        swayAmplitudeRad: 0.024,
        swayFrequencyHz: 0.42,
        swayPhaseOffset: 0.6,
        depth: 27,
      },
    ],
  },

  view_neighborhood_street: {
    viewId: "view_neighborhood_street",
    indoor: false,
    baseWindStrength: 0.95,
    glassDropScale: 0.85,
    foliageZones: [
      // Left-side autumn maple canopy
      {
        u0: 0.0,
        u1: 0.18,
        v0: 0.0,
        v1: 0.44,
        strength: 1.0,
        guardMode: "foliage_colors",
        anchorV: 0.48,
      },
      // Mid-left courtyard autumn tree
      {
        u0: 0.19,
        u1: 0.315,
        v0: 0.24,
        v1: 0.52,
        strength: 0.95,
        guardMode: "foliage_colors",
        anchorV: 0.55,
      },
      // Distant misty evergreen pine hillside
      {
        u0: 0.11,
        u1: 0.52,
        v0: 0.03,
        v1: 0.34,
        strength: 0.72,
        guardMode: "pine_and_autumn",
        anchorV: 0.36,
      },
      // Golden autumn tree beside brick row
      {
        u0: 0.49,
        u1: 0.545,
        v0: 0.38,
        v1: 0.57,
        strength: 0.84,
        guardMode: "foliage_colors",
        anchorV: 0.59,
      },
    ],
    glassPanes: [
      // Cedar Corner Market front display windows
      {
        u0: 0.805,
        u1: 0.985,
        v0: 0.435,
        v1: 0.715,
        feather: 0.008,
        excludeDarkMullions: true,
        dropScale: 0.88,
      },
    ],
    wetGroundZones: [
      // Wet curved asphalt road
      {
        u0: 0.0,
        u1: 0.56,
        v0: 0.55,
        v1: 1.0,
        perspectiveStrength: 0.92,
        reflectionStrength: 1.0,
      },
      // Wet flagstone sidewalk in front of Cedar Corner Market
      {
        u0: 0.46,
        u1: 1.0,
        v0: 0.62,
        v1: 1.0,
        perspectiveStrength: 0.78,
        reflectionStrength: 0.78,
      },
    ],
    lamps: [
      {
        lampId: "lamp_street_mid_left",
        u: 0.314,
        v: 0.418,
        colorHex: "#ffbe68",
        haloSizeNorm: 0.088,
        coneHeightNorm: 0.32,
        coneSpreadRad: 1.18,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.3,
        lightIntensity: 1.05,
        duskNightOnly: true,
        groundReflectV: 0.72,
      },
      {
        lampId: "lamp_street_market_storefront",
        u: 0.74,
        v: 0.54,
        colorHex: "#ffd08a",
        haloSizeNorm: 0.14,
        coneHeightNorm: 0.28,
        coneSpreadRad: 1.45,
        coneAngleRad: Math.PI * 0.52,
        lightRadiusNorm: 0.34,
        lightIntensity: 0.85,
        duskNightOnly: true,
        groundReflectV: 0.82,
      },
    ],
    foregroundProps: [
      {
        propId: "fg_street_wrought_lamp_left",
        assetId: "fg_wrought_iron_lamp",
        xNorm: 0.068,
        yNorm: 0.98,
        originX: 0.5,
        originY: 0.98,
        heightNorm: 0.84,
        parallaxFactor: 1.95,
        swayAmplitudeRad: 0,
        swayFrequencyHz: 0,
        swayPhaseOffset: 0,
        depth: 28,
        attachedLantern: {
          localU: 0.5,
          localV: 0.28,
          colorHex: "#ffbc62",
          haloSizeNorm: 0.135,
          lightRadiusNorm: 0.36,
          lightIntensity: 1.18,
          groundReflectV: 0.86,
        },
      },
      {
        propId: "fg_street_maple_bough",
        assetId: "fg_autumn_maple_bough",
        xNorm: -0.02,
        yNorm: -0.02,
        originX: 0.04,
        originY: 0.08,
        heightNorm: 0.42,
        parallaxFactor: 2.05,
        swayAmplitudeRad: 0.028,
        swayFrequencyHz: 0.48,
        swayPhaseOffset: 0.1,
        depth: 29,
      },
    ],
  },

  view_neighborhood_bus_stop: {
    viewId: "view_neighborhood_bus_stop",
    indoor: false,
    baseWindStrength: 1.05,
    glassDropScale: 1.05,
    foliageZones: [
      // Overhanging golden-orange tree canopy above bus shelter
      {
        u0: 0.18,
        u1: 0.65,
        v0: 0.0,
        v1: 0.16,
        strength: 1.0,
        guardMode: "foliage_colors",
        anchorV: 0.02,
      },
      // Yellow tree beside stone wall
      {
        u0: 0.455,
        u1: 0.55,
        v0: 0.33,
        v1: 0.62,
        strength: 0.92,
        guardMode: "foliage_colors",
        anchorV: 0.64,
      },
      // Distant evergreen pine ridge & orange autumn tree down Alder Ave.
      {
        u0: 0.58,
        u1: 0.96,
        v0: 0.16,
        v1: 0.62,
        strength: 0.88,
        guardMode: "pine_and_autumn",
        anchorV: 0.64,
      },
    ],
    glassPanes: [
      // Left tall glass panel of bus shelter
      {
        u0: 0.084,
        u1: 0.214,
        v0: 0.135,
        v1: 0.79,
        feather: 0.007,
        excludeDarkMullions: true,
        dropScale: 1.15,
      },
      // Inner-left glass panel
      {
        u0: 0.242,
        u1: 0.318,
        v0: 0.215,
        v1: 0.71,
        feather: 0.007,
        excludeDarkMullions: true,
        dropScale: 1.05,
      },
      // Back-right glass panel around poster
      {
        u0: 0.334,
        u1: 0.448,
        v0: 0.235,
        v1: 0.70,
        feather: 0.007,
        excludeDarkMullions: true,
        dropScale: 1.0,
      },
    ],
    wetGroundZones: [
      // Wet asphalt street curving downhill & glossy sidewalk beneath shelter
      {
        u0: 0.0,
        u1: 1.0,
        v0: 0.64,
        v1: 1.0,
        perspectiveStrength: 0.94,
        reflectionStrength: 1.0,
      },
      // Upper curved street tongue disappearing downhill
      {
        u0: 0.72,
        u1: 0.85,
        v0: 0.55,
        v1: 0.66,
        perspectiveStrength: 0.65,
        reflectionStrength: 0.8,
      },
    ],
    lamps: [
      // All 5 authentic wrought-iron streetlamps visible in the Bus Stop plate!
      {
        lampId: "lamp_bus_mid_left_1",
        u: 0.635,
        v: 0.415,
        colorHex: "#ffbe68",
        haloSizeNorm: 0.095,
        coneHeightNorm: 0.3,
        coneSpreadRad: 1.2,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.3,
        lightIntensity: 1.08,
        duskNightOnly: true,
        groundReflectV: 0.76,
      },
      {
        lampId: "lamp_bus_downhill_left_2",
        u: 0.695,
        v: 0.535,
        colorHex: "#ffc270",
        haloSizeNorm: 0.062,
        coneHeightNorm: 0.2,
        coneSpreadRad: 1.15,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.2,
        lightIntensity: 0.76,
        duskNightOnly: true,
        groundReflectV: 0.72,
      },
      {
        lampId: "lamp_bus_far_right_3",
        u: 0.841,
        v: 0.525,
        colorHex: "#ffc270",
        haloSizeNorm: 0.056,
        coneHeightNorm: 0.18,
        coneSpreadRad: 1.12,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.18,
        lightIntensity: 0.68,
        duskNightOnly: true,
        groundReflectV: 0.7,
      },
      {
        lampId: "lamp_bus_mid_right_4",
        u: 0.858,
        v: 0.495,
        colorHex: "#ffc06c",
        haloSizeNorm: 0.068,
        coneHeightNorm: 0.22,
        coneSpreadRad: 1.16,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.22,
        lightIntensity: 0.82,
        duskNightOnly: true,
        groundReflectV: 0.74,
      },
      {
        lampId: "lamp_bus_near_right_5",
        u: 0.979,
        v: 0.34,
        colorHex: "#ffba60",
        haloSizeNorm: 0.125,
        coneHeightNorm: 0.38,
        coneSpreadRad: 1.24,
        coneAngleRad: Math.PI * 0.52,
        lightRadiusNorm: 0.34,
        lightIntensity: 1.16,
        duskNightOnly: true,
        groundReflectV: 0.84,
      },
    ],
    foregroundProps: [
      {
        propId: "fg_bus_maple_bough_left",
        assetId: "fg_autumn_maple_bough",
        xNorm: -0.02,
        yNorm: -0.03,
        originX: 0.04,
        originY: 0.08,
        heightNorm: 0.35,
        parallaxFactor: 1.9,
        swayAmplitudeRad: 0.028,
        swayFrequencyHz: 0.52,
        swayPhaseOffset: 0.3,
        depth: 28,
      },
    ],
  },

  view_neighborhood_corner_mart: {
    viewId: "view_neighborhood_corner_mart",
    indoor: true,
    baseWindStrength: 0.55,
    glassDropScale: 1.0,
    foliageZones: [],
    glassPanes: [
      // Right-side storefront street window of Cedar Corner Market
      {
        u0: 0.74,
        u1: 0.985,
        v0: 0.08,
        v1: 0.74,
        feather: 0.008,
        excludeDarkMullions: true,
        dropScale: 1.06,
      },
    ],
    wetGroundZones: [],
    lamps: [],
    foregroundProps: [],
  },

  view_neighborhood_internet_cafe: {
    viewId: "view_neighborhood_internet_cafe",
    indoor: true,
    baseWindStrength: 0.25,
    glassDropScale: 1.05,
    foliageZones: [],
    glassPanes: [
      {
        u0: 0.02,
        u1: 0.2,
        v0: 0.16,
        v1: 0.76,
        feather: 0.01,
        excludeDarkMullions: true,
        dropScale: 1.05,
      },
    ],
    wetGroundZones: [],
    lamps: [],
    foregroundProps: [],
  },

  view_starlight_cafe: {
    viewId: "view_starlight_cafe",
    indoor: true,
    baseWindStrength: 0.65,
    glassDropScale: 1.1,
    foliageZones: [
      // Autumn trees visible outside the tall mullioned café windows
      {
        u0: 0.64,
        u1: 0.99,
        v0: 0.08,
        v1: 0.58,
        strength: 0.7,
        guardMode: "pine_and_autumn",
        anchorV: 0.6,
      },
    ],
    glassPanes: [
      // Tall mullioned street-facing café windows (right wall)
      {
        u0: 0.625,
        u1: 0.985,
        v0: 0.05,
        v1: 0.78,
        feather: 0.008,
        excludeDarkMullions: true,
        dropScale: 1.12,
      },
    ],
    wetGroundZones: [],
    lamps: [
      {
        lampId: "lamp_cafe_street_outside",
        u: 0.84,
        v: 0.42,
        colorHex: "#ffbe6a",
        haloSizeNorm: 0.095,
        coneHeightNorm: 0.24,
        coneSpreadRad: 1.25,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0.24,
        lightIntensity: 0.72,
        duskNightOnly: true,
      },
    ],
    foregroundProps: [],
  },

  view_school_entrance: {
    viewId: "view_school_entrance",
    indoor: false,
    baseWindStrength: 0.92,
    glassDropScale: 0.9,
    // All trees and shrubs are standalone true-RGBA diorama layers with per-tree GPU sway
    foliageZones: [],
    glassPanes: [],
    wetGroundZones: [
      // Wet courtyard asphalt drives & central stone walkway
      {
        u0: 0.0,
        u1: 1.0,
        v0: 0.67,
        v1: 1.0,
        perspectiveStrength: 0.9,
        reflectionStrength: 0.98,
      },
    ],
    // Entrance brick-column wall sconces mounted on the clean architectural facade
    // (real focused Phaser cone lights come from AUTHORED_SCENE_LIGHTS + PRACTICAL_LIGHT_TUNING)
    lamps: [
      {
        lampId: "lamp_school_entry_wall_left",
        u: 0.448,
        v: 0.495,
        colorHex: "#ffca80",
        haloSizeNorm: 0.072,
        coneHeightNorm: 0.24,
        coneSpreadRad: 1.05,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.82,
        duskNightOnly: true,
        groundReflectV: 0.82,
      },
      {
        lampId: "lamp_school_entry_wall_right",
        u: 0.558,
        v: 0.495,
        colorHex: "#ffca80",
        haloSizeNorm: 0.072,
        coneHeightNorm: 0.24,
        coneSpreadRad: 1.05,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.82,
        duskNightOnly: true,
        groundReflectV: 0.82,
      },
    ],
    // Standalone foreground streetlamp and overhanging maple bough are managed by SCENE_DIORAMAS
    foregroundProps: [],
  },

  view_school_hallway: {
    viewId: "view_school_hallway",
    indoor: true,
    baseWindStrength: 0.64,
    glassDropScale: 1.04,
    foliageZones: [
      {
        u0: 0.2,
        u1: 0.43,
        v0: 0.05,
        v1: 0.46,
        strength: 0.72,
        guardMode: "pine_and_autumn",
        anchorV: 0.48,
      },
    ],
    glassPanes: [
      {
        u0: 0.205,
        u1: 0.352,
        v0: 0.045,
        v1: 0.435,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.08,
      },
      {
        u0: 0.386,
        u1: 0.426,
        v0: 0.285,
        v1: 0.462,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.02,
      },
    ],
    wetGroundZones: [],
    lamps: [
      {
        lampId: "lamp_hallway_troffer_front",
        u: 0.522,
        v: 0.088,
        colorHex: "#eef5ff",
        haloSizeNorm: 0.16,
        coneHeightNorm: 0.44,
        coneSpreadRad: 1.15,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.56,
        duskNightOnly: false,
        groundReflectV: 0.82,
      },
      {
        lampId: "lamp_hallway_troffer_mid",
        u: 0.525,
        v: 0.226,
        colorHex: "#ecf3ff",
        haloSizeNorm: 0.115,
        coneHeightNorm: 0.34,
        coneSpreadRad: 1.0,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.46,
        duskNightOnly: false,
        groundReflectV: 0.72,
      },
      {
        lampId: "lamp_hallway_troffer_far",
        u: 0.528,
        v: 0.3,
        colorHex: "#eaf1ff",
        haloSizeNorm: 0.085,
        coneHeightNorm: 0.24,
        coneSpreadRad: 0.9,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.38,
        duskNightOnly: false,
        groundReflectV: 0.66,
      },
      {
        lampId: "lamp_hallway_library_door_glow",
        u: 0.531,
        v: 0.482,
        colorHex: "#ffbe68",
        haloSizeNorm: 0.145,
        coneHeightNorm: 0.28,
        coneSpreadRad: 1.05,
        coneAngleRad: Math.PI * 0.5,
        lightRadiusNorm: 0,
        lightIntensity: 0.68,
        duskNightOnly: false,
        groundReflectV: 0.67,
      },
    ],
    foregroundProps: [],
  },

  view_school_classroom: {
    viewId: "view_school_classroom",
    indoor: true,
    baseWindStrength: 0.62,
    glassDropScale: 1.04,
    foliageZones: [
      {
        u0: 0.0,
        u1: 0.51,
        v0: 0.04,
        v1: 0.6,
        strength: 0.72,
        guardMode: "pine_and_autumn",
        anchorV: 0.6,
      },
    ],
    glassPanes: [
      {
        u0: 0.0,
        u1: 0.125,
        v0: 0.0,
        v1: 0.605,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.08,
      },
      {
        u0: 0.197,
        u1: 0.295,
        v0: 0.065,
        v1: 0.565,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.06,
      },
      {
        u0: 0.35,
        u1: 0.422,
        v0: 0.12,
        v1: 0.532,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.04,
      },
      {
        u0: 0.457,
        u1: 0.509,
        v0: 0.158,
        v1: 0.508,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.02,
      },
    ],
    wetGroundZones: [],
    lamps: [],
    foregroundProps: [],
  },

  view_school_library: {
    viewId: "view_school_library",
    indoor: true,
    baseWindStrength: 0.58,
    glassDropScale: 1.04,
    foliageZones: [
      {
        u0: 0.505,
        u1: 0.995,
        v0: 0.1,
        v1: 0.55,
        strength: 0.68,
        guardMode: "pine_and_autumn",
        anchorV: 0.56,
      },
    ],
    glassPanes: [
      {
        u0: 0.506,
        u1: 0.599,
        v0: 0.152,
        v1: 0.545,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.06,
      },
      {
        u0: 0.624,
        u1: 0.731,
        v0: 0.138,
        v1: 0.548,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.08,
      },
      {
        u0: 0.755,
        u1: 0.872,
        v0: 0.122,
        v1: 0.476,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.06,
      },
      {
        u0: 0.914,
        u1: 0.999,
        v0: 0.104,
        v1: 0.476,
        feather: 0.006,
        excludeDarkMullions: true,
        dropScale: 1.04,
      },
    ],
    wetGroundZones: [],
    lamps: [],
    foregroundProps: [],
  },
};

export function resolveSceneAtmosphereProfile(
  viewId: string,
): SceneAtmosphereProfile {
  const mappedId =
    viewId === "focus_home_desk"
      ? "view_home_bedroom"
      : viewId === "focus_school_desk"
        ? "view_school_classroom"
        : viewId === "focus_school_library_pc"
          ? "view_school_library"
          : viewId === "focus_internet_cafe_pc"
            ? "view_neighborhood_internet_cafe"
            : viewId;

  return (
    SCENE_ATMOSPHERE_PROFILES[mappedId] ??
    SCENE_ATMOSPHERE_PROFILES.view_home_bedroom!
  );
}

/**
 * Pure pixel-locked semantic mask classifier:
 * - R (foliage): isolates autumn orange/gold & evergreen pine foliage while protecting brick/walls/sky
 * - G (glass): isolates window panes while guarding dark wood/metal mullions
 * - B (wetGround): isolates wet asphalt, stone walkways, and parking lots
 * - A (reflection): specular reflection weight on wet pavement
 */
export function sampleSemanticMaskPixel(
  profile: SceneAtmosphereProfile,
  u: number,
  v: number,
  rByte: number,
  gByte: number,
  bByte: number,
): SemanticMaskSample {
  const r = rByte / 255;
  const g = gByte / 255;
  const b = bByte / 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;

  // 1. Foliage mask (Red channel)
  let foliage = 0;
  for (const zone of profile.foliageZones) {
    const box = rectWeight(u, v, zone.u0, zone.u1, zone.v0, zone.v1, 0.025);
    if (box <= 0.001) continue;

    // Taper smoothly toward trunk / base anchor so bases stay anchored while tips sway
    const anchorDist = Math.abs(v - zone.anchorV);
    const heightScale = smoothstep(0.02, 0.2, anchorDist);

    let colorGuard = 1;
    if (zone.guardMode === "foliage_colors") {
      // Autumn maple (warm orange/amber/gold: R > G > B) OR green/olive foliage (G >= R*0.82 && G >= B)
      const isAutumn = r > b + 0.08 && g > b + 0.02 && lum > 0.12 && lum < 0.72;
      const isGreen = g >= r * 0.88 && g >= b * 0.96 && lum > 0.1 && lum < 0.65;
      colorGuard = isAutumn || isGreen ? 1 : 0.08;
    } else if (zone.guardMode === "pine_and_autumn") {
      // Misty distant evergreen pines (muted green-slate below bright sky) + autumn crowns
      const isNotBrightSky = lum < 0.76 || sat > 0.16;
      const isNotRedBrick = !(r > g + 0.14 && g < b + 0.06);
      const isPineOrAutumn =
        (g >= r * 0.88 && lum < 0.68) ||
        (r > b + 0.07 && g > b + 0.02 && lum < 0.72);
      colorGuard = isNotBrightSky && isNotRedBrick && isPineOrAutumn ? 1 : 0.06;
    }

    foliage = Math.max(foliage, box * zone.strength * heightScale * colorGuard);
  }

  // 2. Glass pane mask (Green channel)
  let glass = 0;
  for (const pane of profile.glassPanes) {
    const box = rectWeight(
      u,
      v,
      pane.u0,
      pane.u1,
      pane.v0,
      pane.v1,
      pane.feather,
    );
    if (box <= 0.001) continue;

    let mullionGuard = 1;
    if (pane.excludeDarkMullions) {
      // Exclude dark interior mullions/frames (very low luminance) so bars remain razor sharp
      mullionGuard = smoothstep(0.16, 0.28, lum);
    }

    glass = Math.max(glass, box * mullionGuard);
  }

  // 3. Wet ground & puddle reflection mask (Blue & Alpha channels)
  let wetGround = 0;
  let reflection = 0;
  for (const ground of profile.wetGroundZones) {
    const box = rectWeight(
      u,
      v,
      ground.u0,
      ground.u1,
      ground.v0,
      ground.v1,
      0.032,
    );
    if (box <= 0.001) continue;

    // Exclude bright warm/saturated objects like autumn leaf piles or red car bodies on road
    const neutralSurfaceGuard = smoothstep(0.58, 0.22, sat);
    const notDarkTire = smoothstep(0.08, 0.2, lum);
    const surfaceMask = box * (0.28 + 0.72 * neutralSurfaceGuard) * notDarkTire;
    const persp =
      1 - ground.perspectiveStrength * 0.45 * (1 - smoothstep(ground.v0, ground.v1, v));

    wetGround = Math.max(wetGround, surfaceMask * persp);
    reflection = Math.max(
      reflection,
      surfaceMask * ground.reflectionStrength * persp,
    );
  }

  return {
    foliage: clamp01(foliage),
    glass: clamp01(glass),
    wetGround: clamp01(wetGround),
    reflection: clamp01(reflection),
  };
}

export function evaluateSceneShaderUniforms(params: {
  readonly viewId: string;
  readonly minuteOfDay: number;
  readonly weather: WeatherCondition;
  readonly blindsClosed: boolean;
  readonly reducedMotion: boolean;
  readonly lowEndMode: boolean;
  readonly propTags?: Readonly<Record<string, string | undefined>>;
}): ResolvedAtmosphereUniforms {
  const profile = resolveSceneAtmosphereProfile(params.viewId);
  const dayPhase = evaluateDayPhaseLighting(
    params.minuteOfDay,
    params.weather,
    params.blindsClosed,
  );

  const rainIntensity =
    params.weather === "light_rain"
      ? 1.0
      : params.weather === "overcast"
        ? 0.0
        : 0.0;

  const weatherWindMul =
    params.weather === "light_rain"
      ? 1.45
      : params.weather === "overcast"
        ? 1.12
        : 0.85;

  const windStrength = params.reducedMotion
    ? 0
    : profile.baseWindStrength * weatherWindMul;

  const pw = dayPhase.phaseWeights;
  const rawNightFactor =
    pw.night * 1.0 + pw.sunset * 0.65 + pw.dawn * 0.48;
  const nightFactor = Math.min(
    1,
    Math.max(rawNightFactor, params.weather === "light_rain" ? 0.28 : 0.0),
  );

  const rawLampOnStrength =
    pw.night * 1.0 + pw.sunset * 0.74 + pw.dawn * 0.56;
  const lampOnStrength = Math.min(
    1,
    Math.max(rawLampOnStrength, params.weather === "light_rain" ? 0.36 : 0.0),
  );

  const activeLamps = profile.lamps.map((lamp) => {
    let enabled = true;
    if (lamp.controlledByPropId && lamp.activeStateTag && params.propTags) {
      enabled = params.propTags[lamp.controlledByPropId] === lamp.activeStateTag;
    }
    const phaseMul = lamp.duskNightOnly
      ? lampOnStrength
      : 0.5 + 0.5 * Math.max(lampOnStrength, dayPhase.artificialProminence);

    return {
      ...lamp,
      effectiveIntensity: enabled ? lamp.lightIntensity * phaseMul : 0,
    };
  });

  return {
    viewId: profile.viewId,
    windStrength,
    rainIntensity,
    nightFactor,
    blindsClosed: params.blindsClosed,
    qualityTier: params.lowEndMode ? "lite" : "high",
    glassDropScale: profile.glassDropScale,
    activeLamps,
  };
}
