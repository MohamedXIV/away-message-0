import type { PlaceDefinition } from "../../world/contracts";
import type {
  HotspotDescriptor,
  PlacePresentationDescriptor,
  ViewDescriptor,
} from "./contracts";

export function adaptPlaceToPresentation(
  place: PlaceDefinition,
  activeFocusId: string | null = null,
): PlacePresentationDescriptor {
  if (activeFocusId !== null) {
    const focus = place.focusTargets.find(
      (candidate) => candidate.focusId === activeFocusId,
    );

    if (focus) {
      const focusView: ViewDescriptor = {
        viewId: focus.focusId,
        label: focus.label,
        backdropAssetId: focus.backdropAssetId,
        supportedModes: [place.defaultMode],
        hotspots: [],
      };

      return {
        placeId: place.placeId,
        displayName: place.displayName,
        defaultMode: place.defaultMode,
        defaultViewId: focus.focusId,
        views: [focusView],
      };
    }
  }

  const views: ViewDescriptor[] = place.views.map((view) => {
    const hotspots: HotspotDescriptor[] = view.hotspots.map((hotspot) => ({
      hotspotId: hotspot.hotspotId,
      label: hotspot.label,
      targetId:
        hotspot.target.kind === "view"
          ? hotspot.target.viewId
          : hotspot.target.kind === "focus"
            ? hotspot.target.focusId
            : hotspot.target.placeId,
      bounds: hotspot.bounds,
      cursorHint: hotspot.cursorHint,
    }));

    return {
      viewId: view.viewId,
      label: view.label,
      backdropAssetId: view.backdropAssetId,
      supportedModes: view.supportedModes,
      hotspots,
    };
  });

  return {
    placeId: place.placeId,
    displayName: place.displayName,
    defaultMode: place.defaultMode,
    defaultViewId: place.defaultViewId,
    views,
  };
}
