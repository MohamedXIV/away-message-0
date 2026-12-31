import type { ParcelOrder, ShopStockState } from "../../activities/contracts";
import {
  createInitialEmploymentState,
  type CareerTierLevel,
  type EmploymentRecord,
  type EmploymentState,
} from "../../activities/employmentSystem";
import {
  DEFAULT_STARTING_ENERGY,
  createInitialShopStock,
} from "../../activities/initialActivityCatalog";
import {
  createInitialSilhouetteProgress,
  type SilhouetteArcState,
} from "../../activities/silhouetteTownfolk";
import {
  createDefaultProtagonistProfile,
  validateCharacterDraft,
} from "../../characters/characterCreation";
import type { CharacterProfile } from "../../characters/contracts";
import type {
  ItemInstance,
  ItemLocation,
  TerminalDisposition,
} from "../../items/contracts";
import { createInitialItemInstances } from "../../items/initialItemCatalog";
import {
  createInitialRelationships,
  type RelationshipState,
} from "../../narrative/npcSchedules";
import {
  CLOCK_SPEED_OPTIONS,
  WEEKDAYS,
  type ClockSpeedMultiplier,
  type Weekday,
  type WorldClockState,
} from "../clock/worldClock";
import type { CanonicalSimulationState } from "../engine/SimulationEngine";
import {
  createInitialMotelLease,
  type MotelLeaseState,
} from "../motelLease";

export const SAVE_NAMESPACE = "away-message-0" as const;
export const CURRENT_SAVE_SCHEMA_VERSION = 1 as const;
export const DEFAULT_SAVE_SLOT_ID = "slot_1";
export const DEFAULT_STARTING_CASH_CENTS = 2000;

const VALID_DISPOSITIONS: readonly TerminalDisposition[] = [
  "consumed",
  "discarded",
  "lost",
  "delivered",
];

export interface SaveSimulationSnapshotV1 {
  readonly clock: WorldClockState;
  readonly cashCents: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly itemInstances?: readonly ItemInstance[];
  readonly energy?: number;
  readonly studyScore?: number;
  readonly shopStock?: ShopStockState;
  readonly parcels?: readonly ParcelOrder[];
  readonly workedJobKeys?: readonly string[];
  readonly nextItemSeq?: number;
  readonly protagonist?: CharacterProfile;
  readonly relationships?: readonly RelationshipState[];
  readonly studentRank?: number | null;
  readonly completedExamDays?: readonly number[];
  readonly motelLease?: MotelLeaseState;
  readonly employment?: EmploymentState;
  readonly silhouetteProgress?: readonly SilhouetteArcState[];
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

function isCleanId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !value.includes(":");
}

function parseItemLocation(raw: unknown): ItemLocation | null {
  if (!isRecord(raw) || typeof raw.kind !== "string") {
    return null;
  }

  switch (raw.kind) {
    case "carried":
      return isCleanId(raw.actorId)
        ? { kind: "carried", actorId: raw.actorId }
        : null;
    case "container":
      return isCleanId(raw.containerId)
        ? { kind: "container", containerId: raw.containerId }
        : null;
    case "place": {
      if (!isCleanId(raw.placeId)) {
        return null;
      }
      if (raw.viewId !== undefined && !isCleanId(raw.viewId)) {
        return null;
      }
      return raw.viewId !== undefined
        ? { kind: "place", placeId: raw.placeId, viewId: raw.viewId }
        : { kind: "place", placeId: raw.placeId };
    }
    case "disposed": {
      const disp = raw.disposition;
      const minute = raw.disposedAtGameMinute;
      if (
        typeof disp !== "string" ||
        !(VALID_DISPOSITIONS as readonly string[]).includes(disp) ||
        typeof minute !== "number" ||
        !Number.isFinite(minute) ||
        minute < 0
      ) {
        return null;
      }
      return {
        kind: "disposed",
        disposition: disp as TerminalDisposition,
        disposedAtGameMinute: Math.floor(minute),
      };
    }
    default:
      return null;
  }
}

function parseItemInstances(raw: unknown): readonly ItemInstance[] | null {
  if (raw === undefined) {
    return createInitialItemInstances();
  }

  if (!Array.isArray(raw)) {
    return null;
  }

  const parsed: ItemInstance[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      return null;
    }
    if (!isCleanId(entry.instanceId) || !isCleanId(entry.definitionId)) {
      return null;
    }
    const location = parseItemLocation(entry.location);
    if (!location) {
      return null;
    }
    parsed.push({
      instanceId: entry.instanceId,
      definitionId: entry.definitionId,
      location,
    });
  }

  return parsed;
}

