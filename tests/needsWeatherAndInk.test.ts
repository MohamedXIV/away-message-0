import assert from "node:assert/strict";

import { resolveAmbienceForEnvironment } from "../src/audio/spatialAudioEngine";
import {
  selectAvailableStorylets,
  validateUtteranceAgainstEnvelope,
  type RealityEnvelope,
} from "../src/narrative/realityEnvelope";
import {
  advanceNeedsOverTime,
  applyNeedsDelta,
  createInitialNeedsState,
  deriveSemanticMood,
} from "../src/simulation/needsAndMood";
import { resolveWeatherForTime } from "../src/world/weatherEngine";

export const tests = [
  {
    name: "Player needs decay realistically over time and recover during rest",
    run() {
      let needs = createInitialNeedsState();
      needs = advanceNeedsOverTime(needs, 180, { working: true });
      assert.ok(needs.energy < 82);
      assert.ok(needs.hunger < 78);
      assert.ok(needs.stress > 18);

      const rested = advanceNeedsOverTime(needs, 240, { sleeping: true });
      assert.ok(rested.energy > needs.energy);
      assert.ok(rested.stress < needs.stress);
    },
  },
  {
    name: "Semantic mood derives study efficiency multipliers from player physiological state",
    run() {
      const stressed = applyNeedsDelta(createInitialNeedsState(), {
        stress: 70,
      });
      const stressedMood = deriveSemanticMood(stressed);
      assert.equal(stressedMood.moodId, "stressed");
      assert.ok(stressedMood.studyEfficiencyMultiplier < 1);

      const focused = applyNeedsDelta(createInitialNeedsState(), {
        focus: 20,
        stress: -10,
      });
      const focusedMood = deriveSemanticMood(focused);
      assert.equal(focusedMood.moodId, "focused");
      assert.ok(focusedMood.studyEfficiencyMultiplier > 1);
    },
  },
  {
    name: "Weather engine resolves deterministic Autumn 2005 weather and layers rain ambience indoors vs outdoors",
    run() {
      const morningClear = resolveWeatherForTime(450);
      assert.equal(morningClear.condition, "clear");

      // Block 4 (4 * 360 = 1440m) hits light_rain in the autumn pattern
      const rainyBlock = resolveWeatherForTime(1500);
      assert.equal(rainyBlock.condition, "light_rain");
      assert.ok(rainyBlock.precipitationIntensity > 0);

      const indoorRain = resolveAmbienceForEnvironment({
        spaceId: "space_school_library",
        indoor: true,
        hour: 15,
        weather: rainyBlock,
      });
      assert.ok(
        indoorRain.some((l) => l.layerId === "amb_rain_window_muffled"),
      );

      const outdoorRain = resolveAmbienceForEnvironment({
        spaceId: "space_neighborhood_street",
        indoor: false,
        hour: 15,
        weather: rainyBlock,
      });
      assert.ok(outdoorRain.some((l) => l.layerId === "amb_rain_outdoor"));
    },
  },
  {
    name: "Reality Envelope selects matching Ink storylets and blocks weather contradictions",
    run() {
      const rainySchoolEnvelope: RealityEnvelope = {
        dayNumber: 2,
        formattedTime: "15:10",
        placeId: "place_school",
        spaceId: "space_school_library",
        weather: "light_rain",
        playerMood: "focused",
        playerEnergy: 70,
        playerHunger: 65,
        playerStress: 25,
        studentRank: null,
        npcId: "npc_classmate",
        relationshipTier: "friend",
        knownFactIds: [],
      };

      const storylets = selectAvailableStorylets(rainySchoolEnvelope);
      assert.ok(storylets.some((s) => s.knotId === "knot_rainy_library_study"));

      const badLine = validateUtteranceAgainstEnvelope(
        "What a bright sunny afternoon, not a cloud in the sky!",
        rainySchoolEnvelope,
      );
      assert.equal(badLine.ok, false);

      const goodLine = validateUtteranceAgainstEnvelope(
        "The rain makes the library feel cozy today.",
        rainySchoolEnvelope,
      );
      assert.equal(goodLine.ok, true);
    },
  },
];
