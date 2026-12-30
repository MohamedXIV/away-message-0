import {
  INITIAL_BODY_TYPES,
  INITIAL_WARDROBE_PARTS,
  isPartCompatibleWithBodyType,
} from "../characters/bodyTypesAndWardrobe";
import {
  CORE_ATTRIBUTE_IDS,
  TEMPERAMENT_AXES,
  WARDROBE_SLOTS,
  type BodyTypeDefinition,
  type CharacterExpression,
  type CharacterPose,
  type LivingCharacterDefinition,
  type PerkDefinition,
  type TraitDefinition,
  type WardrobePartDefinition,
  type WardrobeSlot,
} from "../characters/contracts";
import {
  INITIAL_CHARACTER_CATALOG,
  PROTAGONIST_CHARACTER_ID,
} from "../characters/initialCharacterCatalog";
import {
  createBlankLivingCharacter,
  INITIAL_LIVING_CHARACTERS,
} from "../characters/livingCharacterRoster";
import {
  resolveBespokeSpriteSheet,
  resolveCharacterPhysicsBounds,
} from "../characters/bespokeSpritesheetDefaults";
import { CHARACTER_BIBLE_BY_ID, resolveCharacterBible } from "../characters/characterBible";
import { resolveEffectiveRenderMode } from "../characters/semiStylizedRigMath";
import { attachSemiStylizedRigBindings } from "../characters/semiStylizedWardrobeDefaults";
import { INITIAL_WORLD_CATALOG } from "../world/catalog/initialWorldCatalog";

export const STUDIO_BUNDLE_STORAGE_KEY = "away_message_0_studio_bundle_v3";

export interface StudioGlobalPhysicsConfig {
  readonly enableRapier2d: boolean;
  readonly enableSpringBones: boolean;
  readonly gravityY: number;
  readonly windStrength: number;
  readonly turbulence: number;
  readonly pointerBrushStrength: number;
  readonly headSwayScale: number;
}

export interface StudioPlaceOverride {
  readonly placeId: string;
  readonly displayName: string;
  readonly description: string;
  readonly ambientMood: string;
  readonly openHour: number;
  readonly closeHour: number;
}

export interface StudioDialogueCue {
  readonly cueId: string;
  readonly characterId: string;
  readonly topicId: "greeting" | "study_notes" | "town_talk" | "exam_prep";
  readonly line: string;
  readonly expression: CharacterExpression;
  readonly pose: CharacterPose;
}

export interface GameStudioBundle {
  readonly schemaVersion: 1;
  readonly updatedAtIso: string;
  readonly physicsConfig: StudioGlobalPhysicsConfig;
  readonly bodyTypes: readonly BodyTypeDefinition[];
  readonly wardrobeParts: readonly WardrobePartDefinition[];
  readonly characters: readonly LivingCharacterDefinition[];
  readonly traits: readonly TraitDefinition[];
  readonly perks: readonly PerkDefinition[];
  readonly placeOverrides: readonly StudioPlaceOverride[];
  readonly dialogueCues: readonly StudioDialogueCue[];
}

export interface StudioValidationIssue {
  readonly severity: "error" | "warning";
  readonly domain:
    | "body_types"
    | "wardrobe"
    | "characters"
    | "routines"
    | "world"
    | "dialogue";
  readonly entityId: string;
  readonly message: string;
}

export interface StudioValidationReport {
  readonly ok: boolean;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly issues: readonly StudioValidationIssue[];
}

export const DEFAULT_STUDIO_PHYSICS_CONFIG: StudioGlobalPhysicsConfig = {
  enableRapier2d: true,
  enableSpringBones: true,
  gravityY: 9.81,
  windStrength: 0.25,
  turbulence: 0.2,
  pointerBrushStrength: 0.55,
  headSwayScale: 0.75,
};

