import assert from "node:assert/strict";

import {
  INITIAL_BODY_TYPES,
  INITIAL_WARDROBE_PARTS,
  computeHeightScaleRatio,
  getDefaultModularWardrobe,
  isPartCompatibleWithBodyType,
  listCompatiblePartsForSlot,
  resolveCharacterVisualState,
} from "../src/characters/bodyTypesAndWardrobe";
import { PROTAGONIST_CHARACTER_ID } from "../src/characters/initialCharacterCatalog";
import {
  INITIAL_LIVING_CHARACTERS,
  createBlankLivingCharacter,
  deriveCharacterMindGoals,
  evaluateChannelAvailability,
  resolveLivingCharacterSchedule,
  selectScopedMemories,
  toLegacyNpcDefinitions,
} from "../src/characters/livingCharacterRoster";
import {
  clampCharacterPhysicsBounds,
  computeBoundedSpringSway,
  createBoundedSpringSwayState,
  PHYSICS_BOUNDS_LIMITS,
  resolveBespokeExpressionAssetKey,
} from "../src/characters/bespokeSpritesheetDefaults";
import {
  applyChromaKeyToRgbaBuffer,
  computeSpritesheetFrameCoords,
  computeSpritesheetGridLayout,
  DEFAULT_CHROMA_KEY_SETTINGS,
  resolveCharacterAnimatedMediaSlot,
} from "../src/characters/chromaKeyMath";
import { CHARACTER_EXPRESSIONS } from "../src/characters/contracts";
import {
  applyGradientMapToRgba,
  applySkinToneShiftToRgba,
  buildGradientMapLut,
  buildInochiRigManifest,
  buildPhysicsMeshStripQuads,
  computeMannequinCageTransform,
  resolveEffectiveRenderMode,
  resolveExpressionVisemeAssets,
} from "../src/characters/semiStylizedRigMath";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  createDefaultStudioBundle,
  duplicateLivingCharacter,
  parseStudioBundleJson,
  sanitizeStableId,
  serializeStudioBundle,
  validateStudioBundle,
} from "../src/studio/studioStore";

