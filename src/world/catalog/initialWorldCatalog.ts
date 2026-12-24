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
    label: "Home — Bedroom",
    accentHex: "#314659",
  },
  {
    assetId: "backdrop_home_desk_focus",
    kind: "backdrop",
    label: "Home — Bedroom Desk & PC",
    accentHex: "#2d3b54",
  },
  {
    assetId: "backdrop_home_hallway",
    kind: "backdrop",
    label: "Home — Front Hallway",
    accentHex: "#464258",
  },
  {
    assetId: "backdrop_neighborhood_street",
    kind: "backdrop",
    label: "Neighborhood — Residential Street",
    accentHex: "#38524b",
  },
  {
    assetId: "backdrop_neighborhood_corner_mart",
    kind: "backdrop",
    label: "Neighborhood — Corner Mart Interior",
    accentHex: "#2f5951",
  },
  {
    assetId: "backdrop_neighborhood_internet_cafe",
    kind: "backdrop",
    label: "Neighborhood — NetPulse Internet Café & PC Parts",
    accentHex: "#24344d",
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
    label: "Neighborhood — Corner Bus Stop",
    accentHex: "#4b523d",
  },
  {
    assetId: "backdrop_school_entrance",
    kind: "backdrop",
    label: "High School — Front Entrance",
    accentHex: "#59483d",
  },
  {
    assetId: "backdrop_school_hallway",
    kind: "backdrop",
    label: "High School — Main Hallway",
    accentHex: "#4c475c",
  },
  {
    assetId: "backdrop_school_classroom",
    kind: "backdrop",
    label: "High School — Senior Classroom",
    accentHex: "#3b4f5e",
  },
  {
    assetId: "backdrop_school_desk_focus",
    kind: "backdrop",
    label: "High School — Classroom Seat",
    accentHex: "#4a4354",
  },
  {
    assetId: "backdrop_school_library",
    kind: "backdrop",
    label: "High School — Campus Library",
    accentHex: "#4e3f35",
  },
  {
    assetId: "backdrop_school_library_pc_focus",
    kind: "backdrop",
    label: "High School — Library Public Terminal",
    accentHex: "#2c3d4f",
  },
] as const;

