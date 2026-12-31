import type { Weekday } from "../simulation/clock/worldClock";
import type { StatModifier, TypedCondition } from "./extensibility";

export const CORE_ATTRIBUTE_IDS = [
  "intellect",
  "charm",
  "appearance",
  "composure",
  "savvy",
] as const;

export type CoreAttributeId = (typeof CORE_ATTRIBUTE_IDS)[number];

export type CoreAttributes = Readonly<Record<CoreAttributeId, number>>;

export type TraitPolarity = "positive" | "negative" | "neutral";

export interface TraitDefinition {
  readonly traitId: string;
  readonly displayName: string;
  readonly polarity: TraitPolarity;
  readonly pointCost: number;
  readonly conflictsWith: readonly string[];
  readonly modifiers: readonly StatModifier[];
  readonly description: string;
}

export interface PerkDefinition {
  readonly perkId: string;
  readonly displayName: string;
  readonly pointCost: number;
  readonly modifiers: readonly StatModifier[];
  readonly description: string;
}

export const APPEARANCE_SLOTS = [
  "hairstyle",
  "outfit",
  "accessory",
  "portrait_frame",
] as const;

export type AppearanceSlot = (typeof APPEARANCE_SLOTS)[number];

export type CharacterAppearance = Readonly<Record<AppearanceSlot, string>>;

export interface AppearanceOptionDefinition {
  readonly optionId: string;
  readonly slot: AppearanceSlot;
  readonly displayName: string;
  readonly assetId: string;
  readonly unlockRule?: TypedCondition;
  readonly isDefault?: boolean;
}

export interface CharacterCreationRules {
  readonly defaultPointBudget: number;
  readonly baseAttributeValue: number;
  readonly minAttributeValue: number;
  readonly maxAttributeValue: number;
  readonly maxTraits: number;
  readonly maxPerks: number;
}

export const CHARACTER_EXPRESSIONS = [
  "neutral",
  "smile",
  "happy",
  "shy",
  "thoughtful",
  "focused",
  "surprised",
  "tired",
  "annoyed",
  "smug",
] as const;

export type CharacterExpression = (typeof CHARACTER_EXPRESSIONS)[number];

export const CHARACTER_POSES = [
  "relaxed",
  "hand_on_hip",
  "arms_crossed",
  "reading_book",
  "wave_greeting",
  "shy_fidget",
] as const;

export type CharacterPose = (typeof CHARACTER_POSES)[number];

export const CHARACTER_FACETS = [
  "calm",
  "warm",
  "guarded",
  "spirited",
  "focused",
] as const;

export type CharacterFacet = (typeof CHARACTER_FACETS)[number];

export type BodyArchetype = "feminine" | "masculine" | "androgynous";

export const SOCKET_IDS = [
  "head",
  "left_eye",
  "right_eye",
  "mouth",
  "cheeks",
  "hair_crown",
  "hair_back",
  "hair_left_lock",
  "hair_right_lock",
  "neck",
  "torso",
  "left_shoulder",
  "right_shoulder",
  "waist",
  "accessory_head",
] as const;

export type SocketId = (typeof SOCKET_IDS)[number];

export interface NormalizedPoint {
  readonly x: number;
  readonly y: number;
}

export interface PoseBodyTransform {
  readonly headTiltRad: number;
  readonly headOffsetX: number;
  readonly headOffsetY: number;
  readonly torsoLeanRad: number;
  readonly shoulderOffsetY: number;
  readonly leftArmPose: "down" | "hip" | "crossed" | "book" | "wave" | "fidget";
  readonly rightArmPose: "down" | "hip" | "crossed" | "book" | "wave" | "fidget";
}

export interface BodyTypeDefinition {
  readonly bodyTypeId: string;
  readonly displayName: string;
  readonly archetype: BodyArchetype;
  readonly description: string;
  readonly defaultHeightCm: number;
  readonly minHeightCm: number;
  readonly maxHeightCm: number;
  readonly shoulderWidthRatio: number;
  readonly torsoWidthRatio: number;
  readonly waistWidthRatio: number;
  readonly hipWidthRatio: number;
  readonly headScale: number;
  readonly neckWidthRatio: number;
  readonly sockets: Readonly<Record<SocketId, NormalizedPoint>>;
  readonly poseTransforms: Readonly<Record<CharacterPose, PoseBodyTransform>>;
}

