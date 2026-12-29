import { readFileSync } from "node:fs";
import path from "node:path";

import {
  SCENE_ATMOSPHERE_PROFILES,
  evaluateSceneShaderUniforms,
  resolveSceneAtmosphereProfile,
  sampleSemanticMaskPixel,
} from "../src/world/sceneAtmosphere";
import { assertEqual, assertTrue } from "./assert";

const REQUIRED_VIEW_IDS = [
  "view_home_bedroom",
  "view_home_hallway",
  "view_neighborhood_street",
  "view_neighborhood_bus_stop",
  "view_neighborhood_corner_mart",
  "view_starlight_cafe",
  "view_school_entrance",
  "view_school_hallway",
  "view_school_classroom",
  "view_school_library",
] as const;

const FOCUS_ALIASES = [
  ["focus_home_desk", "view_home_bedroom"],
  ["focus_school_desk", "view_school_classroom"],
  ["focus_school_library_pc", "view_school_library"],
] as const;

const FOREGROUND_RGBA_FILES = [
  "src/assets/images/fg_wrought_iron_lamp_rgba.png",
  "src/assets/images/fg_autumn_maple_bough_rgba.png",
  "src/assets/images/fg_evergreen_cedar_bough_rgba.png",
] as const;

export const tests = [
  {
    name: "scene atmosphere profiles cover all 10 town views and 3 focus aliases with colon-free IDs",
    run() {
      for (const viewId of REQUIRED_VIEW_IDS) {
        const profile = resolveSceneAtmosphereProfile(viewId);
        assertEqual(
          profile.viewId,
          viewId,
          `Expected profile for ${viewId}`,
        );
        assertTrue(
          !profile.viewId.includes(":"),
          `Profile ID must be colon-free: ${profile.viewId}`,
        );
        for (const lamp of profile.lamps) {
          assertTrue(
            !lamp.lampId.includes(":"),
            `Lamp ID must be colon-free: ${lamp.lampId}`,
          );
          assertTrue(
            lamp.u >= 0 && lamp.u <= 1 && lamp.v >= 0 && lamp.v <= 1,
            `Lamp ${lamp.lampId} coords must be normalized`,
          );
        }
        for (const prop of profile.foregroundProps) {
          assertTrue(
            !prop.propId.includes(":"),
            `Foreground prop ID must be colon-free: ${prop.propId}`,
          );
        }
      }

      for (const [focusId, expectedViewId] of FOCUS_ALIASES) {
        const resolved = resolveSceneAtmosphereProfile(focusId);
        assertEqual(
          resolved.viewId,
          expectedViewId,
          `Focus ${focusId} should inherit ${expectedViewId}`,
        );
      }

      assertTrue(
        Object.keys(SCENE_ATMOSPHERE_PROFILES).length >= REQUIRED_VIEW_IDS.length,
        "All 10 views registered in SCENE_ATMOSPHERE_PROFILES",
      );
    },
  },
  {
    name: "semantic mask isolates Room 206 panes, excludes center mullion, and separates outdoor foliage from wet asphalt",
    run() {
      const bedroom = resolveSceneAtmosphereProfile("view_home_bedroom");

      // Bright misty sky pixel inside left & right glass panes
      const leftPane = sampleSemanticMaskPixel(bedroom, 0.41, 0.36, 178, 184, 192);
      const rightPane = sampleSemanticMaskPixel(bedroom, 0.54, 0.36, 178, 184, 192);
      const centerMullion = sampleSemanticMaskPixel(bedroom, 0.48, 0.36, 72, 70, 68);
      const interiorWall = sampleSemanticMaskPixel(bedroom, 0.14, 0.38, 138, 126, 114);

      assertTrue(leftPane.glass > 0.75, "Room 206 left window pane should be masked as glass");
      assertTrue(rightPane.glass > 0.75, "Room 206 right window pane should be masked as glass");
      assertTrue(
        centerMullion.glass < 0.12,
        "Room 206 center aluminum mullion must be excluded from glass droplets",
      );
      assertTrue(interiorWall.glass < 0.01, "Interior motel wall must have zero glass mask");

      const street = resolveSceneAtmosphereProfile("view_neighborhood_street");
      // Autumn maple foliage crown (warm orange-amber leaves in tree zone) vs grey sky pixel & anchored trunk base
      const mapleCanopy = sampleSemanticMaskPixel(street, 0.09, 0.22, 174, 102, 46);
      const mapleTrunkBase = sampleSemanticMaskPixel(street, 0.09, 0.46, 174, 102, 46);
      const greySky = sampleSemanticMaskPixel(street, 0.09, 0.22, 192, 195, 198);
      // Wet road asphalt pixel near bottom-center
      const wetRoad = sampleSemanticMaskPixel(street, 0.36, 0.86, 86, 90, 96);

      assertTrue(
        mapleCanopy.foliage > 0.75,
        "Autumn foliage crown in Alder Ave tree zone should receive strong wind sway weight",
      );
      assertTrue(
        mapleTrunkBase.foliage < 0.05,
        "Anchored trunk base near roofline should stay locked stationary",
      );
      assertTrue(
        greySky.foliage < 0.12,
        "Neutral bright sky pixel in tree bounding box should stay shielded",
      );
      assertTrue(
        wetRoad.wetGround > 0.55 && wetRoad.reflection > 0.4,
        "Alder Ave asphalt road should receive wet ground and reflection weights",
      );
    },
  },
  {
    name: "shader uniform evaluator responds accurately to rain, time of day, blinds, reducedMotion, lowEndMode, and lamp props",
    run() {
      const clearMorning = evaluateSceneShaderUniforms({
        viewId: "view_neighborhood_bus_stop",
        minuteOfDay: 9 * 60,
        weather: "clear",
        blindsClosed: false,
        reducedMotion: false,
        lowEndMode: false,
      });
      assertEqual(clearMorning.rainIntensity, 0, "Clear morning has zero rain");
      assertEqual(clearMorning.nightFactor, 0, "Clear morning has zero nightFactor");
      assertEqual(clearMorning.qualityTier, "high", "Default quality tier is high");
      assertTrue(
        clearMorning.activeLamps.every((lamp) => lamp.effectiveIntensity === 0),
        "Bus stop dusk/night streetlamps stay off on a clear morning",
      );

      const rainyNight = evaluateSceneShaderUniforms({
        viewId: "view_neighborhood_bus_stop",
        minuteOfDay: 21 * 60 + 30,
        weather: "light_rain",
        blindsClosed: false,
        reducedMotion: false,
        lowEndMode: true,
      });
      assertEqual(rainyNight.rainIntensity, 1, "Light rain sets rainIntensity to 1");
      assertEqual(rainyNight.nightFactor, 1, "Night sets nightFactor to 1");
      assertEqual(rainyNight.qualityTier, "lite", "lowEndMode selects lite quality tier");
      const litLamps = rainyNight.activeLamps.filter((l) => l.effectiveIntensity > 0.3);
      assertEqual(
        litLamps.length,
        5,
        "All 5 Maple & 4th Bus Stop streetlamps activate on a rainy night",
      );

      const hallwayLampsOn = evaluateSceneShaderUniforms({
        viewId: "view_home_hallway",
        minuteOfDay: 20 * 60,
        weather: "light_rain",
        blindsClosed: false,
        reducedMotion: false,
        lowEndMode: false,
        propTags: { prop_home_hallway_light: "on" },
      });
      assertTrue(
        hallwayLampsOn.activeLamps.every((l) => l.effectiveIntensity > 0.2),
        "Motel walkway bulkhead lamps glow when prop_home_hallway_light is on",
      );

      const reducedMotionHallway = evaluateSceneShaderUniforms({
        viewId: "view_home_hallway",
        minuteOfDay: 20 * 60,
        weather: "light_rain",
        blindsClosed: false,
        reducedMotion: true,
        lowEndMode: false,
        propTags: { prop_home_hallway_light: "off" },
      });
      assertEqual(
        reducedMotionHallway.windStrength,
        0,
        "reducedMotion freezes foliage wind displacement",
      );
      assertTrue(
        reducedMotionHallway.activeLamps.every((l) => l.effectiveIntensity === 0),
        "Motel walkway bulkhead lamps turn off when prop_home_hallway_light is off",
      );
    },
  },
  {
    name: "all foreground parallax art assets exist as true 32-bit RGBA PNG files",
    run() {
      const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

      for (const relPath of FOREGROUND_RGBA_FILES) {
        const absPath = path.resolve(process.cwd(), relPath);
        const bytes = readFileSync(absPath);
        assertTrue(bytes.length > 33, `${relPath} must be a non-empty PNG`);

        for (let i = 0; i < pngMagic.length; i += 1) {
          assertEqual(
            bytes[i],
            pngMagic[i],
            `${relPath} must start with valid PNG signature`,
          );
        }

        // PNG IHDR chunk: width (16..19), height (20..23), bit depth (24), color type (25)
        const width = bytes.readUInt32BE(16);
        const height = bytes.readUInt32BE(20);
        const bitDepth = bytes[24];
        const colorType = bytes[25];
        assertTrue(width >= 256 && height >= 256, `${relPath} dimensions should be >= 256px`);
        assertEqual(bitDepth, 8, `${relPath} should be 8 bits per channel`);
        assertEqual(
          colorType,
          6,
          `${relPath} must use PNG color type 6 (Truecolor with real alpha channel)`,
        );
      }
    },
  },
];
