import type {
  CharacterExpression,
  CharacterPhysicsBounds,
  CharacterSpriteSheetConfig,
  SpriteSheetFrameSlot,
} from "./contracts";
import { PROTAGONIST_CHARACTER_ID } from "./initialCharacterCatalog";

/**
 * Pure, DOM-free bespoke per-character spritesheet definitions and strictly-clamped
 * per-character Spring-Bone / Rapier2D physics bounds (honoring D-001 & D-005).
 */

export const PHYSICS_BOUNDS_LIMITS = {
  breathingAmplitudePx: { min: 0, max: 4.5 },
  breathingSpeedHz: { min: 0.15, max: 0.5 },
  headSwayMaxDeg: { min: 0, max: 3.0 },
  headSwayMaxPx: { min: 0, max: 6.0 },
  maxChainAngleDeg: { min: 2, max: 18 },
  maxChainDisplacementPx: { min: 2, max: 14 },
  windMultiplier: { min: 0, max: 0.8 },
  stiffness: { min: 20, max: 120 },
  damping: { min: 3, max: 16 },
  expressionCrossfadeMs: { min: 60, max: 320 },
} as const;

export const DEFAULT_CHARACTER_PHYSICS_BOUNDS: CharacterPhysicsBounds = {
  enabled: true,
  mode: "subtle_portrait_rig",
  breathingAmplitudePx: 1.7,
  breathingSpeedHz: 0.27,
  headSwayMaxDeg: 1.2,
  headSwayMaxPx: 2.8,
  maxChainAngleDeg: 9,
  maxChainDisplacementPx: 6,
  windMultiplier: 0.24,
  stiffness: 70,
  damping: 9.8,
  expressionCrossfadeMs: 170,
};

export const PHYSICS_BOUND_PRESETS: Readonly<
  Record<"calm_realistic" | "gentle_breeze" | "still_plate", CharacterPhysicsBounds>
> = {
  calm_realistic: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.6,
    breathingSpeedHz: 0.26,
    headSwayMaxDeg: 1.1,
    headSwayMaxPx: 2.5,
    maxChainAngleDeg: 8,
    maxChainDisplacementPx: 5.5,
    windMultiplier: 0.2,
    stiffness: 74,
    damping: 10.5,
    expressionCrossfadeMs: 170,
  },
  gentle_breeze: {
    enabled: true,
    mode: "bounded_rapier_chains",
    breathingAmplitudePx: 2.2,
    breathingSpeedHz: 0.3,
    headSwayMaxDeg: 1.7,
    headSwayMaxPx: 3.8,
    maxChainAngleDeg: 12,
    maxChainDisplacementPx: 8.5,
    windMultiplier: 0.38,
    stiffness: 60,
    damping: 8.5,
    expressionCrossfadeMs: 160,
  },
  still_plate: {
    enabled: false,
    mode: "static_plate",
    breathingAmplitudePx: 0,
    breathingSpeedHz: 0.25,
    headSwayMaxDeg: 0,
    headSwayMaxPx: 0,
    maxChainAngleDeg: 2,
    maxChainDisplacementPx: 2,
    windMultiplier: 0,
    stiffness: 95,
    damping: 14,
    expressionCrossfadeMs: 140,
  },
};

export const PHYSICS_BOUNDS_BY_CHARACTER_ID: Readonly<
  Record<string, CharacterPhysicsBounds>