function parseShopStock(raw: unknown): ShopStockState | null {
  if (raw === undefined) {
    return createInitialShopStock();
  }
  if (!isRecord(raw)) {
    return null;
  }

  const result: Record<string, Record<string, number>> = {};
  for (const [shopId, items] of Object.entries(raw)) {
    if (!isCleanId(shopId) || !isRecord(items)) {
      return null;
    }
    const shopMap: Record<string, number> = {};
    for (const [defId, qty] of Object.entries(items)) {
      if (
        !isCleanId(defId) ||
        typeof qty !== "number" ||
        !Number.isFinite(qty) ||
        qty < 0
      ) {
        return null;
      }
      shopMap[defId] = Math.floor(qty);
    }
    result[shopId] = shopMap;
  }
  return result;
}

function parseParcels(raw: unknown): readonly ParcelOrder[] | null {
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    return null;
  }

  const parsed: ParcelOrder[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      return null;
    }
    if (
      !isCleanId(entry.parcelId) ||
      !isCleanId(entry.definitionId) ||
      typeof entry.label !== "string" ||
      typeof entry.priceCents !== "number" ||
      typeof entry.orderedAtGameMinute !== "number" ||
      typeof entry.deliverAtGameMinute !== "number" ||
      !isCleanId(entry.deliveryPlaceId) ||
      !isCleanId(entry.deliveryViewId) ||
      (entry.status !== "in_transit" && entry.status !== "delivered_at_door")
    ) {
      return null;
    }
    if (
      entry.itemInstanceId !== undefined &&
      !isCleanId(entry.itemInstanceId)
    ) {
      return null;
    }

    parsed.push({
      parcelId: entry.parcelId,
      definitionId: entry.definitionId,
      label: entry.label,
      priceCents: Math.max(0, Math.floor(entry.priceCents)),
      orderedAtGameMinute: Math.max(0, Math.floor(entry.orderedAtGameMinute)),
      deliverAtGameMinute: Math.max(0, Math.floor(entry.deliverAtGameMinute)),
      deliveryPlaceId: entry.deliveryPlaceId,
      deliveryViewId: entry.deliveryViewId,
      status: entry.status,
      ...(entry.itemInstanceId !== undefined
        ? { itemInstanceId: entry.itemInstanceId }
        : {}),
    });
  }

  return parsed;
}

function parseProtagonist(raw: unknown): CharacterProfile | null {
  if (raw === undefined) {
    return createDefaultProtagonistProfile();
  }
  if (!isRecord(raw) || typeof raw.displayName !== "string") {
    return null;
  }
  if (!isRecord(raw.baseAttributes) || !isRecord(raw.appearance)) {
    return null;
  }

  const attrs = raw.baseAttributes;
  const app = raw.appearance;
  if (
    typeof attrs.intellect !== "number" ||
    typeof attrs.charm !== "number" ||
    typeof attrs.appearance !== "number" ||
    typeof attrs.composure !== "number" ||
    typeof attrs.savvy !== "number" ||
    !isCleanId(app.hairstyle) ||
    !isCleanId(app.outfit) ||
    !isCleanId(app.accessory) ||
    !isCleanId(app.portrait_frame) ||
    !Array.isArray(raw.traitIds) ||
    !Array.isArray(raw.perkIds)
  ) {
    return null;
  }

  const traitIds = raw.traitIds.filter((id): id is string => isCleanId(id));
  const perkIds = raw.perkIds.filter((id): id is string => isCleanId(id));

  const validated = validateCharacterDraft({
    displayName: raw.displayName,
    allocatedAttributes: {
      intellect: attrs.intellect,
      charm: attrs.charm,
      appearance: attrs.appearance,
      composure: attrs.composure,
      savvy: attrs.savvy,
    },
    traitIds,
    perkIds,
    appearance: {
      hairstyle: app.hairstyle,
      outfit: app.outfit,
      accessory: app.accessory,
      portrait_frame: app.portrait_frame,
    },
  });

  return validated.resolvedProfile;
}