export const INITIAL_WORLD_CATALOG: WorldCatalog = {
  town: {
    townId: "town_hometown",
    displayName: "Hometown",
    defaultPlaceId: "place_home",
    districtIds: ["district_residential", "district_school"],
  },
  districts: [
    {
      districtId: "district_residential",
      townId: "town_hometown",
      displayName: "Residential District",
      placeIds: ["place_home", "place_neighborhood"],
    },
    {
      districtId: "district_school",
      townId: "town_hometown",
      displayName: "School District",
      placeIds: ["place_school"],
    },
  ],
  places: [
    {
      placeId: "place_home",
      districtId: "district_residential",
      displayName: "Home",
      summary: "Your family house and upstairs bedroom.",
      defaultMode: "2d_vn",
      defaultViewId: "view_home_bedroom",
      connectedPlaceIds: ["place_neighborhood"],
      spaces: [
        { spaceId: "space_home_bedroom", label: "Bedroom", indoor: true },
        { spaceId: "space_home_hallway", label: "Front Hallway", indoor: true },
      ],
      views: [
        {
          viewId: "view_home_bedroom",
          spaceId: "space_home_bedroom",
          label: "Bedroom",
          backdropAssetId: "backdrop_home_bedroom",
          supportedModes: ["2d_vn"],
          anchors: [
            {
              anchorId: "anchor_home_bedroom_center",
              label: "Bedroom Center",
              role: "character_slot",
              x: 0.5,
              y: 0.65,
            },
          ],
          stations: [
            {
              stationId: "station_home_desk",
              label: "Bedroom Desk",
              kind: "desk",
              focusTargetId: "focus_home_desk",
            },
            {
              stationId: "station_home_bed",
              label: "Bed",
              kind: "bed",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_home_to_desk",
              label: "Sit at Desk & PC",
              bounds: { x: 0.14, y: 0.42, width: 0.24, height: 0.3 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_home_desk" },
            },
            {
              hotspotId: "hotspot_home_to_hallway",
              label: "Go to Hallway",
              bounds: { x: 0.72, y: 0.34, width: 0.18, height: 0.44 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_home_hallway" },
            },
          ],
        },
        {
          viewId: "view_home_hallway",
          spaceId: "space_home_hallway",
          label: "Front Hallway",
          backdropAssetId: "backdrop_home_hallway",
          supportedModes: ["2d_vn"],
          anchors: [
            {
              anchorId: "anchor_home_hallway_center",
              label: "Hallway Center",
              role: "character_slot",
              x: 0.5,
              y: 0.65,
            },
          ],
          stations: [],
          hotspots: [
            {
              hotspotId: "hotspot_hallway_to_bedroom",
              label: "Back to Bedroom",
              bounds: { x: 0.1, y: 0.34, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_home_bedroom" },
            },
            {
              hotspotId: "hotspot_hallway_to_neighborhood",
              label: "Step Outside",
              bounds: { x: 0.66, y: 0.3, width: 0.22, height: 0.5 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_street",
                travelMinutes: 2,
              },
            },
          ],
        },
      ],
      focusTargets: [
        {
          focusId: "focus_home_desk",
          label: "Bedroom Desk & PC",
          backdropAssetId: "backdrop_home_desk_focus",
          parentViewId: "view_home_bedroom",
          stationId: "station_home_desk",
        },
      ],
    },
    {
      placeId: "place_neighborhood",
      districtId: "district_residential",
      displayName: "Neighborhood",
      summary: "Residential street with Corner Mart, NetPulse Internet Café, and Route 1 bus stop.",
      defaultMode: "2d_vn",
      defaultViewId: "view_neighborhood_street",
      connectedPlaceIds: ["place_home", "place_school"],
      spaces: [
        {
          spaceId: "space_neighborhood_street",
          label: "Residential Street",
          indoor: false,
        },
        {
          spaceId: "space_neighborhood_corner_mart",
          label: "Corner Mart Interior",
          indoor: true,
        },
        {
          spaceId: "space_neighborhood_internet_cafe",
          label: "NetPulse Internet Café & PC Parts",
          indoor: true,
        },
        {
          spaceId: "space_neighborhood_bus_stop",
          label: "Corner Bus Stop",
          indoor: false,
        },
      ],
      views: [
        {
          viewId: "view_neighborhood_street",
          spaceId: "space_neighborhood_street",
          label: "Residential Street",
          backdropAssetId: "backdrop_neighborhood_street",
          supportedModes: ["2d_vn"],
          anchors: [
            {
              anchorId: "anchor_neighborhood_street_center",
              label: "Sidewalk",
              role: "character_slot",
              x: 0.5,
              y: 0.68,
            },
          ],
          stations: [],
          hotspots: [
            {
              hotspotId: "hotspot_street_to_home",
              label: "Return Home",
              bounds: { x: 0.08, y: 0.36, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_home",
                viewId: "view_home_hallway",
                travelMinutes: 2,
              },
            },
            {
              hotspotId: "hotspot_street_to_internet_cafe",
              label: "Enter NetPulse Café & PC Parts",
              bounds: { x: 0.42, y: 0.2, width: 0.22, height: 0.2 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_internet_cafe" },
            },
            {
              hotspotId: "hotspot_street_to_bus_stop",
              label: "Walk to Bus Stop",
              bounds: { x: 0.36, y: 0.44, width: 0.2, height: 0.28 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_bus_stop" },
            },
            {
              hotspotId: "hotspot_street_to_corner_mart",
              label: "Enter Corner Mart",
              bounds: { x: 0.64, y: 0.34, width: 0.24, height: 0.36 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_corner_mart" },
            },
          ],
        },
        {
          viewId: "view_neighborhood_corner_mart",
          spaceId: "space_neighborhood_corner_mart",
          label: "Corner Mart",
          backdropAssetId: "backdrop_neighborhood_corner_mart",
          supportedModes: ["2d_vn"],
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
              label: "Exit to Street",
              bounds: { x: 0.08, y: 0.38, width: 0.18, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_street" },
            },
          ],
        },
        {
          viewId: "view_neighborhood_internet_cafe",
          spaceId: "space_neighborhood_internet_cafe",
          label: "NetPulse Café & PC Parts",
          backdropAssetId: "backdrop_neighborhood_internet_cafe",
          supportedModes: ["2d_vn"],
          anchors: [
            {
              anchorId: "anchor_internet_cafe_booth",
              label: "PC Booth #4",
              role: "character_slot",
              x: 0.5,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_internet_cafe_counter",
              label: "PC Parts Counter",
              kind: "shop_counter",
            },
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
              label: "Exit to Street",
              bounds: { x: 0.08, y: 0.38, width: 0.18, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_street" },
            },
            {
              hotspotId: "hotspot_internet_cafe_to_pc",
              label: "Sit at Public Booth #4",
              bounds: { x: 0.64, y: 0.42, width: 0.24, height: 0.32 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_internet_cafe_pc" },
            },
          ],
        },
        {
          viewId: "view_neighborhood_bus_stop",
          spaceId: "space_neighborhood_bus_stop",
          label: "Corner Bus Stop",
          backdropAssetId: "backdrop_neighborhood_bus_stop",
          supportedModes: ["2d_vn"],
          anchors: [
            {
              anchorId: "anchor_bus_stop_bench",
              label: "Bus Stop Bench",
              role: "character_slot",
              x: 0.48,
              y: 0.66,
            },
          ],
          stations: [
            {
              stationId: "station_neighborhood_bus_stop",
              label: "Corner Bus Stop",
              kind: "transit_stop",
            },
          ],
          hotspots: [
            {
              hotspotId: "hotspot_bus_stop_to_street",
              label: "Back to Street",
              bounds: { x: 0.1, y: 0.38, width: 0.2, height: 0.38 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_street" },
            },
            {
              hotspotId: "hotspot_bus_stop_to_school",
              label: "Walk to High School",
              bounds: { x: 0.68, y: 0.36, width: 0.22, height: 0.4 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_school",
                viewId: "view_school_entrance",
                travelMinutes: 10,
              },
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
      placeId: "place_school",
      districtId: "district_school",
      displayName: "High School",
      summary: "Local high school campus for senior year classes and library study.",
      defaultMode: "2d_vn",
      defaultViewId: "view_school_entrance",
      connectedPlaceIds: ["place_neighborhood"],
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
          label: "School Entrance",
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
          label: "Campus Library",
          indoor: true,
        },
      ],
      views: [
        {
          viewId: "view_school_entrance",
          spaceId: "space_school_entrance",
          label: "School Entrance",
          backdropAssetId: "backdrop_school_entrance",
          supportedModes: ["2d_vn"],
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
              label: "Walk to Neighborhood",
              bounds: { x: 0.08, y: 0.38, width: 0.2, height: 0.4 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_neighborhood",
                viewId: "view_neighborhood_street",
                travelMinutes: 15,
              },
            },
            {
              hotspotId: "hotspot_entrance_to_hallway",
              label: "Enter Main Hallway",
              bounds: { x: 0.42, y: 0.3, width: 0.24, height: 0.46 },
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
          supportedModes: ["2d_vn"],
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
              label: "Exit to Entrance",
              bounds: { x: 0.08, y: 0.36, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_entrance" },
            },
            {
              hotspotId: "hotspot_hallway_to_library",
              label: "Enter Campus Library",
              bounds: { x: 0.38, y: 0.34, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_library" },
            },
            {
              hotspotId: "hotspot_hallway_to_classroom",
              label: "Enter Senior Classroom",
              bounds: { x: 0.68, y: 0.32, width: 0.22, height: 0.46 },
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
          supportedModes: ["2d_vn"],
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
              bounds: { x: 0.08, y: 0.36, width: 0.2, height: 0.42 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_school_hallway" },
            },
            {
              hotspotId: "hotspot_classroom_to_desk",
              label: "Sit at Desk",
              bounds: { x: 0.42, y: 0.48, width: 0.24, height: 0.3 },
              cursorHint: "inspect",
              target: { kind: "focus", focusId: "focus_school_desk" },
            },
          ],
        },
        {
          viewId: "view_school_library",
          spaceId: "space_school_library",
          label: "Campus Library",
          backdropAssetId: "backdrop_school_library",
          supportedModes: ["2d_vn"],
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
              bounds: { x: 0.66, y: 0.44, width: 0.24, height: 0.32 },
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