> = {
  npc_lena: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.8,
    breathingSpeedHz: 0.28,
    headSwayMaxDeg: 1.4,
    headSwayMaxPx: 3.2,
    maxChainAngleDeg: 10,
    maxChainDisplacementPx: 7,
    windMultiplier: 0.28,
    stiffness: 66,
    damping: 9.5,
    expressionCrossfadeMs: 180,
  },
  npc_classmate_a: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.4,
    breathingSpeedHz: 0.25,
    headSwayMaxDeg: 0.9,
    headSwayMaxPx: 2.1,
    maxChainAngleDeg: 7,
    maxChainDisplacementPx: 5,
    windMultiplier: 0.18,
    stiffness: 82,
    damping: 11.5,
    expressionCrossfadeMs: 155,
  },
  npc_clerk_a: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.9,
    breathingSpeedHz: 0.24,
    headSwayMaxDeg: 1.0,
    headSwayMaxPx: 2.2,
    maxChainAngleDeg: 7,
    maxChainDisplacementPx: 5,
    windMultiplier: 0.15,
    stiffness: 78,
    damping: 11,
    expressionCrossfadeMs: 165,
  },
  npc_luca: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.7,
    breathingSpeedHz: 0.26,
    headSwayMaxDeg: 1.1,
    headSwayMaxPx: 2.6,
    maxChainAngleDeg: 8,
    maxChainDisplacementPx: 6,
    windMultiplier: 0.22,
    stiffness: 74,
    damping: 10.5,
    expressionCrossfadeMs: 170,
  },
  npc_roxy: {
    enabled: true,
    mode: "bounded_rapier_chains",
    breathingAmplitudePx: 2.1,
    breathingSpeedHz: 0.31,
    headSwayMaxDeg: 1.7,
    headSwayMaxPx: 3.6,
    maxChainAngleDeg: 12,
    maxChainDisplacementPx: 8,
    windMultiplier: 0.34,
    stiffness: 62,
    damping: 8.8,
    expressionCrossfadeMs: 150,
  },
  npc_tariq: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.5,
    breathingSpeedHz: 0.24,
    headSwayMaxDeg: 1.0,
    headSwayMaxPx: 2.2,
    maxChainAngleDeg: 7,
    maxChainDisplacementPx: 5,
    windMultiplier: 0.18,
    stiffness: 80,
    damping: 11.2,
    expressionCrossfadeMs: 165,
  },
  npc_amara: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.8,
    breathingSpeedHz: 0.27,
    headSwayMaxDeg: 1.3,
    headSwayMaxPx: 2.9,
    maxChainAngleDeg: 9,
    maxChainDisplacementPx: 6.5,
    windMultiplier: 0.25,
    stiffness: 70,
    damping: 10.0,
    expressionCrossfadeMs: 165,
  },
  npc_kenji: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.6,
    breathingSpeedHz: 0.25,
    headSwayMaxDeg: 1.1,
    headSwayMaxPx: 2.4,
    maxChainAngleDeg: 8,
    maxChainDisplacementPx: 5.5,
    windMultiplier: 0.2,
    stiffness: 74,
    damping: 10.6,
    expressionCrossfadeMs: 175,
  },
  npc_priya: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.7,
    breathingSpeedHz: 0.26,
    headSwayMaxDeg: 1.2,
    headSwayMaxPx: 2.6,
    maxChainAngleDeg: 9,
    maxChainDisplacementPx: 6,
    windMultiplier: 0.24,
    stiffness: 72,
    damping: 10.2,
    expressionCrossfadeMs: 160,
  },
  [PROTAGONIST_CHARACTER_ID]: {
    enabled: true,
    mode: "subtle_portrait_rig",
    breathingAmplitudePx: 1.6,
    breathingSpeedHz: 0.26,
    headSwayMaxDeg: 1.1,
    headSwayMaxPx: 2.4,
    maxChainAngleDeg: 8,
    maxChainDisplacementPx: 5,
    windMultiplier: 0.2,
    stiffness: 74,
    damping: 10.5,
    expressionCrossfadeMs: 165,
  },
};

export const PROTAGONIST_FEM_SPRITESHEET: CharacterSpriteSheetConfig = {
  sheetId: "sheet_protagonist_fem_2005_v1",
  displayName: "Senior Protagonist (Female) — Room 206 Indie Hoodie Sheet",
  scale: 1.0,
  offsetY: 0,
  frameMap: {
    neutral: "protagonist_fem_neutral",
    smile: "protagonist_fem_neutral",
    happy: "protagonist_fem_neutral",
    shy: "protagonist_fem_neutral",
    thoughtful: "protagonist_fem_neutral",
    focused: "protagonist_fem_neutral",
    surprised: "protagonist_fem_neutral",
    tired: "protagonist_fem_neutral",
    annoyed: "protagonist_fem_neutral",
    smug: "protagonist_fem_neutral",
    talk_open: "protagonist_fem_neutral",
  },
};

