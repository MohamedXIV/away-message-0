import {
  GAME_MINUTES_PER_DAY,
  REAL_MS_PER_GAME_MINUTE,
  advanceClockByGameMinutes,
  advanceClockByRealMs,
  createInitialClockState,
  getClockParts,
} from "../src/simulation/clock/worldClock";
import { assertEqual, type TestCase } from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "worldClock initializes at Day 1 — Monday 07:30",
    run: () => {
      const state = createInitialClockState();
      const parts = getClockParts(state.totalGameMinutes);

      assertEqual(parts.dayNumber, 1);
      assertEqual(parts.weekday, "Monday");
      assertEqual(parts.hour, 7);
      assertEqual(parts.minute, 30);
      assertEqual(parts.formattedTime, "07:30");
      assertEqual(parts.formattedDay, "Day 1 — Monday");
    },
  },
  {
    name: "worldClock advances 1 game minute per 1 real second with fractional carryover",
    run: () => {
      const initial = createInitialClockState(0);
      const first = advanceClockByRealMs(initial, 600);
      assertEqual(first.advancedGameMinutes, 0);
      assertEqual(first.state.fractionalRealMs, 600);

      const second = advanceClockByRealMs(first.state, 500);
      assertEqual(second.advancedGameMinutes, 1);
      assertEqual(second.state.totalGameMinutes, 1);
      assertEqual(second.state.fractionalRealMs, 100);
    },
  },
  {
    name: "worldClock respects pause and speed multipliers",
    run: () => {
      const paused = { ...createInitialClockState(0), paused: true };
      const pausedResult = advanceClockByRealMs(
        paused,
        REAL_MS_PER_GAME_MINUTE * 10,
      );
      assertEqual(pausedResult.advancedGameMinutes, 0);
      assertEqual(pausedResult.state.totalGameMinutes, 0);

      const fast = { ...createInitialClockState(0), speedMultiplier: 3 as const };
      const fastResult = advanceClockByRealMs(fast, REAL_MS_PER_GAME_MINUTE * 2);
      assertEqual(fastResult.advancedGameMinutes, 6);
      assertEqual(fastResult.state.totalGameMinutes, 6);
    },
  },
  {
    name: "worldClock rolls over days and wraps weekdays across weeks",
    run: () => {
      const lateMonday = createInitialClockState(GAME_MINUTES_PER_DAY - 15);
      const tuesdayResult = advanceClockByGameMinutes(lateMonday, 30);
      assertEqual(tuesdayResult.dayRolledOver, true);

      const tuesdayParts = getClockParts(tuesdayResult.state.totalGameMinutes);
      assertEqual(tuesdayParts.dayNumber, 2);
      assertEqual(tuesdayParts.weekday, "Tuesday");
      assertEqual(tuesdayParts.formattedTime, "00:15");

      const nextMondayResult = advanceClockByGameMinutes(
        createInitialClockState(0),
        GAME_MINUTES_PER_DAY * 7,
      );
      const nextMondayParts = getClockParts(
        nextMondayResult.state.totalGameMinutes,
      );
      assertEqual(nextMondayParts.dayNumber, 8);
      assertEqual(nextMondayParts.weekday, "Monday");
    },
  },
];
