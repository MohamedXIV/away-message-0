import {
  APPEARANCE_SLOTS,
  CORE_ATTRIBUTE_IDS,
  type AppearanceOptionDefinition,
  type AppearanceSlot,
  type CharacterAppearance,
  type CharacterCatalog,
  type CharacterCreationRules,
  type CharacterDraft,
  type CharacterProfile,
  type CoreAttributeId,
  type CoreAttributes,
  type PerkDefinition,
  type TraitDefinition,
} from "./contracts";
import {
  DataRegistry,
  evaluateCondition,
  resolveEffectiveStats,
  type ConditionContext,
  type StatId,
  type StatModifier,
} from "./extensibility";
import {
  INITIAL_CHARACTER_CATALOG,
  PROTAGONIST_CHARACTER_ID,
  createDefaultCharacterDraft,
} from "./initialCharacterCatalog";

export class CharacterContentRegistry {
  public readonly rules: CharacterCreationRules;
  public readonly traits: DataRegistry<TraitDefinition>;
  public readonly perks: DataRegistry<PerkDefinition>;
  public readonly appearanceOptions: DataRegistry<AppearanceOptionDefinition>;

  public constructor(catalog: CharacterCatalog = INITIAL_CHARACTER_CATALOG) {
    this.rules = catalog.rules;
    this.traits = new DataRegistry((t) => t.traitId, catalog.traits);
    this.perks = new DataRegistry((p) => p.perkId, catalog.perks);
    this.appearanceOptions = new DataRegistry(
      (o) => o.optionId,
      catalog.appearanceOptions,
    );
  }

  public getDefaultOptionForSlot(slot: AppearanceSlot): string {
    const slotOptions = this.appearanceOptions
      .list()
      .filter((option) => option.slot === slot);
    const explicitDefault = slotOptions.find((option) => option.isDefault);
    return explicitDefault?.optionId ?? slotOptions[0]?.optionId ?? "";
  }
}

export interface CharacterDraftValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly pointsSpent: number;
  readonly remainingPoints: number;
  readonly unlockedOptionIds: readonly string[];
  readonly sanitizedAppearance: CharacterAppearance;
  readonly fallbackSlots: readonly AppearanceSlot[];
  readonly resolvedProfile: CharacterProfile;
}

