import type { Weekday } from "../simulation/clock/worldClock";

export type WorldPresentationMode =
  | "2d_vn"
  | "2_5d"
  | "isometric_3d"
  | "full_3d";

export interface WorldRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface OpeningHoursWindow {
  readonly days: readonly Weekday[];
  readonly openMinuteOfDay: number;
  readonly closeMinuteOfDay: number;
}

export type AnchorRole = "character_slot" | "prop_slot" | "camera_mark";

export interface AnchorDefinition {
  readonly anchorId: string;
  readonly label: string;
  readonly role: AnchorRole;
  readonly x: number;
  readonly y: number;
}

export type StationKind =
  | "desk"
  | "bed"
  | "transit_stop"
  | "locker"
  | "classroom_seat"
  | "notice_board"
  | "shop_counter"
  | "computer_terminal";

export interface StationDefinition {
  readonly stationId: string;
  readonly label: string;
  readonly kind: StationKind;
  readonly focusTargetId?: string;
}

export interface FocusTargetDefinition {
  readonly focusId: string;
  readonly label: string;
  readonly backdropAssetId: string;
  readonly parentViewId: string;
  readonly stationId?: string;
}

export type WorldHotspotTarget =
  | { readonly kind: "view"; readonly viewId: string }
  | { readonly kind: "focus"; readonly focusId: string }
  | {
      readonly kind: "place";
      readonly placeId: string;
      readonly viewId?: string;
      readonly travelMinutes: number;
    };

export type WorldCursorHint = "default" | "pointer" | "inspect" | "travel";

export interface WorldHotspotDefinition {
  readonly hotspotId: string;
  readonly label: string;
  readonly bounds: WorldRect;
  readonly cursorHint: WorldCursorHint;
  readonly target: WorldHotspotTarget;
}

export interface WorldViewDefinition {
  readonly viewId: string;
  readonly spaceId: string;
  readonly label: string;
  readonly backdropAssetId: string;
  readonly supportedModes: readonly WorldPresentationMode[];
  readonly hotspots: readonly WorldHotspotDefinition[];
  readonly anchors: readonly AnchorDefinition[];
  readonly stations: readonly StationDefinition[];
}

export interface SpaceDefinition {
  readonly spaceId: string;
  readonly label: string;
  readonly indoor: boolean;
}

export interface PlaceDefinition {
  readonly placeId: string;
  readonly districtId: string;
  readonly displayName: string;
  readonly summary: string;
  readonly defaultMode: WorldPresentationMode;
  readonly defaultViewId: string;
  readonly spaces: readonly SpaceDefinition[];
  readonly views: readonly WorldViewDefinition[];
  readonly focusTargets: readonly FocusTargetDefinition[];
  readonly connectedPlaceIds: readonly string[];
  readonly openingHours?: readonly OpeningHoursWindow[];
}

export interface DistrictDefinition {
  readonly districtId: string;
  readonly townId: string;
  readonly displayName: string;
  readonly placeIds: readonly string[];
}

export interface TownDefinition {
  readonly townId: string;
  readonly displayName: string;
  readonly defaultPlaceId: string;
  readonly districtIds: readonly string[];
}

export interface WorldCatalog {
  readonly town: TownDefinition;
  readonly districts: readonly DistrictDefinition[];
  readonly places: readonly PlaceDefinition[];
}
