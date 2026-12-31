import type {
  ArchitecturalGeometryProfile,
  EmissiveProfile,
} from "../../world/sceneAnchors";
import type { RapierHangingPropDef } from "../physics/springAndRapier";
import {
  DEFAULT_PAINTERLY_UNIFIER_CONFIG,
  resolvePainterlyPreset,
  type PainterlyUnifierConfig,
  type PainterlyUnifierPresetId,
} from "../shaders/painterlyUnifierShader";
import {
  DEFAULT_PORTRAIT_PBR_CONFIG,
  type PortraitPbrConfig,
} from "../shaders/portraitPbrMaterial";

/**
 * Configurable 2D PBR-Lite material & multi-layer diorama channels supported across
 * every scene layer (sky, background flora, clean architecture, shadows, foreground props).
 */
export interface SurfaceMaterialConfig {
  readonly normalStrength: number;
  readonly heightScale: number;
  readonly aoStrength: number;
  readonly emissiveIntensity: number;
  readonly parallaxStrength: number;
  readonly windStrength: number;
  readonly mistDensity: number;
  readonly bloomIntensity: number;
  readonly dofStrength: number;
  readonly aerialHazeStrength: number;
  readonly envReflectStrength: number;
  readonly enablePhysicsProps: boolean;
  readonly enableSpringBones: boolean;
  readonly enableSkyLayer: boolean;
  readonly enableSkyDomeShader: boolean;
  readonly enableFarHorizon: boolean;
  readonly enableDepthMist: boolean;
  readonly enableEnvironmentReflections: boolean;
  readonly enableOpticalBloom: boolean;
  readonly enableDepthOfField: boolean;
  readonly enableMipmapsAndLod: boolean;
  readonly enableAtmosphericMotes: boolean;
  readonly enableFloraLayers: boolean;
  readonly enableStandaloneLamps: boolean;
  readonly enableForegroundBoughs: boolean;
  readonly enableFallingLeaves: boolean;
  readonly enableNormalMaps: boolean;
  readonly enableAmbientOcclusion: boolean;
  readonly enableContactShadows: boolean;
  readonly enableSunCastShadows: boolean;
  readonly enableEmissiveGlow: boolean;
  readonly enableRimLighting: boolean;
  readonly enableGodRays: boolean;
  readonly enableFoliageSway: boolean;
  readonly enableWetGroundShader: boolean;
  readonly enableLivingWindows: boolean;
  readonly enableWindowRainGlass: boolean;
  readonly windowCondensationStrength: number;
  readonly enableParallax: boolean;
  readonly enablePainterlyUnifier: boolean;
  readonly painterlyStrength: number;
  readonly painterlyBrushRadius: number;
  readonly painterlyEdgePreservation: number;
  readonly painterlyCanvasGrain: number;
  readonly painterlyColorHarmony: number;
  readonly enablePortraitPbr: boolean;
  readonly portraitPbrNormalDepth: number;
  readonly portraitPbrAoStrength: number;
  readonly portraitPbrSpecularStrength: number;
  readonly portraitPbrWetness: number;
  readonly portraitPbrEmissiveRimStrength: number;
}

export type PortraitPbrPresetId =
  | "off"
  | "dry_studio"
  | "rainy_alderbrook"
  | "neon_dusk";

