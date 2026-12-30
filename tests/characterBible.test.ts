import assert from "node:assert/strict";

import {
  CHARACTER_BIBLE_BY_ID,
  PROTAGONIST_BASE_PRESETS,
  applyProtagonistPreset,
  buildGeminiChromaVideoPrompt,
  buildGeminiTransparentSheetPrompt,
  enforceIdentityLock,
  resolveCharacterBible,
} from "../src/characters/characterBible";
import { PROTAGONIST_CHARACTER_ID } from "../src/characters/initialCharacterCatalog";
import { INITIAL_LIVING_CHARACTERS } from "../src/characters/livingCharacterRoster";
import {
  createDefaultStudioBundle,
  validateStudioBundle,
} from "../src/studio/studioStore";

export const tests = [
  {
    name: "starter cast has 1 locked protagonist and 9 diverse romanceable NPCs covering all 4 Alderbrook pillars",
    run: () => {
      assert.equal(INITIAL_LIVING_CHARACTERS.length, 10);

      const protagonist = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
      );
      if (!protagonist) {
        throw new Error("Protagonist must exist in starter roster");
      }
      assert.equal(protagonist.identityLocked, true);
      assert.equal(protagonist.protagonistPresetId, "protagonist_masc");

      const npcs = INITIAL_LIVING_CHARACTERS.filter(
        (c) => c.characterId !== PROTAGONIST_CHARACTER_ID,
      );
      assert.equal(npcs.length, 9);

      const expectedNpcIds = [
        "npc_lena",
        "npc_classmate_a",
        "npc_clerk_a",
        "npc_luca",
        "npc_roxy",
        "npc_tariq",
        "npc_amara",
        "npc_kenji",
        "npc_priya",
      ];
      for (const id of expectedNpcIds) {
        const npc = npcs.find((c) => c.characterId === id);
        if (!npc) {
          throw new Error(`Expected starter NPC ${id} to exist`);
        }
        assert.equal(npc.identityLocked, true, `${id} should be identityLocked`);
        assert.equal(
          npc.role,
          "main",
          `${id} should be a main romanceable cast member`,
        );
        const bible = resolveCharacterBible(npc);
        if (!bible) {
          throw new Error(`${id} must have a Character Bible`);
        }
        assert.equal(bible.romanceable, true, `${id} must be romanceable`);
      }

      const coveredPillars = new Set(
        npcs.map((npc) => resolveCharacterBible(npc)?.townPillar),
      );
      assert.deepEqual(
        [...coveredPillars].sort(),
        ["cafe", "neighborhood", "online", "school"],
      );
    },
  },
  {
    name: "zero colons appear in character IDs, preset IDs, or IM handles (D-001)",
    run: () => {
      for (const ch of INITIAL_LIVING_CHARACTERS) {
        assert.equal(ch.characterId.includes(":"), false, ch.characterId);
        for (const preset of ch.outfitPresets) {
          assert.equal(preset.presetId.includes(":"), false, preset.presetId);
        }
        const bible = CHARACTER_BIBLE_BY_ID[ch.characterId];
        assert.ok(bible, `Missing bible entry for ${ch.characterId}`);
        assert.equal(bible.imHandle.includes(":"), false, bible.imHandle);
      }
      for (const presetId of Object.keys(PROTAGONIST_BASE_PRESETS)) {
        assert.equal(presetId.includes(":"), false, presetId);
      }
    },
  },
  {
    name: "finalized 11-character roster canon reflects updated heritages, styling, and grounded idle poses",
    run: () => {
      assert.match(
        PROTAGONIST_BASE_PRESETS.protagonist_fem.bible.signatureStyle2005,
        /honey-blonde/,
      );
      assert.match(
        PROTAGONIST_BASE_PRESETS.protagonist_fem.bible.signatureStyle2005,
        /olive-grey cotton zip-up hoodie/,
      );
      assert.equal(
        PROTAGONIST_BASE_PRESETS.protagonist_fem.bible.recommendedChromaKeyHex,
        "#FF00FF",
      );
      assert.equal(CHARACTER_BIBLE_BY_ID.npc_tariq.heritage, "Lebanese-Caucasian");
      assert.match(
        CHARACTER_BIBLE_BY_ID.npc_amara.heritage,
        /Ethiopian-Eritrean/,
      );
      assert.match(
        CHARACTER_BIBLE_BY_ID.npc_amara.signatureStyle2005,
        /terracotta-crimson/,
      );
      assert.match(
        CHARACTER_BIBLE_BY_ID.npc_priya.postureAndBodyLanguage,
        /sea-green/,
      );
      assert.equal(
        CHARACTER_BIBLE_BY_ID.npc_roxy.signatureStyle2005.includes("band-aid"),
        false,
      );
      assert.equal(
        CHARACTER_BIBLE_BY_ID.npc_roxy.signatureStyle2005.includes("headphones"),
        false,
      );
      assert.equal(
        CHARACTER_BIBLE_BY_ID.npc_luca.signatureStyle2005.includes("headphones"),
        false,
      );
      assert.equal(
        CHARACTER_BIBLE_BY_ID.npc_clerk_a.postureAndBodyLanguage.includes("wave"),
        false,
      );
    },
  },
  {
    name: "enforceIdentityLock blocks core DNA/silhouette edits while allowing name, wardrobe, sprites, video, and routine edits",
    run: () => {
      const tariq = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === "npc_tariq",
      );
      if (!tariq) {
        throw new Error("Expected npc_tariq");
      }

      const proposed = {
        ...tariq,
        identityLocked: false,
        displayName: "Tariq Mansour (Renamed)",
        roleLabel: "BBS Sysop & Tutor",
        visualDna: {
          ...tariq.visualDna,
          bodyTypeId: "body_fem_petite",
          heightCm: 155,
          widthScale: 0.85,
          skinToneHex: "#ffffff",
          eyeColorHex: "#00ff00",
          hairColorHex: "#ff00ff",
          hairHighlightHex: "#00ffff",
          blushTintHex: "#0000ff",
          observableTraits: ["tampered"],
        },
        activeWardrobe: {
          ...tariq.activeWardrobe,
          outerwear: "outer_school_blazer",
        },
      };

      const guarded = enforceIdentityLock(tariq, proposed);
      assert.equal(guarded.identityLocked, true);
      assert.equal(guarded.displayName, "Tariq Mansour (Renamed)");
      assert.equal(guarded.roleLabel, "BBS Sysop & Tutor");
      assert.equal(guarded.activeWardrobe.outerwear, "outer_school_blazer");
      assert.equal(guarded.visualDna.bodyTypeId, tariq.visualDna.bodyTypeId);
      assert.equal(guarded.visualDna.heightCm, tariq.visualDna.heightCm);
      assert.equal(guarded.visualDna.widthScale, tariq.visualDna.widthScale);
      assert.equal(guarded.visualDna.skinToneHex, tariq.visualDna.skinToneHex);
      assert.equal(guarded.visualDna.eyeColorHex, tariq.visualDna.eyeColorHex);
      assert.equal(guarded.visualDna.hairColorHex, tariq.visualDna.hairColorHex);
      assert.equal(
        guarded.visualDna.hairHighlightHex,
        tariq.visualDna.hairHighlightHex,
      );
      assert.equal(guarded.visualDna.blushTintHex, tariq.visualDna.blushTintHex);
      assert.deepEqual(
        guarded.visualDna.observableTraits,
        tariq.visualDna.observableTraits,
      );
    },
  },
  {
    name: "applyProtagonistPreset cleanly swaps Male Senior and Female Senior while preserving displayName and stats",
    run: () => {
      const base = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
      );
      if (!base) {
        throw new Error("Expected protagonist");
      }

      const customNamed = {
        ...base,
        displayName: "Jordan",
        traitIds: ["trait_night_owl"],
      };

      const fem = applyProtagonistPreset(customNamed, "protagonist_fem");
      assert.equal(fem.protagonistPresetId, "protagonist_fem");
      assert.equal(fem.displayName, "Jordan");
      assert.deepEqual(fem.traitIds, ["trait_night_owl"]);
      assert.equal(fem.visualDna.bodyTypeId, "body_fem_avg");
      assert.equal(fem.visualDna.heightCm, 166);
      assert.equal(
        fem.visualDna.spriteSheet?.frameMap.neutral,
        "protagonist_fem_neutral",
      );
      assert.equal(
        fem.bible?.archetype,
        PROTAGONIST_BASE_PRESETS.protagonist_fem.bible.archetype,
      );

      const backToMasc = applyProtagonistPreset(fem, "protagonist_masc");
      assert.equal(backToMasc.protagonistPresetId, "protagonist_masc");
      assert.equal(backToMasc.displayName, "Jordan");
      assert.equal(backToMasc.visualDna.bodyTypeId, "body_masc_lean");
      assert.equal(
        backToMasc.visualDna.spriteSheet?.frameMap.neutral,
        "protagonist_neutral",
      );
    },
  },
  {
    name: "Gemini Web PNG alpha and 4s Chroma-Key prompts embed personality, full-body PBR lighting, and non-colliding chroma key colors",
    run: () => {
      const tariq = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === "npc_tariq",
      );
      const amara = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === "npc_amara",
      );
      if (!tariq || !amara) {
        throw new Error("Expected Tariq and Amara");
      }

      const tariqSingle = buildGeminiTransparentSheetPrompt(tariq, {
        expression: "neutral",
        sheetMode: "single_portrait",
      });
      assert.match(tariqSingle, /full-body head-to-toe/);
      assert.match(tariqSingle, /realistic-stylized painterly/);
      assert.match(tariqSingle, /zero ink outlines/);
      assert.match(tariqSingle, /PBR-Ready Lighting/);
      assert.match(tariqSingle, /18-19 years old/);
      assert.match(tariqSingle, /no waving/);

      const tariqPng = buildGeminiTransparentSheetPrompt(tariq, {
        expression: "smile",
        sheetMode: "expression_grid",
      });
      assert.match(tariqPng, /TRUE TRANSPARENT PNG ALPHA BACKGROUND/);
      assert.match(tariqPng, /2x3 clean visual novel expression spritesheet/);
      assert.match(tariqPng, /Tariq/);

      const tariqVideo = buildGeminiChromaVideoPrompt(tariq, {
        expression: "focused",
      });
      assert.match(tariqVideo, /NEON MAGENTA \(#FF00FF\)/);
      assert.match(tariqVideo, /locked-off static camera/);
      assert.match(tariqVideo, /full-body head-to-toe/);

      const amaraVideo = buildGeminiChromaVideoPrompt(amara, {
        expression: "smile",
      });
      assert.match(amaraVideo, /CHROMA GREEN \(#00FF00\)/);
      assert.match(amaraVideo, /Amara/);
    },
  },
  {
    name: "default Studio bundle with all 10 locked characters validates with zero errors",
    run: () => {
      const bundle = createDefaultStudioBundle();
      const report = validateStudioBundle(bundle);
      assert.equal(report.ok, true, JSON.stringify(report.issues));
      assert.equal(report.errorCount, 0);
    },
  },
];
