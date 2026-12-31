import type { MutablePropsRegistryState } from "./mutableProps";
import type { WeatherCondition } from "./weatherEngine";

export type EmissiveProfile =
  | "none"
  | "bedroom_window"
  | "motel_room_104"
  | "maple_bus_stop"
  | "starlight_cafe"
  | "genkan_closed_glass"
  | "genkan_door_open"
  | "mart_coolers"
  | "classroom_windows"
  | "school_hallway"
  | "library_windows"
  | "street_lamps"
  | "school_courtyard";

export type ArchitecturalGeometryProfile =
  | "none"
  | "bedroom_single"
  | "motel_room_104"
  | "maple_bus_stop"
  | "starlight_cafe"
  | "genkan_hallway"
  | "neighborhood_street"
  | "corner_mart"
  | "school_hallway"
  | "school_classroom"
  | "school_library"
  | "school_courtyard";

export type PracticalEmitterKind =
  | "ceiling_dome"
  | "crt_screen"
  | "lamp_cone"
  | "clock_led"
  | "window_sunbeam"
  | "door_sunbeam";

export interface AuthoredLightFlicker {
  readonly mode: "none" | "fluorescent" | "crt_hum";
  readonly amplitude: number;
  readonly speedHz: number;
}

export interface AuthoredSceneLightDef {
  readonly lightId: string;
  readonly viewId: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly range: number;
  readonly colorHex: string;
  readonly baseIntensity: number;
  readonly isExterior: boolean;
  readonly activeAtNightOnly?: boolean;
  readonly controlledByPropId?: string;
  readonly activeStateTag?: string;
  readonly flicker?: AuthoredLightFlicker;
}