function parseRelationships(
  raw: unknown,
): readonly RelationshipState[] | null {
  if (raw === undefined) {
    return createInitialRelationships();
  }
  if (!Array.isArray(raw)) {
    return null;
  }

  const parsed: RelationshipState[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      return null;
    }
    if (
      !isCleanId(entry.npcId) ||
      typeof entry.affinity !== "number" ||
      !Number.isFinite(entry.affinity) ||
      typeof entry.trust !== "number" ||
      !Number.isFinite(entry.trust) ||
      (entry.lastSpokenDay !== null &&
        typeof entry.lastSpokenDay !== "number")
    ) {
      return null;
    }

    parsed.push({
      npcId: entry.npcId,
      affinity: Math.max(-100, Math.min(100, Math.round(entry.affinity))),
      trust: Math.max(0, Math.min(100, Math.round(entry.trust))),
      lastSpokenDay:
        entry.lastSpokenDay === null ? null : Math.floor(entry.lastSpokenDay),
    });
  }

  return parsed;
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
      itemInstances: state.itemInstances.map((instance) => ({
        instanceId: instance.instanceId,
        definitionId: instance.definitionId,
        location: { ...instance.location },
      })),
      energy: state.energy,
      studyScore: state.studyScore,
      shopStock: state.shopStock,
      parcels: state.parcels.map((parcel) => ({ ...parcel })),
      workedJobKeys: [...state.workedJobKeys],
      nextItemSeq: state.nextItemSeq,
      protagonist: {
        ...state.protagonist,
        baseAttributes: { ...state.protagonist.baseAttributes },
        effectiveAttributes: { ...state.protagonist.effectiveAttributes },
        traitIds: [...state.protagonist.traitIds],
        perkIds: [...state.protagonist.perkIds],
        appearance: { ...state.protagonist.appearance },
        modifiers: state.protagonist.modifiers.map((m) => ({ ...m })),
      },
      relationships: state.relationships.map((rel) => ({ ...rel })),
      studentRank: state.studentRank,
      completedExamDays: [...state.completedExamDays],
      motelLease: { ...state.motelLease },
      employment: {
        records: Object.fromEntries(
          Object.entries(state.employment.records).map(([jobId, rec]) => [
            jobId,
            { ...rec, scheduledDays: [...rec.scheduledDays] },
          ]),
        ),
        lastRolloverEvaluatedDay: state.employment.lastRolloverEvaluatedDay,
      },
      silhouetteProgress: state.silhouetteProgress.map((s) => ({ ...s })),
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

  const itemInstances = parseItemInstances(raw.simulation.itemInstances);
  const shopStock = parseShopStock(raw.simulation.shopStock);
  const parcels = parseParcels(raw.simulation.parcels);
  const protagonist = parseProtagonist(raw.simulation.protagonist);
  const relationships = parseRelationships(raw.simulation.relationships);

  if (
    !itemInstances ||
    !shopStock ||
    !parcels ||
    !protagonist ||
    !relationships
  ) {
    return null;
  }

  const rawEnergy = raw.simulation.energy;
  const energy =
    rawEnergy === undefined
      ? DEFAULT_STARTING_ENERGY
      : typeof rawEnergy === "number" && Number.isFinite(rawEnergy)
        ? Math.max(0, Math.min(100, Math.round(rawEnergy)))
        : null;

  const rawStudy = raw.simulation.studyScore;
  const studyScore =
    rawStudy === undefined
      ? 0
      : typeof rawStudy === "number" && Number.isFinite(rawStudy) && rawStudy >= 0
        ? Math.floor(rawStudy)
        : null;

  const rawWorked = raw.simulation.workedJobKeys;
  const workedJobKeys =
    rawWorked === undefined
      ? []
      : Array.isArray(rawWorked) &&
          rawWorked.every((key) => typeof key === "string")
        ? (rawWorked as string[])
        : null;

  const rawSeq = raw.simulation.nextItemSeq;
  const nextItemSeq =
    rawSeq === undefined
      ? 0
      : typeof rawSeq === "number" && Number.isFinite(rawSeq) && rawSeq >= 0
        ? Math.floor(rawSeq)
        : null;

  const rawRank = raw.simulation.studentRank;
  const studentRank =
    rawRank === undefined || rawRank === null
      ? null
      : typeof rawRank === "number" && Number.isFinite(rawRank) && rawRank >= 1
        ? Math.floor(rawRank)
        : undefined;

  const rawExams = raw.simulation.completedExamDays;
  const completedExamDays =
    rawExams === undefined
      ? []
      : Array.isArray(rawExams) &&
          rawExams.every(
            (day) => typeof day === "number" && Number.isFinite(day) && day >= 1,
          )
        ? (rawExams as number[]).map((day) => Math.floor(day))
        : null;

  if (
    energy === null ||
    studyScore === null ||
    workedJobKeys === null ||
    nextItemSeq === null ||
    studentRank === undefined ||
    completedExamDays === null
  ) {
    return null;
  }

  const rawLease = raw.simulation.motelLease;
  let motelLease = createInitialMotelLease();
  if (rawLease !== undefined) {
    if (
      !isRecord(rawLease) ||
      typeof rawLease.motelName !== "string" ||
      typeof rawLease.roomLabel !== "string" ||
      typeof rawLease.weeklyRentCents !== "number" ||
      typeof rawLease.nextDueDay !== "number" ||
      typeof rawLease.weeksPaidCount !== "number"
    ) {
      return null;
    }
    motelLease = {
      motelName: rawLease.motelName,
      roomLabel: rawLease.roomLabel,
      weeklyRentCents: Math.max(0, Math.floor(rawLease.weeklyRentCents)),
      nextDueDay: Math.max(1, Math.floor(rawLease.nextDueDay)),
      weeksPaidCount: Math.max(0, Math.floor(rawLease.weeksPaidCount)),
      lastPaidDay:
        typeof rawLease.lastPaidDay === "number"
          ? Math.floor(rawLease.lastPaidDay)
          : null,
    };
  }

  const employment = parseEmploymentState(raw.simulation.employment);
  const silhouetteProgress = parseSilhouetteProgress(
    raw.simulation.silhouetteProgress,
  );
  if (!employment || !silhouetteProgress) {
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
      itemInstances,
      energy,
      studyScore,
      shopStock,
      parcels,
      workedJobKeys,
      nextItemSeq,
      protagonist,
      relationships,
      studentRank,
      completedExamDays,
      motelLease,
      employment,
      silhouetteProgress,
    },
  };
}

