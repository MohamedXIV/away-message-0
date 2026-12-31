import type { ItemCatalog, ItemInstance } from "../items/contracts";
import { PLAYER_BACKPACK_CONTAINER_ID } from "../items/initialItemCatalog";
import {
  findContainerDefinition,
  findItemDefinition,
} from "../items/inventory";
import { getClockParts } from "../simulation/clock/worldClock";
import type {
  ActivitiesProjection,
  ProjectedJobSummary,
  ProjectedShopSummary,
} from "../simulation/projections";
import type { OpeningHoursWindow } from "../world/contracts";
import type { WorldRegistry } from "../world/registry";
import { formatMinuteOfDay } from "../world/schedule";
import { formatCurrencyCents } from "../world/transit";
import type {
  ActivityCatalog,
  ParcelOrder,
  ShopStockState,
} from "./contracts";
import {
  DEFAULT_PARCEL_DELIVERY_MINUTES,
  DEFAULT_PARCEL_PRICE_CENTS,
} from "./initialActivityCatalog";
import {
  buildEmploymentProjections,
  createInitialEmploymentState,
  type EmploymentState,
} from "./employmentSystem";

function hasColon(value: string): boolean {
  return value.includes(":");
}

export function clampEnergy(energy: number): number {
  return Math.max(0, Math.min(100, Math.round(energy)));
}

export function isWindowOpen(
  windows: readonly OpeningHoursWindow[] | undefined,
  totalGameMinutes: number,
): boolean {
  if (!windows || windows.length === 0) {
    return true;
  }

  const parts = getClockParts(totalGameMinutes);
  return windows.some(
    (window) =>
      window.days.includes(parts.weekday) &&
      parts.minuteOfDay >= window.openMinuteOfDay &&
      parts.minuteOfDay < window.closeMinuteOfDay,
  );
}

export function validateActivityCatalog(
  catalog: ActivityCatalog,
  itemCatalog: ItemCatalog,
  worldRegistry: WorldRegistry,
): readonly string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const shop of catalog.shops) {
    if (!shop.shopId || hasColon(shop.shopId) || seenIds.has(shop.shopId)) {
      errors.push(`Invalid or duplicate shopId "${shop.shopId}".`);
    }
    seenIds.add(shop.shopId);

    if (!worldRegistry.getPlace(shop.placeId)) {
      errors.push(
        `Shop "${shop.shopId}" references unknown placeId "${shop.placeId}".`,
      );
    }

    for (const entry of shop.stock) {
      if (!findItemDefinition(itemCatalog, entry.definitionId)) {
        errors.push(
          `Shop "${shop.shopId}" references unknown item definitionId "${entry.definitionId}".`,
        );
      }
      if (entry.priceCents < 0 || entry.initialStock < 0) {
        errors.push(
          `Shop "${shop.shopId}" item "${entry.definitionId}" has negative price or stock.`,
        );
      }
    }
  }

  for (const job of catalog.jobs) {
    if (!job.jobId || hasColon(job.jobId) || seenIds.has(job.jobId)) {
      errors.push(`Invalid or duplicate jobId "${job.jobId}".`);
    }
    seenIds.add(job.jobId);

    if (!worldRegistry.getPlace(job.placeId)) {
      errors.push(
        `Job "${job.jobId}" references unknown placeId "${job.placeId}".`,
      );
    }
    if (job.durationMinutes <= 0 || job.payCents <= 0) {
      errors.push(`Job "${job.jobId}" must have positive duration and pay.`);
    }
  }

  for (const activity of catalog.activities) {
    if (
      !activity.activityId ||
      hasColon(activity.activityId) ||
      seenIds.has(activity.activityId)
    ) {
      errors.push(`Invalid or duplicate activityId "${activity.activityId}".`);
    }
    seenIds.add(activity.activityId);

    if (!worldRegistry.getPlace(activity.placeId)) {
      errors.push(
        `Activity "${activity.activityId}" references unknown placeId "${activity.placeId}".`,
      );
    }
    if (activity.durationMinutes <= 0) {
      errors.push(
        `Activity "${activity.activityId}" must have positive duration.`,
      );
    }
  }

  return errors;
}

export interface PurchaseResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly notice?: string;
  readonly cashCents: number;
  readonly shopStock: ShopStockState;
  readonly itemInstances: readonly ItemInstance[];
  readonly nextItemSeq: number;
}