function buildDefaultDialogueCues(
  characters: readonly LivingCharacterDefinition[],
): readonly StudioDialogueCue[] {
  const topics: readonly ("greeting" | "study_notes" | "town_talk" | "exam_prep")[] = [
    "greeting",
    "study_notes",
    "town_talk",
    "exam_prep",
  ];
  const cues: StudioDialogueCue[] = [];
  for (const char of characters) {
    if (char.role === "protagonist") continue;
    for (const topicId of topics) {
      const line = char.dialogueLines[topicId];
      if (!line) continue;
      cues.push({
        cueId: `cue_${char.characterId}_${topicId}`,
        characterId: char.characterId,
        topicId,
        line,
        expression:
          topicId === "greeting"
            ? "smile"
            : topicId === "exam_prep"
              ? "focused"
              : topicId === "study_notes"
                ? "thoughtful"
                : char.defaultExpression,
        pose:
          topicId === "greeting"
            ? "wave_greeting"
            : topicId === "study_notes"
              ? "reading_book"
              : char.defaultPose,
      });
    }
  }
  return cues;
}

export function createDefaultStudioBundle(): GameStudioBundle {
  const placeOverrides: StudioPlaceOverride[] = INITIAL_WORLD_CATALOG.places.map(
    (place) => ({
      placeId: place.placeId,
      displayName: place.displayName,
      description: place.summary,
      ambientMood:
        place.placeId === "place_starlight_cafe"
          ? "Warm Candlelight & Rain"
          : place.placeId === "place_school"
            ? "Autumn Hallway & Chalkdust"
            : place.placeId === "place_home"
              ? "Quiet Motel Dusk"
              : "Crisp Pine Breeze",
      openHour: place.placeId === "place_school" ? 7 : 0,
      closeHour: place.placeId === "place_school" ? 19 : 24,
    }),
  );

  return {
    schemaVersion: 1,
    updatedAtIso: "2026-10-05T08:00:00.000Z",
    physicsConfig: DEFAULT_STUDIO_PHYSICS_CONFIG,
    bodyTypes: INITIAL_BODY_TYPES,
    wardrobeParts: INITIAL_WARDROBE_PARTS,
    characters: INITIAL_LIVING_CHARACTERS,
    traits: INITIAL_CHARACTER_CATALOG.traits,
    perks: INITIAL_CHARACTER_CATALOG.perks,
    placeOverrides,
    dialogueCues: buildDefaultDialogueCues(INITIAL_LIVING_CHARACTERS),
  };
}

export function sanitizeStableId(raw: string, prefix: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/:/g, "_")
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  if (!cleaned) {
    return `${prefix}_custom`;
  }
  return cleaned.startsWith(`${prefix}_`) ? cleaned : `${prefix}_${cleaned}`;
}

