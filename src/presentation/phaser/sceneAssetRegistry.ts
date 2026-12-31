import alderBusStopAlbedo from "../../assets/images/alder_bus_stop_albedo_1798396748926.jpg";
import alderStreetAlbedo from "../../assets/images/alder_street_walk_albedo_1798396806606.jpg";
import alderbrookClassroomAlbedo from "../../assets/images/alderbrook_classroom_albedo_1798396806400.jpg";
import alderbrookLibraryAlbedo from "../../assets/images/alderbrook_library_albedo_1798396807743.jpg";
import alderbrookSchoolHallwayAlbedo from "../../assets/images/alderbrook_hallway_rich_albedo_1798479566684.jpg";
import bushAutumnShrubRgba from "../../assets/images/bush_autumn_shrub_rgba.png";
import cedarMarketAlbedo from "../../assets/images/cedar_market_albedo_1798396804234.jpg";
import cedarwayMotelRoomAlbedo from "../../assets/images/cedarway_motel_room_albedo_1798396741744.jpg";
import cedarwayMotelWalkwayAlbedo from "../../assets/images/cedarway_motel_walkway_albedo_1798396745117.jpg";
import fgAutumnMapleBoughRgba from "../../assets/images/fg_autumn_maple_bough_rgba.png";
import fgEvergreenCedarBoughRgba from "../../assets/images/fg_evergreen_cedar_bough_rgba.png";
import fgWroughtIronLampRgba from "../../assets/images/fg_wrought_iron_lamp_rgba.png";
import horizonCascadeRidgeRgba from "../../assets/images/horizon_cascade_ridge_rgba.png";
import lampCourtyardBollardRgba from "../../assets/images/lamp_courtyard_bollard_rgba.png";
import lanternCafeBoothAlbedo from "../../assets/images/lantern_cafe_booth_albedo_1798396749179.jpg";
import netpulseCafeAlbedo from "../../assets/images/netpulse_cafe_albedo_1798746473625.jpg";
import schoolCourtyardCleanRgba from "../../assets/images/school_courtyard_clean_rgba.png";
import treeAutumnMapleRgba from "../../assets/images/tree_autumn_maple_rgba.png";
import treeAutumnRussetRgba from "../../assets/images/tree_autumn_russet_rgba.png";
import treeEvergreenPineRgba from "../../assets/images/tree_evergreen_pine_rgba.png";
import type { ForegroundRgbaAssetId } from "../../world/sceneAtmosphere";
import type {
  DioramaHorizonAssetId,
  DioramaPropAssetId,
} from "../../world/sceneDiorama";

import type { AssetManifestEntry } from "./contracts";

/**
 * True 32-bit RGBA transparent foreground art assets with verified native alpha
 * and color-decontaminated edges (zero white-background cutout halos).
 */
export const FOREGROUND_RGBA_ASSETS: Readonly<
  Record<ForegroundRgbaAssetId, string>
> = {
  fg_wrought_iron_lamp: fgWroughtIronLampRgba,
  fg_autumn_maple_bough: fgAutumnMapleBoughRgba,
  fg_evergreen_cedar_bough: fgEvergreenCedarBoughRgba,
};

/**
 * True 32-bit RGBA far-horizon mountain and pine forest landscape plates
 * that seal the horizon behind courtyard flora with zero sky void.
 */
export const DIORAMA_HORIZON_RGBA_ASSETS: Readonly<
  Record<DioramaHorizonAssetId, string>
> = {
  horizon_cascade_ridge: horizonCascadeRidgeRgba,
};

/**
 * True 32-bit RGBA standalone multi-layer diorama assets (trees, pines, shrubs,
 * cast-iron courtyard bollard lamps, and foreground streetlamps/boughs).
 */
export const DIORAMA_PROP_RGBA_ASSETS: Readonly<
  Record<DioramaPropAssetId, string>