export function buyShopItem(params: {
  readonly shopId: string;
  readonly definitionId: string;
  readonly activePlaceId: string | null;
  readonly totalGameMinutes: number;
  readonly cashCents: number;
  readonly shopStock: ShopStockState;
  readonly itemInstances: readonly ItemInstance[];
  readonly nextItemSeq: number;
  readonly activityCatalog: ActivityCatalog;
  readonly itemCatalog: ItemCatalog;
}): PurchaseResult {
  const shop = params.activityCatalog.shops.find(
    (candidate) => candidate.shopId === params.shopId,
  );
  if (!shop) {
    return { ...params, ok: false, reason: "Shop not found." };
  }

  if (params.activePlaceId !== shop.placeId) {
    return {
      ...params,
      ok: false,
      reason: `You must be at ${shop.displayName} to shop there.`,
    };
  }

  if (!isWindowOpen(shop.openingHours, params.totalGameMinutes)) {
    return {
      ...params,
      ok: false,
      reason: `${shop.displayName} is closed right now.`,
    };
  }

  const stockEntry = shop.stock.find(
    (entry) => entry.definitionId === params.definitionId,
  );
  if (!stockEntry) {
    return {
      ...params,
      ok: false,
      reason: `${shop.displayName} does not sell that item.`,
    };
  }

  const remaining = params.shopStock[shop.shopId]?.[params.definitionId] ?? 0;
  if (remaining <= 0) {
    return {
      ...params,
      ok: false,
      reason: "That item is currently out of stock.",
    };
  }

  if (params.cashCents < stockEntry.priceCents) {
    return {
      ...params,
      ok: false,
      reason: `Not enough cash (need ${formatCurrencyCents(stockEntry.priceCents)}).`,
    };
  }

  const backpack = findContainerDefinition(
    params.itemCatalog,
    PLAYER_BACKPACK_CONTAINER_ID,
  );
  const backpackCount = params.itemInstances.filter(
    (inst) =>
      inst.location.kind === "container" &&
      inst.location.containerId === PLAYER_BACKPACK_CONTAINER_ID,
  ).length;

  if (backpack && backpackCount >= backpack.maxItems) {
    return {
      ...params,
      ok: false,
      reason: `${backpack.displayName} is full (${backpack.maxItems}/${backpack.maxItems}).`,
    };
  }

  const nextSeq = params.nextItemSeq + 1;
  const newInstance: ItemInstance = {
    instanceId: `inst_bought_${nextSeq}`,
    definitionId: params.definitionId,
    location: {
      kind: "container",
      containerId: PLAYER_BACKPACK_CONTAINER_ID,
    },
  };

  const nextShopStock: ShopStockState = {
    ...params.shopStock,
    [shop.shopId]: {
      ...(params.shopStock[shop.shopId] ?? {}),
      [params.definitionId]: remaining - 1,
    },
  };

  const def = findItemDefinition(params.itemCatalog, params.definitionId);
  const itemLabel = def ? def.displayName : params.definitionId;

  return {
    ok: true,
    notice: `Bought ${itemLabel} from ${shop.displayName} for ${formatCurrencyCents(stockEntry.priceCents)}.`,
    cashCents: params.cashCents - stockEntry.priceCents,
    shopStock: nextShopStock,
    itemInstances: [...params.itemInstances, newInstance],
    nextItemSeq: nextSeq,
  };
}

export interface OrderParcelResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly notice?: string;
  readonly cashCents: number;
  readonly parcels: readonly ParcelOrder[];
  readonly nextItemSeq: number;
}

export function orderParcel(params: {
  readonly definitionId: string;
  readonly totalGameMinutes: number;
  readonly cashCents: number;
  readonly parcels: readonly ParcelOrder[];
  readonly nextItemSeq: number;
  readonly itemCatalog: ItemCatalog;
}): OrderParcelResult {
  const def = findItemDefinition(params.itemCatalog, params.definitionId);
  if (!def) {
    return { ...params, ok: false, reason: "Item not available for delivery." };
  }

  const priceCents = DEFAULT_PARCEL_PRICE_CENTS;
  if (params.cashCents < priceCents) {
    return {
      ...params,
      ok: false,
      reason: `Not enough cash to order parcel (${formatCurrencyCents(priceCents)}).`,
    };
  }

  const nextSeq = params.nextItemSeq + 1;
  const deliverAt = params.totalGameMinutes + DEFAULT_PARCEL_DELIVERY_MINUTES;
  const parcel: ParcelOrder = {
    parcelId: `parcel_${nextSeq}`,
    definitionId: def.definitionId,
    label: def.displayName,
    priceCents,
    orderedAtGameMinute: params.totalGameMinutes,
    deliverAtGameMinute: deliverAt,
    deliveryPlaceId: "place_home",
    deliveryViewId: "view_home_hallway",
    status: "in_transit",
  };

  return {
    ok: true,
    notice: `Ordered ${def.displayName} parcel (${formatCurrencyCents(priceCents)}). Delivers to Home Hallway in ${DEFAULT_PARCEL_DELIVERY_MINUTES}m.`,
    cashCents: params.cashCents - priceCents,
    parcels: [...params.parcels, parcel],
    nextItemSeq: nextSeq,
  };
}

export interface ParcelDeliveryTickResult {
  readonly parcels: readonly ParcelOrder[];
  readonly itemInstances: readonly ItemInstance[];
  readonly nextItemSeq: number;
  readonly deliveredLabels: readonly string[];
}