export const DEFAULT_SURFACE_MATERIAL_CONFIG: SurfaceMaterialConfig = {
  normalStrength: 1.0,
  heightScale: 0.65,
  aoStrength: 0.58,
  emissiveIntensity: 1.0,
  parallaxStrength: 1.0,
  windStrength: 1.0,
  mistDensity: 1.0,
  bloomIntensity: 1.0,
  dofStrength: 1.0,
  aerialHazeStrength: 1.0,
  envReflectStrength: 1.0,
  enablePhysicsProps: true,
  enableSpringBones: true,
  enableSkyLayer: true,
  enableSkyDomeShader: true,
  enableFarHorizon: true,
  enableDepthMist: true,
  enableEnvironmentReflections: true,
  enableOpticalBloom: true,
  enableDepthOfField: true,
  enableMipmapsAndLod: true,
  enableAtmosphericMotes: true,
  enableFloraLayers: true,
  enableStandaloneLamps: true,
  enableForegroundBoughs: true,
  enableFallingLeaves: true,
  enableNormalMaps: true,
  enableAmbientOcclusion: true,
  enableContactShadows: true,
  enableSunCastShadows: true,
  enableEmissiveGlow: true,
  enableRimLighting: true,
  enableGodRays: true,
  enableFoliageSway: true,
  enableWetGroundShader: true,
  enableLivingWindows: true,
  enableWindowRainGlass: true,
  windowCondensationStrength: 0.75,
  enableParallax: true,
  enablePainterlyUnifier: DEFAULT_PAINTERLY_UNIFIER_CONFIG.enabled,
  painterlyStrength: DEFAULT_PAINTERLY_UNIFIER_CONFIG.strength,
  painterlyBrushRadius: DEFAULT_PAINTERLY_UNIFIER_CONFIG.brushRadius,
  painterlyEdgePreservation: DEFAULT_PAINTERLY_UNIFIER_CONFIG.edgePreservation,
  painterlyCanvasGrain: DEFAULT_PAINTERLY_UNIFIER_CONFIG.canvasGrain,
  painterlyColorHarmony: DEFAULT_PAINTERLY_UNIFIER_CONFIG.colorHarmony,
  enablePortraitPbr: DEFAULT_PORTRAIT_PBR_CONFIG.enabled,
  portraitPbrNormalDepth: DEFAULT_PORTRAIT_PBR_CONFIG.normalDepth,
  portraitPbrAoStrength: DEFAULT_PORTRAIT_PBR_CONFIG.aoStrength,
  portraitPbrSpecularStrength: DEFAULT_PORTRAIT_PBR_CONFIG.specularStrength,
  portraitPbrWetness: DEFAULT_PORTRAIT_PBR_CONFIG.wetness,
  portraitPbrEmissiveRimStrength:
    DEFAULT_PORTRAIT_PBR_CONFIG.emissiveRimStrength,
};

export function extractPainterlyConfigFromMaterial(
  config: SurfaceMaterialConfig,
): PainterlyUnifierConfig {
  return {
    enabled: config.enablePainterlyUnifier,
    strength: config.painterlyStrength,
    brushRadius: config.painterlyBrushRadius,
    edgePreservation: config.painterlyEdgePreservation,
    canvasGrain: config.painterlyCanvasGrain,
    colorHarmony: config.painterlyColorHarmony,
  };
}

export function applyPainterlyPresetToMaterial(
  config: SurfaceMaterialConfig,
  presetId: PainterlyUnifierPresetId,
): SurfaceMaterialConfig {
  const preset = resolvePainterlyPreset(presetId);
  return {
    ...config,
    enablePainterlyUnifier: preset.enabled,
    painterlyStrength: preset.strength,
    painterlyBrushRadius: preset.brushRadius,
    painterlyEdgePreservation: preset.edgePreservation,
    painterlyCanvasGrain: preset.canvasGrain,
    painterlyColorHarmony: preset.colorHarmony,
  };
}

export function extractPortraitPbrConfigFromMaterial(
  config: SurfaceMaterialConfig,
): PortraitPbrConfig {
  return {
    ...DEFAULT_PORTRAIT_PBR_CONFIG,
    enabled: config.enablePortraitPbr,
    normalDepth: config.portraitPbrNormalDepth,
    aoStrength: config.portraitPbrAoStrength,
    specularStrength: config.portraitPbrSpecularStrength,
    wetness: config.portraitPbrWetness,
    emissiveRimStrength: config.portraitPbrEmissiveRimStrength,
  };
}

export function applyPortraitPbrPresetToMaterial(
  config: SurfaceMaterialConfig,
  presetId: PortraitPbrPresetId,
): SurfaceMaterialConfig {
  switch (presetId) {
    case "off":
      return {
        ...config,
        enablePortraitPbr: false,
        portraitPbrWetness: 0,
      };
    case "dry_studio":
      return {
        ...config,
        enablePortraitPbr: true,
        portraitPbrNormalDepth: 1.15,
        portraitPbrAoStrength: 0.45,
        portraitPbrSpecularStrength: 0.4,
        portraitPbrWetness: 0.0,
        portraitPbrEmissiveRimStrength: 0.18,
      };
    case "rainy_alderbrook":
      return {
        ...config,
        enablePortraitPbr: true,
        portraitPbrNormalDepth: 1.35,
        portraitPbrAoStrength: 0.54,
        portraitPbrSpecularStrength: 0.55,
        portraitPbrWetness: 0.52,
        portraitPbrEmissiveRimStrength: 0.3,
      };
    case "neon_dusk":
      return {
        ...config,
        enablePortraitPbr: true,
        portraitPbrNormalDepth: 1.45,
        portraitPbrAoStrength: 0.6,
        portraitPbrSpecularStrength: 0.62,
        portraitPbrWetness: 0.32,
        portraitPbrEmissiveRimStrength: 0.58,
      };
  }
}