export const BESPOKE_SPRITESHEET_BY_CHARACTER_ID: Readonly<
  Record<string, CharacterSpriteSheetConfig>
> = {
  npc_lena: {
    sheetId: "sheet_nora_autumn_v1",
    displayName: "Nora — Lantern & Steam Autumn Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "nora_neutral",
      smile: "nora_smile",
      happy: "nora_happy",
      shy: "nora_shy",
      thoughtful: "nora_thoughtful",
      focused: "nora_neutral",
      surprised: "nora_surprised",
      tired: "nora_tired",
      annoyed: "nora_thoughtful",
      smug: "nora_smile",
      talk_open: "nora_talk",
    },
  },
  npc_classmate_a: {
    sheetId: "sheet_mara_alderbrook_v1",
    displayName: "Mara — Alderbrook Prep Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "mara_neutral",
      smile: "mara_smile",
      happy: "mara_smile",
      shy: "mara_shy",
      thoughtful: "mara_neutral",
      focused: "mara_focused",
      surprised: "mara_surprised",
      tired: "mara_neutral",
      annoyed: "mara_annoyed",
      smug: "mara_serious",
      talk_open: "mara_surprised",
    },
  },
  npc_clerk_a: {
    sheetId: "sheet_sam_corner_mart_v1",
    displayName: "Sam — Cedar Corner Market Sheet",
    scale: 1.02,
    offsetY: 0,
    frameMap: {
      neutral: "sam_neutral",
      smile: "sam_smile",
      happy: "sam_happy",
      shy: "sam_smile",
      thoughtful: "sam_focused",
      focused: "sam_focused",
      surprised: "sam_surprised",
      tired: "sam_tired",
      annoyed: "sam_focused",
      smug: "sam_smile",
      talk_open: "sam_happy",
    },
  },
  npc_luca: {
    sheetId: "sheet_luca_varsity_v1",
    displayName: "Luca — Varsity Track Autumn Sheet",
    scale: 1.02,
    offsetY: 0,
    frameMap: {
      neutral: "luca_neutral",
      smile: "luca_smile",
      happy: "luca_happy",
      shy: "luca_thoughtful",
      thoughtful: "luca_thoughtful",
      focused: "luca_focused",
      surprised: "luca_surprised",
      tired: "luca_thoughtful",
      annoyed: "luca_annoyed",
      smug: "luca_smile",
      talk_open: "luca_talk",
    },
  },
  npc_roxy: {
    sheetId: "sheet_roxy_radio_v1",
    displayName: "Roxy — Radio Club Denim Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "roxy_neutral",
      smile: "roxy_smile",
      happy: "roxy_happy",
      shy: "roxy_shy",
      thoughtful: "roxy_tired",
      focused: "roxy_neutral",
      surprised: "roxy_surprised",
      tired: "roxy_tired",
      annoyed: "roxy_smug",
      smug: "roxy_smug",
      talk_open: "roxy_talk",
    },
  },
  npc_tariq: {
    sheetId: "sheet_tariq_orion_v1",
    displayName: "Tariq — Nocturnal Orion BBS Sheet",
    scale: 1.01,
    offsetY: 0,
    frameMap: {
      neutral: "tariq_neutral",
      smile: "tariq_neutral",
      happy: "tariq_neutral",
      shy: "tariq_neutral",
      thoughtful: "tariq_neutral",
      focused: "tariq_neutral",
      surprised: "tariq_neutral",
      tired: "tariq_neutral",
      annoyed: "tariq_neutral",
      smug: "tariq_neutral",
      talk_open: "tariq_neutral",
    },
  },
  npc_amara: {
    sheetId: "sheet_amara_35mm_v1",
    displayName: "Amara — Golden-Hour 35mm Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "amara_neutral",
      smile: "amara_neutral",
      happy: "amara_neutral",
      shy: "amara_neutral",
      thoughtful: "amara_neutral",
      focused: "amara_neutral",
      surprised: "amara_neutral",
      tired: "amara_neutral",
      annoyed: "amara_neutral",
      smug: "amara_neutral",
      talk_open: "amara_neutral",
    },
  },
  npc_kenji: {
    sheetId: "sheet_kenji_cafe_v1",
    displayName: "Kenji — Lantern & Steam Barista Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "kenji_neutral",
      smile: "kenji_neutral",
      happy: "kenji_neutral",
      shy: "kenji_neutral",
      thoughtful: "kenji_neutral",
      focused: "kenji_neutral",
      surprised: "kenji_neutral",
      tired: "kenji_neutral",
      annoyed: "kenji_neutral",
      smug: "kenji_neutral",
      talk_open: "kenji_neutral",
    },
  },
  npc_priya: {
    sheetId: "sheet_priya_debate_v1",
    displayName: "Priya — Velvet Debate Lead Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "priya_neutral",
      smile: "priya_neutral",
      happy: "priya_neutral",
      shy: "priya_neutral",
      thoughtful: "priya_neutral",
      focused: "priya_neutral",
      surprised: "priya_neutral",
      tired: "priya_neutral",
      annoyed: "priya_neutral",
      smug: "priya_neutral",
      talk_open: "priya_neutral",
    },
  },
  [PROTAGONIST_CHARACTER_ID]: {
    sheetId: "sheet_protagonist_2005_v1",
    displayName: "Senior Protagonist (Male) — Room 206 Hoodie Sheet",
    scale: 1.0,
    offsetY: 0,
    frameMap: {
      neutral: "protagonist_neutral",
      smile: "protagonist_smile",
      happy: "protagonist_smile",
      shy: "protagonist_thoughtful",
      thoughtful: "protagonist_thoughtful",
      focused: "protagonist_focused",
      surprised: "protagonist_surprised",
      tired: "protagonist_tired",
      annoyed: "protagonist_focused",
      smug: "protagonist_smile",
      talk_open: "protagonist_talk",
    },
  },
};

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

