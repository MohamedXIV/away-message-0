import { readFileSync } from "node:fs";
import path from "node:path";

import {
  evaluateWindowPortalPixelMask,
  synthesizeDioramaPropPbrBuffers,
} from "../src/presentation/phaser/surfaceMapSynthesizer";
import { evaluateDayPhaseLighting, evaluateDayPhaseWeights } from "../src/world/sceneAnchors";
import { evaluateSceneShaderUniforms } from "../src/world/sceneAtmosphere";
import {
  SCENE_DIORAMAS,
  evaluateDioramaSkyAtmosphere,
  evaluateDioramaSunShadow,
  evaluateWindowContemplation,
  getSceneDiorama,
  getWindowPortalForView,
  resolveDioramaPropOpticalMetrics,
} from "../src/world/sceneDiorama";
import { assertEqual, assertTrue } from "./assert";

const DIORAMA_RGBA_FILES = [
  "src/assets/images/school_courtyard_clean_rgba.png",
  "src/assets/images/horizon_cascade_ridge_rgba.png",
  "src/assets/images/tree_autumn_maple_rgba.png",
  "src/assets/images/tree_evergreen_pine_rgba.png",
  "src/assets/images/tree_autumn_russet_rgba.png",
  "src/assets/images/bush_autumn_shrub_rgba.png",
  "src/assets/images/lamp_courtyard_bollard_rgba.png",
] as const;