export function processParcelDeliveries(
  parcels: readonly ParcelOrder[],
  itemInstances: readonly ItemInstance[],
  currentGameMinute: number,
  nextItemSeq: number,
): ParcelDeliveryTickResult {
  let seq = nextItemSeq;
  const deliveredLabels: string[] = [];
  const spawned: ItemInstance[] = [];

  const nextParcels = parcels.map((parcel) => {
    if (
      parcel.status !== "in_transit" ||
      currentGameMinute < parcel.deliverAtGameMinute
    ) {
      return parcel;
    }

    seq += 1;
    const itemInstanceId = `inst_parcel_${seq}`;
    spawned.push({
      instanceId: itemInstanceId,
      definitionId: parcel.definitionId,
      location: {
        kind: "place",
        placeId: parcel.deliveryPlaceId,
        viewId: parcel.deliveryViewId,
      },
    });
    deliveredLabels.push(parcel.label);

    return {
      ...parcel,
      status: "delivered_at_door" as const,
      itemInstanceId,
    };
  });

  if (spawned.length === 0) {
    return {
      parcels,
      itemInstances,
      nextItemSeq,
      deliveredLabels,
    };
  }

  return {
    parcels: nextParcels,
    itemInstances: [...itemInstances, ...spawned],
    nextItemSeq: seq,
    deliveredLabels,
  };
}

export function buildJobDayKey(dayNumber: number, jobId: string): string {
  return `day_${dayNumber}_${jobId}`;
}

export function buildActivitiesProjection(params: {
  readonly activePlaceId: string | null;
  readonly totalGameMinutes: number;
  readonly energy: number;
  readonly studyScore: number;
  readonly shopStock: ShopStockState;
  readonly parcels: readonly ParcelOrder[];
  readonly workedJobKeys: readonly string[];
  readonly activityCatalog: ActivityCatalog;
  readonly itemCatalog: ItemCatalog;
  readonly employment?: EmploymentState;
  readonly daysUntilExam?: number;
}): ActivitiesProjection {
  const parts = getClockParts(params.totalGameMinutes);

  const shops: ProjectedShopSummary[] = params.activityCatalog.shops
    .filter((shop) => shop.placeId === params.activePlaceId)
    .map((shop) => ({
      shopId: shop.shopId,
      displayName: shop.displayName,
      isOpen: isWindowOpen(shop.openingHours, params.totalGameMinutes),
      items: shop.stock.map((entry) => {
        const def = findItemDefinition(params.itemCatalog, entry.definitionId);
        return {
          definitionId: entry.definitionId,
          displayName: def ? def.displayName : entry.definitionId,
          priceCents: entry.priceCents,
          remainingStock:
            params.shopStock[shop.shopId]?.[entry.definitionId] ?? 0,
        };
      }),
    }));

  const jobs: ProjectedJobSummary[] = params.activityCatalog.jobs
    .filter((job) => job.placeId === params.activePlaceId)
    .map((job) => {
      const dayKey = buildJobDayKey(parts.dayNumber, job.jobId);
      const workedToday = params.workedJobKeys.includes(dayKey);
      const inDay = job.days.includes(parts.weekday);
      const inHours =
        parts.minuteOfDay >= job.earliestStartMinute &&
        parts.minuteOfDay <= job.latestStartMinute;
      const hasEnergy = params.energy >= job.energyCost;

      let availabilityNote: string | null = null;
      if (workedToday) {
        availabilityNote = "Shift already completed today";
      } else if (!inDay || !inHours) {
        availabilityNote = `Starts ${formatMinuteOfDay(job.earliestStartMinute)}-${formatMinuteOfDay(job.latestStartMinute)}`;
      } else if (!hasEnergy) {
        availabilityNote = `Needs ${job.energyCost} energy`;
      }

      return {
        jobId: job.jobId,
        displayName: job.displayName,
        durationMinutes: job.durationMinutes,
        payCents: job.payCents,
        energyCost: job.energyCost,
        canWorkNow: !workedToday && inDay && inHours && hasEnergy,
        availabilityNote,
      };
    });

  const activities = params.activityCatalog.activities
    .filter((activity) => activity.placeId === params.activePlaceId)
    .map((activity) => ({
      activityId: activity.activityId,
      displayName: activity.displayName,
      durationMinutes: activity.durationMinutes,
      energyDelta: activity.energyDelta,
      studyProgressDelta: activity.studyProgressDelta,
    }));

  const inTransitParcels = params.parcels.filter(
    (parcel) => parcel.status === "in_transit",
  );
  const nextParcelEtaMinutes =
    inTransitParcels.length > 0
      ? Math.max(
          0,
          Math.min(
            ...inTransitParcels.map(
              (parcel) => parcel.deliverAtGameMinute - params.totalGameMinutes,
            ),
          ),
        )
      : null;

  const employment = buildEmploymentProjections({
    employment:
      params.employment ?? createInitialEmploymentState(params.activityCatalog),
    totalGameMinutes: params.totalGameMinutes,
    energy: params.energy,
    workedJobKeys: params.workedJobKeys,
    daysUntilExam: params.daysUntilExam ?? 14,
    catalog: params.activityCatalog,
  });

  return {
    energy: params.energy,
    studyScore: params.studyScore,
    shops,
    jobs,
    employment,
    activities,
    inTransitParcelCount: inTransitParcels.length,
    nextParcelEtaMinutes,
  };
}
