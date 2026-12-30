import assert from "node:assert/strict";

import { resolveBakePainterlyConfig } from "../src/presentation/characters/chromaVideoEngine";
import {
  DEFAULT_SURFACE_MATERIAL_CONFIG,
  applyPainterlyPresetToMaterial,
  extractPainterlyConfigFromMaterial,
} from "../src/presentation/phaser/layeredMaterialPipeline";
import {
  DEFAULT_PAINTERLY_UNIFIER_CONFIG,
  PAINTERLY_UNIFIER_FRAGMENT_SHADER,
  PAINTERLY_UNIFIER_PRESETS,
  PAINTERLY_UNIFIER_VERTEX_SHADER,
  applyPainterlyPassCpu,
  getActivePainterlyUnifierConfig,
  normalizePainterlyConfig,
  resolvePainterlyPreset,
  setActivePainterlyUnifierConfig,
} from "../src/presentation/shaders/painterlyUnifierShader";

export const tests = [
  {
    name: "normalizePainterlyConfig clamps out-of-range values and handles NaN cleanly",
    run: () => {
      const normalized = normalizePainterlyConfig({
        enabled: true,
        strength: 5.5,
        brushRadius: 99,
        edgePreservation: -2,
        canvasGrain: 0.9,
        colorHarmony: Number.NaN,
      });

      assert.equal(normalized.enabled, true);
      assert.equal(normalized.strength, 1);
      assert.equal(normalized.brushRadius, 4);
      assert.equal(normalized.edgePreservation, 0);
      assert.equal(normalized.canvasGrain, 0.2);
      assert.equal(normalized.colorHarmony, 0);
    },
  },
  {
    name: "presets, SurfaceMaterialConfig helpers, and active runtime state sync cleanly",
    run: () => {
      const extracted = extractPainterlyConfigFromMaterial(
        DEFAULT_SURFACE_MATERIAL_CONFIG,
      );
      assert.deepEqual(extracted, DEFAULT_PAINTERLY_UNIFIER_CONFIG);

      const gouache = applyPainterlyPresetToMaterial(
        DEFAULT_SURFACE_MATERIAL_CONFIG,
        "storybook_gouache",
      );
      assert.equal(gouache.enablePainterlyUnifier, true);
      assert.equal(
        gouache.painterlyStrength,
        PAINTERLY_UNIFIER_PRESETS.storybook_gouache.strength,
      );
      assert.equal(
        gouache.painterlyBrushRadius,
        PAINTERLY_UNIFIER_PRESETS.storybook_gouache.brushRadius,
      );

      const updatedActive = setActivePainterlyUnifierConfig(
        extractPainterlyConfigFromMaterial(gouache),
      );
      assert.equal(
        getActivePainterlyUnifierConfig().strength,
        updatedActive.strength,
      );

      // Reset runtime state back to defaults
      setActivePainterlyUnifierConfig(DEFAULT_PAINTERLY_UNIFIER_CONFIG);
      assert.deepEqual(
        getActivePainterlyUnifierConfig(),
        DEFAULT_PAINTERLY_UNIFIER_CONFIG,
      );

      const off = applyPainterlyPresetToMaterial(gouache, "off");
      assert.equal(off.enablePainterlyUnifier, false);
      assert.equal(off.painterlyStrength, 0);
      assert.deepEqual(resolvePainterlyPreset("off"), PAINTERLY_UNIFIER_PRESETS.off);
    },
  },
  {
    name: "resolveBakePainterlyConfig resolves live Graphics Lab or explicit presets for Studio export",
    run: () => {
      assert.equal(resolveBakePainterlyConfig(false, "soft_painterly"), null);
      assert.equal(resolveBakePainterlyConfig(true, "off"), null);

      const explicitSoft = resolveBakePainterlyConfig(true, "soft_painterly");
      assert.deepEqual(explicitSoft, PAINTERLY_UNIFIER_PRESETS.soft_painterly);

      setActivePainterlyUnifierConfig(PAINTERLY_UNIFIER_PRESETS.storybook_gouache);
      const fromLive = resolveBakePainterlyConfig(true, "live_graphics_lab");
      assert.deepEqual(fromLive, PAINTERLY_UNIFIER_PRESETS.storybook_gouache);

      setActivePainterlyUnifierConfig(PAINTERLY_UNIFIER_PRESETS.off);
      assert.equal(resolveBakePainterlyConfig(true, "live_graphics_lab"), null);

      // Restore runtime default
      setActivePainterlyUnifierConfig(DEFAULT_PAINTERLY_UNIFIER_CONFIG);
    },
  },
  {
    name: "GLSL vertex and fragment shaders declare all configurable uniforms and preserve alpha",
    run: () => {
      assert.match(PAINTERLY_UNIFIER_VERTEX_SHADER, /aPosition/);
      assert.match(PAINTERLY_UNIFIER_FRAGMENT_SHADER, /uniform float uStrength/);
      assert.match(PAINTERLY_UNIFIER_FRAGMENT_SHADER, /uniform int uBrushRadius/);
      assert.match(
        PAINTERLY_UNIFIER_FRAGMENT_SHADER,
        /uniform float uEdgePreservation/,
      );
      assert.match(PAINTERLY_UNIFIER_FRAGMENT_SHADER, /uniform float uCanvasGrain/);
      assert.match(
        PAINTERLY_UNIFIER_FRAGMENT_SHADER,
        /uniform float uColorHarmony/,
      );
      assert.match(PAINTERLY_UNIFIER_FRAGMENT_SHADER, /center\.a/);
    },
  },
  {
    name: "applyPainterlyPassCpu is a lossless no-op when disabled or strength is 0",
    run: () => {
      const src = new Uint8ClampedArray([
        210, 140, 110, 255,
        0, 0, 0, 0,
        45, 80, 120, 200,
        255, 255, 255, 255,
      ]);

      const offOut = applyPainterlyPassCpu(src, 2, 2, {
        enabled: false,
        strength: 0.8,
      });
      assert.deepEqual([...offOut], [...src]);

      const zeroOut = applyPainterlyPassCpu(src, 2, 2, {
        enabled: true,
        strength: 0,
      });
      assert.deepEqual([...zeroOut], [...src]);
    },
  },
  {
    name: "applyPainterlyPassCpu strictly preserves transparent alpha while smoothing flat photographic noise",
    run: () => {
      const width = 6;
      const height = 6;
      const src = new Uint8ClampedArray(width * height * 4);

      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const idx = (y * width + x) * 4;
          const isBorder = x === 0 || y === 0 || x === width - 1 || y === height - 1;
          if (isBorder) {
            src[idx] = 0;
            src[idx + 1] = 0;
            src[idx + 2] = 0;
            src[idx + 3] = 0;
          } else {
            // Alternating micro-noise inside opaque character body
            const jitter = (x + y) % 2 === 0 ? 18 : -18;
            src[idx] = 160 + jitter;
            src[idx + 1] = 130 + jitter;
            src[idx + 2] = 110 + jitter;
            src[idx + 3] = 255;
          }
        }
      }

      const out = applyPainterlyPassCpu(src, width, height, {
        enabled: true,
        strength: 0.85,
        brushRadius: 2,
        edgePreservation: 0.2,
        canvasGrain: 0,
        colorHarmony: 0,
      });

      // Transparent border pixels must remain strictly transparent with zero bleed
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const idx = (y * width + x) * 4;
          const isBorder = x === 0 || y === 0 || x === width - 1 || y === height - 1;
          if (isBorder) {
            assert.equal(out[idx + 3], 0, "Transparent pixel must stay alpha=0");
            assert.equal(out[idx], 0, "Transparent pixel must have zero RGB bleed");
          } else {
            assert.equal(out[idx + 3], 255, "Opaque pixel must stay alpha=255");
          }
        }
      }

      // Interior micro-noise variance should drop after Kuwahara painterly smoothing
      const centerA = (2 * width + 2) * 4;
      const centerB = (2 * width + 3) * 4;
      const origDiff = Math.abs(src[centerA] - src[centerB]);
      const outDiff = Math.abs(out[centerA] - out[centerB]);
      assert.equal(
        outDiff < origDiff,
        true,
        `Expected interior noise diff (${outDiff}) < original (${origDiff})`,
      );
    },
  },
];
