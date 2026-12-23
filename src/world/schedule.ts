import {
  GAME_MINUTES_PER_HOUR,
  WEEKDAYS,
  getClockParts,
  type Weekday,
} from "../simulation/clock/worldClock";
import type { PlaceDefinition } from "./contracts";

export interface VenueAccessStatus {
  readonly isOpen: boolean;
  readonly reason: string | null;
  readonly nextOpenFormatted: string | null;
}

export function formatMinuteOfDay(minuteOfDay: number): string {
  const safe = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hour = Math.floor(safe / GAME_MINUTES_PER_HOUR);
  const minute = safe % GAME_MINUTES_PER_HOUR;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function findNextOpeningLabel(
  place: PlaceDefinition,
  currentWeekday: Weekday,
  currentMinuteOfDay: number,
): string | null {
  const windows = place.openingHours;
  if (!windows || windows.length === 0) {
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

export function evaluatePlaceOpeningHours(
  place: PlaceDefinition,
  totalGameMinutes: number,
): VenueAccessStatus {
  const windows = place.openingHours;

  if (!windows || windows.length === 0) {
    return {
      isOpen: true,
      reason: null,
      nextOpenFormatted: null,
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
      };
    }
  }

  const nextOpenFormatted = findNextOpeningLabel(
    place,
    parts.weekday,
    parts.minuteOfDay,
  );
  const reason = nextOpenFormatted
    ? `${place.displayName} is currently closed. ${nextOpenFormatted}.`
    : `${place.displayName} is currently closed.`;

  return {
    isOpen: false,
    reason,
    nextOpenFormatted,
  };
}
