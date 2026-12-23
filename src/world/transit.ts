import {
  getClockParts,
  type Weekday,
} from "../simulation/clock/worldClock";
import type { WorldRegistry } from "./registry";
import { formatMinuteOfDay } from "./schedule";

export interface BusStopDefinition {
  readonly stopId: string;
  readonly label: string;
  readonly placeId: string;
  readonly viewId: string;
}

export interface BusLineDefinition {
  readonly lineId: string;
  readonly label: string;
  readonly fareCents: number;
  readonly operatingDays: readonly Weekday[];
  readonly firstDepartureMinuteOfDay: number;
  readonly lastDepartureMinuteOfDay: number;
  readonly headwayMinutes: number;
  readonly stopIds: readonly string[];
  readonly rideMinutesBetweenStops: number;
}

export interface TransitCatalog {
  readonly stops: readonly BusStopDefinition[];
  readonly lines: readonly BusLineDefinition[];
}

export interface BusDepartureQuote {
  readonly lineId: string;
  readonly lineLabel: string;
  readonly fromStopId: string;
  readonly toStopId: string;
  readonly toStopLabel: string;
  readonly toPlaceId: string;
  readonly toViewId: string;
  readonly fareCents: number;
  readonly waitMinutes: number;
  readonly rideMinutes: number;
  readonly totalMinutes: number;
  readonly departureFormatted: string;
  readonly arrivalFormatted: string;
}

export const INITIAL_TRANSIT_CATALOG: TransitCatalog = {
  stops: [
    {
      stopId: "stop_neighborhood_corner",
      label: "Corner Bus Stop",
      placeId: "place_neighborhood",
      viewId: "view_neighborhood_bus_stop",
    },
    {
      stopId: "stop_school_gate",
      label: "High School Gate",
      placeId: "place_school",
      viewId: "view_school_entrance",
    },
  ],
  lines: [
    {
      lineId: "bus_line_1",
      label: "Route 1 — School Loop",
      fareCents: 150,
      operatingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      firstDepartureMinuteOfDay: 420,
      lastDepartureMinuteOfDay: 1080,
      headwayMinutes: 20,
      stopIds: ["stop_neighborhood_corner", "stop_school_gate"],
      rideMinutesBetweenStops: 8,
    },
  ],
};

export function formatCurrencyCents(cents: number): string {
  const safeCents = Math.max(0, Math.round(cents));
  const dollars = Math.floor(safeCents / 100);
  const remainder = safeCents % 100;
  return `$${dollars}.${String(remainder).padStart(2, "0")}`;
}

export function validateTransitCatalog(
  transit: TransitCatalog,
  worldRegistry: WorldRegistry,
): readonly string[] {
  const errors: string[] = [];
  const stopMap = new Map<string, BusStopDefinition>();

  for (const stop of transit.stops) {
    if (stop.stopId.length === 0 || stop.stopId.includes(":")) {
      errors.push(`Invalid stopId "${stop.stopId}".`);
    }

    if (stopMap.has(stop.stopId)) {
      errors.push(`Duplicate stopId "${stop.stopId}".`);
    }
    stopMap.set(stop.stopId, stop);

    if (!worldRegistry.getView(stop.placeId, stop.viewId)) {
      errors.push(
        `Stop "${stop.stopId}" references missing place/view "${stop.placeId}" / "${stop.viewId}".`,
      );
    }
  }

  for (const line of transit.lines) {
    if (line.lineId.length === 0 || line.lineId.includes(":")) {
      errors.push(`Invalid lineId "${line.lineId}".`);
    }

    if (line.headwayMinutes <= 0) {
      errors.push(`Bus line "${line.lineId}" headwayMinutes must be positive.`);
    }

    if (line.stopIds.length < 2) {
      errors.push(`Bus line "${line.lineId}" must have at least 2 stops.`);
    }

    for (const stopId of line.stopIds) {
      if (!stopMap.has(stopId)) {
        errors.push(
          `Bus line "${line.lineId}" references missing stopId "${stopId}".`,
        );
      }
    }
  }

  return errors;
}

export function getNextBusDepartures(
  transit: TransitCatalog,
  fromPlaceId: string,
  totalGameMinutes: number,
): readonly BusDepartureQuote[] {
  const parts = getClockParts(totalGameMinutes);
  const stopMap = new Map<string, BusStopDefinition>();

  for (const stop of transit.stops) {
    stopMap.set(stop.stopId, stop);
  }

  const originStops = transit.stops.filter(
    (stop) => stop.placeId === fromPlaceId,
  );
  if (originStops.length === 0) {
    return [];
  }

  const quotes: BusDepartureQuote[] = [];

  for (const line of transit.lines) {
    if (!line.operatingDays.includes(parts.weekday)) {
      continue;
    }

    if (parts.minuteOfDay > line.lastDepartureMinuteOfDay) {
      continue;
    }

    let nextDepartureMinute: number;
    if (parts.minuteOfDay <= line.firstDepartureMinuteOfDay) {
      nextDepartureMinute = line.firstDepartureMinuteOfDay;
    } else {
      const elapsed = parts.minuteOfDay - line.firstDepartureMinuteOfDay;
      const steps = Math.ceil(elapsed / line.headwayMinutes);
      nextDepartureMinute =
        line.firstDepartureMinuteOfDay + steps * line.headwayMinutes;
    }

    if (nextDepartureMinute > line.lastDepartureMinuteOfDay) {
      continue;
    }

    const waitMinutes = nextDepartureMinute - parts.minuteOfDay;

    for (const originStop of originStops) {
      const originIndex = line.stopIds.indexOf(originStop.stopId);
      if (originIndex === -1) {
        continue;
      }

      for (let destIndex = 0; destIndex < line.stopIds.length; destIndex += 1) {
        if (destIndex === originIndex) {
          continue;
        }

        const destStopId = line.stopIds[destIndex];
        if (!destStopId) {
          continue;
        }

        const destStop = stopMap.get(destStopId);
        if (!destStop) {
          continue;
        }

        const hopCount = Math.abs(destIndex - originIndex);
        const rideMinutes = hopCount * line.rideMinutesBetweenStops;
        const totalMinutes = waitMinutes + rideMinutes;

        quotes.push({
          lineId: line.lineId,
          lineLabel: line.label,
          fromStopId: originStop.stopId,
          toStopId: destStop.stopId,
          toStopLabel: destStop.label,
          toPlaceId: destStop.placeId,
          toViewId: destStop.viewId,
          fareCents: line.fareCents,
          waitMinutes,
          rideMinutes,
          totalMinutes,
          departureFormatted: formatMinuteOfDay(nextDepartureMinute),
          arrivalFormatted: formatMinuteOfDay(
            nextDepartureMinute + rideMinutes,
          ),
        });
      }
    }
  }

  return quotes;
}
