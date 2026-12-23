import type { WorldRegistry } from "../world/registry";
import type {
  InventoryProjection,
  ProjectedContainerSummary,
  ProjectedItemSummary,
} from "../simulation/projections";
import type {
  ContainerDefinition,
  ItemCatalog,
  ItemDefinition,
  ItemInstance,
  ItemLocation,
  TerminalDisposition,
} from "./contracts";
import { PLAYER_ACTOR_ID } from "./initialItemCatalog";

export type ItemMutationResult =
  | {
      readonly ok: true;
      readonly instances: readonly ItemInstance[];
      readonly notice: string;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

function hasColon(value: string): boolean {
  return value.includes(":");
}

export function findItemDefinition(
  catalog: ItemCatalog,
  definitionId: string,
): ItemDefinition | null {
  return (
    catalog.definitions.find(
      (definition) => definition.definitionId === definitionId,
    ) ?? null
  );
}

export function findContainerDefinition(
  catalog: ItemCatalog,
  containerId: string,
): ContainerDefinition | null {
  return (
    catalog.containers.find(
      (container) => container.containerId === containerId,
    ) ?? null
  );
}

export function validateItemCatalog(
  catalog: ItemCatalog,
  worldRegistry: WorldRegistry,
): readonly string[] {
  const errors: string[] = [];
  const defIds = new Set<string>();
  const containerIds = new Set<string>();

  for (const def of catalog.definitions) {
    if (!def.definitionId || hasColon(def.definitionId)) {
      errors.push(`Invalid item definitionId "${def.definitionId}".`);
    }
    if (defIds.has(def.definitionId)) {
      errors.push(`Duplicate item definitionId "${def.definitionId}".`);
    }
    defIds.add(def.definitionId);
  }

  for (const container of catalog.containers) {
    if (!container.containerId || hasColon(container.containerId)) {
      errors.push(`Invalid containerId "${container.containerId}".`);
    }
    if (containerIds.has(container.containerId)) {
      errors.push(`Duplicate containerId "${container.containerId}".`);
    }
    containerIds.add(container.containerId);

    if (!Number.isInteger(container.maxItems) || container.maxItems < 1) {
      errors.push(
        `Container "${container.containerId}" maxItems must be a positive integer.`,
      );
    }

    if (container.ownerKind === "place") {
      if (!container.placeId || !worldRegistry.getPlace(container.placeId)) {
        errors.push(
          `Place container "${container.containerId}" references unknown placeId "${container.placeId ?? ""}".`,
        );
      }
    }
  }

  errors.push(
    ...validateItemInstances(catalog.initialInstances, catalog, worldRegistry),
  );

  return errors;
}

export function validateItemInstances(
  instances: readonly ItemInstance[],
  catalog: ItemCatalog,
  worldRegistry: WorldRegistry,
): readonly string[] {
  const errors: string[] = [];
  const seenInstanceIds = new Set<string>();
  const containerCounts = new Map<string, number>();

  for (const instance of instances) {
    if (!instance.instanceId || hasColon(instance.instanceId)) {
      errors.push(`Invalid item instanceId "${instance.instanceId}".`);
    }
    if (seenInstanceIds.has(instance.instanceId)) {
      errors.push(`Duplicate item instanceId "${instance.instanceId}".`);
    }
    seenInstanceIds.add(instance.instanceId);

    if (!findItemDefinition(catalog, instance.definitionId)) {
      errors.push(
        `Item "${instance.instanceId}" references unknown definitionId "${instance.definitionId}".`,
      );
    }

    const location = instance.location;
    switch (location.kind) {
      case "carried": {
        if (!location.actorId || hasColon(location.actorId)) {
          errors.push(
            `Item "${instance.instanceId}" has invalid carried actorId.`,
          );
        }
        break;
      }
      case "container": {
        const container = findContainerDefinition(
          catalog,
          location.containerId,
        );
        if (!container) {
          errors.push(
            `Item "${instance.instanceId}" references unknown containerId "${location.containerId}".`,
          );
        } else {
          const nextCount = (containerCounts.get(container.containerId) ?? 0) + 1;
          containerCounts.set(container.containerId, nextCount);
          if (nextCount > container.maxItems) {
            errors.push(
              `Container "${container.containerId}" exceeds capacity (${container.maxItems}).`,
            );
          }
        }
        break;
      }
      case "place": {
        if (!worldRegistry.getPlace(location.placeId)) {
          errors.push(
            `Item "${instance.instanceId}" references unknown placeId "${location.placeId}".`,
          );
        }
        break;
      }
      case "disposed": {
        if (
          !Number.isFinite(location.disposedAtGameMinute) ||
          location.disposedAtGameMinute < 0
        ) {
          errors.push(
            `Disposed item "${instance.instanceId}" has invalid disposedAtGameMinute.`,
          );
        }
        break;
      }
    }
  }

  return errors;
}

export function isLocationReachableFromPlace(
  location: ItemLocation,
  activePlaceId: string | null,
  catalog: ItemCatalog,
): boolean {
  switch (location.kind) {
    case "carried":
      return location.actorId === PLAYER_ACTOR_ID;
    case "container": {
      const container = findContainerDefinition(catalog, location.containerId);
      if (!container) {
        return false;
      }
      if (container.ownerKind === "player_carried") {
        return true;
      }
      return activePlaceId !== null && container.placeId === activePlaceId;
    }
    case "place":
      return activePlaceId !== null && location.placeId === activePlaceId;
    case "disposed":
      return false;
  }
}

function describeLocation(
  location: ItemLocation,
  catalog: ItemCatalog,
  worldRegistry: WorldRegistry,
): string {
  switch (location.kind) {
    case "carried":
      return "hands";
    case "container": {
      const container = findContainerDefinition(catalog, location.containerId);
      return container ? container.displayName : location.containerId;
    }
    case "place": {
      const place = worldRegistry.getPlace(location.placeId);
      return place ? place.displayName : location.placeId;
    }
    case "disposed":
      return location.disposition;
  }
}

export function moveItemInstance(
  instances: readonly ItemInstance[],
  itemInstanceId: string,
  destination: ItemLocation,
  activePlaceId: string | null,
  catalog: ItemCatalog,
  worldRegistry: WorldRegistry,
): ItemMutationResult {
  if (destination.kind === "disposed") {
    return {
      ok: false,
      reason: "Use dispose_item to assign a terminal disposition.",
    };
  }

  const target = instances.find(
    (instance) => instance.instanceId === itemInstanceId,
  );
  if (!target) {
    return { ok: false, reason: "Item instance not found." };
  }

  if (target.location.kind === "disposed") {
    return {
      ok: false,
      reason: "Disposed items cannot be moved.",
    };
  }

  if (!isLocationReachableFromPlace(target.location, activePlaceId, catalog)) {
    return {
      ok: false,
      reason: "That item is not within reach from your current location.",
    };
  }

  if (!isLocationReachableFromPlace(destination, activePlaceId, catalog)) {
    return {
      ok: false,
      reason: "Destination is not reachable from your current location.",
    };
  }

  if (destination.kind === "container") {
    const destContainerId = destination.containerId;
    const container = findContainerDefinition(catalog, destContainerId);
    if (!container) {
      return { ok: false, reason: "Destination container does not exist." };
    }

    const alreadyInDest =
      target.location.kind === "container" &&
      target.location.containerId === destContainerId;

    if (!alreadyInDest) {
      const currentCount = instances.filter(
        (instance) =>
          instance.location.kind === "container" &&
          instance.location.containerId === destContainerId,
      ).length;

      if (currentCount >= container.maxItems) {
        return {
          ok: false,
          reason: `${container.displayName} is full (${container.maxItems}/${container.maxItems}).`,
        };
      }
    }
  } else if (destination.kind === "place") {
    if (!worldRegistry.getPlace(destination.placeId)) {
      return { ok: false, reason: "Destination place does not exist." };
    }
  }

  const nextInstances = instances.map((instance) =>
    instance.instanceId === itemInstanceId
      ? { ...instance, location: { ...destination } }
      : instance,
  );

  const def = findItemDefinition(catalog, target.definitionId);
  const itemLabel = def ? def.displayName : target.definitionId;
  const destLabel = describeLocation(destination, catalog, worldRegistry);

  return {
    ok: true,
    instances: nextInstances,
    notice: `Moved ${itemLabel} to ${destLabel}.`,
  };
}

export function disposeItemInstance(
  instances: readonly ItemInstance[],
  itemInstanceId: string,
  disposition: TerminalDisposition,
  currentGameMinute: number,
  activePlaceId: string | null,
  catalog: ItemCatalog,
): ItemMutationResult {
  const target = instances.find(
    (instance) => instance.instanceId === itemInstanceId,
  );
  if (!target) {
    return { ok: false, reason: "Item instance not found." };
  }

  if (target.location.kind === "disposed") {
    return {
      ok: false,
      reason: "Item already has a terminal disposition.",
    };
  }

  if (!isLocationReachableFromPlace(target.location, activePlaceId, catalog)) {
    return {
      ok: false,
      reason: "That item is not within reach from your current location.",
    };
  }

  const def = findItemDefinition(catalog, target.definitionId);
  if (disposition === "consumed" && (!def || !def.consumable)) {
    return {
      ok: false,
      reason: `${def ? def.displayName : "This item"} cannot be consumed.`,
    };
  }

  const nextInstances = instances.map((instance) =>
    instance.instanceId === itemInstanceId
      ? {
          ...instance,
          location: {
            kind: "disposed" as const,
            disposition,
            disposedAtGameMinute: Math.max(0, Math.floor(currentGameMinute)),
          },
        }
      : instance,
  );

  const itemLabel = def ? def.displayName : target.definitionId;
  const verb =
    disposition === "consumed"
      ? "Consumed"
      : disposition === "discarded"
        ? "Discarded"
        : disposition === "delivered"
          ? "Delivered"
          : "Lost";

  return {
    ok: true,
    instances: nextInstances,
    notice: `${verb} ${itemLabel}.`,
  };
}

function projectItem(
  instance: ItemInstance,
  catalog: ItemCatalog,
): ProjectedItemSummary {
  const def = findItemDefinition(catalog, instance.definitionId);
  return {
    instanceId: instance.instanceId,
    definitionId: instance.definitionId,
    displayName: def ? def.displayName : instance.definitionId,
    category: def ? def.category : "personal",
    consumable: def ? def.consumable : false,
  };
}

export function buildInventoryProjection(
  instances: readonly ItemInstance[],
  catalog: ItemCatalog,
  activePlaceId: string | null,
): InventoryProjection {
  const carriedItems: ProjectedItemSummary[] = [];
  const placeItems: ProjectedItemSummary[] = [];

  for (const instance of instances) {
    if (
      instance.location.kind === "carried" &&
      instance.location.actorId === PLAYER_ACTOR_ID
    ) {
      carriedItems.push(projectItem(instance, catalog));
    } else if (
      instance.location.kind === "place" &&
      activePlaceId !== null &&
      instance.location.placeId === activePlaceId
    ) {
      placeItems.push(projectItem(instance, catalog));
    }
  }

  const accessibleContainers: ProjectedContainerSummary[] = [];
  for (const container of catalog.containers) {
    const isAccessible =
      container.ownerKind === "player_carried" ||
      (activePlaceId !== null && container.placeId === activePlaceId);

    if (!isAccessible) {
      continue;
    }

    const containerId = container.containerId;
    const items = instances
      .filter(
        (instance) =>
          instance.location.kind === "container" &&
          instance.location.containerId === containerId,
      )
      .map((instance) => projectItem(instance, catalog));

    accessibleContainers.push({
      containerId: container.containerId,
      displayName: container.displayName,
      ownerKind: container.ownerKind,
      maxItems: container.maxItems,
      items,
    });
  }

  const disposedCount = instances.filter(
    (instance) => instance.location.kind === "disposed",
  ).length;

  return {
    carriedItems,
    placeItems,
    accessibleContainers,
    disposedCount,
  };
}