export const tests = [
  {
    name: "shared body types and mix-and-match wardrobe parts resolve across all 5 silhouettes",
    run: () => {
      assert.equal(INITIAL_BODY_TYPES.length, 5);
      for (const bodyType of INITIAL_BODY_TYPES) {
        const defaultWardrobe = getDefaultModularWardrobe(
          INITIAL_WARDROBE_PARTS,
          bodyType.bodyTypeId,
        );
        const testChar = createBlankLivingCharacter(
          `test_${bodyType.bodyTypeId}`,
          bodyType.displayName,
          bodyType.bodyTypeId,
        );
        const visual = resolveCharacterVisualState({
          character: testChar,
          bodyTypes: INITIAL_BODY_TYPES,
          wardrobeParts: INITIAL_WARDROBE_PARTS,
          wardrobeOverride: defaultWardrobe,
          poseOverride: "relaxed",
          expressionOverride: "smile",
        });

        assert.equal(visual.bodyType.bodyTypeId, bodyType.bodyTypeId);
        assert.ok(visual.resolvedParts.length >= 4);
        assert.ok(visual.heightScale > 0.8 && visual.heightScale < 1.2);
      }

      // Universal neck accessory can be worn by both Petite Frame and Broad Frame
      const scarf = INITIAL_WARDROBE_PARTS.find(
        (p) => p.slot === "accessory_neck" && p.renderStyleKey !== "none",
      );
      assert.ok(scarf, "Expected at least one neck accessory");
      assert.equal(isPartCompatibleWithBodyType(scarf, "body_fem_petite"), true);
      assert.equal(isPartCompatibleWithBodyType(scarf, "body_masc_broad"), true);

      const frontHairs = listCompatiblePartsForSlot(
        INITIAL_WARDROBE_PARTS,
        "hair_front",
        "body_andro_slim",
      );
      assert.ok(frontHairs.length >= 3);

      // Height ratio scales deterministically with heightCm
      assert.ok(computeHeightScaleRatio(186) > computeHeightScaleRatio(160));
    },
  },
  {
    name: "living character mind derives needs-based goals, channel willingness, and scoped memories",
    run: () => {
      const nora = INITIAL_LIVING_CHARACTERS.find(
        (c) => c.characterId === "npc_lena",
      );
      assert.ok(nora, "Expected Nora in living roster");

      const goals = deriveCharacterMindGoals({
        hunger: 32,
        hydration: 68,
        rest: 18,
        energy: 25,
        social: 52,
        curiosity: 75,
      });
      assert.ok(goals.length >= 3);
      assert.equal(goals[0].goalId, "rest");

      // Channel availability respects quiet-time boundary
      const quietNora = {
        ...nora,
        relationships: nora.relationships.map((edge) =>
          edge.targetCharacterId === PROTAGONIST_CHARACTER_ID
            ? { ...edge, quietUntilMinute: 24 * 60 }
            : edge,
        ),
      };
      const blockedQuiet = evaluateChannelAvailability(
        quietNora,
        18 * 60,
        "im",
        PROTAGONIST_CHARACTER_ID,
      );
      assert.equal(blockedQuiet.willing, false);

      const openInPerson = evaluateChannelAvailability(
        nora,
        18 * 60,
        "in_person",
        PROTAGONIST_CHARACTER_ID,
      );
      assert.equal(openInPerson.reachable, true);
      assert.equal(openInPerson.willing, true);

      const scoped = selectScopedMemories(nora, [PROTAGONIST_CHARACTER_ID]);
      assert.ok(scoped.length >= 1);

      const loc = resolveLivingCharacterSchedule(nora, 18 * 60);
      assert.equal(loc.placeId, "place_starlight_cafe");
    },
  },
  {
    name: "Game Studio bundle validates cleanly, catches colon IDs and invalid refs, and round-trips JSON",
    run: () => {
      const bundle = createDefaultStudioBundle();
      const valid = validateStudioBundle(bundle);
      assert.equal(valid.ok, true);
      assert.equal(valid.issues.filter((i) => i.severity === "error").length, 0);

      // Colon ID sanitizer removes forbidden colons (D-001)
      assert.equal(sanitizeStableId("npc:custom:bad", "npc"), "npc_custom_bad");

      // Invalid bundle with colon characterId and missing body type fails validation
      const broken = {
        ...bundle,
        characters: [
          ...bundle.characters,
          {
            ...createBlankLivingCharacter("bad_id", "Broken NPC"),
            characterId: "bad:id",
            visualDna: {
              ...bundle.characters[0].visualDna,
              bodyTypeId: "nonexistent_body",
            },
          },
        ],
      };
      const invalidCheck = validateStudioBundle(broken);
      assert.equal(invalidCheck.ok, false);
      assert.ok(
        invalidCheck.issues.some((i) => /colon/i.test(i.message)),
      );
      assert.ok(
        invalidCheck.issues.some((i) => i.message.includes("nonexistent_body")),
      );

      // Duplicate character generates unique colon-free ID
      const duplicated = duplicateLivingCharacter(
        bundle.characters[1],
        "npc_nora_copy",
        "Nora Twin",
      );
      assert.notEqual(duplicated.characterId, bundle.characters[1].characterId);
      assert.equal(duplicated.characterId.includes(":"), false);

      // JSON round-trip preserves roster and physics config
      const rawJson = serializeStudioBundle(bundle);
      const parsed = parseStudioBundleJson(rawJson);
      assert.equal(parsed.ok, true);
      if (parsed.ok) {
        assert.equal(parsed.bundle.characters.length, bundle.characters.length);
        assert.equal(parsed.bundle.bodyTypes.length, bundle.bodyTypes.length);
      }
    },
  },
  {
    name: "SimulationEngine hot-reloads Studio NPC catalog without losing existing relationships",
    run: () => {
      const engine = new SimulationEngine(18 * 60);
      const bundle = createDefaultStudioBundle();

      // Add a new custom Studio NPC scheduled at place_home
      const customNpc = {
        ...createBlankLivingCharacter("npc_custom_guest", "Tessa (Studio NPC)"),
        routine: [
          {
            blockId: "blk_tessa_home",
            label: "Visiting Cedarway Motel",
            days: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ] as const,
            startMinuteOfDay: 0,
            endMinuteOfDay: 1440,
            placeId: "place_home",
            viewId: "view_home_bedroom",
            activityLabel: "Testing live Studio hot-reload",
            outfitPresetId: "preset_default",
            pose: "wave_greeting" as const,
            expression: "smile" as const,
            channelWillingness: { in_person: 90, sms: 80, im: 80 },
          },
        ],
      };

      const npcDefs = toLegacyNpcDefinitions([
        ...bundle.characters,
        customNpc,
      ]);
      assert.equal(
        npcDefs.some((n) => n.npcId === PROTAGONIST_CHARACTER_ID),
        false,
      );

      engine.handleCommand({
        type: "apply_studio_npc_catalog",
        npcs: npcDefs,
      });

      const hud = engine.getHudProjection();
      assert.ok(
        hud.narrative.presentNpcs.some((n) => n.npcId === "npc_custom_guest"),
        "Custom Studio NPC should immediately appear at place_home",
      );
    },
  },
  {
    name: "3-tone gradient-map LUT and skin-tone shift recolor midtones while protecting dark ink and alpha",
    run: () => {
      const lut = buildGradientMapLut("#1e1214", "#8a3638", "#e8a898");
      assert.equal(lut.length, 256 * 3);

      // 3 pixels: transparent, dark ink contour, midtone hair
      const rgba = new Uint8ClampedArray([
        180, 120, 90, 0,
        18, 14, 12, 255,
        128, 128, 128, 255,
      ]);
      applyGradientMapToRgba(rgba, lut, 0.9);
      // Transparent pixel untouched
      assert.equal(rgba[3], 0);
      // Dark ink stays dark (protected by luminance floor)
      assert.ok(rgba[4] < 45 && rgba[5] < 45 && rgba[6] < 45);
      // Midtone shifts strongly toward crimson (#8a3638 => R > G & R > B)
      assert.ok(rgba[8] > rgba[9] + 30 && rgba[8] > rgba[10] + 30);

      // Skin-tone shift warms/darkens neutral skin toward deeper tone without touching ink
      const skinPixels = new Uint8ClampedArray([
        22, 18, 16, 255,
        232, 198, 174, 255,
      ]);
      applySkinToneShiftToRgba(skinPixels, "#a46a49", "#e7bea0", 0.8);
      assert.ok(skinPixels[0] < 35, "Dark ink outline remains dark");
      assert.ok(skinPixels[4] < 220, "Skin midtone shifts toward deeper target tone");
    },
  },
  {
    name: "2D physics mesh strip triangulation produces finite quads and monotonic UVs",
    run: () => {
      const quads = buildPhysicsMeshStripQuads({
        spine: [
          { x: 200, y: 120 },
          { x: 204, y: 155 },
          { x: 214, y: 190 },
          { x: 230, y: 220 },
        ],
        slices: 8,
        stripWidthPx: 36,
        taper: 0.72,
        imageWidth: 160,
        imageHeight: 380,
        pivotTopRatio: 0.04,
      });

      assert.equal(quads.length, 8);
      for (const quad of quads) {
        assert.ok(Number.isFinite(quad.topLeft.x) && Number.isFinite(quad.topLeft.y));
        assert.ok(Number.isFinite(quad.bottomRight.x) && Number.isFinite(quad.bottomRight.y));
        assert.equal(quad.triangles.length, 2);
        const tri0 = quad.triangles[0];
        assert.ok(tri0.src[0].y >= 0 && tri0.src[2].y <= 380 && tri0.src[0].y < tri0.src[2].y);
      }
      assert.equal(quads[0].triangles[0].src[0].y, 0);
      assert.equal(quads[quads.length - 1].triangles[0].src[2].y, 380);
    },
  },
  {
    name: "mannequin cage transform selects Fem/Masc masters across all 5 body types and resolves all visemes",
    run: () => {
      for (const bt of INITIAL_BODY_TYPES) {
        const cage = computeMannequinCageTransform({
          canvasWidth: 560,
          canvasHeight: 740,
          bodyType: bt,
          heightScale: 1.0,
          widthScale: 1.0,
          swayX: 0,
          breathingOffsetY: 0,
        });
        assert.equal(
          cage.baseAssetKey,
          bt.archetype === "masculine" ? "base_masc_waistup" : "base_fem_waistup",
        );
        assert.ok(cage.drawW > 200 && cage.drawH > 400);
        assert.ok(cage.sockets.head.y < cage.sockets.neck.y);
        assert.ok(cage.sockets.neck.y < cage.sockets.torso.y);
        assert.ok(cage.sockets.left_eye.x < cage.sockets.right_eye.x);
      }

      // Blink overrides eyes; speech overrides mouth viseme
      const blink = resolveExpressionVisemeAssets({
        expression: "neutral",
        blinkAmount: 0.9,
        talkOpen: 0.7,
      });
      assert.equal(blink.eyeAssetKey, "eyes_blink");
      assert.equal(blink.mouthAssetKey, "mouth_happy_open");

      for (const expr of CHARACTER_EXPRESSIONS) {
        const v = resolveExpressionVisemeAssets({
          expression: expr,
          blinkAmount: 0,
          talkOpen: 0,
        });
        assert.ok(v.mouthScaleY > 0.5 && v.mouthScaleY < 1.5);
      }
    },
  },
  {
    name: "wardrobe defaults bind semi-stylized PNGs & 2D mesh strips and export a colon-free Inochi2D manifest",
    run: () => {
      assert.equal(resolveEffectiveRenderMode("modular_rig"), "bespoke_spritesheet");
      assert.equal(resolveEffectiveRenderMode("bespoke_spritesheet"), "bespoke_spritesheet");
      assert.equal(resolveEffectiveRenderMode("semi_stylized_png_rig"), "semi_stylized_png_rig");
      assert.equal(resolveEffectiveRenderMode("procedural_fallback"), "procedural_fallback");

      const scarf = INITIAL_WARDROBE_PARTS.find((p) => p.partId === "acc_neck_plaid_scarf");
      assert.ok(scarf?.spriteLayer?.assetKey === "acc_neck_plaid_scarf_collar");
      assert.ok(
        scarf?.physicsChains.some(
          (c) => c.meshStrip?.assetKey === "mesh_plaid_scarf_tail",
        ),
      );

      const nora = INITIAL_LIVING_CHARACTERS.find((c) => c.characterId === "npc_lena");
      assert.ok(nora);
      const visual = resolveCharacterVisualState({
        character: nora,
        bodyTypes: INITIAL_BODY_TYPES,
        wardrobeParts: INITIAL_WARDROBE_PARTS,
      });
      const manifest = buildInochiRigManifest(nora, visual);
      assert.equal(manifest.manifestVersion, 1);
      assert.equal(manifest.masterArchetype, "feminine");
      assert.equal(manifest.renderMode, "bespoke_spritesheet");
      assert.ok(manifest.layers.length >= 4);
      assert.ok(manifest.meshDeformChains.length >= 3);
      assert.equal(manifest.characterId.includes(":"), false);
      for (const layer of manifest.layers) {
        assert.equal(layer.partId.includes(":"), false);
        assert.equal(layer.assetKey.includes(":"), false);
      }
      for (const chain of manifest.meshDeformChains) {
        assert.equal(chain.chainId.includes(":"), false);
        assert.equal(chain.assetKey.includes(":"), false);
      }
    },
  },
  {
    name: "all 10 starter cast characters resolve bespoke spritesheets across all 10 expressions and enforce strict physics bounds",
    run: () => {
      assert.equal(INITIAL_LIVING_CHARACTERS.length, 10);
      for (const char of INITIAL_LIVING_CHARACTERS) {
        const visual = resolveCharacterVisualState({
          character: char,
          bodyTypes: INITIAL_BODY_TYPES,
          wardrobeParts: INITIAL_WARDROBE_PARTS,
        });
        assert.equal(resolveEffectiveRenderMode(visual.visualDna.renderMode), "bespoke_spritesheet");
        assert.ok(visual.spriteSheet, `Expected bespoke spritesheet for ${char.displayName}`);
        assert.equal(visual.spriteSheet.sheetId.includes(":"), false);

        for (const expr of CHARACTER_EXPRESSIONS) {
          const assetKey = resolveBespokeExpressionAssetKey(visual.spriteSheet, expr, false, false);
          assert.ok(assetKey && assetKey.length > 0, `Missing expression ${expr} for ${char.displayName}`);
          assert.equal(assetKey.includes(":"), false);
        }
        const talkKey = resolveBespokeExpressionAssetKey(visual.spriteSheet, "smile", true, false);
        assert.ok(talkKey && !talkKey.includes(":"));

        // Verify per-character physics bounds stay strictly inside safe limits
        assert.ok(visual.physicsBounds.maxChainAngleDeg <= PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.max);
        assert.ok(visual.physicsBounds.maxChainDisplacementPx <= PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.max);
        assert.ok(visual.physicsBounds.headSwayMaxDeg <= PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.max);
      }

      // Extreme out-of-range physics inputs must be clamped strictly
      const clamped = clampCharacterPhysicsBounds({
        enabled: true,
        mode: "bounded_rapier_chains",
        breathingAmplitudePx: 99,
        breathingSpeedHz: 12,
        headSwayMaxDeg: 45,
        headSwayMaxPx: 120,
        maxChainAngleDeg: 140,
        maxChainDisplacementPx: 250,
        windMultiplier: 5.0,
        stiffness: 999,
        damping: 0.1,
        expressionCrossfadeMs: 5000,
      });
      assert.equal(clamped.breathingAmplitudePx, PHYSICS_BOUNDS_LIMITS.breathingAmplitudePx.max);
      assert.equal(clamped.headSwayMaxDeg, PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.max);
      assert.equal(clamped.headSwayMaxPx, PHYSICS_BOUNDS_LIMITS.headSwayMaxPx.max);
      assert.equal(clamped.maxChainAngleDeg, PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.max);
      assert.equal(clamped.maxChainDisplacementPx, PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.max);
      assert.equal(clamped.windMultiplier, PHYSICS_BOUNDS_LIMITS.windMultiplier.max);
      assert.equal(clamped.damping, PHYSICS_BOUNDS_LIMITS.damping.min);

      // Bounded Spring-Bone sway never exceeds headSwayMaxPx / headSwayMaxDeg even under huge impulse
      const swayState = createBoundedSpringSwayState();
      const maxRad = (clamped.headSwayMaxDeg * Math.PI) / 180;
      for (let i = 0; i < 60; i += 1) {
        const res = computeBoundedSpringSway({
          state: swayState,
          bounds: clamped,
          targetX: 500,
          targetAngleRad: 2.0,
          impulseX: 1000,
          dtSec: 0.016,
          reducedMotion: false,
        });
        assert.ok(Math.abs(res.x) <= clamped.headSwayMaxPx + 1e-6);
        assert.ok(Math.abs(res.angleRad) <= maxRad + 1e-6);
      }

      // Studio bundle round-trip preserves bespoke spritesheets & per-character bounds
      const bundle = createDefaultStudioBundle();
      const parsed = parseStudioBundleJson(serializeStudioBundle(bundle));
      assert.equal(parsed.ok, true);
      if (parsed.ok) {
        const noraParsed = parsed.bundle.characters.find((c) => c.characterId === "npc_lena");
        assert.equal(noraParsed?.visualDna.renderMode, "bespoke_spritesheet");
        assert.equal(noraParsed?.visualDna.spriteSheet?.frameMap.happy, "nora_happy");
        assert.equal(noraParsed?.visualDna.physicsBounds?.maxChainAngleDeg, 10);
      }
    },
  },
  {
    name: "chroma-key YCbCr matting clears green screen, despills hair edges, packs spritesheets, and falls back to still expressions",
    run: () => {
      // 4x1 RGBA strip: [pure green bg, warm skin, chestnut hair with green spill, pure green bg]
      const buf = new Uint8ClampedArray([
        0, 255, 0, 255,
        228, 178, 148, 255,
        92, 132, 74, 255,
        12, 245, 18, 255,
      ]);
      applyChromaKeyToRgbaBuffer(buf, 4, 1, {
        ...DEFAULT_CHROMA_KEY_SETTINGS,
        edgeChokePx: 0,
      });

      // Pure green pixels keyed cleanly to transparent
      assert.equal(buf[3], 0);
      assert.equal(buf[15], 0);
      // Warm skin remains solid opaque
      assert.equal(buf[7], 255);
      // Green spill on hair pixel is suppressed (G brought closer to avg(R, B) = 83)
      assert.ok(buf[9]! < 132, `Expected green channel spill suppression, got ${buf[9]}`);
      assert.ok(buf[11]! > 150, "Hair pixel should stay visible after despill");

      // Spritesheet grid packer respects texture bounds and loops frames deterministically
      const layout = computeSpritesheetGridLayout(36, 350, 384, 4096);
      assert.ok(layout.sheetWidth <= 4096 && layout.sheetHeight <= 4096);
      assert.equal(layout.frameCount, 36);
      const f0 = computeSpritesheetFrameCoords(0, {
        fps: 12,
        frameCount: 36,
        cols: layout.cols,
        frameWidth: layout.frameWidth,
        frameHeight: layout.frameHeight,
        playbackRate: 1,
      });
      const f12 = computeSpritesheetFrameCoords(1.0, {
        fps: 12,
        frameCount: 36,
        cols: layout.cols,
        frameWidth: layout.frameWidth,
        frameHeight: layout.frameHeight,
        playbackRate: 1,
      });
      assert.equal(f0.frameIndex, 0);
      assert.equal(f12.frameIndex, 12);

      // Animated media resolver returns active slot when mapped, and null (still portrait fallback) when unmapped or reducedMotion
      const animCfg = {
        enabled: true,
        fallbackToDefaultLoop: true,
        fallbackToStillPortraits: true,
        slots: {
          neutral: {
            slotId: "anim_nora_neutral",
            label: "Neutral",
            mode: "live_video" as const,
            mediaUrl: "blob_demo_neutral",
            fps: 12,
            frameCount: 36,
            cols: 6,
            rows: 6,
            frameWidth: 350,
            frameHeight: 384,
            playbackRate: 1,
            chromaKey: DEFAULT_CHROMA_KEY_SETTINGS,
          },
        },
      };
      assert.equal(
        resolveCharacterAnimatedMediaSlot(animCfg, "neutral", false, false)?.slotId,
        "anim_nora_neutral",
      );
      // Unmapped expression falls back cleanly to still bespoke portrait (returns null)
      assert.equal(
        resolveCharacterAnimatedMediaSlot(animCfg, "surprised", false, false),
        null,
      );
      // Reduced motion disables video loops and falls back to still bespoke portrait
      assert.equal(
        resolveCharacterAnimatedMediaSlot(animCfg, "neutral", false, true),
        null,
      );
    },
  },
];
