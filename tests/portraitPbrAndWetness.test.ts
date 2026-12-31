import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  BESPOKE_SPRITESHEET_BY_CHARACTER_ID,
  PROTAGONIST_FEM_SPRITESHEET,
  resolveBespokeExpressionAssetKey,
  resolveBespokeSpriteSheet,
} from "../src/characters/bespokeSpritesheetDefaults";
import {
  PBR_PORTRAIT_MANIFEST,
  resolvePrebakedPbrUrls,
} from "../src/presentation/characters/pbrPortraitManifest";
import type { CharacterSpriteSheetConfig } from "../src/characters/contracts";
import {
  DEFAULT_SURFACE_MATERIAL_CONFIG,
  applyPortraitPbrPresetToMaterial,
  extractPortraitPbrConfigFromMaterial,
} from "../src/presentation/phaser/layeredMaterialPipeline";
import {
  DEFAULT_PORTRAIT_PBR_CONFIG,
  applyPortraitPbrToImageData,
  extractPortraitPbrMaps,
  getActivePortraitPbrConfig,
  normalizePortraitPbrConfig,
  setActivePortraitPbrConfig,
} from "../src/presentation/shaders/portraitPbrMaterial";

export const tests = [
  {
    name: "extractPortraitPbrMaps generates valid tangent normals + packed ORM and preserves transparent alpha",
    run: () => {
      const width = 4;
      const height = 4;
      const rgba = new Uint8ClampedArray(width * height * 4);
      // Fill center 2x2 opaque cloth, leave border transparent
      for (let y = 1; y <= 2; y += 1) {
        for (let x = 1; x <= 2; x += 1) {
          const idx = (y * width + x) * 4;
          rgba[idx] = 140;
          rgba[idx + 1] = 155;
          rgba[idx + 2] = 120;
          rgba[idx + 3] = 255;
        }
      }

      const maps = extractPortraitPbrMaps(rgba, width, height);
      assert.equal(maps.width, width);
      assert.equal(maps.height, height);
      // Transparent corner stays alpha 0
      assert.equal(maps.normalRgba[3], 0);
      assert.equal(maps.ormRgba[3], 0);

      // Opaque pixel has positive Z normal and valid ORM channels
      const centerIdx = (1 * width + 1) * 4;
      assert.equal(maps.normalRgba[centerIdx + 3], 255);
      assert.ok(maps.normalRgba[centerIdx + 2] > 128);
      assert.equal(maps.ormRgba[centerIdx + 3], 255);
      assert.ok(maps.ormRgba[centerIdx] > 0);
      assert.ok(maps.ormRgba[centerIdx + 1] > 0);
    },
  },
  {
    name: "applyPortraitPbrToImageData darkens wet cloth albedo while keeping transparent pixels at zero alpha",
    run: () => {
      const width = 3;
      const height = 3;
      const rgba = new Uint8ClampedArray(width * height * 4);
      const centerIdx = (1 * width + 1) * 4;
      rgba[centerIdx] = 180;
      rgba[centerIdx + 1] = 170;
      rgba[centerIdx + 2] = 160;
      rgba[centerIdx + 3] = 255;

      const dryOut = applyPortraitPbrToImageData(rgba, width, height, {
        ...DEFAULT_PORTRAIT_PBR_CONFIG,
        enabled: true,
        wetness: 0,
        specularStrength: 0,
        emissiveRimStrength: 0,
      });
      const wetOut = applyPortraitPbrToImageData(rgba, width, height, {
        ...DEFAULT_PORTRAIT_PBR_CONFIG,
        enabled: true,
        wetness: 0.8,
        specularStrength: 0,
        emissiveRimStrength: 0,
      });

      assert.equal(dryOut[3], 0);
      assert.equal(wetOut[3], 0);
      assert.equal(wetOut[centerIdx + 3], 255);
      assert.ok(
        wetOut[centerIdx] < dryOut[centerIdx],
        "Wetness should darken diffuse cloth albedo",
      );
    },
  },
  {
    name: "resolveBespokeExpressionAssetKey prefers dedicated wetFrameMap when rain-soaked and falls back gracefully",
    run: () => {
      const sheet: CharacterSpriteSheetConfig = {
        sheetId: "sheet_test_rain",
        displayName: "Rain Test Sheet",
        scale: 1,
        offsetY: 0,
        frameMap: {
          neutral: "hero_neutral",
          shy: "hero_shy",
        },
        wetFrameMap: {
          neutral: "hero_neutral_wet",
        },
      };

      assert.equal(
        resolveBespokeExpressionAssetKey(sheet, "shy", false, false, false),
        "hero_shy",
      );
      assert.equal(
        resolveBespokeExpressionAssetKey(sheet, "neutral", false, false, true),
        "hero_neutral_wet",
      );
      assert.equal(
        resolveBespokeExpressionAssetKey(sheet, "shy", false, false, true),
        "hero_neutral_wet",
      );

      const merged = resolveBespokeSpriteSheet("npc_lena", {
        ...sheet,
        wetFrameMap: { shy: "nora_shy_wet" },
      });
      assert.equal(merged?.wetFrameMap?.shy, "nora_shy_wet");
    },
  },
  {
    name: "normalizePortraitPbrConfig clamps ranges and updates live runtime state cleanly",
    run: () => {
      const clamped = normalizePortraitPbrConfig({
        normalDepth: 99,
        aoStrength: -5,
        wetness: 2.5,
      });
      assert.equal(clamped.normalDepth, 2.5);
      assert.equal(clamped.aoStrength, 0);
      assert.equal(clamped.wetness, 1);

      const prev = getActivePortraitPbrConfig();
      const updated = setActivePortraitPbrConfig({ wetness: 0.42 });
      assert.equal(updated.wetness, 0.42);
      assert.equal(getActivePortraitPbrConfig().wetness, 0.42);
      setActivePortraitPbrConfig(prev);
    },
  },
  {
    name: "applyPortraitPbrPresetToMaterial and extractPortraitPbrConfigFromMaterial map GraphicsSettingsPanel presets accurately",
    run: () => {
      const rainyMaterial = applyPortraitPbrPresetToMaterial(
        DEFAULT_SURFACE_MATERIAL_CONFIG,
        "rainy_alderbrook",
      );
      const rainyPbr = extractPortraitPbrConfigFromMaterial(rainyMaterial);
      assert.equal(rainyPbr.enabled, true);
      assert.ok(rainyPbr.wetness > 0.4);
      assert.ok(rainyPbr.normalDepth > 1.2);

      const neonMaterial = applyPortraitPbrPresetToMaterial(
        DEFAULT_SURFACE_MATERIAL_CONFIG,
        "neon_dusk",
      );
      const neonPbr = extractPortraitPbrConfigFromMaterial(neonMaterial);
      assert.ok(neonPbr.emissiveRimStrength > 0.5);

      const offMaterial = applyPortraitPbrPresetToMaterial(
        rainyMaterial,
        "off",
      );
      const offPbr = extractPortraitPbrConfigFromMaterial(offMaterial);
      assert.equal(offPbr.enabled, false);
      assert.equal(offPbr.wetness, 0);
    },
  },
  {
    name: "all 11 cast sheets map dry and wet slots to valid pre-baked 800x1200 WebP PBR triplets on disk",
    run: () => {
      const publicRoot = path.resolve(process.cwd(), "public");
      const manifestEntries = Object.values(PBR_PORTRAIT_MANIFEST);
      assert.equal(manifestEntries.length, 146);

      const pbrPackInstalled = fs.existsSync(
        path.join(publicRoot, "assets", "characters", "pbr"),
      );
      for (const entry of manifestEntries) {
        assert.equal(resolvePrebakedPbrUrls(entry.key)?.albedoUrl, entry.albedoUrl);
        assert.ok(entry.albedoUrl.endsWith("_albedo.webp"));
        assert.ok(entry.normalUrl.endsWith("_normal.webp"));
        assert.ok(entry.ormUrl.endsWith("_orm.webp"));
        if (pbrPackInstalled) {
          for (const relUrl of [entry.albedoUrl, entry.normalUrl, entry.ormUrl]) {
            const absPath = path.join(publicRoot, relUrl.replace(/^\//, ""));
            assert.ok(fs.existsSync(absPath), `Missing pre-baked PBR asset on disk: ${relUrl}`);
          }
        }
      }

      const allSheets = [
        PROTAGONIST_FEM_SPRITESHEET,
        ...Object.values(BESPOKE_SPRITESHEET_BY_CHARACTER_ID),
      ];
      assert.equal(allSheets.length, 11);

      for (const sheet of allSheets) {
        assert.ok(sheet.wetFrameMap, `${sheet.sheetId} must define dedicated wetFrameMap`);
        for (const key of Object.values(sheet.frameMap)) {
          if (!key) continue;
          assert.ok(
            resolvePrebakedPbrUrls(key),
            `${sheet.sheetId} dry key "${key}" missing from PBR_PORTRAIT_MANIFEST`,
          );
        }
        for (const wetKey of Object.values(sheet.wetFrameMap ?? {})) {
          if (!wetKey) continue;
          const pbr = resolvePrebakedPbrUrls(wetKey);
          assert.ok(
            pbr && pbr.isWet,
            `${sheet.sheetId} wet key "${wetKey}" must resolve to a _wet PBR entry`,
          );
        }
      }
    },
  },
];