export function validateStudioBundle(
  bundle: GameStudioBundle,
): StudioValidationReport {
  const issues: StudioValidationIssue[] = [];
  const bodyTypeIds = new Set<string>();
  const partMap = new Map<string, WardrobePartDefinition>();
  const characterIds = new Set<string>();

  if (bundle.bodyTypes.length === 0) {
    issues.push({
      severity: "error",
      domain: "body_types",
      entityId: "root",
      message: "At least one shared body type is required.",
    });
  }

  for (const bt of bundle.bodyTypes) {
    if (!bt.bodyTypeId || bt.bodyTypeId.includes(":")) {
      issues.push({
        severity: "error",
        domain: "body_types",
        entityId: bt.bodyTypeId || "unknown",
        message: "Body type ID must be non-empty and must not contain colons.",
      });
    }
    if (bodyTypeIds.has(bt.bodyTypeId)) {
      issues.push({
        severity: "error",
        domain: "body_types",
        entityId: bt.bodyTypeId,
        message: `Duplicate body type ID "${bt.bodyTypeId}".`,
      });
    }
    bodyTypeIds.add(bt.bodyTypeId);
    if (bt.minHeightCm >= bt.maxHeightCm) {
      issues.push({
        severity: "error",
        domain: "body_types",
        entityId: bt.bodyTypeId,
        message: "minHeightCm must be strictly less than maxHeightCm.",
      });
    }
  }

  for (const part of bundle.wardrobeParts) {
    if (!part.partId || part.partId.includes(":")) {
      issues.push({
        severity: "error",
        domain: "wardrobe",
        entityId: part.partId || "unknown",
        message: "Wardrobe part ID must be non-empty and must not contain colons.",
      });
    }
    if (partMap.has(part.partId)) {
      issues.push({
        severity: "error",
        domain: "wardrobe",
        entityId: part.partId,
        message: `Duplicate wardrobe part ID "${part.partId}".`,
      });
    }
    partMap.set(part.partId, part);

    for (const compat of part.compatibleBodyTypes) {
      if (compat !== "all" && !bodyTypeIds.has(compat)) {
        issues.push({
          severity: "warning",
          domain: "wardrobe",
          entityId: part.partId,
          message: `References unknown body type "${compat}".`,
        });
      }
    }

    if (part.spriteLayer?.assetKey?.includes(":")) {
      issues.push({
        severity: "error",
        domain: "wardrobe",
        entityId: part.partId,
        message: "Sprite layer assetKey must not contain colons.",
      });
    }

    for (const chain of part.physicsChains) {
      if (chain.segments < 1 || chain.segments > 10) {
        issues.push({
          severity: "error",
          domain: "wardrobe",
          entityId: part.partId,
          message: `Physics chain "${chain.chainId}" segments must be between 1 and 10.`,
        });
      }
      if (chain.meshStrip?.assetKey?.includes(":")) {
        issues.push({
          severity: "error",
          domain: "wardrobe",
          entityId: part.partId,
          message: `Physics chain "${chain.chainId}" meshStrip assetKey must not contain colons.`,
        });
      }
    }
  }

  for (const char of bundle.characters) {
    if (!char.characterId || char.characterId.includes(":")) {
      issues.push({
        severity: "error",
        domain: "characters",
        entityId: char.characterId || "unknown",
        message: "Character ID must be non-empty and must not contain colons.",
      });
    }
    if (characterIds.has(char.characterId)) {
      issues.push({
        severity: "error",
        domain: "characters",
        entityId: char.characterId,
        message: `Duplicate character ID "${char.characterId}".`,
      });
    }
    characterIds.add(char.characterId);

    if (!char.displayName.trim()) {
      issues.push({
        severity: "error",
        domain: "characters",
        entityId: char.characterId,
        message: "Display name cannot be empty.",
      });
    }

    if (!bodyTypeIds.has(char.visualDna.bodyTypeId)) {
      issues.push({
        severity: "error",
        domain: "characters",
        entityId: char.characterId,
        message: `Body type "${char.visualDna.bodyTypeId}" does not exist.`,
      });
    }

    if (char.visualDna.spriteSheet) {
      if (char.visualDna.spriteSheet.sheetId.includes(":")) {
        issues.push({
          severity: "error",
          domain: "characters",
          entityId: char.characterId,
          message: "Spritesheet ID must not contain colons.",
        });
      }
      for (const [slot, value] of Object.entries(char.visualDna.spriteSheet.frameMap)) {
        if (
          value &&
          !value.startsWith("data:") &&
          !value.startsWith("blob:") &&
          !value.startsWith("http") &&
          value.includes(":")
        ) {
          issues.push({
            severity: "error",
            domain: "characters",
            entityId: char.characterId,
            message: `Spritesheet frame "${slot}" asset key must not contain colons.`,
          });
        }
      }
    }

    if (char.visualDna.animatedMedia) {
      for (const [slotKey, slotCfg] of Object.entries(char.visualDna.animatedMedia.slots)) {
        if (slotCfg && slotCfg.slotId.includes(":")) {
          issues.push({
            severity: "error",
            domain: "characters",
            entityId: char.characterId,
            message: `Animated media slot "${slotKey}" ID must not contain colons.`,
          });
        }
      }
    }

    for (const slot of WARDROBE_SLOTS) {
      const partId = char.activeWardrobe[slot];
      const part = partMap.get(partId);
      if (!part) {
        issues.push({
          severity: "error",
          domain: "characters",
          entityId: char.characterId,
          message: `Slot "${slot}" references missing part "${partId}".`,
        });
      } else if (!isPartCompatibleWithBodyType(part, char.visualDna.bodyTypeId)) {
        issues.push({
          severity: "warning",
          domain: "characters",
          entityId: char.characterId,
          message: `Part "${part.displayName}" is not marked compatible with "${char.visualDna.bodyTypeId}".`,
        });
      }
    }

    for (const attr of CORE_ATTRIBUTE_IDS) {
      const val = char.baseAttributes[attr];
      if (val < 1 || val > 10) {
        issues.push({
          severity: "error",
          domain: "characters",
          entityId: char.characterId,
          message: `Attribute "${attr}" (${val}) must be between 1 and 10.`,
        });
      }
    }

    for (const axis of TEMPERAMENT_AXES) {
      const val = char.temperament[axis];
      if (val < 0 || val > 100) {
        issues.push({
          severity: "error",
          domain: "characters",
          entityId: char.characterId,
          message: `Temperament "${axis}" (${val}) must be between 0 and 100.`,
        });
      }
    }

    const presetIds = new Set(char.outfitPresets.map((p) => p.presetId));
    for (const block of char.routine) {
      if (block.startMinuteOfDay >= block.endMinuteOfDay) {
        issues.push({
          severity: "error",
          domain: "routines",
          entityId: `${char.characterId}_${block.blockId}`,
          message: `Routine "${block.label}" start time must be earlier than end time.`,
        });
      }
      if (block.outfitPresetId && !presetIds.has(block.outfitPresetId)) {
        issues.push({
          severity: "warning",
          domain: "routines",
          entityId: `${char.characterId}_${block.blockId}`,
          message: `Routine "${block.label}" references missing outfit preset "${block.outfitPresetId}".`,
        });
      }
    }
  }

  if (!characterIds.has(PROTAGONIST_CHARACTER_ID)) {
    issues.push({
      severity: "error",
      domain: "characters",
      entityId: PROTAGONIST_CHARACTER_ID,
      message: `Protagonist "${PROTAGONIST_CHARACTER_ID}" must exist in the roster.`,
    });
  }

  for (const cue of bundle.dialogueCues) {
    if (!characterIds.has(cue.characterId)) {
      issues.push({
        severity: "warning",
        domain: "dialogue",
        entityId: cue.cueId,
        message: `Dialogue cue targets unknown character "${cue.characterId}".`,
      });
    }
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    ok: errorCount === 0,
    errorCount,
    warningCount,
    issues,
  };
}