/**
 * Strictly clamps any CharacterPhysicsBounds object into realistic, artifact-free limits
 * so Spring-Bones and Rapier2D never stretch or curl unnaturally.
 */
export function clampCharacterPhysicsBounds(
  input: Partial<CharacterPhysicsBounds> | undefined,
  fallback: CharacterPhysicsBounds = DEFAULT_CHARACTER_PHYSICS_BOUNDS,
): CharacterPhysicsBounds {
  const mode =
    input?.mode === "subtle_portrait_rig" ||
    input?.mode === "bounded_rapier_chains" ||
    input?.mode === "static_plate"
      ? input.mode
      : fallback.mode;

  return {
    enabled: typeof input?.enabled === "boolean" ? input.enabled : fallback.enabled,
    mode,
    breathingAmplitudePx: clampNumber(
      input?.breathingAmplitudePx ?? fallback.breathingAmplitudePx,
      PHYSICS_BOUNDS_LIMITS.breathingAmplitudePx.min,
      PHYSICS_BOUNDS_LIMITS.breathingAmplitudePx.max,
      fallback.breathingAmplitudePx,
    ),
    breathingSpeedHz: clampNumber(
      input?.breathingSpeedHz ?? fallback.breathingSpeedHz,
      PHYSICS_BOUNDS_LIMITS.breathingSpeedHz.min,
      PHYSICS_BOUNDS_LIMITS.breathingSpeedHz.max,
      fallback.breathingSpeedHz,
    ),
    headSwayMaxDeg: clampNumber(
      input?.headSwayMaxDeg ?? fallback.headSwayMaxDeg,
      PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.min,
      PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.max,
      fallback.headSwayMaxDeg,
    ),
    headSwayMaxPx: clampNumber(
      input?.headSwayMaxPx ?? fallback.headSwayMaxPx,
      PHYSICS_BOUNDS_LIMITS.headSwayMaxPx.min,
      PHYSICS_BOUNDS_LIMITS.headSwayMaxPx.max,
      fallback.headSwayMaxPx,
    ),
    maxChainAngleDeg: clampNumber(
      input?.maxChainAngleDeg ?? fallback.maxChainAngleDeg,
      PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.min,
      PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.max,
      fallback.maxChainAngleDeg,
    ),
    maxChainDisplacementPx: clampNumber(
      input?.maxChainDisplacementPx ?? fallback.maxChainDisplacementPx,
      PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.min,
      PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.max,
      fallback.maxChainDisplacementPx,
    ),
    windMultiplier: clampNumber(
      input?.windMultiplier ?? fallback.windMultiplier,
      PHYSICS_BOUNDS_LIMITS.windMultiplier.min,
      PHYSICS_BOUNDS_LIMITS.windMultiplier.max,
      fallback.windMultiplier,
    ),
    stiffness: clampNumber(
      input?.stiffness ?? fallback.stiffness,
      PHYSICS_BOUNDS_LIMITS.stiffness.min,
      PHYSICS_BOUNDS_LIMITS.stiffness.max,
      fallback.stiffness,
    ),
    damping: clampNumber(
      input?.damping ?? fallback.damping,
      PHYSICS_BOUNDS_LIMITS.damping.min,
      PHYSICS_BOUNDS_LIMITS.damping.max,
      fallback.damping,
    ),
    expressionCrossfadeMs: clampNumber(
      input?.expressionCrossfadeMs ?? fallback.expressionCrossfadeMs,
      PHYSICS_BOUNDS_LIMITS.expressionCrossfadeMs.min,
      PHYSICS_BOUNDS_LIMITS.expressionCrossfadeMs.max,
      fallback.expressionCrossfadeMs,
    ),
  };
}

