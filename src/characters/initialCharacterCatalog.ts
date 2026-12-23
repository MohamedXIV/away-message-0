import type {
  CharacterCatalog,
  CharacterCreationRules,
  CharacterDraft,
} from "./contracts";

export const PROTAGONIST_CHARACTER_ID = "char_protagonist" as const;

export const DEFAULT_CHARACTER_RULES: CharacterCreationRules = {
  defaultPointBudget: 10,
  baseAttributeValue: 3,
  minAttributeValue: 1,
  maxAttributeValue: 10,
  maxTraits: 3,
  maxPerks: 2,
};

export const INITIAL_CHARACTER_CATALOG: CharacterCatalog = {
  rules: DEFAULT_CHARACTER_RULES,
  traits: [
    {
      traitId: "trait_quick_study",
      displayName: "Quick Study",
      polarity: "positive",
      pointCost: 3,
      conflictsWith: ["trait_easily_distracted"],
      modifiers: [
        {
          sourceId: "trait_quick_study",
          stat: "intellect",
          op: "add",
          value: 2,
        },
      ],
      description: "Absorbs class material and exam prep faster.",
    },
    {
      traitId: "trait_silver_tongue",
      displayName: "Silver Tongue",
      polarity: "positive",
      pointCost: 3,
      conflictsWith: ["trait_awkward"],
      modifiers: [
        {
          sourceId: "trait_silver_tongue",
          stat: "charm",
          op: "add",
          value: 2,
        },
      ],
      description: "Natural conversationalist in hallways and instant messages.",
    },
    {
      traitId: "trait_photogenic",
      displayName: "Photogenic",
      polarity: "positive",
      pointCost: 3,
      conflictsWith: [],
      modifiers: [
        {
          sourceId: "trait_photogenic",
          stat: "appearance",
          op: "add",
          value: 2,
        },
      ],
      description: "Effortless presence that unlocks extra styling options.",
    },
    {
      traitId: "trait_cool_headed",
      displayName: "Cool-Headed",
      polarity: "positive",
      pointCost: 2,
      conflictsWith: ["trait_hot_tempered"],
      modifiers: [
        {
          sourceId: "trait_cool_headed",
          stat: "composure",
          op: "add",
          value: 2,
        },
      ],
      description: "Keeps steady nerves under exam and social pressure.",
    },
    {
      traitId: "trait_street_smart",
      displayName: "Street Smart",
      polarity: "positive",
      pointCost: 2,
      conflictsWith: [],
      modifiers: [
        {
          sourceId: "trait_street_smart",
          stat: "savvy",
          op: "add",
          value: 2,
        },
      ],
      description: "Sharp eye for deals, schedules, and small-town habits.",
    },
    {
      traitId: "trait_easily_distracted",
      displayName: "Easily Distracted",
      polarity: "negative",
      pointCost: -2,
      conflictsWith: ["trait_quick_study"],
      modifiers: [
        {
          sourceId: "trait_easily_distracted",
          stat: "intellect",
          op: "add",
          value: -1,
        },
      ],
      description: "Mind wanders during long lectures; refunds 2 creation points.",
    },
    {
      traitId: "trait_awkward",
      displayName: "Socially Awkward",
      polarity: "negative",
      pointCost: -2,
      conflictsWith: ["trait_silver_tongue"],
      modifiers: [
        {
          sourceId: "trait_awkward",
          stat: "charm",
          op: "add",
          value: -1,
        },
      ],
      description: "Overthinks small talk; refunds 2 creation points.",
    },
    {
      traitId: "trait_hot_tempered",
      displayName: "Hot-Tempered",
      polarity: "negative",
      pointCost: -2,
      conflictsWith: ["trait_cool_headed"],
      modifiers: [
        {
          sourceId: "trait_hot_tempered",
          stat: "composure",
          op: "add",
          value: -1,
        },
      ],
      description: "Quick to bristle when provoked; refunds 2 creation points.",
    },
  ],
  perks: [
    {
      perkId: "perk_allowance_boost",
      displayName: "Saved Allowance",
      pointCost: 2,
      modifiers: [
        {
          sourceId: "perk_allowance_boost",
          stat: "starting_cash_cents",
          op: "add",
          value: 1500,
        },
      ],
      description: "Start senior year with an extra $15.00 in pocket money.",
    },
    {
      perkId: "perk_honor_roll_habit",
      displayName: "Honor Roll Habit",
      pointCost: 2,
      modifiers: [
        {
          sourceId: "perk_honor_roll_habit",
          stat: "intellect",
          op: "add",
          value: 1,
        },
        {
          sourceId: "perk_honor_roll_habit",
          stat: "composure",
          op: "add",
          value: 1,
        },
      ],
      description: "Disciplined study routine (+1 Intellect, +1 Composure).",
    },
    {
      perkId: "perk_varsity_style",
      displayName: "Varsity Style",
      pointCost: 2,
      modifiers: [
        {
          sourceId: "perk_varsity_style",
          stat: "appearance",
          op: "add",
          value: 1,
        },
        {
          sourceId: "perk_varsity_style",
          stat: "charm",
          op: "add",
          value: 1,
        },
      ],
      description: "Polished look (+1 Appearance, +1 Charm) and Varsity Jacket unlock.",
    },
  ],
  appearanceOptions: [
    {
      optionId: "opt_hair_classic",
      slot: "hairstyle",
      displayName: "Classic Cut",
      assetId: "portrait_hair_classic",
      isDefault: true,
    },
    {
      optionId: "opt_hair_styled_waves",
      slot: "hairstyle",
      displayName: "Styled Waves",
      assetId: "portrait_hair_styled_waves",
      unlockRule: { kind: "min_stat", stat: "appearance", min: 5 },
    },
    {
      optionId: "opt_outfit_hoodie_2005",
      slot: "outfit",
      displayName: "2005 Zip Hoodie",
      assetId: "portrait_outfit_hoodie_2005",
      isDefault: true,
    },
    {
      optionId: "opt_outfit_varsity_jacket",
      slot: "outfit",
      displayName: "Varsity Jacket",
      assetId: "portrait_outfit_varsity_jacket",
      unlockRule: {
        kind: "any",
        conditions: [
          { kind: "min_stat", stat: "appearance", min: 6 },
          { kind: "has_perk", perkId: "perk_varsity_style" },
        ],
      },
    },
    {
      optionId: "opt_acc_none",
      slot: "accessory",
      displayName: "None",
      assetId: "portrait_acc_none",
      isDefault: true,
    },
    {
      optionId: "opt_acc_headphones_neck",
      slot: "accessory",
      displayName: "Neck Headphones",
      assetId: "portrait_acc_headphones_neck",
    },
    {
      optionId: "opt_acc_retro_glasses",
      slot: "accessory",
      displayName: "Wire-Rim Glasses",
      assetId: "portrait_acc_retro_glasses",
      unlockRule: { kind: "min_stat", stat: "intellect", min: 5 },
    },
    {
      optionId: "opt_frame_standard",
      slot: "portrait_frame",
      displayName: "Standard Polaroid",
      assetId: "portrait_frame_standard",
      isDefault: true,
    },
    {
      optionId: "opt_frame_spotlight",
      slot: "portrait_frame",
      displayName: "Spotlight Frame",
      assetId: "portrait_frame_spotlight",
      unlockRule: { kind: "min_stat", stat: "charm", min: 6 },
    },
  ],
};

export function createDefaultCharacterDraft(): CharacterDraft {
  const base = DEFAULT_CHARACTER_RULES.baseAttributeValue;
  return {
    displayName: "Senior Protagonist",
    allocatedAttributes: {
      intellect: base,
      charm: base,
      appearance: base,
      composure: base,
      savvy: base,
    },
    traitIds: [],
    perkIds: [],
    appearance: {
      hairstyle: "opt_hair_classic",
      outfit: "opt_outfit_hoodie_2005",
      accessory: "opt_acc_none",
      portrait_frame: "opt_frame_standard",
    },
  };
}