export function validateCharacterDraft(
  draft: CharacterDraft,
  registry: CharacterContentRegistry = new CharacterContentRegistry(),
  budgetOverride?: number,
): CharacterDraftValidationResult {
  const errors: string[] = [];
  const rules = registry.rules;
  const pointBudget = budgetOverride ?? rules.defaultPointBudget;

  const trimmedName = draft.displayName.trim();
  if (trimmedName.length === 0) {
    errors.push("Character display name cannot be empty.");
  }

  let attributePointsSpent = 0;
  for (const attr of CORE_ATTRIBUTE_IDS) {
    const val = draft.allocatedAttributes[attr];
    if (
      !Number.isInteger(val) ||
      val < rules.minAttributeValue ||
      val > rules.maxAttributeValue
    ) {
      errors.push(
        `Attribute "${attr}" must be an integer between ${rules.minAttributeValue} and ${rules.maxAttributeValue}.`,
      );
    } else {
      attributePointsSpent += val - rules.baseAttributeValue;
    }
  }

  const uniqueTraitIds = Array.from(new Set(draft.traitIds));
  if (uniqueTraitIds.length > rules.maxTraits) {
    errors.push(`Cannot select more than ${rules.maxTraits} traits.`);
  }

  const modifiers: StatModifier[] = [];
  let traitPointsSpent = 0;

  for (const traitId of uniqueTraitIds) {
    const trait = registry.traits.get(traitId);
    if (!trait) {
      errors.push(`Unknown trait "${traitId}".`);
      continue;
    }
    traitPointsSpent += trait.pointCost;
    modifiers.push(...trait.modifiers);

    for (const conflictId of trait.conflictsWith) {
      if (uniqueTraitIds.includes(conflictId)) {
        errors.push(
          `Trait "${trait.displayName}" conflicts with "${conflictId}".`,
        );
      }
    }
  }

  const uniquePerkIds = Array.from(new Set(draft.perkIds));
  if (uniquePerkIds.length > rules.maxPerks) {
    errors.push(`Cannot select more than ${rules.maxPerks} perks.`);
  }

  let perkPointsSpent = 0;
  for (const perkId of uniquePerkIds) {
    const perk = registry.perks.get(perkId);
    if (!perk) {
      errors.push(`Unknown perk "${perkId}".`);
      continue;
    }
    perkPointsSpent += perk.pointCost;
    modifiers.push(...perk.modifiers);
  }

  const pointsSpent = attributePointsSpent + traitPointsSpent + perkPointsSpent;
  const remainingPoints = pointBudget - pointsSpent;
  if (remainingPoints < 0) {
    errors.push(
      `Point budget exceeded by ${Math.abs(remainingPoints)} point(s).`,
    );
  }

  const baseStats: Record<StatId, number> = {
    intellect: draft.allocatedAttributes.intellect,
    charm: draft.allocatedAttributes.charm,
    appearance: draft.allocatedAttributes.appearance,
    composure: draft.allocatedAttributes.composure,
    savvy: draft.allocatedAttributes.savvy,
    starting_cash_cents: 0,
  };

  const resolved = resolveEffectiveStats(baseStats, modifiers, 0);
  const conditionContext: ConditionContext = {
    stats: resolved.values,
    traitIds: uniqueTraitIds,
    perkIds: uniquePerkIds,
  };

  const unlockedOptionIds: string[] = [];
  for (const option of registry.appearanceOptions.list()) {
    const unlocked =
      !option.unlockRule || evaluateCondition(option.unlockRule, conditionContext);
    if (unlocked) {
      unlockedOptionIds.push(option.optionId);
    }
  }

  const sanitizedAppearance: Record<AppearanceSlot, string> = {
    hairstyle: "",
    outfit: "",
    accessory: "",
    portrait_frame: "",
  };
  const fallbackSlots: AppearanceSlot[] = [];

  for (const slot of APPEARANCE_SLOTS) {
    const requestedId = draft.appearance[slot];
    const option = registry.appearanceOptions.get(requestedId);
    const isValidForSlot =
      option !== null &&
      option.slot === slot &&
      unlockedOptionIds.includes(option.optionId);

    if (isValidForSlot) {
      sanitizedAppearance[slot] = option.optionId;
    } else {
      sanitizedAppearance[slot] = registry.getDefaultOptionForSlot(slot);
      fallbackSlots.push(slot);
    }
  }

  const effectiveAttributes: Record<CoreAttributeId, number> = {
    intellect: Math.max(1, resolved.values.intellect),
    charm: Math.max(1, resolved.values.charm),
    appearance: Math.max(1, resolved.values.appearance),
    composure: Math.max(1, resolved.values.composure),
    savvy: Math.max(1, resolved.values.savvy),
  };

  const resolvedProfile: CharacterProfile = {
    characterId: PROTAGONIST_CHARACTER_ID,
    displayName: trimmedName || "Senior Protagonist",
    role: "protagonist",
    protagonistPresetId: draft.protagonistPresetId ?? "protagonist_masc",
    baseAttributes: { ...draft.allocatedAttributes } as CoreAttributes,
    effectiveAttributes,
    traitIds: uniqueTraitIds,
    perkIds: uniquePerkIds,
    appearance: sanitizedAppearance,
    expression: "neutral",
    pose: draft.defaultPose ?? "relaxed",
    visualDna: draft.visualDna,
    modularWardrobe: draft.modularWardrobe,
    modifiers: resolved.appliedModifiers,
    startingCashBonusCents: Math.max(0, resolved.values.starting_cash_cents),
  };

  return {
    ok: errors.length === 0,
    errors,
    pointsSpent,
    remainingPoints,
    unlockedOptionIds,
    sanitizedAppearance,
    fallbackSlots,
    resolvedProfile,
  };
}

export function createDefaultProtagonistProfile(
  registry: CharacterContentRegistry = new CharacterContentRegistry(),
): CharacterProfile {
  return validateCharacterDraft(createDefaultCharacterDraft(), registry)
    .resolvedProfile;
}
