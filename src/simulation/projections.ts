import type {
  ContainerOwnerKind,
  ItemCategory,
} from "../items/contracts";
import type {
  ClockSpeedMultiplier,
  Weekday,
} from "./clock/worldClock";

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

export interface HudProjection {
  readonly revision: number;
  readonly simulationStatus: SimulationStatus;
  readonly clock: ClockProjection;
  readonly cashCents: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
  readonly lastNotice: string | null;
  readonly inventory: InventoryProjection;
}

export interface PlaceFocusProjection {
  readonly revision: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
}