export function serializeStudioBundle(bundle: GameStudioBundle): string {
  return JSON.stringify(bundle, null, 2);
}

export function parseStudioBundleJson(
  raw: string,
): { readonly ok: true; readonly bundle: GameStudioBundle } | { readonly ok: false; readonly error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<GameStudioBundle>;
    if (
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.bodyTypes) ||
      !Array.isArray(parsed.wardrobeParts) ||
      !Array.isArray(parsed.characters)
    ) {
      return {
        ok: false,
        error: "Invalid Game Studio JSON: missing schemaVersion=1, bodyTypes, wardrobeParts, or characters.",
      };
    }
    const defaults = createDefaultStudioBundle();
    const merged: GameStudioBundle = {
      schemaVersion: 1,
      updatedAtIso:
        typeof parsed.updatedAtIso === "string"
          ? parsed.updatedAtIso
          : new Date().toISOString(),
      physicsConfig: {
        ...defaults.physicsConfig,
        ...(parsed.physicsConfig ?? {}),
      },
      bodyTypes: parsed.bodyTypes,
      wardrobeParts: attachSemiStylizedRigBindings(parsed.wardrobeParts),
      characters: parsed.characters.map((character) => ({
        ...character,
        identityLocked:
          typeof character.identityLocked === "boolean"
            ? character.identityLocked
            : Boolean(CHARACTER_BIBLE_BY_ID[character.characterId]),
        bible: resolveCharacterBible(character) ?? undefined,
        visualDna: {
          ...character.visualDna,
          renderMode: resolveEffectiveRenderMode(character.visualDna.renderMode),
          spriteSheet:
            resolveBespokeSpriteSheet(
              character.characterId,
              character.visualDna.spriteSheet,
            ) ?? undefined,
          physicsBounds: resolveCharacterPhysicsBounds(
            character.characterId,
            character.visualDna.physicsBounds,
          ),
        },
      })),
      traits: Array.isArray(parsed.traits) ? parsed.traits : defaults.traits,
      perks: Array.isArray(parsed.perks) ? parsed.perks : defaults.perks,
      placeOverrides: Array.isArray(parsed.placeOverrides)
        ? parsed.placeOverrides
        : defaults.placeOverrides,
      dialogueCues: Array.isArray(parsed.dialogueCues)
        ? parsed.dialogueCues
        : defaults.dialogueCues,
    };
    const report = validateStudioBundle(merged);
    if (!report.ok) {
      return {
        ok: false,
        error: `Validation failed (${report.errorCount} error(s)): ${report.issues[0]?.message ?? "Unknown error"}`,
      };
    }
    return { ok: true, bundle: merged };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to parse JSON.",
    };
  }
}

