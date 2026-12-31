import type { WorldCatalog } from "../contracts";

export interface WorldAssetHint {
  readonly assetId: string;
  readonly kind: "backdrop";
  readonly label: string;
  readonly accentHex: string;
}

export const INITIAL_WORLD_ASSET_HINTS: readonly WorldAssetHint[] = [
  {
    assetId: "backdrop_home_bedroom",
    kind: "backdrop",
    label: "Cedarway Motel — Room 206",
    accentHex: "#3b3532",
  },
  {
    assetId: "backdrop_home_desk_focus",
    kind: "backdrop",
    label: "Cedarway Motel — Oak Desk & Orion PC",
    accentHex: "#2d3b54",
  },
  {
    assetId: "backdrop_home_hallway",
    kind: "backdrop",
    label: "Cedarway Motel — Upper Landing",
    accentHex: "#464258",
  },
  {
    assetId: "backdrop_neighborhood_street",
    kind: "backdrop",
    label: "Alder Ave. — Hillside Walk",
    accentHex: "#38524b",
  },
  {
    assetId: "backdrop_neighborhood_corner_mart",
    kind: "backdrop",
    label: "Cedar Corner Market",
    accentHex: "#2f5951",
  },
  {
    assetId: "backdrop_neighborhood_internet_cafe",
    kind: "backdrop",
    label: "NetPulse Internet Café",
    accentHex: "#243a4d",
  },
  {
    assetId: "backdrop_internet_cafe_pc_focus",
    kind: "backdrop",
    label: "NetPulse — Public Booth #4",
    accentHex: "#1c2d4a",
  },
  {
    assetId: "backdrop_neighborhood_bus_stop",
    kind: "backdrop",
    label: "Alder Ave. — Transit Stop",
    accentHex: "#2f3d4f",
  },
  {
    assetId: "backdrop_starlight_cafe",
    kind: "backdrop",
    label: "Canal Bridge — Lantern & Steam Café",
    accentHex: "#4a3629",
  },
  {
    assetId: "backdrop_school_entrance",
    kind: "backdrop",
    label: "Alderbrook High — Front Courtyard",
    accentHex: "#59483d",
  },
  {
    assetId: "backdrop_school_hallway",
    kind: "backdrop",
    label: "Alderbrook High — Main Hallway",
    accentHex: "#4c475c",
  },
  {
    assetId: "backdrop_school_classroom",
    kind: "backdrop",
    label: "Alderbrook High — Senior Classroom",
    accentHex: "#3b4f5e",
  },
  {
    assetId: "backdrop_school_desk_focus",
    kind: "backdrop",
    label: "Alderbrook High — Classroom Seat",
    accentHex: "#4a4354",
  },
  {
    assetId: "backdrop_school_library",
    kind: "backdrop",
    label: "Alderbrook High — Ridge Library",
    accentHex: "#4e3f35",
  },
  {
    assetId: "backdrop_school_library_pc_focus",
    kind: "backdrop",
    label: "Alderbrook High — Library Public Terminal",
    accentHex: "#2c3d4f",
  },
] as const;

