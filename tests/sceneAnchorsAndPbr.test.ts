import {
  sampleArchitecturalSurface,
  synthesizePbrBuffersFromImageData,
} from "../src/presentation/phaser/surfaceMapSynthesizer";
import {
  createInitialMutableProps,
  updateMutablePropState,
} from "../src/world/mutableProps";
import {
  evaluateDayPhaseLighting,
  resolveViewLayerComposition,
} from "../src/world/sceneAnchors";
import {
  INITIAL_TRANSIT_CATALOG,
  getNextBusDepartures,
} from "../src/world/transit";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import {
  estimateBusQuoteRoute,
  estimateWalkRoute,
  evaluateDestinationAccess,
  formatDistanceMeters,
} from "../src/world/travelRoutes";
import { assertEqual, assertTrue as assert } from "./assert";

export const tests = [
  {
    name: "Bedroom single-image composition swaps closed/open shells and resolves practical emitters",
    run() {
      let mutableProps = createInitialMutableProps();
      const closedComp = resolveViewLayerComposition({
        viewId: "view_home_bedroom",
        minuteOfDay: 480, // 08:00 AM
        weather: "clear",
        mutableProps,
      });

      assertEqual(
        closedComp.shellAssetId,
        "shell_home_bedroom_closed",
        "Bedroom defaults to single-image closed-door unlit albedo plate",
      );
      assertEqual(
        closedComp.shellGeometryProfile,
        "motel_room_104",
        "Motel room uses 3D architectural surface-normal profile",
      );

      const lampEmitter = closedComp.emitters.find(
        (e) => e.emitterId === "emitter_bedroom_lamp_cone",
      );
      const crtEmitter = closedComp.emitters.find(
        (e) => e.emitterId === "emitter_bedroom_crt_screen",
      );
      const ceilingEmitter = closedComp.emitters.find(
        (e) => e.emitterId === "emitter_bedroom_ceiling_dome",
      );
      const sunbeamEmitter = closedComp.emitters.find(
        (e) => e.emitterId === "emitter_bedroom_window_sunbeam",
      );

      assertEqual(lampEmitter?.visible, true, "Desk lamp cone visible when on");
      assertEqual(crtEmitter?.visible, true, "CRT screen emitter visible when powered on");
      assertEqual(ceilingEmitter?.visible, false, "Ceiling dome emitter off by default");
      assertEqual(sunbeamEmitter?.visible, true, "Window sunbeam visible when blinds open");

      // Open Bedroom Door, turn Ceiling Light ON, turn Lamp & CRT OFF, close Blinds
      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_bedroom_door",
        "open",
      );
      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_ceiling_light",
        "on",
      );
      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_desk_lamp",
        "off",
      );
      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_desk_pc",
        "powered_off",
      );
      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_blinds",
        "closed",
      );

      const toggled = resolveViewLayerComposition({
        viewId: "view_home_bedroom",
        minuteOfDay: 1350, // 22:30 Night
        weather: "clear",
        mutableProps,
      });

      assertEqual(
        toggled.shellAssetId,
        "shell_home_bedroom_open",
        "Opening bedroom door swaps seamlessly to camera-locked open-door plate",
      );
      assertEqual(toggled.blindsClosed, true, "Blinds state propagated");
      assertEqual(
        toggled.emitters.find(
          (e) => e.emitterId === "emitter_bedroom_ceiling_dome",
        )?.visible,
        true,
        "Ceiling dome emitter activates when switched on",
      );
      assertEqual(
        toggled.emitters.find((e) => e.emitterId === "emitter_bedroom_lamp_cone")
          ?.visible,
        false,
        "Desk lamp cone turns off when lamp switched off",
      );
      assertEqual(
        toggled.emitters.find((e) => e.emitterId === "emitter_bedroom_crt_screen")
          ?.visible,
        false,
        "CRT screen emitter turns off when powered down",
      );
      assertEqual(
        toggled.emitters.find(
          (e) => e.emitterId === "emitter_bedroom_window_sunbeam",
        )?.visible,
        false,
        "Window sunbeam hides when blinds close",
      );
      assert(
        (toggled.lights.find((l) => l.lightId === "light_bedroom_hallway_spill")
          ?.intensity ?? 0) > 1.0,
        "Hallway spill PointLight activates strongly when bedroom door opens at night",
      );
      assert(
        (toggled.lights.find((l) => l.lightId === "light_bedroom_ceiling")
          ?.intensity ?? 0) > 1.5,
        "Ceiling dome PointLight activates strongly when switched on",
      );
    },
  },
  {
    name: "Genkan Front Hallway swaps S1_gai closed and open shells plus doorway sunbeam & spill light",
    run() {
      let mutableProps = createInitialMutableProps();
      const closedComp = resolveViewLayerComposition({
        viewId: "view_home_hallway",
        minuteOfDay: 540, // 09:00 AM
        weather: "clear",
        mutableProps,
      });

      assertEqual(
        closedComp.shellAssetId,
        "shell_home_hallway_closed",
        "Hallway defaults to S1_gai 07A closed front door shell",
      );
      assertEqual(
        closedComp.shellGeometryProfile,
        "genkan_hallway",
        "Hallway uses genkan_hallway 3D architectural surface profile",
      );
      assertEqual(
        closedComp.lights.find((l) => l.lightId === "light_hallway_door_spill")
          ?.intensity,
        0,
        "Exterior doorway spill light is off while front door is closed",
      );
      assertEqual(
        closedComp.emitters.find(
          (e) => e.emitterId === "emitter_hallway_door_sunbeam",
        )?.visible,
        false,
        "Exterior doorway sunbeam is hidden while front door is closed",
      );

      mutableProps = updateMutablePropState(
        mutableProps,
        "prop_home_front_door",
        "open",
      );

      const openComp = resolveViewLayerComposition({
        viewId: "view_home_hallway",
        minuteOfDay: 540,
        weather: "clear",
        mutableProps,
      });

      assertEqual(
        openComp.shellAssetId,
        "shell_home_hallway_open",
        "Opening front door swaps shell to S1_gai 07B open door plate",
      );
      assert(
        (openComp.lights.find((l) => l.lightId === "light_hallway_door_spill")
          ?.intensity ?? 0) > 1.5,
        "Opening front door floods the Genkan with exterior sunlight PointLight",
      );
      assertEqual(
        openComp.emitters.find(
          (e) => e.emitterId === "emitter_hallway_door_sunbeam",
        )?.visible,
        true,
        "Opening front door casts exterior sunbeam across ceramic tiles",
      );
    },
  },
  {
    name: "sampleArchitecturalSurface encodes true 3D ceiling, wall, floor, and material specular separation",
    run() {
      const ceiling = sampleArchitecturalSurface("bedroom_single", 0.5, 0.08, 0.8);
      const leftWall = sampleArchitecturalSurface("bedroom_single", 0.2, 0.45, 0.8);
      const backWall = sampleArchitecturalSurface("bedroom_single", 0.5, 0.4, 0.8);
      const floor = sampleArchitecturalSurface("bedroom_single", 0.4, 0.92, 0.65);
      const genkanTile = sampleArchitecturalSurface("genkan_hallway", 0.5, 0.76, 0.7);

      assert(ceiling.ny < -0.6, "Ceiling normal points downward (-Y)");
      assert(floor.ny > 0.6, "Hardwood floor normal points upward (+Y)");
      assert(leftWall.nx > 0.5, "Left wall normal faces right (+X) toward window");
      assert(backWall.nx < 0, "Back wall faces slightly left for natural corner contrast");
      assert(
        floor.specR > leftWall.specR * 4,
        "Hardwood floor carries strong specular sheen compared to matte plaster wall",
      );
      assert(
        genkanTile.specR > 150,
        "Genkan ceramic entry tiles carry glazed specular reflection",
      );
    },
  },
  {
    name: "evaluateDayPhaseLighting transitions smoothly across morning, sunset, night, rain, and blinds",
    run() {
      const morning = evaluateDayPhaseLighting(540, "clear", false);
      const sunset = evaluateDayPhaseLighting(1065, "clear", false);
      const night = evaluateDayPhaseLighting(1350, "clear", false);
      const rainyMorning = evaluateDayPhaseLighting(540, "light_rain", false);
      const closedBlinds = evaluateDayPhaseLighting(540, "clear", true);

      assertEqual(morning.phase, "morning", "09:00 resolves to morning");
      assertEqual(sunset.phase, "sunset", "17:45 resolves to sunset");
      assertEqual(night.phase, "night", "22:30 resolves to night");
      assert(
        morning.sunIntensity > night.sunIntensity * 3,
        "Morning sun is much brighter than night moonlight",
      );
      assert(
        night.artificialProminence > morning.artificialProminence,
        "Artificial interior lights dominate at night",
      );
      assert(
        rainyMorning.sunIntensity < morning.sunIntensity,
        "Rain attenuates direct sunlight",
      );
      assert(
        closedBlinds.sunIntensity < morning.sunIntensity * 0.25,
        "Closed blinds substantially dim exterior sunlight",
      );
    },
  },
  {
    name: "Dedicated Campus Library resolves its own 2005 plate, CRT glow, banker lamps, and tall windows",
    run() {
      const mutableProps = createInitialMutableProps();
      const libComp = resolveViewLayerComposition({
        viewId: "view_school_library",
        minuteOfDay: 1065, // 17:45 Sunset
        weather: "clear",
        mutableProps,
      });

      assertEqual(
        libComp.shellAssetId,
        "backdrop_school_library",
        "Campus Library uses its dedicated neutral-albedo backdrop plate",
      );
      assertEqual(
        libComp.shellGeometryProfile,
        "school_library",
        "Campus Library resolves dedicated architectural surface profile",
      );
      assertEqual(
        libComp.shellEmissiveProfile,
        "library_windows",
        "Campus Library enables window emissive bounce",
      );
      assert(
        (libComp.lights.find((l) => l.lightId === "light_library_banker_lamps")
          ?.intensity ?? 0) > 0.5,
        "Banker lamps cast warm reading pools onto the library oak study table",
      );
      assert(
        libComp.emitters.some(
          (e) => e.emitterId === "emitter_library_crt_screen" && e.visible,
        ),
        "Public library CRT carrel glows cleanly",
      );
    },
  },
  {
    name: "All 4 newly authored locations generate architectural floor/ceiling normals and pixel-locked sky/window masks",
    run() {
      const profiles = [
        {
          geometry: "neighborhood_street" as const,
          emissive: "street_lamps" as const,
          floorU: 0.5,
          floorV: 0.88,
          skyU: 0.45,
          skyV: 0.14,
        },
        {
          geometry: "corner_mart" as const,
          emissive: "mart_coolers" as const,
          floorU: 0.45,
          floorV: 0.9,
          skyU: 0.88,
          skyV: 0.36,
        },
        {
          geometry: "school_classroom" as const,
          emissive: "classroom_windows" as const,
          floorU: 0.5,
          floorV: 0.9,
          skyU: 0.12,
          skyV: 0.3,
        },
        {
          geometry: "school_library" as const,
          emissive: "library_windows" as const,
          floorU: 0.45,
          floorV: 0.9,
          skyU: 0.8,
          skyV: 0.36,
        },
      ];

      const width = 20;
      const height = 20;
      const brightData = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < width * height; i += 1) {
        brightData[i * 4] = 220;
        brightData[i * 4 + 1] = 224;
        brightData[i * 4 + 2] = 230;
        brightData[i * 4 + 3] = 255;
      }

      for (const spec of profiles) {
        const floor = sampleArchitecturalSurface(
          spec.geometry,
          spec.floorU,
          spec.floorV,
          0.7,
        );
        assert(
          floor.ny > 0.55,
          `${spec.geometry} floor/asphalt normal points upward (+Y)`,
        );

        const buffers = synthesizePbrBuffersFromImageData(
          { width, height, data: brightData },
          {
            cutoutBackground: false,
            geometryProfile: spec.geometry,
            emissiveProfile: spec.emissive,
            normalStrength: 1.0,
            aoStrength: 0.55,
          },
        );
        assert(
          buffers.windowMask !== null,
          `${spec.geometry} generates a pixel-locked exterior sky/window mask`,
        );
        const px = Math.floor(spec.skyU * width);
        const py = Math.floor(spec.skyV * height);
        const p = (py * width + px) * 4;
        assert(
          (buffers.windowMask?.[p + 3] ?? 0) > 180,
          `${spec.geometry} exterior sky/window pixel receives opaque tint mask`,
        );
      }
    },
  },
  {
    name: "synthesizePbrBuffersFromImageData builds architectural normal+height, specular, AO, and window emissive",
    run() {
      const width = 20;
      const height = 20;
      const data = new Uint8ClampedArray(width * height * 4);

      for (let i = 0; i < width * height; i += 1) {
        data[i * 4] = 215;
        data[i * 4 + 1] = 220;
        data[i * 4 + 2] = 228;
        data[i * 4 + 3] = 255;
      }

      const buffers = synthesizePbrBuffersFromImageData(
        { width, height, data },
        {
          cutoutBackground: false,
          geometryProfile: "bedroom_single",
          emissiveProfile: "bedroom_window",
          normalStrength: 1.0,
          aoStrength: 0.62,
        },
      );

      // Floor pixel (u=0.4, v=0.92 -> x=8, y=18) should have strong +Y normal (G > 180) and higher specular than ceiling
      const floorP = (18 * width + 8) * 4;
      const ceilP = (1 * width + 10) * 4;
      assert(
        (buffers.normalHeight[floorP + 1] ?? 0) > 190,
        "Synthesized architectural normal map encodes upward floor orientation in green channel",
      );
      assert(
        (buffers.normalHeight[ceilP + 1] ?? 255) < 70,
        "Synthesized architectural normal map encodes downward ceiling orientation in green channel",
      );
      assert(
        (buffers.specular[floorP] ?? 0) > (buffers.specular[ceilP] ?? 0) * 3,
        "Synthesized specular map gives hardwood floor higher gloss than matte ceiling",
      );
      assert(buffers.emissive !== null, "Window emissive buffer generated");
      assert(buffers.windowMask !== null, "Pixel-locked window glass mask generated");
      const windowP = (8 * width + 13) * 4; // u=0.65, v=0.40 inside 3-pane window
      assert(
        (buffers.emissive?.[windowP + 2] ?? 0) > 100,
        "Window glass pixels receive emissive sky glow",
      );
      assert(
        (buffers.windowMask?.[windowP + 3] ?? 0) > 200,
        "Window glass pixels receive opaque tint mask inside perspective trapezoid",
      );
    },
  },
  {
    name: "Architectural surface normals blend smoothly without hard seam cliffs across motel, bus stop, and market",
    run() {
      const checks: readonly {
        readonly profile: "motel_room_104" | "maple_bus_stop" | "corner_mart";
        readonly axis: "u" | "v";
        readonly fixed: number;
        readonly start: number;
        readonly end: number;
      }[] = [
        { profile: "motel_room_104", axis: "u", fixed: 0.45, start: 0.16, end: 0.86 },
        { profile: "maple_bus_stop", axis: "v", fixed: 0.52, start: 0.48, end: 0.84 },
        { profile: "corner_mart", axis: "u", fixed: 0.45, start: 0.58, end: 0.92 },
      ];

      for (const c of checks) {
        let prev = sampleArchitecturalSurface(
          c.profile,
          c.axis === "u" ? c.start : c.fixed,
          c.axis === "v" ? c.start : c.fixed,
          0.6,
        );
        for (let t = c.start + 0.02; t <= c.end + 0.0001; t += 0.02) {
          const cur = sampleArchitecturalSurface(
            c.profile,
            c.axis === "u" ? t : c.fixed,
            c.axis === "v" ? t : c.fixed,
            0.6,
          );
          const stepDelta = Math.hypot(cur.nx - prev.nx, cur.ny - prev.ny);
          assert(
            stepDelta < 0.35,
            `${c.profile} normal jump (${stepDelta.toFixed(3)}) along ${c.axis}=${t.toFixed(2)} must stay smooth`,
          );
          prev = cur;
        }
      }

      const streetComp = resolveViewLayerComposition({
        viewId: "view_neighborhood_street",
        minuteOfDay: 1260,
        weather: "clear",
        mutableProps: createInitialMutableProps(),
      });
      const lamp = streetComp.lights.find(
        (l) => l.lightId === "light_street_pole_lamp",
      );
      assert(
        lamp !== undefined && Math.abs(lamp.x - 0.314) < 0.02 && Math.abs(lamp.y - 0.418) < 0.02,
        "Alder Ave. streetlamp light is anchored directly to the painted cast-iron lantern",
      );
    },
  },
  {
    name: "travelRoutes computes realistic town distances, rain pace adjustments, bus quotes, and tiered transitions",
    run() {
      const roomStep = estimateWalkRoute({
        fromPlaceId: "place_home",
        fromViewId: "view_home_bedroom",
        toPlaceId: "place_home",
        toViewId: "view_home_hallway",
        weather: "clear",
        totalGameMinutes: 480,
      });
      assertEqual(roomStep.mode, "indoor", "Room 206 to Motel Walkway is an indoor step");
      assertEqual(roomStep.transitionKind, "room_fade", "Same-building step uses brisk room_fade");
      assertEqual(roomStep.travelMinutes, 1, "Indoor room step takes 1 minute");

      const clearCafeWalk = estimateWalkRoute({
        fromPlaceId: "place_home",
        fromViewId: "view_home_bedroom",
        toPlaceId: "place_starlight_cafe",
        toViewId: "view_starlight_cafe",
        weather: "clear",
        totalGameMinutes: 480,
      });
      const rainCafeWalk = estimateWalkRoute({
        fromPlaceId: "place_home",
        fromViewId: "view_home_bedroom",
        toPlaceId: "place_starlight_cafe",
        toViewId: "view_starlight_cafe",
        weather: "light_rain",
        totalGameMinutes: 480,
      });
      assertEqual(clearCafeWalk.mode, "walk", "Motel to Café is an outdoor walk");
      assertEqual(
        clearCafeWalk.transitionKind,
        "cinematic_transit",
        "Cross-town walk uses full cinematic_transit loading screen",
      );
      assert(
        clearCafeWalk.distanceMeters >= 500 && clearCafeWalk.distanceMeters <= 800,
        "Motel to River Bridge Café distance is realistic (~650 m)",
      );
      assert(
        rainCafeWalk.weatherAdjusted &&
          rainCafeWalk.travelMinutes > clearCafeWalk.travelMinutes,
        "Light rain realistically lengthens outdoor walking travel time",
      );

      const quotes = getNextBusDepartures(
        INITIAL_TRANSIT_CATALOG,
        "place_neighborhood",
        470,
      );
      assert(quotes.length > 0, "Weekday morning bus quote available at Alder Ave.");
      const busRoute = estimateBusQuoteRoute({
        fromPlaceId: "place_neighborhood",
        fromViewId: "view_neighborhood_bus_stop",
        quote: quotes[0]!,
        totalGameMinutes: 470,
      });
      assertEqual(busRoute.mode, "bus", "Bus quote resolves to bus travel mode");
      assertEqual(
        busRoute.transitionKind,
        "cinematic_transit",
        "Bus ride uses full cinematic_transit loading screen",
      );
      assertEqual(
        busRoute.travelMinutes,
        quotes[0]!.totalMinutes,
        "Bus route travelMinutes matches scheduled wait + ride total",
      );
      assertEqual(formatDistanceMeters(1140), "1.1 km", "Distances >= 1000 m format in km");
    },
  },
  {
    name: "evaluateDestinationAccess reports Open/Closed status right now and on arrival for schools, shops, and 24h venues",
    run() {
      const school = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_school",
      );
      const neighborhood = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_neighborhood",
      );
      const home = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_home",
      );

      // Monday 09:00 (540 min) with 12-min walk -> Alderbrook High is open now and on arrival
      const schoolOpen = evaluateDestinationAccess({
        place: school,
        viewId: "view_school_classroom",
        totalGameMinutes: 540,
        travelMinutes: 12,
      });
      assertEqual(schoolOpen.isOpenNow, true, "School is open at Mon 09:00");
      assertEqual(schoolOpen.isOpenOnArrival, true, "School stays open at Mon 09:12");
      assertEqual(schoolOpen.blocksTravel, false, "Open school allows travel");
      assertEqual(schoolOpen.shortStatus, "Open", "Short status reads Open");

      // Monday 16:52 (1012 min) with 15-min walk -> arrives at 17:07 after 17:00 closing
      const schoolClosesBeforeArrival = evaluateDestinationAccess({
        place: school,
        viewId: "view_school_classroom",
        totalGameMinutes: 1012,
        travelMinutes: 15,
      });
      assertEqual(schoolClosesBeforeArrival.isOpenNow, true, "School is still open at 16:52");
      assertEqual(
        schoolClosesBeforeArrival.isOpenOnArrival,
        false,
        "School will be closed on arrival at 17:07",
      );
      assertEqual(
        schoolClosesBeforeArrival.blocksTravel,
        true,
        "Closing before arrival blocks travel cleanly",
      );
      assertEqual(schoolClosesBeforeArrival.tone, "closed", "Closing before arrival uses closed tone");

      // Saturday 10:00 (5 * 1440 + 600 = 7800 min) -> Alderbrook High closed all weekend
      const schoolWeekend = evaluateDestinationAccess({
        place: school,
        viewId: "view_school_classroom",
        totalGameMinutes: 5 * 1440 + 600,
        travelMinutes: 10,
      });
      assertEqual(schoolWeekend.blocksTravel, true, "School is closed on Saturday");
      assertEqual(schoolWeekend.shortStatus, "Closed", "Weekend status reads Closed");
      assert(
        schoolWeekend.detailReason?.includes("Monday") ?? false,
        "Weekend closed notice explains next Monday opening",
      );

      // Cedar Corner Market view-level shop hours (07:00–22:00 daily)
      const martOpen = evaluateDestinationAccess({
        place: neighborhood,
        viewId: "view_neighborhood_corner_mart",
        totalGameMinutes: 15 * 60,
        travelMinutes: 3,
      });
      assertEqual(martOpen.blocksTravel, false, "Corner Market is open at 15:00");
      assertEqual(martOpen.shortStatus, "Open", "Corner Market shows Open");

      const martClosedLate = evaluateDestinationAccess({
        place: neighborhood,
        viewId: "view_neighborhood_corner_mart",
        totalGameMinutes: 22 * 60 + 30,
        travelMinutes: 3,
      });
      assertEqual(martClosedLate.blocksTravel, true, "Corner Market is closed at 22:30");
      assertEqual(martClosedLate.shortStatus, "Closed", "Corner Market shows Closed after 22:00");

      // 24h location (Cedarway Motel)
      const motelAnytime = evaluateDestinationAccess({
        place: home,
        viewId: "view_home_bedroom",
        totalGameMinutes: 2 * 60,
        travelMinutes: 5,
      });
      assertEqual(motelAnytime.blocksTravel, false, "Motel is accessible 24h");
      assertEqual(motelAnytime.shortStatus, "Open 24h", "Motel shows Open 24h");
    },
  },
  {
    name: "Every world view resolves to its own dedicated backdrop plate and Cedar Corner Market exits onto Alder Ave. Walk",
    run() {
      const mutableProps = createInitialMutableProps();
      const seenShells = new Map<string, string>();

      for (const place of INITIAL_WORLD_CATALOG.places) {
        for (const view of place.views) {
          const comp = resolveViewLayerComposition({
            viewId: view.viewId,
            minuteOfDay: 540,
            weather: "clear",
            mutableProps,
          });
          const previousOwner = seenShells.get(comp.shellAssetId);
          assert(
            previousOwner === undefined,
            `View "${view.viewId}" must have its own dedicated backdrop, not reuse "${comp.shellAssetId}" from "${previousOwner ?? ""}"`,
          );
          seenShells.set(comp.shellAssetId, view.viewId);
        }
      }

      const schoolEntrance = resolveViewLayerComposition({
        viewId: "view_school_entrance",
        minuteOfDay: 540,
        weather: "clear",
        mutableProps,
      });
      assertEqual(
        schoolEntrance.shellAssetId,
        "backdrop_school_entrance",
        "Alderbrook High Front Courtyard renders its own school entrance painting",
      );

      const schoolHallway = resolveViewLayerComposition({
        viewId: "view_school_hallway",
        minuteOfDay: 540,
        weather: "clear",
        mutableProps,
      });
      assertEqual(
        schoolHallway.shellAssetId,
        "backdrop_school_hallway",
        "Alderbrook High Main Hallway renders its own hallway painting",
      );

      const neighborhood = INITIAL_WORLD_CATALOG.places.find(
        (p) => p.placeId === "place_neighborhood",
      );
      const martView = neighborhood?.views.find(
        (v) => v.viewId === "view_neighborhood_corner_mart",
      );
      const martExit = martView?.hotspots.find(
        (h) => h.hotspotId === "hotspot_corner_mart_to_street",
      );
      assertEqual(
        martExit?.target.kind === "view" ? martExit.target.viewId : null,
        "view_neighborhood_street",
        "Exiting Cedar Corner Market returns player directly onto Alder Ave. Walk",
      );
    },
  },
];