export const tests = [
  {
    name: "school courtyard diorama defines 7-plane multi-layer props behind and in front of the schoolhouse with colon-free IDs",
    run() {
      const diorama = getSceneDiorama("view_school_entrance");
      assertTrue(diorama !== null, "view_school_entrance diorama must exist");
      if (!diorama) return;

      assertEqual(diorama.hasSkyCutoutBase, true, "School courtyard uses sky-cutout clean base");
      assertEqual(diorama.enableAutumnLeaves, true, "Autumn leaves enabled for courtyard");
      assertTrue(diorama.godRays.length >= 3, "At least 3 volumetric god rays defined");
      assertTrue(diorama.props.length >= 16, "Full multi-layer flora & lamp diorama props defined");

      const groups = new Set(diorama.props.map((p) => p.group));
      assertTrue(groups.has("back_flora"), "Includes back_flora behind roofline");
      assertTrue(groups.has("mid_flora"), "Includes mid_flora flanking courtyard");
      assertTrue(groups.has("courtyard_lamps"), "Includes standalone cast-iron lamps");
      assertTrue(groups.has("fg_boughs"), "Includes foreground overhanging maple boughs");

      const behindSchool = diorama.props.filter((p) => p.depth < 4);
      const inFrontOfSchool = diorama.props.filter((p) => p.depth > 4);
      assertTrue(behindSchool.length >= 6, "Multiple pine/autumn trees sit behind schoolhouse depth 4");
      assertTrue(inFrontOfSchool.length >= 8, "Multiple trees/shrubs/lamps sit in front of schoolhouse");

      for (const prop of diorama.props) {
        assertTrue(!prop.propId.includes(":"), `Prop ID must be colon-free: ${prop.propId}`);
        assertTrue(prop.heightNorm > 0.05 && prop.heightNorm <= 1.2, `Valid heightNorm on ${prop.propId}`);
      }

      assertTrue(diorama.farHorizon !== undefined, "Courtyard defines misty far horizon plate");
      if (diorama.farHorizon) {
        assertEqual(
          diorama.farHorizon.assetId,
          "horizon_cascade_ridge",
          "Uses Cascade mountain & pine ridge horizon plate",
        );
        assertTrue(
          diorama.farHorizon.depth > 1.0 && diorama.farHorizon.depth < 2.0,
          "Far horizon sits behind back pines and in front of sky dome",
        );
      }
      assertTrue(
        diorama.mistRibbons.length >= 3,
        "Defines 3 depth-interleaved volumetric mist ribbons",
      );
      for (const mist of diorama.mistRibbons) {
        assertTrue(!mist.mistId.includes(":"), `Mist ID must be colon-free: ${mist.mistId}`);
      }

      assertTrue(
        Object.keys(SCENE_DIORAMAS).includes("view_school_entrance"),
        "SCENE_DIORAMAS registers view_school_entrance",
      );
    },
  },
  {
    name: "diorama sun-angle cast shadow solver sweeps across the day, softens in overcast, and fades at night",
    run() {
      const morning = evaluateDioramaSunShadow(8 * 60 + 30, "clear");
      const noon = evaluateDioramaSunShadow(12 * 60 + 30, "clear");
      const sunset = evaluateDioramaSunShadow(17 * 60 + 45, "clear");
      const overcastNoon = evaluateDioramaSunShadow(12 * 60 + 30, "overcast");
      const night = evaluateDioramaSunShadow(22 * 60, "clear");

      assertEqual(morning.visible, true, "Morning sun casts visible shadows");
      assertTrue(morning.skewX < -0.5, "Morning shadows angle west/left");
      assertTrue(Math.abs(noon.skewX) < 0.2, "Solar noon shadows stay compact/centered");
      assertTrue(sunset.skewX > 0.6, "Golden sunset shadows angle east/right");
      assertTrue(
        sunset.scaleY > noon.scaleY,
        "Low golden-hour sun stretches cast shadows longer than midday",
      );
      assertTrue(
        overcastNoon.opacity < noon.opacity * 0.5,
        "Overcast clouds significantly soften cast shadows",
      );
      assertEqual(night.visible, false, "No solar cast shadows at deep night");
    },
  },
  {
    name: "diorama sky atmosphere responds to morning, golden sunset, rainy dusk, and clear night",
    run() {
      const morning = evaluateDioramaSkyAtmosphere(9 * 60 + 30, "clear");
      const sunset = evaluateDioramaSkyAtmosphere(17 * 60 + 45, "clear");
      const rainyDusk = evaluateDioramaSkyAtmosphere(18 * 60 + 50, "light_rain");
      const clearNight = evaluateDioramaSkyAtmosphere(22 * 60, "clear");

      assertTrue(
        morning.windowEmissiveAlpha < 0.15 && morning.lampNightStrength === 0,
        "Clear morning keeps school windows subtle and courtyard lamps off",
      );
      assertTrue(
        sunset.godRayAlpha > morning.godRayAlpha && sunset.rimStrength > 0.6,
        "Golden sunset amplifies volumetric god rays and silhouette rim lighting",
      );
      assertTrue(
        rainyDusk.windowEmissiveAlpha > 0.5 && rainyDusk.lampNightStrength > 0.5,
        "Rainy dusk lights up schoolhouse classrooms and courtyard lanterns",
      );
      assertEqual(rainyDusk.starAlpha, 0, "Rain hides night stars");
      assertTrue(
        clearNight.starAlpha > 0.7 &&
          clearNight.windowEmissiveAlpha > 0.85 &&
          clearNight.lampNightStrength === 1,
        "Clear night reveals stars, warm lit classroom windows, and full lantern glow",
      );
    },
  },
  {
    name: "volumetric prop PBR synthesizer preserves native RGBA alpha and isolates frosted lantern glass emissive",
    run() {
      // 1. Foliage canopy sprite with transparent surround and opaque circular canopy
      const size = 32;
      const canopyPixels = new Uint8ClampedArray(size * size * 4);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const dx = x - 16;
          const dy = y - 14;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const p = (y * size + x) * 4;
          if (dist <= 10) {
            canopyPixels[p] = 190;
            canopyPixels[p + 1] = 122;
            canopyPixels[p + 2] = 52;
            canopyPixels[p + 3] = 255;
          } else {
            canopyPixels[p + 3] = 0;
          }
        }
      }

      const canopyPbr = synthesizeDioramaPropPbrBuffers(
        { width: size, height: size, data: canopyPixels },
        {
          pbrProfile: "foliage_canopy",
          normalStrength: 1.0,
          aoStrength: 0.6,
          heightScale: 0.65,
        },
      );

      assertEqual(canopyPbr.diffuse[3], 0, "Top-left transparent corner stays alpha=0");
      assertEqual(
        canopyPbr.diffuse[(14 * size + 16) * 4 + 3],
        255,
        "Opaque canopy center stays alpha=255",
      );
      const leftNx = canopyPbr.normalHeight[(14 * size + 9) * 4] ?? 128;
      const rightNx = canopyPbr.normalHeight[(14 * size + 23) * 4] ?? 128;
      assertTrue(
        rightNx > leftNx + 20,
        "3D volumetric canopy normal tilts left on left flank and right on right flank",
      );
      assertEqual(canopyPbr.emissive, null, "Foliage props do not allocate lantern emissive buffer");

      // 2. Iron lantern bollard: bright frosted glass pane in head (v~0.28) vs dark cast-iron pedestal (v~0.80)
      const lampPixels = new Uint8ClampedArray(size * size * 4);
      for (let y = 2; y < size - 2; y += 1) {
        for (let x = 11; x <= 20; x += 1) {
          const p = (y * size + x) * 4;
          const isGlassHead = y >= 7 && y <= 13 && x >= 13 && x <= 18;
          if (isGlassHead) {
            lampPixels[p] = 228;
            lampPixels[p + 1] = 222;
            lampPixels[p + 2] = 208;
          } else {
            lampPixels[p] = 42;
            lampPixels[p + 1] = 44;
            lampPixels[p + 2] = 48;
          }
          lampPixels[p + 3] = 255;
        }
      }

      const lampPbr = synthesizeDioramaPropPbrBuffers(
        { width: size, height: size, data: lampPixels },
        {
          pbrProfile: "iron_lantern",
          normalStrength: 1.0,
          aoStrength: 0.5,
          heightScale: 0.65,
        },
      );

      assertTrue(lampPbr.emissive !== null, "iron_lantern synthesizes isolated glass emissive buffer");
      if (lampPbr.emissive) {
        const glassEmissiveAlpha = lampPbr.emissive[(10 * size + 16) * 4 + 3] ?? 0;
        const postEmissiveAlpha = lampPbr.emissive[(25 * size + 16) * 4 + 3] ?? 0;
        assertTrue(
          glassEmissiveAlpha > 150,
          "Frosted lantern glass pane receives strong emissive intensity",
        );
        assertEqual(
          postEmissiveAlpha,
          0,
          "Dark cast-iron lamp pedestal stays strictly non-emissive",
        );
      }
    },
  },
  {
    name: "optical LOD, DoF, aerial perspective, and 2D reflection probe compute physically graded depth metrics",
    run() {
      const farPine = resolveDioramaPropOpticalMetrics({
        group: "back_flora",
        depth: 2.1,
        weather: "overcast",
        enableMipmapsAndLod: true,
        enableDepthOfField: true,
        dofStrength: 1.0,
        aerialHazeStrength: 1.0,
      });
      const midFocal = resolveDioramaPropOpticalMetrics({
        group: "mid_flora",
        depth: 9.2,
        weather: "overcast",
        enableMipmapsAndLod: true,
        enableDepthOfField: true,
        dofStrength: 1.0,
        aerialHazeStrength: 1.0,
      });
      const fgBokeh = resolveDioramaPropOpticalMetrics({
        group: "fg_boughs",
        depth: 28.0,
        weather: "overcast",
        enableMipmapsAndLod: true,
        enableDepthOfField: true,
        dofStrength: 1.0,
        aerialHazeStrength: 1.0,
      });
      const lodOff = resolveDioramaPropOpticalMetrics({
        group: "back_flora",
        depth: 2.1,
        weather: "overcast",
        enableMipmapsAndLod: false,
        enableDepthOfField: false,
        dofStrength: 1.0,
        aerialHazeStrength: 1.0,
      });

      assertTrue(
        farPine.lodMaxResolution < midFocal.lodMaxResolution,
        "Back flora uses lower distance LOD resolution than mid-ground focal flora",
      );
      assertTrue(
        farPine.dofBlurAmount > 0.3 && farPine.aerialHazeAmount > 0.3,
        "Distant pines receive both optical DoF softening and aerial perspective haze",
      );
      assertEqual(
        midFocal.dofBlurAmount,
        0,
        "Focal-plane mid-ground trees stay razor sharp (DoF = 0)",
      );
      assertTrue(
        fgBokeh.dofBlurAmount > 0.35,
        "Foreground overhanging boughs receive soft bokeh blur",
      );
      assertEqual(
        lodOff.lodMaxResolution,
        960,
        "Disabling mipmaps/LOD restores full 960px resolution for A/B comparison",
      );
      assertEqual(lodOff.dofBlurAmount, 0, "Disabling DoF zeros blur cleanly");
      assertEqual(lodOff.aerialHazeAmount, 0, "Disabling LOD/haze zeros aerial haze cleanly");

      const sunset = evaluateDioramaSkyAtmosphere(17 * 60 + 45, "clear");
      const rainy = evaluateDioramaSkyAtmosphere(14 * 60, "light_rain");
      assertTrue(
        sunset.bloomIntensity > 0.45 && sunset.reflectionProbe.sunGlowRgb[0] > 0.9,
        "Golden sunset drives warm optical bloom and warm reflection probe sun glow",
      );
      assertTrue(
        rainy.mistDensity > 0.55 && rainy.reflectionProbe.baseReflectStrength > 0.85,
        "Rain intensifies volumetric depth mist and wet-stone environment reflections",
      );
    },
  },
  {
    name: "all 7 courtyard diorama & far horizon art assets exist as true 32-bit RGBA PNG files",
    run() {
      const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

      for (const relPath of DIORAMA_RGBA_FILES) {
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

        const width = bytes.readUInt32BE(16);
        const height = bytes.readUInt32BE(20);
        const bitDepth = bytes[24];
        const colorType = bytes[25];
        assertTrue(width >= 512 && height >= 512, `${relPath} dimensions should be >= 512px`);
        assertEqual(bitDepth, 8, `${relPath} should be 8 bits per channel`);
        assertEqual(
          colorType,
          6,
          `${relPath} must use PNG color type 6 (Truecolor with real alpha channel)`,
        );
      }
    },
  },
  {
    name: "24-hour time-of-day curves interpolate smoothly without abrupt jumps across all 1440 minutes",
    run() {
      const stepMinutes = 5;
      let prevMinute = 1440 - stepMinutes;
      let prevPhase = evaluateDayPhaseLighting(prevMinute, "clear", false);
      let prevSky = evaluateDioramaSkyAtmosphere(prevMinute, "clear");
      let prevUniforms = evaluateSceneShaderUniforms({
        viewId: "view_school_entrance",
        minuteOfDay: prevMinute,
        weather: "clear",
        blindsClosed: false,
        reducedMotion: false,
        lowEndMode: false,
      });

      for (let m = 0; m < 1440; m += stepMinutes) {
        const w = evaluateDayPhaseWeights(m);
        const weightSum = w.dawn + w.day + w.sunset + w.night;
        assertTrue(
          Math.abs(weightSum - 1) < 1e-6,
          `Phase weights must sum to 1 at minute ${m} (got ${weightSum})`,
        );

        const curPhase = evaluateDayPhaseLighting(m, "clear", false);
        const curSky = evaluateDioramaSkyAtmosphere(m, "clear");
        const curUniforms = evaluateSceneShaderUniforms({
          viewId: "view_school_entrance",
          minuteOfDay: m,
          weather: "clear",
          blindsClosed: false,
          reducedMotion: false,
          lowEndMode: false,
        });

        assertTrue(
          Math.abs(curPhase.sunIntensity - prevPhase.sunIntensity) < 0.14,
          `sunIntensity must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curPhase.ambientIntensity - prevPhase.ambientIntensity) < 0.08,
          `ambientIntensity must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curSky.windowEmissiveAlpha - prevSky.windowEmissiveAlpha) < 0.12,
          `windowEmissiveAlpha must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curSky.lampNightStrength - prevSky.lampNightStrength) < 0.14,
          `lampNightStrength must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curSky.mistDensity - prevSky.mistDensity) < 0.08,
          `mistDensity must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curSky.bloomIntensity - prevSky.bloomIntensity) < 0.08,
          `bloomIntensity must not jump abruptly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curSky.sunStrength - prevSky.sunStrength) < 0.18,
          `sun/moon strength must cross zero smoothly between ${prevMinute} and ${m}`,
        );
        assertTrue(
          Math.abs(curUniforms.nightFactor - prevUniforms.nightFactor) < 0.14,
          `shader nightFactor must not jump abruptly between ${prevMinute} and ${m}`,
        );
        for (let c = 0; c < 3; c += 1) {
          assertTrue(
            Math.abs((curSky.topRgb[c] ?? 0) - (prevSky.topRgb[c] ?? 0)) < 0.09,
            `sky topRgb[${c}] must transition smoothly between ${prevMinute} and ${m}`,
          );
          assertTrue(
            Math.abs((curSky.horizonRgb[c] ?? 0) - (prevSky.horizonRgb[c] ?? 0)) < 0.12,
            `sky horizonRgb[${c}] must transition smoothly between ${prevMinute} and ${m}`,
          );
        }

        prevMinute = m;
        prevPhase = curPhase;
        prevSky = curSky;
        prevUniforms = curUniforms;
      }
    },
  },
  {
    name: "all four interior rooms define living window portals with exterior depth-ordered flora, far horizon, and colon-free IDs",
    run() {
      const interiorViews = [
        "view_home_bedroom",
        "view_school_hallway",
        "view_school_classroom",
        "view_school_library",
      ] as const;

      for (const viewId of interiorViews) {
        const diorama = getSceneDiorama(viewId);
        const portal = getWindowPortalForView(viewId);
        assertTrue(diorama !== null, `${viewId} must have a diorama definition`);
        assertTrue(portal !== null, `${viewId} must have a living windowPortal definition`);
        if (!diorama || !portal) continue;

        assertTrue(
          !portal.portalId.includes(":"),
          `Portal ID must be colon-free: ${portal.portalId}`,
        );
        assertEqual(diorama.hasSkyCutoutBase, true, `${viewId} punches glass panes to sky/exterior`);
        assertTrue(diorama.farHorizon !== undefined, `${viewId} includes Cascade far horizon`);
        assertTrue(diorama.mistRibbons.length >= 1, `${viewId} includes drifting exterior mist`);
        assertTrue(diorama.props.length >= 5, `${viewId} includes swaying exterior trees/shrubs`);
        for (const prop of diorama.props) {
          assertTrue(!prop.propId.includes(":"), `Prop ID must be colon-free: ${prop.propId}`);
          assertTrue(
            prop.depth < 4,
            `Interior exterior prop ${prop.propId} must render strictly behind room shell (depth < 4)`,
          );
        }

        assertTrue(portal.panes.length >= 2, `${viewId} defines window pane quads`);
        assertTrue(
          portal.gazeCamera.zoom > 1.3 && portal.gazeCamera.zoom <= 2.2,
          `${viewId} gaze camera zoom is framed comfortably`,
        );
        assertTrue(
          portal.rainRegion.u1 > portal.rainRegion.u0 &&
            portal.rainRegion.v1 > portal.rainRegion.v0,
          `${viewId} defines valid exterior rainRegion`,
        );
      }

      assertEqual(
        getWindowPortalForView("view_home_bedroom")?.blindsSupported,
        true,
        "Motel Room 206 supports blinds toggle",
      );
      assertEqual(
        getWindowPortalForView("view_school_hallway")?.blindsSupported,
        false,
        "Main Hallway does not expose motel blinds",
      );
      assertEqual(
        getWindowPortalForView("view_school_classroom")?.blindsSupported,
        false,
        "Senior Classroom does not expose motel blinds",
      );
      assertEqual(
        getWindowPortalForView("view_school_library")?.blindsSupported,
        false,
        "Ridge Library does not expose motel blinds",
      );
    },
  },
  {
    name: "mullion-safe glass cutout punches exterior sky & foliage while protecting curtains, brick piers, walnut mullions, and library lamps",
    run() {
      const motelPortal = getWindowPortalForView("view_home_bedroom");
      const classroomPortal = getWindowPortalForView("view_school_classroom");
      const libraryPortal = getWindowPortalForView("view_school_library");
      assertTrue(
        motelPortal !== null && classroomPortal !== null && libraryPortal !== null,
        "All 3 portals must resolve",
      );
      if (!motelPortal || !classroomPortal || !libraryPortal) return;

      // 1. Motel Room 206: clean_rect punches left & right glass, preserves center divider & curtains
      const motelLeftGlass = evaluateWindowPortalPixelMask(motelPortal, 0.41, 0.35, 185, 192, 198);
      const motelRightGlass = evaluateWindowPortalPixelMask(motelPortal, 0.55, 0.35, 180, 188, 195);
      const motelDivider = evaluateWindowPortalPixelMask(motelPortal, 0.482, 0.35, 155, 155, 158);
      const motelCurtain = evaluateWindowPortalPixelMask(motelPortal, 0.28, 0.35, 120, 114, 102);
      assertTrue(
        motelLeftGlass.cutoutAlpha < 0.05 && motelLeftGlass.glassWeight > 0.95,
        "Motel left pane cuts out cleanly",
      );
      assertTrue(
        motelRightGlass.cutoutAlpha < 0.05 && motelRightGlass.glassWeight > 0.95,
        "Motel right pane cuts out cleanly",
      );
      assertEqual(motelDivider.cutoutAlpha, 1, "Motel center aluminum divider stays opaque");
      assertEqual(motelDivider.glassWeight, 0, "Motel divider carries zero glass mask");
      assertEqual(motelCurtain.cutoutAlpha, 1, "Motel curtains stay completely opaque");

      // 2. Senior Classroom: wood_mullion_guard cuts overcast sky & misty pines, keeps walnut mullions & brick piers
      const classSky = evaluateWindowPortalPixelMask(classroomPortal, 0.24, 0.32, 220, 224, 228);
      const classPine = evaluateWindowPortalPixelMask(classroomPortal, 0.24, 0.38, 118, 130, 106);
      const classMullion = evaluateWindowPortalPixelMask(classroomPortal, 0.24, 0.32, 112, 78, 48);
      const classBrickPier = evaluateWindowPortalPixelMask(classroomPortal, 0.16, 0.32, 165, 92, 68);
      assertTrue(
        classSky.cutoutAlpha < 0.1 && classSky.glassWeight > 0.9,
        "Classroom overcast sky inside Window 2 punches transparent",
      );
      assertTrue(
        classPine.cutoutAlpha < 0.1 && classPine.glassWeight > 0.9,
        "Classroom misty green pine inside Window 2 punches transparent",
      );
      assertTrue(
        classMullion.cutoutAlpha > 0.9 && classMullion.glassWeight < 0.1,
        "Classroom dark walnut wooden mullion stays solid",
      );
      assertEqual(classBrickPier.cutoutAlpha, 1, "Classroom brick pier between windows stays solid");

      // 3. Ridge Library: Bay 2 open glass punches cleanly, Bay 1 walnut mullion & green banker's lamp keepout stay solid
      const libClearBay2 = evaluateWindowPortalPixelMask(libraryPortal, 0.68, 0.4, 208, 212, 214);
      const libWalnutMullion = evaluateWindowPortalPixelMask(libraryPortal, 0.55, 0.36, 110, 76, 46);
      const libBankersLamp = evaluateWindowPortalPixelMask(libraryPortal, 0.54, 0.52, 52, 148, 86);
      assertTrue(
        libClearBay2.cutoutAlpha < 0.05 && libClearBay2.glassWeight > 0.95,
        "Library Bay 2 center picture window punches transparent",
      );
      assertTrue(
        libWalnutMullion.cutoutAlpha > 0.9 && libWalnutMullion.glassWeight < 0.1,
        "Library Bay 1 walnut wooden mullion stays solid",
      );
      assertTrue(
        libBankersLamp.cutoutAlpha > 0.95 && libBankersLamp.glassWeight < 0.05,
        "Library green banker's lamp inside keepout rect stays completely solid",
      );
    },
  },
  {
    name: "window gaze contemplation returns deterministic 15m breather, stress relief, focus boost, and contextual thoughts",
    run() {
      const motelRain = evaluateWindowContemplation({
        viewId: "view_home_bedroom",
        minuteOfDay: 14 * 60,
        weather: "light_rain",
      });
      const motelClear = evaluateWindowContemplation({
        viewId: "view_home_bedroom",
        minuteOfDay: 14 * 60,
        weather: "clear",
      });
      const classroomSunset = evaluateWindowContemplation({
        viewId: "view_school_classroom",
        minuteOfDay: 17 * 60 + 45,
        weather: "clear",
      });
      const libraryNight = evaluateWindowContemplation({
        viewId: "view_school_library",
        minuteOfDay: 22 * 60,
        weather: "overcast",
      });

      assertEqual(motelRain.durationMinutes, 15, "Breather always advances 15 minutes");
      assertTrue(motelRain.stressDelta < motelClear.stressDelta, "Rainy window gaze grants extra stress relief");
      assertTrue(motelRain.focusDelta > 0 && motelClear.focusDelta > 0, "Window gaze grants focus recovery");
      assertTrue(
        motelRain.thought !== motelClear.thought &&
          classroomSunset.thought !== libraryNight.thought &&
          classroomSunset.thought !== motelClear.thought,
        "Contemplation thoughts vary cleanly by room, time of day, and weather",
      );
    },
  },
];

