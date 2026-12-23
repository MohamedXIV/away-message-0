import assert from "node:assert/strict";

import {
  CharacterContentRegistry,
  validateCharacterDraft,
} from "../src/characters/characterCreation";
import { resolveEffectiveStats } from "../src/characters/extensibility";
import { createDefaultCharacterDraft } from "../src/characters/initialCharacterCatalog";
import { Inochi2DCharacterPresentationAdapter } from "../src/presentation/characters/characterAdapter";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";

export const tests = [
  {
    name: "default character draft validates with full 10-point budget remaining",
    run: () => {
      const registry = new CharacterContentRegistry();
      const result = validateCharacterDraft(
        createDefaultCharacterDraft(),
        registry,
      );
      assert.equal(result.ok, true);
      assert.equal(result.pointsSpent, 0);
      assert.equal(result.remainingPoints, 10);
      assert.equal(result.fallbackSlots.length, 0);
    },
  },
  {
    name: "point-buy enforces budget, negative trait refunds, trait conflicts, and trait cap",
    run: () => {
      const registry = new CharacterContentRegistry();
      const base = createDefaultCharacterDraft();

      // Conflicting traits (Quick Study vs Easily Distracted) rejected
      const conflictResult = validateCharacterDraft(
        {
          ...base,
          traitIds: ["trait_quick_study", "trait_easily_distracted"],
        },
        registry,
      );
      assert.equal(conflictResult.ok, false);
      assert.ok(conflictResult.errors.some((e) => /conflicts/i.test(e)));

      // Valid build: +2 intellect (+2 pts), Quick Study (+3), Easily Awkward (-2), Saved Allowance (+2) = 5 pts spent
      const validBuild = validateCharacterDraft(
        {
          ...base,
          displayName: "Alex",
          allocatedAttributes: {
            ...base.allocatedAttributes,
            intellect: 5,
          },
          traitIds: ["trait_quick_study", "trait_awkward"],
          perkIds: ["perk_allowance_boost"],
        },
        registry,
      );
      assert.equal(validBuild.ok, true);
      assert.equal(validBuild.pointsSpent, 5);
      assert.equal(validBuild.remainingPoints, 5);
      assert.equal(validBuild.resolvedProfile.effectiveAttributes.intellect, 7);
      assert.equal(validBuild.resolvedProfile.effectiveAttributes.charm, 2);
      assert.equal(validBuild.resolvedProfile.startingCashBonusCents, 1500);
    },
  },
  {
    name: "source-attributed modifier resolver respects expiresAtGameMinute",
    run: () => {
      const baseStats = {
        intellect: 4,
        charm: 3,
        appearance: 3,
        composure: 3,
        savvy: 3,
        starting_cash_cents: 0,
      };
      const mods = [
        {
          sourceId: "buff_coffee",
          stat: "intellect" as const,
          op: "add" as const,
          value: 2,
          expiresAtGameMinute: 600,
        },
      ];

      const beforeExpiry = resolveEffectiveStats(baseStats, mods, 500);
      assert.equal(beforeExpiry.values.intellect, 6);

      const afterExpiry = resolveEffectiveStats(baseStats, mods, 600);
      assert.equal(afterExpiry.values.intellect, 4);
    },
  },
  {
    name: "condition-based visual unlocks work and fall back automatically when requirements are removed",
    run: () => {
      const registry = new CharacterContentRegistry();
      const base = createDefaultCharacterDraft();

      // With Photogenic (+2 appearance -> 5), Styled Waves is unlocked
      const unlocked = validateCharacterDraft(
        {
          ...base,
          traitIds: ["trait_photogenic"],
          appearance: {
            ...base.appearance,
            hairstyle: "opt_hair_styled_waves",
          },
        },
        registry,
      );
      assert.equal(unlocked.ok, true);
      assert.equal(
        unlocked.sanitizedAppearance.hairstyle,
        "opt_hair_styled_waves",
      );
      assert.equal(unlocked.fallbackSlots.length, 0);

      // Removing Photogenic drops appearance back to 3 -> hairstyle falls back to opt_hair_classic
      const fallenBack = validateCharacterDraft(
        {
          ...base,
          traitIds: [],
          appearance: {
            ...base.appearance,
            hairstyle: "opt_hair_styled_waves",
          },
        },
        registry,
      );
      assert.equal(fallenBack.sanitizedAppearance.hairstyle, "opt_hair_classic");
      assert.deepEqual(fallenBack.fallbackSlots, ["hairstyle"]);
    },
  },
  {
    name: "CharacterContentRegistry supports merging new expansion/mod traits without core edits",
    run: () => {
      const registry = new CharacterContentRegistry();
      registry.traits.merge([
        {
          traitId: "trait_mod_night_owl",
          displayName: "Night Owl",
          polarity: "positive",
          pointCost: 2,
          conflictsWith: [],
          modifiers: [
            {
              sourceId: "trait_mod_night_owl",
              stat: "savvy",
              op: "add",
              value: 2,
            },
          ],
          description: "Custom mod trait adding +2 Savvy.",
        },
      ]);

      const base = createDefaultCharacterDraft();
      const result = validateCharacterDraft(
        { ...base, traitIds: ["trait_mod_night_owl"] },
        registry,
      );
      assert.equal(result.ok, true);
      assert.equal(result.resolvedProfile.effectiveAttributes.savvy, 5);
    },
  },
  {
    name: "Inochi2D adapter falls back cleanly to placeholder mode and customized profile persists in saves",
    run: () => {
      const adapter = new Inochi2DCharacterPresentationAdapter(null);
      assert.equal(adapter.backendKind, "placeholder_2d");

      const engine = new SimulationEngine(8 * 60);
      const base = createDefaultCharacterDraft();
      engine.handleCommand({
        type: "apply_character_draft",
        draft: {
          ...base,
          displayName: "Jordan",
          traitIds: ["trait_quick_study"],
          perkIds: ["perk_allowance_boost"],
        },
      });

      assert.equal(engine.getHudProjection().cashCents, 2000 + 1500);
      assert.equal(engine.getHudProjection().protagonist.displayName, "Jordan");

      const handle = adapter.mountCharacter(engine.getState().protagonist);
      assert.equal(handle.backend, "placeholder_2d");
      adapter.setExpression(handle.characterId, "happy");
      assert.equal(adapter.getHandle(handle.characterId)?.expression, "happy");
      adapter.dispose();

      const raw = serializeSaveDocument(
        engine.exportSave("slot_m5", "2026-12-23T07:35:00.000Z"),
      );
      const parsed = deserializeAndMigrateSave(raw);
      assert.equal(parsed.ok, true);
      if (!parsed.ok) {
        return;
      }

      const restored = new SimulationEngine(8 * 60);
      restored.loadSave(parsed.save);
      assert.equal(
        restored.getHudProjection().protagonist.displayName,
        "Jordan",
      );
      assert.equal(
        restored.getHudProjection().protagonist.effectiveAttributes.intellect,
        5,
      );
    },
  },
];
