import type { ActivityCatalog } from "../activities/contracts";
import { INITIAL_ACTIVITY_CATALOG } from "../activities/initialActivityCatalog";
import {
  INITIAL_WEB_PAGES,
  resolveInWorldUrl,
  type InWorldWebPage,
} from "../desktop/webCatalog";
import type { ItemCatalog } from "../items/contracts";
import { INITIAL_ITEM_CATALOG } from "../items/initialItemCatalog";
import {
  INITIAL_NPC_CATALOG,
  type NpcDefinition,
} from "../narrative/npcSchedules";
import { INITIAL_WORLD_CATALOG } from "../world/catalog/initialWorldCatalog";
import type { WorldCatalog } from "../world/contracts";
import { WorldRegistry } from "../world/registry";
import {
  INITIAL_TRANSIT_CATALOG,
  validateTransitCatalog,
  type TransitCatalog,
} from "../world/transit";

export interface AuthoringValidationInput {
  readonly worldCatalog?: WorldCatalog;
  readonly transitCatalog?: TransitCatalog;
  readonly itemCatalog?: ItemCatalog;
  readonly activityCatalog?: ActivityCatalog;
  readonly npcCatalog?: readonly NpcDefinition[];
  readonly webPages?: readonly InWorldWebPage[];
}

export interface AuthoringValidationReport {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly checkedCounts: {
    readonly places: number;
    readonly views: number;
    readonly hotspots: number;
    readonly stops: number;
    readonly items: number;
    readonly shops: number;
    readonly jobs: number;
    readonly activities: number;
    readonly npcs: number;
    readonly webPages: number;
  };
}

function isCleanId(id: string): boolean {
  return id.trim().length > 0 && !id.includes(":");
}

export function validateAllAuthoringContent(
  input: AuthoringValidationInput = {},
): AuthoringValidationReport {
  const worldCatalog = input.worldCatalog ?? INITIAL_WORLD_CATALOG;
  const transitCatalog = input.transitCatalog ?? INITIAL_TRANSIT_CATALOG;
  const itemCatalog = input.itemCatalog ?? INITIAL_ITEM_CATALOG;
  const activityCatalog = input.activityCatalog ?? INITIAL_ACTIVITY_CATALOG;
  const npcCatalog = input.npcCatalog ?? INITIAL_NPC_CATALOG;
  const webPages = input.webPages ?? INITIAL_WEB_PAGES;

  const errors: string[] = [];
  const registry = new WorldRegistry(worldCatalog);
  const places = registry.listPlaces();

  let viewCount = 0;
  let hotspotCount = 0;

  for (const place of places) {
    if (!isCleanId(place.placeId)) {
      errors.push(`Invalid placeId "${place.placeId}".`);
    }
    if (!registry.getView(place.placeId, place.defaultViewId)) {
      errors.push(
        `Place "${place.placeId}" defaultViewId "${place.defaultViewId}" does not exist.`,
      );
    }

    for (const view of place.views) {
      viewCount += 1;
      if (!isCleanId(view.viewId)) {
        errors.push(`Invalid viewId "${view.viewId}" in place "${place.placeId}".`);
      }

      for (const hotspot of view.hotspots) {
        hotspotCount += 1;
        if (!isCleanId(hotspot.hotspotId)) {
          errors.push(`Invalid hotspotId "${hotspot.hotspotId}".`);
        }

        switch (hotspot.target.kind) {
          case "view":
            if (!registry.getView(place.placeId, hotspot.target.viewId)) {
              errors.push(
                `Hotspot "${hotspot.hotspotId}" targets missing view "${hotspot.target.viewId}".`,
              );
            }
            break;
          case "focus":
            if (!registry.getFocusTarget(place.placeId, hotspot.target.focusId)) {
              errors.push(
                `Hotspot "${hotspot.hotspotId}" targets missing focus "${hotspot.target.focusId}".`,
              );
            }
            break;
          case "place":
            if (!registry.getPlace(hotspot.target.placeId)) {
              errors.push(
                `Hotspot "${hotspot.hotspotId}" targets missing place "${hotspot.target.placeId}".`,
              );
            }
            break;
        }
      }
    }
  }

  for (const transitError of validateTransitCatalog(transitCatalog, registry)) {
    errors.push(transitError);
  }

  const itemIds = new Set(itemCatalog.definitions.map((d) => d.definitionId));
  for (const itemDef of itemCatalog.definitions) {
    if (!isCleanId(itemDef.definitionId)) {
      errors.push(`Invalid item definitionId "${itemDef.definitionId}".`);
    }
  }

  for (const shop of activityCatalog.shops) {
    if (!isCleanId(shop.shopId)) {
      errors.push(`Invalid shopId "${shop.shopId}".`);
    }
    if (!registry.getPlace(shop.placeId)) {
      errors.push(`Shop "${shop.shopId}" references missing place "${shop.placeId}".`);
    }
    for (const stockEntry of shop.stock) {
      if (!itemIds.has(stockEntry.definitionId)) {
        errors.push(
          `Shop "${shop.shopId}" references unknown item "${stockEntry.definitionId}".`,
        );
      }
    }
  }

  for (const job of activityCatalog.jobs) {
    if (!isCleanId(job.jobId)) {
      errors.push(`Invalid jobId "${job.jobId}".`);
    }
    if (!registry.getPlace(job.placeId)) {
      errors.push(`Job "${job.jobId}" references missing place "${job.placeId}".`);
    }
  }

  for (const activity of activityCatalog.activities) {
    if (!isCleanId(activity.activityId)) {
      errors.push(`Invalid activityId "${activity.activityId}".`);
    }
    if (!registry.getPlace(activity.placeId)) {
      errors.push(
        `Activity "${activity.activityId}" references missing place "${activity.placeId}".`,
      );
    }
  }

  for (const npc of npcCatalog) {
    if (!isCleanId(npc.npcId)) {
      errors.push(`Invalid npcId "${npc.npcId}".`);
    }
    for (const block of npc.schedule) {
      if (!registry.getPlace(block.placeId)) {
        errors.push(
          `NPC "${npc.npcId}" schedule references missing place "${block.placeId}".`,
        );
      } else if (!registry.getView(block.placeId, block.viewId)) {
        errors.push(
          `NPC "${npc.npcId}" schedule references missing view "${block.viewId}" in "${block.placeId}".`,
        );
      }
    }
  }

  for (const page of webPages) {
    if (!isCleanId(page.pageId) || !isCleanId(page.url)) {
      errors.push(`Invalid web page "${page.pageId}" or URL "${page.url}".`);
    }
    for (const link of page.links) {
      const resolved = resolveInWorldUrl(link.targetUrl, webPages);
      if (!resolved.ok) {
        errors.push(
          `Web page "${page.pageId}" link "${link.linkId}" targets unknown URL "${link.targetUrl}".`,
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    checkedCounts: {
      places: places.length,
      views: viewCount,
      hotspots: hotspotCount,
      stops: transitCatalog.stops.length,
      items: itemCatalog.definitions.length,
      shops: activityCatalog.shops.length,
      jobs: activityCatalog.jobs.length,
      activities: activityCatalog.activities.length,
      npcs: npcCatalog.length,
      webPages: webPages.length,
    },
  };
}
