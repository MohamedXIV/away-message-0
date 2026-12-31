import type { ProjectedEmploymentJob } from "../activities/employmentSystem";
import type { ProjectedAmbientSilhouette } from "../activities/silhouetteTownfolk";
import type {
  CharacterAppearance,
  CharacterExpression,
  CoreAttributes,
  ProtagonistBasePresetId,
} from "../characters/contracts";
import type {
  ContainerOwnerKind,
  ItemCategory,
} from "../items/contracts";
import type { ActiveDialogueTurn } from "../narrative/dialogueSeam";
import type { ExamKind } from "../narrative/examCycle";
import type {
  ClockSpeedMultiplier,
  Weekday,
} from "./clock/worldClock";
import type { MotelLeaseProjection } from "./motelLease";

export type SimulationStatus = "starting" | "running" | "stopped" | "error";

export interface ClockProjection {
  readonly dayNumber: number;
  readonly weekday: Weekday;
  readonly hour: number;
  readonly minute: number;
  readonly minuteOfDay: number;
  readonly totalGameMinutes: number;
  readonly formattedTime: string;
  readonly formattedDay: string;
  readonly paused: boolean;
  readonly speedMultiplier: ClockSpeedMultiplier;
}

export interface ProjectedItemSummary {
  readonly instanceId: string;
  readonly definitionId: string;
  readonly displayName: string;
  readonly category: ItemCategory;
  readonly consumable: boolean;
}

export interface ProjectedContainerSummary {
  readonly containerId: string;
  readonly displayName: string;
  readonly ownerKind: ContainerOwnerKind;
  readonly maxItems: number;
  readonly items: readonly ProjectedItemSummary[];
}

export interface InventoryProjection {
  readonly carriedItems: readonly ProjectedItemSummary[];
  readonly placeItems: readonly ProjectedItemSummary[];
  readonly accessibleContainers: readonly ProjectedContainerSummary[];
  readonly disposedCount: number;
}

export interface ProjectedShopItem {
  readonly definitionId: string;
  readonly displayName: string;
  readonly priceCents: number;
  readonly remainingStock: number;
}

export interface ProjectedShopSummary {
  readonly shopId: string;
  readonly displayName: string;
  readonly isOpen: boolean;
  readonly items: readonly ProjectedShopItem[];
}

export interface ProjectedJobSummary {
  readonly jobId: string;
  readonly displayName: string;
  readonly durationMinutes: number;
  readonly payCents: number;
  readonly energyCost: number;
  readonly canWorkNow: boolean;
  readonly availabilityNote: string | null;
}

export interface ProjectedActivitySummary {
  readonly activityId: string;
  readonly displayName: string;
  readonly durationMinutes: number;
  readonly energyDelta: number;
  readonly studyProgressDelta: number;
}

export interface ActivitiesProjection {
  readonly energy: number;
  readonly studyScore: number;
  readonly shops: readonly ProjectedShopSummary[];
  readonly jobs: readonly ProjectedJobSummary[];
  readonly employment: readonly ProjectedEmploymentJob[];
  readonly activities: readonly ProjectedActivitySummary[];
  readonly inTransitParcelCount: number;
  readonly nextParcelEtaMinutes: number | null;
}

export interface ProtagonistSummaryProjection {
  readonly displayName: string;
  readonly protagonistPresetId?: ProtagonistBasePresetId;
  readonly baseAttributes: CoreAttributes;
  readonly effectiveAttributes: CoreAttributes;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
  readonly appearance: CharacterAppearance;
  readonly expression: CharacterExpression;
}

export interface ProjectedNpcPresence {
  readonly npcId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly viewId: string | null;
  readonly activityLabel: string;
  readonly expression: CharacterExpression;
  readonly affinity: number;
  readonly trust: number;
}

export interface ExamStatusProjection {
  readonly studentRank: number | null;
  readonly nextExamKind: ExamKind;
  readonly nextExamDayNumber: number;
  readonly daysUntilExam: number;
}

export interface NarrativeProjection {
  readonly presentNpcs: readonly ProjectedNpcPresence[];
  readonly ambientSilhouettes: readonly ProjectedAmbientSilhouette[];
  readonly activeDialogue: ActiveDialogueTurn | null;
  readonly exam: ExamStatusProjection;
}

export interface HudProjection {
  readonly revision: number;
  readonly simulationStatus: SimulationStatus;
  readonly clock: ClockProjection;
  readonly cashCents: number;
  readonly motelLease: MotelLeaseProjection;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
  readonly lastNotice: string | null;
  readonly inventory: InventoryProjection;
  readonly activities: ActivitiesProjection;
  readonly protagonist: ProtagonistSummaryProjection;
  readonly narrative: NarrativeProjection;
}

export interface PlaceFocusProjection {
  readonly revision: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
}