export const INITIAL_WORLD_CATALOG: WorldCatalog = {
  town: {
    townId: "town_hometown",
    displayName: "Alderbrook",
    defaultPlaceId: "place_home",
    districtIds: [
      "district_residential",
      "district_downtown",
      "district_school",
    ],
  },
  districts: [
    {
      districtId: "district_residential",
      townId: "town_hometown",
      displayName: "South Courtyard & Alder Ave.",
      placeIds: ["place_home", "place_neighborhood"],
    },
    {
      districtId: "district_downtown",
      townId: "town_hometown",
      displayName: "Canal Bridge Quarter",
      placeIds: ["place_starlight_cafe"],
    },
    {
      districtId: "district_school",
      townId: "town_hometown",
      displayName: "North Ridge Campus",
      placeIds: ["place_school"],
    },
  ],
  places: [
    {
      placeId: "place_home",
      districtId: "district_residential",
      displayName: "Cedarway Motel",
      summary: "Your rented weekly room (Room 206) overlooking the cedar courtyard.",
      defaultMode: "2_5d",
      defaultViewId: "view_home_bedroom",
      connectedPlaceIds: ["place_neighborhood"],
      spaces: [
        { spaceId: "space_home_bedroom", label: "Room 206", indoor: true },
        { spaceId: "space_home_hallway", label: "Upper Landing", indoor: true },
      ],
      views: [
        {
          viewId: "view_home_bedroom",
          spaceId: "space_home_bedroom",
          label: "Room 206",
          backdropAssetId: "backdrop_home_bedroom",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_home_bedroom_center",
              label: "Room 206 Center",
              role: "character_slot",
              x: 0.5,
              y: 0.65,
            },
          ],
          stations: [
            {
              stationId: "station_home_desk",
              label: "Oak Desk & Orion PC",
              kind: "desk",
              focusTargetId: "focus_home_desk",
            },
            {
              stationId: "station_home_bed",
              label: "Motel Bed",
              kind: "bed",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_home_to_desk",
              label: "Desk",
              bounds: { x: 0.08, y: 0.42, width: 0.24, height: 0.28 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_home_desk" },
            },
            {
              hotspotId: "hotspot_home_to_hallway",
              label: "Door 206",
              bounds: { x: 0.89, y: 0.28, width: 0.1, height: 0.54 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_bus_stop",
                travelMinutes: 3,
              },
            },
          ],
        },
        {
          viewId: "view_home_hallway",
          spaceId: "space_home_hallway",
          label: "Upper Landing",
          backdropAssetId: "backdrop_home_hallway",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_home_hallway_center",
              label: "Landing",
              role: "character_slot",
              x: 0.5,
              y: 0.65,
            },
          ],
          stations: [],
          hotspots: [
            {
              hotspotId: "hotspot_hallway_to_bedroom",
              label: "Back to Room 206",
              bounds: { x: 0.1, y: 0.34, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_home_bedroom" },
            },
            {
              hotspotId: "hotspot_hallway_to_neighborhood",
              label: "Walk to Alder Ave. Transit Stop",
              bounds: { x: 0.66, y: 0.3, width: 0.22, height: 0.5 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_bus_stop",
                travelMinutes: 3,
              },
            },
          ],
        },
      ],
      focusTargets: [
        {
          focusId: "focus_home_desk",
          label: "Oak Desk & Orion PC",
          backdropAssetId: "backdrop_home_desk_focus",
          parentViewId: "view_home_bedroom",
          stationId: "station_home_desk",
        },
      ],
    },
    {
      placeId: "place_neighborhood",
      districtId: "district_residential",
      displayName: "Alder Ave. & Cedar Market",
      summary: "Weathered cedar transit shelter and Cedar Corner Market along the mossy hillside wall.",
      defaultMode: "2_5d",
      defaultViewId: "view_neighborhood_bus_stop",
      connectedPlaceIds: ["place_home", "place_starlight_cafe", "place_school"],
      spaces: [
        {
          spaceId: "space_neighborhood_street",
          label: "Alder Ave. Walk",
          indoor: false,
        },
        {
          spaceId: "space_neighborhood_corner_mart",
          label: "Cedar Corner Market",
          indoor: true,
        },
        {
          spaceId: "space_neighborhood_internet_cafe",
          label: "NetPulse Internet Café",
          indoor: true,
        },
        {
          spaceId: "space_neighborhood_bus_stop",
          label: "Alder Ave. Transit Stop",
          indoor: false,
        },
      ],
      views: [
        {
          viewId: "view_neighborhood_bus_stop",
          spaceId: "space_neighborhood_bus_stop",
          label: "Alder Ave. Transit Stop",
          backdropAssetId: "backdrop_neighborhood_bus_stop",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_bus_stop_bench",
              label: "Cedar Shelter Bench",
              role: "character_slot",
              x: 0.48,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_neighborhood_bus_stop",
              label: "Alder Ave. Transit Stop",
              kind: "transit_stop",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_bus_stop_to_street",
              label: "Walk to Cedar Market",
              bounds: { x: 0.08, y: 0.36, width: 0.22, height: 0.38 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_corner_mart" },
            },
            {
              hotspotId: "hotspot_bus_stop_to_cafe",
              label: "Head to Lantern & Steam",
              bounds: { x: 0.68, y: 0.34, width: 0.24, height: 0.38 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_starlight_cafe",
                viewId: "view_starlight_cafe",
                travelMinutes: 10,
              },
            },
          ],
        },
        {
          viewId: "view_neighborhood_street",
          spaceId: "space_neighborhood_street",
          label: "Alder Ave. Walk",
          backdropAssetId: "backdrop_neighborhood_street",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_neighborhood_street_center",
              label: "Hillside Walk",
              role: "character_slot",
              x: 0.5,
              y: 0.68,
            },
          ],
          stations: [],
          hotspots: [
            {
              hotspotId: "hotspot_street_to_home",
              label: "Back to Cedarway Motel",
              bounds: { x: 0.08, y: 0.36, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_home",
                viewId: "view_home_bedroom",
                travelMinutes: 3,
              },
            },
            {
              hotspotId: "hotspot_street_to_bus_stop",
              label: "Alder Ave. Transit Stop",
              bounds: { x: 0.36, y: 0.4, width: 0.2, height: 0.32 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_bus_stop" },
            },
            {
              hotspotId: "hotspot_street_to_corner_mart",
              label: "Enter Cedar Market",
              bounds: { x: 0.64, y: 0.34, width: 0.24, height: 0.36 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_corner_mart" },
            },
            {
              hotspotId: "hotspot_street_to_internet_cafe",
              label: "Enter NetPulse Internet Café",
              bounds: { x: 0.42, y: 0.2, width: 0.2, height: 0.2 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_internet_cafe" },
            },
          ],
        },
        {
          viewId: "view_neighborhood_corner_mart",
          spaceId: "space_neighborhood_corner_mart",
          label: "Cedar Corner Market",
          backdropAssetId: "backdrop_neighborhood_corner_mart",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_corner_mart_counter",
              label: "Checkout Counter",
              role: "character_slot",
              x: 0.52,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_corner_mart_counter",
              label: "Checkout Counter",
              kind: "shop_counter",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_corner_mart_to_street",
              label: "Exit to Alder Ave.",
              bounds: { x: 0.8, y: 0.34, width: 0.18, height: 0.56 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_street" },
            },
          ],
        },
        {
          viewId: "view_neighborhood_internet_cafe",
          spaceId: "space_neighborhood_internet_cafe",
          label: "NetPulse Internet Café",
          backdropAssetId: "backdrop_neighborhood_internet_cafe",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_internet_cafe_booth",
              label: "Public Booth #4",
              role: "character_slot",
              x: 0.52,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_internet_cafe_pc",
              label: "NetPulse Public Booth #4",
              kind: "computer_terminal",
              focusTargetId: "focus_internet_cafe_pc",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_internet_cafe_to_street",
              label: "Exit to Alder Ave.",
              bounds: { x: 0.04, y: 0.34, width: 0.16, height: 0.5 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_street" },
            },
            {
              hotspotId: "hotspot_internet_cafe_to_pc",
              label: "Sit at Public Booth #4",
              bounds: { x: 0.62, y: 0.42, width: 0.24, height: 0.34 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_internet_cafe_pc" },
            },
          ],
        },
      ],
      focusTargets: [
        {
          focusId: "focus_internet_cafe_pc",
          label: "NetPulse Public Booth #4",
          backdropAssetId: "backdrop_internet_cafe_pc_focus",
          parentViewId: "view_neighborhood_internet_cafe",
          stationId: "station_internet_cafe_pc",
        },
      ],
    },
    {
      placeId: "place_starlight_cafe",
      districtId: "district_downtown",
      displayName: "Lantern & Steam Café",
      summary: "Warm wood-and-glass coffeehouse beside Alderbrook's river bridge.",
      defaultMode: "2_5d",
      defaultViewId: "view_starlight_cafe",
      connectedPlaceIds: ["place_neighborhood", "place_school"],
      openingHours: [
        {
          days: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          openMinuteOfDay: 420,
          closeMinuteOfDay: 1410,
        },
      ],
      spaces: [
        {
          spaceId: "space_starlight_cafe",
          label: "Window Booth Table",
          indoor: true,
        },
      ],
      views: [
        {
          viewId: "view_starlight_cafe",
          spaceId: "space_starlight_cafe",
          label: "Lantern & Steam Café",
          backdropAssetId: "backdrop_starlight_cafe",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_starlight_cafe_booth",
              label: "Canal Window Table",
              role: "character_slot",
              x: 0.51,
              y: 0.54,
            },
          ],
          stations: [
            {
              stationId: "station_cafe_counter",
              label: "Espresso & Tea Bar",
              kind: "shop_counter",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_cafe_to_bus_stop",
              label: "Step Out to Alder Ave.",
              bounds: { x: 0.04, y: 0.3, width: 0.14, height: 0.35 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_bus_stop",
                travelMinutes: 10,
              },
            },
          ],
        },
      ],
      focusTargets: [],
    },
    {
      placeId: "place_school",
      districtId: "district_school",
      displayName: "Alderbrook High",
      summary: "Alderbrook High School ridge campus for senior-year classes and quiet library study.",
      defaultMode: "2_5d",
      defaultViewId: "view_school_entrance",
      connectedPlaceIds: ["place_neighborhood", "place_starlight_cafe"],
      openingHours: [
        {
          days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          openMinuteOfDay: 450,
          closeMinuteOfDay: 1020,
        },
      ],
      spaces: [
        {
          spaceId: "space_school_entrance",
          label: "Front Courtyard",
          indoor: false,
        },
        {
          spaceId: "space_school_hallway",
          label: "Main Hallway",
          indoor: true,
        },
        {
          spaceId: "space_school_classroom",
          label: "Senior Classroom",
          indoor: true,
        },
        {
          spaceId: "space_school_library",
          label: "Ridge Library",
          indoor: true,
        },
      ],
      views: [
        {
          viewId: "view_school_entrance",
          spaceId: "space_school_entrance",
          label: "Front Courtyard",
          backdropAssetId: "backdrop_school_entrance",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_school_entrance_center",
              label: "Front Steps",
              role: "character_slot",
              x: 0.5,
              y: 0.66,
            },
          ],
          stations: [],
          hotspots: [
            {
              hotspotId: "hotspot_school_to_neighborhood",
              label: "Walk to Alder Ave. Transit Stop",
              bounds: { x: 0.06, y: 0.58, width: 0.22, height: 0.32 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_bus_stop",
                travelMinutes: 15,
              },
            },
            {
              hotspotId: "hotspot_entrance_to_hallway",
              label: "Enter Main Hallway",
              bounds: { x: 0.43, y: 0.42, width: 0.14, height: 0.24 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_hallway" },
            },
          ],
        },
        {
          viewId: "view_school_hallway",
          spaceId: "space_school_hallway",
          label: "Main Hallway",
          backdropAssetId: "backdrop_school_hallway",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_school_hallway_center",
              label: "Hallway",
              role: "character_slot",
              x: 0.5,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_school_locker",
              label: "Student Locker",
              kind: "locker",
            },
            {
              stationId: "station_school_notice_board",
              label: "Exam & Ranking Board",
              kind: "notice_board",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_hallway_to_entrance",
              label: "Exit to Front Courtyard",
              bounds: { x: 0.02, y: 0.72, width: 0.18, height: 0.24 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_entrance" },
            },
            {
              hotspotId: "hotspot_hallway_to_library",
              label: "Enter Ridge Library",
              bounds: { x: 0.47, y: 0.41, width: 0.12, height: 0.22 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_library" },
            },
            {
              hotspotId: "hotspot_hallway_to_classroom",
              label: "Enter Senior Classroom",
              bounds: { x: 0.87, y: 0.22, width: 0.12, height: 0.66 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_classroom" },
            },
          ],
        },
        {
          viewId: "view_school_classroom",
          spaceId: "space_school_classroom",
          label: "Senior Classroom",
          backdropAssetId: "backdrop_school_classroom",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_school_classroom_front",
              label: "Front of Class",
              role: "character_slot",
              x: 0.5,
              y: 0.62,
            },
          ],
          stations: [
            {
              stationId: "station_school_seat",
              label: "Classroom Seat",
              kind: "classroom_seat",
              focusTargetId: "focus_school_desk",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_classroom_to_hallway",
              label: "Back to Hallway",
              bounds: { x: 0.86, y: 0.42, width: 0.12, height: 0.3 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_hallway" },
            },
            {
              hotspotId: "hotspot_classroom_to_desk",
              label: "Sit at Desk",
              bounds: { x: 0.42, y: 0.52, width: 0.24, height: 0.3 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_school_desk" },
            },
          ],
        },
        {
          viewId: "view_school_library",
          spaceId: "space_school_library",
          label: "Ridge Library",
          backdropAssetId: "backdrop_school_library",
          supportedModes: ["2d_vn", "2_5d"],
          anchors: [
            {
              anchorId: "anchor_school_library_table",
              label: "Study Table",
              role: "character_slot",
              x: 0.48,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_school_library_pc",
              label: "Library Public Terminal #2",
              kind: "computer_terminal",
              focusTargetId: "focus_school_library_pc",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_library_to_hallway",
              label: "Exit to Hallway",
              bounds: { x: 0.08, y: 0.38, width: 0.2, height: 0.4 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_hallway" },
            },
            {
              hotspotId: "hotspot_library_to_pc",
              label: "Sit at Library PC",
              bounds: { x: 0.79, y: 0.48, width: 0.19, height: 0.36 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_school_library_pc" },
            },
          ],
        },
      ],
      focusTargets: [
        {
          focusId: "focus_school_desk",
          label: "Classroom Seat",
          backdropAssetId: "backdrop_school_desk_focus",
          parentViewId: "view_school_classroom",
          stationId: "station_school_seat",
        },
        {
          focusId: "focus_school_library_pc",
          label: "Library Public Terminal",
          backdropAssetId: "backdrop_school_library_pc_focus",
          parentViewId: "view_school_library",
          stationId: "station_school_library_pc",
        },
      ],
    },
  ],
};