function parseEmploymentState(raw: unknown): EmploymentState | null {
  if (raw === undefined) {
    return createInitialEmploymentState();
  }
  if (!isRecord(raw) || !isRecord(raw.records)) {
    return null;
  }
  const base = createInitialEmploymentState();
  const parsedRecords: Record<string, EmploymentRecord> = { ...base.records };
  for (const [jobId, rec] of Object.entries(raw.records)) {
    if (!isCleanId(jobId) || !isRecord(rec)) {
      return null;
    }
    const rawTier = typeof rec.tier === "number" ? Math.floor(rec.tier) : 1;
    const tier: CareerTierLevel =
      rawTier >= 3 ? 3 : rawTier === 2 ? 2 : 1;
    const rawDays = Array.isArray(rec.scheduledDays)
      ? rec.scheduledDays.filter(
          (d): d is Weekday =>
            typeof d === "string" && (WEEKDAYS as readonly string[]).includes(d),
        )
      : [];
    parsedRecords[jobId] = {
      jobId,
      hired: Boolean(rec.hired),
      hiredDay: typeof rec.hiredDay === "number" ? Math.floor(rec.hiredDay) : null,
      tier,
      bossReputation:
        typeof rec.bossReputation === "number"
          ? Math.max(0, Math.min(100, Math.round(rec.bossReputation)))
          : 55,
      scheduledDays: rawDays,
      shiftsCompleted:
        typeof rec.shiftsCompleted === "number"
          ? Math.max(0, Math.floor(rec.shiftsCompleted))
          : 0,
      onTimeStreak:
        typeof rec.onTimeStreak === "number"
          ? Math.max(0, Math.floor(rec.onTimeStreak))
          : 0,
      missedShiftsCount:
        typeof rec.missedShiftsCount === "number"
          ? Math.max(0, Math.floor(rec.missedShiftsCount))
          : 0,
      lastWorkedDay:
        typeof rec.lastWorkedDay === "number"
          ? Math.floor(rec.lastWorkedDay)
          : null,
      examPassDay:
        typeof rec.examPassDay === "number"
          ? Math.floor(rec.examPassDay)
          : null,
    };
  }
  return {
    records: parsedRecords,
    lastRolloverEvaluatedDay:
      typeof raw.lastRolloverEvaluatedDay === "number"
        ? Math.max(1, Math.floor(raw.lastRolloverEvaluatedDay))
        : 1,
  };
}

function parseSilhouetteProgress(
  raw: unknown,
): readonly SilhouetteArcState[] | null {
  if (raw === undefined) {
    return createInitialSilhouetteProgress();
  }
  if (!Array.isArray(raw)) {
    return null;
  }
  const parsed: SilhouetteArcState[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || !isCleanId(entry.silhouetteId)) {
      return null;
    }
    const rawStage = typeof entry.stage === "number" ? Math.floor(entry.stage) : 0;
    const stage = Math.max(0, Math.min(3, rawStage)) as 0 | 1 | 2 | 3;
    parsed.push({
      silhouetteId: entry.silhouetteId,
      stage,
      encounters:
        typeof entry.encounters === "number"
          ? Math.max(0, Math.floor(entry.encounters))
          : 0,
      lastSpokenDay:
        typeof entry.lastSpokenDay === "number"
          ? Math.floor(entry.lastSpokenDay)
          : null,
    });
  }
  return parsed;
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
