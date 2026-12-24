import assert from "node:assert/strict";

import { SpatialAudioEngine } from "../src/audio/spatialAudioEngine";
import { createDefaultBrowserAudioBackend } from "../src/audio/webAudioBackend";
import {
  selectAvailableStorylets,
  type RealityEnvelope,
} from "../src/narrative/realityEnvelope";
import {
  applyNeedsDelta,
  createInitialNeedsState,
} from "../src/simulation/needsAndMood";
import { resolveWeatherForTime } from "../src/world/weatherEngine";

export const tests = [
  {
    name: "WebAudioSpatialBackend initializes safely in headless Node and drives SpatialAudioEngine",
    run() {
      const backend = createDefaultBrowserAudioBackend();
      assert.equal(backend.backendId, "webaudio");

      const engine = new SpatialAudioEngine(backend);
      engine.unlock();
      engine.setBusVolume("ambience", 0.65);
      engine.playCue("cue_dialup_handshake", "os_ui", -0.2);
      engine.playCue("cue_cash_register", "sfx", 0.3);

      const rain = resolveWeatherForTime(1500);
      const layers = engine.syncEnvironmentAmbience({
        spaceId: "space_home_bedroom",
        indoor: true,
        hour: 22,
        weather: rain,
      });

      assert.ok(layers.some((l) => l.layerId === "amb_crt_subtle_hum"));
      assert.ok(layers.some((l) => l.layerId === "amb_rain_window_muffled"));
      assert.equal(engine.getSnapshot().backendId, "webaudio");
      assert.equal(engine.getSnapshot().lastCueId, "cue_cash_register");

      engine.setMuted(true);
      assert.equal(engine.getSnapshot().muted, true);
      engine.dispose();
    },
  },
  {
    name: "Ink Storylet choices apply real stress and social deltas to PlayerNeedsState",
    run() {
      const envelope: RealityEnvelope = {
        dayNumber: 1,
        formattedTime: "16:00",
        placeId: "place_neighborhood",
        spaceId: "space_neighborhood_corner_mart",
        weather: "autumn_breeze",
        playerMood: "calm",
        playerEnergy: 75,
        playerHunger: 70,
        playerStress: 30,
        studentRank: null,
        npcId: "npc_mart_clerk",
        relationshipTier: "acquaintance",
        knownFactIds: [],
      };

      const storylets = selectAvailableStorylets(envelope);
      assert.ok(storylets.length >= 1);
      const choice = storylets[0].choices[0];
      assert.ok(choice);

      const before = createInitialNeedsState();
      const after = applyNeedsDelta(before, {
        stress: choice.stressDelta ?? 0,
        social: choice.socialDelta ?? 0,
      });
      assert.ok(after.social >= before.social);
      assert.ok(after.stress <= before.stress);
    },
  },
];