export type StageTimePreviewPreset =
  | "live"
  | "morning"
  | "sunset"
  | "rainy_dusk"
  | "night";

export type StageWeatherPreviewPreset =
  | "live"
  | "clear"
  | "overcast"
  | "light_rain";

export interface StageAtmospherePreviewConfig {
  readonly timePreset: StageTimePreviewPreset;
  readonly weatherPreset: StageWeatherPreviewPreset;
}

export const DEFAULT_STAGE_PREVIEW_CONFIG: StageAtmospherePreviewConfig = {
  timePreset: "live",
  weatherPreset: "live",
};

export interface SpritesheetFxAnchor {
  readonly fxId: string;
  readonly kind: "kettle_steam" | "coffee_steam" | "candle_flame" | "neon_sign" | "window_rain_glint" | "bus_headlights";
  readonly xNorm: number;
  readonly yNorm: number;
  readonly wNorm: number;
  readonly hNorm: number;
  readonly colorHex: string;
  readonly baseAlpha: number;
  readonly requiresPropTag?: { readonly propId: string; readonly stateTag: string };
}

export interface ForegroundOccludingSlice {
  /** Normalized top Y boundary below which the scene's table/foreground occludes mid-depth characters */
  readonly startYNorm: number;
  readonly featherPx: number;
  readonly parallaxBoost: number;
}

export interface SceneLayeredEffectsProfile {
  readonly viewId: string;
  readonly foregroundSlice?: ForegroundOccludingSlice;
  readonly spritesheetFx: readonly SpritesheetFxAnchor[];
  readonly rapierProps: readonly RapierHangingPropDef[];
  readonly windStrength: number;
}

