import Phaser from "phaser";

import { createInitialMutableProps } from "../../world/mutableProps";
import {
  resolveViewLayerComposition,
  type PracticalEmitterKind,
  type ResolvedSceneLight,
  type ResolvedViewComposition,
} from "../../world/sceneAnchors";
import {
  evaluateSceneShaderUniforms,
  resolveSceneAtmosphereProfile,
  type ForegroundRgbaPropDef,
  type ResolvedAtmosphereUniforms,
} from "../../world/sceneAtmosphere";
import {
  evaluateDioramaSkyAtmosphere,
  getSceneDiorama,
  resolveDioramaPropOpticalMetrics,
  type DioramaGodRayDef,
  type DioramaMistRibbonDef,
  type DioramaPropPlacement,
  type DioramaSkyAtmosphere,
  type SceneDioramaDefinition,
  type WindowPortalDefinition,
} from "../../world/sceneDiorama";
import {
  SceneRapierPhysics,
  type RapierPropPose,
} from "../physics/springAndRapier";

import type {
  AssetManifestEntry,
  PlacePresentationDescriptor,
  PresentationMode,
  SceneEnvironmentInput,
  ViewDescriptor,
  WorldInteractionEvent,
} from "./contracts";
import {
  AwayFoliageSwayController,
  registerAwayFoliageSwayFilter,
} from "./foliageSwayShader";
import {
  DEFAULT_SURFACE_MATERIAL_CONFIG,
  SCENE_LAYERED_EFFECTS,
  buildForegroundOccludingCanvas,
  createFxSpritesheetCanvas,
  type SpritesheetFxAnchor,
  type SurfaceMaterialConfig,
} from "./layeredMaterialPipeline";
import {
  AwayOpticalBloomController,
  registerAwayOpticalBloomFilter,
} from "./opticalBloomShader";
import {
  DIORAMA_HORIZON_RGBA_ASSETS,
  DIORAMA_PROP_RGBA_ASSETS,
  FOREGROUND_RGBA_ASSETS,
} from "./sceneAssetRegistry";
import {
  AwaySkyDomeController,
  registerAwaySkyDomeFilter,
} from "./skyDomeShader";
import {
  buildCanvasSurfaceBundle,
  buildDioramaPropPbrBundle,
  loadDiffuseCanvasOnly,
  type CanvasSurfaceBundle,
} from "./surfaceMapSynthesizer";
import {
  AwayWindowRainGlassController,
  registerAwayWindowRainGlassFilter,
} from "./windowRainGlassShader";
import {
  AwayWorldWeatherController,
  buildSemanticMaskCanvas,
  registerAwayWorldWeatherFilter,
  type PackedShaderLamp,
} from "./worldWeatherShader";

export interface StageSceneCallbacks {
  readonly onReady: () => void;
  readonly onInteraction: (event: WorldInteractionEvent) => void;
  readonly onViewRendered?: (viewId: string) => void;
}

export interface StageSceneStateInput {
  readonly mode: PresentationMode;
  readonly place: PlacePresentationDescriptor | null;
  readonly viewId: string | null;
  readonly assets: ReadonlyMap<string, AssetManifestEntry>;
  readonly environment: SceneEnvironmentInput;
  readonly inputBlocked: boolean;
}

interface StageBounds {
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
}

interface ManagedLightEntry {
  readonly id: string;
  readonly light: Phaser.GameObjects.Light;
  baseIntensity: number;
  readonly flickerMode: "none" | "fluorescent" | "crt_hum";
  readonly flickerAmplitude: number;
  readonly flickerSpeedHz: number;
}

interface ManagedEmitterEntry {
  readonly emitterId: string;
  readonly kind: PracticalEmitterKind;
  readonly image: Phaser.GameObjects.Image;
  baseAlpha: number;
  readonly xNorm: number;
  readonly yNorm: number;
  readonly wNorm: number;
  readonly hNorm: number;
  readonly rotationRad: number;
}

interface ManagedFxSpriteEntry {
  readonly fxId: string;
  readonly anchor: SpritesheetFxAnchor;
  readonly sprite: Phaser.GameObjects.Sprite;
}

interface ManagedAtmosphereLampEntry {
  readonly lampId: string;
  readonly u: number;
  readonly v: number;
  readonly colorInt: number;
  readonly haloSizeNorm: number;
  readonly coneHeightNorm: number;
  readonly coneSpreadRad: number;
  readonly coneAngleRad: number;
  readonly lightRadiusNorm: number;
  effectiveIntensity: number;
  readonly light: Phaser.GameObjects.Light | null;
  readonly haloImage: Phaser.GameObjects.Image;
  readonly coneImage: Phaser.GameObjects.Image;
}

interface ManagedForegroundRgbaEntry {
  readonly def: ForegroundRgbaPropDef;
  readonly image: Phaser.GameObjects.Image;
  readonly naturalAspect: number;
  readonly attachedLight: Phaser.GameObjects.Light | null;
  readonly attachedHalo: Phaser.GameObjects.Image | null;
  readonly attachedCone: Phaser.GameObjects.Image | null;
  attachedLanternIntensity: number;
}

interface ManagedDioramaPropEntry {
  readonly def: DioramaPropPlacement;
  readonly image: Phaser.GameObjects.Image;
  readonly naturalAspect: number;
  readonly swayController: AwayFoliageSwayController | null;
  readonly emissiveImage: Phaser.GameObjects.Image | null;
  readonly contactShadowImage: Phaser.GameObjects.Image | null;
  readonly castShadowImage: Phaser.GameObjects.Image | null;
  readonly attachedLight: Phaser.GameObjects.Light | null;
  readonly attachedHalo: Phaser.GameObjects.Image | null;
  readonly attachedCone: Phaser.GameObjects.Image | null;
  attachedLightIntensity: number;
}

interface ManagedGodRayEntry {
  readonly def: DioramaGodRayDef;
  readonly image: Phaser.GameObjects.Image;
}

interface ManagedMistRibbonEntry {
  readonly def: DioramaMistRibbonDef;
  readonly sprite: Phaser.GameObjects.TileSprite;
}

interface ConeProfile {
  readonly rotation: number;
  readonly innerAngle: number;
  readonly outerAngle: number;
  readonly zNormal: number;
  readonly radiusScale: number;
  readonly intensityScale: number;
  readonly yOffsetNorm?: number;
}

const STAGE_ASPECT = 16 / 9;

const FX_KINDS: readonly SpritesheetFxAnchor["kind"][] = [
  "candle_flame",
  "kettle_steam",
  "coffee_steam",
  "window_rain_glint",
  "neon_sign",
  "bus_headlights",
];

const PRACTICAL_LIGHT_TUNING: Readonly<Record<string, ConeProfile>> = {
  light_bedroom_desk_lamp: {
    rotation: Math.PI * 0.44,
    innerAngle: 0.72,
    outerAngle: 1.72,
    zNormal: 0.26,
    radiusScale: 0.36,
    intensityScale: 0.92,
    yOffsetNorm: -0.01,
  },
  light_bedroom_window_spill: {
    rotation: Math.PI * 0.52,
    innerAngle: 0.85,
    outerAngle: 2.05,
    zNormal: 0.32,
    radiusScale: 0.74,
    intensityScale: 0.64,
  },
  light_bedroom_hallway_spill: {
    rotation: Math.PI * 0.18,
    innerAngle: 0.72,
    outerAngle: 2.25,
    zNormal: 0.34,
    radiusScale: 0.54,
    intensityScale: 0.72,
  },
  light_hallway_door_spill: {
    rotation: Math.PI * 0.62,
    innerAngle: 0.66,
    outerAngle: 1.65,
    zNormal: 0.28,
    radiusScale: 0.64,
    intensityScale: 0.74,
  },
  light_street_pole_lamp: {
    rotation: Math.PI * 0.48,
    innerAngle: 0.68,
    outerAngle: 1.72,
    zNormal: 0.28,
    radiusScale: 0.46,
    intensityScale: 0.88,
  },
  light_bus_shelter_overhead: {
    rotation: Math.PI * 0.52,
    innerAngle: 0.78,
    outerAngle: 1.85,
    zNormal: 0.26,
    radiusScale: 0.48,
    intensityScale: 0.95,
  },
  light_bus_headlights: {
    rotation: Math.PI * 0.64,
    innerAngle: 0.58,
    outerAngle: 1.55,
    zNormal: 0.24,
    radiusScale: 0.52,
    intensityScale: 0.86,
  },
  light_cafe_candle: {
    rotation: Math.PI * 0.5,
    innerAngle: 1.4,
    outerAngle: 3.0,
    zNormal: 0.22,
    radiusScale: 0.46,
    intensityScale: 0.94,
  },
  light_school_hallway_windows: {
    rotation: Math.PI * 0.26,
    innerAngle: 0.72,
    outerAngle: 1.85,
    zNormal: 0.34,
    radiusScale: 0.76,
    intensityScale: 0.78,
  },
  light_school_hallway_fluorescent_front: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.85,
    outerAngle: 2.15,
    zNormal: 0.28,
    radiusScale: 0.62,
    intensityScale: 0.86,
  },
  light_school_hallway_fluorescent_mid: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.82,
    outerAngle: 2.05,
    zNormal: 0.26,
    radiusScale: 0.52,
    intensityScale: 0.78,
  },
  light_school_hallway_library_spill: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.9,
    outerAngle: 2.25,
    zNormal: 0.24,
    radiusScale: 0.44,
    intensityScale: 0.95,
  },
  light_classroom_window: {
    rotation: Math.PI * 0.22,
    innerAngle: 0.78,
    outerAngle: 1.9,
    zNormal: 0.32,
    radiusScale: 0.78,
    intensityScale: 0.65,
  },
  light_library_banker_lamps: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.75,
    outerAngle: 1.75,
    zNormal: 0.24,
    radiusScale: 0.36,
    intensityScale: 0.85,
  },
  light_library_window_spill: {
    rotation: Math.PI * 0.76,
    innerAngle: 0.78,
    outerAngle: 1.9,
    zNormal: 0.32,
    radiusScale: 0.72,
    intensityScale: 0.62,
  },
  light_school_entrance_left: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.56,
    outerAngle: 1.46,
    zNormal: 0.22,
    radiusScale: 0.21,
    intensityScale: 0.54,
  },
  light_school_entrance_right: {
    rotation: Math.PI * 0.5,
    innerAngle: 0.56,
    outerAngle: 1.46,
    zNormal: 0.22,
    radiusScale: 0.21,
    intensityScale: 0.54,
  },
};

function hexToInt(hex: string): number {
  const clean = hex.replace("#", "").trim();
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function lerpColorInt(cA: number, cB: number, t: number): number {
  const k = clamp(t, 0, 1);
  const r1 = (cA >> 16) & 255;
  const g1 = (cA >> 8) & 255;
  const b1 = cA & 255;
  const r2 = (cB >> 16) & 255;
  const g2 = (cB >> 8) & 255;
  const b2 = cB & 255;
  const r = Math.round(clamp(r1 + (r2 - r1) * k, 0, 255));
  const g = Math.round(clamp(g1 + (g2 - g1) * k, 0, 255));
  const b = Math.round(clamp(b1 + (b2 - b1) * k, 0, 255));
  return (r << 16) | (g << 8) | b;
}

function blendPhaseColorInt(
  weights: {
    readonly dawn: number;
    readonly day: number;
    readonly sunset: number;
    readonly night: number;
  },
  dawnHex: number,
  dayHex: number,
  sunsetHex: number,
  nightHex: number,
): number {
  const r =
    ((dawnHex >> 16) & 255) * weights.dawn +
    ((dayHex >> 16) & 255) * weights.day +
    ((sunsetHex >> 16) & 255) * weights.sunset +
    ((nightHex >> 16) & 255) * weights.night;
  const g =
    ((dawnHex >> 8) & 255) * weights.dawn +
    ((dayHex >> 8) & 255) * weights.day +
    ((sunsetHex >> 8) & 255) * weights.sunset +
    ((nightHex >> 8) & 255) * weights.night;
  const b =
    (dawnHex & 255) * weights.dawn +
    (dayHex & 255) * weights.day +
    (sunsetHex & 255) * weights.sunset +
    (nightHex & 255) * weights.night;
  return (
    (Math.round(clamp(r, 0, 255)) << 16) |
    (Math.round(clamp(g, 0, 255)) << 8) |
    Math.round(clamp(b, 0, 255))
  );
}

function resolveMaterialConfig(
  env: SceneEnvironmentInput,
): SurfaceMaterialConfig {
  return env.materialConfig ?? DEFAULT_SURFACE_MATERIAL_CONFIG;
}

function computeAmbientColorInt(composition: ResolvedViewComposition): number {
  const pw = composition.dayPhase.phaseWeights;
  const closed = composition.blindsClosed;

  if (!composition.indoor) {
    return blendPhaseColorInt(pw, 0x7a7086, 0xa09b92, 0x8a5d58, 0x1e2c52);
  }

  if (closed) {
    return blendPhaseColorInt(pw, 0x46485a, 0x525566, 0x483846, 0x222c4a);
  }
  return blendPhaseColorInt(pw, 0x726b80, 0x928d85, 0x755354, 0x314068);
}

function createProceduralVenetianBlindsCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Deep dark recess behind slats
  ctx.fillStyle = "#181310";
  ctx.fillRect(0, 0, 512, 512);

  const headrailH = 26;
  const bottomRailH = 18;
  const slatsAreaH = 512 - headrailH - bottomRailH;
  const slatCount = 30;
  const slatPitch = slatsAreaH / slatCount;

  // Horizontal warm cedar/walnut wooden slats
  for (let i = 0; i < slatCount; i += 1) {
    const y0 = headrailH + i * slatPitch;
    const slatH = slatPitch - 1.5;

    const grad = ctx.createLinearGradient(0, y0, 0, y0 + slatH);
    grad.addColorStop(0, "#7f5f43");
    grad.addColorStop(0.24, "#6c4e36");
    grad.addColorStop(0.68, "#513927");
    grad.addColorStop(1, "#352418");
    ctx.fillStyle = grad;
    ctx.fillRect(4, y0, 504, slatH);

    // Subtle organic wood grain streaks per slat
    const grainSeed = (i * 37) % 19;
    ctx.fillStyle = "rgba(255, 224, 186, 0.045)";
    ctx.fillRect(4, y0 + 2 + (grainSeed % 3), 504, 1.5);
    ctx.fillStyle = "rgba(28, 16, 8, 0.14)";
    ctx.fillRect(4, y0 + slatH - 2, 504, 1.5);

    // Narrow bevel highlight along upper rounded edge of each slat
    ctx.fillStyle = "rgba(246, 212, 170, 0.16)";
    ctx.fillRect(6, y0 + 0.5, 500, 1);

    // Inter-slat shadow crease
    ctx.fillStyle = "rgba(12, 8, 6, 0.85)";
    ctx.fillRect(4, y0 + slatH, 504, 1.6);
  }

  // Dual woven cotton ladder tapes (22% and 78%)
  const tapePositions = [110, 392];
  for (const tx of tapePositions) {
    // Soft cast shadow under tape
    ctx.fillStyle = "rgba(14, 9, 6, 0.36)";
    ctx.fillRect(tx - 2, headrailH, 16, slatsAreaH);

    const tapeGrad = ctx.createLinearGradient(tx, 0, tx + 12, 0);
    tapeGrad.addColorStop(0, "#6e5c4a");
    tapeGrad.addColorStop(0.5, "#927e68");
    tapeGrad.addColorStop(1, "#625141");
    ctx.fillStyle = tapeGrad;
    ctx.fillRect(tx, headrailH, 12, slatsAreaH);

    // Cross-stitch rungs at each slat
    ctx.fillStyle = "rgba(42, 31, 22, 0.42)";
    for (let i = 0; i < slatCount; i += 1) {
      const yRung = headrailH + i * slatPitch + slatPitch * 0.52;
      ctx.fillRect(tx, yRung, 12, 1.5);
    }
  }

  // Right-side brushed-brass tilt wand & braided pull cord with walnut acorn tassel
  const wandX = 468;
  ctx.fillStyle = "rgba(12, 8, 6, 0.32)";
  ctx.fillRect(wandX + 2, headrailH, 5, 290);
  const wandGrad = ctx.createLinearGradient(wandX, 0, wandX + 5, 0);
  wandGrad.addColorStop(0, "#5e4933");
  wandGrad.addColorStop(0.45, "#b79972");
  wandGrad.addColorStop(1, "#4c3a28");
  ctx.fillStyle = wandGrad;
  ctx.fillRect(wandX, headrailH, 5, 286);

  // Pull cord beside wand
  const cordX = 450;
  ctx.strokeStyle = "#8a755f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cordX, headrailH);
  ctx.lineTo(cordX + 1, 232);
  ctx.stroke();

  // Wooden tassel pull knob
  const tasselGrad = ctx.createLinearGradient(cordX - 5, 226, cordX + 6, 246);
  tasselGrad.addColorStop(0, "#8d6a49");
  tasselGrad.addColorStop(1, "#422d1c");
  ctx.fillStyle = tasselGrad;
  ctx.beginPath();
  ctx.roundRect(cordX - 4, 226, 10, 18, 4);
  ctx.fill();

  // Top wooden valance headrail
  const valGrad = ctx.createLinearGradient(0, 0, 0, headrailH);
  valGrad.addColorStop(0, "#725339");
  valGrad.addColorStop(0.2, "#876548");
  valGrad.addColorStop(0.82, "#593f2b");
  valGrad.addColorStop(1, "#372518");
  ctx.fillStyle = valGrad;
  ctx.fillRect(0, 0, 512, headrailH);
  // Valance subtle molding groove
  ctx.fillStyle = "rgba(255, 226, 188, 0.14)";
  ctx.fillRect(0, 5, 512, 1.5);
  ctx.fillStyle = "rgba(18, 10, 6, 0.45)";
  ctx.fillRect(0, headrailH - 2, 512, 2);
  // Cast shadow beneath valance onto upper slats
  const valShadow = ctx.createLinearGradient(0, headrailH, 0, headrailH + 22);
  valShadow.addColorStop(0, "rgba(10, 6, 4, 0.62)");
  valShadow.addColorStop(1, "rgba(10, 6, 4, 0)");
  ctx.fillStyle = valShadow;
  ctx.fillRect(0, headrailH, 512, 22);

  // Weighted wooden bottom rail
  const botY = 512 - bottomRailH;
  const botGrad = ctx.createLinearGradient(0, botY, 0, 512);
  botGrad.addColorStop(0, "#7c5c40");
  botGrad.addColorStop(0.35, "#60442e");
  botGrad.addColorStop(1, "#362417");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, botY, 512, bottomRailH);

  // Recessed window jamb ambient occlusion around left, right, and bottom edges
  const leftAo = ctx.createLinearGradient(0, 0, 26, 0);
  leftAo.addColorStop(0, "rgba(8, 6, 5, 0.72)");
  leftAo.addColorStop(1, "rgba(8, 6, 5, 0)");
  ctx.fillStyle = leftAo;
  ctx.fillRect(0, 0, 26, 512);

  const rightAo = ctx.createLinearGradient(512, 0, 486, 0);
  rightAo.addColorStop(0, "rgba(8, 6, 5, 0.72)");
  rightAo.addColorStop(1, "rgba(8, 6, 5, 0)");
  ctx.fillStyle = rightAo;
  ctx.fillRect(486, 0, 26, 512);

  const topAo = ctx.createLinearGradient(0, 0, 0, 14);
  topAo.addColorStop(0, "rgba(8, 6, 5, 0.56)");
  topAo.addColorStop(1, "rgba(8, 6, 5, 0)");
  ctx.fillStyle = topAo;
  ctx.fillRect(0, 0, 512, 14);

  return canvas;
}

function createProceduralVenetianBlindsNormalCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "rgb(128, 128, 255)";
  ctx.fillRect(0, 0, 512, 512);

  const headrailH = 26;
  const bottomRailH = 18;
  const slatsAreaH = 512 - headrailH - bottomRailH;
  const slatCount = 30;
  const slatPitch = slatsAreaH / slatCount;

  // Convex valance normal
  const valNorm = ctx.createLinearGradient(0, 0, 0, headrailH);
  valNorm.addColorStop(0, "rgb(128, 86, 232)");
  valNorm.addColorStop(0.5, "rgb(128, 128, 255)");
  valNorm.addColorStop(1, "rgb(128, 174, 232)");
  ctx.fillStyle = valNorm;
  ctx.fillRect(0, 0, 512, headrailH);

  // Per-slat tilted upward bevel normals
  for (let i = 0; i < slatCount; i += 1) {
    const y0 = headrailH + i * slatPitch;
    const slatH = slatPitch - 1.5;
    const grad = ctx.createLinearGradient(0, y0, 0, y0 + slatH);
    grad.addColorStop(0, "rgb(128, 72, 224)");
    grad.addColorStop(0.38, "rgb(128, 114, 248)");
    grad.addColorStop(0.8, "rgb(128, 146, 244)");
    grad.addColorStop(1, "rgb(128, 188, 214)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, 512, slatH);
  }

  // Ladder tapes subtly raised in X normal
  for (const tx of [110, 392]) {
    const tNorm = ctx.createLinearGradient(tx, 0, tx + 12, 0);
    tNorm.addColorStop(0, "rgb(98, 128, 242)");
    tNorm.addColorStop(0.5, "rgb(128, 128, 255)");
    tNorm.addColorStop(1, "rgb(158, 128, 242)");
    ctx.fillStyle = tNorm;
    ctx.fillRect(tx, headrailH, 12, slatsAreaH);
  }

  // Bottom rail bevel normal
  const botY = 512 - bottomRailH;
  const botNorm = ctx.createLinearGradient(0, botY, 0, 512);
  botNorm.addColorStop(0, "rgb(128, 86, 232)");
  botNorm.addColorStop(0.5, "rgb(128, 128, 255)");
  botNorm.addColorStop(1, "rgb(128, 174, 232)");
  ctx.fillStyle = botNorm;
  ctx.fillRect(0, botY, 512, bottomRailH);

  return canvas;
}

function createProceduralVenetianSlitGlowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, 512, 512);

  const headrailH = 26;
  const bottomRailH = 18;
  const slatsAreaH = 512 - headrailH - bottomRailH;
  const slatCount = 30;
  const slatPitch = slatsAreaH / slatCount;

  // Soft horizontal light-bleed between slats, brightest across the center pane
  for (let i = 1; i < slatCount; i += 1) {
    const yGap = headrailH + i * slatPitch;
    const vNorm = i / slatCount;
    const verticalFalloff = Math.sin(vNorm * Math.PI);
    const peak = 0.24 + 0.56 * verticalFalloff;

    const hGrad = ctx.createLinearGradient(0, yGap, 512, yGap);
    hGrad.addColorStop(0, `rgba(255, 255, 255, ${(peak * 0.22).toFixed(3)})`);
    hGrad.addColorStop(0.14, `rgba(255, 255, 255, ${(peak * 0.86).toFixed(3)})`);
    hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${peak.toFixed(3)})`);
    hGrad.addColorStop(0.86, `rgba(255, 255, 255, ${(peak * 0.86).toFixed(3)})`);
    hGrad.addColorStop(1, `rgba(255, 255, 255, ${(peak * 0.22).toFixed(3)})`);

    // Subtle soft glow band spanning the gap
    ctx.fillStyle = hGrad;
    ctx.fillRect(8, yGap - 1.5, 496, 3.2);
  }

  // Mask out the two opaque cotton ladder tapes so light doesn't bleed through fabric
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(0, 0, 0, 0.92)";
  ctx.fillRect(109, headrailH, 14, slatsAreaH);
  ctx.fillRect(391, headrailH, 14, slatsAreaH);

  // Subtle vertical light sliver along left & right edges inside the jamb
  ctx.globalCompositeOperation = "source-over";
  const leftSliver = ctx.createLinearGradient(2, 0, 14, 0);
  leftSliver.addColorStop(0, "rgba(255, 255, 255, 0.44)");
  leftSliver.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = leftSliver;
  ctx.fillRect(2, headrailH + 8, 12, slatsAreaH - 16);

  const rightSliver = ctx.createLinearGradient(510, 0, 498, 0);
  rightSliver.addColorStop(0, "rgba(255, 255, 255, 0.44)");
  rightSliver.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = rightSliver;
  ctx.fillRect(498, headrailH + 8, 12, slatsAreaH - 16);

  return canvas;
}

function createProceduralEmitterCanvas(
  kind: PracticalEmitterKind,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 256);

  if (kind === "ceiling_dome") {
    const outer = ctx.createRadialGradient(128, 118, 6, 128, 128, 124);
    outer.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    outer.addColorStop(0.24, "rgba(255, 245, 214, 0.72)");
    outer.addColorStop(0.54, "rgba(255, 222, 162, 0.24)");
    outer.addColorStop(1, "rgba(255, 200, 120, 0)");
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, 256, 256);
    return canvas;
  }

  if (kind === "crt_screen") {
    // Pure soft elliptical CRT phosphor bloom — zero opaque inner rectangle
    ctx.save();
    ctx.translate(128, 128);
    ctx.scale(1.06, 0.92);
    const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 114);
    halo.addColorStop(0, "rgba(218, 246, 255, 0.62)");
    halo.addColorStop(0.28, "rgba(154, 222, 255, 0.34)");
    halo.addColorStop(0.62, "rgba(96, 178, 248, 0.12)");
    halo.addColorStop(1, "rgba(74, 152, 236, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-128, -128, 256, 256);
    ctx.restore();
    return canvas;
  }

  if (kind === "clock_led") {
    const led = ctx.createRadialGradient(128, 128, 4, 128, 128, 118);
    led.addColorStop(0, "rgba(180, 255, 198, 0.96)");
    led.addColorStop(0.35, "rgba(102, 255, 138, 0.44)");
    led.addColorStop(1, "rgba(64, 220, 108, 0)");
    ctx.fillStyle = led;
    ctx.fillRect(0, 0, 256, 256);
    return canvas;
  }

  if (kind === "lamp_cone") {
    const grad = ctx.createRadialGradient(128, 86, 6, 128, 128, 118);
    grad.addColorStop(0, "rgba(255, 248, 224, 0.82)");
    grad.addColorStop(0.28, "rgba(255, 212, 138, 0.42)");
    grad.addColorStop(0.62, "rgba(255, 174, 84, 0.14)");
    grad.addColorStop(1, "rgba(255, 152, 60, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return canvas;
  }

  const shaftGrad = ctx.createLinearGradient(128, 0, 128, 256);
  shaftGrad.addColorStop(0, "rgba(255, 250, 232, 0)");
  shaftGrad.addColorStop(0.18, "rgba(255, 246, 222, 0.38)");
  shaftGrad.addColorStop(0.52, "rgba(255, 238, 204, 0.2)");
  shaftGrad.addColorStop(0.84, "rgba(255, 226, 182, 0.06)");
  shaftGrad.addColorStop(1, "rgba(255, 220, 175, 0)");

  ctx.save();
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.globalCompositeOperation = "destination-in";
  const edgeMask = ctx.createLinearGradient(0, 0, 256, 0);
  edgeMask.addColorStop(0, "rgba(255,255,255,0)");
  edgeMask.addColorStop(0.26, "rgba(255,255,255,0.62)");
  edgeMask.addColorStop(0.5, "rgba(255,255,255,1)");
  edgeMask.addColorStop(0.74, "rgba(255,255,255,0.62)");
  edgeMask.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = edgeMask;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();

  return canvas;
}

function createParticleMoteCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
  grad.addColorStop(0, "rgba(255, 252, 236, 0.95)");
  grad.addColorStop(0.45, "rgba(255, 234, 188, 0.45)");
  grad.addColorStop(1, "rgba(255, 220, 160, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 24, 24);
  return canvas;
}

function createParticleRainCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const grad = ctx.createLinearGradient(0, 0, 0, 48);
  grad.addColorStop(0, "rgba(196, 220, 255, 0)");
  grad.addColorStop(0.55, "rgba(210, 230, 255, 0.72)");
  grad.addColorStop(1, "rgba(225, 240, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(3, 0, 2, 48);
  return canvas;
}

function createLampHaloCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 3, 128, 128, 122);
  grad.addColorStop(0, "rgba(255, 252, 238, 0.96)");
  grad.addColorStop(0.16, "rgba(255, 232, 180, 0.68)");
  grad.addColorStop(0.42, "rgba(255, 194, 108, 0.24)");
  grad.addColorStop(0.74, "rgba(255, 166, 78, 0.06)");
  grad.addColorStop(1, "rgba(255, 148, 60, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

function createLampMistConeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 256);

  // Soft downward volumetric light cone rendered row-by-row with smooth Gaussian lateral falloff
  const imgData = ctx.createImageData(256, 256);
  const data = imgData.data;
  for (let y = 0; y < 256; y += 1) {
    const v = y / 255;
    // Fade in gently right beneath the lantern hood, taper smoothly to zero before bottom
    const vFadeIn = clamp(v / 0.09, 0, 1);
    const vFadeOut = Math.pow(Math.max(0, 1 - v), 1.48);
    const halfWidth = 0.07 + v * 0.36;
    for (let x = 0; x < 256; x += 1) {
      const u = x / 255 - 0.5;
      const lateral = Math.abs(u) / halfWidth;
      if (lateral >= 1) continue;
      const edge = Math.cos(lateral * Math.PI * 0.5);
      const radialFalloff = edge * edge;
      const alpha = vFadeIn * vFadeOut * radialFalloff * 0.72;
      const idx = (y * 256 + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 232;
      data[idx + 2] = 186;
      data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 128);
  ctx.save();
  ctx.translate(128, 64);
  ctx.scale(1, 0.5);
  const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 120);
  grad.addColorStop(0, "rgba(12, 9, 7, 0.88)");
  grad.addColorStop(0.45, "rgba(14, 10, 8, 0.48)");
  grad.addColorStop(0.8, "rgba(14, 10, 8, 0.14)");
  grad.addColorStop(1, "rgba(14, 10, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(-128, -128, 256, 256);
  ctx.restore();
  return canvas;
}

function createCastShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 256);

  const imgData = ctx.createImageData(256, 256);
  const data = imgData.data;
  for (let y = 0; y < 256; y += 1) {
    // v = 0 at far tip, v = 1 at rooted base
    const v = y / 255;
    const baseFade = clamp((1 - v) / 0.08, 0, 1);
    const tipFade = Math.pow(clamp(v / 0.92, 0, 1), 1.35);
    const halfWidth = 0.14 + Math.sin(v * Math.PI) * 0.28 + (1 - v) * 0.08;
    for (let x = 0; x < 256; x += 1) {
      const u = x / 255 - 0.5;
      const dist = Math.abs(u) / halfWidth;
      if (dist >= 1) continue;
      const edge = Math.cos(dist * Math.PI * 0.5);
      const alpha = edge * edge * baseFade * tipFade * 0.78;
      const idx = (y * 256 + x) * 4;
      data[idx] = 22;
      data[idx + 1] = 28;
      data[idx + 2] = 42;
      data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function createDioramaCloudsCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 512, 256);

  const puffs: readonly {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    a: number;
  }[] = [
    { cx: 68, cy: 84, rx: 94, ry: 34, a: 0.26 },
    { cx: 142, cy: 74, rx: 86, ry: 30, a: 0.22 },
    { cx: 238, cy: 108, rx: 112, ry: 38, a: 0.24 },
    { cx: 332, cy: 82, rx: 96, ry: 32, a: 0.25 },
    { cx: 432, cy: 96, rx: 104, ry: 36, a: 0.24 },
    { cx: 196, cy: 152, rx: 120, ry: 32, a: 0.18 },
    { cx: 392, cy: 146, rx: 118, ry: 34, a: 0.18 },
  ];

  // Tile smoothly at x - 512, x, x + 512 so horizontal cloud drift is seamless
  for (const puff of puffs) {
    for (const offset of [-512, 0, 512]) {
      ctx.save();
      ctx.translate(puff.cx + offset, puff.cy);
      ctx.scale(1, puff.ry / puff.rx);
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, puff.rx);
      grad.addColorStop(0, `rgba(255, 255, 255, ${puff.a.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 255, 255, ${(puff.a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, puff.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  return canvas;
}

function createDioramaStarsCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 512, 256);

  let seed = 20051014;
  const nextRand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 110; i += 1) {
    const x = nextRand() * 512;
    const y = Math.pow(nextRand(), 1.35) * 185;
    const r = 0.65 + nextRand() * 1.15;
    const alpha = (0.35 + nextRand() * 0.6) * (1 - y / 210);
    ctx.fillStyle = `rgba(232, 240, 255, ${clamp(alpha, 0.08, 0.92).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

function createAutumnLeafCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 32, 32);

  // Painterly maple leaf silhouette
  const grad = ctx.createLinearGradient(6, 4, 26, 26);
  grad.addColorStop(0, "#f2b44e");
  grad.addColorStop(0.55, "#d6722a");
  grad.addColorStop(1, "#9a3f1a");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(16, 3);
  ctx.lineTo(19, 10);
  ctx.lineTo(27, 9);
  ctx.lineTo(22, 16);
  ctx.lineTo(26, 22);
  ctx.lineTo(18, 21);
  ctx.lineTo(16, 26);
  ctx.lineTo(14, 21);
  ctx.lineTo(6, 22);
  ctx.lineTo(10, 16);
  ctx.lineTo(5, 9);
  ctx.lineTo(13, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#5c2b12";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(16, 24);
  ctx.lineTo(16, 30);
  ctx.stroke();

  return canvas;
}

function createGodRayCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 256, 512);

  const imgData = ctx.createImageData(256, 512);
  const data = imgData.data;
  for (let y = 0; y < 512; y += 1) {
    const v = y / 511;
    const vFadeIn = clamp(v / 0.14, 0, 1);
    const vFadeOut = Math.pow(Math.max(0, 1 - v), 1.32);
    const halfWidth = 0.18 + v * 0.28;
    for (let x = 0; x < 256; x += 1) {
      const u = x / 255 - 0.5;
      const dist = Math.abs(u) / halfWidth;
      if (dist >= 1) continue;
      const edge = Math.cos(dist * Math.PI * 0.5);
      // Subtle internal light streaks
      const streak = 0.82 + 0.18 * Math.sin(u * 26.0);
      const alpha = edge * edge * vFadeIn * vFadeOut * streak * 0.55;
      const idx = (y * 256 + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 246;
      data[idx + 2] = 224;
      data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function createDepthMistRibbonCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 512, 256);

  const wisps: readonly {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    a: number;
  }[] = [
    { cx: 64, cy: 132, rx: 126, ry: 54, a: 0.28 },
    { cx: 176, cy: 118, rx: 148, ry: 60, a: 0.24 },
    { cx: 292, cy: 142, rx: 138, ry: 56, a: 0.27 },
    { cx: 416, cy: 126, rx: 144, ry: 58, a: 0.25 },
    { cx: 124, cy: 156, rx: 118, ry: 44, a: 0.2 },
    { cx: 356, cy: 162, rx: 128, ry: 46, a: 0.21 },
  ];

  // Tile horizontally across [-512, 0, +512] so mist ribbon scrolls seamlessly
  for (const w of wisps) {
    for (const ox of [-512, 0, 512]) {
      ctx.save();
      ctx.translate(w.cx + ox, w.cy);
      ctx.scale(1, w.ry / w.rx);
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, w.rx);
      grad.addColorStop(0, `rgba(255, 255, 255, ${w.a.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 255, 255, ${(w.a * 0.42).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, w.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Soft vertical edge feather so ribbon never forms a hard top/bottom line
  ctx.globalCompositeOperation = "destination-in";
  const vMask = ctx.createLinearGradient(0, 0, 0, 256);
  vMask.addColorStop(0, "rgba(255,255,255,0)");
  vMask.addColorStop(0.24, "rgba(255,255,255,0.85)");
  vMask.addColorStop(0.55, "rgba(255,255,255,1)");
  vMask.addColorStop(0.84, "rgba(255,255,255,0.75)");
  vMask.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, 512, 256);
  ctx.globalCompositeOperation = "source-over";
  return canvas;
}

function createRainSplashRingCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 24;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, 48, 24);
  ctx.strokeStyle = "rgba(220, 236, 255, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(24, 12, 18, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 248, 235, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(24, 12, 11, 4.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}

function paintDioramaSkyCanvas(
  canvas: HTMLCanvasElement,
  topHex: string,
  midHex: string,
  horizonHex: string,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.54, midHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export class WorldStageScene extends Phaser.Scene {
  private readonly callbacks: StageSceneCallbacks;
  private isSceneReady = false;
  private isDestroyed = false;
  private state: StageSceneStateInput;
  private currentComposition: ResolvedViewComposition | null = null;
  private loadGeneration = 0;
  private inFlightStructuralSig: string | null = null;
  private renderedStructuralSig: string | null = null;
  private activePhysicsViewId: string | null = null;

  private stageBounds: StageBounds = {
    width: 1600,
    height: 900,
    centerX: 720,
    centerY: 450,
  };

  // Multi-layer stage stack
  private shellImage: Phaser.GameObjects.Image | null = null;
  private windowTintImage: Phaser.GameObjects.Image | null = null;
  private shellEmissiveImage: Phaser.GameObjects.Image | null = null;
  private blindsImage: Phaser.GameObjects.Image | null = null;
  private blindsSlitImage: Phaser.GameObjects.Image | null = null;
  private foregroundSliceImage: Phaser.GameObjects.Image | null = null;
  private foregroundParallaxBoost = 1;

  // Dynamic lights, practical emitters, animated spritesheet FX, hotspots
  private managedLights: ManagedLightEntry[] = [];
  private sunFillLight: Phaser.GameObjects.Light | null = null;
  private managedEmitters: ManagedEmitterEntry[] = [];
  private managedFxSprites: ManagedFxSpriteEntry[] = [];
  private hotspotZones: Phaser.GameObjects.Zone[] = [];

  // Unified GLSL weather/sway/sky/bloom shaders, per-lamp volumetric lights & true-RGBA foreground props
  private weatherFilterSupported = false;
  private foliageSwaySupported = false;
  private skyDomeSupported = false;
  private opticalBloomSupported = false;
  private windowRainGlassSupported = false;
  private weatherController: AwayWorldWeatherController | null = null;
  private skyDomeController: AwaySkyDomeController | null = null;
  private opticalBloomController: AwayOpticalBloomController | null = null;
  private windowRainGlassController: AwayWindowRainGlassController | null = null;
  private activeWindowPortal: WindowPortalDefinition | null = null;
  private lastParticlePortalSig = "";
  private currentAtmosphereUniforms: ResolvedAtmosphereUniforms | null = null;
  private weatherTimeSec = 0;
  private smoothedRainIntensity = 0;
  private targetRainIntensity = 0;
  private rainInitialized = false;
  private currentShaderLamps: PackedShaderLamp[] = [];
  private managedAtmosphereLamps: ManagedAtmosphereLampEntry[] = [];
  private managedForegroundProps: ManagedForegroundRgbaEntry[] = [];

  // 9-Plane Multi-Layer 2.5D PBR Diorama (GLSL sky dome, far Cascade horizon, depth mist, flora/lamps, shadows, god rays)
  private currentDiorama: SceneDioramaDefinition | null = null;
  private currentSkyAtmo: DioramaSkyAtmosphere | null = null;
  private dioramaSkyCanvas: HTMLCanvasElement | null = null;
  private dioramaSkySignature = "";
  private dioramaSkyImage: Phaser.GameObjects.Image | null = null;
  private dioramaStarsImage: Phaser.GameObjects.Image | null = null;
  private dioramaCloudSprite: Phaser.GameObjects.TileSprite | null = null;
  private dioramaHorizonImage: Phaser.GameObjects.Image | null = null;
  private dioramaHorizonAspect = 16 / 9;
  private dioramaHorizonFilter: AwayFoliageSwayController | null = null;
  private managedMistRibbons: ManagedMistRibbonEntry[] = [];
  private managedDioramaProps: ManagedDioramaPropEntry[] = [];
  private managedGodRays: ManagedGodRayEntry[] = [];
  private mipmapTrackedKeys = new Set<string>();
  private lastMipmapState = true;

  // Rapier2D physics-driven hanging props
  private readonly rapierPhysics = new SceneRapierPhysics();
  private rapierGraphics: Phaser.GameObjects.Graphics | null = null;

  // Atmospheric particles
  private dustParticles: Phaser.GameObjects.Particles.ParticleEmitter | null =
    null;
  private rainParticles: Phaser.GameObjects.Particles.ParticleEmitter | null =
    null;
  private rainSplashParticles: Phaser.GameObjects.Particles.ParticleEmitter | null =
    null;
  private autumnLeafParticles: Phaser.GameObjects.Particles.ParticleEmitter | null =
    null;

  // Camera filters
  private colorMatrixFilter: Phaser.Filters.ColorMatrix | null = null;
  private vignetteFilter: Phaser.Filters.Vignette | null = null;

  // Camera smooth focus & pointer parallax
  private pointerNx = 0;
  private pointerNy = 0;
  private currentPointerNx = 0;
  private currentPointerNy = 0;
  private currentZoom = 1;
  private targetZoom = 1;
  private currentFocusX = 0.5;
  private currentFocusY = 0.5;
  private targetFocusX = 0.5;
  private targetFocusY = 0.5;

  // Smooth 60fps time-of-day circular interpolation (prevents abrupt phase snaps)
  private displayMinuteOfDay: number | null = null;
  private targetMinuteOfDay = 19 * 60 + 42;
  private activeRenderedViewId: string | null = null;

  constructor(
    callbacks: StageSceneCallbacks,
    initialState?: Partial<StageSceneStateInput>,
  ) {
    super({ key: "AwayWorldStageScene" });
    this.callbacks = callbacks;
    this.state = {
      mode: initialState?.mode ?? "2_5d",
      place: initialState?.place ?? null,
      viewId: initialState?.viewId ?? null,
      assets: initialState?.assets ?? new Map(),
      environment: initialState?.environment ?? {
        minuteOfDay: 19 * 60 + 42,
        weather: "light_rain",
        mutableProps: createInitialMutableProps(),
        reducedMotion: false,
      },
      inputBlocked: initialState?.inputBlocked ?? false,
    };
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x0c0b10);
    this.input.mouse?.disableContextMenu();
    this.lights.enable();
    this.lights.setAmbientColor(0x8e8a82);

    this.weatherFilterSupported = registerAwayWorldWeatherFilter(this);
    this.foliageSwaySupported = registerAwayFoliageSwayFilter(this);
    this.skyDomeSupported = registerAwaySkyDomeFilter(this);
    this.opticalBloomSupported = registerAwayOpticalBloomFilter(this);
    this.windowRainGlassSupported = registerAwayWindowRainGlassFilter(this);
    this.registerProceduralTextures();
    this.setupCameraFilters();
    this.setupParticles();
    this.setupBackgroundClickHandler();

    this.rapierGraphics = this.add.graphics();
    this.rapierGraphics.setDepth(18);

    this.recomputeStageBounds(this.scale.width, this.scale.height);
    this.scale.on("resize", this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.isDestroyed = true;
      this.isSceneReady = false;
      this.loadGeneration += 1;
      this.scale.off("resize", this.handleResize, this);
      this.rapierPhysics.dispose();
    });

    this.isSceneReady = true;
    this.callbacks.onReady();
    void this.syncSceneState();
  }

  public applyState(nextState: StageSceneStateInput): void {
    this.state = nextState;
    if (!this.isSceneReady) {
      return;
    }
    void this.syncSceneState();
  }

  public setPointerNormalized(nx: number, ny: number): void {
    this.pointerNx = clamp(nx, -1, 1);
    this.pointerNy = clamp(ny, -1, 1);
  }

  public update(time: number, delta: number): void {
    if (!this.isSceneReady) {
      return;
    }

    const dtSec = Math.min(0.05, Math.max(0.001, delta / 1000));
    const reducedMotion = Boolean(this.state.environment.reducedMotion);
    const matConfig = resolveMaterialConfig(this.state.environment);
    const tSec = time / 1000;

    // 0. Smooth 60fps temporal lerp across 24-hour time-of-day transitions
    if (
      this.displayMinuteOfDay !== null &&
      this.renderedStructuralSig !== null &&
      this.inFlightStructuralSig === null
    ) {
      const rawDiff =
        (((this.targetMinuteOfDay - this.displayMinuteOfDay + 720) % 1440) +
          1440) %
          1440 -
        720;
      if (Math.abs(rawDiff) > 0.015) {
        if (reducedMotion || Math.abs(rawDiff) <= 0.04) {
          this.displayMinuteOfDay =
            ((this.targetMinuteOfDay % 1440) + 1440) % 1440;
        } else {
          // Cinematic glide for large preset jumps (>30m), nimble glide for gameplay clock ticks
          const timeLerpRate = Math.abs(rawDiff) > 30 ? 3.0 : 5.5;
          const step = rawDiff * (1 - Math.exp(-timeLerpRate * dtSec));
          this.displayMinuteOfDay =
            (((this.displayMinuteOfDay + step) % 1440) + 1440) % 1440;
        }
        this.applyLiveTimeOfDayFrame(this.displayMinuteOfDay);
      }
    }

    // 1. Subtle practical fixture flicker (CRT phosphor hum, candle & fluorescent buzz)
    for (let i = 0; i < this.managedLights.length; i += 1) {
      const entry = this.managedLights[i];
      if (!entry || entry.flickerMode === "none" || reducedMotion) continue;
      const wave =
        entry.flickerMode === "crt_hum"
          ? Math.sin(tSec * entry.flickerSpeedHz * Math.PI * 2) * 0.55 +
            Math.sin(tSec * entry.flickerSpeedHz * 2.13) * 0.45
          : Math.sin(tSec * entry.flickerSpeedHz * Math.PI * 2);
      entry.light.setIntensity(
        Math.max(0, entry.baseIntensity * (1 + wave * entry.flickerAmplitude)),
      );
    }

    // 2. Smooth camera zoom/focus & gentle height-aware pointer parallax
    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-6.5 * dtSec);
    this.currentZoom += (this.targetZoom - this.currentZoom) * lerpRate;
    this.currentFocusX += (this.targetFocusX - this.currentFocusX) * lerpRate;
    this.currentFocusY += (this.targetFocusY - this.currentFocusY) * lerpRate;

    const parallaxRate = reducedMotion ? 1 : 1 - Math.exp(-5.0 * dtSec);
    const goalPx =
      reducedMotion || !matConfig.enableParallax ? 0 : this.pointerNx;
    const goalPy =
      reducedMotion || !matConfig.enableParallax ? 0 : this.pointerNy;
    this.currentPointerNx += (goalPx - this.currentPointerNx) * parallaxRate;
    this.currentPointerNy += (goalPy - this.currentPointerNy) * parallaxRate;

    this.applyCameraTransform(matConfig);
    this.updateForegroundParallax(matConfig, reducedMotion);
    this.updateWeatherShaderUniforms(dtSec, reducedMotion);
    this.pushWindowRainGlassUniforms();
    this.updateForegroundRgbaProps(tSec, matConfig, reducedMotion);
    this.updateDioramaFrame(dtSec, tSec, matConfig, reducedMotion);

    // 3. Step Rapier2D physics props & render dynamic hanging vines/curtains/charms
    this.renderRapierProps(dtSec, reducedMotion, matConfig);
  }

  private registerProceduralTextures(): void {
    if (!this.textures.exists("away_procedural_blinds")) {
      const blindsTex = this.textures.addCanvas(
        "away_procedural_blinds",
        createProceduralVenetianBlindsCanvas(),
      );
      blindsTex?.setDataSource(createProceduralVenetianBlindsNormalCanvas());
    }

    if (!this.textures.exists("away_procedural_blinds_slits")) {
      this.textures.addCanvas(
        "away_procedural_blinds_slits",
        createProceduralVenetianSlitGlowCanvas(),
      );
    }

    const emitterKinds: readonly PracticalEmitterKind[] = [
      "ceiling_dome",
      "crt_screen",
      "lamp_cone",
      "clock_led",
      "window_sunbeam",
      "door_sunbeam",
    ];
    for (const kind of emitterKinds) {
      const key = `away_emitter_${kind}`;
      if (!this.textures.exists(key)) {
        this.textures.addCanvas(key, createProceduralEmitterCanvas(kind));
      }
    }

    // Register procedural 8-frame spritesheets & looping Phaser animations
    for (const fxKind of FX_KINDS) {
      const key = `away_fx_${fxKind}`;
      if (!this.textures.exists(key)) {
        const sheetCanvas = createFxSpritesheetCanvas(fxKind, 8, 128);
        const tex = this.textures.addCanvas(key, sheetCanvas);
        if (tex) {
          for (let frame = 0; frame < 8; frame += 1) {
            tex.add(frame, 0, frame * 128, 0, 128, 128);
          }
        }
      }
      const animKey = `anim_${key}`;
      if (!this.anims.exists(animKey)) {
        const frameRate =
          fxKind === "candle_flame"
            ? 10
            : fxKind === "window_rain_glint"
              ? 12
              : fxKind === "neon_sign"
                ? 7
                : 6;
        this.anims.create({
          key: animKey,
          frames: Array.from({ length: 8 }, (_, i) => ({ key, frame: i })),
          frameRate,
          repeat: -1,
        });
      }
    }

    if (!this.textures.exists("away_particle_mote")) {
      this.textures.addCanvas("away_particle_mote", createParticleMoteCanvas());
    }
    if (!this.textures.exists("away_particle_rain")) {
      this.textures.addCanvas("away_particle_rain", createParticleRainCanvas());
    }
    if (!this.textures.exists("away_lamp_halo")) {
      this.textures.addCanvas("away_lamp_halo", createLampHaloCanvas());
    }
    if (!this.textures.exists("away_lamp_mist_cone")) {
      this.textures.addCanvas(
        "away_lamp_mist_cone",
        createLampMistConeCanvas(),
      );
    }
    if (!this.textures.exists("away_contact_shadow")) {
      this.textures.addCanvas(
        "away_contact_shadow",
        createContactShadowCanvas(),
      );
    }
    if (!this.textures.exists("away_cast_shadow")) {
      this.textures.addCanvas("away_cast_shadow", createCastShadowCanvas());
    }
    if (!this.textures.exists("away_diorama_clouds")) {
      this.textures.addCanvas(
        "away_diorama_clouds",
        createDioramaCloudsCanvas(),
      );
    }
    if (!this.textures.exists("away_diorama_stars")) {
      this.textures.addCanvas(
        "away_diorama_stars",
        createDioramaStarsCanvas(),
      );
    }
    if (!this.textures.exists("away_autumn_leaf")) {
      this.textures.addCanvas("away_autumn_leaf", createAutumnLeafCanvas());
    }
    if (!this.textures.exists("away_god_ray")) {
      this.textures.addCanvas("away_god_ray", createGodRayCanvas());
    }
    if (!this.textures.exists("away_depth_mist_ribbon")) {
      this.textures.addCanvas(
        "away_depth_mist_ribbon",
        createDepthMistRibbonCanvas(),
      );
    }
    if (!this.textures.exists("away_rain_splash_ring")) {
      this.textures.addCanvas(
        "away_rain_splash_ring",
        createRainSplashRingCanvas(),
      );
    }
    if (!this.textures.exists("away_diorama_sky_live")) {
      const skyCanvas = document.createElement("canvas");
      skyCanvas.width = 64;
      skyCanvas.height = 512;
      paintDioramaSkyCanvas(skyCanvas, "#4f6882", "#8aa0b4", "#c9d2d8");
      this.dioramaSkyCanvas = skyCanvas;
      this.textures.addCanvas("away_diorama_sky_live", skyCanvas);
    }
  }

  private setupCameraFilters(): void {
    const external = this.cameras.main.filters.external;
    if (this.windowRainGlassSupported) {
      this.windowRainGlassController = new AwayWindowRainGlassController(
        this.cameras.main,
      );
      external.add(this.windowRainGlassController);
    }
    this.colorMatrixFilter = external.addColorMatrix();
    if (this.opticalBloomSupported) {
      this.opticalBloomController = new AwayOpticalBloomController(
        this.cameras.main,
      );
      external.add(this.opticalBloomController);
    }
    this.vignetteFilter = external.addVignette(0.5, 0.5, 0.85, 0.24, 0x060812);
  }

  private setupParticles(): void {
    this.dustParticles = this.add.particles(0, 0, "away_particle_mote", {
      x: { min: 0, max: this.scale.width || 1440 },
      y: { min: 0, max: this.scale.height || 900 },
      lifespan: { min: 4500, max: 8500 },
      speedX: { min: -12, max: 8 },
      speedY: { min: -7, max: 11 },
      scale: { start: 0.22, end: 0.08 },
      alpha: { start: 0.0, end: 0.28, ease: "Sine.easeInOut" },
      blendMode: Phaser.BlendModes.ADD,
      frequency: 260,
      quantity: 1,
      maxParticles: 24,
      emitting: false,
    });
    this.dustParticles.setDepth(30);

    this.rainParticles = this.add.particles(0, 0, "away_particle_rain", {
      x: { min: -120, max: (this.scale.width || 1440) + 120 },
      y: -30,
      lifespan: 1100,
      speedX: { min: -95, max: -65 },
      speedY: { min: 680, max: 860 },
      angle: 8,
      scaleY: { min: 0.85, max: 1.35 },
      alpha: { start: 0.34, end: 0.04 },
      frequency: 26,
      quantity: 2,
      maxParticles: 70,
      emitting: false,
    });
    this.rainParticles.setDepth(32);

    this.rainSplashParticles = this.add.particles(
      0,
      0,
      "away_rain_splash_ring",
      {
        x: { min: 40, max: Math.max(320, (this.scale.width || 1440) - 40) },
        y: {
          min: Math.round((this.scale.height || 900) * 0.72),
          max: Math.round((this.scale.height || 900) * 0.96),
        },
        lifespan: { min: 380, max: 620 },
        scale: { start: 0.22, end: 1.15 },
        alpha: { start: 0.55, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        frequency: 110,
        quantity: 1,
        maxParticles: 24,
        emitting: false,
      },
    );
    this.rainSplashParticles.setDepth(15);

    this.autumnLeafParticles = this.add.particles(0, 0, "away_autumn_leaf", {
      x: { min: -80, max: (this.scale.width || 1440) + 80 },
      y: -24,
      lifespan: { min: 7600, max: 12200 },
      speedX: { min: -38, max: -12 },
      speedY: { min: 46, max: 94 },
      rotate: { min: -210, max: 210 },
      scale: { min: 0.42, max: 0.82 },
      alpha: { start: 0.9, end: 0.08 },
      tint: [0xd97a2e, 0xe8a43c, 0xc45828, 0xd48b32],
      frequency: 460,
      quantity: 1,
      maxParticles: 22,
      emitting: false,
    });
    this.autumnLeafParticles.setDepth(29);
  }

  private setupBackgroundClickHandler(): void {
    this.input.on(
      "pointerdown",
      (
        pointer: Phaser.Input.Pointer,
        currentlyOver: Phaser.GameObjects.GameObject[],
      ) => {
        if (this.state.inputBlocked || currentlyOver.length > 0) {
          return;
        }
        const domEvent = pointer.event as MouseEvent | undefined;
        this.callbacks.onInteraction({
          kind: "background_click",
          placeId: this.state.place?.placeId ?? null,
          viewId: this.resolveActiveView()?.viewId ?? null,
          hotspotId: null,
          targetId: null,
          clientX: domEvent?.clientX ?? pointer.x,
          clientY: domEvent?.clientY ?? pointer.y,
        });
      },
    );
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.recomputeStageBounds(gameSize.width, gameSize.height);
    this.lastParticlePortalSig = "";
    this.configureExteriorParticleZones(this.activeWindowPortal);
    this.layoutAllStageObjects();
    this.applyCameraTransform(resolveMaterialConfig(this.state.environment));
    this.pushWindowRainGlassUniforms();
  }

  private recomputeStageBounds(viewportW: number, viewportH: number): void {
    const w = Math.max(320, viewportW);
    const h = Math.max(240, viewportH);
    const viewAspect = w / h;

    let stageWidth: number;
    let stageHeight: number;
    if (viewAspect >= STAGE_ASPECT) {
      stageWidth = w;
      stageHeight = w / STAGE_ASPECT;
    } else {
      stageHeight = h;
      stageWidth = h * STAGE_ASPECT;
    }

    const overscan = 1.032;
    this.stageBounds = {
      width: stageWidth * overscan,
      height: stageHeight * overscan,
      centerX: w / 2,
      centerY: h / 2,
    };
  }

  private normToStageX(nx: number): number {
    return this.stageBounds.centerX + (nx - 0.5) * this.stageBounds.width;
  }

  private normToStageY(ny: number): number {
    return this.stageBounds.centerY + (ny - 0.5) * this.stageBounds.height;
  }

  private resolveActiveView(): ViewDescriptor | null {
    const place = this.state.place;
    if (!place || place.views.length === 0) {
      return null;
    }
    const targetId = this.state.viewId ?? place.defaultViewId;
    return (
      place.views.find((v) => v.viewId === targetId) ?? place.views[0] ?? null
    );
  }

  private computeStructuralSignature(
    viewId: string,
    composition: ResolvedViewComposition,
    matConfig: SurfaceMaterialConfig,
  ): string {
    const effectiveNormal = matConfig.enableNormalMaps
      ? clamp(composition.shellNormalStrength * matConfig.normalStrength, 0, 2.2)
      : 0;
    const effectiveAo = matConfig.enableAmbientOcclusion
      ? clamp(composition.shellAoStrength * matConfig.aoStrength, 0, 1.0)
      : 0;
    const effectiveHeight = clamp(matConfig.heightScale, 0, 1.5);
    return [
      viewId,
      composition.shellAssetId,
      composition.shellGeometryProfile,
      composition.shellEmissiveProfile,
      Math.round(effectiveNormal * 10),
      Math.round(effectiveAo * 10),
      Math.round(effectiveHeight * 10),
      matConfig.enableNormalMaps ? 1 : 0,
      matConfig.enableAmbientOcclusion ? 1 : 0,
      matConfig.enableSkyLayer ? 1 : 0,
      matConfig.enableSkyDomeShader ? 1 : 0,
      matConfig.enableFarHorizon ? 1 : 0,
      matConfig.enableFloraLayers ? 1 : 0,
      matConfig.enableStandaloneLamps ? 1 : 0,
      matConfig.enableForegroundBoughs ? 1 : 0,
      matConfig.enableContactShadows ? 1 : 0,
      matConfig.enableSunCastShadows ? 1 : 0,
      matConfig.enableMipmapsAndLod ? 1 : 0,
      matConfig.enablePhysicsProps ? 1 : 0,
      matConfig.enableLivingWindows ? 1 : 0,
    ].join("|");
  }

  private async syncSceneState(): Promise<void> {
    const activeView = this.resolveActiveView();
    if (!activeView) {
      this.inFlightStructuralSig = null;
      this.renderedStructuralSig = null;
      this.clearStageVisuals();
      return;
    }

    const env = this.state.environment;
    const matConfig = resolveMaterialConfig(env);
    this.targetMinuteOfDay = env.minuteOfDay;
    const isSameView = activeView.viewId === this.activeRenderedViewId;
    if (
      !isSameView ||
      this.displayMinuteOfDay === null ||
      Boolean(env.reducedMotion)
    ) {
      this.displayMinuteOfDay = env.minuteOfDay;
    }
    const effectiveMinute = this.displayMinuteOfDay;

    const composition = resolveViewLayerComposition({
      viewId: activeView.viewId,
      minuteOfDay: effectiveMinute,
      weather: env.weather,
      mutableProps: env.mutableProps,
    });
    this.currentComposition = composition;

    const rawDioramaForView = getSceneDiorama(activeView.viewId);
    const activePortal = matConfig.enableLivingWindows
      ? (rawDioramaForView?.windowPortal ?? null)
      : null;
    this.activeWindowPortal = activePortal;

    const modeZoomBoost =
      this.state.mode === "2d_vn"
        ? 1.0
        : this.state.mode === "isometric_3d"
          ? 1.04
          : this.state.mode === "full_3d"
            ? 1.06
            : 1.0;
    if (env.windowGazeActive && activePortal) {
      this.targetZoom = activePortal.gazeCamera.zoom;
      this.targetFocusX = activePortal.gazeCamera.focusX;
      this.targetFocusY = activePortal.gazeCamera.focusY;
    } else {
      this.targetZoom = composition.camera.zoom * modeZoomBoost;
      this.targetFocusX = composition.camera.x;
      this.targetFocusY = composition.camera.y;
    }

    const structuralSig = this.computeStructuralSignature(
      activeView.viewId,
      composition,
      matConfig,
    );

    // 1. If the exact same structural build is already loading, NEVER cancel it on a clock tick!
    // When it finishes, it will automatically read the latest environment state.
    if (this.inFlightStructuralSig === structuralSig) {
      return;
    }

    // 2. Fast live environment update (clock tick / weather / slider drag) when the scene is already built:
    // skip all async asset decoding & PBR synthesis (zero cancel-thrashing, < 1ms).
    if (
      this.renderedStructuralSig === structuralSig &&
      this.inFlightStructuralSig === null
    ) {
      const generation = this.loadGeneration;
      this.syncLiveShellOverlays(composition, env, matConfig, effectiveMinute);
      this.syncBlinds(composition);
      this.syncLighting(composition);
      this.syncPracticalEmitters(composition, matConfig);
      this.syncSpritesheetFx(activeView.viewId, env, matConfig);
      this.syncCameraGrading(composition, env.weather, effectiveMinute);
      this.syncAtmosphericParticles(composition, env);
      await this.syncAtmosphereAndForeground(
        activeView.viewId,
        composition,
        env,
        matConfig,
        generation,
        true,
        effectiveMinute,
      );
      if (
        generation === this.loadGeneration &&
        !this.isDestroyed &&
        this.isSceneReady
      ) {
        this.layoutAllStageObjects();
        this.callbacks.onViewRendered?.(activeView.viewId);
      }
      return;
    }

    // 3. New structural load: preload ALL assets (shell + foreground props + horizon + diorama props)
    // in ONE parallel batch before mutating visible stage layers, so the player never sees a partial scene!
    this.inFlightStructuralSig = structuralSig;
    const generation = ++this.loadGeneration;

    const shellEntry =
      this.state.assets.get(composition.shellAssetId) ??
      this.state.assets.get(activeView.backdropAssetId);

    const effectiveNormal = matConfig.enableNormalMaps
      ? clamp(composition.shellNormalStrength * matConfig.normalStrength, 0, 2.2)
      : 0;
    const effectiveAo = matConfig.enableAmbientOcclusion
      ? clamp(composition.shellAoStrength * matConfig.aoStrength, 0, 1.0)
      : 0;
    const effectiveHeight = clamp(matConfig.heightScale, 0, 1.5);

    const shellCacheKey = `phaser_shell_${composition.shellAssetId}_${composition.shellGeometryProfile}_${composition.shellEmissiveProfile}_n${Math.round(effectiveNormal * 10)}_a${Math.round(effectiveAo * 10)}_h${Math.round(effectiveHeight * 10)}_p${activePortal ? 1 : 0}`;

    // Kick off ALL async image decodes & PBR builds in parallel!
    const shellPromise: Promise<CanvasSurfaceBundle | null> = shellEntry?.url
      ? buildCanvasSurfaceBundle({
          cacheKey: shellCacheKey,
          albedoUrl: shellEntry.url,
          cutoutBackground: false,
          geometryProfile: composition.shellGeometryProfile,
          emissiveProfile: composition.shellEmissiveProfile,
          windowPortal: activePortal ?? undefined,
          normalStrength: effectiveNormal,
          aoStrength: effectiveAo,
          heightScale: effectiveHeight,
          maxResolution: 1024,
        }).catch(() => null)
      : Promise.resolve(null);

    const atmosphereProfile = resolveSceneAtmosphereProfile(activeView.viewId);
    const activeFgDefs = atmosphereProfile.foregroundProps.filter((propDef) =>
      propDef.attachedLantern
        ? matConfig.enableStandaloneLamps
        : matConfig.enableForegroundBoughs,
    );
    const fgPromise = Promise.all(
      activeFgDefs.map(async (propDef) => {
        const assetUrl = FOREGROUND_RGBA_ASSETS[propDef.assetId];
        if (!assetUrl) return null;
        const texKey = `phaser_fg_rgba_${propDef.assetId}`;
        try {
          const bundle = await buildCanvasSurfaceBundle({
            cacheKey: texKey,
            albedoUrl: assetUrl,
            cutoutBackground: false,
            geometryProfile: "none",
            emissiveProfile: "none",
            normalStrength: 0.45,
            aoStrength: 0,
            heightScale: 0.32,
            maxResolution: 640,
          });
          return { propDef, texKey, bundle };
        } catch {
          return null;
        }
      }),
    );

    const diorama =
      rawDioramaForView &&
      (!rawDioramaForView.windowPortal || matConfig.enableLivingWindows)
        ? rawDioramaForView
        : null;
    const horizonPromise =
      diorama?.farHorizon && matConfig.enableFarHorizon
        ? (() => {
            const hDef = diorama.farHorizon;
            const horizonUrl = DIORAMA_HORIZON_RGBA_ASSETS[hDef.assetId];
            if (!horizonUrl) return Promise.resolve(null);
            const horizonTexKey = `phaser_horizon_${hDef.assetId}`;
            return loadDiffuseCanvasOnly(horizonTexKey, horizonUrl, 1024)
              .then((res) => ({ texKey: horizonTexKey, ...res }))
              .catch(() => null);
          })()
        : Promise.resolve(null);

    const dioramaPropPreloadPromise = diorama
      ? (() => {
          const isPropGroupEnabled = (def: DioramaPropPlacement): boolean => {
            if (def.group === "back_flora" || def.group === "mid_flora") {
              return matConfig.enableFloraLayers;
            }
            if (def.group === "courtyard_lamps") {
              return matConfig.enableStandaloneLamps;
            }
            return matConfig.enableForegroundBoughs;
          };
          const activeProps = diorama.props.filter(isPropGroupEnabled);
          const propNormal = matConfig.enableNormalMaps
            ? clamp(matConfig.normalStrength, 0.1, 2.2)
            : 0;
          const propAo = matConfig.enableAmbientOcclusion
            ? clamp(matConfig.aoStrength, 0, 1.0)
            : 0;
          const propHeight = clamp(matConfig.heightScale, 0, 1.5);
          const uniqueSpecs = new Map<
            string,
            {
              readonly assetUrl: string;
              readonly pbrProfile: DioramaPropPlacement["pbrProfile"];
              readonly maxResolution: number;
            }
          >();
          for (const def of activeProps) {
            const assetUrl = DIORAMA_PROP_RGBA_ASSETS[def.assetId];
            if (!assetUrl) continue;
            const optMetrics = resolveDioramaPropOpticalMetrics({
              group: def.group,
              depth: def.depth,
              weather: env.weather,
              enableMipmapsAndLod: matConfig.enableMipmapsAndLod,
              enableDepthOfField: matConfig.enableDepthOfField,
              dofStrength: matConfig.dofStrength,
              aerialHazeStrength: matConfig.aerialHazeStrength,
            });
            const texKey = `phaser_diorama_${def.assetId}_${def.pbrProfile}_lod${optMetrics.lodMaxResolution}_n${Math.round(propNormal * 10)}_a${Math.round(propAo * 10)}_h${Math.round(propHeight * 10)}`;
            if (!uniqueSpecs.has(texKey)) {
              uniqueSpecs.set(texKey, {
                assetUrl,
                pbrProfile: def.pbrProfile,
                maxResolution: optMetrics.lodMaxResolution,
              });
            }
          }
          return Promise.all(
            Array.from(uniqueSpecs.entries()).map(([texKey, spec]) =>
              buildDioramaPropPbrBundle({
                cacheKey: texKey,
                albedoUrl: spec.assetUrl,
                pbrProfile: spec.pbrProfile,
                normalStrength: propNormal,
                aoStrength: propAo,
                heightScale: propHeight,
                maxResolution: spec.maxResolution,
              }).catch(() => null),
            ),
          );
        })()
      : Promise.resolve([]);

    const [shellBundle] = await Promise.all([
      shellPromise,
      fgPromise,
      horizonPromise,
      dioramaPropPreloadPromise,
    ]);

    if (
      generation !== this.loadGeneration ||
      this.isDestroyed ||
      !this.isSceneReady ||
      !this.textures?.game
    ) {
      if (this.inFlightStructuralSig === structuralSig) {
        this.inFlightStructuralSig = null;
      }
      return;
    }

    // Re-read the freshest environment state (in case clock ticked while preloading)
    const latestEnv = this.state.environment;
    const latestMatConfig = resolveMaterialConfig(latestEnv);
    this.targetMinuteOfDay = latestEnv.minuteOfDay;
    this.displayMinuteOfDay = latestEnv.minuteOfDay;
    this.activeRenderedViewId = activeView.viewId;
    const latestComposition = resolveViewLayerComposition({
      viewId: activeView.viewId,
      minuteOfDay: latestEnv.minuteOfDay,
      weather: latestEnv.weather,
      mutableProps: latestEnv.mutableProps,
    });
    this.currentComposition = latestComposition;

    if (shellBundle) {
      this.applyShellBundle(
        shellCacheKey,
        shellBundle,
        latestComposition,
        activeView.viewId,
        latestMatConfig,
      );
    }

    this.syncBlinds(latestComposition);
    this.syncLighting(latestComposition);
    this.syncPracticalEmitters(latestComposition, latestMatConfig);
    this.syncSpritesheetFx(activeView.viewId, latestEnv, latestMatConfig);
    this.syncRapierPhysicsForView(activeView.viewId, latestMatConfig);
    this.syncCameraGrading(
      latestComposition,
      latestEnv.weather,
      latestEnv.minuteOfDay,
    );
    this.syncAtmosphericParticles(latestComposition, latestEnv);
    this.syncHotspotZones(activeView);
    await this.syncAtmosphereAndForeground(
      activeView.viewId,
      latestComposition,
      latestEnv,
      latestMatConfig,
      generation,
      false,
      latestEnv.minuteOfDay,
    );
    if (
      generation !== this.loadGeneration ||
      this.isDestroyed ||
      !this.isSceneReady
    ) {
      if (this.inFlightStructuralSig === structuralSig) {
        this.inFlightStructuralSig = null;
      }
      return;
    }
    this.layoutAllStageObjects();

    this.inFlightStructuralSig = null;
    this.renderedStructuralSig = structuralSig;

    // Wait 2 animation frames so WebGL2 finishes uploading all textures & painting 1 complete frame
    // before signaling React to lift the loading screen curtain.
    const targetViewId = activeView.viewId;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (
          !this.isDestroyed &&
          this.isSceneReady &&
          generation === this.loadGeneration
        ) {
          this.callbacks.onViewRendered?.(targetViewId);
        }
      });
    });
  }

  private syncLiveShellOverlays(
    composition: ResolvedViewComposition,
    env: SceneEnvironmentInput,
    matConfig: SurfaceMaterialConfig,
    minuteOfDay = env.minuteOfDay,
  ): void {
    const pw = composition.dayPhase.phaseWeights;
    const weather = env.weather;
    const closed = composition.blindsClosed;

    if (this.windowTintImage) {
      if (this.activeWindowPortal) {
        this.windowTintImage.setVisible(false);
      } else {
        const isExteriorSky =
          composition.shellGeometryProfile === "neighborhood_street" ||
          composition.shellGeometryProfile === "maple_bus_stop" ||
          composition.shellGeometryProfile === "genkan_hallway";
        const dayTint =
          weather === "light_rain" || weather === "overcast"
            ? 0x52647a
            : 0x8ec8ff;
        const dayAlpha =
          weather === "light_rain"
            ? closed
              ? 0.05
              : 0.22
            : weather === "overcast"
              ? closed
                ? 0.05
                : 0.14
              : closed
                ? 0.0
                : isExteriorSky
                  ? 0.22
                  : 0.18;
        const dawnAlpha = closed ? 0.08 : isExteriorSky ? 0.3 : 0.24;
        const sunsetAlpha = closed ? 0.08 : isExteriorSky ? 0.42 : 0.36;
        const nightAlpha = closed ? 0.24 : isExteriorSky ? 0.56 : 0.62;

        const blendedTint = blendPhaseColorInt(
          pw,
          0xffb896,
          dayTint,
          0xff8438,
          0x0c1738,
        );
        const blendedAlpha =
          pw.dawn * dawnAlpha +
          pw.day * dayAlpha +
          pw.sunset * sunsetAlpha +
          pw.night * nightAlpha;

        this.windowTintImage
          .setVisible(blendedAlpha > 0.01)
          .setTint(blendedTint)
          .setAlpha(clamp(blendedAlpha, 0, 0.8));
      }
    }

    if (this.shellEmissiveImage) {
      if (!matConfig.enableEmissiveGlow || matConfig.emissiveIntensity <= 0.01) {
        this.shellEmissiveImage.setVisible(false);
      } else {
        const isDaylightWindow =
          composition.shellEmissiveProfile === "bedroom_window" ||
          composition.shellEmissiveProfile === "classroom_windows" ||
          composition.shellEmissiveProfile === "library_windows";
        const daylightWindowMul = isDaylightWindow ? clamp(1 - pw.night, 0, 1) : 1;
        const isSchoolCourtyard =
          composition.shellEmissiveProfile === "school_courtyard";
        const schoolSky = isSchoolCourtyard
          ? evaluateDioramaSkyAtmosphere(minuteOfDay, weather)
          : null;
        const alpha = schoolSky
          ? clamp(
              schoolSky.windowEmissiveAlpha *
                0.88 *
                matConfig.emissiveIntensity,
              0,
              0.92,
            )
          : clamp(
              composition.shellEmissiveIntensity *
                0.48 *
                matConfig.emissiveIntensity *
                daylightWindowMul,
              0,
              0.68,
            );
        this.shellEmissiveImage
          .setVisible(alpha > 0.01)
          .setTint(hexToInt(composition.shellEmissiveColorHex))
          .setAlpha(alpha);
      }
    }
  }

  private applyTextureMipmaps(key: string, enableMipmaps: boolean): void {
    const renderer = this.sys.game.renderer;
    if (
      !renderer ||
      renderer.type !== Phaser.WEBGL ||
      !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
    ) {
      return;
    }
    const gl = renderer.gl;
    if (!gl || typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext)) {
      return;
    }
    const tex = this.textures.get(key);
    const glTex = tex?.source?.[0]?.glTexture?.webGLTexture;
    if (!glTex) {
      return;
    }
    try {
      gl.bindTexture(gl.TEXTURE_2D, glTex);
      if (enableMipmaps) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    } catch {
      // Safe fallback on restricted WebGL drivers
    }
  }

  private syncAllTrackedMipmaps(enableMipmaps: boolean): void {
    if (this.lastMipmapState === enableMipmaps) {
      return;
    }
    this.lastMipmapState = enableMipmaps;
    for (const key of this.mipmapTrackedKeys) {
      if (this.textures.exists(key)) {
        this.applyTextureMipmaps(key, enableMipmaps);
      }
    }
  }

  private ensureCanvasTexture(
    key: string,
    diffuseCanvas: HTMLCanvasElement,
    normalCanvas?: HTMLCanvasElement,
    trackMipmap = false,
  ): void {
    if (this.isDestroyed || !this.textures?.game) {
      return;
    }
    if (!this.textures.exists(key)) {
      const tex = this.textures.addCanvas(key, diffuseCanvas);
      if (tex && normalCanvas) {
        tex.setDataSource(normalCanvas);
      }
      if (trackMipmap) {
        this.mipmapTrackedKeys.add(key);
        const matConfig = resolveMaterialConfig(this.state.environment);
        this.applyTextureMipmaps(key, matConfig.enableMipmapsAndLod);
      }
    } else if (trackMipmap) {
      this.mipmapTrackedKeys.add(key);
    }
  }

  private applyShellBundle(
    cacheKey: string,
    bundle: CanvasSurfaceBundle,
    composition: ResolvedViewComposition,
    viewId: string,
    matConfig: SurfaceMaterialConfig,
  ): void {
    this.ensureCanvasTexture(
      cacheKey,
      bundle.diffuseCanvas,
      bundle.normalCanvas,
      true,
    );
    this.syncAllTrackedMipmaps(matConfig.enableMipmapsAndLod);

    if (!this.shellImage) {
      this.shellImage = this.add.image(
        this.stageBounds.centerX,
        this.stageBounds.centerY,
        cacheKey,
      );
      this.shellImage.setDepth(4);
    } else if (this.shellImage.texture.key !== cacheKey) {
      this.shellImage.setTexture(cacheKey);
    }
    this.shellImage.setLighting(matConfig.enableNormalMaps);
    this.shellImage.setVisible(true);

    // Attach / refresh unified WebGL GLSL atmospheric shader (foliage sway + glass rain + wet road ripples)
    if (this.weatherFilterSupported && this.shellImage) {
      const atmosphereProfile = resolveSceneAtmosphereProfile(viewId);
      const semMaskKey = `${cacheKey}_${atmosphereProfile.viewId}_semmask`;
      if (!this.textures.exists(semMaskKey)) {
        const semMaskCanvas = buildSemanticMaskCanvas(
          semMaskKey,
          bundle.diffuseCanvas,
          atmosphereProfile,
        );
        this.ensureCanvasTexture(semMaskKey, semMaskCanvas);
      }
      if (!this.weatherController) {
        this.shellImage.enableFilters();
        this.weatherController = new AwayWorldWeatherController(
          this.cameras.main,
          semMaskKey,
        );
        this.shellImage.filters?.internal.add(this.weatherController);
      } else {
        this.weatherController.setMaskTexture(semMaskKey);
      }
    }

    // Bind crisp pixel-locked window portal glass mask for screen-space rain refraction
    if (this.windowRainGlassController) {
      if (bundle.portalGlassMaskCanvas) {
        const portalMaskKey = `${cacheKey}_portalmask`;
        this.ensureCanvasTexture(portalMaskKey, bundle.portalGlassMaskCanvas);
        this.windowRainGlassController.setMaskTexture(portalMaskKey);
      } else {
        this.windowRainGlassController.enabled = false;
      }
    }

    // Optional foreground occluding slice (e.g., Lantern & Steam Café oak window table)
    const effectsProfile = SCENE_LAYERED_EFFECTS[viewId];
    if (effectsProfile?.foregroundSlice) {
      const fgKey = `${cacheKey}_fg_slice`;
      if (!this.textures.exists(fgKey)) {
        const fgCanvas = buildForegroundOccludingCanvas(
          bundle.diffuseCanvas,
          effectsProfile.foregroundSlice,
        );
        this.ensureCanvasTexture(fgKey, fgCanvas, bundle.normalCanvas);
      }
      if (!this.foregroundSliceImage) {
        this.foregroundSliceImage = this.add.image(
          this.stageBounds.centerX,
          this.stageBounds.centerY,
          fgKey,
        );
        this.foregroundSliceImage.setDepth(21);
      } else if (this.foregroundSliceImage.texture.key !== fgKey) {
        this.foregroundSliceImage.setTexture(fgKey);
      }
      this.foregroundSliceImage.setLighting(matConfig.enableNormalMaps);
      this.foregroundSliceImage.setVisible(true);
      this.foregroundParallaxBoost = effectsProfile.foregroundSlice.parallaxBoost;
    } else if (this.foregroundSliceImage) {
      this.foregroundSliceImage.setVisible(false);
      this.foregroundParallaxBoost = 1;
    }

    // Pixel-locked Exterior Sky / Window Glass Tint
    if (bundle.windowMaskCanvas) {
      const winKey = `${cacheKey}_winmask`;
      this.ensureCanvasTexture(winKey, bundle.windowMaskCanvas);
      if (!this.windowTintImage) {
        this.windowTintImage = this.add.image(
          this.stageBounds.centerX,
          this.stageBounds.centerY,
          winKey,
        );
        this.windowTintImage.setDepth(10);
        this.windowTintImage.setLighting(false);
      } else if (this.windowTintImage.texture.key !== winKey) {
        this.windowTintImage.setTexture(winKey);
      }

    } else if (this.windowTintImage) {
      this.windowTintImage.setVisible(false);
    }

    // Additive semantic emissive layer (lit classroom windows, neon signs, warm indoor panes)
    if (bundle.emissiveCanvas) {
      const emissiveKey = `${cacheKey}_emissive`;
      this.ensureCanvasTexture(emissiveKey, bundle.emissiveCanvas);
      if (!this.shellEmissiveImage) {
        this.shellEmissiveImage = this.add.image(
          this.stageBounds.centerX,
          this.stageBounds.centerY,
          emissiveKey,
        );
        this.shellEmissiveImage.setDepth(5.2);
        this.shellEmissiveImage.setBlendMode(Phaser.BlendModes.ADD);
        this.shellEmissiveImage.setLighting(false);
      } else if (this.shellEmissiveImage.texture.key !== emissiveKey) {
        this.shellEmissiveImage.setTexture(emissiveKey);
      }
    } else if (this.shellEmissiveImage) {
      this.shellEmissiveImage.setVisible(false);
    }

    this.syncLiveShellOverlays(
      composition,
      this.state.environment,
      matConfig,
      this.displayMinuteOfDay ?? this.state.environment.minuteOfDay,
    );
  }

  private syncBlinds(composition: ResolvedViewComposition): void {
    const showBlinds =
      composition.blindsClosed &&
      (composition.shellGeometryProfile === "bedroom_single" ||
        composition.shellGeometryProfile === "motel_room_104");

    if (!showBlinds) {
      if (this.blindsImage) {
        this.blindsImage.setVisible(false);
      }
      if (this.blindsSlitImage) {
        this.blindsSlitImage.setVisible(false);
      }
      return;
    }

    if (!this.blindsImage) {
      this.blindsImage = this.add.image(0, 0, "away_procedural_blinds");
      this.blindsImage.setDepth(16);
      this.blindsImage.setLighting(true);
    }
    this.blindsImage.setVisible(true);

    if (!this.blindsSlitImage) {
      this.blindsSlitImage = this.add.image(
        0,
        0,
        "away_procedural_blinds_slits",
      );
      this.blindsSlitImage.setDepth(17);
      this.blindsSlitImage.setBlendMode(Phaser.BlendModes.ADD);
      this.blindsSlitImage.setLighting(false);
    }

    const pw = composition.dayPhase.phaseWeights;
    const weather = this.state.environment.weather;
    const weatherAtten =
      weather === "light_rain" ? 0.56 : weather === "overcast" ? 0.72 : 1;

    const slitTint = blendPhaseColorInt(pw, 0xffc098, 0xffeec8, 0xffa256, 0x7092cc);
    const slitAlpha =
      pw.dawn * 0.26 * weatherAtten +
      pw.day * 0.34 * weatherAtten +
      pw.sunset * 0.38 * weatherAtten +
      pw.night * 0.14;

    this.blindsSlitImage
      .setVisible(true)
      .setTint(slitTint)
      .setAlpha(clamp(slitAlpha, 0.06, 0.45));
  }

  private computePracticalLightBaseIntensity(
    lightDef: ResolvedSceneLight,
    composition: ResolvedViewComposition,
  ): number {
    if (lightDef.intensity <= 0.005) {
      return 0;
    }
    const tuning = PRACTICAL_LIGHT_TUNING[lightDef.lightId];
    const isCeiling =
      lightDef.lightId === "light_bedroom_ceiling" ||
      lightDef.lightId === "light_hallway_ceiling" ||
      lightDef.lightId === "light_mart_fluorescent" ||
      lightDef.lightId === "light_classroom_fluorescent" ||
      lightDef.lightId === "light_library_ceiling" ||
      lightDef.lightId === "light_cafe_pendants";

    const bedroomCeilingActive = composition.lights.some(
      (l) => l.lightId === "light_bedroom_ceiling" && l.intensity > 0.1,
    );

    let intensityScale = tuning
      ? tuning.intensityScale
      : isCeiling
        ? 0.44
        : lightDef.lightId === "light_bedroom_crt_glow" ||
            lightDef.lightId === "light_library_crt_glow"
          ? 0.68
          : 0.56;

    if (
      lightDef.lightId === "light_bedroom_desk_lamp" &&
      bedroomCeilingActive
    ) {
      intensityScale *= 0.72;
    }

    const maxIntensity = lerpNumber(
      1.04,
      1.24,
      composition.dayPhase.phaseWeights.night,
    );
    return clamp(lightDef.intensity * intensityScale, 0, maxIntensity);
  }

  private syncLighting(composition: ResolvedViewComposition): void {
    this.lights.setAmbientColor(computeAmbientColorInt(composition));

    const { dayPhase } = composition;
    const pw = dayPhase.phaseWeights;
    const sunAnchorX =
      composition.shellGeometryProfile === "bedroom_single" ||
      composition.shellGeometryProfile === "motel_room_104"
        ? 0.48
        : composition.shellGeometryProfile === "school_library"
          ? 0.76
          : composition.shellGeometryProfile === "starlight_cafe"
            ? 0.8
            : composition.shellGeometryProfile === "genkan_hallway"
              ? 0.78
              : composition.shellGeometryProfile === "corner_mart"
                ? 0.84
                : composition.shellGeometryProfile === "school_classroom"
                  ? 0.2
                  : 0.34;
    const sunAnchorY = lerpNumber(0.24, 0.36, clamp(pw.dawn + pw.sunset, 0, 1));

    const nightWeight = pw.night;
    const daySunIntensity = composition.indoor
      ? clamp(dayPhase.sunIntensity * 0.46, 0.1, 0.64)
      : clamp(dayPhase.sunIntensity * 0.54, 0.16, 0.72);
    const nightSunIntensity = composition.indoor
      ? composition.blindsClosed
        ? 0.1
        : 0.24
      : 0.13;
    const sunFillIntensity = lerpNumber(
      daySunIntensity,
      nightSunIntensity,
      nightWeight,
    );

    const daySunColorInt = hexToInt(dayPhase.sunColorHex);
    const sunColorInt = !composition.indoor
      ? lerpColorInt(daySunColorInt, 0x6a84be, nightWeight)
      : daySunColorInt;
    const sunZNormal = !composition.indoor
      ? lerpNumber(0.36, 0.26, nightWeight)
      : 0.36;

    const sunX = this.normToStageX(sunAnchorX);
    const sunY = this.normToStageY(sunAnchorY);
    const sunRadius = this.stageBounds.width * 1.18;

    if (this.sunFillLight) {
      this.sunFillLight.setPosition(sunX, sunY);
      this.sunFillLight.setRadius(sunRadius);
      this.sunFillLight.setColor(sunColorInt);
      this.sunFillLight.setIntensity(sunFillIntensity);
      this.sunFillLight.setZNormal(sunZNormal);
    } else {
      const sunLight = this.lights.addLight(
        sunX,
        sunY,
        sunRadius,
        sunColorInt,
        sunFillIntensity,
      );
      sunLight.setZNormal(sunZNormal);
      this.sunFillLight = sunLight;
    }

    // Update practical lights in-place when light IDs match (zero churn during 60fps time lerp)
    const canReuseLights =
      this.managedLights.length === composition.lights.length &&
      composition.lights.every(
        (def, idx) => this.managedLights[idx]?.id === def.lightId,
      );

    if (canReuseLights) {
      for (let i = 0; i < composition.lights.length; i += 1) {
        const lightDef = composition.lights[i];
        const entry = this.managedLights[i];
        if (!lightDef || !entry) continue;
        const baseIntensity = this.computePracticalLightBaseIntensity(
          lightDef,
          composition,
        );
        entry.baseIntensity = baseIntensity;
        entry.light.setColor(hexToInt(lightDef.colorHex));
        entry.light.setIntensity(baseIntensity);
      }
      return;
    }

    for (const entry of this.managedLights) {
      this.lights.removeLight(entry.light);
    }
    this.managedLights = [];

    for (const lightDef of composition.lights) {
      const entry = this.spawnSceneLight(lightDef, composition);
      this.managedLights.push(entry);
    }
  }

  private spawnSceneLight(
    lightDef: ResolvedSceneLight,
    composition: ResolvedViewComposition,
  ): ManagedLightEntry {
    const tuning = PRACTICAL_LIGHT_TUNING[lightDef.lightId];
    const x = this.normToStageX(lightDef.x);
    const y = this.normToStageY(lightDef.y + (tuning?.yOffsetNorm ?? 0));

    const radius = tuning
      ? this.stageBounds.width * tuning.radiusScale
      : clamp(
          (lightDef.range / 22) * this.stageBounds.width,
          this.stageBounds.width * 0.22,
          this.stageBounds.width * 0.92,
        );

    const isCeiling =
      lightDef.lightId === "light_bedroom_ceiling" ||
      lightDef.lightId === "light_hallway_ceiling" ||
      lightDef.lightId === "light_mart_fluorescent" ||
      lightDef.lightId === "light_classroom_fluorescent" ||
      lightDef.lightId === "light_library_ceiling" ||
      lightDef.lightId === "light_cafe_pendants";

    const baseIntensity = this.computePracticalLightBaseIntensity(
      lightDef,
      composition,
    );

    const light = this.lights.addLight(
      x,
      y,
      radius,
      hexToInt(lightDef.colorHex),
      baseIntensity,
    );

    const zNormal = tuning ? tuning.zNormal : isCeiling ? 0.38 : 0.24;
    light.setZNormal(zNormal);

    if (tuning) {
      light.setCone(tuning.rotation, tuning.innerAngle, tuning.outerAngle);
    }

    return {
      id: lightDef.lightId,
      light,
      baseIntensity,
      flickerMode: lightDef.flicker?.mode ?? "none",
      flickerAmplitude: lightDef.flicker?.amplitude ?? 0,
      flickerSpeedHz: lightDef.flicker?.speedHz ?? 0,
    };
  }

  private syncPracticalEmitters(
    composition: ResolvedViewComposition,
    matConfig: SurfaceMaterialConfig,
  ): void {
    const emissiveEnabled =
      matConfig.enableEmissiveGlow && matConfig.emissiveIntensity > 0.01;

    const canReuseEmitters =
      this.managedEmitters.length === composition.emitters.length &&
      composition.emitters.every(
        (em, idx) => this.managedEmitters[idx]?.emitterId === em.emitterId,
      );

    if (canReuseEmitters) {
      for (let i = 0; i < composition.emitters.length; i += 1) {
        const emitter = composition.emitters[i];
        const entry = this.managedEmitters[i];
        if (!emitter || !entry) continue;
        const alphaScale =
          emitter.kind === "window_sunbeam" || emitter.kind === "door_sunbeam"
            ? 0.62
            : emitter.kind === "lamp_cone"
              ? 0.76
              : 0.88;
        const alpha =
          emissiveEnabled && emitter.visible && emitter.intensity > 0.005
            ? clamp(
                emitter.intensity * alphaScale * matConfig.emissiveIntensity,
                0,
                0.92,
              )
            : 0;
        entry.baseAlpha = alpha;
        entry.image
          .setVisible(alpha > 0.005)
          .setTint(hexToInt(emitter.colorHex))
          .setAlpha(alpha);
      }
      return;
    }

    for (const existing of this.managedEmitters) {
      existing.image.destroy();
    }
    this.managedEmitters = [];

    for (const emitter of composition.emitters) {
      const key = `away_emitter_${emitter.kind}`;
      const image = this.add.image(
        this.normToStageX(emitter.x),
        this.normToStageY(emitter.y),
        key,
      );
      image.setDepth(24);
      image.setBlendMode(Phaser.BlendModes.ADD);
      image.setLighting(false);
      image.setTint(hexToInt(emitter.colorHex));
      image.setRotation(emitter.rotationRad);

      const alphaScale =
        emitter.kind === "window_sunbeam" || emitter.kind === "door_sunbeam"
          ? 0.62
          : emitter.kind === "lamp_cone"
            ? 0.76
            : 0.88;
      const baseAlpha =
        emissiveEnabled && emitter.visible && emitter.intensity > 0.005
          ? clamp(
              emitter.intensity * alphaScale * matConfig.emissiveIntensity,
              0,
              0.92,
            )
          : 0;
      image.setVisible(baseAlpha > 0.005).setAlpha(baseAlpha);

      if (
        emitter.kind === "ceiling_dome" ||
        emitter.kind === "crt_screen" ||
        emitter.kind === "clock_led"
      ) {
        image.enableFilters();
        image.filters?.internal.addGlow(
          hexToInt(emitter.colorHex),
          emitter.kind === "clock_led" ? 1.4 : 1.8,
          0.35,
          1,
          false,
          0.25,
          8,
        );
      }

      this.managedEmitters.push({
        emitterId: emitter.emitterId,
        kind: emitter.kind,
        image,
        baseAlpha,
        xNorm: emitter.x,
        yNorm: emitter.y,
        wNorm: emitter.widthNorm,
        hNorm: emitter.heightNorm,
        rotationRad: emitter.rotationRad,
      });
    }
  }

  private syncSpritesheetFx(
    viewId: string,
    env: SceneEnvironmentInput,
    matConfig: SurfaceMaterialConfig,
  ): void {
    for (const entry of this.managedFxSprites) {
      entry.sprite.destroy();
    }
    this.managedFxSprites = [];

    const profile = SCENE_LAYERED_EFFECTS[viewId];
    if (!profile) {
      return;
    }

    const reducedMotion = Boolean(env.reducedMotion);

    for (const fx of profile.spritesheetFx) {
      if (fx.requiresPropTag) {
        const propState = env.mutableProps.propsById[fx.requiresPropTag.propId];
        if (!propState || propState.stateTag !== fx.requiresPropTag.stateTag) {
          continue;
        }
      }
      if (
        fx.kind === "window_rain_glint" &&
        (env.weather !== "light_rain" ||
          (this.weatherFilterSupported && this.weatherController !== null))
      ) {
        continue;
      }

      const key = `away_fx_${fx.kind}`;
      const sprite = this.add.sprite(
        this.normToStageX(fx.xNorm),
        this.normToStageY(fx.yNorm),
        key,
        0,
      );
      sprite.setDepth(fx.kind === "candle_flame" ? 26 : 23);
      sprite.setLighting(false);
      sprite.setTint(hexToInt(fx.colorHex));
      const isAdditive =
        fx.kind === "candle_flame" ||
        fx.kind === "neon_sign" ||
        fx.kind === "bus_headlights" ||
        fx.kind === "window_rain_glint";
      if (isAdditive) {
        sprite.setBlendMode(Phaser.BlendModes.ADD);
      }
      const alphaScale = isAdditive ? matConfig.emissiveIntensity : 1;
      sprite.setAlpha(clamp(fx.baseAlpha * alphaScale, 0, 0.95));

      if (!reducedMotion) {
        sprite.play(`anim_${key}`);
      }

      this.managedFxSprites.push({
        fxId: fx.fxId,
        anchor: fx,
        sprite,
      });
    }
  }

  private syncRapierPhysicsForView(
    viewId: string,
    matConfig: SurfaceMaterialConfig,
  ): void {
    if (!matConfig.enablePhysicsProps) {
      this.activePhysicsViewId = null;
      void this.rapierPhysics.configureProps([]);
      this.rapierGraphics?.clear();
      return;
    }
    if (this.activePhysicsViewId === viewId) {
      return;
    }
    this.activePhysicsViewId = viewId;
    const profile = SCENE_LAYERED_EFFECTS[viewId];
    void this.rapierPhysics.configureProps(profile?.rapierProps ?? []);
  }

  private renderRapierProps(
    dtSec: number,
    reducedMotion: boolean,
    matConfig: SurfaceMaterialConfig,
  ): void {
    if (!this.rapierGraphics) {
      return;
    }
    this.rapierGraphics.clear();

    const activeView = this.resolveActiveView();
    if (!activeView || !matConfig.enablePhysicsProps) {
      return;
    }

    const profile = SCENE_LAYERED_EFFECTS[activeView.viewId];
    if (!profile || profile.rapierProps.length === 0) {
      return;
    }

    const weatherWindBoost =
      this.state.environment.weather === "light_rain" ? 1.45 : 1.0;
    const poses = this.rapierPhysics.step({
      dtSec,
      pointerNx: this.currentPointerNx,
      windStrength: profile.windStrength * weatherWindBoost,
      reducedMotion,
    });

    this.drawRapierPoses(poses);
  }

  private drawRapierPoses(poses: readonly RapierPropPose[]): void {
    const g = this.rapierGraphics;
    if (!g) return;

    const nightWeight =
      this.currentComposition?.dayPhase.phaseWeights.night ?? 0;
    const alphaMul = lerpNumber(0.85, 0.72, nightWeight);

    for (const pose of poses) {
      if (pose.points.length === 0) continue;
      const baseColor = hexToInt(pose.colorHex);
      const ax = this.normToStageX(pose.anchorXNorm);
      const ay = this.normToStageY(pose.anchorYNorm);

      if (pose.kind === "ivy_vine") {
        g.lineStyle(2.2, baseColor, 0.75 * alphaMul);
        g.beginPath();
        g.moveTo(ax, ay);
        for (const pt of pose.points) {
          g.lineTo(this.normToStageX(pt.xNorm), this.normToStageY(pt.yNorm));
        }
        g.strokePath();

        // Organic hanging leaves along the Rapier chain
        for (let i = 0; i < pose.points.length; i += 1) {
          const pt = pose.points[i];
          if (!pt) continue;
          const px = this.normToStageX(pt.xNorm);
          const py = this.normToStageY(pt.yNorm);
          const leafRadius = clamp(this.stageBounds.width * 0.0055, 5, 11);
          const side = i % 2 === 0 ? 1 : -1;
          g.fillStyle(baseColor, 0.82 * alphaMul);
          g.fillEllipse(
            px + side * leafRadius * 0.75,
            py,
            leafRadius * 1.65,
            leafRadius * 0.92,
          );
          g.fillStyle(0x637d57, 0.32 * alphaMul);
          g.fillEllipse(
            px + side * leafRadius * 0.65,
            py - 1,
            leafRadius * 0.95,
            leafRadius * 0.45,
          );
        }
      } else if (pose.kind === "curtain_hem") {
        g.lineStyle(3.5, baseColor, 0.24 * alphaMul);
        g.beginPath();
        g.moveTo(ax, ay);
        for (const pt of pose.points) {
          g.lineTo(this.normToStageX(pt.xNorm), this.normToStageY(pt.yNorm));
        }
        g.strokePath();
      } else if (pose.kind === "bag_charm") {
        const last = pose.points[pose.points.length - 1];
        if (!last) continue;
        const lx = this.normToStageX(last.xNorm);
        const ly = this.normToStageY(last.yNorm);
        g.lineStyle(1.6, 0xc8c2b8, 0.75);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(lx, ly);
        g.strokePath();

        const charmR = clamp(this.stageBounds.width * 0.0068, 6, 12);
        g.fillStyle(baseColor, 0.88);
        g.fillCircle(lx, ly, charmR);
        g.fillCircle(lx - charmR * 0.65, ly - charmR * 0.78, charmR * 0.36);
        g.fillCircle(lx + charmR * 0.65, ly - charmR * 0.78, charmR * 0.36);
        g.fillStyle(0x2a2420, 0.85);
        g.fillCircle(lx - charmR * 0.3, ly - charmR * 0.1, 1.3);
        g.fillCircle(lx + charmR * 0.3, ly - charmR * 0.1, 1.3);
      }
    }
  }

  private syncCameraGrading(
    composition: ResolvedViewComposition,
    weather: SceneEnvironmentInput["weather"],
    minuteOfDay = this.displayMinuteOfDay ?? this.state.environment.minuteOfDay,
  ): void {
    const pw = composition.dayPhase.phaseWeights;
    if (this.colorMatrixFilter) {
      const cm = this.colorMatrixFilter.colorMatrix;
      cm.reset();

      const phaseSat =
        pw.dawn * 0.06 + pw.day * 0.04 + pw.sunset * 0.14 + pw.night * -0.04;
      const phaseContrast = pw.sunset * 0.04 + pw.night * 0.06;
      cm.saturate(phaseSat, true);
      if (Math.abs(phaseContrast) > 0.001) {
        cm.contrast(phaseContrast, true);
      }

      if (weather === "overcast") {
        cm.saturate(-0.08, true);
      } else if (weather === "light_rain") {
        cm.saturate(-0.1, true);
        cm.contrast(0.04, true);
      }
    }

    if (this.opticalBloomController) {
      const matConfig = resolveMaterialConfig(this.state.environment);
      const skyAtmo = evaluateDioramaSkyAtmosphere(minuteOfDay, weather);
      if (!matConfig.enableOpticalBloom || matConfig.bloomIntensity <= 0.01) {
        this.opticalBloomController.intensity = 0;
      } else {
        this.opticalBloomController.threshold = skyAtmo.bloomThreshold;
        this.opticalBloomController.intensity = clamp(
          skyAtmo.bloomIntensity * matConfig.bloomIntensity,
          0,
          1.25,
        );
        this.opticalBloomController.radius =
          weather === "light_rain" ? 1.32 : 1.15;
        this.opticalBloomController.tint = skyAtmo.bloomTintRgb;
      }
    }

    if (this.vignetteFilter) {
      this.vignetteFilter.radius = lerpNumber(0.86, 0.82, pw.night);
      this.vignetteFilter.strength =
        pw.dawn * 0.18 + pw.day * 0.18 + pw.sunset * 0.25 + pw.night * 0.32;
      this.vignetteFilter.color.setFromRGB({
        r: Math.round(lerpNumber(8, 20, pw.sunset)),
        g: 10,
        b: Math.round(lerpNumber(16, 24, pw.night)),
      });
    }
  }

  private syncAtmosphericParticles(
    composition: ResolvedViewComposition,
    env: SceneEnvironmentInput,
  ): void {
    const reduced = Boolean(env.reducedMotion);
    const matConfig = resolveMaterialConfig(env);
    const hasIndoorSunbeam =
      composition.indoor &&
      !composition.blindsClosed &&
      composition.emitters.some(
        (e) =>
          (e.kind === "window_sunbeam" || e.kind === "door_sunbeam") &&
          e.visible,
      );
    const hasOutdoorMotes =
      !composition.indoor &&
      matConfig.enableAtmosphericMotes &&
      env.weather !== "light_rain";
    const showMotes =
      !reduced &&
      matConfig.enableAtmosphericMotes &&
      env.weather !== "light_rain" &&
      (hasIndoorSunbeam || hasOutdoorMotes);

    if (this.dustParticles) {
      if (showMotes) {
        const pw = composition.dayPhase.phaseWeights;
        const warmTint = blendPhaseColorInt(
          pw,
          0xffe4b8,
          0xfff0cc,
          0xffc684,
          0x9ec0f4,
        );
        this.dustParticles.setParticleTint(warmTint);
        this.dustParticles.setFrequency(env.lowEndMode ? 420 : 240);
        this.dustParticles.start();
      } else {
        this.dustParticles.stop();
        this.dustParticles.killAll();
      }
    }

    this.configureExteriorParticleZones(this.activeWindowPortal);

    const isRaining = !reduced && env.weather === "light_rain";
    if (this.rainParticles) {
      if (isRaining) {
        const rainAlpha = this.activeWindowPortal
          ? 0.48
          : composition.indoor
            ? 0.12
            : 0.44;
        this.rainParticles.setAlpha(rainAlpha);
        this.rainParticles.start();
      } else {
        this.rainParticles.stop();
        this.rainParticles.killAll();
      }
    }

    if (this.rainSplashParticles) {
      const showSplashes =
        isRaining && !composition.indoor && matConfig.enableAtmosphericMotes;
      if (showSplashes) {
        this.rainSplashParticles.setFrequency(env.lowEndMode ? 190 : 105);
        this.rainSplashParticles.start();
      } else {
        this.rainSplashParticles.stop();
        this.rainSplashParticles.killAll();
      }
    }
  }

  private configureExteriorParticleZones(
    portal: WindowPortalDefinition | null,
  ): void {
    const sig = portal
      ? `${portal.portalId}_${Math.round(this.stageBounds.width)}x${Math.round(this.stageBounds.height)}`
      : `outdoor_${Math.round(this.scale.width || 1440)}x${Math.round(this.scale.height || 900)}`;
    if (sig === this.lastParticlePortalSig) {
      return;
    }
    this.lastParticlePortalSig = sig;

    if (portal) {
      const xMin = this.normToStageX(portal.rainRegion.u0) - 24;
      const xMax = this.normToStageX(portal.rainRegion.u1) + 48;
      const ySpawn = this.normToStageY(portal.rainRegion.v0) - 18;
      if (this.rainParticles) {
        this.rainParticles.setDepth(3.5);
        this.rainParticles.setConfig({
          x: { min: xMin, max: xMax },
          y: ySpawn,
          lifespan: 780,
          speedX: { min: -78, max: -46 },
          speedY: { min: 560, max: 740 },
          angle: 7,
          scaleY: { min: 0.72, max: 1.15 },
          alpha: { start: 0.46, end: 0.04 },
          frequency: 22,
          quantity: 2,
          maxParticles: 64,
        });
      }
      if (this.autumnLeafParticles) {
        this.autumnLeafParticles.setDepth(3.5);
        this.autumnLeafParticles.setConfig({
          x: { min: xMin, max: xMax },
          y: ySpawn,
          lifespan: { min: 4800, max: 8200 },
          speedX: { min: -34, max: -10 },
          speedY: { min: 38, max: 76 },
          rotate: { min: -210, max: 210 },
          scale: { min: 0.28, max: 0.54 },
          alpha: { start: 0.9, end: 0.08 },
          tint: [0xd97a2e, 0xe8a43c, 0xc45828, 0xd48b32],
          frequency: 500,
          quantity: 1,
          maxParticles: 16,
        });
      }
      return;
    }

    const vw = this.scale.width || 1440;
    if (this.rainParticles) {
      this.rainParticles.setDepth(32);
      this.rainParticles.setConfig({
        x: { min: -120, max: vw + 120 },
        y: -30,
        lifespan: 1100,
        speedX: { min: -95, max: -65 },
        speedY: { min: 680, max: 860 },
        angle: 8,
        scaleY: { min: 0.85, max: 1.35 },
        alpha: { start: 0.34, end: 0.04 },
        frequency: 26,
        quantity: 2,
        maxParticles: 70,
      });
    }
    if (this.autumnLeafParticles) {
      this.autumnLeafParticles.setDepth(29);
      this.autumnLeafParticles.setConfig({
        x: { min: -80, max: vw + 80 },
        y: -24,
        lifespan: { min: 7600, max: 12200 },
        speedX: { min: -38, max: -12 },
        speedY: { min: 46, max: 94 },
        rotate: { min: -210, max: 210 },
        scale: { min: 0.42, max: 0.82 },
        alpha: { start: 0.9, end: 0.08 },
        tint: [0xd97a2e, 0xe8a43c, 0xc45828, 0xd48b32],
        frequency: 460,
        quantity: 1,
        maxParticles: 22,
      });
    }
  }

  private syncHotspotZones(view: ViewDescriptor): void {
    for (const zone of this.hotspotZones) {
      zone.destroy();
    }
    this.hotspotZones = [];

    for (const hotspot of view.hotspots) {
      const cx = this.normToStageX(
        hotspot.bounds.x + hotspot.bounds.width * 0.5,
      );
      const cy = this.normToStageY(
        hotspot.bounds.y + hotspot.bounds.height * 0.5,
      );
      const w = Math.max(24, hotspot.bounds.width * this.stageBounds.width);
      const h = Math.max(24, hotspot.bounds.height * this.stageBounds.height);

      const zone = this.add.zone(cx, cy, w, h);
      zone.setDepth(40);
      zone.setInteractive({ useHandCursor: true });

      zone.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
        if (this.state.inputBlocked || this.state.environment.windowGazeActive) {
          return;
        }
        const domEvent = pointer.event as MouseEvent | undefined;
        if (
          domEvent?.target instanceof Element &&
          this.game?.canvas &&
          domEvent.target !== this.game.canvas
        ) {
          return;
        }
        const isContext = pointer.rightButtonDown() || domEvent?.button === 2;
        this.callbacks.onInteraction({
          kind: isContext ? "hotspot_context" : "hotspot_primary",
          placeId: this.state.place?.placeId ?? null,
          viewId: view.viewId,
          hotspotId: hotspot.hotspotId,
          targetId: hotspot.targetId,
          clientX: domEvent?.clientX ?? pointer.x,
          clientY: domEvent?.clientY ?? pointer.y,
        });
      });

      this.hotspotZones.push(zone);
    }
  }

  private layoutAllStageObjects(): void {
    const { centerX, centerY, width, height } = this.stageBounds;

    if (this.shellImage) {
      this.shellImage.setPosition(centerX, centerY);
      this.shellImage.setDisplaySize(width, height);
    }

    if (this.foregroundSliceImage) {
      this.foregroundSliceImage.setPosition(centerX, centerY);
      this.foregroundSliceImage.setDisplaySize(width, height);
    }

    if (this.windowTintImage) {
      this.windowTintImage.setPosition(centerX, centerY);
      this.windowTintImage.setDisplaySize(width, height);
    }

    if (this.shellEmissiveImage) {
      this.shellEmissiveImage.setPosition(centerX, centerY);
      this.shellEmissiveImage.setDisplaySize(width, height);
    }

    if (this.blindsImage) {
      // Cedarway Motel Room 206 recessed inner aluminum window frame between taupe drapes
      this.blindsImage.setPosition(
        this.normToStageX(0.4795),
        this.normToStageY(0.358),
      );
      this.blindsImage.setDisplaySize(width * 0.257, height * 0.396);
    }

    if (this.blindsSlitImage) {
      this.blindsSlitImage.setPosition(
        this.normToStageX(0.4795),
        this.normToStageY(0.358),
      );
      this.blindsSlitImage.setDisplaySize(width * 0.257, height * 0.396);
    }

    for (const emitter of this.managedEmitters) {
      emitter.image.setPosition(
        this.normToStageX(emitter.xNorm),
        this.normToStageY(emitter.yNorm),
      );
      emitter.image.setDisplaySize(
        emitter.wNorm * width,
        emitter.hNorm * height,
      );
    }

    for (const entry of this.managedFxSprites) {
      entry.sprite.setPosition(
        this.normToStageX(entry.anchor.xNorm),
        this.normToStageY(entry.anchor.yNorm),
      );
      entry.sprite.setDisplaySize(
        entry.anchor.wNorm * width,
        entry.anchor.hNorm * height,
      );
    }

    this.layoutAtmosphereLamps();
    this.layoutForegroundRgbaProps();
    this.layoutDioramaObjects();

    if (this.currentComposition) {
      this.syncLighting(this.currentComposition);
    }
  }

  private destroyAtmosphereLamps(): void {
    for (const lamp of this.managedAtmosphereLamps) {
      if (lamp.light) {
        this.lights.removeLight(lamp.light);
      }
      lamp.haloImage.destroy();
      lamp.coneImage.destroy();
    }
    this.managedAtmosphereLamps = [];
  }

  private destroyForegroundRgbaProps(): void {
    for (const entry of this.managedForegroundProps) {
      entry.image.destroy();
      if (entry.attachedLight) {
        this.lights.removeLight(entry.attachedLight);
      }
      entry.attachedHalo?.destroy();
      entry.attachedCone?.destroy();
    }
    this.managedForegroundProps = [];
  }

  private destroyDioramaProps(): void {
    for (const entry of this.managedDioramaProps) {
      entry.image.destroy();
      entry.emissiveImage?.destroy();
      entry.contactShadowImage?.destroy();
      entry.castShadowImage?.destroy();
      if (entry.attachedLight) {
        this.lights.removeLight(entry.attachedLight);
      }
      entry.attachedHalo?.destroy();
      entry.attachedCone?.destroy();
    }
    this.managedDioramaProps = [];
  }

  private destroyDioramaGodRays(): void {
    for (const ray of this.managedGodRays) {
      ray.image.destroy();
    }
    this.managedGodRays = [];
  }

  private destroyDioramaMistRibbons(): void {
    for (const ribbon of this.managedMistRibbons) {
      ribbon.sprite.destroy();
    }
    this.managedMistRibbons = [];
  }

  private hideDioramaSky(): void {
    this.dioramaSkyImage?.setVisible(false);
    this.dioramaStarsImage?.setVisible(false);
    this.dioramaCloudSprite?.setVisible(false);
    this.dioramaHorizonImage?.setVisible(false);
  }

  private destroyDioramaVisuals(): void {
    this.destroyDioramaProps();
    this.destroyDioramaGodRays();
    this.destroyDioramaMistRibbons();
    this.hideDioramaSky();
    if (this.autumnLeafParticles) {
      this.autumnLeafParticles.stop();
      this.autumnLeafParticles.killAll();
    }
  }

  private async syncAtmosphereAndForeground(
    viewId: string,
    composition: ResolvedViewComposition,
    env: SceneEnvironmentInput,
    matConfig: SurfaceMaterialConfig,
    generation: number,
    reuseExistingProps = false,
    minuteOfDay = env.minuteOfDay,
  ): Promise<void> {
    const propTags: Record<string, string | undefined> = {};
    for (const [propId, propState] of Object.entries(
      env.mutableProps.propsById,
    )) {
      propTags[propId] = propState.stateTag;
    }

    const uniforms = evaluateSceneShaderUniforms({
      viewId,
      minuteOfDay,
      weather: env.weather,
      blindsClosed: composition.blindsClosed,
      reducedMotion: Boolean(env.reducedMotion),
      lowEndMode: Boolean(env.lowEndMode),
      propTags,
    });
    this.currentAtmosphereUniforms = uniforms;
    this.targetRainIntensity = uniforms.rainIntensity;
    if (!this.rainInitialized || env.reducedMotion) {
      this.smoothedRainIntensity = uniforms.rainIntensity;
      this.rainInitialized = true;
    }

    // 1. Update per-lamp real volumetric Phaser 4.3 lights, halos & misty rain cones
    const packedLamps: PackedShaderLamp[] = [];
    const rainMistBoost = 0.55 + uniforms.rainIntensity * 0.65;
    const emissiveScale = matConfig.enableEmissiveGlow
      ? clamp(matConfig.emissiveIntensity, 0.0, 1.35)
      : 0;

    this.syncManagedAtmosphereLamps(
      uniforms,
      matConfig,
      rainMistBoost,
      emissiveScale,
      packedLamps,
    );

    // 2. Load & spawn true 32-bit RGBA transparent foreground streetlamps & overhanging boughs
    // (skip destroying/rebuilding sprites on live clock/slider updates)
    const pw = composition.dayPhase.phaseWeights;
    const fgLampNightStrength = Math.min(
      1,
      Math.max(
        pw.night * 1.0 + pw.sunset * 0.78 + pw.dawn * 0.56,
        env.weather === "light_rain" ? 0.44 : 0.0,
      ),
    );

    if (reuseExistingProps) {
      this.updateForegroundLanternIntensitiesInPlace(
        fgLampNightStrength,
        rainMistBoost,
        emissiveScale,
        packedLamps,
      );
    } else {
      const profile = resolveSceneAtmosphereProfile(viewId);
      const activeFgDefs = profile.foregroundProps.filter((propDef) =>
        propDef.attachedLantern
          ? matConfig.enableStandaloneLamps
          : matConfig.enableForegroundBoughs,
      );
      const loadedBundles = await Promise.all(
        activeFgDefs.map(async (propDef) => {
          const assetUrl = FOREGROUND_RGBA_ASSETS[propDef.assetId];
          if (!assetUrl) return null;
          const texKey = `phaser_fg_rgba_${propDef.assetId}`;
          try {
            const bundle = await buildCanvasSurfaceBundle({
              cacheKey: texKey,
              albedoUrl: assetUrl,
              cutoutBackground: false,
              geometryProfile: "none",
              emissiveProfile: "none",
              normalStrength: 0.45,
              aoStrength: 0,
              heightScale: 0.32,
              maxResolution: 640,
            });
            return { propDef, texKey, bundle };
          } catch {
            return null;
          }
        }),
      );

      if (
        generation !== this.loadGeneration ||
        this.isDestroyed ||
        !this.isSceneReady ||
        !this.textures?.game
      ) {
        return;
      }

      this.destroyForegroundRgbaProps();

      for (const item of loadedBundles) {
        if (!item) continue;
        const { propDef, texKey, bundle } = item;
        this.ensureCanvasTexture(
          texKey,
          bundle.diffuseCanvas,
          bundle.normalCanvas,
        );

        const image = this.add.image(
          this.normToStageX(propDef.xNorm),
          this.normToStageY(propDef.yNorm),
          texKey,
        );
        image.setOrigin(propDef.originX, propDef.originY);
        image.setDepth(propDef.depth);
        image.setLighting(matConfig.enableNormalMaps);
        if (propDef.flipX) {
          image.setFlipX(true);
        }

        const naturalAspect = bundle.width / Math.max(1, bundle.height);
        const displayH = this.stageBounds.height * propDef.heightNorm;
        const displayW = displayH * naturalAspect;
        image.setDisplaySize(displayW, displayH);

        let attachedLight: Phaser.GameObjects.Light | null = null;
        let attachedHalo: Phaser.GameObjects.Image | null = null;
        let attachedCone: Phaser.GameObjects.Image | null = null;
        let attachedLanternIntensity = 0;

        if (propDef.attachedLantern) {
          const lan = propDef.attachedLantern;
          const effectiveInt = lan.lightIntensity * fgLampNightStrength;
          attachedLanternIntensity = effectiveInt;
          const localU = propDef.flipX ? 1 - lan.localU : lan.localU;
          const lx =
            this.normToStageX(propDef.xNorm) +
            (localU - propDef.originX) * displayW;
          const ly =
            this.normToStageY(propDef.yNorm) +
            (lan.localV - propDef.originY) * displayH;
          const colorInt = hexToInt(lan.colorHex);

          attachedLight = this.lights.addLight(
            lx,
            ly,
            this.stageBounds.width * lan.lightRadiusNorm,
            colorInt,
            effectiveInt > 0.005 ? clamp(effectiveInt * 0.88, 0, 1.2) : 0,
          );
          attachedLight.setZNormal(0.22);
          attachedLight.setCone(Math.PI * 0.5, 0.56, 1.38);

          attachedHalo = this.add.image(lx, ly, "away_lamp_halo");
          attachedHalo.setDepth(propDef.depth + 1);
          attachedHalo.setBlendMode(Phaser.BlendModes.ADD);
          attachedHalo.setLighting(false);
          attachedHalo.setTint(colorInt);
          const haloAlpha =
            effectiveInt > 0.005 && emissiveScale > 0.01
              ? clamp(effectiveInt * 0.84 * emissiveScale, 0, 0.94)
              : 0;
          attachedHalo.setVisible(haloAlpha > 0.005).setAlpha(haloAlpha);

          attachedCone = this.add.image(lx, ly, "away_lamp_mist_cone");
          attachedCone.setOrigin(0.5, 0.04);
          attachedCone.setDepth(propDef.depth - 0.5);
          attachedCone.setBlendMode(Phaser.BlendModes.ADD);
          attachedCone.setLighting(false);
          attachedCone.setTint(colorInt);
          const coneAlpha =
            effectiveInt > 0.005 && emissiveScale > 0.01
              ? clamp(
                  effectiveInt * 0.44 * rainMistBoost * emissiveScale,
                  0,
                  0.66,
                )
              : 0;
          attachedCone.setVisible(coneAlpha > 0.005).setAlpha(coneAlpha);

          if (effectiveInt > 0.005 && packedLamps.length < 5) {
            const uStage =
              0.5 + (lx - this.stageBounds.centerX) / this.stageBounds.width;
            const vStage =
              0.5 + (ly - this.stageBounds.centerY) / this.stageBounds.height;
            packedLamps.push({
              u: clamp(uStage, 0.01, 0.99),
              v: clamp(vStage, 0.01, 0.99),
              groundReflectV: lan.groundReflectV,
              intensity: clamp(effectiveInt, 0, 1.3),
            });
          }
        }

        this.managedForegroundProps.push({
          def: propDef,
          image,
          naturalAspect,
          attachedLight,
          attachedHalo,
          attachedCone,
          attachedLanternIntensity,
        });
      }
    }

    // 3. Synchronize 9-Plane Multi-Layer PBR Diorama (e.g. Alderbrook High Front Courtyard)
    await this.syncSceneDiorama(
      viewId,
      env,
      matConfig,
      generation,
      rainMistBoost,
      emissiveScale,
      packedLamps,
      reuseExistingProps,
      minuteOfDay,
    );
    if (
      generation !== this.loadGeneration ||
      this.isDestroyed ||
      !this.isSceneReady
    ) {
      return;
    }

    this.currentShaderLamps = packedLamps;
    this.pushWeatherControllerUniforms();
    this.pushWindowRainGlassUniforms();
  }

  private async syncSceneDiorama(
    viewId: string,
    env: SceneEnvironmentInput,
    matConfig: SurfaceMaterialConfig,
    generation: number,
    rainMistBoost: number,
    emissiveScale: number,
    packedLamps: PackedShaderLamp[],
    reuseExistingProps = false,
    minuteOfDay = env.minuteOfDay,
  ): Promise<void> {
    const rawDiorama = getSceneDiorama(viewId);
    const diorama =
      rawDiorama &&
      (!rawDiorama.windowPortal || matConfig.enableLivingWindows)
        ? rawDiorama
        : null;
    if (!diorama) {
      this.currentDiorama = null;
      this.currentSkyAtmo = null;
      this.destroyDioramaVisuals();
      return;
    }

    this.currentDiorama = diorama;
    const skyAtmo = evaluateDioramaSkyAtmosphere(minuteOfDay, env.weather);
    this.currentSkyAtmo = skyAtmo;

    // A. Dynamic 24-Hour Panoramic GLSL Sky Dome (HDRI Skybox) + Fallback Canvas Sky (Depth 1.0 - 1.3)
    const useSkyShader =
      this.skyDomeSupported && matConfig.enableSkyDomeShader;
    if (diorama.hasSkyCutoutBase && matConfig.enableSkyLayer) {
      const skySig = `${skyAtmo.topHex}_${skyAtmo.midHex}_${skyAtmo.horizonHex}`;
      if (
        this.dioramaSkyCanvas &&
        skySig !== this.dioramaSkySignature &&
        (!useSkyShader || !this.dioramaSkySignature)
      ) {
        paintDioramaSkyCanvas(
          this.dioramaSkyCanvas,
          skyAtmo.topHex,
          skyAtmo.midHex,
          skyAtmo.horizonHex,
        );
        const skyTex = this.textures.get("away_diorama_sky_live");
        if (skyTex instanceof Phaser.Textures.CanvasTexture) {
          skyTex.refresh();
        }
        this.dioramaSkySignature = skySig;
      }

      if (!this.dioramaSkyImage) {
        this.dioramaSkyImage = this.add.image(
          this.stageBounds.centerX,
          this.stageBounds.centerY,
          "away_diorama_sky_live",
        );
        this.dioramaSkyImage.setDepth(1.0);
        this.dioramaSkyImage.setLighting(false);
      }
      this.dioramaSkyImage.setVisible(true);

      if (useSkyShader) {
        if (!this.skyDomeController) {
          this.dioramaSkyImage.enableFilters();
          this.skyDomeController = new AwaySkyDomeController(this.cameras.main);
          this.dioramaSkyImage.filters?.internal.add(this.skyDomeController);
        }
        this.skyDomeController.active = true;
        this.skyDomeController.topColor = skyAtmo.topRgb;
        this.skyDomeController.midColor = skyAtmo.midRgb;
        this.skyDomeController.horizonColor = skyAtmo.horizonRgb;
        this.skyDomeController.cloudColor = skyAtmo.cloudRgb;
        this.skyDomeController.sunColor = skyAtmo.sunGlowRgb;
        this.skyDomeController.sunPos = skyAtmo.sunUv;
        this.skyDomeController.sunStrength = skyAtmo.sunStrength;
        this.skyDomeController.isMoon = skyAtmo.isMoon ? 1 : 0;
        this.skyDomeController.cloudCoverage = skyAtmo.cloudAlpha;
        this.skyDomeController.starAlpha = skyAtmo.starAlpha;
      } else if (this.skyDomeController) {
        this.skyDomeController.active = false;
      }

      if (!this.dioramaStarsImage) {
        this.dioramaStarsImage = this.add.image(
          this.stageBounds.centerX,
          this.stageBounds.centerY,
          "away_diorama_stars",
        );
        this.dioramaStarsImage.setDepth(1.15);
        this.dioramaStarsImage.setBlendMode(Phaser.BlendModes.ADD);
        this.dioramaStarsImage.setLighting(false);
      }
      this.dioramaStarsImage
        .setVisible(!useSkyShader && skyAtmo.starAlpha > 0.02)
        .setAlpha(skyAtmo.starAlpha);

      if (!this.dioramaCloudSprite) {
        this.dioramaCloudSprite = this.add.tileSprite(
          this.stageBounds.centerX,
          this.normToStageY(0.24),
          this.stageBounds.width,
          this.stageBounds.height * 0.48,
          "away_diorama_clouds",
        );
        this.dioramaCloudSprite.setDepth(1.3);
        this.dioramaCloudSprite.setLighting(false);
      }
      this.dioramaCloudSprite
        .setVisible(!useSkyShader && skyAtmo.cloudAlpha > 0.02)
        .setTint(hexToInt(skyAtmo.cloudHex))
        .setAlpha(skyAtmo.cloudAlpha);
    } else {
      this.hideDioramaSky();
    }

    // A2. Far Misty Cascade Mountain & Pine Forest Horizon Plate (Depth 1.55 — seals the sky void!)
    if (diorama.farHorizon && matConfig.enableFarHorizon) {
      const hDef = diorama.farHorizon;
      const horizonUrl = DIORAMA_HORIZON_RGBA_ASSETS[hDef.assetId];
      if (horizonUrl) {
        const horizonTexKey = `phaser_horizon_${hDef.assetId}`;
        try {
          const horizonPlate = await loadDiffuseCanvasOnly(
            horizonTexKey,
            horizonUrl,
            1024,
          );
          if (
            generation !== this.loadGeneration ||
            this.isDestroyed ||
            !this.isSceneReady ||
            !this.textures?.game
          ) {
            return;
          }
          this.ensureCanvasTexture(
            horizonTexKey,
            horizonPlate.canvas,
            undefined,
            true,
          );
          this.dioramaHorizonAspect =
            horizonPlate.width / Math.max(1, horizonPlate.height);
          if (!this.dioramaHorizonImage) {
            this.dioramaHorizonImage = this.add.image(
              this.stageBounds.centerX,
              this.normToStageY(hDef.yCenterNorm),
              horizonTexKey,
            );
            this.dioramaHorizonImage.setDepth(hDef.depth);
            this.dioramaHorizonImage.setLighting(false);
          } else if (this.dioramaHorizonImage.texture.key !== horizonTexKey) {
            this.dioramaHorizonImage.setTexture(horizonTexKey);
          }

          // Match mountain horizon luminance continuously across dawn, daylight, golden sunset, and night
          const horizonTint = this.computeHorizonTintInt(
            this.currentComposition,
            env.weather,
          );
          this.dioramaHorizonImage.setVisible(true).setTint(horizonTint);

          if (this.foliageSwaySupported) {
            if (!this.dioramaHorizonFilter) {
              this.dioramaHorizonImage.enableFilters();
              this.dioramaHorizonFilter = new AwayFoliageSwayController(
                this.cameras.main,
              );
              this.dioramaHorizonImage.filters?.internal.add(
                this.dioramaHorizonFilter,
              );
            }
            this.dioramaHorizonFilter.amplitude = 0;
            this.dioramaHorizonFilter.rimStrength = 0;
            this.dioramaHorizonFilter.dofBlur = matConfig.enableDepthOfField
              ? clamp(hDef.dofBlurBase * matConfig.dofStrength, 0, 1.55)
              : 0;
            const weatherHazeBoost =
              env.weather === "light_rain"
                ? 1.32
                : env.weather === "overcast"
                  ? 1.15
                  : 1.0;
            this.dioramaHorizonFilter.hazeAmount = matConfig.enableMipmapsAndLod
              ? clamp(
                  hDef.aerialHazeBase *
                    weatherHazeBoost *
                    matConfig.aerialHazeStrength,
                  0,
                  0.72,
                )
              : 0;
            this.dioramaHorizonFilter.hazeColor = skyAtmo.mistRgb;
            this.dioramaHorizonFilter.iblStrength =
              matConfig.enableEnvironmentReflections ? 0.35 : 0;
            this.dioramaHorizonFilter.skyBounceColor = skyAtmo.midRgb;
          }
        } catch {
          this.dioramaHorizonImage?.setVisible(false);
        }
      }
    } else if (this.dioramaHorizonImage) {
      this.dioramaHorizonImage.setVisible(false);
    }

    // A3. Depth-Interleaved Volumetric Mist & Fog Ribbons (Depths 1.85, 3.65, 7.4)
    this.syncDioramaMistRibbonsInPlace(diorama, skyAtmo, matConfig);

    // B. Volumetric Diagonal God Rays (Depth 26.0)
    this.syncDioramaGodRaysInPlace(diorama, skyAtmo, matConfig);

    // C. Fast in-place live update path (clock tick / weather / continuous slider) when props are already built
    const reducedMotion = Boolean(env.reducedMotion);
    const windMul = matConfig.enableFoliageSway
      ? diorama.baseWindStrength *
        matConfig.windStrength *
        (env.weather === "light_rain" ? 1.45 : env.weather === "overcast" ? 1.15 : 1.0)
      : 0;
    const mistVolumetricBoost = matConfig.enableDepthMist
      ? 0.72 + skyAtmo.mistDensity * clamp(matConfig.mistDensity, 0, 2) * 0.62
      : 0.62;

    if (reuseExistingProps && this.managedDioramaProps.length > 0) {
      this.updateDioramaPropsAtmosphereInPlace(
        skyAtmo,
        env,
        matConfig,
        windMul,
        rainMistBoost,
        mistVolumetricBoost,
        emissiveScale,
        packedLamps,
      );
      return;
    }

    // D. Filter active props by live Settings group toggles & load LOD-aware PBR bundles
    const isPropGroupEnabled = (def: DioramaPropPlacement): boolean => {
      if (def.group === "back_flora" || def.group === "mid_flora") {
        return matConfig.enableFloraLayers;
      }
      if (def.group === "courtyard_lamps") {
        return matConfig.enableStandaloneLamps;
      }
      return matConfig.enableForegroundBoughs;
    };

    const activeProps = diorama.props.filter(isPropGroupEnabled);
    const propNormal = matConfig.enableNormalMaps
      ? clamp(matConfig.normalStrength, 0.1, 2.2)
      : 0;
    const propAo = matConfig.enableAmbientOcclusion
      ? clamp(matConfig.aoStrength, 0, 1.0)
      : 0;
    const propHeight = clamp(matConfig.heightScale, 0, 1.5);

    const uniqueBundleSpecs = new Map<
      string,
      {
        readonly assetUrl: string;
        readonly pbrProfile: DioramaPropPlacement["pbrProfile"];
        readonly maxResolution: number;
      }
    >();
    const propTexKeys = new Map<string, string>();
    for (const def of activeProps) {
      const assetUrl = DIORAMA_PROP_RGBA_ASSETS[def.assetId];
      if (!assetUrl) continue;
      const optMetrics = resolveDioramaPropOpticalMetrics({
        group: def.group,
        depth: def.depth,
        weather: env.weather,
        enableMipmapsAndLod: matConfig.enableMipmapsAndLod,
        enableDepthOfField: matConfig.enableDepthOfField,
        dofStrength: matConfig.dofStrength,
        aerialHazeStrength: matConfig.aerialHazeStrength,
      });
      const texKey = `phaser_diorama_${def.assetId}_${def.pbrProfile}_lod${optMetrics.lodMaxResolution}_n${Math.round(propNormal * 10)}_a${Math.round(propAo * 10)}_h${Math.round(propHeight * 10)}`;
      propTexKeys.set(def.propId, texKey);
      if (!uniqueBundleSpecs.has(texKey)) {
        uniqueBundleSpecs.set(texKey, {
          assetUrl,
          pbrProfile: def.pbrProfile,
          maxResolution: optMetrics.lodMaxResolution,
        });
      }
    }

    const bundlesByKey = new Map<string, CanvasSurfaceBundle>();
    await Promise.all(
      Array.from(uniqueBundleSpecs.entries()).map(async ([texKey, spec]) => {
        try {
          const bundle = await buildDioramaPropPbrBundle({
            cacheKey: texKey,
            albedoUrl: spec.assetUrl,
            pbrProfile: spec.pbrProfile,
            normalStrength: propNormal,
            aoStrength: propAo,
            heightScale: propHeight,
            maxResolution: spec.maxResolution,
          });
          bundlesByKey.set(texKey, bundle);
        } catch {
          // Graceful skip if a single prop fails to decode
        }
      }),
    );

    if (
      generation !== this.loadGeneration ||
      this.isDestroyed ||
      !this.isSceneReady ||
      !this.textures?.game
    ) {
      return;
    }

    this.destroyDioramaProps();

    for (const def of activeProps) {
      const texKey = propTexKeys.get(def.propId);
      if (!texKey) continue;
      const bundle = bundlesByKey.get(texKey);
      if (!bundle) continue;

      this.ensureCanvasTexture(
        texKey,
        bundle.diffuseCanvas,
        bundle.normalCanvas,
        true,
      );

      const bx = this.normToStageX(def.xNorm);
      const by = this.normToStageY(def.yNorm);
      const naturalAspect = bundle.width / Math.max(1, bundle.height);
      const displayH = this.stageBounds.height * def.heightNorm;
      const displayW = displayH * naturalAspect;

      const image = this.add.image(bx, by, texKey);
      image.setOrigin(def.originX, def.originY);
      image.setDepth(def.depth);
      image.setDisplaySize(displayW, displayH);
      image.setLighting(matConfig.enableNormalMaps);
      if (def.flipX) {
        image.setFlipX(true);
      }
      if (def.tintHex) {
        image.setTint(hexToInt(def.tintHex));
      }
      if (def.alpha !== undefined) {
        image.setAlpha(def.alpha);
      }

      // Per-tree independent GPU Wind-Sway + Optical DoF Bokeh + Aerial Perspective + Sky IBL
      let swayController: AwayFoliageSwayController | null = null;
      const isFoliageProp =
        def.group === "back_flora" ||
        def.group === "mid_flora" ||
        def.group === "fg_boughs";
      if (this.foliageSwaySupported && isFoliageProp) {
        const optMetrics = resolveDioramaPropOpticalMetrics({
          group: def.group,
          depth: def.depth,
          weather: env.weather,
          enableMipmapsAndLod: matConfig.enableMipmapsAndLod,
          enableDepthOfField: matConfig.enableDepthOfField,
          dofStrength: matConfig.dofStrength,
          aerialHazeStrength: matConfig.aerialHazeStrength,
        });
        image.enableFilters();
        const ctrl = new AwayFoliageSwayController(this.cameras.main);
        // Hanging top-corner boughs use pivot rotation instead of bottom-rooted bend
        const isRootedGroundProp = def.originY >= 0.5;
        ctrl.amplitude =
          !reducedMotion && isRootedGroundProp ? def.sway.amplitude * windMul : 0;
        ctrl.frequencyHz = def.sway.frequencyHz;
        ctrl.phase = def.sway.phase;
        ctrl.stiffness = def.sway.stiffness;
        ctrl.flutter = def.sway.flutter;
        ctrl.rimStrength = matConfig.enableRimLighting ? skyAtmo.rimStrength : 0;
        ctrl.rimColor = skyAtmo.rimColorRgb;
        ctrl.rimDir = [
          skyAtmo.sunShadow.skewX >= 0 ? -0.72 : 0.72,
          0.7,
        ];
        ctrl.dofBlur = optMetrics.dofBlurAmount;
        ctrl.hazeAmount = optMetrics.aerialHazeAmount;
        ctrl.hazeColor = skyAtmo.mistRgb;
        ctrl.iblStrength = matConfig.enableEnvironmentReflections
          ? clamp(0.45 * matConfig.envReflectStrength, 0, 1.0)
          : 0;
        ctrl.skyBounceColor = skyAtmo.midRgb;
        image.filters?.internal.add(ctrl);
        swayController = ctrl;
      }

      // Isolated Lantern Glass Pane Emissive Overlay (always created when emissiveCanvas exists so live day/night ticks toggle smoothly)
      let emissiveImage: Phaser.GameObjects.Image | null = null;
      if (bundle.emissiveCanvas) {
        const emissiveKey = `${texKey}_emissive`;
        this.ensureCanvasTexture(emissiveKey, bundle.emissiveCanvas);
        emissiveImage = this.add.image(bx, by, emissiveKey);
        emissiveImage.setOrigin(def.originX, def.originY);
        emissiveImage.setDepth(def.depth + 0.08);
        emissiveImage.setDisplaySize(displayW, displayH);
        emissiveImage.setBlendMode(Phaser.BlendModes.ADD);
        emissiveImage.setLighting(false);
        if (def.flipX) {
          emissiveImage.setFlipX(true);
        }
        const emissiveAlpha =
          emissiveScale > 0.01 && skyAtmo.lampNightStrength > 0.02
            ? clamp(skyAtmo.lampNightStrength * 0.96 * emissiveScale, 0, 1)
            : 0;
        emissiveImage.setVisible(emissiveAlpha > 0.01).setAlpha(emissiveAlpha);
      }

      // Grounded Contact AO Shadow beneath tree trunks, shrubs, and lamp pedestals (Depth 6.0)
      let contactShadowImage: Phaser.GameObjects.Image | null = null;
      if (def.contactShadow && matConfig.enableContactShadows) {
        contactShadowImage = this.add.image(
          bx,
          this.normToStageY(def.yNorm + def.contactShadow.offsetYNorm),
          "away_contact_shadow",
        );
        contactShadowImage.setDepth(6.0);
        contactShadowImage.setLighting(false);
        contactShadowImage.setTint(0x110c09);
        contactShadowImage.setAlpha(def.contactShadow.opacity);
      }

      // Dynamic Sun-Angle Projected Cast Shadow (Depth 5.8 — kept alive so dawn/sunset ticks animate smoothly)
      let castShadowImage: Phaser.GameObjects.Image | null = null;
      if (def.castShadow && matConfig.enableSunCastShadows) {
        castShadowImage = this.add.image(bx, by, "away_cast_shadow");
        castShadowImage.setOrigin(0.5, 0.94);
        castShadowImage.setDepth(5.8);
        castShadowImage.setLighting(false);
        castShadowImage.setTint(0x131a28);
        castShadowImage
          .setVisible(skyAtmo.sunShadow.visible)
          .setAlpha(
            skyAtmo.sunShadow.visible
              ? clamp(def.castShadow.opacity * skyAtmo.sunShadow.opacity * 2.1, 0, 0.56)
              : 0,
          );
      }

      // Attached real Phaser 4.3 volumetric cone light + warm halo + rainy mist cone
      // (created even in daytime at intensity=0 so sunset/night ticks fade lamps on smoothly without rebuilding!)
      let attachedLight: Phaser.GameObjects.Light | null = null;
      let attachedHalo: Phaser.GameObjects.Image | null = null;
      let attachedCone: Phaser.GameObjects.Image | null = null;
      let attachedLightIntensity = 0;

      if (def.attachedLight) {
        const lan = def.attachedLight;
        const lampActiveFactor = lan.duskNightOnly
          ? skyAtmo.lampNightStrength
          : 1.0;
        const effectiveInt = lan.lightIntensity * lampActiveFactor;
        attachedLightIntensity = effectiveInt;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx = bx + (localU - def.originX) * displayW;
        const ly = by + (lan.localV - def.originY) * displayH;
        const colorInt = hexToInt(lan.colorHex);

        attachedLight = this.lights.addLight(
          lx,
          ly,
          this.stageBounds.width * lan.lightRadiusNorm,
          colorInt,
          effectiveInt > 0.005 ? clamp(effectiveInt * 0.9, 0, 1.25) : 0,
        );
        attachedLight.setZNormal(0.22);
        attachedLight.setCone(Math.PI * 0.5, 0.56, 1.42);

        attachedHalo = this.add.image(lx, ly, "away_lamp_halo");
        attachedHalo.setDepth(def.depth + 0.25);
        attachedHalo.setBlendMode(Phaser.BlendModes.ADD);
        attachedHalo.setLighting(false);
        attachedHalo.setTint(colorInt);
        const dioramaHaloAlpha =
          effectiveInt > 0.005 && emissiveScale > 0.01
            ? clamp(effectiveInt * 0.86 * emissiveScale, 0, 0.95)
            : 0;
        attachedHalo
          .setVisible(dioramaHaloAlpha > 0.005)
          .setAlpha(dioramaHaloAlpha);

        attachedCone = this.add.image(lx, ly, "away_lamp_mist_cone");
        attachedCone.setOrigin(0.5, 0.04);
        attachedCone.setDepth(def.depth - 0.15);
        attachedCone.setBlendMode(Phaser.BlendModes.ADD);
        attachedCone.setLighting(false);
        attachedCone.setTint(colorInt);
        const dioramaConeAlpha =
          effectiveInt > 0.005 && emissiveScale > 0.01
            ? clamp(
                effectiveInt *
                  0.44 *
                  rainMistBoost *
                  mistVolumetricBoost *
                  emissiveScale,
                0,
                0.76,
              )
            : 0;
        attachedCone
          .setVisible(dioramaConeAlpha > 0.005)
          .setAlpha(dioramaConeAlpha);

        if (effectiveInt > 0.005 && packedLamps.length < 5) {
          const uStage =
            0.5 + (lx - this.stageBounds.centerX) / this.stageBounds.width;
          const vStage =
            0.5 + (ly - this.stageBounds.centerY) / this.stageBounds.height;
          packedLamps.push({
            u: clamp(uStage, 0.01, 0.99),
            v: clamp(vStage, 0.01, 0.99),
            groundReflectV: lan.groundReflectV,
            intensity: clamp(effectiveInt, 0, 1.3),
          });
        }
      }

      this.managedDioramaProps.push({
        def,
        image,
        naturalAspect,
        swayController,
        emissiveImage,
        contactShadowImage,
        castShadowImage,
        attachedLight,
        attachedHalo,
        attachedCone,
        attachedLightIntensity,
      });
    }

    // D. Tumbling Autumn Maple Leaves Particle Emitter (Depth 29)
    if (this.autumnLeafParticles) {
      const shouldEmitLeaves =
        diorama.enableAutumnLeaves &&
        matConfig.enableFallingLeaves &&
        !reducedMotion;
      if (shouldEmitLeaves) {
        this.autumnLeafParticles.setFrequency(env.lowEndMode ? 760 : 440);
        this.autumnLeafParticles.start();
      } else {
        this.autumnLeafParticles.stop();
        this.autumnLeafParticles.killAll();
      }
    }
  }

  private layoutDioramaObjects(): void {
    const { centerX, centerY, width, height } = this.stageBounds;

    if (this.dioramaSkyImage) {
      this.dioramaSkyImage.setPosition(centerX, centerY);
      this.dioramaSkyImage.setDisplaySize(width, height);
    }
    if (this.dioramaStarsImage) {
      this.dioramaStarsImage.setPosition(centerX, this.normToStageY(0.24));
      this.dioramaStarsImage.setDisplaySize(width, height * 0.48);
    }
    if (this.dioramaCloudSprite) {
      this.dioramaCloudSprite.setPosition(centerX, this.normToStageY(0.24));
      this.dioramaCloudSprite.setSize(width, height * 0.48);
    }
    if (this.dioramaHorizonImage && this.currentDiorama?.farHorizon) {
      const hDef = this.currentDiorama.farHorizon;
      const horizonW = width * 1.12;
      const horizonH = Math.max(
        height * hDef.heightNorm,
        horizonW / Math.max(0.5, this.dioramaHorizonAspect),
      );
      this.dioramaHorizonImage.setPosition(
        centerX,
        this.normToStageY(hDef.yCenterNorm),
      );
      this.dioramaHorizonImage.setDisplaySize(horizonW, horizonH);
    }
    for (const ribbon of this.managedMistRibbons) {
      ribbon.sprite.setPosition(centerX, this.normToStageY(ribbon.def.yNorm));
      ribbon.sprite.setSize(width * 1.12, height * ribbon.def.heightNorm);
    }

    for (const ray of this.managedGodRays) {
      ray.image.setPosition(
        this.normToStageX(ray.def.xNorm),
        this.normToStageY(ray.def.yNorm),
      );
      ray.image.setDisplaySize(
        ray.def.widthNorm * width,
        ray.def.heightNorm * height,
      );
    }

    const sunShadow = this.currentSkyAtmo?.sunShadow ?? null;
    for (const entry of this.managedDioramaProps) {
      const { def } = entry;
      const bx = this.normToStageX(def.xNorm);
      const by = this.normToStageY(def.yNorm);
      const displayH = height * def.heightNorm;
      const displayW = displayH * entry.naturalAspect;

      entry.image.setPosition(bx, by);
      entry.image.setDisplaySize(displayW, displayH);

      if (entry.emissiveImage) {
        entry.emissiveImage.setPosition(bx, by);
        entry.emissiveImage.setDisplaySize(displayW, displayH);
      }

      if (entry.contactShadowImage && def.contactShadow) {
        entry.contactShadowImage.setPosition(
          bx,
          this.normToStageY(def.yNorm + def.contactShadow.offsetYNorm),
        );
        entry.contactShadowImage.setDisplaySize(
          def.contactShadow.rxNorm * 2 * width,
          def.contactShadow.ryNorm * 2 * height,
        );
      }

      if (entry.castShadowImage && def.castShadow && sunShadow) {
        const shadowAngle = sunShadow.skewX * 1.08;
        const shadowW = displayW * def.castShadow.widthFactor * 0.64;
        const shadowH =
          displayH *
          def.castShadow.lengthFactor *
          sunShadow.scaleY *
          (1 + Math.abs(sunShadow.skewX) * 0.55);
        entry.castShadowImage.setPosition(bx, by);
        entry.castShadowImage.setDisplaySize(shadowW, shadowH);
        entry.castShadowImage.setRotation(shadowAngle);
      }

      if (def.attachedLight) {
        const lan = def.attachedLight;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx = bx + (localU - def.originX) * displayW;
        const ly = by + (lan.localV - def.originY) * displayH;
        const haloPx = width * lan.haloSizeNorm;
        const coneH = height * lan.coneHeightNorm;
        entry.attachedLight?.setPosition(lx, ly);
        entry.attachedLight?.setRadius(width * lan.lightRadiusNorm);
        entry.attachedHalo?.setPosition(lx, ly);
        entry.attachedHalo?.setDisplaySize(haloPx, haloPx);
        entry.attachedCone?.setPosition(lx, ly);
        entry.attachedCone?.setDisplaySize(haloPx * 2.15, coneH);
      }
    }
  }

  private updateDioramaFrame(
    dtSec: number,
    tSec: number,
    matConfig: SurfaceMaterialConfig,
    reducedMotion: boolean,
  ): void {
    const diorama = this.currentDiorama;
    if (!diorama) {
      return;
    }

    const weatherWindBoost =
      this.state.environment.weather === "light_rain"
        ? 1.45
        : this.state.environment.weather === "overcast"
          ? 1.15
          : 1.0;
    const windMul = matConfig.enableFoliageSway
      ? diorama.baseWindStrength * matConfig.windStrength * weatherWindBoost
      : 0;

    // 1. Animate Procedural GLSL Sky Dome & fallback drifting cloud wisps
    const { centerX, width, height } = this.stageBounds;
    const parallaxActive = !reducedMotion && matConfig.enableParallax;
    const parallaxGain = parallaxActive
      ? matConfig.parallaxStrength * (0.5 + matConfig.heightScale * 0.5)
      : 0;
    const skyAtmo = this.currentSkyAtmo;

    if (this.skyDomeController && this.skyDomeController.active) {
      this.skyDomeController.timeSec = this.weatherTimeSec;
      this.skyDomeController.cloudSpeed =
        0.55 + Math.max(0.2, windMul) * 0.65;
      this.skyDomeController.parallax = parallaxActive
        ? [
            this.currentPointerNx * parallaxGain,
            this.currentPointerNy * parallaxGain,
          ]
        : [0, 0];
    }

    if (
      this.dioramaCloudSprite &&
      this.dioramaCloudSprite.visible &&
      !reducedMotion
    ) {
      const cloudSpeed = 7.5 * (0.45 + Math.max(0.25, windMul) * 0.75);
      this.dioramaCloudSprite.tilePositionX += dtSec * cloudSpeed;
    }

    // 1b. Parallax & live optical DoF / Aerial Haze on Far Misty Cascade Horizon
    if (
      this.dioramaHorizonImage &&
      this.dioramaHorizonImage.visible &&
      diorama.farHorizon
    ) {
      const hDef = diorama.farHorizon;
      const shiftFactor = (hDef.parallaxFactor - 1) * parallaxGain;
      const hdx = -this.currentPointerNx * width * 0.0085 * shiftFactor;
      const hdy = -this.currentPointerNy * height * 0.005 * shiftFactor;
      this.dioramaHorizonImage.setPosition(
        centerX + hdx,
        this.normToStageY(hDef.yCenterNorm) + hdy,
      );
      if (this.dioramaHorizonFilter && skyAtmo) {
        this.dioramaHorizonFilter.dofBlur = matConfig.enableDepthOfField
          ? clamp(hDef.dofBlurBase * matConfig.dofStrength, 0, 1.55)
          : 0;
        const weatherHazeBoost =
          this.state.environment.weather === "light_rain"
            ? 1.32
            : this.state.environment.weather === "overcast"
              ? 1.15
              : 1.0;
        this.dioramaHorizonFilter.hazeAmount = matConfig.enableMipmapsAndLod
          ? clamp(
              hDef.aerialHazeBase *
                weatherHazeBoost *
                matConfig.aerialHazeStrength,
              0,
              0.72,
            )
          : 0;
      }
    }

    // 1c. Drift & depth-parallax volumetric mist ribbons between mountain, forest, and lawn planes
    for (const ribbon of this.managedMistRibbons) {
      if (!reducedMotion) {
        const speedScale = 0.5 + Math.max(0.2, windMul) * 0.65;
        ribbon.sprite.tilePositionX += dtSec * ribbon.def.driftSpeedPx * speedScale;
      }
      const shiftFactor = (ribbon.def.parallaxFactor - 1) * parallaxGain;
      const mdx = -this.currentPointerNx * width * 0.0085 * shiftFactor;
      const mdy = -this.currentPointerNy * height * 0.005 * shiftFactor;
      ribbon.sprite.setPosition(
        centerX + mdx,
        this.normToStageY(ribbon.def.yNorm) + mdy,
      );
    }

    // 2. Multi-plane 2.5D pointer parallax + independent per-tree GPU sway, DoF & rim lighting
    for (const entry of this.managedDioramaProps) {
      const { def } = entry;
      const bx = this.normToStageX(def.xNorm);
      const by = this.normToStageY(def.yNorm);
      const displayH = height * def.heightNorm;
      const displayW = displayH * entry.naturalAspect;

      let dx = 0;
      let dy = 0;
      if (parallaxGain > 0.001) {
        const shiftFactor = (def.parallaxFactor - 1) * parallaxGain;
        dx = -this.currentPointerNx * width * 0.0085 * shiftFactor;
        dy = -this.currentPointerNy * height * 0.005 * shiftFactor;
      }

      entry.image.setPosition(bx + dx, by + dy);
      entry.emissiveImage?.setPosition(bx + dx, by + dy);

      if (entry.contactShadowImage && def.contactShadow) {
        entry.contactShadowImage.setPosition(
          bx + dx,
          this.normToStageY(def.yNorm + def.contactShadow.offsetYNorm) + dy,
        );
      }
      if (entry.castShadowImage) {
        entry.castShadowImage.setPosition(bx + dx, by + dy);
        if (def.castShadow && skyAtmo) {
          const sunShadow = skyAtmo.sunShadow;
          const shadowAngle = sunShadow.skewX * 1.08;
          const shadowW = displayW * def.castShadow.widthFactor * 0.64;
          const shadowH =
            displayH *
            def.castShadow.lengthFactor *
            sunShadow.scaleY *
            (1 + Math.abs(sunShadow.skewX) * 0.55);
          entry.castShadowImage.setDisplaySize(shadowW, shadowH);
          entry.castShadowImage.setRotation(shadowAngle);
        }
      }

      const isRootedGroundProp = def.originY >= 0.5;
      if (entry.swayController) {
        const optMetrics = resolveDioramaPropOpticalMetrics({
          group: def.group,
          depth: def.depth,
          weather: this.state.environment.weather,
          enableMipmapsAndLod: matConfig.enableMipmapsAndLod,
          enableDepthOfField: matConfig.enableDepthOfField,
          dofStrength: matConfig.dofStrength,
          aerialHazeStrength: matConfig.aerialHazeStrength,
        });
        entry.swayController.timeSec = this.weatherTimeSec;
        entry.swayController.amplitude =
          !reducedMotion && isRootedGroundProp
            ? def.sway.amplitude * windMul
            : 0;
        entry.swayController.rimStrength =
          matConfig.enableRimLighting && skyAtmo ? skyAtmo.rimStrength : 0;
        entry.swayController.dofBlur = optMetrics.dofBlurAmount;
        entry.swayController.hazeAmount = optMetrics.aerialHazeAmount;
        entry.swayController.iblStrength = matConfig.enableEnvironmentReflections
          ? clamp(0.45 * matConfig.envReflectStrength, 0, 1.0)
          : 0;
      }

      // Hanging overhanging boughs gently rock around their top-corner pivot
      if (!isRootedGroundProp) {
        if (!reducedMotion && windMul > 0.001 && def.sway.amplitude > 0.0001) {
          const primary = Math.sin(
            tSec * def.sway.frequencyHz * Math.PI * 2 + def.sway.phase,
          );
          const secondary =
            Math.sin(
              tSec * def.sway.frequencyHz * 2.13 * Math.PI * 2 +
                def.sway.phase * 1.5,
            ) * 0.34;
          entry.image.setRotation(
            (primary + secondary) * def.sway.amplitude * 0.9 * windMul,
          );
        } else {
          entry.image.setRotation(0);
        }
      }

      if (def.attachedLight && entry.attachedLightIntensity > 0) {
        const lan = def.attachedLight;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx = bx + dx + (localU - def.originX) * displayW;
        const ly = by + dy + (lan.localV - def.originY) * displayH;
        entry.attachedLight?.setPosition(lx, ly);
        entry.attachedHalo?.setPosition(lx, ly);
        entry.attachedCone?.setPosition(lx, ly);
      }
    }
  }

  private layoutAtmosphereLamps(): void {
    const { width, height } = this.stageBounds;
    for (const lamp of this.managedAtmosphereLamps) {
      const sx = this.normToStageX(lamp.u);
      const sy = this.normToStageY(lamp.v);
      if (lamp.light) {
        lamp.light.setPosition(sx, sy);
        lamp.light.setRadius(width * lamp.lightRadiusNorm);
      }
      const haloPx = width * lamp.haloSizeNorm;
      lamp.haloImage.setPosition(sx, sy);
      lamp.haloImage.setDisplaySize(haloPx, haloPx);

      const coneH = height * lamp.coneHeightNorm;
      const coneW = Math.max(
        haloPx * 0.9,
        coneH * Math.tan(Math.min(1.18, lamp.coneSpreadRad * 0.65)) * 1.4,
      );
      lamp.coneImage.setPosition(sx, sy);
      lamp.coneImage.setDisplaySize(coneW, coneH);
    }
  }

  private layoutForegroundRgbaProps(): void {
    const { width, height } = this.stageBounds;
    for (const entry of this.managedForegroundProps) {
      const { def } = entry;
      const bx = this.normToStageX(def.xNorm);
      const by = this.normToStageY(def.yNorm);
      const displayH = height * def.heightNorm;
      const displayW = displayH * entry.naturalAspect;

      entry.image.setPosition(bx, by);
      entry.image.setDisplaySize(displayW, displayH);

      if (def.attachedLantern) {
        const lan = def.attachedLantern;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx = bx + (localU - def.originX) * displayW;
        const ly = by + (lan.localV - def.originY) * displayH;
        const haloPx = width * lan.haloSizeNorm;
        entry.attachedLight?.setPosition(lx, ly);
        entry.attachedLight?.setRadius(width * lan.lightRadiusNorm);
        entry.attachedHalo?.setPosition(lx, ly);
        entry.attachedHalo?.setDisplaySize(haloPx, haloPx);
        entry.attachedCone?.setPosition(lx, ly);
        entry.attachedCone?.setDisplaySize(haloPx * 2.1, height * 0.42);
      }
    }
  }

  private updateWeatherShaderUniforms(
    dtSec: number,
    reducedMotion: boolean,
  ): void {
    if (!reducedMotion) {
      this.weatherTimeSec += dtSec;
    }
    if (!this.weatherController || !this.currentAtmosphereUniforms) {
      return;
    }
    const rainRate = reducedMotion ? 1 : 1 - Math.exp(-3.2 * dtSec);
    this.smoothedRainIntensity +=
      (this.targetRainIntensity - this.smoothedRainIntensity) * rainRate;

    this.pushWeatherControllerUniforms();
  }

  private pushWeatherControllerUniforms(): void {
    const ctrl = this.weatherController;
    const uniforms = this.currentAtmosphereUniforms;
    if (!ctrl || !uniforms) {
      return;
    }
    const matConfig = resolveMaterialConfig(this.state.environment);
    const skyAtmo =
      this.currentSkyAtmo ??
      evaluateDioramaSkyAtmosphere(
        this.displayMinuteOfDay ?? this.state.environment.minuteOfDay,
        this.state.environment.weather,
      );
    const probe = skyAtmo.reflectionProbe;
    ctrl.timeSec = this.weatherTimeSec;
    ctrl.windStrength = matConfig.enableFoliageSway
      ? uniforms.windStrength * matConfig.windStrength
      : 0;
    ctrl.rainIntensity = matConfig.enableWetGroundShader
      ? clamp(this.smoothedRainIntensity, 0, 1)
      : 0;
    ctrl.nightFactor = uniforms.nightFactor;
    ctrl.blindsClosed = uniforms.blindsClosed ? 1 : 0;
    ctrl.qualityHigh = uniforms.qualityTier === "high" ? 1 : 0;
    const useCameraWindowGlass = Boolean(
      this.activeWindowPortal &&
        matConfig.enableLivingWindows &&
        matConfig.enableWindowRainGlass &&
        this.windowRainGlassController,
    );
    ctrl.dropScale = useCameraWindowGlass ? 0 : uniforms.glassDropScale;
    ctrl.lamps = this.currentShaderLamps;
    ctrl.envReflectStrength = matConfig.enableEnvironmentReflections
      ? clamp(probe.baseReflectStrength * matConfig.envReflectStrength, 0, 1.8)
      : 0;
    ctrl.skyTopColor = probe.skyTopRgb;
    ctrl.skyHorizonColor = probe.skyHorizonRgb;
    ctrl.sunGlowColor = probe.sunGlowRgb;
    ctrl.sunX = probe.sunX;
  }

  private pushWindowRainGlassUniforms(): void {
    const ctrl = this.windowRainGlassController;
    if (!ctrl) {
      return;
    }
    const matConfig = resolveMaterialConfig(this.state.environment);
    const portal = this.activeWindowPortal;
    const composition = this.currentComposition;
    const blindsClosed = Boolean(composition?.blindsClosed);
    const enabled = Boolean(
      portal &&
        matConfig.enableLivingWindows &&
        matConfig.enableWindowRainGlass &&
        !blindsClosed,
    );
    ctrl.enabled = enabled;
    if (!enabled || !portal) {
      return;
    }

    const cam = this.cameras.main;
    const zoom = Math.max(0.1, cam.zoom);
    const visW = cam.width / zoom;
    const visH = cam.height / zoom;
    const camCenterX = cam.scrollX + cam.width * 0.5;
    const camCenterY = cam.scrollY + cam.height * 0.5;
    const viewLeft = camCenterX - visW * 0.5;
    const viewTop = camCenterY - visH * 0.5;
    const stageLeft = this.stageBounds.centerX - this.stageBounds.width * 0.5;
    const stageTop = this.stageBounds.centerY - this.stageBounds.height * 0.5;
    const invW = 1 / Math.max(1, this.stageBounds.width);
    const invH = 1 / Math.max(1, this.stageBounds.height);

    const skyAtmo =
      this.currentSkyAtmo ??
      evaluateDioramaSkyAtmosphere(
        this.displayMinuteOfDay ?? this.state.environment.minuteOfDay,
        this.state.environment.weather,
      );
    const uniforms = this.currentAtmosphereUniforms;

    ctrl.stageUvRect = [
      (viewLeft - stageLeft) * invW,
      (viewTop - stageTop) * invH,
      visW * invW,
      visH * invH,
    ];
    ctrl.timeSec = this.weatherTimeSec;
    ctrl.rainIntensity = clamp(this.smoothedRainIntensity, 0, 1);
    ctrl.condensationStrength = clamp(matConfig.windowCondensationStrength, 0, 1.5);
    ctrl.nightFactor = uniforms?.nightFactor ?? 0;
    ctrl.blindsClosed = blindsClosed ? 1 : 0;
    ctrl.qualityHigh = uniforms?.qualityTier === "high" ? 1 : 0;
    ctrl.dropScale = portal.dropScale;
    ctrl.skyHorizonColor = skyAtmo.reflectionProbe.skyHorizonRgb;
    ctrl.sunGlowColor = skyAtmo.reflectionProbe.sunGlowRgb;
  }

  private updateForegroundRgbaProps(
    tSec: number,
    matConfig: SurfaceMaterialConfig,
    reducedMotion: boolean,
  ): void {
    if (this.managedForegroundProps.length === 0) {
      return;
    }
    const { width, height } = this.stageBounds;
    const windMul =
      (this.currentAtmosphereUniforms?.windStrength ?? 0.65) *
      matConfig.windStrength;
    const enableSway =
      !reducedMotion &&
      matConfig.enableSpringBones &&
      matConfig.enableFoliageSway;

    for (const entry of this.managedForegroundProps) {
      const { def } = entry;
      const bx = this.normToStageX(def.xNorm);
      const by = this.normToStageY(def.yNorm);
      const displayH = height * def.heightNorm;
      const displayW = displayH * entry.naturalAspect;

      let dx = 0;
      let dy = 0;
      if (!reducedMotion && matConfig.enableParallax) {
        const shiftFactor =
          (def.parallaxFactor - 1) *
          matConfig.parallaxStrength *
          (0.5 + matConfig.heightScale * 0.5);
        dx = -this.currentPointerNx * width * 0.0085 * shiftFactor;
        dy = -this.currentPointerNy * height * 0.0055 * shiftFactor;
      }

      entry.image.setPosition(bx + dx, by + dy);

      if (enableSway && def.swayAmplitudeRad > 0.0001) {
        const primary = Math.sin(
          tSec * def.swayFrequencyHz * Math.PI * 2 + def.swayPhaseOffset,
        );
        const secondary =
          Math.sin(
            tSec * def.swayFrequencyHz * 2.17 * Math.PI * 2 +
              def.swayPhaseOffset * 1.6,
          ) * 0.34;
        const rot = (primary + secondary) * def.swayAmplitudeRad * windMul;
        entry.image.setRotation(rot);
      } else {
        entry.image.setRotation(0);
      }

      if (def.attachedLantern) {
        const lan = def.attachedLantern;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx = bx + dx + (localU - def.originX) * displayW;
        const ly = by + dy + (lan.localV - def.originY) * displayH;
        entry.attachedLight?.setPosition(lx, ly);
        entry.attachedHalo?.setPosition(lx, ly);
        entry.attachedCone?.setPosition(lx, ly);
      }
    }
  }

  private updateForegroundParallax(
    matConfig: SurfaceMaterialConfig,
    reducedMotion: boolean,
  ): void {
    if (!this.foregroundSliceImage || !this.foregroundSliceImage.visible) {
      return;
    }
    const { centerX, centerY, width, height } = this.stageBounds;
    if (reducedMotion || !matConfig.enableParallax) {
      this.foregroundSliceImage.setPosition(centerX, centerY);
      return;
    }
    const shiftFactor =
      (this.foregroundParallaxBoost - 1) *
      matConfig.parallaxStrength *
      (0.5 + matConfig.heightScale * 0.5);
    const dx = -this.currentPointerNx * width * 0.006 * shiftFactor;
    const dy = -this.currentPointerNy * height * 0.004 * shiftFactor;
    this.foregroundSliceImage.setPosition(centerX + dx, centerY + dy);
  }

  private applyCameraTransform(matConfig: SurfaceMaterialConfig): void {
    const cam = this.cameras.main;
    const vw = this.scale.width || 1440;
    const vh = this.scale.height || 900;

    cam.setZoom(this.currentZoom);

    const parallaxMul = matConfig.enableParallax
      ? matConfig.parallaxStrength * (0.45 + matConfig.heightScale * 0.55)
      : 0;
    const maxParallaxX = this.stageBounds.width * 0.011 * parallaxMul;
    const maxParallaxY = this.stageBounds.height * 0.008 * parallaxMul;
    const parallaxX = this.currentPointerNx * maxParallaxX;
    const parallaxY = this.currentPointerNy * maxParallaxY;

    const focusWorldX = this.normToStageX(this.currentFocusX) + parallaxX;
    const focusWorldY = this.normToStageY(this.currentFocusY) + parallaxY;

    const halfVisW = vw / (2 * this.currentZoom);
    const halfVisH = vh / (2 * this.currentZoom);
    const minWorldX =
      this.stageBounds.centerX - this.stageBounds.width / 2 + halfVisW;
    const maxWorldX =
      this.stageBounds.centerX + this.stageBounds.width / 2 - halfVisW;
    const minWorldY =
      this.stageBounds.centerY - this.stageBounds.height / 2 + halfVisH;
    const maxWorldY =
      this.stageBounds.centerY + this.stageBounds.height / 2 - halfVisH;

    const clampedX =
      minWorldX <= maxWorldX
        ? clamp(focusWorldX, minWorldX, maxWorldX)
        : this.stageBounds.centerX;
    const clampedY =
      minWorldY <= maxWorldY
        ? clamp(focusWorldY, minWorldY, maxWorldY)
        : this.stageBounds.centerY;

    cam.centerOn(clampedX, clampedY);
  }

  private computeHorizonTintInt(
    composition: ResolvedViewComposition | null,
    weather: SceneEnvironmentInput["weather"],
  ): number {
    const dayTint =
      weather === "light_rain"
        ? 0x8ea0b2
        : weather === "overcast"
          ? 0xaebbc6
          : 0xd4dde4;
    if (!composition) {
      return dayTint;
    }
    return blendPhaseColorInt(
      composition.dayPhase.phaseWeights,
      0xc4b0be,
      dayTint,
      0xd6a692,
      0x4b5c82,
    );
  }

  private syncManagedAtmosphereLamps(
    uniforms: ResolvedAtmosphereUniforms,
    matConfig: SurfaceMaterialConfig,
    rainMistBoost: number,
    emissiveScale: number,
    packedLamps: PackedShaderLamp[],
  ): void {
    if (!matConfig.enableStandaloneLamps) {
      if (this.managedAtmosphereLamps.length > 0) {
        this.destroyAtmosphereLamps();
      }
      return;
    }

    const canReuse =
      this.managedAtmosphereLamps.length === uniforms.activeLamps.length &&
      uniforms.activeLamps.every(
        (lampDef, idx) =>
          this.managedAtmosphereLamps[idx]?.lampId === lampDef.lampId,
      );

    if (canReuse) {
      for (let i = 0; i < uniforms.activeLamps.length; i += 1) {
        const lampDef = uniforms.activeLamps[i];
        const entry = this.managedAtmosphereLamps[i];
        if (!lampDef || !entry) continue;
        const eff = lampDef.effectiveIntensity;
        entry.effectiveIntensity = eff;
        if (entry.light) {
          entry.light.setIntensity(
            eff > 0.005 ? clamp(eff * 0.85, 0, 1.15) : 0,
          );
        }
        const haloAlpha =
          eff > 0.005 && emissiveScale > 0.01
            ? clamp(eff * 0.78 * emissiveScale, 0, 0.92)
            : 0;
        entry.haloImage.setVisible(haloAlpha > 0.005).setAlpha(haloAlpha);
        const coneAlpha =
          eff > 0.005 && emissiveScale > 0.01
            ? clamp(eff * 0.42 * rainMistBoost * emissiveScale, 0, 0.62)
            : 0;
        entry.coneImage.setVisible(coneAlpha > 0.005).setAlpha(coneAlpha);

        if (
          eff > 0.005 &&
          lampDef.groundReflectV !== undefined &&
          packedLamps.length < 5
        ) {
          packedLamps.push({
            u: lampDef.u,
            v: lampDef.v,
            groundReflectV: lampDef.groundReflectV,
            intensity: clamp(eff, 0, 1.3),
          });
        }
      }
      return;
    }

    this.destroyAtmosphereLamps();
    for (const lampDef of uniforms.activeLamps) {
      const eff = lampDef.effectiveIntensity;
      const colorInt = hexToInt(lampDef.colorHex);
      const sx = this.normToStageX(lampDef.u);
      const sy = this.normToStageY(lampDef.v);

      let light: Phaser.GameObjects.Light | null = null;
      if (lampDef.lightRadiusNorm > 0.01) {
        light = this.lights.addLight(
          sx,
          sy,
          this.stageBounds.width * lampDef.lightRadiusNorm,
          colorInt,
          eff > 0.005 ? clamp(eff * 0.85, 0, 1.15) : 0,
        );
        light.setZNormal(0.24);
        light.setCone(
          lampDef.coneAngleRad,
          lampDef.coneSpreadRad * 0.48,
          lampDef.coneSpreadRad,
        );
      }

      const haloImage = this.add.image(sx, sy, "away_lamp_halo");
      haloImage.setDepth(25);
      haloImage.setBlendMode(Phaser.BlendModes.ADD);
      haloImage.setLighting(false);
      haloImage.setTint(colorInt);
      const haloAlpha =
        eff > 0.005 && emissiveScale > 0.01
          ? clamp(eff * 0.78 * emissiveScale, 0, 0.92)
          : 0;
      haloImage.setVisible(haloAlpha > 0.005).setAlpha(haloAlpha);

      const coneImage = this.add.image(sx, sy, "away_lamp_mist_cone");
      coneImage.setOrigin(0.5, 0.04);
      coneImage.setDepth(23);
      coneImage.setBlendMode(Phaser.BlendModes.ADD);
      coneImage.setLighting(false);
      coneImage.setTint(colorInt);
      coneImage.setRotation(lampDef.coneAngleRad - Math.PI * 0.5);
      const coneAlpha =
        eff > 0.005 && emissiveScale > 0.01
          ? clamp(eff * 0.42 * rainMistBoost * emissiveScale, 0, 0.62)
          : 0;
      coneImage.setVisible(coneAlpha > 0.005).setAlpha(coneAlpha);

      this.managedAtmosphereLamps.push({
        lampId: lampDef.lampId,
        u: lampDef.u,
        v: lampDef.v,
        colorInt,
        haloSizeNorm: lampDef.haloSizeNorm,
        coneHeightNorm: lampDef.coneHeightNorm,
        coneSpreadRad: lampDef.coneSpreadRad,
        coneAngleRad: lampDef.coneAngleRad,
        lightRadiusNorm: lampDef.lightRadiusNorm,
        effectiveIntensity: eff,
        light,
        haloImage,
        coneImage,
      });

      if (
        eff > 0.005 &&
        lampDef.groundReflectV !== undefined &&
        packedLamps.length < 5
      ) {
        packedLamps.push({
          u: lampDef.u,
          v: lampDef.v,
          groundReflectV: lampDef.groundReflectV,
          intensity: clamp(eff, 0, 1.3),
        });
      }
    }
  }

  private updateForegroundLanternIntensitiesInPlace(
    fgLampNightStrength: number,
    rainMistBoost: number,
    emissiveScale: number,
    packedLamps: PackedShaderLamp[],
  ): void {
    for (const entry of this.managedForegroundProps) {
      const { def } = entry;
      if (!def.attachedLantern) continue;
      const lan = def.attachedLantern;
      const effectiveInt = lan.lightIntensity * fgLampNightStrength;
      entry.attachedLanternIntensity = effectiveInt;
      if (entry.attachedLight) {
        entry.attachedLight.setIntensity(
          effectiveInt > 0.005 ? clamp(effectiveInt * 0.88, 0, 1.2) : 0,
        );
      }
      if (entry.attachedHalo) {
        const haloAlpha =
          effectiveInt > 0.005 && emissiveScale > 0.01
            ? clamp(effectiveInt * 0.84 * emissiveScale, 0, 0.94)
            : 0;
        entry.attachedHalo.setVisible(haloAlpha > 0.005).setAlpha(haloAlpha);
      }
      if (entry.attachedCone) {
        const coneAlpha =
          effectiveInt > 0.005 && emissiveScale > 0.01
            ? clamp(
                effectiveInt * 0.44 * rainMistBoost * emissiveScale,
                0,
                0.66,
              )
            : 0;
        entry.attachedCone.setVisible(coneAlpha > 0.005).setAlpha(coneAlpha);
      }
      if (effectiveInt > 0.005 && packedLamps.length < 5) {
        const displayH = this.stageBounds.height * def.heightNorm;
        const displayW = displayH * entry.naturalAspect;
        const localU = def.flipX ? 1 - lan.localU : lan.localU;
        const lx =
          this.normToStageX(def.xNorm) + (localU - def.originX) * displayW;
        const ly =
          this.normToStageY(def.yNorm) + (lan.localV - def.originY) * displayH;
        const uStage =
          0.5 + (lx - this.stageBounds.centerX) / this.stageBounds.width;
        const vStage =
          0.5 + (ly - this.stageBounds.centerY) / this.stageBounds.height;
        packedLamps.push({
          u: clamp(uStage, 0.01, 0.99),
          v: clamp(vStage, 0.01, 0.99),
          groundReflectV: lan.groundReflectV,
          intensity: clamp(effectiveInt, 0, 1.3),
        });
      }
    }
  }

  private syncDioramaMistRibbonsInPlace(
    diorama: SceneDioramaDefinition,
    skyAtmo: DioramaSkyAtmosphere,
    matConfig: SurfaceMaterialConfig,
  ): void {
    const enabled = matConfig.enableDepthMist && matConfig.mistDensity > 0.01;
    const mistTint = hexToInt(skyAtmo.mistHex);

    const canReuse =
      this.managedMistRibbons.length === diorama.mistRibbons.length &&
      diorama.mistRibbons.every(
        (def, idx) => this.managedMistRibbons[idx]?.def.mistId === def.mistId,
      );

    if (canReuse) {
      for (let i = 0; i < diorama.mistRibbons.length; i += 1) {
        const mistDef = diorama.mistRibbons[i];
        const entry = this.managedMistRibbons[i];
        if (!mistDef || !entry) continue;
        const alpha = enabled
          ? clamp(
              mistDef.baseAlpha * skyAtmo.mistDensity * matConfig.mistDensity,
              0,
              0.74,
            )
          : 0;
        entry.sprite
          .setVisible(alpha > 0.005)
          .setTint(mistTint)
          .setAlpha(alpha);
      }
      return;
    }

    this.destroyDioramaMistRibbons();
    for (const mistDef of diorama.mistRibbons) {
      const alpha = enabled
        ? clamp(
            mistDef.baseAlpha * skyAtmo.mistDensity * matConfig.mistDensity,
            0,
            0.74,
          )
        : 0;
      const sprite = this.add.tileSprite(
        this.stageBounds.centerX,
        this.normToStageY(mistDef.yNorm),
        this.stageBounds.width * 1.08,
        this.stageBounds.height * mistDef.heightNorm,
        "away_depth_mist_ribbon",
      );
      sprite.setDepth(mistDef.depth);
      sprite.setLighting(false);
      sprite.setTint(mistTint);
      sprite.setVisible(alpha > 0.005).setAlpha(alpha);
      this.managedMistRibbons.push({ def: mistDef, sprite });
    }
  }

  private syncDioramaGodRaysInPlace(
    diorama: SceneDioramaDefinition,
    skyAtmo: DioramaSkyAtmosphere,
    matConfig: SurfaceMaterialConfig,
  ): void {
    const enabled = matConfig.enableGodRays && skyAtmo.godRayAlpha > 0.005;
    const rayTint = hexToInt(skyAtmo.godRayHex);
    const mistScatterBoost = matConfig.enableDepthMist
      ? 0.78 + clamp(matConfig.mistDensity, 0, 2) * 0.24
      : 0.72;
    const rayGain =
      (0.55 + clamp(matConfig.emissiveIntensity, 0.2, 1.4) * 0.45) *
      mistScatterBoost;

    const canReuse =
      this.managedGodRays.length === diorama.godRays.length &&
      diorama.godRays.every(
        (def, idx) => this.managedGodRays[idx]?.def.rayId === def.rayId,
      );

    if (canReuse) {
      for (let i = 0; i < diorama.godRays.length; i += 1) {
        const rayDef = diorama.godRays[i];
        const entry = this.managedGodRays[i];
        if (!rayDef || !entry) continue;
        const alpha = enabled
          ? clamp(skyAtmo.godRayAlpha * rayDef.intensityMul * rayGain, 0, 0.65)
          : 0;
        entry.image
          .setVisible(alpha > 0.005)
          .setTint(rayTint)
          .setAlpha(alpha);
      }
      return;
    }

    this.destroyDioramaGodRays();
    for (const rayDef of diorama.godRays) {
      const alpha = enabled
        ? clamp(skyAtmo.godRayAlpha * rayDef.intensityMul * rayGain, 0, 0.65)
        : 0;
      const rayImg = this.add.image(
        this.normToStageX(rayDef.xNorm),
        this.normToStageY(rayDef.yNorm),
        "away_god_ray",
      );
      rayImg.setDepth(26.0);
      rayImg.setBlendMode(Phaser.BlendModes.ADD);
      rayImg.setLighting(false);
      rayImg.setTint(rayTint);
      rayImg.setRotation(rayDef.rotationRad);
      rayImg.setVisible(alpha > 0.005).setAlpha(alpha);
      this.managedGodRays.push({ def: rayDef, image: rayImg });
    }
  }

  private updateDioramaPropsAtmosphereInPlace(
    skyAtmo: DioramaSkyAtmosphere,
    env: SceneEnvironmentInput,
    matConfig: SurfaceMaterialConfig,
    windMul: number,
    rainMistBoost: number,
    mistVolumetricBoost: number,
    emissiveScale: number,
    packedLamps: PackedShaderLamp[],
  ): void {
    const reducedMotion = Boolean(env.reducedMotion);
    for (const entry of this.managedDioramaProps) {
      const { def } = entry;
      if (entry.swayController) {
        const optMetrics = resolveDioramaPropOpticalMetrics({
          group: def.group,
          depth: def.depth,
          weather: env.weather,
          enableMipmapsAndLod: matConfig.enableMipmapsAndLod,
          enableDepthOfField: matConfig.enableDepthOfField,
          dofStrength: matConfig.dofStrength,
          aerialHazeStrength: matConfig.aerialHazeStrength,
        });
        const isRootedGroundProp = def.originY >= 0.5;
        entry.swayController.amplitude =
          !reducedMotion && isRootedGroundProp ? def.sway.amplitude * windMul : 0;
        entry.swayController.rimStrength = matConfig.enableRimLighting
          ? skyAtmo.rimStrength
          : 0;
        entry.swayController.rimColor = skyAtmo.rimColorRgb;
        entry.swayController.rimDir = [
          skyAtmo.sunShadow.skewX >= 0 ? -0.72 : 0.72,
          0.7,
        ];
        entry.swayController.dofBlur = optMetrics.dofBlurAmount;
        entry.swayController.hazeAmount = optMetrics.aerialHazeAmount;
        entry.swayController.hazeColor = skyAtmo.mistRgb;
        entry.swayController.iblStrength = matConfig.enableEnvironmentReflections
          ? clamp(0.45 * matConfig.envReflectStrength, 0, 1.0)
          : 0;
        entry.swayController.skyBounceColor = skyAtmo.midRgb;
      }
      if (entry.emissiveImage) {
        const alpha =
          emissiveScale > 0.01 && skyAtmo.lampNightStrength > 0.005
            ? clamp(skyAtmo.lampNightStrength * 0.96 * emissiveScale, 0, 1)
            : 0;
        entry.emissiveImage.setVisible(alpha > 0.005).setAlpha(alpha);
      }
      if (entry.castShadowImage && def.castShadow) {
        const showCast =
          matConfig.enableSunCastShadows && skyAtmo.sunShadow.visible;
        entry.castShadowImage
          .setVisible(showCast)
          .setAlpha(
            showCast
              ? clamp(
                  def.castShadow.opacity * skyAtmo.sunShadow.opacity * 2.1,
                  0,
                  0.56,
                )
              : 0,
          );
      }
      if (def.attachedLight) {
        const lan = def.attachedLight;
        const lampActiveFactor = lan.duskNightOnly
          ? skyAtmo.lampNightStrength
          : 1.0;
        const effectiveInt = lan.lightIntensity * lampActiveFactor;
        entry.attachedLightIntensity = effectiveInt;
        if (entry.attachedLight) {
          entry.attachedLight.setIntensity(
            effectiveInt > 0.005 ? clamp(effectiveInt * 0.9, 0, 1.25) : 0,
          );
        }
        if (entry.attachedHalo) {
          const haloAlpha =
            effectiveInt > 0.005 && emissiveScale > 0.01
              ? clamp(effectiveInt * 0.86 * emissiveScale, 0, 0.95)
              : 0;
          entry.attachedHalo.setVisible(haloAlpha > 0.005).setAlpha(haloAlpha);
        }
        if (entry.attachedCone) {
          const coneAlpha =
            effectiveInt > 0.005 && emissiveScale > 0.01
              ? clamp(
                  effectiveInt *
                    0.44 *
                    rainMistBoost *
                    mistVolumetricBoost *
                    emissiveScale,
                  0,
                  0.76,
                )
              : 0;
          entry.attachedCone.setVisible(coneAlpha > 0.005).setAlpha(coneAlpha);
        }
        if (effectiveInt > 0.005 && packedLamps.length < 5) {
          const displayH = this.stageBounds.height * def.heightNorm;
          const displayW = displayH * entry.naturalAspect;
          const localU = def.flipX ? 1 - lan.localU : lan.localU;
          const lx =
            this.normToStageX(def.xNorm) + (localU - def.originX) * displayW;
          const ly =
            this.normToStageY(def.yNorm) + (lan.localV - def.originY) * displayH;
          const uStage =
            0.5 + (lx - this.stageBounds.centerX) / this.stageBounds.width;
          const vStage =
            0.5 + (ly - this.stageBounds.centerY) / this.stageBounds.height;
          packedLamps.push({
            u: clamp(uStage, 0.01, 0.99),
            v: clamp(vStage, 0.01, 0.99),
            groundReflectV: lan.groundReflectV,
            intensity: clamp(effectiveInt, 0, 1.3),
          });
        }
      }
    }
  }

  /**
   * Zero-allocation synchronous 60fps atmosphere update executed while
   * displayMinuteOfDay glides smoothly toward targetMinuteOfDay.
   */
  private applyLiveTimeOfDayFrame(minuteOfDay: number): void {
    const activeView = this.resolveActiveView();
    if (!activeView || this.isDestroyed || !this.isSceneReady) {
      return;
    }

    const env = this.state.environment;
    const matConfig = resolveMaterialConfig(env);
    const composition = resolveViewLayerComposition({
      viewId: activeView.viewId,
      minuteOfDay,
      weather: env.weather,
      mutableProps: env.mutableProps,
    });
    this.currentComposition = composition;

    this.syncLiveShellOverlays(composition, env, matConfig, minuteOfDay);
    this.syncBlinds(composition);
    this.syncLighting(composition);
    this.syncPracticalEmitters(composition, matConfig);
    this.syncCameraGrading(composition, env.weather, minuteOfDay);

    if (this.dustParticles && this.dustParticles.emitting) {
      const pw = composition.dayPhase.phaseWeights;
      this.dustParticles.setParticleTint(
        blendPhaseColorInt(pw, 0xffe4b8, 0xfff0cc, 0xffc684, 0x9ec0f4),
      );
    }

    const propTags: Record<string, string | undefined> = {};
    for (const [propId, propState] of Object.entries(
      env.mutableProps.propsById,
    )) {
      propTags[propId] = propState.stateTag;
    }

    const uniforms = evaluateSceneShaderUniforms({
      viewId: activeView.viewId,
      minuteOfDay,
      weather: env.weather,
      blindsClosed: composition.blindsClosed,
      reducedMotion: Boolean(env.reducedMotion),
      lowEndMode: Boolean(env.lowEndMode),
      propTags,
    });
    this.currentAtmosphereUniforms = uniforms;

    const packedLamps: PackedShaderLamp[] = [];
    const rainMistBoost = 0.55 + uniforms.rainIntensity * 0.65;
    const emissiveScale = matConfig.enableEmissiveGlow
      ? clamp(matConfig.emissiveIntensity, 0.0, 1.35)
      : 0;

    this.syncManagedAtmosphereLamps(
      uniforms,
      matConfig,
      rainMistBoost,
      emissiveScale,
      packedLamps,
    );

    const pw = composition.dayPhase.phaseWeights;
    const fgLampNightStrength = Math.min(
      1,
      Math.max(
        pw.night * 1.0 + pw.sunset * 0.78 + pw.dawn * 0.56,
        env.weather === "light_rain" ? 0.44 : 0.0,
      ),
    );
    this.updateForegroundLanternIntensitiesInPlace(
      fgLampNightStrength,
      rainMistBoost,
      emissiveScale,
      packedLamps,
    );

    if (this.currentDiorama) {
      const diorama = this.currentDiorama;
      const skyAtmo = evaluateDioramaSkyAtmosphere(minuteOfDay, env.weather);
      this.currentSkyAtmo = skyAtmo;

      const useSkyShader =
        this.skyDomeSupported && matConfig.enableSkyDomeShader;
      if (diorama.hasSkyCutoutBase && matConfig.enableSkyLayer) {
        if (useSkyShader && this.skyDomeController) {
          this.skyDomeController.active = true;
          this.skyDomeController.topColor = skyAtmo.topRgb;
          this.skyDomeController.midColor = skyAtmo.midRgb;
          this.skyDomeController.horizonColor = skyAtmo.horizonRgb;
          this.skyDomeController.cloudColor = skyAtmo.cloudRgb;
          this.skyDomeController.sunColor = skyAtmo.sunGlowRgb;
          this.skyDomeController.sunPos = skyAtmo.sunUv;
          this.skyDomeController.sunStrength = skyAtmo.sunStrength;
          this.skyDomeController.isMoon = skyAtmo.isMoon ? 1 : 0;
          this.skyDomeController.cloudCoverage = skyAtmo.cloudAlpha;
          this.skyDomeController.starAlpha = skyAtmo.starAlpha;
        } else if (this.dioramaSkyCanvas) {
          const skySig = `${skyAtmo.topHex}_${skyAtmo.midHex}_${skyAtmo.horizonHex}`;
          if (skySig !== this.dioramaSkySignature) {
            paintDioramaSkyCanvas(
              this.dioramaSkyCanvas,
              skyAtmo.topHex,
              skyAtmo.midHex,
              skyAtmo.horizonHex,
            );
            const skyTex = this.textures.get("away_diorama_sky_live");
            if (skyTex instanceof Phaser.Textures.CanvasTexture) {
              skyTex.refresh();
            }
            this.dioramaSkySignature = skySig;
          }
          this.dioramaStarsImage
            ?.setVisible(skyAtmo.starAlpha > 0.02)
            .setAlpha(skyAtmo.starAlpha);
          this.dioramaCloudSprite
            ?.setVisible(skyAtmo.cloudAlpha > 0.02)
            .setTint(hexToInt(skyAtmo.cloudHex))
            .setAlpha(skyAtmo.cloudAlpha);
        }
      }

      if (this.dioramaHorizonImage && this.dioramaHorizonImage.visible) {
        this.dioramaHorizonImage.setTint(
          this.computeHorizonTintInt(composition, env.weather),
        );
        if (this.dioramaHorizonFilter) {
          this.dioramaHorizonFilter.hazeColor = skyAtmo.mistRgb;
          this.dioramaHorizonFilter.skyBounceColor = skyAtmo.midRgb;
        }
      }

      this.syncDioramaMistRibbonsInPlace(diorama, skyAtmo, matConfig);
      this.syncDioramaGodRaysInPlace(diorama, skyAtmo, matConfig);

      const windMul = matConfig.enableFoliageSway
        ? diorama.baseWindStrength *
          matConfig.windStrength *
          (env.weather === "light_rain"
            ? 1.45
            : env.weather === "overcast"
              ? 1.15
              : 1.0)
        : 0;
      const mistVolumetricBoost = matConfig.enableDepthMist
        ? 0.72 + skyAtmo.mistDensity * clamp(matConfig.mistDensity, 0, 2) * 0.62
        : 0.62;

      this.updateDioramaPropsAtmosphereInPlace(
        skyAtmo,
        env,
        matConfig,
        windMul,
        rainMistBoost,
        mistVolumetricBoost,
        emissiveScale,
        packedLamps,
      );
    }

    this.currentShaderLamps = packedLamps;
    this.pushWeatherControllerUniforms();
    this.pushWindowRainGlassUniforms();
  }

  private clearStageVisuals(): void {
    this.currentComposition = null;
    this.inFlightStructuralSig = null;
    this.renderedStructuralSig = null;
    this.displayMinuteOfDay = null;
    this.activeRenderedViewId = null;
    this.activeWindowPortal = null;
    this.lastParticlePortalSig = "";
    if (this.windowRainGlassController) {
      this.windowRainGlassController.enabled = false;
    }
    if (this.shellImage) this.shellImage.setVisible(false);
    if (this.foregroundSliceImage) this.foregroundSliceImage.setVisible(false);
    if (this.windowTintImage) this.windowTintImage.setVisible(false);
    if (this.shellEmissiveImage) this.shellEmissiveImage.setVisible(false);
    if (this.blindsImage) this.blindsImage.setVisible(false);
    if (this.blindsSlitImage) this.blindsSlitImage.setVisible(false);
    for (const emitter of this.managedEmitters) emitter.image.destroy();
    this.managedEmitters = [];
    for (const fx of this.managedFxSprites) fx.sprite.destroy();
    this.managedFxSprites = [];
    for (const zone of this.hotspotZones) zone.destroy();
    this.hotspotZones = [];
    this.destroyAtmosphereLamps();
    this.destroyForegroundRgbaProps();
    this.destroyDioramaVisuals();
    this.currentDiorama = null;
    this.currentSkyAtmo = null;
    this.currentAtmosphereUniforms = null;
    this.currentShaderLamps = [];
    this.rapierGraphics?.clear();
  }
}