export function resolveCharacterPhysicsBounds(
  characterId: string,
  override?: Partial<CharacterPhysicsBounds>,
): CharacterPhysicsBounds {
  const base =
    PHYSICS_BOUNDS_BY_CHARACTER_ID[characterId] ??
    DEFAULT_CHARACTER_PHYSICS_BOUNDS;
  return clampCharacterPhysicsBounds(override, base);
}

export function resolveBespokeSpriteSheet(
  characterId: string,
  override?: CharacterSpriteSheetConfig,
): CharacterSpriteSheetConfig | null {
  const defaultSheet = BESPOKE_SPRITESHEET_BY_CHARACTER_ID[characterId] ?? null;
  if (!override && !defaultSheet) {
    return null;
  }
  if (!override) {
    return defaultSheet;
  }
  const mergedWetMap =
    defaultSheet?.wetFrameMap || override.wetFrameMap
      ? {
          ...(defaultSheet?.wetFrameMap ?? {}),
          ...(override.wetFrameMap ?? {}),
        }
      : undefined;
  return {
    sheetId: override.sheetId || defaultSheet?.sheetId || `sheet_${characterId}`,
    displayName:
      override.displayName ||
      defaultSheet?.displayName ||
      `${characterId} Spritesheet`,
    scale: clampNumber(override.scale, 0.75, 1.35, defaultSheet?.scale ?? 1.0),
    offsetY: clampNumber(override.offsetY, -80, 80, defaultSheet?.offsetY ?? 0),
    frameMap: {
      ...(defaultSheet?.frameMap ?? {}),
      ...(override.frameMap ?? {}),
    },
    ...(mergedWetMap ? { wetFrameMap: mergedWetMap } : {}),
  };
}

/**
 * Resolves the exact portrait asset key (or uploaded data URL) from a character's
 * bespoke spritesheet, with optional dedicated rain-soaked (`_wet`) variant selection
 * and graceful speaking / neutral fallbacks.
 */
