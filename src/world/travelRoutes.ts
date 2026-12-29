import type { OpeningHoursWindow, PlaceDefinition } from "./contracts";
import {
  evaluateOpeningHoursWindows,
  formatMinuteOfDay,
  formatOpeningHoursSummary,
} from "./schedule";
import type { BusDepartureQuote } from "./transit";
import type { WeatherCondition } from "./weatherEngine";

export type TravelMode = "indoor" | "walk" | "bus";
export type TransitionKind = "room_fade" | "cinematic_transit";

export interface RouteNodeDefinition {
  readonly viewId: string;
  readonly placeId: string;
  readonly buildingGroup: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly district: string;
  readonly xMeters: number;
  readonly yMeters: number;
}

export interface RouteEstimate {
  readonly fromPlaceId: string;
  readonly fromViewId: string;
  readonly toPlaceId: string;
  readonly toViewId: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly toDistrict: string;
  readonly distanceMeters: number;
  readonly formattedDistance: string;
  readonly travelMinutes: number;
  readonly waitMinutes: number;
  readonly rideMinutes: number;
  readonly mode: TravelMode;
  readonly transitionKind: TransitionKind;
  readonly weatherAdjusted: boolean;
  readonly startFormatted: string;
  readonly arrivalFormatted: string;
  readonly routeSummary: string;
  readonly transitFlavorLine: string;
  readonly fareCents?: number;
}

const WALK_METERS_PER_MINUTE = 76;
const RAIN_WALK_TIME_MULTIPLIER = 1.15;
const OUTDOOR_WALK_THRESHOLD_METERS = 90;

export const ALDERBROOK_ROUTE_NODES: readonly RouteNodeDefinition[] = [
  {
    viewId: "view_home_bedroom",
    placeId: "place_home",
    buildingGroup: "building_cedarway_motel",
    label: "Cedarway Motel · Room 206",
    shortLabel: "Room 206",
    district: "South Roadside",
    xMeters: 312,
    yMeters: 1102,
  },
  {
    viewId: "view_home_hallway",
    placeId: "place_home",
    buildingGroup: "building_cedarway_motel",
    label: "Cedarway Motel · Walkway",
    shortLabel: "Motel Walkway",
    district: "South Roadside",
    xMeters: 328,
    yMeters: 1086,
  },
  {
    viewId: "view_neighborhood_bus_stop",
    placeId: "place_neighborhood",
    buildingGroup: "outdoor_alder_bus_stop",
    label: "Alder Ave. Transit Stop",
    shortLabel: "Transit Stop",
    district: "West Hillside",
    xMeters: 387,
    yMeters: 742,
  },
  {
    viewId: "view_neighborhood_street",
    placeId: "place_neighborhood",
    buildingGroup: "outdoor_alder_avenue",
    label: "Alder Avenue",
    shortLabel: "Alder Ave.",
    district: "West Hillside",
    xMeters: 486,
    yMeters: 778,
  },
  {
    viewId: "view_neighborhood_corner_mart",
    placeId: "place_neighborhood",
    buildingGroup: "building_cedar_market",
    label: "Cedar Corner Market",
    shortLabel: "Cedar Market",
    district: "Old Brick Row",
    xMeters: 584,
    yMeters: 810,
  },
  {
    viewId: "view_starlight_cafe",
    placeId: "place_starlight_cafe",
    buildingGroup: "building_lantern_cafe",
    label: "Lantern & Steam Café",
    shortLabel: "Lantern & Steam",
    district: "River Bridge",
    xMeters: 888,
    yMeters: 922,
  },
  {
    viewId: "view_school_entrance",
    placeId: "place_school",
    buildingGroup: "building_alderbrook_high",
    label: "Alderbrook High · Gate",
    shortLabel: "School Gate",
    district: "North Ridge",
    xMeters: 1190,
    yMeters: 385,
  },
  {
    viewId: "view_school_hallway",
    placeId: "place_school",
    buildingGroup: "building_alderbrook_high",
    label: "Alderbrook High · Hallway",
    shortLabel: "School Hall",
    district: "North Ridge",
    xMeters: 1202,
    yMeters: 372,
  },
  {
    viewId: "view_school_classroom",
    placeId: "place_school",
    buildingGroup: "building_alderbrook_high",
    label: "Alderbrook High · Classroom",
    shortLabel: "Classroom",
    district: "North Ridge",
    xMeters: 1212,
    yMeters: 366,
  },
  {
    viewId: "view_school_library",
    placeId: "place_school",
    buildingGroup: "building_alderbrook_high",
    label: "Alderbrook High · Library",
    shortLabel: "Library",
    district: "North Ridge",
    xMeters: 1224,
    yMeters: 354,
  },
];

