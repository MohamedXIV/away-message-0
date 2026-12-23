import { WorldHost } from "./WorldHost";
import type { WorldHostConfig, WorldHostHandle } from "./contracts";

export {
  DEFAULT_PRESENTATION_MODE,
  PRESENTATION_MODES,
  PRESENTATION_MODE_LABELS,
  type HotspotCursorHint,
  type HotspotDescriptor,
  type NormalizedRect,
  type PlacePresentationDescriptor,
  type PresentationMode,
  type ViewDescriptor,
  type ViewportDimensions,
  type WorldHostConfig,
  type WorldHostHandle,
  type WorldHostListener,
  type WorldHostSnapshot,
  type WorldHostStatus,
  type WorldInteractionEvent,
  type WorldInteractionKind,
} from "./contracts";

export function createWorldRuntime(
  canvas: HTMLCanvasElement,
  config?: WorldHostConfig,
): WorldHostHandle {
  return new WorldHost(canvas, config);
}