> = {
  tree_autumn_maple: treeAutumnMapleRgba,
  tree_evergreen_pine: treeEvergreenPineRgba,
  tree_autumn_russet: treeAutumnRussetRgba,
  bush_autumn_shrub: bushAutumnShrubRgba,
  lamp_courtyard_bollard: lampCourtyardBollardRgba,
  fg_wrought_iron_lamp: fgWroughtIronLampRgba,
  fg_autumn_maple_bough: fgAutumnMapleBoughRgba,
};

/**
 * Cohesive semi-realistic 2005 cinematic painterly de-lit neutral-albedo plates for Phaser 4.3 PBR-lite relighting.
 * Each scene pairs neutral-albedo art with OpenGL 2D normal maps, configurable height relief,
 * corner/cavity AO, semantic emissive masks, animated spritesheets, and Rapier2D scene props.
 */
export const PRODUCTION_SCENE_ASSETS: readonly AssetManifestEntry[] = [
  {
    assetId: "shell_home_bedroom_closed",
    kind: "backdrop",
    url: cedarwayMotelRoomAlbedo,
    label: "Cedarway Motel — Room 206 (De-lit Albedo)",
    accentHex: "#c2a27c",
  },
  {
    assetId: "shell_home_bedroom_open",
    kind: "backdrop",
    url: cedarwayMotelRoomAlbedo,
    label: "Cedarway Motel — Room 206 Door Cracked",
    accentHex: "#cca982",
  },
  {
    assetId: "backdrop_maple_bus_stop",
    kind: "backdrop",
    url: alderBusStopAlbedo,
    label: "Alder Ave. Transit Stop — Alderbrook (De-lit Albedo)",
    accentHex: "#7b9188",
  },
  {
    assetId: "backdrop_starlight_cafe",
    kind: "backdrop",
    url: lanternCafeBoothAlbedo,
    label: "Lantern & Steam Café — Window Booth (De-lit Albedo)",
    accentHex: "#c49c74",
  },
  {
    assetId: "shell_home_hallway_closed",
    kind: "backdrop",
    url: cedarwayMotelWalkwayAlbedo,
    label: "Cedarway Motel — 2nd Floor Walkway",
    accentHex: "#8d9aa0",
  },
  {
    assetId: "shell_home_hallway_open",
    kind: "backdrop",
    url: cedarwayMotelWalkwayAlbedo,
    label: "Cedarway Motel — 2nd Floor Walkway",
    accentHex: "#98a6ad",
  },
  {
    assetId: "backdrop_neighborhood_street",
    kind: "backdrop",
    url: alderStreetAlbedo,
    label: "Alder Avenue & Corner Shops (De-lit Albedo)",
    accentHex: "#9aa29d",
  },
  {
    assetId: "backdrop_neighborhood_corner_mart",
    kind: "backdrop",
    url: cedarMarketAlbedo,
    label: "Cedar Corner Market (De-lit Albedo)",
    accentHex: "#b8afa2",
  },
  {
    assetId: "backdrop_neighborhood_internet_cafe",
    kind: "backdrop",
    url: netpulseCafeAlbedo,
    label: "NetPulse Internet Café — Public Booth #4 (De-lit Albedo)",
    accentHex: "#3a566b",
  },
  {
    assetId: "backdrop_school_entrance",
    kind: "backdrop",
    url: schoolCourtyardCleanRgba,
    label: "Alderbrook High — Front Courtyard (Multi-Layer PBR Clean Plate)",
    accentHex: "#9b5c49",
  },
  {
    assetId: "backdrop_school_hallway",
    kind: "backdrop",
    url: alderbrookSchoolHallwayAlbedo,
    label: "Alderbrook High — Main Hallway (De-lit Albedo)",
    accentHex: "#b89f82",
  },
  {
    assetId: "backdrop_school_classroom",
    kind: "backdrop",
    url: alderbrookClassroomAlbedo,
    label: "Alderbrook High — Senior Classroom (De-lit Albedo)",
    accentHex: "#c4b69e",
  },
  {
    assetId: "backdrop_school_library",
    kind: "backdrop",
    url: alderbrookLibraryAlbedo,
    label: "Alderbrook High — Campus Library (De-lit Albedo)",
    accentHex: "#b89f82",
  },
];