export function loadStudioBundleFromStorage(): GameStudioBundle {
  const defaults = createDefaultStudioBundle();
  if (typeof window === "undefined" || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(STUDIO_BUNDLE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = parseStudioBundleJson(raw);
    return parsed.ok ? parsed.bundle : defaults;
  } catch {
    return defaults;
  }
}

export function persistStudioBundleToStorage(bundle: GameStudioBundle): void {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(
      STUDIO_BUNDLE_STORAGE_KEY,
      serializeStudioBundle(bundle),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStudioBundleStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.removeItem(STUDIO_BUNDLE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function duplicateLivingCharacter(
  source: LivingCharacterDefinition,
  newId: string,
  newDisplayName: string,
): LivingCharacterDefinition {
  return {
    ...source,
    characterId: newId,
    displayName: newDisplayName,
    shortName: newDisplayName.split(" ")[0] || newDisplayName,
    role: source.role === "protagonist" ? "secondary" : source.role,
    identityLocked: false,
    protagonistPresetId: undefined,
    visualDna: {
      ...source.visualDna,
      observableTraits: [...source.visualDna.observableTraits],
      spriteSheet: source.visualDna.spriteSheet
        ? {
            ...source.visualDna.spriteSheet,
            sheetId: `sheet_${newId}`,
            frameMap: { ...source.visualDna.spriteSheet.frameMap },
          }
        : undefined,
      animatedMedia: source.visualDna.animatedMedia
        ? {
            ...source.visualDna.animatedMedia,
            slots: { ...source.visualDna.animatedMedia.slots },
          }
        : undefined,
      physicsBounds: source.visualDna.physicsBounds
        ? { ...source.visualDna.physicsBounds }
        : undefined,
      portraitPlateOverrides: source.visualDna.portraitPlateOverrides
        ? { ...source.visualDna.portraitPlateOverrides }
        : undefined,
    },
    activeWardrobe: {
      ...source.activeWardrobe,
      colorOverrides: source.activeWardrobe.colorOverrides
        ? { ...source.activeWardrobe.colorOverrides }
        : undefined,
    },
    outfitPresets: source.outfitPresets.map((p) => ({
      ...p,
      wardrobe: { ...p.wardrobe },
    })),
    routine: source.routine.map((r, i) => ({
      ...r,
      blockId: `${newId}_block_${i + 1}`,
    })),
    relationships: source.relationships.map((rel) => ({ ...rel })),
    memories: [],
    dialogueLines: { ...source.dialogueLines },
  };
}

export function createBlankWardrobePart(
  partId: string,
  slot: WardrobeSlot,
  displayName: string,
): WardrobePartDefinition {
  const zOrderBySlot: Readonly<Record<WardrobeSlot, number>> = {
    hair_back: 10,
    top: 30,
    outerwear: 40,
    accessory_neck: 48,
    hair_front: 70,
    accessory_face: 76,
    accessory_head: 80,
    portrait_frame: 95,
  };
  return {
    partId,
    slot,
    displayName,
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#4f6478", secondary: "#2f3d4d", accent: "#e3b366" },
    zOrder: zOrderBySlot[slot],
    renderStyleKey:
      slot === "hair_back"
        ? "wavy_long"
        : slot === "hair_front"
          ? "soft_part"
          : slot === "top"
            ? "turtleneck"
            : slot === "outerwear"
              ? "knit_cardigan"
              : slot === "accessory_neck"
                ? "plaid_scarf"
                : slot === "accessory_head"
                  ? "ribbon_bow"
                  : slot === "accessory_face"
                    ? "wire_glasses"
                    : "standard",
    physicsChains: [],
    tags: ["custom"],
  };
}

export { createBlankLivingCharacter };
