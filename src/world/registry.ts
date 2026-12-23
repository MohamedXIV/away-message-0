import type {
  DistrictDefinition,
  FocusTargetDefinition,
  PlaceDefinition,
  TownDefinition,
  WorldCatalog,
  WorldHotspotDefinition,
  WorldViewDefinition,
} from "./contracts";

function checkId(id: string, context: string, errors: string[]): void {
  if (id.length === 0) {
    errors.push(`${context} must not be empty.`);
  } else if (id.includes(":")) {
    errors.push(`${context} ("${id}") must not contain colons.`);
  }
}

export function validateWorldCatalog(catalog: WorldCatalog): readonly string[] {
  const errors: string[] = [];

  checkId(catalog.town.townId, "town.townId", errors);
  checkId(catalog.town.defaultPlaceId, "town.defaultPlaceId", errors);

  const districtIds = new Set<string>();
  const placeMap = new Map<string, PlaceDefinition>();

  for (const district of catalog.districts) {
    checkId(district.districtId, "district.districtId", errors);
    if (districtIds.has(district.districtId)) {
      errors.push(`Duplicate districtId "${district.districtId}".`);
    }
    districtIds.add(district.districtId);

    if (district.townId !== catalog.town.townId) {
      errors.push(
        `District "${district.districtId}" references unknown townId "${district.townId}".`,
      );
    }
  }

  for (const districtId of catalog.town.districtIds) {
    if (!districtIds.has(districtId)) {
      errors.push(`Town references missing districtId "${districtId}".`);
    }
  }

  for (const place of catalog.places) {
    checkId(place.placeId, "place.placeId", errors);
    if (placeMap.has(place.placeId)) {
      errors.push(`Duplicate placeId "${place.placeId}".`);
    }
    placeMap.set(place.placeId, place);

    if (!districtIds.has(place.districtId)) {
      errors.push(
        `Place "${place.placeId}" references missing districtId "${place.districtId}".`,
      );
    }
  }

  if (!placeMap.has(catalog.town.defaultPlaceId)) {
    errors.push(
      `Town defaultPlaceId "${catalog.town.defaultPlaceId}" does not exist in places.`,
    );
  }

  for (const district of catalog.districts) {
    for (const placeId of district.placeIds) {
      if (!placeMap.has(placeId)) {
        errors.push(
          `District "${district.districtId}" references missing placeId "${placeId}".`,
        );
      }
    }
  }

  for (const place of catalog.places) {
    const spaceIds = new Set<string>();
    const viewIds = new Set<string>();
    const focusIds = new Set<string>();

    for (const space of place.spaces) {
      checkId(space.spaceId, `place.${place.placeId}.spaceId`, errors);
      spaceIds.add(space.spaceId);
    }

    for (const view of place.views) {
      checkId(view.viewId, `place.${place.placeId}.viewId`, errors);
      checkId(
        view.backdropAssetId,
        `view.${view.viewId}.backdropAssetId`,
        errors,
      );
      viewIds.add(view.viewId);

      if (!spaceIds.has(view.spaceId)) {
        errors.push(
          `View "${view.viewId}" in place "${place.placeId}" references missing spaceId "${view.spaceId}".`,
        );
      }

      for (const anchor of view.anchors) {
        checkId(anchor.anchorId, `view.${view.viewId}.anchorId`, errors);
      }

      for (const station of view.stations) {
        checkId(station.stationId, `view.${view.viewId}.stationId`, errors);
      }
    }

    if (!viewIds.has(place.defaultViewId)) {
      errors.push(
        `Place "${place.placeId}" defaultViewId "${place.defaultViewId}" does not exist.`,
      );
    }

    for (const focus of place.focusTargets) {
      checkId(focus.focusId, `place.${place.placeId}.focusId`, errors);
      checkId(
        focus.backdropAssetId,
        `focus.${focus.focusId}.backdropAssetId`,
        errors,
      );
      focusIds.add(focus.focusId);

      if (!viewIds.has(focus.parentViewId)) {
        errors.push(
          `Focus "${focus.focusId}" in place "${place.placeId}" references missing parentViewId "${focus.parentViewId}".`,
        );
      }
    }

    for (const connectedId of place.connectedPlaceIds) {
      if (!placeMap.has(connectedId)) {
        errors.push(
          `Place "${place.placeId}" references missing connectedPlaceId "${connectedId}".`,
        );
      }
    }

    for (const view of place.views) {
      for (const hotspot of view.hotspots) {
        checkId(hotspot.hotspotId, `view.${view.viewId}.hotspotId`, errors);

        if (
          hotspot.target.kind === "view" &&
          !viewIds.has(hotspot.target.viewId)
        ) {
          errors.push(
            `Hotspot "${hotspot.hotspotId}" references missing viewId "${hotspot.target.viewId}".`,
          );
        }

        if (
          hotspot.target.kind === "focus" &&
          !focusIds.has(hotspot.target.focusId)
        ) {
          errors.push(
            `Hotspot "${hotspot.hotspotId}" references missing focusId "${hotspot.target.focusId}".`,
          );
        }

        if (hotspot.target.kind === "place") {
          const targetPlaceId = hotspot.target.placeId;
          const targetViewId = hotspot.target.viewId;
          const targetPlace = placeMap.get(targetPlaceId);

          if (!targetPlace) {
            errors.push(
              `Hotspot "${hotspot.hotspotId}" references missing placeId "${targetPlaceId}".`,
            );
          } else if (
            targetViewId !== undefined &&
            !targetPlace.views.some((v) => v.viewId === targetViewId)
          ) {
            errors.push(
              `Hotspot "${hotspot.hotspotId}" references missing target viewId "${targetViewId}" in place "${targetPlaceId}".`,
            );
          }
        }
      }
    }
  }

  return errors;
}

export class WorldRegistry {
  private readonly catalog: WorldCatalog;
  private readonly districtMap = new Map<string, DistrictDefinition>();
  private readonly placeMap = new Map<string, PlaceDefinition>();

  public constructor(catalog: WorldCatalog) {
    this.catalog = catalog;

    for (const district of catalog.districts) {
      this.districtMap.set(district.districtId, district);
    }

    for (const place of catalog.places) {
      this.placeMap.set(place.placeId, place);
    }
  }

  public getTown(): TownDefinition {
    return this.catalog.town;
  }

  public listDistricts(): readonly DistrictDefinition[] {
    return this.catalog.districts;
  }

  public listPlaces(): readonly PlaceDefinition[] {
    return this.catalog.places;
  }

  public getDistrict(districtId: string): DistrictDefinition | null {
    return this.districtMap.get(districtId) ?? null;
  }

  public getPlace(placeId: string): PlaceDefinition | null {
    return this.placeMap.get(placeId) ?? null;
  }

  public getView(placeId: string, viewId: string): WorldViewDefinition | null {
    const place = this.placeMap.get(placeId);
    if (!place) {
      return null;
    }

    return place.views.find((view) => view.viewId === viewId) ?? null;
  }

  public getFocusTarget(
    placeId: string,
    focusId: string,
  ): FocusTargetDefinition | null {
    const place = this.placeMap.get(placeId);
    if (!place) {
      return null;
    }

    return place.focusTargets.find((focus) => focus.focusId === focusId) ?? null;
  }

  public findHotspot(
    placeId: string,
    viewId: string,
    hotspotId: string,
  ): WorldHotspotDefinition | null {
    const view = this.getView(placeId, viewId);
    if (!view) {
      return null;
    }

    return (
      view.hotspots.find((hotspot) => hotspot.hotspotId === hotspotId) ?? null
    );
  }
}
