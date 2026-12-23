import type { Weekday } from "../simulation/clock/worldClock";
import type { OpeningHoursWindow } from "../world/contracts";

export interface ShopStockEntry {
  readonly definitionId: string;
  readonly priceCents: number;
  readonly initialStock: number;
}

export interface ShopDefinition {
  readonly shopId: string;
  readonly displayName: string;
  readonly placeId: string;
  readonly openingHours?: readonly OpeningHoursWindow[];
  readonly stock: readonly ShopStockEntry[];
}

export type ParcelStatus = "in_transit" | "delivered_at_door";

export interface ParcelOrder {
  readonly parcelId: string;
  readonly definitionId: string;
  readonly label: string;
  readonly priceCents: number;
  readonly orderedAtGameMinute: number;
  readonly deliverAtGameMinute: number;
  readonly deliveryPlaceId: string;
  readonly deliveryViewId: string;
  readonly status: ParcelStatus;
  readonly itemInstanceId?: string;
}

export interface JobShiftDefinition {
  readonly jobId: string;
  readonly displayName: string;
  readonly placeId: string;
  readonly days: readonly Weekday[];
  readonly earliestStartMinute: number;
  readonly latestStartMinute: number;
  readonly durationMinutes: number;
  readonly payCents: number;
  readonly energyCost: number;
}

export interface PlaceActivityDefinition {
  readonly activityId: string;
  readonly displayName: string;
  readonly placeId: string;
  readonly durationMinutes: number;
  readonly energyDelta: number;
  readonly studyProgressDelta: number;
  readonly description: string;
}

export interface ActivityCatalog {
  readonly shops: readonly ShopDefinition[];
  readonly jobs: readonly JobShiftDefinition[];
  readonly activities: readonly PlaceActivityDefinition[];
}

export type ShopStockState = Readonly<
  Record<string, Readonly<Record<string, number>>>
>;