export const SCENE_LAYERED_EFFECTS: Readonly<Record<string, SceneLayeredEffectsProfile>> = {
  view_home_bedroom: {
    viewId: "view_home_bedroom",
    spritesheetFx: [
      {
        fxId: "fx_motel_window_rain",
        kind: "window_rain_glint",
        xNorm: 0.48,
        yNorm: 0.36,
        wNorm: 0.26,
        hNorm: 0.38,
        colorHex: "#b8d6ff",
        baseAlpha: 0.54,
      },
      {
        fxId: "fx_motel_kettle_steam",
        kind: "kettle_steam",
        xNorm: 0.842,
        yNorm: 0.51,
        wNorm: 0.055,
        hNorm: 0.125,
        colorHex: "#f7f1e8",
        baseAlpha: 0.65,
        requiresPropTag: { propId: "prop_motel_kettle", stateTag: "boiling" },
      },
    ],
    rapierProps: [
      {
        propId: "rapier_motel_curtain_left",
        kind: "curtain_hem",
        anchorXNorm: 0.345,
        anchorYNorm: 0.16,
        lengthMeters: 1.5,
        segments: 4,
        damping: 3.1,
        colorHex: "#8d8273",
      },
      {
        propId: "rapier_motel_curtain_right",
        kind: "curtain_hem",
        anchorXNorm: 0.608,
        anchorYNorm: 0.16,
        lengthMeters: 1.5,
        segments: 4,
        damping: 3.1,
        colorHex: "#8d8273",
      },
    ],
    windStrength: 0.72,
  },
  view_neighborhood_bus_stop: {
    viewId: "view_neighborhood_bus_stop",
    spritesheetFx: [
      {
        fxId: "fx_shelter_rain_glint",
        kind: "window_rain_glint",
        xNorm: 0.26,
        yNorm: 0.46,
        wNorm: 0.34,
        hNorm: 0.48,
        colorHex: "#d2e2f8",
        baseAlpha: 0.5,
      },
    ],
    rapierProps: [
      {
        propId: "rapier_bus_vine_left",
        kind: "ivy_vine",
        anchorXNorm: 0.14,
        anchorYNorm: 0.14,
        lengthMeters: 0.72,
        segments: 4,
        damping: 2.3,
        colorHex: "#6f7d43",
      },
      {
        propId: "rapier_bus_vine_wall",
        kind: "ivy_vine",
        anchorXNorm: 0.46,
        anchorYNorm: 0.22,
        lengthMeters: 0.68,
        segments: 4,
        damping: 2.2,
        colorHex: "#63723b",
      },
    ],
    windStrength: 1.25,
  },
  view_neighborhood_internet_cafe: {
    viewId: "view_neighborhood_internet_cafe",
    foregroundSlice: {
      startYNorm: 0.78,
      featherPx: 14,
      parallaxBoost: 1.32,
    },
    spritesheetFx: [
      {
        fxId: "fx_netpulse_window_rain",
        kind: "window_rain_glint",
        xNorm: 0.11,
        yNorm: 0.44,
        wNorm: 0.18,
        hNorm: 0.56,
        colorHex: "#8ec5ff",
        baseAlpha: 0.45,
      },
    ],
    rapierProps: [],
    windStrength: 0.25,
  },
  view_starlight_cafe: {
    viewId: "view_starlight_cafe",
    foregroundSlice: {
      startYNorm: 0.755,
      featherPx: 14,
      parallaxBoost: 1.42,
    },
    spritesheetFx: [
      {
        fxId: "fx_cafe_candle_flame",
        kind: "candle_flame",
        xNorm: 0.217,
        yNorm: 0.785,
        wNorm: 0.048,
        hNorm: 0.078,
        colorHex: "#ffbe5e",
        baseAlpha: 0.92,
      },
      {
        fxId: "fx_cafe_mug_steam_left",
        kind: "coffee_steam",
        xNorm: 0.315,
        yNorm: 0.69,
        wNorm: 0.056,
        hNorm: 0.125,
        colorHex: "#f5ede2",
        baseAlpha: 0.52,
      },
      {
        fxId: "fx_cafe_window_rain",
        kind: "window_rain_glint",
        xNorm: 0.8,
        yNorm: 0.44,
        wNorm: 0.36,
        hNorm: 0.78,
        colorHex: "#9bc2f2",
        baseAlpha: 0.52,
      },
    ],
    rapierProps: [
      {
        propId: "rapier_cafe_ivy_1",
        kind: "ivy_vine",
        anchorXNorm: 0.072,
        anchorYNorm: 0.18,
        lengthMeters: 0.92,
        segments: 5,
        damping: 2.3,
        colorHex: "#4d6d3a",
      },
      {
        propId: "rapier_cafe_ivy_2",
        kind: "ivy_vine",
        anchorXNorm: 0.19,
        anchorYNorm: 0.18,
        lengthMeters: 0.86,
        segments: 4,
        damping: 2.2,
        colorHex: "#557641",
      },
      {
        propId: "rapier_cafe_ivy_3",
        kind: "ivy_vine",
        anchorXNorm: 0.54,
        anchorYNorm: 0.3,
        lengthMeters: 0.78,
        segments: 4,
        damping: 2.4,
        colorHex: "#4d6d3a",
      },
    ],
    windStrength: 0.46,
  },
};

/**
 * Generates an alpha-feathered foreground table/frame slice from the diffuse canvas
 * so characters composited at midground depth naturally sit BEHIND foreground furniture
 * (e.g., Nora seated across the oak window table at Lantern & Steam Café).
 */
export function buildForegroundOccludingCanvas(
  diffuseCanvas: HTMLCanvasElement,
  slice: ForegroundOccludingSlice,
): HTMLCanvasElement {
  const { width, height } = diffuseCanvas;
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) return out;

  ctx.drawImage(diffuseCanvas, 0, 0);

  const startY = Math.round(height * slice.startYNorm);
  const feather = Math.max(4, Math.round(slice.featherPx));

  ctx.globalCompositeOperation = "destination-in";
  const maskGrad = ctx.createLinearGradient(0, startY - feather, 0, startY + feather);
  maskGrad.addColorStop(0, "rgba(255,255,255,0)");
  maskGrad.addColorStop(1, "rgba(255,255,255,1)");
  ctx.fillStyle = maskGrad;
  ctx.fillRect(0, startY - feather, width, feather * 2);

  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.fillRect(0, startY + feather, width, height - (startY + feather));
  ctx.globalCompositeOperation = "source-over";

  return out;
}

/**
 * Generates a procedural multi-frame spritesheet canvas for living 2D scene effects:
 * candle flames, rising steam wisps, window rain droplets, and warm neon hum.
 */