export const WARDROBE_SLOTS = [
  "hair_back",
  "hair_front",
  "top",
  "outerwear",
  "accessory_head",
  "accessory_neck",
  "accessory_face",
  "portrait_frame",
] as const;

export type WardrobeSlot = (typeof WARDROBE_SLOTS)[number];

export interface WardrobeColorChannels {
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
}

export interface BodyTypePartAdjustment {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

export type PhysicsChainEngine = "rapier2d" | "spring_bone";

export type PhysicsChainRenderStyle =
  | "hair_lock"
  | "ponytail"
  | "ribbon_tail"
  | "scarf_tail"
  | "lanyard_charm"
  | "coat_hem"
  | "hairpin_glint";

export type LayerRecolorMode = "none" | "gradient_map" | "tint";

export interface ContactShadowConfig {
  readonly enabled: boolean;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blurPx: number;
  readonly opacity: number;
  readonly tintHex: string;
}

export interface ArchetypeLayerTransform {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotationDeg?: number;
}

export interface SpriteLayerBinding {
  readonly assetKey: string;
  readonly recolorMode: LayerRecolorMode;
  readonly recolorStrength: number;
  readonly contactShadow: ContactShadowConfig;
  readonly archetypeTransforms?: Readonly<
    Partial<Record<BodyArchetype, ArchetypeLayerTransform>>
  >;
}

export interface PhysicsMeshStripBinding {
  readonly assetKey: string;
  readonly slices: number;
  readonly widthScale: number;
  readonly lengthScale: number;
  readonly recolorMode: LayerRecolorMode;
  readonly recolorStrength: number;
  readonly pivotTopRatio: number;
  readonly zLayer?: "behind_body" | "front_layer";
}

export interface CharacterPhysicsChainDef {
  readonly chainId: string;
  readonly label: string;
  readonly engine: PhysicsChainEngine;
  readonly socketId: SocketId;
  readonly localOffsetX: number;
  readonly localOffsetY: number;
  readonly segments: number;
  readonly segmentLengthPx: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly gravityScale: number;
  readonly windSensitivity: number;
  readonly maxAngleRad: number;
  readonly widthPx: number;
  readonly taper: number;
  readonly colorChannel: "hair" | "primary" | "secondary" | "accent";
  readonly renderStyle: PhysicsChainRenderStyle;
  readonly meshStrip?: PhysicsMeshStripBinding;
}

export interface WardrobePartDefinition {
  readonly partId: string;
  readonly slot: WardrobeSlot;
  readonly displayName: string;
  readonly compatibleBodyTypes: readonly string[];
  readonly defaultColors: WardrobeColorChannels;
  readonly zOrder: number;
  readonly renderStyleKey: string;
  readonly spriteLayer?: SpriteLayerBinding;
  readonly customLayerImageUrl?: string;
  readonly bodyTypeAdjustments?: Readonly<
    Record<string, BodyTypePartAdjustment>
  >;
  readonly physicsChains: readonly CharacterPhysicsChainDef[];
  readonly unlockRule?: TypedCondition;
  readonly isDefault?: boolean;
  readonly tags: readonly string[];
}

export interface ModularWardrobeLoadout {
  readonly hair_back: string;
  readonly hair_front: string;
  readonly top: string;
  readonly outerwear: string;
  readonly accessory_head: string;
  readonly accessory_neck: string;
  readonly accessory_face: string;
  readonly portrait_frame: string;
  readonly colorOverrides?: Readonly<
    Record<string, Partial<WardrobeColorChannels>>
  >;
}

export type CharacterRenderMode =
  | "bespoke_spritesheet"
  | "semi_stylized_png_rig"
  | "modular_rig"
  | "illustrated_plate_hybrid"
  | "procedural_fallback";

export type CharacterPhysicsMode =
  | "subtle_portrait_rig"
  | "bounded_rapier_chains"
  | "static_plate";

export interface CharacterPhysicsBounds {
  readonly enabled: boolean;
  readonly mode: CharacterPhysicsMode;
  readonly breathingAmplitudePx: number;
  readonly breathingSpeedHz: number;
  readonly headSwayMaxDeg: number;
  readonly headSwayMaxPx: number;
  readonly maxChainAngleDeg: number;
  readonly maxChainDisplacementPx: number;
  readonly windMultiplier: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly expressionCrossfadeMs: number;
}

export type SpriteSheetFrameSlot = CharacterExpression | "talk_open" | "blink";

export interface CharacterSpriteSheetConfig {
  readonly sheetId: string;
  readonly displayName: string;
  readonly frameMap: Readonly<Partial<Record<SpriteSheetFrameSlot, string>>>;
  /** Optional dedicated rain-soaked (_wet) portrait variants per expression */
  readonly wetFrameMap?: Readonly<Partial<Record<SpriteSheetFrameSlot, string>>>;
  readonly scale: number;
  readonly offsetY: number;
}

export type AnimatedPortraitPlaybackMode = "live_video" | "baked_spritesheet";

export type AnimatedMediaSlotKey = CharacterExpression | "default" | "talk_open";

export interface ChromaKeySettings {
  readonly enabled: boolean;
  readonly keyColorHex: string;
  readonly similarity: number;
  readonly smoothness: number;
  readonly spillSuppression: number;
  readonly edgeChokePx: number;
}

export interface AnimatedExpressionMediaSlot {
  readonly slotId: string;
  readonly label: string;
  readonly mode: AnimatedPortraitPlaybackMode;
  readonly mediaUrl: string;
  readonly sourceVideoUrl?: string;
  readonly fps: number;
  readonly frameCount: number;
  readonly cols: number;
  readonly rows: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly playbackRate: number;
  readonly chromaKey: ChromaKeySettings;
}

export interface CharacterAnimatedMediaConfig {
  readonly enabled: boolean;
  readonly fallbackToDefaultLoop: boolean;
  readonly fallbackToStillPortraits: boolean;
  readonly slots: Readonly<
    Partial<Record<AnimatedMediaSlotKey, AnimatedExpressionMediaSlot>>
  >;
}

export interface CharacterVisualDna {
  readonly bodyTypeId: string;
  readonly heightCm: number;
  readonly widthScale: number;
  readonly skinToneHex: string;
  readonly eyeColorHex: string;
  readonly hairColorHex: string;
  readonly hairHighlightHex: string;
  readonly blushTintHex: string;
  readonly observableTraits: readonly string[];
  readonly renderMode: CharacterRenderMode;
  readonly spriteSheet?: CharacterSpriteSheetConfig;
  readonly animatedMedia?: CharacterAnimatedMediaConfig;
  readonly physicsBounds?: CharacterPhysicsBounds;
  readonly portraitPlateOverrides?: Readonly<Record<string, string>>;
}

export const TEMPERAMENT_AXES = [
  "shyness",
  "warmth",
  "discipline",
  "spontaneity",
  "loyalty",
] as const;

export type TemperamentAxis = (typeof TEMPERAMENT_AXES)[number];
export type TemperamentProfile = Readonly<Record<TemperamentAxis, number>>;

export type CharacterChannel = "in_person" | "sms" | "im";

export interface CharacterRoutineBlock {
  readonly blockId: string;
  readonly label: string;
  readonly days: readonly Weekday[];
  readonly startMinuteOfDay: number;
  readonly endMinuteOfDay: number;
  readonly placeId: string;
  readonly viewId: string;
  readonly activityLabel: string;
  readonly outfitPresetId: string;
  readonly pose: CharacterPose;
  readonly expression: CharacterExpression;
  readonly channelWillingness: Readonly<Record<CharacterChannel, number>>;
}

export interface MultidimensionalRelationship {
  readonly targetCharacterId: string;
  readonly familiarity: number;
  readonly trust: number;
  readonly comfort: number;
  readonly respect: number;
  readonly affection: number;
  readonly attraction: number;
  readonly annoyance: number;
  readonly suspicion: number;
  readonly resentment: number;
  readonly quietUntilMinute?: number | null;
  readonly checkInPlanned?: boolean;
}

export interface CharacterNeedsSnapshot {
  readonly hunger: number;
  readonly hydration: number;
  readonly rest: number;
  readonly energy: number;
  readonly social: number;
  readonly curiosity: number;
}

export interface DerivedMindGoal {
  readonly goalId: string;
  readonly need: keyof CharacterNeedsSnapshot;
  readonly label: string;
  readonly urgency: number;
}

export interface ScopedCharacterMemory {
  readonly memoryId: string;
  readonly day: number;
  readonly minuteOfDay: number;
  readonly topic: string;
  readonly summary: string;
  readonly witnessIds: readonly string[];
  readonly emotionalTag: "warm" | "awkward" | "curious" | "tense" | "neutral";
}

export interface CharacterOutfitPreset {
  readonly presetId: string;
  readonly label: string;
  readonly wardrobe: ModularWardrobeLoadout;
}

export type CharacterTownPillar =
  | "school"
  | "cafe"
  | "neighborhood"
  | "online";

export type ProtagonistBasePresetId =
  | "protagonist_masc"
  | "protagonist_fem";

export type RecommendedChromaKeyHex = "#00FF00" | "#FF00FF";

export interface CharacterBibleProfile {
  readonly heritage: string;
  readonly archetype: string;
  readonly townPillar: CharacterTownPillar;
  readonly romanceable: boolean;
  readonly romanceVibe: string;
  readonly personalityCore: string;
  readonly postureAndBodyLanguage: string;
  readonly signatureStyle2005: string;
  readonly keyExpressions: readonly CharacterExpression[];
  readonly speechCadence: string;
  readonly imHandle: string;
  readonly recommendedChromaKeyHex: RecommendedChromaKeyHex;
  readonly chromaKeyReason: string;
}

export interface LivingCharacterDefinition {
  readonly characterId: string;
  readonly displayName: string;
  readonly shortName: string;
  readonly role: "protagonist" | "main" | "secondary" | "remote";
  readonly roleLabel: string;
  readonly reach: "local" | "remote";
  readonly voiceTag: string;
  readonly bio: string;
  readonly identityLocked?: boolean;
  readonly protagonistPresetId?: ProtagonistBasePresetId;
  readonly bible?: CharacterBibleProfile;
  readonly visualDna: CharacterVisualDna;
  readonly activeWardrobe: ModularWardrobeLoadout;
  readonly outfitPresets: readonly CharacterOutfitPreset[];
  readonly defaultPose: CharacterPose;
  readonly defaultExpression: CharacterExpression;
  readonly activeFacet: CharacterFacet;
  readonly baseAttributes: CoreAttributes;
  readonly temperament: TemperamentProfile;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly supportedChannels: readonly CharacterChannel[];
  readonly routine: readonly CharacterRoutineBlock[];
  readonly relationships: readonly MultidimensionalRelationship[];
  readonly needs: CharacterNeedsSnapshot;
  readonly memories: readonly ScopedCharacterMemory[];
  readonly dialogueLines: Readonly<Record<string, string>>;
}

export interface CharacterDraft {
  readonly displayName: string;
  readonly protagonistPresetId?: ProtagonistBasePresetId;
  readonly allocatedAttributes: CoreAttributes;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly appearance: CharacterAppearance;
  readonly visualDna?: CharacterVisualDna;
  readonly modularWardrobe?: ModularWardrobeLoadout;
  readonly defaultPose?: CharacterPose;
}

export interface CharacterProfile {
  readonly characterId: string;
  readonly displayName: string;
  readonly role: "protagonist" | "npc";
  readonly protagonistPresetId?: ProtagonistBasePresetId;
  readonly baseAttributes: CoreAttributes;
  readonly effectiveAttributes: CoreAttributes;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly appearance: CharacterAppearance;
  readonly expression: CharacterExpression;
  readonly pose?: CharacterPose;
  readonly visualDna?: CharacterVisualDna;
  readonly modularWardrobe?: ModularWardrobeLoadout;
  readonly modifiers: readonly StatModifier[];
  readonly startingCashBonusCents: number;
}

export interface CharacterCatalog {
  readonly rules: CharacterCreationRules;
  readonly traits: readonly TraitDefinition[];
  readonly perks: readonly PerkDefinition[];
  readonly appearanceOptions: readonly AppearanceOptionDefinition[];
}

export interface ResolvedCharacterVisualState {
  readonly characterId: string;
  readonly displayName: string;
  readonly bodyType: BodyTypeDefinition;
  readonly visualDna: CharacterVisualDna;
  readonly wardrobe: ModularWardrobeLoadout;
  readonly resolvedParts: readonly WardrobePartDefinition[];
  readonly activePhysicsChains: readonly CharacterPhysicsChainDef[];
  readonly pose: CharacterPose;
  readonly expression: CharacterExpression;
  readonly facet: CharacterFacet;
  readonly heightScale: number;
  readonly wardrobeDescription: readonly string[];
  readonly plateOverrideKey: string;
  readonly plateOverrideUrl: string | null;
  readonly spriteSheet: CharacterSpriteSheetConfig | null;
  readonly animatedMedia: CharacterAnimatedMediaConfig | null;
  readonly physicsBounds: CharacterPhysicsBounds;
}