const NODE_BY_VIEW_ID = new Map<string, RouteNodeDefinition>(
  ALDERBROOK_ROUTE_NODES.map((node) => [node.viewId, node]),
);

const DEFAULT_VIEW_BY_PLACE_ID: Readonly<Record<string, string>> = {
  place_home: "view_home_bedroom",
  place_neighborhood: "view_neighborhood_bus_stop",
  place_starlight_cafe: "view_starlight_cafe",
  place_school: "view_school_entrance",
};

export function resolveRouteNode(
  placeId: string | null | undefined,
  viewId: string | null | undefined,
): RouteNodeDefinition {
  if (viewId) {
    const direct = NODE_BY_VIEW_ID.get(viewId);
    if (direct) return direct;
  }
  if (placeId) {
    const defaultView = DEFAULT_VIEW_BY_PLACE_ID[placeId];
    if (defaultView) {
      const fallback = NODE_BY_VIEW_ID.get(defaultView);
      if (fallback) return fallback;
    }
  }
  return ALDERBROOK_ROUTE_NODES[0]!;
}

export function formatDistanceMeters(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1)} km`;
  }
  if (safe >= 100) {
    const rounded = Math.round(safe / 10) * 10;
    return `${rounded} m`;
  }
  const rounded = Math.max(10, Math.round(safe / 5) * 5);
  return `${rounded} m`;
}

function buildWalkFlavorLine(
  fromNode: RouteNodeDefinition,
  toNode: RouteNodeDefinition,
  mode: TravelMode,
  weather: WeatherCondition,
): string {
  if (mode === "indoor") {
    return `Stepping over to ${toNode.shortLabel}...`;
  }
  if (weather === "light_rain") {
    return `Pulling your hood up along the damp pavement toward ${toNode.shortLabel}...`;
  }
  if (toNode.placeId === "place_starlight_cafe") {
    return "Walking down toward the river bridge and warm café windows...";
  }
  if (toNode.placeId === "place_school") {
    return "Climbing the pine-lined walk up North Ridge toward Alderbrook High...";
  }
  if (toNode.placeId === "place_home") {
    return "Heading back along South Roadside toward the Cedarway neon sign...";
  }
  if (fromNode.placeId === "place_home") {
    return "Crossing the motel lot onto the cool brick sidewalks of Alderbrook...";
  }
  return `Walking through ${toNode.district} toward ${toNode.shortLabel}...`;
}

export function estimateWalkRoute(params: {
  readonly fromPlaceId: string | null | undefined;
  readonly fromViewId: string | null | undefined;
  readonly toPlaceId: string;
  readonly toViewId?: string | null;
  readonly weather: WeatherCondition;
  readonly totalGameMinutes: number;
}): RouteEstimate {
  const fromNode = resolveRouteNode(params.fromPlaceId, params.fromViewId);
  const toNode = resolveRouteNode(params.toPlaceId, params.toViewId);

  const isSameNode = fromNode.viewId === toNode.viewId;
  const isSameBuilding = fromNode.buildingGroup === toNode.buildingGroup;

  if (isSameNode) {
    const nowText = formatMinuteOfDay(params.totalGameMinutes % 1440);
    return {
      fromPlaceId: fromNode.placeId,
      fromViewId: fromNode.viewId,
      toPlaceId: toNode.placeId,
      toViewId: toNode.viewId,
      fromLabel: fromNode.label,
      toLabel: toNode.label,
      toDistrict: toNode.district,
      distanceMeters: 0,
      formattedDistance: "0 m",
      travelMinutes: 0,
      waitMinutes: 0,
      rideMinutes: 0,
      mode: "indoor",
      transitionKind: "room_fade",
      weatherAdjusted: false,
      startFormatted: nowText,
      arrivalFormatted: nowText,
      routeSummary: "Here now",
      transitFlavorLine: `Already at ${toNode.shortLabel}.`,
    };
  }

  const dx = toNode.xMeters - fromNode.xMeters;
  const dy = toNode.yMeters - fromNode.yMeters;
  const euclidean = Math.hypot(dx, dy);
  // Street grid factor (1.08x) for realistic sidewalk routing outside buildings
  const rawDistance = isSameBuilding ? Math.max(15, euclidean) : euclidean * 1.08;
  const distanceMeters = Math.round(rawDistance);

  const mode: TravelMode = isSameBuilding ? "indoor" : "walk";
  const transitionKind: TransitionKind = isSameBuilding
    ? "room_fade"
    : "cinematic_transit";

  let travelMinutes = isSameBuilding
    ? 1
    : Math.max(2, Math.round(distanceMeters / WALK_METERS_PER_MINUTE));

  const weatherAdjusted =
    !isSameBuilding &&
    params.weather === "light_rain" &&
    distanceMeters >= OUTDOOR_WALK_THRESHOLD_METERS;

  if (weatherAdjusted) {
    travelMinutes = Math.max(
      travelMinutes + 1,
      Math.round(travelMinutes * RAIN_WALK_TIME_MULTIPLIER),
    );
  }

  const formattedDistance = formatDistanceMeters(distanceMeters);
  const startMinute = params.totalGameMinutes % 1440;
  const arrivalMinute = (params.totalGameMinutes + travelMinutes) % 1440;
  const routeSummary = isSameBuilding
    ? `${formattedDistance} · ${travelMinutes} min`
    : `${formattedDistance} · ${travelMinutes} min walk`;

  return {
    fromPlaceId: fromNode.placeId,
    fromViewId: fromNode.viewId,
    toPlaceId: toNode.placeId,
    toViewId: toNode.viewId,
    fromLabel: fromNode.label,
    toLabel: toNode.label,
    toDistrict: toNode.district,
    distanceMeters,
    formattedDistance,
    travelMinutes,
    waitMinutes: 0,
    rideMinutes: 0,
    mode,
    transitionKind,
    weatherAdjusted,
    startFormatted: formatMinuteOfDay(startMinute),
    arrivalFormatted: formatMinuteOfDay(arrivalMinute),
    routeSummary,
    transitFlavorLine: buildWalkFlavorLine(
      fromNode,
      toNode,
      mode,
      params.weather,
    ),
  };
}

export function estimateBusRoute(params: {
  readonly fromPlaceId: string | null | undefined;
  readonly fromViewId: string | null | undefined;
  readonly toPlaceId: string;
  readonly toViewId: string;
  readonly waitMinutes: number;
  readonly rideMinutes: number;
  readonly lineLabel: string;
  readonly fareCents?: number;
  readonly totalGameMinutes: number;
}): RouteEstimate {
  const fromNode = resolveRouteNode(params.fromPlaceId, params.fromViewId);
  const toNode = resolveRouteNode(params.toPlaceId, params.toViewId);
  const distanceMeters = Math.max(
    180,
    Math.round(
      Math.hypot(
        toNode.xMeters - fromNode.xMeters,
        toNode.yMeters - fromNode.yMeters,
      ) * 1.12,
    ),
  );
  const waitMinutes = Math.max(0, Math.round(params.waitMinutes));
  const rideMinutes = Math.max(1, Math.round(params.rideMinutes));
  const travelMinutes = waitMinutes + rideMinutes;
  const formattedDistance = formatDistanceMeters(distanceMeters);
  const startMinute = params.totalGameMinutes % 1440;
  const arrivalMinute = (params.totalGameMinutes + travelMinutes) % 1440;

  return {
    fromPlaceId: fromNode.placeId,
    fromViewId: fromNode.viewId,
    toPlaceId: toNode.placeId,
    toViewId: toNode.viewId,
    fromLabel: fromNode.label,
    toLabel: toNode.label,
    toDistrict: toNode.district,
    distanceMeters,
    formattedDistance,
    travelMinutes,
    waitMinutes,
    rideMinutes,
    mode: "bus",
    transitionKind: "cinematic_transit",
    weatherAdjusted: false,
    startFormatted: formatMinuteOfDay(startMinute),
    arrivalFormatted: formatMinuteOfDay(arrivalMinute),
    routeSummary: `${formattedDistance} · ${travelMinutes} min bus`,
    transitFlavorLine: `Boarding ${params.lineLabel} toward ${toNode.shortLabel}...`,
    fareCents: params.fareCents,
  };
}

export function estimateBusQuoteRoute(params: {
  readonly fromPlaceId: string | null | undefined;
  readonly fromViewId: string | null | undefined;
  readonly quote: BusDepartureQuote;
  readonly totalGameMinutes: number;
}): RouteEstimate {
  return estimateBusRoute({
    fromPlaceId: params.fromPlaceId,
    fromViewId: params.fromViewId,
    toPlaceId: params.quote.toPlaceId,
    toViewId: params.quote.toViewId,
    waitMinutes: params.quote.waitMinutes,
    rideMinutes: params.quote.rideMinutes,
    lineLabel: params.quote.lineLabel,
    fareCents: params.quote.fareCents,
    totalGameMinutes: params.totalGameMinutes,
  });
}

export type DestinationStatusTone = "open" | "warning" | "closed";

export interface DestinationAccessInfo {
  readonly isOpenNow: boolean;
  readonly isOpenOnArrival: boolean;
  readonly tone: DestinationStatusTone;
  readonly shortStatus: string;
  readonly statusHeadline: string;
  readonly hoursSummary: string;
  readonly detailReason: string | null;
  readonly blocksTravel: boolean;
}

const VIEW_SHOP_OPENING_HOURS: Readonly<
  Record<
    string,
    {
      readonly displayName: string;
      readonly windows: readonly OpeningHoursWindow[];
    }
  >
> = {
  view_neighborhood_corner_mart: {
    displayName: "Cedar Corner Market",
    windows: [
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
        closeMinuteOfDay: 1320,
      },
    ],
  },
};

export function evaluateDestinationAccess(params: {
  readonly place: PlaceDefinition | null | undefined;
  readonly viewId?: string | null;
  readonly totalGameMinutes: number;
  readonly travelMinutes: number;
}): DestinationAccessInfo {
  const { place, viewId, totalGameMinutes, travelMinutes } = params;
  const arrivalMinutes = totalGameMinutes + Math.max(0, Math.round(travelMinutes));

  const viewShopSpec = viewId ? VIEW_SHOP_OPENING_HOURS[viewId] : undefined;
  const placeHasHours = Boolean(place?.openingHours && place.openingHours.length > 0);

  // Check place-level gate first (this is what SimulationEngine enforces on travel)
  if (place && placeHasHours) {
    const nowStatus = evaluateOpeningHoursWindows(
      place.displayName,
      place.openingHours,
      totalGameMinutes,
    );
    const arrivalStatus = evaluateOpeningHoursWindows(
      place.displayName,
      place.openingHours,
      arrivalMinutes,
    );
    const hoursSummary = formatOpeningHoursSummary(place.openingHours);

    if (!nowStatus.isOpen && !arrivalStatus.isOpen) {
      return {
        isOpenNow: false,
        isOpenOnArrival: false,
        tone: "closed",
        shortStatus: "Closed",
        statusHeadline: "Closed right now",
        hoursSummary,
        detailReason: arrivalStatus.nextOpenFormatted
          ? `${arrivalStatus.nextOpenFormatted}.`
          : arrivalStatus.reason,
        blocksTravel: true,
      };
    }

    if (nowStatus.isOpen && !arrivalStatus.isOpen) {
      return {
        isOpenNow: true,
        isOpenOnArrival: false,
        tone: "closed",
        shortStatus: "Closes soon",
        statusHeadline: `Closes at ${nowStatus.closesAtFormatted ?? "closing time"} (closed on arrival)`,
        hoursSummary,
        detailReason: arrivalStatus.nextOpenFormatted
          ? `You wouldn't make it before closing. ${arrivalStatus.nextOpenFormatted}.`
          : "You wouldn't make it before closing.",
        blocksTravel: true,
      };
    }

    if (!nowStatus.isOpen && arrivalStatus.isOpen) {
      return {
        isOpenNow: false,
        isOpenOnArrival: true,
        tone: "warning",
        shortStatus: "Opens by arrival",
        statusHeadline: "Opens just as you arrive",
        hoursSummary,
        detailReason: arrivalStatus.closesAtFormatted
          ? `Open until ${arrivalStatus.closesAtFormatted} once you arrive.`
          : null,
        blocksTravel: false,
      };
    }

    return {
      isOpenNow: true,
      isOpenOnArrival: true,
      tone: "open",
      shortStatus: "Open",
      statusHeadline: arrivalStatus.closesAtFormatted
        ? `Open now · until ${arrivalStatus.closesAtFormatted}`
        : "Open now",
      hoursSummary,
      detailReason: null,
      blocksTravel: false,
    };
  }

  // Check view-level shop hours (e.g., Cedar Corner Market 07:00–22:00 inside 24h neighborhood)
  if (viewShopSpec) {
    const nowStatus = evaluateOpeningHoursWindows(
      viewShopSpec.displayName,
      viewShopSpec.windows,
      totalGameMinutes,
    );
    const arrivalStatus = evaluateOpeningHoursWindows(
      viewShopSpec.displayName,
      viewShopSpec.windows,
      arrivalMinutes,
    );
    const hoursSummary = formatOpeningHoursSummary(viewShopSpec.windows);

    if (!arrivalStatus.isOpen) {
      return {
        isOpenNow: nowStatus.isOpen,
        isOpenOnArrival: false,
        tone: "closed",
        shortStatus: "Closed",
        statusHeadline: nowStatus.isOpen
          ? `Closes at ${nowStatus.closesAtFormatted ?? "22:00"} (closed on arrival)`
          : "Closed right now",
        hoursSummary,
        detailReason: arrivalStatus.nextOpenFormatted
          ? `The shop counter will be closed. ${arrivalStatus.nextOpenFormatted}.`
          : "The shop counter will be closed.",
        blocksTravel: true,
      };
    }

    return {
      isOpenNow: nowStatus.isOpen,
      isOpenOnArrival: true,
      tone: nowStatus.isOpen ? "open" : "warning",
      shortStatus: nowStatus.isOpen ? "Open" : "Opens by arrival",
      statusHeadline: arrivalStatus.closesAtFormatted
        ? `Open now · until ${arrivalStatus.closesAtFormatted}`
        : "Open now",
      hoursSummary,
      detailReason: null,
      blocksTravel: false,
    };
  }

  // Open 24/7 locations (Cedarway Motel, Alder Avenue, Transit Stop)
  return {
    isOpenNow: true,
    isOpenOnArrival: true,
    tone: "open",
    shortStatus: "Open 24h",
    statusHeadline: "Open · Accessible anytime",
    hoursSummary: "Open 24 hours",
    detailReason: null,
    blocksTravel: false,
  };
}
