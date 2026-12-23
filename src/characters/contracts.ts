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

export interface CharacterDraft {
  readonly displayName: string;
  readonly allocatedAttributes: CoreAttributes;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly appearance: CharacterAppearance;
}

export type CharacterExpression =
  | "neutral"
  | "happy"
  | "focused"
  | "tired"
  | "surprised";

export interface CharacterProfile {
  readonly characterId: string;
  readonly displayName: string;
  readonly role: "protagonist" | "npc";
  readonly baseAttributes: CoreAttributes;
  readonly effectiveAttributes: CoreAttributes;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly appearance: CharacterAppearance;
  readonly expression: CharacterExpression;
  readonly modifiers: readonly StatModifier[];
  readonly startingCashBonusCents: number;
}

export interface CharacterCatalog {
  readonly rules: CharacterCreationRules;
  readonly traits: readonly TraitDefinition[];
  readonly perks: readonly PerkDefinition[];
  readonly appearanceOptions: readonly AppearanceOptionDefinition[];
}
