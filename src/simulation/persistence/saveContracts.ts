import {
  CLOCK_SPEED_OPTIONS,
  type ClockSpeedMultiplier,
  type WorldClockState,
} from "../clock/worldClock";
import type { CanonicalSimulationState } from "../engine/SimulationEngine";

export const SAVE_NAMESPACE = "away-message-0" as const;
export const CURRENT_SAVE_SCHEMA_VERSION = 1 as const;
export const DEFAULT_SAVE_SLOT_ID = "slot_1";
export const DEFAULT_STARTING_CASH_CENTS = 2000;

export interface SaveSimulationSnapshotV1 {
  readonly clock: WorldClockState;
  readonly cashCents: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
}

export interface SaveDocumentV1 {
  readonly namespace: typeof SAVE_NAMESPACE;
  readonly schemaVersion: 1;
  readonly slotId: string;
  readonly savedAtIso: string;
  readonly simulation: SaveSimulationSnapshotV1;
}

export type SaveDocument = SaveDocumentV1;

export type SaveMigrationStep = (
  raw: Record<string, unknown>,
) => Record<string, unknown>;

export type SaveParseResult =
  | {
      readonly ok: true;
      readonly save: SaveDocument;
      readonly migratedFromVersion: number | null;
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidSlotId(slotId: string): boolean {
  return (
    slotId.length > 0 &&
    !slotId.includes(":") &&
    /^[a-zA-Z0-9_-]+$/.test(slotId)
  );
}

function isValidClockSpeed(value: unknown): value is ClockSpeedMultiplier {
  return (
    typeof value === "number" &&
    (CLOCK_SPEED_OPTIONS as readonly number[]).includes(value)
  );
}

export function buildSaveStorageKey(slotId = DEFAULT_SAVE_SLOT_ID): string {
  if (!isValidSlotId(slotId)) {
    throw new Error(
      `Invalid save slotId "${slotId}". Slot IDs must be alphanumeric/underscore/hyphen and must not contain colons.`,
    );
  }

  return `${SAVE_NAMESPACE}_save_${slotId}`;
}

export function createSaveDocument(
  state: CanonicalSimulationState,
  slotId = DEFAULT_SAVE_SLOT_ID,
  savedAtIso = new Date().toISOString(),
): SaveDocument {
  if (!isValidSlotId(slotId)) {
    throw new Error(
      `Invalid save slotId "${slotId}". Slot IDs must not contain colons.`,
    );
  }

  return {
    namespace: SAVE_NAMESPACE,
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId,
    savedAtIso,
    simulation: {
      clock: {
        totalGameMinutes: state.clock.totalGameMinutes,
        fractionalRealMs: state.clock.fractionalRealMs,
        paused: state.clock.paused,
        speedMultiplier: state.clock.speedMultiplier,
      },
      cashCents: state.cashCents,
      activePlaceId: state.activePlaceId,
      activeViewId: state.activeViewId,
    },
  };
}

export function serializeSaveDocument(save: SaveDocument): string {
  return JSON.stringify(save);
}

function validateV1Document(raw: Record<string, unknown>): SaveDocument | null {
  if (raw.namespace !== SAVE_NAMESPACE) {
    return null;
  }

  if (raw.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION) {
    return null;
  }

  if (typeof raw.slotId !== "string" || !isValidSlotId(raw.slotId)) {
    return null;
  }

  if (typeof raw.savedAtIso !== "string" || raw.savedAtIso.length === 0) {
    return null;
  }

  if (!isRecord(raw.simulation) || !isRecord(raw.simulation.clock)) {
    return null;
  }

  const clock = raw.simulation.clock;
  if (
    typeof clock.totalGameMinutes !== "number" ||
    !Number.isFinite(clock.totalGameMinutes) ||
    clock.totalGameMinutes < 0 ||
    typeof clock.fractionalRealMs !== "number" ||
    !Number.isFinite(clock.fractionalRealMs) ||
    clock.fractionalRealMs < 0 ||
    typeof clock.paused !== "boolean" ||
    !isValidClockSpeed(clock.speedMultiplier)
  ) {
    return null;
  }

  const rawCash = raw.simulation.cashCents;
  const cashCents =
    rawCash === undefined
      ? DEFAULT_STARTING_CASH_CENTS
      : typeof rawCash === "number" &&
          Number.isFinite(rawCash) &&
          rawCash >= 0
        ? Math.floor(rawCash)
        : null;

  if (cashCents === null) {
    return null;
  }

  const activePlaceId = raw.simulation.activePlaceId;
  const activeViewId = raw.simulation.activeViewId;

  if (
    (activePlaceId !== null && typeof activePlaceId !== "string") ||
    (activeViewId !== null && typeof activeViewId !== "string")
  ) {
    return null;
  }

  return {
    namespace: SAVE_NAMESPACE,
    schemaVersion: 1,
    slotId: raw.slotId,
    savedAtIso: raw.savedAtIso,
    simulation: {
      clock: {
        totalGameMinutes: Math.floor(clock.totalGameMinutes),
        fractionalRealMs: clock.fractionalRealMs,
        paused: clock.paused,
        speedMultiplier: clock.speedMultiplier,
      },
      cashCents,
      activePlaceId,
      activeViewId,
    },
  };
}

export function deserializeAndMigrateSave(
  rawJson: string,
  migrations: Readonly<Record<number, SaveMigrationStep>> = {},
): SaveParseResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "Save data is not valid JSON." };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: "Save data root must be an object." };
  }

  if (parsed.namespace !== SAVE_NAMESPACE) {
    return {
      ok: false,
      error: `Unsupported save namespace. Expected "${SAVE_NAMESPACE}".`,
    };
  }

  const initialVersion = parsed.schemaVersion;
  if (
    typeof initialVersion !== "number" ||
    !Number.isInteger(initialVersion) ||
    initialVersion < 0
  ) {
    return { ok: false, error: "Invalid save schemaVersion." };
  }

  if (initialVersion > CURRENT_SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Save schemaVersion ${initialVersion} is newer than supported version ${CURRENT_SAVE_SCHEMA_VERSION}.`,
    };
  }

  let working = parsed;
  let currentVersion = initialVersion;

  while (currentVersion < CURRENT_SAVE_SCHEMA_VERSION) {
    const step = migrations[currentVersion];

    if (!step) {
      return {
        ok: false,
        error: `Missing save migration step from schemaVersion ${currentVersion} to ${currentVersion + 1}.`,
      };
    }

    working = step(working);
    currentVersion += 1;
  }

  const validated = validateV1Document(working);
  if (!validated) {
    return {
      ok: false,
      error: "Save document failed v1 schema validation.",
    };
  }

  return {
    ok: true,
    save: validated,
    migratedFromVersion:
      initialVersion < CURRENT_SAVE_SCHEMA_VERSION ? initialVersion : null,
  };
}
