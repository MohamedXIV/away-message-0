export const REAL_MS_PER_GAME_MINUTE = 1000;
export const GAME_MINUTES_PER_HOUR = 60;
export const GAME_MINUTES_PER_DAY = 1440;
export const DEFAULT_START_DAY_NUMBER = 1;
export const DEFAULT_START_MINUTE_OF_DAY = 450;

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export const CLOCK_SPEED_OPTIONS = [1, 3, 6] as const;
export type ClockSpeedMultiplier = (typeof CLOCK_SPEED_OPTIONS)[number];

export interface WorldClockState {
  readonly totalGameMinutes: number;
  readonly fractionalRealMs: number;
  readonly paused: boolean;
  readonly speedMultiplier: ClockSpeedMultiplier;
}

export interface WorldClockParts {
  readonly dayNumber: number;
  readonly weekday: Weekday;
  readonly hour: number;
  readonly minute: number;
  readonly minuteOfDay: number;
  readonly formattedTime: string;
  readonly formattedDay: string;
}

export interface ClockAdvanceResult {
  readonly state: WorldClockState;
  readonly advancedGameMinutes: number;
  readonly dayRolledOver: boolean;
}

export function createInitialClockState(
  startMinuteOfDay = DEFAULT_START_MINUTE_OF_DAY,
): WorldClockState {
  const clampedStart = Math.max(0, Math.floor(startMinuteOfDay));

  return {
    totalGameMinutes: clampedStart,
    fractionalRealMs: 0,
    paused: false,
    speedMultiplier: 1,
  };
}

export function getClockParts(totalGameMinutes: number): WorldClockParts {
  const safeMinutes = Math.max(0, Math.floor(totalGameMinutes));
  const dayOffset = Math.floor(safeMinutes / GAME_MINUTES_PER_DAY);
  const dayNumber = DEFAULT_START_DAY_NUMBER + dayOffset;
  const weekday = WEEKDAYS[dayOffset % WEEKDAYS.length] ?? "Monday";
  const minuteOfDay = safeMinutes % GAME_MINUTES_PER_DAY;
  const hour = Math.floor(minuteOfDay / GAME_MINUTES_PER_HOUR);
  const minute = minuteOfDay % GAME_MINUTES_PER_HOUR;
  const formattedTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const formattedDay = `Day ${dayNumber} — ${weekday}`;

  return {
    dayNumber,
    weekday,
    hour,
    minute,
    minuteOfDay,
    formattedTime,
    formattedDay,
  };
}

export function advanceClockByRealMs(
  state: WorldClockState,
  deltaRealMs: number,
): ClockAdvanceResult {
  if (state.paused || !Number.isFinite(deltaRealMs) || deltaRealMs <= 0) {
    return {
      state,
      advancedGameMinutes: 0,
      dayRolledOver: false,
    };
  }

  const scaledRealMs =
    state.fractionalRealMs + deltaRealMs * state.speedMultiplier;
  const wholeMinutes = Math.floor(scaledRealMs / REAL_MS_PER_GAME_MINUTE);
  const nextFractionalRealMs = scaledRealMs - wholeMinutes * REAL_MS_PER_GAME_MINUTE;

  if (wholeMinutes <= 0) {
    return {
      state: {
        ...state,
        fractionalRealMs: nextFractionalRealMs,
      },
      advancedGameMinutes: 0,
      dayRolledOver: false,
    };
  }

  const previousDay = Math.floor(state.totalGameMinutes / GAME_MINUTES_PER_DAY);
  const nextTotalGameMinutes = state.totalGameMinutes + wholeMinutes;
  const nextDay = Math.floor(nextTotalGameMinutes / GAME_MINUTES_PER_DAY);

  return {
    state: {
      ...state,
      totalGameMinutes: nextTotalGameMinutes,
      fractionalRealMs: nextFractionalRealMs,
    },
    advancedGameMinutes: wholeMinutes,
    dayRolledOver: nextDay > previousDay,
  };
}

export function advanceClockByGameMinutes(
  state: WorldClockState,
  minutes: number,
): ClockAdvanceResult {
  const wholeMinutes = Number.isFinite(minutes) ? Math.floor(minutes) : 0;

  if (wholeMinutes <= 0) {
    return {
      state,
      advancedGameMinutes: 0,
      dayRolledOver: false,
    };
  }

  const previousDay = Math.floor(state.totalGameMinutes / GAME_MINUTES_PER_DAY);
  const nextTotalGameMinutes = state.totalGameMinutes + wholeMinutes;
  const nextDay = Math.floor(nextTotalGameMinutes / GAME_MINUTES_PER_DAY);

  return {
    state: {
      ...state,
      totalGameMinutes: nextTotalGameMinutes,
    },
    advancedGameMinutes: wholeMinutes,
    dayRolledOver: nextDay > previousDay,
  };
}