export interface CameraFocusPreset {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface ViewSceneProfile {
  readonly viewId: string;
  readonly shellAssetId: string;
  readonly indoor: boolean;
  readonly shellGeometryProfile: ArchitecturalGeometryProfile;
  readonly shellEmissiveProfile: EmissiveProfile;
  readonly shellNormalStrength: number;
  readonly shellAoStrength: number;
  readonly shellHeightBias: number;
  readonly camera: CameraFocusPreset;
}

export interface DayPhaseWeights {
  readonly dawn: number;
  readonly day: number;
  readonly sunset: number;
  readonly night: number;
}

export interface DayPhaseLightingState {
  readonly phase: "dawn" | "morning" | "afternoon" | "sunset" | "night";
  readonly phaseWeights: DayPhaseWeights;
  readonly sunDirection: readonly [number, number, number];
  readonly sunColorHex: string;
  readonly sunIntensity: number;
  readonly ambientSkyHex: string;
  readonly ambientGroundHex: string;
  readonly ambientIntensity: number;
  readonly windowEmissiveHex: string;
  readonly windowEmissiveIntensity: number;
  readonly artificialProminence: number;
}

export interface ResolvedSceneLight {
  readonly lightId: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly range: number;
  readonly colorHex: string;
  readonly intensity: number;
  readonly flicker: AuthoredLightFlicker | null;
}

export interface ResolvedPracticalEmitter {
  readonly emitterId: string;
  readonly kind: PracticalEmitterKind;
  readonly x: number;
  readonly y: number;
  readonly widthNorm: number;
  readonly heightNorm: number;
  readonly rotationRad: number;
  readonly colorHex: string;
  readonly intensity: number;
  readonly visible: boolean;
}

export interface ResolvedViewComposition {
  readonly viewId: string;
  readonly shellAssetId: string;
  readonly indoor: boolean;
  readonly shellGeometryProfile: ArchitecturalGeometryProfile;
  readonly shellEmissiveProfile: EmissiveProfile;
  readonly shellEmissiveColorHex: string;
  readonly shellEmissiveIntensity: number;
  readonly shellNormalStrength: number;
  readonly shellAoStrength: number;
  readonly shellHeightBias: number;
  readonly blindsClosed: boolean;
  readonly camera: CameraFocusPreset;
  readonly dayPhase: DayPhaseLightingState;
  readonly lights: readonly ResolvedSceneLight[];
  readonly emitters: readonly ResolvedPracticalEmitter[];
}

export const SCENE_VIEW_PROFILES: Readonly<Record<string, ViewSceneProfile>> = {
  view_home_bedroom: {
    viewId: "view_home_bedroom",
    shellAssetId: "shell_home_bedroom_closed",
    indoor: true,
    shellGeometryProfile: "motel_room_104",
    shellEmissiveProfile: "motel_room_104",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.58,
    shellHeightBias: 0.016,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  focus_home_desk: {
    viewId: "focus_home_desk",
    shellAssetId: "shell_home_bedroom_closed",
    indoor: true,
    shellGeometryProfile: "motel_room_104",
    shellEmissiveProfile: "motel_room_104",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.58,
    shellHeightBias: 0.016,
    camera: { x: 0.2, y: 0.54, zoom: 1.85 },
  },
  view_home_hallway: {
    viewId: "view_home_hallway",
    shellAssetId: "shell_home_hallway_closed",
    indoor: true,
    shellGeometryProfile: "genkan_hallway",
    shellEmissiveProfile: "genkan_closed_glass",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.64,
    shellHeightBias: 0.014,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_neighborhood_street: {
    viewId: "view_neighborhood_street",
    shellAssetId: "backdrop_neighborhood_street",
    indoor: false,
    shellGeometryProfile: "neighborhood_street",
    shellEmissiveProfile: "street_lamps",
    shellNormalStrength: 0.92,
    shellAoStrength: 0.54,
    shellHeightBias: 0.014,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_neighborhood_bus_stop: {
    viewId: "view_neighborhood_bus_stop",
    shellAssetId: "backdrop_maple_bus_stop",
    indoor: false,
    shellGeometryProfile: "maple_bus_stop",
    shellEmissiveProfile: "maple_bus_stop",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.56,
    shellHeightBias: 0.018,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_starlight_cafe: {
    viewId: "view_starlight_cafe",
    shellAssetId: "backdrop_starlight_cafe",
    indoor: true,
    shellGeometryProfile: "starlight_cafe",
    shellEmissiveProfile: "starlight_cafe",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.6,
    shellHeightBias: 0.018,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_neighborhood_corner_mart: {
    viewId: "view_neighborhood_corner_mart",
    shellAssetId: "backdrop_neighborhood_corner_mart",
    indoor: true,
    shellGeometryProfile: "corner_mart",
    shellEmissiveProfile: "mart_coolers",
    shellNormalStrength: 0.95,
    shellAoStrength: 0.58,
    shellHeightBias: 0.014,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_neighborhood_internet_cafe: {
    viewId: "view_neighborhood_internet_cafe",
    shellAssetId: "backdrop_neighborhood_internet_cafe",
    indoor: true,
    shellGeometryProfile: "corner_mart",
    shellEmissiveProfile: "mart_coolers",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.6,
    shellHeightBias: 0.016,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  focus_internet_cafe_pc: {
    viewId: "focus_internet_cafe_pc",
    shellAssetId: "backdrop_neighborhood_internet_cafe",
    indoor: true,
    shellGeometryProfile: "corner_mart",
    shellEmissiveProfile: "mart_coolers",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.62,
    shellHeightBias: 0.018,
    camera: { x: 0.72, y: 0.58, zoom: 1.95 },
  },
  view_school_entrance: {
    viewId: "view_school_entrance",
    shellAssetId: "backdrop_school_entrance",
    indoor: false,
    shellGeometryProfile: "school_courtyard",
    shellEmissiveProfile: "school_courtyard",
    shellNormalStrength: 1.05,
    shellAoStrength: 0.6,
    shellHeightBias: 0.018,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_school_hallway: {
    viewId: "view_school_hallway",
    shellAssetId: "backdrop_school_hallway",
    indoor: true,
    shellGeometryProfile: "school_hallway",
    shellEmissiveProfile: "school_hallway",
    shellNormalStrength: 1.12,
    shellAoStrength: 0.66,
    shellHeightBias: 0.018,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  view_school_classroom: {
    viewId: "view_school_classroom",
    shellAssetId: "backdrop_school_classroom",
    indoor: true,
    shellGeometryProfile: "school_classroom",
    shellEmissiveProfile: "classroom_windows",
    shellNormalStrength: 0.95,
    shellAoStrength: 0.56,
    shellHeightBias: 0.014,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  focus_school_desk: {
    viewId: "focus_school_desk",
    shellAssetId: "backdrop_school_classroom",
    indoor: true,
    shellGeometryProfile: "school_classroom",
    shellEmissiveProfile: "classroom_windows",
    shellNormalStrength: 0.95,
    shellAoStrength: 0.58,
    shellHeightBias: 0.016,
    camera: { x: 0.31, y: 0.78, zoom: 1.78 },
  },
  view_school_library: {
    viewId: "view_school_library",
    shellAssetId: "backdrop_school_library",
    indoor: true,
    shellGeometryProfile: "school_library",
    shellEmissiveProfile: "library_windows",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.6,
    shellHeightBias: 0.014,
    camera: { x: 0.5, y: 0.5, zoom: 1.0 },
  },
  focus_school_library_pc: {
    viewId: "focus_school_library_pc",
    shellAssetId: "backdrop_school_library",
    indoor: true,
    shellGeometryProfile: "school_library",
    shellEmissiveProfile: "library_windows",
    shellNormalStrength: 1.0,
    shellAoStrength: 0.62,
    shellHeightBias: 0.016,
    camera: { x: 0.88, y: 0.58, zoom: 2.05 },
  },
};

export const AUTHORED_SCENE_LIGHTS: readonly AuthoredSceneLightDef[] = [
  // Cedarway Motel — Room 206
  {
    lightId: "light_bedroom_desk_lamp",
    viewId: "view_home_bedroom",
    label: "Motel Desk Lamp Warm Pool",
    x: 0.09,
    y: 0.5,
    z: -1.15,
    range: 11,
    colorHex: "#ffae4e",
    baseIntensity: 1.62,
    isExterior: false,
    controlledByPropId: "prop_home_desk_lamp",
    activeStateTag: "on",
  },
  {
    lightId: "light_bedroom_crt_glow",
    viewId: "view_home_bedroom",
    label: "Orion CRT Monitor Phosphor Glow",
    x: 0.205,
    y: 0.515,
    z: -1.0,
    range: 7.4,
    colorHex: "#5ac2ff",
    baseIntensity: 0.92,
    isExterior: false,
    controlledByPropId: "prop_home_desk_pc",
    activeStateTag: "powered_on",
    flicker: { mode: "crt_hum", amplitude: 0.03, speedHz: 11 },
  },
  {
    lightId: "light_bedroom_ceiling",
    viewId: "view_home_bedroom",
    label: "Motel Ceiling Light",
    x: 0.5,
    y: 0.08,
    z: -2.4,
    range: 26,
    colorHex: "#ffe3b0",
    baseIntensity: 1.7,
    isExterior: false,
    controlledByPropId: "prop_home_ceiling_light",
    activeStateTag: "on",
  },
  {
    lightId: "light_bedroom_window_spill",
    viewId: "view_home_bedroom",
    label: "Motel Window Daylight & Night Spill",
    x: 0.48,
    y: 0.36,
    z: -1.85,
    range: 20,
    colorHex: "#9ec4ff",
    baseIntensity: 1.35,
    isExterior: true,
  },
  {
    lightId: "light_bedroom_hallway_spill",
    viewId: "view_home_bedroom",
    label: "Open Room 206 Door Walkway Spill",
    x: 0.95,
    y: 0.52,
    z: -1.65,
    range: 13,
    colorHex: "#ffdfb0",
    baseIntensity: 1.38,
    isExterior: false,
    controlledByPropId: "prop_home_bedroom_door",
    activeStateTag: "open",
  },
  // Alder Ave. Transit Stop
  {
    lightId: "light_bus_shelter_overhead",
    viewId: "view_neighborhood_bus_stop",
    label: "Hillside Iron Streetlamp",
    x: 0.635,
    y: 0.41,
    z: -1.6,
    range: 17,
    colorHex: "#ffbe6b",
    baseIntensity: 1.55,
    isExterior: false,
    activeAtNightOnly: true,
  },
  {
    lightId: "light_bus_headlights",
    viewId: "view_neighborhood_bus_stop",
    label: "Downhill Streetlamp & Storefront Glow",
    x: 0.92,
    y: 0.42,
    z: -1.5,
    range: 16,
    colorHex: "#ffcf86",
    baseIntensity: 1.35,
    isExterior: false,
    activeAtNightOnly: true,
  },
  // Lantern & Steam Café Booth
  {
    lightId: "light_cafe_candle",
    viewId: "view_starlight_cafe",
    label: "Tabletop Votive Candle",
    x: 0.217,
    y: 0.795,
    z: -1.0,
    range: 13.5,
    colorHex: "#ffac4c",
    baseIntensity: 1.65,
    isExterior: false,
    flicker: { mode: "crt_hum", amplitude: 0.08, speedHz: 4.5 },
  },
  {
    lightId: "light_cafe_pendants",
    viewId: "view_starlight_cafe",
    label: "Warm Café Pendant Lamps",
    x: 0.48,
    y: 0.18,
    z: -2.2,
    range: 22,
    colorHex: "#ffd898",
    baseIntensity: 1.32,
    isExterior: false,
  },
  {
    lightId: "light_cafe_window_cool",
    viewId: "view_starlight_cafe",
    label: "Mullioned Street Window Spill",
    x: 0.82,
    y: 0.44,
    z: -1.9,
    range: 20,
    colorHex: "#92b8f0",
    baseIntensity: 1.25,
    isExterior: true,
  },

  // NetPulse Internet Café
  {
    lightId: "light_netpulse_neon_sign",
    viewId: "view_neighborhood_internet_cafe",
    label: "NetPulse Teal Sign Glow",
    x: 0.5,
    y: 0.16,
    z: -2.0,
    range: 18,
    colorHex: "#5ce1e6",
    baseIntensity: 1.28,
    isExterior: false,
    flicker: { mode: "fluorescent", amplitude: 0.04, speedHz: 6.0 },
  },
  {
    lightId: "light_netpulse_booth_crt",
    viewId: "view_neighborhood_internet_cafe",
    label: "Booth #4 CRT Phosphor Glow",
    x: 0.72,
    y: 0.56,
    z: -1.1,
    range: 11,
    colorHex: "#6ec8ff",
    baseIntensity: 1.48,
    isExterior: false,
    flicker: { mode: "crt_hum", amplitude: 0.05, speedHz: 5.5 },
  },
  {
    lightId: "light_netpulse_counter_warm",
    viewId: "view_neighborhood_internet_cafe",
    label: "Front Counter Warm Lamp",
    x: 0.24,
    y: 0.36,
    z: -1.8,
    range: 15,
    colorHex: "#ffd194",
    baseIntensity: 1.18,
    isExterior: false,
  },

  // Cedarway Motel 2nd-Floor Walkway
  {
    lightId: "light_hallway_ceiling",
    viewId: "view_home_hallway",
    label: "Motel Walkway Bulkhead Light",
    x: 0.49,
    y: 0.18,
    z: -2.35,
    range: 24,
    colorHex: "#ffe4b5",
    baseIntensity: 1.75,
    isExterior: false,
    controlledByPropId: "prop_home_hallway_light",
    activeStateTag: "on",
  },
  {
    lightId: "light_hallway_door_spill",
    viewId: "view_home_hallway",
    label: "Motel Walkway Exterior Daylight",
    x: 0.78,
    y: 0.34,
    z: -1.85,
    range: 20,
    colorHex: "#ffd99c",
    baseIntensity: 1.85,
    isExterior: true,
    controlledByPropId: "prop_home_front_door",
    activeStateTag: "open",
  },

  // Neighborhood Street (Alder Avenue cast-iron streetlamp at left curb)
  {
    lightId: "light_street_pole_lamp",
    viewId: "view_neighborhood_street",
    label: "Alder Ave. Cast-Iron Streetlamp",
    x: 0.314,
    y: 0.418,
    z: -1.8,
    range: 14,
    colorHex: "#ffbe68",
    baseIntensity: 1.45,
    isExterior: false,
    activeAtNightOnly: true,
  },
  {
    lightId: "light_street_mart_sign",
    viewId: "view_neighborhood_street",
    label: "Corner Mart Storefront Glow",
    x: 0.73,
    y: 0.56,
    z: -2.0,
    range: 15,
    colorHex: "#ffd18a",
    baseIntensity: 1.45,
    isExterior: false,
    activeAtNightOnly: true,
  },
  {
    lightId: "light_street_bus_shelter",
    viewId: "view_neighborhood_street",
    label: "Bus Stop Shelter Light",
    x: 0.9,
    y: 0.46,
    z: -1.6,
    range: 10,
    colorHex: "#cde8ff",
    baseIntensity: 0.95,
    isExterior: false,
    activeAtNightOnly: true,
  },

  // Corner Mart Interior
  {
    lightId: "light_mart_fluorescent",
    viewId: "view_neighborhood_corner_mart",
    label: "Corner Mart Overhead Fluorescents",
    x: 0.48,
    y: 0.14,
    z: -2.8,
    range: 25,
    colorHex: "#eef7ff",
    baseIntensity: 1.45,
    isExterior: false,
    flicker: { mode: "fluorescent", amplitude: 0.025, speedHz: 18 },
  },
  {
    lightId: "light_mart_coolers",
    viewId: "view_neighborhood_corner_mart",
    label: "Drink Cooler Glow",
    x: 0.91,
    y: 0.54,
    z: -1.8,
    range: 13,
    colorHex: "#ccefff",
    baseIntensity: 1.25,
    isExterior: false,
  },
  {
    lightId: "light_mart_door_spill",
    viewId: "view_neighborhood_corner_mart",
    label: "Storefront Exterior Daylight Spill",
    x: 0.51,
    y: 0.45,
    z: -2.0,
    range: 18,
    colorHex: "#ffe0a8",
    baseIntensity: 1.15,
    isExterior: true,
  },

  // Alderbrook High — Front Courtyard Entrance Lanterns
  {
    lightId: "light_school_entrance_left",
    viewId: "view_school_entrance",
    label: "Courtyard Entry Lantern Left",
    x: 0.448,
    y: 0.495,
    z: -1.6,
    range: 14,
    colorHex: "#ffcb82",
    baseIntensity: 1.35,
    isExterior: false,
    activeAtNightOnly: true,
  },
  {
    lightId: "light_school_entrance_right",
    viewId: "view_school_entrance",
    label: "Courtyard Entry Lantern Right",
    x: 0.556,
    y: 0.495,
    z: -1.6,
    range: 14,
    colorHex: "#ffcb82",
    baseIntensity: 1.35,
    isExterior: false,
    activeAtNightOnly: true,
  },

  // Alderbrook High — Main Hallway (directional clerestory daylight, ceiling troffers & warm Library doorway spill)
  {
    lightId: "light_school_hallway_windows",
    viewId: "view_school_hallway",
    label: "Hallway Clerestory Window Daylight",
    x: 0.27,
    y: 0.26,
    z: -2.2,
    range: 22,
    colorHex: "#ffe3b0",
    baseIntensity: 1.55,
    isExterior: true,
  },
  {
    lightId: "light_school_hallway_fluorescent_front",
    viewId: "view_school_hallway",
    label: "Hallway Front Ceiling Troffer",
    x: 0.522,
    y: 0.095,
    z: -2.5,
    range: 22,
    colorHex: "#eff5ff",
    baseIntensity: 1.28,
    isExterior: false,
    flicker: { mode: "fluorescent", amplitude: 0.018, speedHz: 18 },
  },
  {
    lightId: "light_school_hallway_fluorescent_mid",
    viewId: "view_school_hallway",
    label: "Hallway Mid Ceiling Troffer",
    x: 0.525,
    y: 0.232,
    z: -2.4,
    range: 19,
    colorHex: "#edf4ff",
    baseIntensity: 1.08,
    isExterior: false,
    flicker: { mode: "fluorescent", amplitude: 0.015, speedHz: 17 },
  },
  {
    lightId: "light_school_hallway_library_spill",
    viewId: "view_school_hallway",
    label: "Ridge Library Glazed Doorway Spill",
    x: 0.531,
    y: 0.495,
    z: -1.6,
    range: 16,
    colorHex: "#ffc978",
    baseIntensity: 1.38,
    isExterior: false,
  },

  // Senior High School Classroom
  {
    lightId: "light_classroom_window",
    viewId: "view_school_classroom",
    label: "Classroom Tall Window Sun/Moon",
    x: 0.22,
    y: 0.36,
    z: -2.4,
    range: 22,
    colorHex: "#ffe2aa",
    baseIntensity: 1.45,
    isExterior: true,
  },
  {
    lightId: "light_classroom_fluorescent",
    viewId: "view_school_classroom",
    label: "Classroom Ceiling Fluorescents",
    x: 0.58,
    y: 0.16,
    z: -2.6,
    range: 25,
    colorHex: "#f0f6ff",
    baseIntensity: 1.15,
    isExterior: false,
    flicker: { mode: "fluorescent", amplitude: 0.02, speedHz: 18 },
  },

  // Campus Library Study Hall
  {
    lightId: "light_library_ceiling",
    viewId: "view_school_library",
    label: "Library Overhead Domes",
    x: 0.5,
    y: 0.1,
    z: -2.5,
    range: 24,
    colorHex: "#ffe5b8",
    baseIntensity: 1.35,
    isExterior: false,
  },
  {
    lightId: "light_library_banker_lamps",
    viewId: "view_school_library",
    label: "Green Banker Reading Lamps",
    x: 0.5,
    y: 0.52,
    z: -1.2,
    range: 14,
    colorHex: "#ffbe64",
    baseIntensity: 1.45,
    isExterior: false,
  },
  {
    lightId: "light_library_crt_glow",
    viewId: "view_school_library",
    label: "Library Public CRT Terminal Glow",
    x: 0.9,
    y: 0.56,
    z: -1.0,
    range: 8.5,
    colorHex: "#4fb8ff",
    baseIntensity: 1.05,
    isExterior: false,
    flicker: { mode: "crt_hum", amplitude: 0.032, speedHz: 11 },
  },
  {
    lightId: "light_library_window_spill",
    viewId: "view_school_library",
    label: "Library Tall Window Sun/Moon Spill",
    x: 0.74,
    y: 0.34,
    z: -2.0,
    range: 19,
    colorHex: "#ffd998",
    baseIntensity: 1.35,
    isExterior: true,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function parseHex(hex: string): readonly [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16) || 0,
    Number.parseInt(clean.slice(2, 4), 16) || 0,
    Number.parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(lerp(r1, r2, t))}${toHex(lerp(g1, g2, t))}${toHex(lerp(b1, b2, t))}`;
}

/**
 * Pure deterministic 24-hour lighting interpolator.
 * Drives Phaser 4.3 LightsManager ambient tint, sun/moon cone lighting, and sky/window glow
 * directly from simulation minuteOfDay + weather + blinds state.
 */
function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Pure continuous 24-hour phase blend weights (dawn + day + sunset + night === 1)
 * with smoothstep transitions so lighting, ambient tints, lamps, and post-processing
 * never jump harshly across hour boundaries.
 */
export function evaluateDayPhaseWeights(minuteOfDay: number): DayPhaseWeights {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = m / 60;

  if (hour < 4.5 || hour >= 20.0) {
    return { dawn: 0, day: 0, sunset: 0, night: 1 };
  }
  if (hour < 6.0) {
    const t = smoothstep01((hour - 4.5) / 1.5);
    return { dawn: t, day: 0, sunset: 0, night: 1 - t };
  }
  if (hour < 8.25) {
    const t = smoothstep01((hour - 6.0) / 2.25);
    return { dawn: 1 - t, day: t, sunset: 0, night: 0 };
  }
  if (hour < 15.75) {
    return { dawn: 0, day: 1, sunset: 0, night: 0 };
  }
  if (hour < 17.65) {
    const t = smoothstep01((hour - 15.75) / 1.9);
    return { dawn: 0, day: 1 - t, sunset: t, night: 0 };
  }
  const t = smoothstep01((hour - 17.65) / 2.35);
  return { dawn: 0, day: 0, sunset: 1 - t, night: t };
}

interface DayPhaseKeyframe {
  readonly hour: number;
  readonly sunColorHex: string;
  readonly sunIntensity: number;
  readonly ambientSkyHex: string;
  readonly ambientGroundHex: string;
  readonly ambientIntensity: number;
  readonly windowEmissiveHex: string;
  readonly windowEmissiveIntensity: number;
  readonly artificialProminence: number;
  readonly sunX: number;
  readonly sunY: number;
}

const DAY_PHASE_KEYFRAMES: readonly DayPhaseKeyframe[] = [
  {
    hour: 0.0,
    sunColorHex: "#6286d4",
    sunIntensity: 0.24,
    ambientSkyHex: "#24355e",
    ambientGroundHex: "#151b30",
    ambientIntensity: 0.21,
    windowEmissiveHex: "#1b2c58",
    windowEmissiveIntensity: 0.08,
    artificialProminence: 1.0,
    sunX: -0.68,
    sunY: -0.46,
  },
  {
    hour: 4.5,
    sunColorHex: "#6882c8",
    sunIntensity: 0.26,
    ambientSkyHex: "#283964",
    ambientGroundHex: "#181d32",
    ambientIntensity: 0.21,
    windowEmissiveHex: "#223462",
    windowEmissiveIntensity: 0.12,
    artificialProminence: 0.98,
    sunX: -0.82,
    sunY: -0.34,
  },
  {
    hour: 6.0,
    sunColorHex: "#ff9b5e",
    sunIntensity: 0.78,
    ambientSkyHex: "#54648c",
    ambientGroundHex: "#342a3a",
    ambientIntensity: 0.28,
    windowEmissiveHex: "#ffa468",
    windowEmissiveIntensity: 0.6,
    artificialProminence: 0.74,
    sunX: -0.88,
    sunY: -0.28,
  },
  {
    hour: 8.25,
    sunColorHex: "#ffefd0",
    sunIntensity: 1.22,
    ambientSkyHex: "#9ec4eb",
    ambientGroundHex: "#5e4b3a",
    ambientIntensity: 0.4,
    windowEmissiveHex: "#d8ecff",
    windowEmissiveIntensity: 0.58,
    artificialProminence: 0.38,
    sunX: -0.72,
    sunY: -0.48,
  },
  {
    hour: 12.25,
    sunColorHex: "#fff2d8",
    sunIntensity: 1.3,
    ambientSkyHex: "#b2d0ee",
    ambientGroundHex: "#624e3d",
    ambientIntensity: 0.43,
    windowEmissiveHex: "#e6f2ff",
    windowEmissiveIntensity: 0.58,
    artificialProminence: 0.32,
    sunX: -0.6,
    sunY: -0.58,
  },
  {
    hour: 15.75,
    sunColorHex: "#ffdfb0",
    sunIntensity: 1.28,
    ambientSkyHex: "#bed2e8",
    ambientGroundHex: "#644c3a",
    ambientIntensity: 0.41,
    windowEmissiveHex: "#fae4be",
    windowEmissiveIntensity: 0.62,
    artificialProminence: 0.38,
    sunX: -0.58,
    sunY: -0.52,
  },
  {
    hour: 17.65,
    sunColorHex: "#ff863b",
    sunIntensity: 1.32,
    ambientSkyHex: "#7c5c7e",
    ambientGroundHex: "#4b2a26",
    ambientIntensity: 0.28,
    windowEmissiveHex: "#ff8a3c",
    windowEmissiveIntensity: 0.88,
    artificialProminence: 0.78,
    sunX: -0.86,
    sunY: -0.26,
  },
  {
    hour: 19.0,
    sunColorHex: "#8c6b98",
    sunIntensity: 0.56,
    ambientSkyHex: "#363b64",
    ambientGroundHex: "#1c1b2e",
    ambientIntensity: 0.21,
    windowEmissiveHex: "#4a4e7c",
    windowEmissiveIntensity: 0.38,
    artificialProminence: 0.94,
    sunX: -0.8,
    sunY: -0.34,
  },
  {
    hour: 20.1,
    sunColorHex: "#6286d4",
    sunIntensity: 0.24,
    ambientSkyHex: "#24355e",
    ambientGroundHex: "#151b30",
    ambientIntensity: 0.21,
    windowEmissiveHex: "#1b2c58",
    windowEmissiveIntensity: 0.08,
    artificialProminence: 1.0,
    sunX: -0.68,
    sunY: -0.46,
  },
  {
    hour: 24.0,
    sunColorHex: "#6286d4",
    sunIntensity: 0.24,
    ambientSkyHex: "#24355e",
    ambientGroundHex: "#151b30",
    ambientIntensity: 0.21,
    windowEmissiveHex: "#1b2c58",
    windowEmissiveIntensity: 0.08,
    artificialProminence: 1.0,
    sunX: -0.68,
    sunY: -0.46,
  },
];

export function evaluateDayPhaseLighting(
  minuteOfDay: number,
  weather: WeatherCondition,
  blindsClosed = false,
): DayPhaseLightingState {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = m / 60;
  const phaseWeights = evaluateDayPhaseWeights(m);

  let phase: DayPhaseLightingState["phase"];
  if (hour >= 5 && hour < 6.75) {
    phase = "dawn";
  } else if (hour >= 6.75 && hour < 12) {
    phase = "morning";
  } else if (hour >= 12 && hour < 16.5) {
    phase = "afternoon";
  } else if (hour >= 16.5 && hour < 20) {
    phase = "sunset";
  } else {
    phase = "night";
  }

  let kfA = DAY_PHASE_KEYFRAMES[0];
  let kfB = DAY_PHASE_KEYFRAMES[DAY_PHASE_KEYFRAMES.length - 1];
  for (let i = 0; i < DAY_PHASE_KEYFRAMES.length - 1; i += 1) {
    const a = DAY_PHASE_KEYFRAMES[i];
    const b = DAY_PHASE_KEYFRAMES[i + 1];
    if (hour >= a.hour && hour <= b.hour) {
      kfA = a;
      kfB = b;
      break;
    }
  }
  const span = Math.max(0.0001, kfB.hour - kfA.hour);
  const t = smoothstep01((hour - kfA.hour) / span);

  let sunColorHex = lerpHex(kfA.sunColorHex, kfB.sunColorHex, t);
  let sunIntensity = lerp(kfA.sunIntensity, kfB.sunIntensity, t);
  let ambientSkyHex = lerpHex(kfA.ambientSkyHex, kfB.ambientSkyHex, t);
  const ambientGroundHex = lerpHex(kfA.ambientGroundHex, kfB.ambientGroundHex, t);
  let ambientIntensity = lerp(kfA.ambientIntensity, kfB.ambientIntensity, t);
  let windowEmissiveHex = lerpHex(kfA.windowEmissiveHex, kfB.windowEmissiveHex, t);
  let windowEmissiveIntensity = lerp(
    kfA.windowEmissiveIntensity,
    kfB.windowEmissiveIntensity,
    t,
  );
  let artificialProminence = lerp(
    kfA.artificialProminence,
    kfB.artificialProminence,
    t,
  );
  const sunX = lerp(kfA.sunX, kfB.sunX, t);
  const sunY = lerp(kfA.sunY, kfB.sunY, t);

  if (weather === "overcast") {
    sunIntensity *= 0.68;
    ambientIntensity *= 0.92;
    windowEmissiveIntensity *= 0.8;
    sunColorHex = lerpHex(sunColorHex, "#c6cfd8", 0.25);
  } else if (weather === "light_rain") {
    sunIntensity *= 0.52;
    ambientIntensity *= 0.82;
    ambientSkyHex = lerpHex(ambientSkyHex, "#44546d", 0.45);
    windowEmissiveHex = lerpHex(windowEmissiveHex, "#4e617c", 0.48);
    windowEmissiveIntensity *= 0.72;
    artificialProminence = Math.min(1, artificialProminence + 0.24);
  }

  if (blindsClosed) {
    sunIntensity *= 0.16;
    ambientIntensity *= 0.55;
    windowEmissiveIntensity *= 0.15;
    artificialProminence = Math.min(1, artificialProminence + 0.45);
  }

  return {
    phase,
    phaseWeights,
    sunDirection: [sunX, sunY, 0.52],
    sunColorHex,
    sunIntensity,
    ambientSkyHex,
    ambientGroundHex,
    ambientIntensity,
    windowEmissiveHex,
    windowEmissiveIntensity,
    artificialProminence,
  };
}

/**
 * Resolves a view's canonical Phaser 4.3 single-plate relighting composition:
 * - Cohesive single-image neutral-albedo plates (with camera-locked closed/open door swaps)
 * - OpenGL 2D architectural surface-normal + specular + exterior sky/window mask profile
 * - Dynamic 24-hour sun/moon + interior practical Phaser 4.3 lights & GPU cone spotlights
 * - Independent additive fixture glow emitters & feathered volumetric window/door sunbeams
 */
export function resolveViewLayerComposition(params: {
  readonly viewId: string;
  readonly minuteOfDay: number;
  readonly weather: WeatherCondition;
  readonly mutableProps: MutablePropsRegistryState;
}): ResolvedViewComposition {
  const profile =
    SCENE_VIEW_PROFILES[params.viewId] ?? SCENE_VIEW_PROFILES.view_home_bedroom;

  const lightSourceViewId =
    params.viewId === "focus_home_desk"
      ? "view_home_bedroom"
      : params.viewId === "focus_school_library_pc"
        ? "view_school_library"
        : params.viewId === "focus_internet_cafe_pc"
          ? "view_neighborhood_internet_cafe"
          : params.viewId === "focus_school_desk"
            ? "view_school_classroom"
            : params.viewId;

  const blindsState = params.mutableProps.propsById.prop_home_blinds?.stateTag;
  const blindsClosed =
    lightSourceViewId === "view_home_bedroom" && blindsState === "closed";

  const bedroomDoorOpen =
    lightSourceViewId === "view_home_bedroom" &&
    params.mutableProps.propsById.prop_home_bedroom_door?.stateTag === "open";

  const frontDoorOpen =
    params.viewId === "view_home_hallway" &&
    params.mutableProps.propsById.prop_home_front_door?.stateTag === "open";

  // Closed Genkan entryway dims exterior sunlight until the front door swings open
  const exteriorBlocked =
    blindsClosed || (params.viewId === "view_home_hallway" && !frontDoorOpen);

  const dayPhase = evaluateDayPhaseLighting(
    params.minuteOfDay,
    params.weather,
    exteriorBlocked,
  );

  const resolvedShellAssetId =
    params.viewId === "view_home_hallway"
      ? frontDoorOpen
        ? "shell_home_hallway_open"
        : "shell_home_hallway_closed"
      : lightSourceViewId === "view_home_bedroom"
        ? bedroomDoorOpen
          ? "shell_home_bedroom_open"
          : "shell_home_bedroom_closed"
        : profile.shellAssetId;

  const resolvedShellEmissiveProfile: EmissiveProfile =
    params.viewId === "view_home_hallway"
      ? frontDoorOpen
        ? "genkan_door_open"
        : "genkan_closed_glass"
      : profile.shellEmissiveProfile;

  const viewLights = AUTHORED_SCENE_LIGHTS.filter(
    (l) => l.viewId === lightSourceViewId,
  );

  const resolvedLights: ResolvedSceneLight[] = viewLights.map((light) => {
    let active = true;
    if (light.controlledByPropId) {
      const propState =
        params.mutableProps.propsById[light.controlledByPropId]?.stateTag;
      active = propState === (light.activeStateTag ?? "on");
    }

    const pw = dayPhase.phaseWeights;
    const smoothNightLampMul = Math.min(
      1,
      pw.night * 1.0 + pw.sunset * 0.64 + pw.dawn * 0.46,
    );

    if (light.activeAtNightOnly && smoothNightLampMul <= 0.01) {
      active = false;
    }

    let intensity = active ? light.baseIntensity : 0;
    let colorHex = light.colorHex;

    if (active) {
      if (light.isExterior) {
        intensity *= dayPhase.sunIntensity;
        colorHex = dayPhase.sunColorHex;
      } else if (light.activeAtNightOnly) {
        intensity *= smoothNightLampMul;
      } else {
        intensity *= 0.42 + 0.58 * dayPhase.artificialProminence;
      }
    }

    return {
      lightId: light.lightId,
      x: light.x,
      y: light.y,
      z: light.z,
      range: light.range,
      colorHex,
      intensity: Math.max(0, intensity),
      flicker: light.flicker ?? null,
    };
  });

  // Independent practical fixture glow decals & feathered sunbeams per scene
  const emitters: ResolvedPracticalEmitter[] = [];
  if (lightSourceViewId === "view_home_bedroom") {
    const ceilingOn =
      params.mutableProps.propsById.prop_home_ceiling_light?.stateTag === "on";
    const lampOn =
      params.mutableProps.propsById.prop_home_desk_lamp?.stateTag === "on";
    const crtOn =
      params.mutableProps.propsById.prop_home_desk_pc?.stateTag !==
      "powered_off";

    emitters.push(
      {
        emitterId: "emitter_bedroom_ceiling_dome",
        kind: "ceiling_dome",
        x: 0.5,
        y: 0.05,
        widthNorm: 0.14,
        heightNorm: 0.11,
        rotationRad: 0,
        colorHex: "#ffdf9e",
        intensity: ceilingOn ? 0.78 : 0,
        visible: ceilingOn,
      },
      {
        emitterId: "emitter_bedroom_crt_screen",
        kind: "crt_screen",
        x: 0.205,
        y: 0.515,
        widthNorm: 0.068,
        heightNorm: 0.105,
        rotationRad: 0,
        colorHex: "#62c2ff",
        intensity: crtOn ? 0.22 + 0.16 * dayPhase.artificialProminence : 0,
        visible: crtOn,
      },
      {
        emitterId: "emitter_bedroom_lamp_cone",
        kind: "lamp_cone",
        x: 0.095,
        y: 0.555,
        widthNorm: 0.16,
        heightNorm: 0.22,
        rotationRad: -0.18,
        colorHex: "#ffb65c",
        intensity: lampOn ? 0.38 + 0.28 * dayPhase.artificialProminence : 0,
        visible: lampOn,
      },
      {
        emitterId: "emitter_bedroom_window_sunbeam",
        kind: "window_sunbeam",
        x: 0.48,
        y: 0.52,
        widthNorm: 0.4,
        heightNorm: 0.52,
        rotationRad: 0.04,
        colorHex:
          dayPhase.phase === "night" ? "#6d98eb" : dayPhase.sunColorHex,
        intensity: blindsClosed
          ? 0
          : dayPhase.phase === "sunset"
            ? 0.32
            : dayPhase.phase === "night"
              ? 0.1
              : 0.2 * Math.min(1, dayPhase.sunIntensity),
        visible: !blindsClosed && dayPhase.sunIntensity > 0.15,
      },
    );
  } else if (lightSourceViewId === "view_neighborhood_bus_stop") {
    const lampsActive =
      dayPhase.phase === "night" ||
      dayPhase.phase === "sunset" ||
      dayPhase.phase === "dawn";
    emitters.push(
      {
        emitterId: "emitter_bus_shelter_lamp",
        kind: "ceiling_dome",
        x: 0.635,
        y: 0.41,
        widthNorm: 0.095,
        heightNorm: 0.095,
        rotationRad: 0,
        colorHex: "#ffcb7c",
        intensity: lampsActive ? 0.72 : 0,
        visible: lampsActive,
      },
    );
  } else if (lightSourceViewId === "view_starlight_cafe") {
    emitters.push(
      {
        emitterId: "emitter_cafe_pendant_1",
        kind: "ceiling_dome",
        x: 0.505,
        y: 0.16,
        widthNorm: 0.16,
        heightNorm: 0.14,
        rotationRad: 0,
        colorHex: "#ffdf9e",
        intensity: 0.36 + 0.32 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_cafe_window_sunbeam",
        kind: "window_sunbeam",
        x: 0.76,
        y: 0.48,
        widthNorm: 0.42,
        heightNorm: 0.64,
        rotationRad: 0.26,
        colorHex: dayPhase.phase === "night" ? "#6d98eb" : dayPhase.sunColorHex,
        intensity:
          dayPhase.phase === "sunset"
            ? 0.34
            : dayPhase.phase === "night"
              ? 0.1
              : 0.22 * Math.min(1, dayPhase.sunIntensity),
        visible: dayPhase.sunIntensity > 0.15,
      },
      {
        emitterId: "emitter_cafe_candle_glow",
        kind: "lamp_cone",
        x: 0.217,
        y: 0.795,
        widthNorm: 0.16,
        heightNorm: 0.16,
        rotationRad: 0,
        colorHex: "#ffb558",
        intensity: 0.36 + 0.44 * dayPhase.artificialProminence,
        visible: true,
      },
    );
  } else if (lightSourceViewId === "view_neighborhood_internet_cafe") {
    emitters.push(
      {
        emitterId: "emitter_netpulse_crt_glow",
        kind: "crt_screen",
        x: 0.72,
        y: 0.56,
        widthNorm: 0.22,
        heightNorm: 0.18,
        rotationRad: 0,
        colorHex: "#6ec8ff",
        intensity: 0.34 + 0.3 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_netpulse_sign_glow",
        kind: "ceiling_dome",
        x: 0.5,
        y: 0.16,
        widthNorm: 0.24,
        heightNorm: 0.12,
        rotationRad: 0,
        colorHex: "#5ce1e6",
        intensity: 0.28 + 0.34 * dayPhase.artificialProminence,
        visible: true,
      },
    );
  } else if (lightSourceViewId === "view_home_hallway") {
    const hallLightOn =
      params.mutableProps.propsById.prop_home_hallway_light?.stateTag === "on";
    emitters.push(
      {
        emitterId: "emitter_hallway_ceiling_dome",
        kind: "ceiling_dome",
        x: 0.485,
        y: 0.175,
        widthNorm: 0.1,
        heightNorm: 0.09,
        rotationRad: 0,
        colorHex: "#ffe1a6",
        intensity: hallLightOn ? 0.78 : 0,
        visible: hallLightOn,
      },
      {
        emitterId: "emitter_hallway_door_sunbeam",
        kind: "door_sunbeam",
        x: 0.525,
        y: 0.59,
        widthNorm: 0.28,
        heightNorm: 0.54,
        rotationRad: -0.14,
        colorHex:
          dayPhase.phase === "night" ? "#668ce0" : dayPhase.sunColorHex,
        intensity: frontDoorOpen
          ? dayPhase.phase === "sunset"
            ? 0.36
            : dayPhase.phase === "night"
              ? 0.1
              : 0.26
          : 0,
        visible: frontDoorOpen,
      },
    );
  } else if (lightSourceViewId === "view_neighborhood_street") {
    const lampsActive =
      dayPhase.phase === "night" ||
      dayPhase.phase === "sunset" ||
      dayPhase.phase === "dawn";
    const lampStrength =
      dayPhase.phase === "night" ? 0.86 : dayPhase.phase === "sunset" ? 0.5 : 0.36;
    emitters.push(
      {
        emitterId: "emitter_street_pole_bulb",
        kind: "ceiling_dome",
        x: 0.314,
        y: 0.418,
        widthNorm: 0.056,
        heightNorm: 0.056,
        rotationRad: 0,
        colorHex: "#ffcb78",
        intensity: lampsActive ? lampStrength * 0.78 : 0,
        visible: lampsActive,
      },
      {
        emitterId: "emitter_street_mart_glow",
        kind: "lamp_cone",
        x: 0.735,
        y: 0.585,
        widthNorm: 0.24,
        heightNorm: 0.28,
        rotationRad: 0,
        colorHex: "#ffd086",
        intensity: lampsActive ? lampStrength * 0.65 : 0,
        visible: lampsActive,
      },
    );
  } else if (lightSourceViewId === "view_neighborhood_corner_mart") {
    emitters.push(
      {
        emitterId: "emitter_mart_panel_left",
        kind: "ceiling_dome",
        x: 0.22,
        y: 0.105,
        widthNorm: 0.2,
        heightNorm: 0.09,
        rotationRad: 0.22,
        colorHex: "#eef7ff",
        intensity: 0.52 + 0.24 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_mart_panel_center",
        kind: "ceiling_dome",
        x: 0.51,
        y: 0.13,
        widthNorm: 0.14,
        heightNorm: 0.085,
        rotationRad: 0,
        colorHex: "#eef7ff",
        intensity: 0.52 + 0.24 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_mart_panel_right",
        kind: "ceiling_dome",
        x: 0.74,
        y: 0.11,
        widthNorm: 0.14,
        heightNorm: 0.09,
        rotationRad: 0,
        colorHex: "#eef7ff",
        intensity: 0.52 + 0.24 * dayPhase.artificialProminence,
        visible: true,
      },
    );
  } else if (lightSourceViewId === "view_school_hallway") {
    const fluoProm = 0.48 + 0.42 * dayPhase.artificialProminence;
    emitters.push(
      {
        emitterId: "emitter_hallway_fluo_front",
        kind: "ceiling_dome",
        x: 0.522,
        y: 0.09,
        widthNorm: 0.25,
        heightNorm: 0.09,
        rotationRad: 0,
        colorHex: "#eef6ff",
        intensity: fluoProm * 0.84,
        visible: true,
      },
      {
        emitterId: "emitter_hallway_fluo_mid",
        kind: "ceiling_dome",
        x: 0.525,
        y: 0.228,
        widthNorm: 0.17,
        heightNorm: 0.072,
        rotationRad: 0,
        colorHex: "#edf4ff",
        intensity: fluoProm * 0.72,
        visible: true,
      },
      {
        emitterId: "emitter_hallway_fluo_far",
        kind: "ceiling_dome",
        x: 0.528,
        y: 0.3,
        widthNorm: 0.12,
        heightNorm: 0.055,
        rotationRad: 0,
        colorHex: "#ebf2ff",
        intensity: fluoProm * 0.62,
        visible: true,
      },
      {
        emitterId: "emitter_hallway_library_glow",
        kind: "lamp_cone",
        x: 0.531,
        y: 0.525,
        widthNorm: 0.16,
        heightNorm: 0.22,
        rotationRad: 0,
        colorHex: "#ffc66e",
        intensity: 0.36 + 0.46 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_hallway_window_sunbeam",
        kind: "window_sunbeam",
        x: 0.37,
        y: 0.48,
        widthNorm: 0.42,
        heightNorm: 0.54,
        rotationRad: -0.38,
        colorHex: dayPhase.phase === "night" ? "#6d98eb" : dayPhase.sunColorHex,
        intensity:
          dayPhase.phase === "sunset"
            ? 0.36
            : dayPhase.phase === "night"
              ? 0.1
              : 0.24 * Math.min(1, dayPhase.sunIntensity),
        visible: dayPhase.sunIntensity > 0.12 || dayPhase.phase === "night",
      },
    );
  } else if (lightSourceViewId === "view_school_classroom") {
    emitters.push({
      emitterId: "emitter_classroom_window_sunbeam",
      kind: "window_sunbeam",
      x: 0.34,
      y: 0.54,
      widthNorm: 0.46,
      heightNorm: 0.52,
      rotationRad: -0.34,
      colorHex: dayPhase.phase === "night" ? "#6d98eb" : dayPhase.sunColorHex,
      intensity:
        dayPhase.phase === "sunset"
          ? 0.34
          : dayPhase.phase === "night"
            ? 0.08
            : 0.22 * Math.min(1, dayPhase.sunIntensity),
      visible: dayPhase.sunIntensity > 0.15,
    });
  } else if (lightSourceViewId === "view_school_library") {
    emitters.push(
      {
        emitterId: "emitter_library_dome_left",
        kind: "ceiling_dome",
        x: 0.348,
        y: 0.088,
        widthNorm: 0.125,
        heightNorm: 0.1,
        rotationRad: 0,
        colorHex: "#ffe3aa",
        intensity: 0.52 + 0.35 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_library_dome_center",
        kind: "ceiling_dome",
        x: 0.568,
        y: 0.056,
        widthNorm: 0.145,
        heightNorm: 0.115,
        rotationRad: 0,
        colorHex: "#ffe3aa",
        intensity: 0.58 + 0.36 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_library_banker_left",
        kind: "lamp_cone",
        x: 0.42,
        y: 0.55,
        widthNorm: 0.12,
        heightNorm: 0.14,
        rotationRad: 0,
        colorHex: "#ffc86b",
        intensity: 0.34 + 0.28 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_library_banker_right",
        kind: "lamp_cone",
        x: 0.54,
        y: 0.52,
        widthNorm: 0.12,
        heightNorm: 0.14,
        rotationRad: 0,
        colorHex: "#ffc86b",
        intensity: 0.34 + 0.28 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_library_crt_screen",
        kind: "crt_screen",
        x: 0.9,
        y: 0.56,
        widthNorm: 0.085,
        heightNorm: 0.11,
        rotationRad: 0,
        colorHex: "#5ac6ff",
        intensity: 0.48 + 0.26 * dayPhase.artificialProminence,
        visible: true,
      },
      {
        emitterId: "emitter_library_window_sunbeam",
        kind: "window_sunbeam",
        x: 0.68,
        y: 0.56,
        widthNorm: 0.38,
        heightNorm: 0.48,
        rotationRad: 0.32,
        colorHex: dayPhase.phase === "night" ? "#6d98eb" : dayPhase.sunColorHex,
        intensity:
          dayPhase.phase === "sunset"
            ? 0.3
            : dayPhase.phase === "night"
              ? 0.08
              : 0.18 * Math.min(1, dayPhase.sunIntensity),
        visible: dayPhase.sunIntensity > 0.15,
      },
    );
  }

  const shellEmissiveIntensity =
    resolvedShellEmissiveProfile === "bedroom_window" ||
    resolvedShellEmissiveProfile === "classroom_windows" ||
    resolvedShellEmissiveProfile === "library_windows"
      ? dayPhase.windowEmissiveIntensity
      : resolvedShellEmissiveProfile === "school_hallway"
        ? 0.54 + 0.42 * dayPhase.artificialProminence
        : resolvedShellEmissiveProfile === "motel_room_104" ||
            resolvedShellEmissiveProfile === "starlight_cafe"
          ? 0.52 + 0.38 * dayPhase.artificialProminence
          : resolvedShellEmissiveProfile === "maple_bus_stop"
            ? 0.46 + 0.44 * dayPhase.artificialProminence
            : resolvedShellEmissiveProfile === "genkan_door_open"
              ? Math.max(0.28, dayPhase.windowEmissiveIntensity * 1.15)
              : resolvedShellEmissiveProfile === "genkan_closed_glass"
                ? 0.22 + 0.25 * dayPhase.windowEmissiveIntensity
                : resolvedShellEmissiveProfile === "mart_coolers"
                  ? 0.42 + 0.34 * dayPhase.artificialProminence
                  : resolvedShellEmissiveProfile === "street_lamps"
                    ? Math.min(
                        0.9,
                        dayPhase.phaseWeights.night * 0.85 +
                          dayPhase.phaseWeights.sunset * 0.54 +
                          dayPhase.phaseWeights.dawn * 0.34,
                      )
                    : resolvedShellEmissiveProfile === "school_courtyard"
                      ? Math.max(
                          params.weather === "light_rain"
                            ? 0.55
                            : params.weather === "overcast"
                              ? 0.28
                              : 0.06,
                          dayPhase.phaseWeights.night * 0.95 +
                            dayPhase.phaseWeights.sunset * 0.68 +
                            dayPhase.phaseWeights.dawn * 0.42 +
                            dayPhase.phaseWeights.day * 0.06,
                        )
                      : 0;

  const shellEmissiveColorHex =
    resolvedShellEmissiveProfile === "mart_coolers"
      ? "#d6f2ff"
      : resolvedShellEmissiveProfile === "school_hallway"
        ? "#fff4e4"
        : resolvedShellEmissiveProfile === "street_lamps" ||
            resolvedShellEmissiveProfile === "maple_bus_stop" ||
            resolvedShellEmissiveProfile === "starlight_cafe" ||
            resolvedShellEmissiveProfile === "school_courtyard"
          ? "#ffd28a"
          : dayPhase.windowEmissiveHex;

  return {
    viewId: params.viewId,
    shellAssetId: resolvedShellAssetId,
    indoor: profile.indoor,
    shellGeometryProfile: profile.shellGeometryProfile,
    shellEmissiveProfile: resolvedShellEmissiveProfile,
    shellEmissiveColorHex,
    shellEmissiveIntensity,
    shellNormalStrength: profile.shellNormalStrength,
    shellAoStrength: profile.shellAoStrength,
    shellHeightBias: profile.shellHeightBias,
    blindsClosed,
    camera: profile.camera,
    dayPhase,
    lights: resolvedLights,
    emitters,
  };
}