export function createFxSpritesheetCanvas(
  kind: SpritesheetFxAnchor["kind"],
  frameCount = 8,
  frameSize = 128,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = frameSize * frameCount;
  canvas.height = frameSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  for (let f = 0; f < frameCount; f += 1) {
    const ox = f * frameSize;
    const phase = (f / frameCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(ox, 0);

    if (kind === "candle_flame") {
      const sway = Math.sin(phase) * 3.5;
      const stretch = 1 + Math.sin(phase * 2) * 0.08;
      // Warm halo
      const halo = ctx.createRadialGradient(64 + sway * 0.4, 72, 4, 64, 72, 58);
      halo.addColorStop(0, "rgba(255, 240, 195, 0.85)");
      halo.addColorStop(0.32, "rgba(255, 178, 72, 0.42)");
      halo.addColorStop(0.7, "rgba(255, 130, 40, 0.1)");
      halo.addColorStop(1, "rgba(255, 110, 20, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, frameSize, frameSize);

      // Teardrop inner flame
      ctx.beginPath();
      ctx.moveTo(64, 86);
      ctx.quadraticCurveTo(52 + sway * 0.5, 68, 64 + sway, 40 - stretch * 4);
      ctx.quadraticCurveTo(76 + sway * 0.5, 68, 64, 86);
      const flameGrad = ctx.createLinearGradient(64, 38, 64, 86);
      flameGrad.addColorStop(0, "rgba(255, 255, 240, 0.98)");
      flameGrad.addColorStop(0.5, "rgba(255, 206, 108, 0.92)");
      flameGrad.addColorStop(1, "rgba(255, 140, 48, 0.35)");
      ctx.fillStyle = flameGrad;
      ctx.fill();
    } else if (kind === "kettle_steam" || kind === "coffee_steam") {
      const wispCount = kind === "kettle_steam" ? 4 : 3;
      for (let w = 0; w < wispCount; w += 1) {
        const localT = ((f / frameCount) + w / wispCount) % 1;
        const y = 114 - localT * 96;
        const x = 64 + Math.sin(localT * Math.PI * 2 + w * 2.1) * (10 + localT * 14);
        const radius = 10 + localT * 24;
        const alpha = Math.sin(localT * Math.PI) * (kind === "kettle_steam" ? 0.32 : 0.24);
        const grad = ctx.createRadialGradient(x, y, 2, x, y, radius);
        grad.addColorStop(0, `rgba(250, 245, 236, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(250, 245, 236, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === "window_rain_glint") {
      for (let d = 0; d < 14; d += 1) {
        const seedX = ((d * 37 + 13) % 112) + 8;
        const progress = ((f / frameCount) + ((d * 29) % 100) / 100) % 1;
        const y = progress * 120;
        const len = 8 + (d % 4) * 5;
        const g = ctx.createLinearGradient(seedX, y, seedX - 2, y + len);
        g.addColorStop(0, "rgba(220, 235, 255, 0)");
        g.addColorStop(0.6, "rgba(220, 235, 255, 0.52)");
        g.addColorStop(1, "rgba(255, 248, 232, 0.85)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(seedX, y);
        ctx.lineTo(seedX - 1.5, y + len);
        ctx.stroke();
      }
    } else if (kind === "neon_sign") {
      const hum = f === 5 ? 0.72 : 0.92 + Math.sin(phase) * 0.08;
      const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      glow.addColorStop(0, `rgba(255, 130, 146, ${(0.72 * hum).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(255, 92, 118, ${(0.28 * hum).toFixed(3)})`);
      glow.addColorStop(1, "rgba(255, 72, 102, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, frameSize, frameSize);
    } else if (kind === "bus_headlights") {
      const pulse = 0.86 + Math.sin(phase) * 0.14;
      for (const lx of [42, 86]) {
        const beam = ctx.createRadialGradient(lx, 56, 3, lx, 62, 42);
        beam.addColorStop(0, `rgba(255, 252, 232, ${(0.95 * pulse).toFixed(3)})`);
        beam.addColorStop(0.35, `rgba(255, 224, 152, ${(0.42 * pulse).toFixed(3)})`);
        beam.addColorStop(1, "rgba(255, 200, 110, 0)");
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, frameSize, frameSize);
      }
    }

    ctx.restore();
  }

  return canvas;
}

export function isNewMotelOrCafeProfile(
  profile: ArchitecturalGeometryProfile,
): boolean {
  return (
    profile === "motel_room_104" ||
    profile === "maple_bus_stop" ||
    profile === "starlight_cafe"
  );
}

export function isNewMotelOrCafeEmissive(profile: EmissiveProfile): boolean {
  return (
    profile === "motel_room_104" ||
    profile === "maple_bus_stop" ||
    profile === "starlight_cafe"
  );
}
