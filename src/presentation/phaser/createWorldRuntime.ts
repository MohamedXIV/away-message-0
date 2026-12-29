import type { WorldHostConfig, WorldHostHandle } from "./contracts";
import { PhaserWorldHost } from "./PhaserWorldHost";

export function createWorldRuntime(
  container: HTMLElement,
  config?: WorldHostConfig,
): WorldHostHandle {
  return new PhaserWorldHost(container, config);
}

export {
  DEFAULT_PRESENTATION_MODE,
  PRESENTATION_MODES,
  PRESENTATION_MODE_LABELS,
} from "./contracts";

export type {
  AssetKind,
  AssetManifestEntry,
  HotspotCursorHint,
  HotspotDescriptor,
  NormalizedRect,
  PlacePresentationDescriptor,
  PresentationMode,
  SceneEnvironmentInput,
  ViewDescriptor,
  ViewportDimensions,
  WorldHostConfig,
  WorldHostHandle,
  WorldHostListener,
  WorldHostSnapshot,
  WorldHostStatus,
  WorldInteractionEvent,
  WorldInteractionKind,
  WorldInteractionListener,
} from "./contracts";
