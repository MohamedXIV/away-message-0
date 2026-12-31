import assert from "node:assert/strict";

import {
  MUSIC_TRACK_CATALOG,
  resolveAdaptiveMusic,
  type MusicDirectorInput,
} from "../src/audio/musicDirector";
import {
  SpatialAudioEngine,
  resolveAmbienceForEnvironment,
} from "../src/audio/spatialAudioEngine";

function makeBaseInput(
  overrides: Partial<MusicDirectorInput> = {},
): MusicDirectorInput {
  return {
    screen: "playing",
    placeId: "place_home",
    spaceId: "space_home_bedroom",
    viewId: "view_home_bedroom",
    hour: 15,
    weatherCondition: "clear",
    precipitationIntensity: 0,
    isDialogueOpen: false,
    isRomanceDialogue: false,
    isPaydayBoostActive: false,
    isSolitudeMoment: false,
    isDesktopOpen: false,
    isByteShopOpen: false,
    retroAmpTrackId: null,
    ...overrides,
  };
}

export const tests = [
  {
    name: "Adaptive Music Director resolves all reactive states in strict priority order",
    run() {
      assert.equal(
        resolveAdaptiveMusic(makeBaseInput()).trackId,
        "bgm_room206",
      );
      assert.equal(
        resolveAdaptiveMusic(
          makeBaseInput({
            placeId: "place_starlight_cafe",
            viewId: "view_starlight_cafe",
          }),
        ).trackId,
        "bgm_cafe",
      );
      assert.equal(
        resolveAdaptiveMusic(makeBaseInput({ placeId: "place_school" })).trackId,
        "bgm_ridge_dusk",
      );
      assert.equal(
        resolveAdaptiveMusic(makeBaseInput({ placeId: "place_neighborhood" }))
          .trackId,
        "bgm_cedarway_neon",
      );

      assert.equal(
        resolveAdaptiveMusic(makeBaseInput({ hour: 23 })).trackId,
        "bgm_late_night",
      );
      assert.equal(
        resolveAdaptiveMusic(makeBaseInput({ isSolitudeMoment: true, hour: 23 }))
          .trackId,
        "bgm_solitude",
      );
      assert.equal(
        resolveAdaptiveMusic(
          makeBaseInput({
            weatherCondition: "light_rain",
            precipitationIntensity: 0.65,
            isSolitudeMoment: true,
          }),
        ).trackId,
        "bgm_heavy_rain",
      );

      const romance = resolveAdaptiveMusic(
        makeBaseInput({
          isDialogueOpen: true,
          isRomanceDialogue: true,
          weatherCondition: "light_rain",
          precipitationIntensity: 0.65,
        }),
      );
      assert.equal(romance.trackId, "bgm_romance");
      assert.equal(romance.duckFactor, 0.85);

      const payday = resolveAdaptiveMusic(
        makeBaseInput({
          isPaydayBoostActive: true,
          isRomanceDialogue: true,
        }),
      );
      assert.equal(payday.trackId, "bgm_payday");

      const retro = resolveAdaptiveMusic(
        makeBaseInput({
          retroAmpTrackId: "track_midnight_56k",
          isPaydayBoostActive: true,
        }),
      );
      assert.equal(retro.trackId, "bgm_midnight_56k");
      assert.equal(retro.reason, "retroamp_override");

      const normalDialogue = resolveAdaptiveMusic(
        makeBaseInput({ isDialogueOpen: true }),
      );
      assert.equal(normalDialogue.duckFactor, 0.62);
    },
  },
  {
    name: "SpatialAudioEngine tracks active music metadata and Lantern & Steam Cafe ambience",
    run() {
      const engine = new SpatialAudioEngine();
      engine.unlock();

      const decision = engine.syncAdaptiveMusic(
        makeBaseInput({
          placeId: "place_starlight_cafe",
          viewId: "view_starlight_cafe",
        }),
      );
      assert.equal(decision.trackId, "bgm_cafe");
      assert.equal(
        engine.getSnapshot().activeMusicTitle,
        MUSIC_TRACK_CATALOG.bgm_cafe.title,
      );

      const cafeAmb = resolveAmbienceForEnvironment({
        spaceId: "space_starlight_cafe",
        indoor: true,
        hour: 16,
      });
      assert.ok(cafeAmb.some((l) => l.layerId === "amb_cafe_warm_murmur"));
      assert.ok(cafeAmb.some((l) => l.layerId === "amb_cafe_espresso_steam"));

      engine.playCue("cue_payday_chime", "sfx");
      assert.equal(engine.getSnapshot().lastCueId, "cue_payday_chime");
      engine.dispose();
    },
  },
];
