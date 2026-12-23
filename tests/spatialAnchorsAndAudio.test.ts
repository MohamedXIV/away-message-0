import assert from "node:assert/strict";

import {
  SpatialAudioEngine,
  resolveAmbienceForEnvironment,
} from "../src/audio/spatialAudioEngine";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import {
  createInitialMutableProps,
  listPropsInSpace,
  updateMutablePropState,
} from "../src/world/mutableProps";
import {
  canAccessFacilityInSpace,
  createEmptyAnchorOccupancy,
  deriveActorPresentationTier,
  releaseActorFromAllAnchors,
  tryOccupyAnchor,
  type SemanticAnchorSlot,
} from "../src/world/spatialPresence";

export const tests = [
  {
    name: "Semantic anchors enforce capacity, role compatibility, and release",
    run() {
      const slot: SemanticAnchorSlot = {
        anchorId: "anchor_library_pc_2",
        spaceId: "space_school_library",
        stationId: "station_school_library_pc",
        capacity: 1,
        allowedRoles: ["student", "player"],
      };

      const occ0 = createEmptyAnchorOccupancy();
      const badRole = tryOccupyAnchor(occ0, slot, "npc_clerk", "clerk");
      assert.equal(badRole.ok, false);

      const ok1 = tryOccupyAnchor(occ0, slot, "char_protagonist", "player");
      assert.equal(ok1.ok, true);
      if (!ok1.ok) return;

      const full = tryOccupyAnchor(ok1.state, slot, "npc_classmate", "student");
      assert.equal(full.ok, false);

      const released = releaseActorFromAllAnchors(ok1.state, "char_protagonist");
      const ok2 = tryOccupyAnchor(released, slot, "npc_classmate", "student");
      assert.equal(ok2.ok, true);
    },
  },
  {
    name: "Physical Proximity Law restricts shops to interior spaces and derives transient presentation tiers",
    run() {
      // Cannot shop at Corner Mart from the residential street
      assert.equal(
        canAccessFacilityInSpace({
          playerPlaceId: "place_neighborhood",
          playerSpaceId: "space_neighborhood_street",
          requiredPlaceId: "place_neighborhood",
          requiredSpaceId: "space_neighborhood_corner_mart",
        }),
        false,
      );

      // Shopping succeeds only when physically inside Corner Mart interior
      assert.equal(
        canAccessFacilityInSpace({
          playerPlaceId: "place_neighborhood",
          playerSpaceId: "space_neighborhood_corner_mart",
          requiredPlaceId: "place_neighborhood",
          requiredSpaceId: "space_neighborhood_corner_mart",
        }),
        true,
      );

      // Verify Corner Mart interior and School Library PC exist in catalog
      const neighborhood = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_neighborhood",
      );
      const school = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_school",
      );
      assert.ok(
        neighborhood?.views.some(
          (v) => v.viewId === "view_neighborhood_corner_mart",
        ),
      );
      assert.ok(
        school?.focusTargets.some(
          (f) => f.focusId === "focus_school_library_pc",
        ),
      );

      assert.equal(
        deriveActorPresentationTier({
          actorSpaceId: "space_school_library",
          activeViewSpaceId: "space_school_library",
          viewDepth: "foreground",
          inActiveFocus: false,
        }),
        "full_puppet",
      );
      assert.equal(
        deriveActorPresentationTier({
          actorSpaceId: "space_school_classroom",
          activeViewSpaceId: "space_school_library",
          viewDepth: "foreground",
          inActiveFocus: false,
        }),
        "hidden",
      );
    },
  },
  {
    name: "Modular mutable props track stateful room objects separately from static backdrops",
    run() {
      let props = createInitialMutableProps();
      const bedroomProps = listPropsInSpace(props, "space_home_bedroom");
      assert.ok(bedroomProps.length >= 3);

      props = updateMutablePropState(props, "prop_home_desk_lamp", "on");
      assert.equal(props.propsById.prop_home_desk_lamp.stateTag, "on");

      props = updateMutablePropState(props, "prop_home_parcels", "delivered", 2);
      assert.equal(props.propsById.prop_home_parcels.numericValue, 2);
    },
  },
  {
    name: "SpatialAudioEngine resolves environment ambience by space/time and supports OS sound schemes",
    run() {
      const audio = new SpatialAudioEngine();
      audio.unlock();
      audio.setOsSoundScheme("orion60");
      audio.playCue("cue_dialup_handshake", "os_ui");

      const nightBedroom = audio.syncEnvironmentAmbience({
        spaceId: "space_home_bedroom",
        indoor: true,
        hour: 22,
      });
      assert.ok(
        nightBedroom.some((l) => l.layerId === "amb_night_crickets_muffled"),
      );

      const martAmbience = resolveAmbienceForEnvironment({
        spaceId: "space_neighborhood_corner_mart",
        indoor: true,
        hour: 14,
      });
      assert.ok(
        martAmbience.some((l) => l.layerId === "amb_fluorescent_buzz"),
      );

      const snap = audio.getSnapshot();
      assert.equal(snap.activeSoundScheme, "orion60");
      assert.equal(snap.lastCueId, "cue_dialup_handshake");
      audio.dispose();
    },
  },
];
