import {
  GAME_MINUTES_PER_HOUR,
  WEEKDAYS,
  getClockParts,
  type Weekday,
} from "../simulation/clock/worldClock";
import type { OpeningHoursWindow, PlaceDefinition } from "./contracts";

export interface VenueAccessStatus {
  readonly isOpen: boolean;
  readonly reason: string | null;
  readonly nextOpenFormatted: string | null;
  readonly closesAtFormatted: string | null;
}

export function formatMinuteOfDay(minuteOfDay: number): string {
  const safe = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hour = Math.floor(safe / GAME_MINUTES_PER_HOUR);
  const minute = safe % GAME_MINUTES_PER_HOUR;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function formatOpeningHoursSummary(
  windows: readonly OpeningHoursWindow[] | undefined,
): string {
  if (!windows || windows.length === 0) {
    return "Open 24 hours";
  }
  const first = windows[0]!;
  const range = `${formatMinuteOfDay(first.openMinuteOfDay)}–${formatMinuteOfDay(first.closeMinuteOfDay)}`;
  if (first.days.length === 7) {
    return `Daily ${range}`;
  }
  if (
    first.days.length === 5 &&
    !first.days.includes("Saturday") &&
    !first.days.includes("Sunday")
  ) {
    return `Mon–Fri ${range}`;
  }
  return `${first.days.map((d) => d.slice(0, 3)).join(", ")} ${range}`;
}

function findNextOpeningLabel(
  windows: readonly OpeningHoursWindow[],
  currentWeekday: Weekday,
  currentMinuteOfDay: number,
): string | null {
  if (windows.length === 0) {
    return null;
  }

  const startDayIndex = WEEKDAYS.indexOf(currentWeekday);

  for (let offset = 0; offset < WEEKDAYS.length; offset += 1) {
    const candidateDay = WEEKDAYS[(startDayIndex + offset) % WEEKDAYS.length];
    if (!candidateDay) {
      continue;
    }

    let earliestOpen: number | null = null;

    for (const window of windows) {
      if (!window.days.includes(candidateDay)) {
        continue;
      }

      if (offset === 0 && window.openMinuteOfDay <= currentMinuteOfDay) {
        continue;
      }

      if (earliestOpen === null || window.openMinuteOfDay < earliestOpen) {
        earliestOpen = window.openMinuteOfDay;
      }
    }

    if (earliestOpen !== null) {
      return `Opens ${candidateDay} at ${formatMinuteOfDay(earliestOpen)}`;
    }
  }

  return null;
}

export function evaluateOpeningHoursWindows(
  displayName: string,
  windows: readonly OpeningHoursWindow[] | undefined,
  totalGameMinutes: number,
): VenueAccessStatus {
  if (!windows || windows.length === 0) {
    return {
      isOpen: true,
      reason: null,
      nextOpenFormatted: null,
      closesAtFormatted: null,
    };
  }

  const parts = getClockParts(totalGameMinutes);

  for (const window of windows) {
    if (
      window.days.includes(parts.weekday) &&
      parts.minuteOfDay >= window.openMinuteOfDay &&
      parts.minuteOfDay < window.closeMinuteOfDay
    ) {
      return {
        isOpen: true,
        reason: null,
        nextOpenFormatted: null,
        closesAtFormatted: formatMinuteOfDay(window.closeMinuteOfDay),
      };
    }
  }

  const nextOpenFormatted = findNextOpeningLabel(
    windows,
    parts.weekday,
    parts.minuteOfDay,
  );
  const reason = nextOpenFormatted
    ? `${displayName} is currently closed. ${nextOpenFormatted}.`
    : `${displayName} is currently closed.`;

  return {
    isOpen: false,
    reason,
    nextOpenFormatted,
    closesAtFormatted: null,
  };
}

export function evaluatePlaceOpeningHours(
  place: PlaceDefinition,
  totalGameMinutes: number,
): VenueAccessStatus {
  return evaluateOpeningHoursWindows(
    place.displayName,
    place.openingHours,
    totalGameMinutes,
  );
}