export function resolveBespokeExpressionAssetKey(
  sheet: CharacterSpriteSheetConfig | null,
  expression: CharacterExpression,
  speakingOpen = false,
  blinkActive = false,
  preferWetVariant = false,
): string | null {
  if (!sheet) return null;

  if (preferWetVariant && sheet.wetFrameMap) {
    const wetMap = sheet.wetFrameMap;
    if (speakingOpen && wetMap.talk_open) {
      return wetMap.talk_open;
    }
    const wetExact = wetMap[expression];
    if (wetExact) return wetExact;
    if (wetMap.neutral) return wetMap.neutral;
  }

  const map = sheet.frameMap;
  if (speakingOpen && map.talk_open) {
    return map.talk_open;
  }
  if (blinkActive && map.blink) {
    return map.blink;
  }
  const exact = map[expression];
  if (exact) return exact;

  const fallbackOrder: readonly SpriteSheetFrameSlot[] = [
    "neutral",
    "smile",
    "happy",
    "thoughtful",
    "focused",
  ];
  for (const key of fallbackOrder) {
    const candidate = map[key];
    if (candidate) return candidate;
  }
  const firstValue = Object.values(map).find((v) => Boolean(v));
  return firstValue ?? null;
}

export interface BoundedSpringSwayState {
  x: number;
  vx: number;
  angleRad: number;
  vAngle: number;
}

export function createBoundedSpringSwayState(): BoundedSpringSwayState {
  return { x: 0, vx: 0, angleRad: 0, vAngle: 0 };
}

/**
 * Steps a critically-damped portrait Spring-Bone sway integrator strictly constrained
 * inside the character's CharacterPhysicsBounds (zero overshoot, zero wild swings).
 */
export function computeBoundedSpringSway(params: {
  readonly state: BoundedSpringSwayState;
  readonly bounds: CharacterPhysicsBounds;
  readonly targetX: number;
  readonly targetAngleRad: number;
  readonly impulseX: number;
  readonly dtSec: number;
  readonly reducedMotion: boolean;
}): { readonly x: number; readonly angleRad: number } {
  const { state, bounds, dtSec, reducedMotion } = params;
  if (reducedMotion || !bounds.enabled || bounds.mode === "static_plate") {
    state.x = 0;
    state.vx = 0;
    state.angleRad = 0;
    state.vAngle = 0;
    return { x: 0, angleRad: 0 };
  }

  const dt = Math.min(0.033, Math.max(0.001, dtSec));
  const maxPx = bounds.headSwayMaxPx;
  const maxRad = (bounds.headSwayMaxDeg * Math.PI) / 180;

  const clampedTargetX = Math.max(-maxPx, Math.min(maxPx, params.targetX));
  const clampedTargetRad = Math.max(
    -maxRad,
    Math.min(maxRad, params.targetAngleRad),
  );

  // Convert stiffness/damping into smooth, over-damped organic spring motion
  const k = Math.max(12, bounds.stiffness * 0.65);
  const c = Math.max(4, bounds.damping * 1.15);

  const ax = (clampedTargetX - state.x) * k - state.vx * c + params.impulseX * 0.14;
  state.vx += ax * dt;
  state.x += state.vx * dt;

  // Hard boundary clamp with velocity zeroing at bounds so it never oscillates outside limits
  if (state.x > maxPx) {
    state.x = maxPx;
    if (state.vx > 0) state.vx = 0;
  } else if (state.x < -maxPx) {
    state.x = -maxPx;
    if (state.vx < 0) state.vx = 0;
  }

  const aRad =
    (clampedTargetRad - state.angleRad) * k -
    state.vAngle * c +
    params.impulseX * 0.0005;
  state.vAngle += aRad * dt;
  state.angleRad += state.vAngle * dt;

  if (state.angleRad > maxRad) {
    state.angleRad = maxRad;
    if (state.vAngle > 0) state.vAngle = 0;
  } else if (state.angleRad < -maxRad) {
    state.angleRad = -maxRad;
    if (state.vAngle < 0) state.vAngle = 0;
  }

  return { x: state.x, angleRad: state.angleRad };
}
