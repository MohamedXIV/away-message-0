import assert from "node:assert/strict";

import { resolveAdaptiveMusic } from "../src/audio/musicDirector";
import { resolveAmbienceForEnvironment } from "../src/audio/spatialAudioEngine";
import {
  computeTotalRamMb,
  createInternetCafeTerminalHardware,
} from "../src/computer/hardwareSystem";
import {
  createInitialPcFleetState,
  resolveTerminalIdForFocus,
} from "../src/computer/pcFleetController";
import { createInitialPulseRuntimeState } from "../src/computer/pulseRuntime";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { createInitialMutableProps } from "../src/world/mutableProps";
import { resolveViewLayerComposition } from "../src/world/sceneAnchors";
import { resolveSceneAtmosphereProfile } from "../src/world/sceneAtmosphere";

export const tests = [
  {
    name: "NetPulse Internet Café exists in neighborhood catalog with Booth #4 focus target",
    run() {
      const neighborhood = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_neighborhood",
      );
      assert.ok(neighborhood);
      assert.ok(
        neighborhood.spaces.some(
          (s) => s.spaceId === "space_neighborhood_internet_cafe" && s.indoor,
        ),
      );
      const cafeView = neighborhood.views.find(
        (v) => v.viewId === "view_neighborhood_internet_cafe",
      );
      assert.ok(cafeView);
      assert.equal(
        cafeView.backdropAssetId,
        "backdrop_neighborhood_internet_cafe",
      );
      assert.ok(
        cafeView.stations.some(
          (st) =>
            st.stationId === "station_internet_cafe_pc" &&
            st.focusTargetId === "focus_internet_cafe_pc",
        ),
      );
      assert.ok(
        neighborhood.focusTargets.some(
          (f) =>
            f.focusId === "focus_internet_cafe_pc" &&
            f.parentViewId === "view_neighborhood_internet_cafe",
        ),
      );
    },
  },
  {
    name: "NetPulse Public Booth #4 hardware, fleet terminal, and Pulse runtime initialize cleanly",
    run() {
      const hw = createInternetCafeTerminalHardware();
      assert.equal(computeTotalRamMb(hw), 512);
      assert.equal(hw.networkCard.connectionTierId, "conn_dsl_512k");

      assert.equal(
        resolveTerminalIdForFocus("focus_internet_cafe_pc"),
        "terminal_internet_cafe",
      );

      const fleet = createInitialPcFleetState(450);
      const cafeTerminal = fleet.terminals.terminal_internet_cafe;
      assert.ok(cafeTerminal);
      assert.equal(cafeTerminal.ownership, "public");
      assert.equal(cafeTerminal.hardware.osId, "orion60");
      assert.equal(cafeTerminal.hardware.connectionTierId, "conn_dsl_512k");
      assert.equal(fleet.connectedByTerminalId.terminal_internet_cafe, true);

      const pulse = createInitialPulseRuntimeState();
      assert.equal(pulse.signedInByTerminalId.terminal_internet_cafe, false);
    },
  },
  {
    name: "NetPulse Café triggers Midnight 56k music, CRT/keyboard ambience, and 2.5D scene profiles",
    run() {
      const music = resolveAdaptiveMusic({
        screen: "playing",
        placeId: "place_neighborhood",
        spaceId: "space_neighborhood_internet_cafe",
        viewId: "view_neighborhood_internet_cafe",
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
      });
      assert.equal(music.trackId, "bgm_midnight_56k");

      const ambience = resolveAmbienceForEnvironment({
        spaceId: "space_neighborhood_internet_cafe",
        indoor: true,
        hour: 19,
      });
      assert.ok(ambience.some((l) => l.layerId === "amb_crt_subtle_hum"));
      assert.ok(
        ambience.some((l) => l.layerId === "amb_distant_keyboard_typing"),
      );

      const composition = resolveViewLayerComposition({
        viewId: "focus_internet_cafe_pc",
        minuteOfDay: 1140,
        weather: "clear",
        mutableProps: createInitialMutableProps(),
      });
      assert.equal(
        composition.shellAssetId,
        "backdrop_neighborhood_internet_cafe",
      );
      assert.ok(composition.lights.length >= 2);

      const atmo = resolveSceneAtmosphereProfile("focus_internet_cafe_pc");
      assert.equal(atmo.viewId, "view_neighborhood_internet_cafe");
      assert.equal(atmo.indoor, true);
    },
  },
];
