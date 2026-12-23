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
              label: "Inspect Desk & PC",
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
      summary: "Quiet residential street with the corner bus stop.",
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
              hotspotId: "hotspot_street_to_bus_stop",
              label: "Walk to Bus Stop",
              bounds: { x: 0.42, y: 0.4, width: 0.2, height: 0.32 },
              cursorHint: "travel",
              target: { kind: "view", viewId: "view_neighborhood_bus_stop" },
            },
            {
              hotspotId: "hotspot_street_to_school",
              label: "Walk to High School",
              bounds: { x: 0.72, y: 0.36, width: 0.2, height: 0.4 },
              cursorHint: "travel",
              target: {
                kind: "place",
                placeId: "place_school",
                viewId: "view_school_entrance",
                travelMinutes: 15,
              },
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
              label: "Head to High School",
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
      focusTargets: [],
    },
    {
      placeId: "place_school",
      districtId: "district_school",
      displayName: "High School",
      summary: "Local high school campus for senior year classes.",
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
      ],
      focusTargets: [
        {
          focusId: "focus_school_desk",
          label: "Classroom Seat",
          backdropAssetId: "backdrop_school_desk_focus",
          parentViewId: "view_school_classroom",
          stationId: "station_school_seat",
        },
      ],
    },
  ],
};
